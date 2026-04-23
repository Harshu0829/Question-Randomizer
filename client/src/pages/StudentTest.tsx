import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { submitTest, type AnswerResult, type SubmitResult } from "../auth/api";

type ExaminerQuestion = {
  _id: string;
  prompt: string;
  choices: string[];
  answer: string;
  tags: string[];
  difficulty: "easy" | "medium" | "hard";
};

type TestData = {
  examinerName: string;
  organization: string;
  testTitle: string;
  testCode: string;
  questions: ExaminerQuestion[];
};

const difficultyColor: Record<string, string> = {
  easy: "#34d399",
  medium: "#fbbf24",
  hard: "#f87171",
};

export default function StudentTestPage() {
  const { testCode } = useParams<{ testCode: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<TestData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // After submission the server returns evaluated result
  const [result, setResult] = useState<SubmitResult | null>(null);
  // Map questionId → AnswerResult for fast lookup during result display
  const resultMap = useRef<Record<string, AnswerResult>>({});

  useEffect(() => {
    if (!testCode) return;
    fetch(`/api/test/${testCode.toUpperCase()}`)
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        if (!ok) throw new Error(body.message || "Failed to load test");
        setData(body);
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [testCode]);

  async function onSubmit() {
    if (!data || !testCode) return;
    if (
      Object.keys(answers).length < data.questions.length &&
      !confirm("You have unanswered questions. Submit anyway?")
    )
      return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await submitTest({ testCode: testCode.toUpperCase(), answers });
      // Build a fast lookup map
      const map: Record<string, AnswerResult> = {};
      res.answers.forEach((a) => { map[a.questionId] = a; });
      resultMap.current = map;
      setResult(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  /* ─── Loading state ─── */
  if (loading) {
    return (
      <div className="auth-shell">
        <div style={{ textAlign: "center" }}>
          <div className="spinner" style={{ margin: "0 auto 1rem" }} />
          <h2 style={{ color: "#e2e8f0", fontWeight: 500 }}>Initializing Test Session…</h2>
        </div>
      </div>
    );
  }

  /* ─── Load error ─── */
  if (loadError || !data) {
    return (
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: "center" }}>
          <h2 style={{ marginBottom: "1rem" }}>Test Not Found</h2>
          <div className="alert alert--error">{loadError}</div>
          <button className="btn btn--outline" style={{ marginTop: "1.25rem" }} onClick={() => navigate("/student")}>
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const answered = Object.keys(answers).length;
  const total = data.questions.length;
  const progressPct = total > 0 ? Math.round((answered / total) * 100) : 0;

  return (
    <div style={{ minHeight: "100vh", background: "radial-gradient(circle at top left, #0f1322, #04060d)", color: "#f8fafc", padding: "3rem 1rem", fontFamily: "Inter, sans-serif" }}>
      <div style={{ maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: "2rem" }}>

        {/* ── Header ── */}
        <header style={{ textAlign: "center" }} className="fade-in">
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)", borderRadius: "999px", padding: "0.35rem 1rem", fontSize: "0.8rem", color: "#a5b4fc", fontWeight: 600, letterSpacing: "0.08em", marginBottom: "1rem" }}>
            TEST CODE: {data.testCode}
          </div>
          <h1 style={{ fontSize: "2.2rem", fontWeight: 700, marginBottom: "0.25rem", letterSpacing: "-0.02em" }}>
            {data.testTitle}
          </h1>
          <p style={{ color: "#94a3b8", fontSize: "1rem" }}>
            {data.examinerName}{data.organization ? ` · ${data.organization}` : ""}
          </p>
          <p style={{ color: "#64748b", fontSize: "0.85rem", marginTop: "0.25rem" }}>
            {total} question{total !== 1 ? "s" : ""}
          </p>
        </header>

        {/* ── Result banner (after submission) ── */}
        {result && (
          <div className="panel fade-in" style={{ textAlign: "center", border: `1px solid ${result.percentage >= 50 ? "rgba(52,211,153,0.4)" : "rgba(248,113,113,0.4)"}`, background: `${result.percentage >= 50 ? "rgba(52,211,153,0.05)" : "rgba(248,113,113,0.05)"}` }}>
            <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>
              {result.percentage === 100 ? "🏆" : result.percentage >= 80 ? "🎯" : result.percentage >= 50 ? "💪" : "📚"}
            </div>
            <h2 style={{ fontSize: "1.6rem", color: result.percentage >= 50 ? "#34d399" : "#f87171", marginBottom: "0.4rem" }}>
              {result.percentage >= 80 ? "Excellent!" : result.percentage >= 50 ? "Good Effort!" : "Keep Practicing!"}
            </h2>
            <p style={{ fontSize: "1.2rem", color: "#e2e8f0" }}>
              You scored{" "}
              <strong style={{ fontSize: "1.6rem", color: "#f8fafc" }}>{result.score}</strong>
              {" "}/ {result.total}
              <span style={{ color: "#94a3b8", fontSize: "1rem" }}> ({result.percentage}%)</span>
            </p>
            <div style={{ margin: "1rem auto", maxWidth: 300, height: 8, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${result.percentage}%`, background: result.percentage >= 50 ? "linear-gradient(90deg,#10b981,#34d399)" : "linear-gradient(90deg,#ef4444,#f87171)", borderRadius: 999, transition: "width 1s ease" }} />
            </div>
            <button className="btn btn--outline" style={{ marginTop: "0.75rem" }} onClick={() => navigate("/student")}>
              ← Back to Dashboard
            </button>
          </div>
        )}

        {/* ── Progress bar (before submission) ── */}
        {!result && (
          <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: "0.75rem", padding: "0.75rem 1.25rem", border: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: "1rem" }}>
            <span style={{ fontSize: "0.85rem", color: "#94a3b8", whiteSpace: "nowrap" }}>
              {answered} / {total} answered
            </span>
            <div style={{ flex: 1, height: 6, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${progressPct}%`, background: "linear-gradient(90deg,#6366f1,#a855f7)", borderRadius: 999, transition: "width 0.3s ease" }} />
            </div>
            <span style={{ fontSize: "0.85rem", color: "#6366f1", fontWeight: 600, whiteSpace: "nowrap" }}>{progressPct}%</span>
          </div>
        )}

        {/* ── Questions ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {data.questions.map((q, index) => {
            const ar = resultMap.current[q._id];
            const isCorrect = ar?.isCorrect;
            const isWrong = ar && !ar.isCorrect && ar.selectedAnswer !== "";
            const isMissed = ar && !ar.isCorrect && ar.selectedAnswer === "";

            return (
              <div key={q._id} className="panel fade-in" style={{ animationDelay: `${index * 0.04}s`, border: result ? `1px solid ${isCorrect ? "rgba(52,211,153,0.3)" : "rgba(248,113,113,0.25)"}` : undefined }}>
                <div style={{ marginBottom: "1rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <div style={{ fontSize: "0.8rem", color: "#818cf8", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Question {index + 1}
                    </div>
                    <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "0.15rem 0.5rem", borderRadius: 999, background: `${difficultyColor[q.difficulty]}20`, color: difficultyColor[q.difficulty], border: `1px solid ${difficultyColor[q.difficulty]}40`, textTransform: "uppercase" }}>
                      {q.difficulty}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "1.12rem", fontWeight: 500, lineHeight: 1.5 }}>{q.prompt}</h3>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  {q.choices.map((c) => {
                    const isSelected = answers[q._id] === c;
                    const isAnswer = result && ar?.correctAnswer === c;
                    let bg = "rgba(255,255,255,0.03)";
                    let border = "1px solid transparent";
                    if (result && isAnswer) { bg = "rgba(52,211,153,0.1)"; border = "1px solid rgba(52,211,153,0.4)"; }
                    else if (result && isSelected && !isCorrect) { bg = "rgba(248,113,113,0.1)"; border = "1px solid rgba(248,113,113,0.4)"; }
                    else if (!result && isSelected) { bg = "rgba(99,102,241,0.2)"; border = "1px solid rgba(99,102,241,0.5)"; }

                    return (
                      <label key={c} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.85rem 1rem", borderRadius: "0.75rem", background: bg, border, cursor: result ? "default" : "pointer", transition: "all 0.2s ease" }}>
                        <input type="radio" name={q._id} value={c} disabled={!!result} checked={isSelected} onChange={() => setAnswers({ ...answers, [q._id]: c })} style={{ accentColor: "#6366f1", transform: "scale(1.2)" }} />
                        <span style={{ fontSize: "1rem", flex: 1 }}>{c}</span>
                        {result && isAnswer && <span style={{ color: "#34d399", fontSize: "0.85rem", fontWeight: 700 }}>✓ Correct</span>}
                        {result && isSelected && !isCorrect && c !== ar?.correctAnswer && <span style={{ color: "#f87171", fontSize: "0.85rem" }}>✗</span>}
                      </label>
                    );
                  })}
                </div>

                {result && isMissed && (
                  <div style={{ marginTop: "0.75rem", padding: "0.65rem 1rem", borderRadius: "0.5rem", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5", fontSize: "0.875rem" }}>
                    ⚠ Not answered — Correct answer: <strong style={{ color: "#f8fafc" }}>{ar?.correctAnswer}</strong>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Submit button ── */}
        {!result && (
          <div style={{ textAlign: "center", paddingBottom: "3rem" }}>
            {submitError && <div className="alert alert--error" style={{ marginBottom: "1rem" }}>{submitError}</div>}
            <button className="btn btn--primary" style={{ padding: "0.9rem 2.5rem", fontSize: "1.1rem" }} disabled={submitting} onClick={onSubmit}>
              {submitting ? "Submitting…" : "Submit Assessment"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
