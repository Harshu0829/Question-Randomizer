import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

type RoleTab = "student" | "examiner";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<RoleTab>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const u = await login(email, password);
      if (u.role === "admin") {
        navigate("/admin", { replace: true });
      } else if (u.role === "examiner") {
        navigate("/examiner", { replace: true });
      } else {
        // student
        navigate("/student", { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card" style={{ maxWidth: 440 }}>
        <div className="auth-header">
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">Sign in to your account to continue.</p>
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

        <form onSubmit={onSubmit} className="auth-form">
          <label className="auth-label">
            Email
            <input
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              required
              placeholder={role === "student" ? "student@mail.com" : "examiner@mail.com"}
            />
          </label>

          <label className="auth-label">
            Password
            <input
              className="auth-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="current-password"
              required
            />
          </label>

          {error ? <div className="auth-alert auth-alert--error">{error}</div> : null}

          <button className="btn btn--primary auth-submit" disabled={loading} type="submit">
            {loading ? "Signing in..." : `Sign in as ${role === "student" ? "Student" : "Examiner"}`}
          </button>
        </form>

        <div className="auth-footer">
          <span>Don't have an account?</span>{" "}
          <Link to={role === "student" ? "/signup" : "/examiner-signup"}>
            Create {role === "student" ? "student" : "examiner"} account
          </Link>
        </div>
      </div>
    </div>
  );
}
