const mongoose = require("mongoose");

const ExaminerProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, index: true },
    organization: { type: String, default: "" },
    title: { type: String, default: "" },
    phone: { type: String, default: "" },
    bio: { type: String, default: "" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ExaminerProfile", ExaminerProfileSchema);


