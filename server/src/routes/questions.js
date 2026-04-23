const express = require("express");
const Question = require("../models/Question");
const { requireAuth, requireAdmin } = require("../auth/middleware");

const router = express.Router();

// Create
router.post("/", async (req, res) => {
  try {
    const created = await Question.create(req.body);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message || "Failed to create question" });
  }
});

// List
router.get("/", async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50), 200);
  const items = await Question.find().sort({ createdAt: -1 }).limit(limit).lean();
  res.json(items);
});

// Random
router.get("/random", async (req, res) => {
  const count = await Question.countDocuments();
  if (count === 0) return res.status(404).json({ message: "No questions found" });

  const randomIndex = Math.floor(Math.random() * count);
  const item = await Question.findOne().skip(randomIndex).lean();
  res.json(item);
});

// Get by id
router.get("/:id", async (req, res) => {
  const item = await Question.findById(req.params.id).lean();
  if (!item) return res.status(404).json({ message: "Not found" });
  res.json(item);
});

// Delete
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const deleted = await Question.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Not found" });
  res.json({ ok: true });
});

module.exports = router;


