import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

type RoleTab = "student" | "examiner";

export default function SignupPage() {
  const { signup, signupExaminer } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<RoleTab>("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (role === "examiner") {
        await signupExaminer(name, email, password);
        navigate("/examiner", { replace: true });
      } else {
        const u = await signup(name, email, password);
        if (u.role === "admin") navigate("/admin", { replace: true });
        else navigate("/student", { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card" style={{ maxWidth: 440 }}>
        <div className="auth-header">
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">Join the platform and get started.</p>
        </div>

        {/* Role selector */}
        <div className="role-tabs">
          <button
            type="button"
            className={`role-tab ${role === "student" ? "role-tab--active" : ""}`}
            onClick={() => setRole("student")}
          >
            <span className="role-tab__icon">🎓</span>
            Student
          </button>
          <button
            type="button"
            className={`role-tab ${role === "examiner" ? "role-tab--active" : ""}`}
            onClick={() => setRole("examiner")}
          >
            <span className="role-tab__icon">📋</span>
            Examiner
          </button>
        </div>

        <div className="role-description">
          {role === "student"
            ? "Students can join exams using a Test Code provided by their examiner."
            : "Examiners can create question banks and generate Test Codes for students."}
        </div>

        <form onSubmit={onSubmit} className="auth-form">
          <label className="auth-label">
            Full Name
            <input
              className="auth-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              type="text"
              autoComplete="name"
              placeholder="Your name"
            />
          </label>

          <label className="auth-label">
            Email
            <input
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              required
              placeholder="you@mail.com"
            />
          </label>

          <label className="auth-label">
            Password
            <input
              className="auth-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="Minimum 8 characters"
            />
          </label>

          {error ? <div className="auth-alert auth-alert--error">{error}</div> : null}

          <button className="btn btn--primary auth-submit" disabled={loading} type="submit">
            {loading
              ? "Creating..."
              : `Create ${role === "student" ? "Student" : "Examiner"} Account`}
          </button>
        </form>

        <div className="auth-footer">
          <span>Already have an account?</span> <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
