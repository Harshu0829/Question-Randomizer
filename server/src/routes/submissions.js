const express = require("express");
const mongoose = require("mongoose");
const Exam = require("../models/Exam");
const ExaminerQuestion = require("../models/ExaminerQuestion");
const TestSubmission = require("../models/TestSubmission");
const User = require("../models/User");
const { requireAuth } = require("../auth/middleware");

const router = express.Router();

/**
 * POST /api/submissions
 * Student submits answers. Server auto-evaluates and stores result.
 * Auth optional — we pull identity from JWT if present, else anonymous.
 */
router.post("/", async (req, res) => {
  try {
    const { testCode, answers } = req.body || {};
    // answers: { [questionId]: selectedAnswer }

    if (!testCode) return res.status(400).json({ message: "testCode is required" });
    if (!answers || typeof answers !== "object") {
      return res.status(400).json({ message: "answers must be an object" });
    }

    // Look up exam
    const exam = await Exam.findOne({ testCode: testCode.toUpperCase().trim() }).lean();
    if (!exam) return res.status(404).json({ message: "Exam not found" });
    if (!exam.active) return res.status(403).json({ message: "This exam is no longer active" });

    // Fetch all questions for this examiner that were in the test
    const questionIds = Object.keys(answers).filter((id) =>
      mongoose.Types.ObjectId.isValid(id)
    );

    const questions = await ExaminerQuestion.find({
      _id: { $in: questionIds },
      examinerId: exam.examinerId
    })
      .select("_id prompt answer")
      .lean();

    // Auto-evaluate
    const evaluatedAnswers = questions.map((q) => {
      const qId = String(q._id);
      const selected = answers[qId] ?? "";
      const correct = q.answer ?? "";
      return {
        questionId: qId,
        prompt: q.prompt,
        selectedAnswer: selected,
        correctAnswer: correct,
        isCorrect: selected.trim() === correct.trim()
      };
    });

    const score = evaluatedAnswers.filter((a) => a.isCorrect).length;
    const total = evaluatedAnswers.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    // Resolve student identity from JWT cookie if present
    let studentId = null;
    let studentName = "Anonymous";
    let studentEmail = "";

    const token = req.cookies?.access_token;
    if (token) {
      try {
        const jwt = require("jsonwebtoken");
        const payload = jwt.verify(token, process.env.JWT_SECRET || "dev-secret");
        if (payload?.sub) {
          const student = await User.findById(payload.sub).select("name email").lean();
          if (student) {
            studentId = student._id;
            studentName = student.name || "Student";
            studentEmail = student.email || "";
          }
        }
      } catch (_) {
        // anonymous submission — fine
      }
    }

    const submission = await TestSubmission.create({
      examId: exam._id,
      testCode: exam.testCode,
      examinerId: exam.examinerId,
      studentId,
      studentName,
      studentEmail,
      answers: evaluatedAnswers,
      score,
      total,
      percentage
    });

    res.status(201).json({
      submissionId: submission._id,
      score,
      total,
      percentage,
      answers: evaluatedAnswers
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || "Failed to submit test" });
  }
});

/**
 * GET /api/submissions/mine
 * Authenticated student sees their own submission history.
 */
router.get("/mine", requireAuth, async (req, res) => {
  try {
    const studentId = req.auth?.sub;
    if (!studentId) return res.status(401).json({ message: "Unauthorized" });

    const submissions = await TestSubmission.find({ studentId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to fetch results" });
  }
});

module.exports = router;
