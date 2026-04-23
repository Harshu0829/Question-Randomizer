import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function ExaminerSignupPage() {
  const { signupExaminer } = useAuth();
  const navigate = useNavigate();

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
      await signupExaminer(name, email, password);
      navigate("/examiner", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Examiner Sign up</h1>
          <p className="auth-subtitle">Create an examiner account to add questions.</p>
        </div>

        <form onSubmit={onSubmit} className="auth-form">
          <label className="auth-label">
            Name
            <input className="auth-input" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="auth-label">
            Email
            <input
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
            />
          </label>
          <label className="auth-label">
            Password
            <input
              className="auth-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              minLength={8}
              required
            />
          </label>

          {error ? <div className="auth-alert auth-alert--error">{error}</div> : null}

          <button className="btn btn--primary auth-submit" disabled={loading} type="submit">
            {loading ? "Creating..." : "Create examiner account"}
          </button>
        </form>

        <div className="auth-footer">
          <span>Already have an account?</span> <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}


