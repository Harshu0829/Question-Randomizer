const express = require("express");
const bcrypt = require("bcryptjs");
const passport = require("passport");

const User = require("../models/User");
const { signAccessToken } = require("../auth/jwt");

const router = express.Router();

function setAuthCookie(res, token) {
  res.cookie("access_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function publicUser(u) {
  return { id: String(u._id), email: u.email || "", name: u.name || "", role: u.role };
}

router.post("/signup", async (req, res) => {
  const { email, password, name, role: requestedRole } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) return res.status(409).json({ message: "Email already in use" });

  const passwordHash = await bcrypt.hash(String(password), 10);

  const bootstrapAdminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
  const role =
    bootstrapAdminEmail && String(email).toLowerCase() === bootstrapAdminEmail
      ? "admin"
      : requestedRole === "examiner"
        ? "examiner"
        : "user";

  const user = await User.create({
    email: String(email).toLowerCase(),
    passwordHash,
    name: name ? String(name) : "",
    role
  });

  const token = signAccessToken(user);
  setAuthCookie(res, token);
  res.status(201).json({ user: publicUser(user), token });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "Email and password required" });

  const user = await User.findOne({ email: String(email).toLowerCase() });
  if (!user || !user.passwordHash) return res.status(401).json({ message: "Invalid credentials" });

  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) return res.status(401).json({ message: "Invalid credentials" });

  const token = signAccessToken(user);
  setAuthCookie(res, token);
  res.json({ user: publicUser(user), token });
});

router.post("/logout", async (req, res) => {
  res.clearCookie("access_token");
  res.json({ ok: true });
});

router.get("/me", async (req, res) => {
  // Lightweight: if cookie token is invalid, client can treat as logged out.
  // The real check is in requireAuth middleware for protected routes.
  res.json({ ok: true });
});

// OAuth start
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));
router.get("/github", passport.authenticate("github", { scope: ["user:email"] }));

// OAuth callbacks
router.get(
  "/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/login" }),
  (req, res) => {
    const token = signAccessToken(req.user);
    setAuthCookie(res, token);
    res.redirect("/admin");
  }
);

router.get(
  "/github/callback",
  passport.authenticate("github", { session: false, failureRedirect: "/login" }),
  (req, res) => {
    const token = signAccessToken(req.user);
    setAuthCookie(res, token);
    res.redirect("/admin");
  }
);

module.exports = router;


