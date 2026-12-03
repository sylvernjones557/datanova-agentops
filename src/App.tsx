/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { HomePage } from './pages/HomePage';
import { PublicRegisterPage } from './pages/PublicRegisterPage';
import { RegisterSuccessPage } from './pages/RegisterSuccessPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminEvaluationsPage } from './pages/admin/AdminEvaluationsPage';
import { AdminJudgesPage } from './pages/admin/AdminJudgesPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminQrRegistrationPage } from './pages/admin/AdminQrRegistrationPage';
import { AdminRegistrationsPage } from './pages/admin/AdminRegistrationsPage';
import { AdminResultsPage } from './pages/admin/AdminResultsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminSubmissionsPage } from './pages/admin/AdminSubmissionsPage';
import { AdminTeamsPage } from './pages/admin/AdminTeamsPage';
import { JudgeDashboardPage } from './pages/judge/JudgeDashboardPage';
import { JudgeEvaluatePage } from './pages/judge/JudgeEvaluatePage';
import { JudgeEvaluationsPage } from './pages/judge/JudgeEvaluationsPage';
import { JudgeLoginPage } from './pages/judge/JudgeLoginPage';
import { JudgeTeamsPage } from './pages/judge/JudgeTeamsPage';
import type { UserRole } from './types/datanova';

function RequireRole({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || user.role !== role) {
    return <Navigate to={role === 'ADMIN' ? '/admin/login' : '/judge/login'} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/register" element={<PublicRegisterPage />} />
            <Route path="/register/success" element={<RegisterSuccessPage />} />

            {/* Admin Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route
              path="/admin"
              element={<Navigate to="/admin/dashboard" replace />}
            />
            <Route
              path="/admin/dashboard"
              element={
                <RequireRole role="ADMIN">
                  <AdminDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/teams"
              element={
                <RequireRole role="ADMIN">
                  <AdminTeamsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/registrations"
              element={
                <RequireRole role="ADMIN">
                  <AdminRegistrationsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/qr-registration"
              element={
                <RequireRole role="ADMIN">
                  <AdminQrRegistrationPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/submissions"
              element={
                <RequireRole role="ADMIN">
                  <AdminSubmissionsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/judges"
              element={
                <RequireRole role="ADMIN">
                  <AdminJudgesPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/evaluations"
              element={
                <RequireRole role="ADMIN">
                  <AdminEvaluationsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/results"
              element={
                <RequireRole role="ADMIN">
                  <AdminResultsPage />
                </RequireRole>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <RequireRole role="ADMIN">
                  <AdminSettingsPage />
                </RequireRole>
              }
            />

            {/* Judge Routes */}
            <Route path="/judge/login" element={<JudgeLoginPage />} />
            <Route path="/judge" element={<Navigate to="/judge/dashboard" replace />} />
            <Route
              path="/judge/dashboard"
              element={
                <RequireRole role="JUDGE">
                  <JudgeDashboardPage />
                </RequireRole>
              }
            />
            <Route
              path="/judge/teams"
              element={
                <RequireRole role="JUDGE">
                  <JudgeTeamsPage />
                </RequireRole>
              }
            />
            <Route
              path="/judge/evaluate/:teamId"
              element={
                <RequireRole role="JUDGE">
                  <JudgeEvaluatePage />
                </RequireRole>
              }
            />
            <Route
              path="/judge/evaluations"
              element={
                <RequireRole role="JUDGE">
                  <JudgeEvaluationsPage />
                </RequireRole>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
