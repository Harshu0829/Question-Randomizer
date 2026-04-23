const express = require("express");
const ExaminerProfile = require("../models/ExaminerProfile");
const ExaminerQuestion = require("../models/ExaminerQuestion");
const Exam = require("../models/Exam");
const TestSubmission = require("../models/TestSubmission");
const User = require("../models/User");

const router = express.Router();

function generateTestCode(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function authUserId(req) {
  return req.auth?.sub;
}

async function ensureRoleExaminer(userId) {
  const user = await User.findById(userId);
  if (!user) return null;
  if (user.role !== "examiner" && user.role !== "admin") return null;
  return user;
}

// Profile (get/create/update)
router.get("/me", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const profile = await ExaminerProfile.findOne({ userId }).lean();
  res.json({ user: { id: String(user._id), email: user.email || "", name: user.name || "", role: user.role }, profile });
});

router.put("/me", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const { organization, title, phone, bio, name } = req.body || {};
  if (name) {
    user.name = String(name);
    await user.save();
  }

  const profile = await ExaminerProfile.findOneAndUpdate(
    { userId },
    {
      $set: {
        organization: organization ? String(organization) : "",
        title: title ? String(title) : "",
        phone: phone ? String(phone) : "",
        bio: bio ? String(bio) : ""
      }
    },
    { upsert: true, new: true }
  ).lean();

  res.json({ ok: true, profile });
});

// Questions CRUD (owned by examiner)
router.get("/questions", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const limit = Math.min(Number(req.query.limit ?? 50), 200);
  const items = await ExaminerQuestion.find({ examinerId: userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  res.json(items);
});

router.post("/questions", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  try {
    const created = await ExaminerQuestion.create({ ...req.body, examinerId: userId });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message || "Failed to create question" });
  }
});

router.put("/questions/:id", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const updated = await ExaminerQuestion.findOneAndUpdate(
    { _id: req.params.id, examinerId: userId },
    { $set: req.body },
    { new: true }
  ).lean();

  if (!updated) return res.status(404).json({ message: "Not found" });
  res.json(updated);
});

router.delete("/questions/:id", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const deleted = await ExaminerQuestion.findOneAndDelete({ _id: req.params.id, examinerId: userId }).lean();
  if (!deleted) return res.status(404).json({ message: "Not found" });
  res.json({ ok: true });
});

// Exams management
router.get("/exams", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });
  const exams = await Exam.find({ examinerId: userId }).sort({ createdAt: -1 }).lean();
  res.json(exams);
});

router.post("/exams", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const { title, questionLimit } = req.body || {};

  // Generate a unique test code (retry on collision)
  let testCode;
  let attempts = 0;
  while (attempts < 10) {
    const candidate = generateTestCode(6);
    const exists = await Exam.findOne({ testCode: candidate });
    if (!exists) { testCode = candidate; break; }
    attempts++;
  }
  if (!testCode) return res.status(500).json({ message: "Could not generate unique test code. Try again." });

  const exam = await Exam.create({
    examinerId: userId,
    testCode,
    title: title ? String(title) : "Untitled Exam",
    questionLimit: questionLimit ? Math.min(Number(questionLimit), 100) : 10
  });
  res.status(201).json(exam);
});

router.delete("/exams/:id", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });
  const deleted = await Exam.findOneAndDelete({ _id: req.params.id, examinerId: userId });
  if (!deleted) return res.status(404).json({ message: "Not found" });
  res.json({ ok: true });
});

// Examiner: view submissions for their exams
router.get("/submissions", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const { examId } = req.query;
  const filter = { examinerId: userId };
  if (examId) filter.examId = examId;

  const submissions = await TestSubmission.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.json(submissions);
});

router.get("/submissions/:id", async (req, res) => {
  const userId = authUserId(req);
  const user = await ensureRoleExaminer(userId);
  if (!user) return res.status(403).json({ message: "Forbidden" });

  const submission = await TestSubmission.findOne({
    _id: req.params.id,
    examinerId: userId
  }).lean();

  if (!submission) return res.status(404).json({ message: "Not found" });
  res.json(submission);
});

module.exports = router;

