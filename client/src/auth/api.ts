export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "user" | "examiner" | "admin";
};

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

export async function signup(input: { email: string; password: string; name?: string }) {
  return fetchJson<{ user: AuthUser }>("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export async function signupExaminer(input: { email: string; password: string; name?: string }) {
  return fetchJson<{ user: AuthUser }>("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, role: "examiner" })
  });
}

export async function login(input: { email: string; password: string }) {
  return fetchJson<{ user: AuthUser }>("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export async function logout() {
  return fetchJson<{ ok: true }>("/api/auth/logout", { method: "POST" });
}

export async function getAdminOverview() {
  return fetchJson<{ ok: true; services: { id: string; name: string; status: string }[] }>(
    "/api/admin/overview"
  );
}

export async function getExaminerMe() {
  return fetchJson<{
    user: AuthUser;
    profile:
      | null
      | { organization: string; title: string; phone: string; bio: string; updatedAt?: string };
  }>("/api/examiner/me");
}

export async function updateExaminerMe(input: {
  name?: string;
  organization?: string;
  title?: string;
  phone?: string;
  bio?: string;
}) {
  return fetchJson<{ ok: true; profile: any }>("/api/examiner/me", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export type ExaminerQuestion = {
  _id: string;
  prompt: string;
  choices: string[];
  answer: string;
  tags: string[];
  difficulty: "easy" | "medium" | "hard";
  createdAt: string;
};

export async function listExaminerQuestions() {
  return fetchJson<ExaminerQuestion[]>("/api/examiner/questions");
}

export async function createExaminerQuestion(input: {
  prompt: string;
  choices: string[];
  answer: string;
  tags: string[];
  difficulty: "easy" | "medium" | "hard";
}) {
  return fetchJson<ExaminerQuestion>("/api/examiner/questions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export async function deleteExaminerQuestion(id: string) {
  return fetchJson<{ ok: true }>(`/api/examiner/questions/${id}`, { method: "DELETE" });
}

export type Exam = {
  _id: string;
  testCode: string;
  title: string;
  questionLimit: number;
  active: boolean;
  createdAt: string;
};

export async function listExams() {
  return fetchJson<Exam[]>("/api/examiner/exams");
}

export async function createExam(input: { title: string; questionLimit: number }) {
  return fetchJson<Exam>("/api/examiner/exams", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

export async function deleteExam(id: string) {
  return fetchJson<{ ok: true }>(`/api/examiner/exams/${id}`, { method: "DELETE" });
}

// ── Submissions ──────────────────────────────────────────────────────────────

export type AnswerResult = {
  questionId: string;
  prompt: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
};

export type Submission = {
  _id: string;
  examId: string;
  testCode: string;
  studentId: string | null;
  studentName: string;
  studentEmail: string;
  answers: AnswerResult[];
  score: number;
  total: number;
  percentage: number;
  createdAt: string;
};

export type SubmitResult = {
  submissionId: string;
  score: number;
  total: number;
  percentage: number;
  answers: AnswerResult[];
};

/** Student submits test answers for server-side evaluation */
export async function submitTest(input: {
  testCode: string;
  answers: Record<string, string>;
}): Promise<SubmitResult> {
  return fetchJson<SubmitResult>("/api/submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

/** Student fetches their own past submission history */
export async function getMySubmissions(): Promise<Submission[]> {
  return fetchJson<Submission[]>("/api/submissions/mine");
}

/** Examiner fetches all submissions (optionally filtered by examId) */
export async function getExaminerSubmissions(examId?: string): Promise<Submission[]> {
  const url = examId
    ? `/api/examiner/submissions?examId=${examId}`
    : "/api/examiner/submissions";
  return fetchJson<Submission[]>(url);
}

/** Examiner fetches a single submission detail */
export async function getSubmissionDetail(id: string): Promise<Submission> {
  return fetchJson<Submission>(`/api/examiner/submissions/${id}`);
}
