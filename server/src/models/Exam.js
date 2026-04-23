const mongoose = require("mongoose");

const ExamSchema = new mongoose.Schema(
  {
    examinerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    testCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, default: "Untitled Exam" },
    questionLimit: { type: Number, default: 10 },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Exam", ExamSchema);
