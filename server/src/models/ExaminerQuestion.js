const mongoose = require("mongoose");

const ExaminerQuestionSchema = new mongoose.Schema(
  {
    examinerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
    prompt: { type: String, required: true, trim: true },
    choices: { type: [String], default: [] },
    answer: { type: String, default: "" },
    tags: { type: [String], default: [] },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ExaminerQuestion", ExaminerQuestionSchema);


