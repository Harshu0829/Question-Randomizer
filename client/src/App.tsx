import { useCallback, useEffect, useState } from "react";
import "./App.css";
import { useAuth } from "./auth/AuthContext";

type Question = {
  _id: string;
  prompt: string;
  choices?: string[];
  answer?: string;
  tags?: string[];
};

type Health = {
  ok: boolean;
};

type ServiceStatus = "healthy" | "degraded" | "down" | "unknown";

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: "include", ...init });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      (body && typeof body === "object" && "message" in body && String((body as any).message)) ||
      `Request failed: ${res.status}`;
    throw new Error(message);
  }
  return body as T;
}

function statusToLabel(status: ServiceStatus) {
  switch (status) {
    case "healthy":
      return "Healthy";
    case "degraded":
      return "Degraded";
    case "down":
      return "Down";
    default:
      return "Unknown";
  }
}

function statusToClass(status: ServiceStatus) {
  switch (status) {
    case "healthy":
      return "badge badge--healthy";
    case "degraded":
      return "badge badge--degraded";
    case "down":
      return "badge badge--down";
    default:
      return "badge badge--unknown";
  }
}

function useHealthPoll(intervalMs = 15000) {
  const [status, setStatus] = useState<ServiceStatus>("unknown");
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const check = useCallback(async () => {
    try {
      const data = await fetchJson<Health>("/api/health");
      setStatus(data.ok ? "healthy" : "degraded");
    } catch {
      setStatus("down");
    } finally {
      setLastChecked(new Date());
    }
  }, []);

  useEffect(() => {
    void check();
    const id = setInterval(() => void check(), intervalMs);
    return () => clearInterval(id);
  }, [check, intervalMs]);

  return { status, lastChecked };
}

function RandomQuestionWidget() {
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRandom = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = await fetchJson<Question>("/api/questions/random");
      setQuestion(q);
    } catch (e) {
      setQuestion(null);
      setError(e instanceof Error ? e.message : "No questions available yet");
    } finally {
      setLoading(false);
    }
  }, []);

  const seedSample = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await fetchJson<Question>("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: "What is the output of `console.log(typeof null)`?",
          choices: ["\"null\"", "\"object\"", "\"undefined\"", "\"number\""],
          answer: "\"object\"",
          tags: ["javascript", "runtime"]
        })
      });
      await loadRandom();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to seed sample question");
    } finally {
      setLoading(false);
    }
  }, [loadRandom]);

  useEffect(() => {
    void loadRandom();
  }, [loadRandom]);

  return (
    <div className="panel">
      <div className="panel__header">
        <div>
          <h2 className="panel__title">Question Randomizer</h2>
          <p className="panel__subtitle">Live test of the questions service.</p>
        </div>
      </div>

      <div className="panel__content panel__content--vertical">
        <div className="panel__toolbar">
          <button onClick={loadRandom} disabled={loading} className="btn btn--primary">
            {loading ? "Loading..." : "Random question"}
          </button>
          <button onClick={seedSample} disabled={loading} className="btn btn--ghost">
            Seed sample
          </button>
        </div>

        {error && <div className="alert alert--error">{error}</div>}

        {question ? (
          <div className="question-card">
            <div className="question-card__prompt">{question.prompt}</div>
            {question.choices?.length ? (
              <ol className="question-card__choices">
                {question.choices.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ol>
            ) : null}
            {question.answer ? (
              <div className="question-card__answer">
                <span className="question-card__answer-label">Answer:</span> {question.answer}
              </div>
            ) : null}
          </div>
        ) : (
          !error && <div className="panel__empty">No question loaded yet.</div>
        )}
      </div>
    </div>
  );
}

function QuestionsAdminTab() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchQs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchJson<Question[]>("/api/questions");
      setQuestions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQs();
  }, [fetchQs]);

  async function deleteQ(id: string) {
    if (!confirm("Delete question globally?")) return;
    try {
      await fetchJson(`/api/questions/${id}`, { method: "DELETE" });
      fetchQs();
    } catch (e) {
      alert("Failed to delete question. Make sure you have admin rights.");
    }
  }

  return (
    <div className="panel" style={{ gridColumn: "1 / -1" }}>
      <div className="panel__header">
        <div>
          <h2 className="panel__title">Global Questions</h2>
          <p className="panel__subtitle">Manage the global pool of injected questions ({questions.length}).</p>
        </div>
        <button className="btn btn--ghost" onClick={fetchQs} disabled={loading}>Refresh List</button>
      </div>
      <div className="panel__content">
        {questions.length ? (
            <div style={{ display: "grid", gap: 10 }}>
              {questions.map((q) => (
                <div
                  key={q._id}
                  className="list-card"
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="list-card__title">{q.prompt}</div>
                    <div className="list-card__meta">
                      {q.tags?.length ? q.tags.join(", ") : "no tags"}
                    </div>
                  </div>
                  <button className="btn btn--danger" onClick={() => deleteQ(q._id)} disabled={loading}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="panel__empty">No questions found. Try adding some from the overview!</div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const { user, logout } = useAuth();
  const { status: apiStatus, lastChecked } = useHealthPoll();

  const [activeTab, setActiveTab] = useState<"overview" | "questions" | "logs" | "settings">("overview");

  const services: { id: string; name: string; description: string; status: ServiceStatus }[] = [
    {
      id: "api",
      name: "API Gateway",
      description: "Express REST API for questions and admin tools.",
      status: apiStatus
    },
    {
      id: "db",
      name: "MongoDB",
      description: "Primary data store for questions.",
      status: apiStatus === "healthy" ? "healthy" : apiStatus
    },
    {
      id: "jobs",
      name: "Background Jobs",
      description: "Scheduled cleanups / maintenance (placeholder).",
      status: "degraded"
    }
  ];

  return (
    <div className="admin-root">
      <aside className="admin-sidebar">
        <div className="sidebar__brand">Question Randomizer</div>
        <nav className="sidebar__nav">
          <button className={`sidebar__item ${activeTab === 'overview' ? 'sidebar__item--active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>
          <button className={`sidebar__item ${activeTab === 'questions' ? 'sidebar__item--active' : ''}`} onClick={() => setActiveTab('questions')}>Questions</button>
          <button className={`sidebar__item ${activeTab === 'logs' ? 'sidebar__item--active' : ''}`} onClick={() => setActiveTab('logs')}>Logs</button>
          <button className={`sidebar__item ${activeTab === 'settings' ? 'sidebar__item--active' : ''}`} onClick={() => setActiveTab('settings')}>Settings</button>
        </nav>
        <div className="sidebar__footer">
          <div className="sidebar__label">Environment</div>
          <div className="sidebar__pill">Development</div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1 className="admin-title">Admin Dashboard</h1>
            <p className="admin-subtitle">
              Monitor the health of your services and manage the platform in real time.
            </p>
          </div>
          <div className="admin-header__meta">
            <div style={{ marginBottom: 6 }}>
              <span className="user-email">{user?.email}</span>
              <span style={{ opacity: 0.7 }}> · </span>
              <button className="btn btn--outline" style={{ padding: "0.2rem 0.7rem", fontSize: "0.75rem" }} onClick={() => void logout()}>
                Logout
              </button>
            </div>
            <span className="admin-header__timestamp">
              Last checked: {lastChecked ? lastChecked.toLocaleTimeString() : "—"}
            </span>
          </div>
        </header>

        {activeTab === "overview" && (
          <div className="fade-in">
            <section className="grid grid--stats">
              {services.map((svc) => (
                <article key={svc.id} className="stat-card">
                  <div className="stat-card__header">
                    <div>
                      <h2 className="stat-card__title">{svc.name}</h2>
                      <p className="stat-card__subtitle">{svc.description}</p>
                    </div>
                    <span className={statusToClass(svc.status)}>{statusToLabel(svc.status)}</span>
                  </div>

                  <div className="stat-card__body">
                    <div className="stat-card__metric">
                      <span className="stat-card__metric-label">Requests / min</span>
                      <span className="stat-card__metric-value">—</span>
                    </div>
                    <div className="stat-card__metric">
                      <span className="stat-card__metric-label">Error rate</span>
                      <span className="stat-card__metric-value">—</span>
                    </div>
                    <div className="stat-card__meter">
                      <div className="stat-card__meter-fill" />
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <section className="grid grid--two-columns" style={{ marginTop: "1rem" }}>
              <RandomQuestionWidget />

              <div className="panel">
                <div className="panel__header">
                  <div>
                    <h2 className="panel__title">Recent Activity</h2>
                    <p className="panel__subtitle">
                      High-level log of the most important admin and system events.
                    </p>
                  </div>
                </div>
                <div className="panel__content">
                  <ul className="timeline">
                    <li className="timeline__item">
                      <div className="timeline__dot" />
                      <div>
                        <div className="timeline__title">Admin dashboard initialized</div>
                        <div className="timeline__subtitle">Your monitoring view is ready.</div>
                      </div>
                    </li>
                    <li className="timeline__item">
                      <div className="timeline__dot timeline__dot--muted" />
                      <div>
                        <div className="timeline__title">Service metrics</div>
                        <div className="timeline__subtitle">
                          Connect real metrics here (latency, throughput, error rate).
                        </div>
                      </div>
                    </li>
                    <li className="timeline__item">
                      <div className="timeline__dot timeline__dot--muted" />
                      <div>
                        <div className="timeline__title">Alerts</div>
                        <div className="timeline__subtitle">
                          Surface alerts when a service becomes degraded or unavailable.
                        </div>
                      </div>
                    </li>
                  </ul>
                </div>
              </div>
            </section>
          </div>
        )}

        {activeTab === "questions" && (
          <div className="fade-in">
            <section className="grid" style={{ gridTemplateColumns: "1fr" }}>
               <QuestionsAdminTab />
            </section>
          </div>
        )}

        {activeTab === "logs" && (
          <div className="fade-in">
            <section className="panel" style={{ gridColumn: "1 / -1" }}>
              <div className="panel__header">
                <div>
                  <h2 className="panel__title">System Logs</h2>
                  <p className="panel__subtitle">Centralized logs for the system</p>
                </div>
              </div>
              <div className="panel__content">
                <div className="panel__empty">Log streaming will be available in a future update.</div>
              </div>
            </section>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="fade-in">
            <section className="panel" style={{ gridColumn: "1 / -1" }}>
              <div className="panel__header">
                <div>
                  <h2 className="panel__title">Platform Settings</h2>
                  <p className="panel__subtitle">Global configuration for the Question Randomizer.</p>
                </div>
              </div>
              <div className="panel__content">
                 <div className="panel__empty">No additional settings available at this time.</div>
              </div>
            </section>
          </div>
        )}

      </main>
    </div>
  );
}
