const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const passport = require("passport");
require("dotenv").config();

const { connectToDb } = require("./db");
const questionsRouter = require("./routes/questions");
const authRouter = require("./routes/auth");
const { setupPassport } = require("./auth/passport");
const { requireAdmin, requireExaminer, requireAuth } = require("./auth/middleware");
const examinerRouter = require("./routes/examiner");
const testRouter = require("./routes/test");
const submissionsRouter = require("./routes/submissions");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
setupPassport();
app.use(passport.initialize());

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/questions", questionsRouter);
app.use("/api/test", testRouter);
app.use("/api/submissions", submissionsRouter);

// Example protected admin endpoint for monitoring/metrics
app.get("/api/admin/overview", requireAdmin, (req, res) => {
  res.json({
    ok: true,
    services: [
      { id: "api", name: "API Gateway", status: "healthy" },
      { id: "db", name: "MongoDB", status: "healthy" }
    ]
  });
});

// Examiner dashboard APIs
app.use("/api/examiner", requireAuth, requireExaminer, examinerRouter);

// Serve the client build in production
if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(__dirname, "..", "..", "client", "dist");
  app.use(express.static(clientDist));
  app.get("*", (req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

const PORT = Number(process.env.PORT || 5000);

(async () => {
  try {
    await connectToDb(process.env.MONGODB_URI);
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  }
})();


