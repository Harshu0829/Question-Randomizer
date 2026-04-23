const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    email: { type: String, index: true, unique: true, sparse: true, trim: true, lowercase: true },
    passwordHash: { type: String, default: "" },
    name: { type: String, default: "" },
    role: { type: String, enum: ["user", "examiner", "admin"], default: "user" },
    providers: {
      google: {
        id: { type: String, default: "" }
      },
      github: {
        id: { type: String, default: "" }
      }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);


