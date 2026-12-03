import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  Plus,
  QrCode,
  Scale,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { TeamFormModal } from '../../components/shared/TeamFormModal';
import { Button } from '../../components/ui/Button';
import { StatCard } from '../../components/ui/StatCard';
import { VerificationStatusLabel } from '../../components/ui/StatusLabel';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { EVALUATION_CRITERIA, type AdminDashboardData } from '../../types/datanova';
import { formatDateTime } from '../../utils/validation';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.getAdminDashboard();
      setData(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <AdminLayout
      title="Event Command Centre"
      subtitle="Live DATA NOVA registrations, presentations, and evaluation progress"
      actions={
        <>
          <Link
            to="/admin/qr-registration"
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#F0E8FA] text-[#421C70] border border-[#BDA9D4]/60 text-sm font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            <span>Generate QR</span>
          </Link>
          <Button
            variant="primary"
            size="md"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setAddModalOpen(true)}
          >
            Add Team
          </Button>
        </>
      }
    >
      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-3xl bg-white/70 animate-pulse border border-[#BDA9D4]/30" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Primary Statistics */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Teams"
              value={data.stats.totalTeams}
              helper={`${data.stats.totalParticipants} total participants`}
              tone="purple"
              icon={<Users className="w-5 h-5 text-[#E3EF70]" />}
            />
            <StatCard
              label="Approved Teams"
              value={data.stats.approvedTeams}
              helper={`${data.stats.pendingRegistrations} pending verification`}
              icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
            />
            <StatCard
              label="PPTs Submitted"
              value={data.stats.pptsSubmitted}
              helper={`${data.stats.pptsPending} PPTs pending · ${data.stats.pptsVerified} verified`}
              icon={<FileSpreadsheet className="w-5 h-5 text-[#58259A]" />}
            />
            <StatCard
              label="Evaluations Completed"
              value={data.stats.evaluationsCompleted}
              helper={`Out of ${data.stats.approvedTeams} approved teams`}
              tone="lime"
              icon={<ClipboardCheck className="w-5 h-5 text-[#301052]" />}
            />
          </section>

          {/* Judge Progress + PPT Overview */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
              {[data.judge1Progress, data.judge2Progress].map((jp) => {
                const pct =
                  jp.assignedTeams > 0
                    ? Math.round((jp.completedEvaluations / jp.assignedTeams) * 100)
                    : 0;
                return (
                  <div
                    key={jp.judgeLabel}
                    className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 shadow-xs space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#421C70] text-[#E3EF70] flex items-center justify-center">
                          <Scale className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-lg font-extrabold text-[#301052]">{jp.judgeLabel}</h2>
                          <p className="text-xs text-[#421C70]/70">
                            {!jp.isProvisioned
                              ? 'Account not provisioned'
                              : jp.isActive
                              ? 'Account active'
                              : 'Account disabled'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xl font-extrabold text-[#58259A] tabular-nums">{pct}%</span>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-[#F0E8FA] overflow-hidden">
                      <div
                        className="h-full bg-[#58259A] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#F0E8FA]">
                      <div>
                        <p className="text-xs text-[#421C70]/70">Assigned</p>
                        <p className="text-lg font-extrabold text-[#301052] tabular-nums">{jp.assignedTeams}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#421C70]/70">Completed</p>
                        <p className="text-lg font-extrabold text-emerald-700 tabular-nums">
                          {jp.completedEvaluations}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#421C70]/70">Pending</p>
                        <p className="text-lg font-extrabold text-amber-700 tabular-nums">
                          {jp.pendingEvaluations}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Actions & PPT Summary */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 shadow-xs flex flex-col justify-between space-y-5">
              <div>
                <h2 className="text-lg font-extrabold text-[#301052]">Quick Actions</h2>
                <p className="text-xs text-[#421C70]/70 mt-0.5">
                  PPT Status: <strong className="tabular-nums">{data.stats.pptsSubmitted}</strong> submitted ·{' '}
                  <strong className="tabular-nums">{data.stats.pptsPending}</strong> pending
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="min-h-[42px] px-4 rounded-2xl bg-[#E3EF70] text-[#301052] text-sm font-bold hover:bg-[#d7e556] text-left flex items-center justify-between cursor-pointer"
                >
                  <span>Add Team Manually</span>
                  <Plus className="w-4 h-4" />
                </button>
                <Link
                  to="/admin/registrations"
                  className="min-h-[42px] px-4 rounded-2xl bg-[#F0E8FA] text-[#301052] text-sm font-semibold hover:bg-[#e5d8f6] flex items-center justify-between"
                >
                  <span>View Registrations</span>
                  <span className="text-xs font-bold text-[#58259A] tabular-nums">
                    {data.stats.pendingRegistrations} pending
                  </span>
                </Link>
                <Link
                  to="/admin/submissions"
                  className="min-h-[42px] px-4 rounded-2xl bg-[#F0E8FA] text-[#301052] text-sm font-semibold hover:bg-[#e5d8f6] flex items-center justify-between"
                >
                  <span>View PPT Submissions</span>
                  <span className="text-xs font-bold text-[#58259A] tabular-nums">
                    {data.stats.pptsSubmitted} files
                  </span>
                </Link>
                <Link
                  to="/admin/evaluations"
                  className="min-h-[42px] px-4 rounded-2xl bg-[#F0E8FA] text-[#301052] text-sm font-semibold hover:bg-[#e5d8f6] flex items-center justify-between"
                >
                  <span>View Evaluations</span>
                  <span className="text-xs font-bold text-[#58259A] tabular-nums">
                    {data.stats.evaluationsCompleted} complete
                  </span>
                </Link>
              </div>
            </div>
          </section>

          {/* Recent Registrations + Event Information */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#301052]">Registration Overview</h2>
                  <p className="text-xs text-[#421C70]/70">Latest participating teams in the database</p>
                </div>
                <Link to="/admin/teams" className="text-xs font-bold text-[#58259A] hover:underline whitespace-nowrap">
                  Manage All Teams
                </Link>
              </div>

              {data.recentRegistrations.length === 0 ? (
                <div className="rounded-2xl bg-[#F0E8FA]/50 p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#301052]">No teams registered yet</p>
                  <p className="text-xs text-[#421C70]/75">
                    Share the QR registration page or manually add a previously registered team.
                  </p>
                  <Button variant="primary" size="sm" onClick={() => setAddModalOpen(true)}>
                    Add First Team
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#F0E8FA] text-xs font-semibold text-[#421C70]/70">
                        <th className="py-2.5 pr-4">Team ID</th>
                        <th className="py-2.5 pr-4">Team Name</th>
                        <th className="py-2.5 pr-4">Registered</th>
                        <th className="py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E8FA] text-sm">
                      {data.recentRegistrations.map((team) => (
                        <tr key={team.teamId} className="hover:bg-[#F0E8FA]/35">
                          <td className="py-3 pr-4 font-mono text-xs font-bold text-[#58259A] tabular-nums whitespace-nowrap">
                            {team.teamId}
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-bold text-[#301052]">{team.teamName}</p>
                            <p className="text-xs text-[#421C70]/70">{team.collegeName}</p>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#421C70]/75 tabular-nums whitespace-nowrap">
                            {formatDateTime(team.createdAt)}
                          </td>
                          <td className="py-3">
                            <VerificationStatusLabel status={team.registrationStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 shadow-xs space-y-5">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-[#58259A]" />
                <h2 className="text-lg font-extrabold text-[#301052]">Event Information</h2>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#421C70]/70">Event Name</p>
                  <p className="font-bold text-[#301052]">{data.eventSettings.eventName}</p>
                </div>
                <div>
                  <p className="text-xs text-[#421C70]/70">Maximum Team Size</p>
                  <p className="font-bold text-[#301052] tabular-nums">
                    {data.eventSettings.maximumTeamSize} Participants
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#421C70]/70">Event Duration</p>
                  <p className="font-bold text-[#301052] tabular-nums">
                    {data.eventSettings.eventStartTime} – {data.eventSettings.eventEndTime}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#421C70]/70">Presentation Period</p>
                  <p className="font-bold text-[#301052] tabular-nums">
                    {data.eventSettings.presentationStartTime} – {data.eventSettings.presentationEndTime}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#F0E8FA] space-y-2.5">
                <p className="text-xs font-bold text-[#58259A]">Evaluation Criteria (Total: 100 Marks)</p>
                <div className="space-y-1.5">
                  {EVALUATION_CRITERIA.map((c) => (
                    <div key={c.key} className="flex items-center justify-between text-xs">
                      <span className="text-[#301052] font-medium">{c.label}</span>
                      <span className="font-bold text-[#58259A] tabular-nums">{c.maxMarks}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      <TeamFormModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSaved={() => loadDashboard()}
        maxPptMb={data?.eventSettings.pptMaximumFileSizeMb || 15}
      />
    </AdminLayout>
  );
}
