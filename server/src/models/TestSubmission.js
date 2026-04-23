const mongoose = require("mongoose");

const AnswerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    prompt: { type: String, default: "" },
    selectedAnswer: { type: String, default: "" },
    correctAnswer: { type: String, default: "" },
    isCorrect: { type: Boolean, default: false }
  },
  { _id: false }
);

const TestSubmissionSchema = new mongoose.Schema(
  {
    examId: { type: mongoose.Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
    testCode: { type: String, required: true, index: true },
    examinerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    studentName: { type: String, default: "Anonymous" },
    studentEmail: { type: String, default: "" },
    answers: { type: [AnswerSchema], default: [] },
    score: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("TestSubmission", TestSubmissionSchema);
