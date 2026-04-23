import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./index.css";
import "./App.css";
import App from "./App";
import { AuthProvider } from "./auth/AuthContext";
import LoginPage from "./pages/Login";
import SignupPage from "./pages/Signup";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";
import ExaminerDashboard from "./pages/ExaminerDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import StudentTestPage from "./pages/StudentTest";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Admin dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <App />
              </ProtectedRoute>
            }
          />

          {/* Examiner dashboard */}
          <Route
            path="/examiner"
            element={
              <RoleRoute allow={["examiner", "admin"]}>
                <ExaminerDashboard />
              </RoleRoute>
            }
          />

          {/* Student dashboard (enter test code) */}
          <Route
            path="/student"
            element={
              <RoleRoute allow={["user", "examiner", "admin"]}>
                <StudentDashboard />
              </RoleRoute>
            }
          />

          {/* Test page — accessed via testCode */}
          <Route path="/test/:testCode" element={<StudentTestPage />} />

          {/* Fallback → login */}
          <Route path="*" element={<LoginPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>
);
