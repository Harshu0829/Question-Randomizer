import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  createExaminerQuestion,
  deleteExaminerQuestion,
  getExaminerMe,
  listExaminerQuestions,
  updateExaminerMe,
  listExams,
  createExam,
  deleteExam,
  getExaminerSubmissions,
  type ExaminerQuestion,
  type Exam,
  type Submission,
} from "../auth/api";

type ProfileDraft = {
  name: string;
  organization: string;
  title: string;
  phone: string;
  bio: string;
};

function splitLines(text: string) {
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ExaminerDashboard() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"dashboard" | "questions" | "exams" | "results" | "settings">(
    "dashboard"
  );

  // Results tab state
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState<string | null>(null);
  const [filterExamId, setFilterExamId] = useState<string>("");
  const [expandedSub, setExpandedSub] = useState<string | null>(null);

  const [profile, setProfile] = useState<ProfileDraft>({
    name: user?.name || "",
    organization: "",
    title: "",
    phone: "",
    bio: "",
  });

  const [questionPrompt, setQuestionPrompt] = useState("");
  const [questionChoices, setQuestionChoices] = useState("");
  const [questionAnswer, setQuestionAnswer] = useState("");
  const [questionTags, setQuestionTags] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");

  const [questions, setQuestions] = useState<ExaminerQuestion[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);

  // New exam form state
  const [examTitle, setExamTitle] = useState("");
  const [examLimit, setExamLimit] = useState(10);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const tags = useMemo(
    () =>
      questionTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    [questionTags]
  );

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [me, qs, exs] = await Promise.all([
        getExaminerMe(),
        listExaminerQuestions(),
        listExams(),
      ]);
      setProfile((prev) => ({
        ...prev,
        name: me.user.name || prev.name,
        organization: me.profile?.organization || "",
        title: me.profile?.title || "",
        phone: me.profile?.phone || "",
        bio: me.profile?.bio || "",
      }));
      setQuestions(qs);
      setExams(exs);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load examiner data");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function onSaveProfile() {
    setLoading(true);
    setError(null);
    try {
      await updateExaminerMe(profile);
      await refresh();
      alert("Profile saved successfully");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save profile");
    } finally {
      setLoading(false);
    }
  }

  async function onCreateQuestion() {
    setLoading(true);
    setError(null);
    try {
      await createExaminerQuestion({
        prompt: questionPrompt,
        choices: splitLines(questionChoices),
        answer: questionAnswer,
        tags,
        difficulty,
      });
      setQuestionPrompt("");
      setQuestionChoices("");
      setQuestionAnswer("");
      setQuestionTags("");
      setDifficulty("medium");
      await refresh();
      setActiveTab("questions");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create question");
    } finally {
      setLoading(false);
    }
  }

  async function onDeleteQuestion(id: string) {
    if (!confirm("Are you sure you want to delete this question?")) return;
    setLoading(true);
    setError(null);
    try {
      await deleteExaminerQuestion(id);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete question");
    } finally {
      setLoading(false);
    }
  }

  async function onCreateExam() {
    if (questions.length === 0) {
      setError("You need at least one question before creating an exam.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const exam = await createExam({
        title: examTitle || "Untitled Exam",
        questionLimit: examLimit,
      });
      setExamTitle("");
      setExamLimit(10);
      await refresh();
      // Auto-copy the code
      navigator.clipboard.writeText(exam.testCode).catch(() => {});
      setCopiedCode(exam.testCode);
      setTimeout(() => setCopiedCode(null), 4000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create exam");
    } finally {
      setLoading(false);
    }
  }

  async function onDeleteExam(id: string) {
    if (!confirm("Delete this exam? Students will no longer be able to join with its code.")) return;
    setLoading(true);
    setError(null);
    try {
      await deleteExam(id);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete exam");
    } finally {
      setLoading(false);
    }
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  return (
    <div className="admin-root">
      <aside className="admin-sidebar">
        <div className="sidebar__brand">Examiner Panel</div>
        <nav className="sidebar__nav">
          <button
            className={`sidebar__item ${activeTab === "dashboard" ? "sidebar__item--active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            Dashboard
          </button>
          <button
            className={`sidebar__item ${activeTab === "questions" ? "sidebar__item--active" : ""}`}
            onClick={() => setActiveTab("questions")}
          >
            My Questions{" "}
            {questions.length > 0 && (
              <span
                style={{
                  marginLeft: "auto",
                  background: "rgba(99,102,241,0.3)",
                  color: "#a5b4fc",
                  borderRadius: "999px",
                  padding: "0.1rem 0.5rem",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                }}
              >
                {questions.length}
              </span>
            )}
          </button>
          <button
            className={`sidebar__item ${activeTab === "exams" ? "sidebar__item--active" : ""}`}
            onClick={() => setActiveTab("exams")}
          >
            Exams &amp; Codes{" "}
            {exams.length > 0 && (
              <span
                style={{
                  marginLeft: "auto",
                  background: "rgba(16,185,129,0.2)",
                  color: "#34d399",
                  borderRadius: "999px",
                  padding: "0.1rem 0.5rem",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                }}
              >
                {exams.length}
              </span>
            )}
          </button>
          <button
            className={`sidebar__item ${activeTab === "results" ? "sidebar__item--active" : ""}`}
            onClick={() => {
              setActiveTab("results");
              setResultsLoading(true);
              setResultsError(null);
              getExaminerSubmissions(filterExamId || undefined)
                .then(setSubmissions)
                .catch((e) => setResultsError(e instanceof Error ? e.message : "Failed to load results"))
                .finally(() => setResultsLoading(false));
            }}
          >
            Results
            {submissions.length > 0 && (
              <span style={{ marginLeft: "auto", background: "rgba(251,191,36,0.2)", color: "#fbbf24", borderRadius: "999px", padding: "0.1rem 0.5rem", fontSize: "0.7rem", fontWeight: 700 }}>
                {submissions.length}
              </span>
            )}
          </button>
          <button
            className={`sidebar__item ${activeTab === "settings" ? "sidebar__item--active" : ""}`}
            onClick={() => setActiveTab("settings")}
          >
            Settings
          </button>
        </nav>
        <div className="sidebar__footer">
          <div className="sidebar__label">Signed in</div>
          <div className="sidebar__pill">{user?.email}</div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1 className="admin-title">Examiner Dashboard</h1>
            <p className="admin-subtitle">Manage your questions and generate test codes for students.</p>
          </div>
          <div className="admin-header__meta">
            <button
              className="btn btn--outline"
              onClick={() => void logout()}
              disabled={loading}
              style={{ fontSize: "0.75rem", padding: "0.3rem 0.8rem" }}
            >
              Logout
            </button>
          </div>
        </header>

        {error ? <div className="alert alert--error fade-in">{error}</div> : null}

        {/* ── DASHBOARD TAB ── */}
        {activeTab === "dashboard" && (
          <section className="grid grid--two-columns fade-in">
            {/* Add question panel */}
            <div className="panel">
              <div className="panel__header">
                <div>
                  <h2 className="panel__title">Add a Question</h2>
                  <p className="panel__subtitle">Build your question bank.</p>
                </div>
              </div>
              <div className="panel__content panel__content--vertical">
                <label className="auth-label">
                  Prompt
                  <textarea
                    className="auth-input"
                    style={{ minHeight: 90, resize: "vertical" }}
                    value={questionPrompt}
                    onChange={(e) => setQuestionPrompt(e.target.value)}
                  />
                </label>
                <label className="auth-label">
                  Choices (one per line)
                  <textarea
                    className="auth-input"
                    style={{ minHeight: 80, resize: "vertical" }}
                    value={questionChoices}
                    onChange={(e) => setQuestionChoices(e.target.value)}
                  />
                </label>
                <label className="auth-label">
                  Answer
                  <input
                    className="auth-input"
                    value={questionAnswer}
                    onChange={(e) => setQuestionAnswer(e.target.value)}
                  />
                </label>
                <label className="auth-label">
                  Tags (comma separated)
                  <input
                    className="auth-input"
                    value={questionTags}
                    onChange={(e) => setQuestionTags(e.target.value)}
                  />
                </label>
                <label className="auth-label">
                  Difficulty
                  <select
                    className="auth-input"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </label>
                <button
                  className="btn btn--primary"
                  onClick={() => void onCreateQuestion()}
                  disabled={loading || !questionPrompt}
                >
                  {loading ? "Creating..." : "Create Question"}
                </button>
              </div>
            </div>

            {/* Overview panel */}
            <div className="panel" style={{ height: "fit-content" }}>
              <div className="panel__header">
                <div>
                  <h2 className="panel__title">Overview</h2>
                  <p className="panel__subtitle">Your exam stats at a glance.</p>
                </div>
              </div>
              <div className="panel__content panel__content--vertical">
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "0.75rem",
                    marginBottom: "0.75rem",
                  }}
                >
                  <div
                    style={{
                      background: "rgba(99,102,241,0.1)",
                      border: "1px solid rgba(99,102,241,0.2)",
                      borderRadius: "0.75rem",
                      padding: "1rem",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: "2rem", fontWeight: 800, color: "#a5b4fc" }}>
                      {questions.length}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.25rem" }}>
                      Questions
                    </div>
                  </div>
                  <div
                    style={{
                      background: "rgba(16,185,129,0.1)",
                      border: "1px solid rgba(16,185,129,0.2)",
                      borderRadius: "0.75rem",
                      padding: "1rem",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: "2rem", fontWeight: 800, color: "#34d399" }}>
                      {exams.length}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.25rem" }}>
                      Active Exams
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                  <button
                    className="btn btn--primary"
                    onClick={() => setActiveTab("exams")}
                    style={{ flex: 1 }}
                  >
                    Generate Test Code
                  </button>
                  <button
                    className="btn btn--outline"
                    onClick={() => setActiveTab("questions")}
                    style={{ flex: 1 }}
                  >
                    Manage Questions
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── QUESTIONS TAB ── */}
        {activeTab === "questions" && (
          <section className="panel fade-in">
            <div className="panel__header">
              <div>
                <h2 className="panel__title">My Questions</h2>
                <p className="panel__subtitle">Manage your bank ({questions.length}).</p>
              </div>
              <button className="btn btn--ghost" onClick={() => void refresh()} disabled={loading}>
                Refresh
              </button>
            </div>
            <div className="panel__content">
              {questions.length ? (
                <div style={{ display: "grid", gap: 10 }}>
                  {questions.map((q) => (
                    <div key={q._id} className="list-card">
                      <div style={{ minWidth: 0 }}>
                        <div className="list-card__title">{q.prompt}</div>
                        <div className="list-card__meta">
                          {q.difficulty.toUpperCase()} ·{" "}
                          {q.tags?.length ? q.tags.join(", ") : "no tags"}
                        </div>
                      </div>
                      <button
                        className="btn btn--danger"
                        onClick={() => void onDeleteQuestion(q._id)}
                        disabled={loading}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="panel__empty">
                  No questions yet. Create your first one in the Dashboard.
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── EXAMS TAB ── */}
        {activeTab === "exams" && (
          <section className="grid grid--two-columns fade-in">
            {/* Create exam */}
            <div className="panel" style={{ height: "fit-content" }}>
              <div className="panel__header">
                <div>
                  <h2 className="panel__title">Generate Test Code</h2>
                  <p className="panel__subtitle">
                    Each exam gets a unique 6-character code to share with students.
                  </p>
                </div>
              </div>
              <div className="panel__content panel__content--vertical">
                {copiedCode && (
                  <div
                    className="fade-in"
                    style={{
                      background: "rgba(16,185,129,0.1)",
                      border: "1px solid rgba(16,185,129,0.3)",
                      borderRadius: "0.75rem",
                      padding: "1rem",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ color: "#34d399", fontSize: "0.85rem", fontWeight: 600, marginBottom: "0.4rem" }}>
                      ✓ Code generated &amp; copied!
                    </div>
                    <div
                      style={{
                        fontSize: "2.2rem",
                        fontWeight: 800,
                        letterSpacing: "0.3em",
                        color: "#f8fafc",
                        fontFamily: "monospace",
                      }}
                    >
                      {copiedCode}
                    </div>
                    <div style={{ color: "#64748b", fontSize: "0.75rem", marginTop: "0.3rem" }}>
                      Share this code with your students
                    </div>
                  </div>
                )}

                <label className="auth-label">
                  Exam Title
                  <input
                    className="auth-input"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="e.g. Midterm – Chapter 3"
                  />
                </label>
                <label className="auth-label">
                  Number of Questions
                  <input
                    className="auth-input"
                    type="number"
                    min={1}
                    max={Math.min(questions.length || 1, 100)}
                    value={examLimit}
                    onChange={(e) => setExamLimit(Number(e.target.value))}
                  />
                  <span style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.25rem" }}>
                    You have {questions.length} question{questions.length !== 1 ? "s" : ""} in your
                    bank.
                  </span>
                </label>
                <button
                  className="btn btn--primary"
                  onClick={() => void onCreateExam()}
                  disabled={loading || questions.length === 0}
                >
                  {loading ? "Generating..." : "Generate Code"}
                </button>
                {questions.length === 0 && (
                  <div style={{ color: "#f87171", fontSize: "0.8rem" }}>
                    ⚠ Add questions first before generating an exam code.
                  </div>
                )}
              </div>
            </div>

            {/* Existing exams list */}
            <div className="panel">
              <div className="panel__header">
                <div>
                  <h2 className="panel__title">Active Exams</h2>
                  <p className="panel__subtitle">All your exam codes ({exams.length}).</p>
                </div>
                <button className="btn btn--ghost" onClick={() => void refresh()} disabled={loading}>
                  Refresh
                </button>
              </div>
              <div className="panel__content">
                {exams.length ? (
                  <div style={{ display: "grid", gap: 10 }}>
                    {exams.map((exam) => (
                      <div key={exam._id} className="list-card" style={{ alignItems: "center" }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="list-card__title">{exam.title}</div>
                          <div className="list-card__meta">
                            {exam.questionLimit} questions ·{" "}
                            {new Date(exam.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                          <button
                            onClick={() => copyCode(exam.testCode)}
                            style={{
                              background:
                                copiedCode === exam.testCode
                                  ? "rgba(16,185,129,0.15)"
                                  : "rgba(99,102,241,0.15)",
                              border: `1px solid ${
                                copiedCode === exam.testCode
                                  ? "rgba(16,185,129,0.4)"
                                  : "rgba(99,102,241,0.4)"
                              }`,
                              borderRadius: "0.5rem",
                              padding: "0.35rem 0.7rem",
                              color:
                                copiedCode === exam.testCode ? "#34d399" : "#a5b4fc",
                              fontSize: "1rem",
                              fontWeight: 800,
                              letterSpacing: "0.15em",
                              cursor: "pointer",
                              fontFamily: "monospace",
                              transition: "all 0.2s",
                            }}
                            title="Click to copy"
                          >
                            {copiedCode === exam.testCode ? "✓" : ""} {exam.testCode}
                          </button>
                          <button
                            className="btn btn--danger"
                            onClick={() => void onDeleteExam(exam._id)}
                            disabled={loading}
                            style={{ padding: "0.35rem 0.6rem", fontSize: "0.8rem" }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="panel__empty">
                    No exams yet. Generate your first code above.
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ── SETTINGS TAB ── */}
        {activeTab === "settings" && (
          <section className="panel fade-in" style={{ maxWidth: 600 }}>
            <div className="panel__header">
              <div>
                <h2 className="panel__title">Examiner Details</h2>
                <p className="panel__subtitle">Visible metadata on exam pages.</p>
              </div>
            </div>
            <div className="panel__content panel__content--vertical">
              <label className="auth-label">
                Display name
                <input
                  className="auth-input"
                  value={profile.name}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                />
              </label>
              <label className="auth-label">
                Organization
                <input
                  className="auth-input"
                  value={profile.organization}
                  onChange={(e) => setProfile({ ...profile, organization: e.target.value })}
                />
              </label>
              <label className="auth-label">
                Title
                <input
                  className="auth-input"
                  value={profile.title}
                  onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                />
              </label>
              <label className="auth-label">
                Phone
                <input
                  className="auth-input"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                />
              </label>
              <label className="auth-label">
                Short bio
                <textarea
                  className="auth-input"
                  style={{ minHeight: 110, resize: "vertical" }}
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                />
              </label>
              <button className="btn btn--primary" onClick={() => void onSaveProfile()} disabled={loading}>
                {loading ? "Saving..." : "Save details"}
              </button>
            </div>
          </section>
        )}

        {/* ── RESULTS TAB ── */}
        {activeTab === "results" && (
          <section className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
              <div>
                <h2 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.2rem" }}>Student Results</h2>
                <p style={{ color: "#94a3b8", fontSize: "0.85rem" }}>
                  {submissions.length} submission{submissions.length !== 1 ? "s" : ""} found
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
                <select
                  className="auth-input"
                  style={{ width: "auto", padding: "0.45rem 0.85rem", fontSize: "0.85rem" }}
                  value={filterExamId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFilterExamId(val);
                    setResultsLoading(true);
                    getExaminerSubmissions(val || undefined)
                      .then(setSubmissions)
                      .catch((err) => setResultsError(err instanceof Error ? err.message : "Error"))
                      .finally(() => setResultsLoading(false));
                  }}
                >
                  <option value="">All Exams</option>
                  {exams.map((ex) => (
                    <option key={ex._id} value={ex._id}>{ex.title} ({ex.testCode})</option>
                  ))}
                </select>
                <button className="btn btn--ghost" disabled={resultsLoading} onClick={() => {
                  setResultsLoading(true);
                  getExaminerSubmissions(filterExamId || undefined)
                    .then(setSubmissions)
                    .catch((e) => setResultsError(e instanceof Error ? e.message : "Error"))
                    .finally(() => setResultsLoading(false));
                }}>Refresh</button>
              </div>
            </div>

            {resultsLoading && <div className="panel__empty">Loading submissions…</div>}
            {resultsError && <div className="alert alert--error">{resultsError}</div>}
            {!resultsLoading && !resultsError && submissions.length === 0 && (
              <div className="panel"><div className="panel__empty">No submissions yet for your exams.</div></div>
            )}

            {!resultsLoading && submissions.map((s) => {
              const pct = s.percentage;
              const gradeColor = pct >= 80 ? "#34d399" : pct >= 50 ? "#fbbf24" : "#f87171";
              const grade = pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B" : pct >= 60 ? "C" : pct >= 50 ? "D" : "F";
              const isExpanded = expandedSub === s._id;

              return (
                <div key={s._id} className="panel" style={{ gap: "0.75rem", border: "1px solid rgba(255,255,255,0.06)" }}>
                  {/* Row: student + score */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.15rem" }}>
                        {s.studentName || "Anonymous"}
                      </div>
                      <div style={{ color: "#64748b", fontSize: "0.8rem" }}>
                        {s.studentEmail && <span>{s.studentEmail} · </span>}
                        Code: <span style={{ color: "#a5b4fc", fontFamily: "monospace", letterSpacing: "0.1em" }}>{s.testCode}</span>
                        {" · "}{new Date(s.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div style={{ width: 46, height: 46, borderRadius: "50%", border: `2px solid ${gradeColor}`, display: "flex", alignItems: "center", justifyContent: "center", background: `${gradeColor}15` }}>
                        <span style={{ color: gradeColor, fontWeight: 800, fontSize: "0.95rem" }}>{grade}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "#f8fafc", lineHeight: 1 }}>{s.score}/{s.total}</div>
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{pct}%</div>
                      </div>
                      <button
                        className="btn btn--ghost"
                        style={{ fontSize: "0.75rem", padding: "0.3rem 0.7rem" }}
                        onClick={() => setExpandedSub(isExpanded ? null : s._id)}
                      >
                        {isExpanded ? "Hide" : "Details"}
                      </button>
                    </div>
                  </div>

                  {/* Score bar */}
                  <div style={{ height: 5, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: pct >= 50 ? "linear-gradient(90deg,#10b981,#34d399)" : "linear-gradient(90deg,#ef4444,#f87171)", borderRadius: 999 }} />
                  </div>

                  {/* Expandable per-question breakdown */}
                  {isExpanded && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "0.75rem" }}>
                      {s.answers.map((a, i) => (
                        <div key={a.questionId} style={{ padding: "0.65rem 0.9rem", borderRadius: "0.5rem", background: a.isCorrect ? "rgba(52,211,153,0.06)" : "rgba(248,113,113,0.06)", border: `1px solid ${a.isCorrect ? "rgba(52,211,153,0.18)" : "rgba(248,113,113,0.18)"}` }}>
                          <div style={{ fontWeight: 500, fontSize: "0.875rem", marginBottom: "0.25rem" }}>Q{i + 1}. {a.prompt}</div>
                          <div style={{ fontSize: "0.78rem", display: "flex", flexWrap: "wrap", gap: "0.75rem", color: "#94a3b8" }}>
                            <span>Student: <strong style={{ color: a.isCorrect ? "#34d399" : "#f87171" }}>{a.selectedAnswer || "—"}</strong></span>
                            {!a.isCorrect && <span>· Correct: <strong style={{ color: "#34d399" }}>{a.correctAnswer}</strong></span>}
                            <span style={{ marginLeft: "auto" }}>{a.isCorrect ? "✅" : "❌"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
