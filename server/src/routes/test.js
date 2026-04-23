const express = require("express");
const mongoose = require("mongoose");
const ExaminerQuestion = require("../models/ExaminerQuestion");
const ExaminerProfile = require("../models/ExaminerProfile");
const Exam = require("../models/Exam");
const User = require("../models/User");

const router = express.Router();

// GET /api/test/:testCode  — students look up a test by its short code
router.get("/:testCode", async (req, res) => {
  try {
    const { testCode } = req.params;

    const exam = await Exam.findOne({ testCode: testCode.toUpperCase().trim() }).lean();
    if (!exam) {
      return res.status(404).json({ message: "Invalid test code. Please check with your examiner." });
    }

    if (!exam.active) {
      return res.status(403).json({ message: "This test has been deactivated by the examiner." });
    }

    const limit = Math.min(exam.questionLimit || 10, 100);
    const examinerId = exam.examinerId;

    // Load examiner branding
    const [profile, examiner] = await Promise.all([
      ExaminerProfile.findOne({ userId: examinerId }).lean(),
      User.findById(examinerId).lean()
    ]);

    const examinerName = profile?.name || examiner?.name || "Examiner";
    const organization = profile?.organization || "";

    // Randomly sample questions for this examiner
    const questions = await ExaminerQuestion.aggregate([
      { $match: { examinerId: new mongoose.Types.ObjectId(String(examinerId)) } },
      { $sample: { size: limit } }
    ]);

    if (!questions || questions.length === 0) {
      return res.status(404).json({ message: "This examiner hasn't posted any questions yet." });
    }

    res.json({
      examinerName,
      organization,
      testTitle: exam.title,
      testCode: exam.testCode,
      questions
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to load test session" });
  }
});

module.exports = router;
