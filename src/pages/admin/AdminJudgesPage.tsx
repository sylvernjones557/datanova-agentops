import { CheckCircle2, KeyRound, Lock, Power, Scale, ShieldAlert } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { JudgeAccountSummary, JudgeId } from '../../types/datanova';
import { isValidEmail } from '../../utils/validation';

export function AdminJudgesPage() {
  const { showToast } = useToast();
  const [judges, setJudges] = useState<JudgeAccountSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [provisionTarget, setProvisionTarget] = useState<JudgeAccountSummary | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [savingProvision, setSavingProvision] = useState(false);

  const [resetTarget, setResetTarget] = useState<JudgeAccountSummary | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [savingReset, setSavingReset] = useState(false);

  const loadJudges = useCallback(async () => {
    try {
      const res = await api.getAdminJudges();
      setJudges(res.judges);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load judge accounts.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadJudges();
  }, [loadJudges]);

  const openProvision = (judge: JudgeAccountSummary) => {
    setProvisionTarget(judge);
    setEmailInput(judge.email || `${judge.uid}@datanova.local`);
    setPasswordInput('');
  };

  const handleProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provisionTarget) return;
    if (!isValidEmail(emailInput)) {
      showToast('Enter a valid email address.', 'error');
      return;
    }
    if (passwordInput.length < 8) {
      showToast('Password must be at least 8 characters long.', 'error');
      return;
    }

    setSavingProvision(true);
    try {
      await api.provisionJudge(provisionTarget.uid, emailInput.trim(), passwordInput);
      showToast(`Credentials configured for ${provisionTarget.displayName}.`, 'success');
      setProvisionTarget(null);
      await loadJudges();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to provision judge.', 'error');
    } finally {
      setSavingProvision(false);
    }
  };

  const handleToggleStatus = async (judge: JudgeAccountSummary) => {
    try {
      await api.toggleJudgeStatus(judge.uid as JudgeId, !judge.isActive);
      showToast(
        `${judge.displayName} account ${!judge.isActive ? 'enabled' : 'disabled'}.`,
        !judge.isActive ? 'success' : 'info'
      );
      await loadJudges();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to change status.', 'error');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters long.', 'error');
      return;
    }

    setSavingReset(true);
    try {
      await api.resetJudgePassword(resetTarget.uid, newPassword);
      showToast(`Password reset for ${resetTarget.displayName}.`, 'success');
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password reset failed.', 'error');
    } finally {
      setSavingReset(false);
    }
  };

  return (
    <AdminLayout
      title="Judge Management"
      subtitle="Provision credentials, manage account status, and monitor Judge 1 and Judge 2 progress"
    >
      <div className="space-y-6">
        <div className="rounded-3xl bg-[#421C70] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-[#E3EF70]">Two-Judge Evaluation Panel</h2>
            <p className="text-xs sm:text-sm text-[#F0E8FA]/85">
              DATA NOVA operates with strictly two isolated judge accounts: Judge 1 and Judge 2. Judges cannot view each other's scores or access administrator tools.
            </p>
          </div>
          <a
            href="/judge/login"
            target="_blank"
            rel="noreferrer"
            className="min-h-[42px] px-5 rounded-full bg-[#E3EF70] text-[#301052] text-xs sm:text-sm font-bold hover:bg-[#d7e556] inline-flex items-center justify-center whitespace-nowrap shrink-0"
          >
            Open Judge Sign-In
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 rounded-3xl bg-white/70 animate-pulse" />
            <div className="h-64 rounded-3xl bg-white/70 animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {judges.map((judge) => {
              const pct =
                judge.totalAssignedTeams > 0
                  ? Math.round((judge.completedEvaluations / judge.totalAssignedTeams) * 100)
                  : 0;

              return (
                <div
                  key={judge.uid}
                  className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-[#421C70] text-[#E3EF70] flex items-center justify-center shrink-0">
                          <Scale className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-xl font-extrabold text-[#301052]">{judge.displayName}</h3>
                          <p className="text-xs text-[#421C70]/75 break-all">
                            {judge.email || 'Email not configured yet'}
                          </p>
                        </div>
                      </div>

                      {!judge.isProvisioned ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                          <ShieldAlert className="w-4 h-4" />
                          <span>Setup Needed</span>
                        </span>
                      ) : judge.isActive ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                          <Lock className="w-4 h-4" />
                          <span>Disabled</span>
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[#F0E8FA]/65 p-4">
                      <div>
                        <p className="text-xs text-[#421C70]/75">Assigned</p>
                        <p className="text-xl font-extrabold text-[#301052] tabular-nums">
                          {judge.totalAssignedTeams}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#421C70]/75">Completed</p>
                        <p className="text-xl font-extrabold text-emerald-700 tabular-nums">
                          {judge.completedEvaluations}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#421C70]/75">Pending</p>
                        <p className="text-xl font-extrabold text-amber-700 tabular-nums">
                          {judge.pendingEvaluations}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-[#421C70] mb-1.5">
                        <span>Evaluation Progress</span>
                        <span className="tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[#F0E8FA] overflow-hidden">
                        <div
                          className="h-full bg-[#58259A] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#F0E8FA]">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => openProvision(judge)}
                    >
                      {judge.isProvisioned ? 'Update Credentials' : 'Provision Account'}
                    </Button>

                    {judge.isProvisioned && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<KeyRound className="w-3.5 h-3.5" />}
                          onClick={() => {
                            setResetTarget(judge);
                            setNewPassword('');
                          }}
                        >
                          Reset Password
                        </Button>
                        <Button
                          variant={judge.isActive ? 'destructive' : 'secondary'}
                          size="sm"
                          icon={<Power className="w-3.5 h-3.5" />}
                          onClick={() => handleToggleStatus(judge)}
                        >
                          {judge.isActive ? 'Disable' : 'Enable'}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Provision / Update Modal */}
      <Modal
        open={Boolean(provisionTarget)}
        onClose={() => setProvisionTarget(null)}
        title={`Configure ${provisionTarget?.displayName || ''}`}
        subtitle="Set sign-in email and password for this judge account"
      >
        <form onSubmit={handleProvisionSubmit} className="space-y-4">
          <Input
            label="Judge Email"
            type="email"
            required
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="judge1@college.edu"
          />
          <Input
            label="Access Password"
            type="password"
            required
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            placeholder="Minimum 8 characters"
          />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setProvisionTarget(null)} disabled={savingProvision}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingProvision}>
              Save Credentials
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={`Reset Password · ${resetTarget?.displayName || ''}`}
        subtitle={resetTarget?.email || undefined}
      >
        <form onSubmit={handleResetSubmit} className="space-y-4">
          <Input
            label="New Password"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
          />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setResetTarget(null)} disabled={savingReset}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingReset}>
              Confirm Reset
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
