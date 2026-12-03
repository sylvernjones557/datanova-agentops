import type {
  AdminDashboardData,
  AdminEvaluationSummaryRow,
  AuditLogEntry,
  AuthUser,
  EvaluationRecord,
  EventSettings,
  JudgeAccountSummary,
  JudgeDashboardData,
  JudgeId,
  PublicEventInfo,
  RegistrationStatus,
  ResultRow,
  TeamRecord,
} from '../types/datanova';

// Session token held strictly in memory (never in localStorage or sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorMessage = `Request failed (${res.status})`;
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData?.error) errorMessage = errData.error;
    } catch {
      // Fallback to status text
    }
    throw new Error(errorMessage);
  }

  return (await res.json()) as T;
}

export function registerPublicTeamWithProgress(
  formData: FormData,
  onProgress: (percent: number) => void
): Promise<{
  teamId: string;
  teamName: string;
  projectTitle: string;
  registrationStatus: string;
  message: string;
}> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/public/register');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve(data);
        } else {
          reject(new Error(data.error || `Registration failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Registration failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during registration upload.'));
    xhr.send(formData);
  });
}

export async function downloadTeamPpt(teamId: string, fallbackFileName?: string | null) {
  const headers = new Headers();
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  const res = await fetch(`/api/teams/${encodeURIComponent(teamId)}/ppt`, { headers });
  if (!res.ok) {
    let msg = 'Unable to download presentation file.';
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) msg = data.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = /filename="([^"]+)"/.exec(disposition);
  const fileName = match?.[1] || fallbackFileName || `${teamId}_presentation.pptx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadResultsCsv() {
  const headers = new Headers();
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  const res = await fetch('/api/admin/results/export', { headers });
  if (!res.ok) {
    throw new Error('Unable to export CSV results.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'DATA_NOVA_Results.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const api = {
  // Public
  getPublicEventInfo: () => apiRequest<PublicEventInfo>('/api/public/event-info'),

  // Auth
  getAdminStatus: () =>
    apiRequest<{ setupRequired: boolean; envConfigured: boolean }>('/api/auth/admin-status'),
  setupAdmin: (email: string, password: string) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/admin-setup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string, portal: 'ADMIN' | 'JUDGE') =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, portal }),
    }),
  getMe: () => apiRequest<{ user: AuthUser }>('/api/auth/me'),

  // Admin
  getAdminDashboard: () => apiRequest<AdminDashboardData>('/api/admin/dashboard'),
  getAdminTeams: () => apiRequest<{ teams: TeamRecord[] }>('/api/admin/teams'),
  createManualTeam: (formData: FormData) =>
    apiRequest<{ team: TeamRecord }>('/api/admin/teams', {
      method: 'POST',
      body: formData,
    }),
  updateTeam: (
    teamId: string,
    payload: {
      teamName: string;
      collegeName: string;
      department: string;
      projectTitle: string;
      p1Name: string;
      p1Mobile: string;
      p1Email: string;
      p2Name: string;
      p2Mobile: string;
      p2Email: string;
      registrationStatus: RegistrationStatus;
    }
  ) =>
    apiRequest<{ team: TeamRecord }>(`/api/admin/teams/${encodeURIComponent(teamId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateTeamStatus: (teamId: string, registrationStatus: RegistrationStatus) =>
    apiRequest<{ team: TeamRecord }>(`/api/admin/teams/${encodeURIComponent(teamId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ registrationStatus }),
    }),
  deleteTeam: (teamId: string) =>
    apiRequest<{ deleted: boolean }>(`/api/admin/teams/${encodeURIComponent(teamId)}`, {
      method: 'DELETE',
    }),
  uploadTeamPpt: (teamId: string, file: File) => {
    const fd = new FormData();
    fd.append('pptFile', file);
    return apiRequest<{ team: TeamRecord }>(`/api/admin/teams/${encodeURIComponent(teamId)}/ppt`, {
      method: 'POST',
      body: fd,
    });
  },
  togglePptVerify: (teamId: string) =>
    apiRequest<{ team: TeamRecord }>(`/api/admin/teams/${encodeURIComponent(teamId)}/ppt-verify`, {
      method: 'PATCH',
    }),

  // Judge Management
  getAdminJudges: () => apiRequest<{ judges: JudgeAccountSummary[] }>('/api/admin/judges'),
  provisionJudge: (judgeId: JudgeId, email: string, password: string) =>
    apiRequest<{ success: boolean }>(`/api/admin/judges/${judgeId}/provision`, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  toggleJudgeStatus: (judgeId: JudgeId, isActive: boolean) =>
    apiRequest<{ success: boolean; isActive: boolean }>(`/api/admin/judges/${judgeId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  resetJudgePassword: (judgeId: JudgeId, password: string) =>
    apiRequest<{ success: boolean }>(`/api/admin/judges/${judgeId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  // Admin Evaluations & Audit Logs
  getAdminEvaluations: () =>
    apiRequest<{
      totalApprovedTeams: number;
      judge1: { label: 'Judge 1'; totalTeams: number; completed: number; pending: number; percentage: number };
      judge2: { label: 'Judge 2'; totalTeams: number; completed: number; pending: number; percentage: number };
      evaluations: AdminEvaluationSummaryRow[];
    }>('/api/admin/evaluations'),
  reopenEvaluation: (teamId: string, judgeId: JudgeId) =>
    apiRequest<{ success: boolean }>(`/api/admin/evaluations/${encodeURIComponent(teamId)}/${judgeId}/reopen`, {
      method: 'POST',
    }),
  getAuditLogs: () => apiRequest<{ logs: AuditLogEntry[] }>('/api/admin/audit-logs'),

  // Results & Settings
  getAdminResults: () =>
    apiRequest<{
      results: ResultRow[];
      resultsFinalized: boolean;
      resultsFinalizedAt: string | null;
    }>('/api/admin/results'),
  finalizeResults: (finalize: boolean) =>
    apiRequest<{ resultsFinalized: boolean; resultsFinalizedAt: string | null }>('/api/admin/results/finalize', {
      method: 'POST',
      body: JSON.stringify({ finalize }),
    }),
  getAdminSettings: () => apiRequest<{ settings: EventSettings }>('/api/admin/settings'),
  updateAdminSettings: (payload: Partial<EventSettings>) =>
    apiRequest<{ settings: EventSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Judge Portal
  getJudgeDashboard: () => apiRequest<JudgeDashboardData>('/api/judge/dashboard'),
  getJudgeTeam: (teamId: string) =>
    apiRequest<{ team: TeamRecord; myEvaluation: EvaluationRecord | null }>(
      `/api/judge/teams/${encodeURIComponent(teamId)}`
    ),
  saveJudgeEvaluation: (
    teamId: string,
    payload: {
      technicalDepth: number;
      innovation: number;
      problemIdentification: number;
      resultsDemonstration: number;
      presentationQA: number;
      feedback: string;
      criteriaFeedback: Record<string, string>;
      submit: boolean;
    }
  ) =>
    apiRequest<{ evaluation: EvaluationRecord }>(`/api/judge/evaluate/${encodeURIComponent(teamId)}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getJudgeEvaluations: () =>
    apiRequest<{
      evaluations: Array<
        EvaluationRecord & {
          teamName: string;
          collegeName: string;
          department: string;
          projectTitle: string;
        }
      >;
    }>('/api/judge/evaluations'),
};
