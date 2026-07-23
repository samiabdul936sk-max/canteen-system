import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext.jsx";

import Landing from "./pages/Landing.jsx";
import TeacherLogin from "./pages/TeacherLogin.jsx";
import TeacherRegister from "./pages/TeacherRegister.jsx";
import Admin1Login from "./pages/Admin1Login.jsx";
import Admin2Login from "./pages/Admin2Login.jsx";
import TeacherDashboard from "./pages/TeacherDashboard.jsx";
import Admin1Dashboard from "./pages/Admin1Dashboard.jsx";
import Admin2Dashboard from "./pages/Admin2Dashboard.jsx";

function Protected({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/teacher/login" element={<TeacherLogin />} />
      <Route path="/teacher/register" element={<TeacherRegister />} />
      <Route path="/admin1/login" element={<Admin1Login />} />
      <Route path="/admin2/login" element={<Admin2Login />} />

      <Route
        path="/teacher/dashboard"
        element={
          <Protected role="teacher">
            <TeacherDashboard />
          </Protected>
        }
      />
      <Route
        path="/admin1/dashboard"
        element={
          <Protected role="admin1">
            <Admin1Dashboard />
          </Protected>
        }
      />
      <Route
        path="/admin2/dashboard"
        element={
          <Protected role="admin2">
            <Admin2Dashboard />
          </Protected>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
