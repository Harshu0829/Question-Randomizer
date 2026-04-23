import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { getMySubmissions, type Submission } from "../auth/api";

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<"join" | "results">("join");
  const [testCode, setTestCode] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingResults, setLoadingResults] = useState(false);
  const [resultsError, setResultsError] = useState<string | null>(null);

  // Load past results when Results tab is opened
  useEffect(() => {
    if (tab !== "results") return;
    setLoadingResults(true);
    setResultsError(null);
    getMySubmissions()
      .then(setSubmissions)
      .catch((e) => setResultsError(e instanceof Error ? e.message : "Failed to load results"))
      .finally(() => setLoadingResults(false));
  }, [tab]);

  async function onJoinTest(e: React.FormEvent) {
    e.preventDefault();
    const code = testCode.trim().toUpperCase();
    if (!code) { setJoinError("Please enter a test code."); return; }
    setJoining(true);
    setJoinError(null);
    try {
      const res = await fetch(`/api/test/${code}`);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message || "Invalid test code.");
      navigate(`/test/${code}`);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Failed to join test.");
    } finally {
      setJoining(false);
    }
  }

  function gradeLabel(pct: number) {
    if (pct >= 90) return { label: "A+", color: "#34d399" };
    if (pct >= 80) return { label: "A", color: "#34d399" };
    if (pct >= 70) return { label: "B", color: "#a3e635" };
    if (pct >= 60) return { label: "C", color: "#fbbf24" };
    if (pct >= 50) return { label: "D", color: "#fb923c" };
    return { label: "F", color: "#f87171" };
  }

  return (
    <div style={{ minHeight: "100vh", background: "radial-gradient(circle at top left, #0f1322, #04060d)", color: "#f8fafc", fontFamily: "Inter, sans-serif", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1.25rem 2rem", borderBottom: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: 36, height: 36, borderRadius: "10px", background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.1rem" }}>🎓</div>
          <span style={{ fontWeight: 700, fontSize: "1.1rem", letterSpacing: "-0.02em" }}>Student Portal</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <span style={{ color: "#94a3b8", fontSize: "0.875rem" }}>{user?.name || user?.email}</span>
          <button className="btn btn--outline" style={{ fontSize: "0.75rem", padding: "0.3rem 0.8rem" }} onClick={() => void logout()}>Logout</button>
        </div>
      </header>

      {/* Tab bar */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "0 2rem", background: "rgba(255,255,255,0.01)" }}>
        {(["join", "results"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ padding: "0.85rem 1.25rem", background: "transparent", border: "none", borderBottom: tab === t ? "2px solid #6366f1" : "2px solid transparent", color: tab === t ? "#a5b4fc" : "#64748b", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer", transition: "all 0.2s", fontFamily: "inherit" }}>
            {t === "join" ? "🎯 Join Exam" : "📊 My Results"}
          </button>
        ))}
      </div>

      {/* Main */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "3rem 1rem" }}>

        {/* ── Join Tab ── */}
        {tab === "join" && (
          <div style={{ width: "100%", maxWidth: 520, display: "flex", flexDirection: "column", gap: "2rem" }}>
            <div className="fade-in" style={{ textAlign: "center" }}>
              <h1 style={{ fontSize: "2.2rem", fontWeight: 800, letterSpacing: "-0.03em", marginBottom: "0.5rem", background: "linear-gradient(135deg, #e2e8f0, #818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Ready to take a test?
              </h1>
              <p style={{ color: "#94a3b8", fontSize: "1.05rem" }}>Enter the Test Code given by your examiner to join the exam.</p>
            </div>

            <div className="panel fade-in" style={{ animationDelay: "0.1s", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(99,102,241,0.25)" }}>
              <div className="panel__header">
                <div>
                  <h2 className="panel__title">Enter Test Code</h2>
                  <p className="panel__subtitle">Your examiner has provided a 6-character code.</p>
                </div>
              </div>
              <div className="panel__content panel__content--vertical">
                <form onSubmit={onJoinTest} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <input
                    className="auth-input test-code-input"
                    value={testCode}
                    onChange={(e) => { setTestCode(e.target.value.toUpperCase()); setJoinError(null); }}
                    placeholder="e.g. AB3XYZ"
                    maxLength={6}
                    autoFocus
                    autoComplete="off"
                  />
                  {joinError && <div className="auth-alert auth-alert--error">{joinError}</div>}
                  <button className="btn btn--primary" type="submit" disabled={joining || testCode.trim().length < 1} style={{ padding: "0.85rem", fontSize: "1rem", fontWeight: 600 }}>
                    {joining ? "Verifying…" : "Join Exam →"}
                  </button>
                </form>
              </div>
            </div>

            <div className="fade-in" style={{ animationDelay: "0.2s", background: "rgba(99,102,241,0.07)", border: "1px solid rgba(99,102,241,0.15)", borderRadius: "1rem", padding: "1.25rem 1.5rem", display: "flex", gap: "1rem" }}>
              <span style={{ fontSize: "1.5rem" }}>💡</span>
              <div>
                <div style={{ fontWeight: 600, marginBottom: "0.25rem", color: "#c7d2fe" }}>How it works</div>
                <div style={{ color: "#94a3b8", fontSize: "0.9rem", lineHeight: 1.6 }}>
                  Your examiner generates a unique Test Code per exam session. Enter that code and you'll go straight to the test. Results are saved automatically after submission.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Results Tab ── */}
        {tab === "results" && (
          <div style={{ width: "100%", maxWidth: 820, display: "flex", flexDirection: "column", gap: "1.5rem" }} className="fade-in">
            <div style={{ textAlign: "center" }}>
              <h1 style={{ fontSize: "1.9rem", fontWeight: 700, letterSpacing: "-0.02em", marginBottom: "0.25rem" }}>My Results</h1>
              <p style={{ color: "#94a3b8" }}>Your complete exam submission history.</p>
            </div>

            {loadingResults && (
              <div className="panel__empty">Loading your results…</div>
            )}

            {resultsError && (
              <div className="alert alert--error">{resultsError}</div>
            )}

            {!loadingResults && !resultsError && submissions.length === 0 && (
              <div className="panel">
                <div className="panel__empty">You haven't submitted any tests yet. Join an exam using a Test Code!</div>
              </div>
            )}

            {submissions.map((s) => {
              const { label, color } = gradeLabel(s.percentage);
              return (
                <div key={s._id} className="panel" style={{ gap: "1rem" }}>
                  {/* Top row */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "1.05rem", marginBottom: "0.2rem" }}>
                        Exam Code: <span style={{ color: "#a5b4fc", fontFamily: "monospace", letterSpacing: "0.12em" }}>{s.testCode}</span>
                      </div>
                      <div style={{ color: "#64748b", fontSize: "0.8rem" }}>
                        Submitted {new Date(s.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      {/* Grade badge */}
                      <div style={{ width: 52, height: 52, borderRadius: "50%", border: `3px solid ${color}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: `${color}15` }}>
                        <span style={{ color, fontWeight: 800, fontSize: "1rem", lineHeight: 1 }}>{label}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "#f8fafc", lineHeight: 1 }}>{s.score}/{s.total}</div>
                        <div style={{ fontSize: "0.8rem", color: "#64748b" }}>{s.percentage}%</div>
                      </div>
                    </div>
                  </div>

                  {/* Score bar */}
                  <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${s.percentage}%`, background: s.percentage >= 50 ? "linear-gradient(90deg,#10b981,#34d399)" : "linear-gradient(90deg,#ef4444,#f87171)", borderRadius: 999, transition: "width 1s ease" }} />
                  </div>

                  {/* Per-question breakdown */}
                  <details style={{ cursor: "pointer" }}>
                    <summary style={{ color: "#818cf8", fontSize: "0.85rem", fontWeight: 600, userSelect: "none", listStyle: "none", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                      <span>▶</span> View question breakdown ({s.answers.length} questions)
                    </summary>
                    <div style={{ marginTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      {s.answers.map((a, i) => (
                        <div key={a.questionId} style={{ padding: "0.75rem 1rem", borderRadius: "0.625rem", background: a.isCorrect ? "rgba(52,211,153,0.06)" : "rgba(248,113,113,0.06)", border: `1px solid ${a.isCorrect ? "rgba(52,211,153,0.2)" : "rgba(248,113,113,0.2)"}` }}>
                          <div style={{ fontWeight: 500, fontSize: "0.9rem", marginBottom: "0.3rem" }}>Q{i + 1}. {a.prompt}</div>
                          <div style={{ fontSize: "0.8rem", display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                            <span style={{ color: "#94a3b8" }}>Your answer: <strong style={{ color: a.isCorrect ? "#34d399" : "#f87171" }}>{a.selectedAnswer || "—"}</strong></span>
                            {!a.isCorrect && <span style={{ color: "#94a3b8" }}>· Correct: <strong style={{ color: "#34d399" }}>{a.correctAnswer}</strong></span>}
                            <span style={{ marginLeft: "auto" }}>{a.isCorrect ? "✅" : "❌"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
