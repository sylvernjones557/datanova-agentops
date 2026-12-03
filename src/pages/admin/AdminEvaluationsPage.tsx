import { Eye, RotateCcw, Scale } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { EvaluationStatusLabel } from '../../components/ui/StatusLabel';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import {
  EVALUATION_CRITERIA,
  type AdminEvaluationSummaryRow,
  type AuditLogEntry,
  type JudgeId,
} from '../../types/datanova';
import { formatDateTime } from '../../utils/validation';

export function AdminEvaluationsPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [judge1Stats, setJudge1Stats] = useState({ totalTeams: 0, completed: 0, pending: 0, percentage: 0 });
  const [judge2Stats, setJudge2Stats] = useState({ totalTeams: 0, completed: 0, pending: 0, percentage: 0 });
  const [rows, setRows] = useState<AdminEvaluationSummaryRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [inspectRow, setInspectRow] = useState<AdminEvaluationSummaryRow | null>(null);
  const [reopenTarget, setReopenTarget] = useState<{ teamId: string; teamName: string; judgeId: JudgeId; judgeLabel: string } | null>(null);
  const [reopening, setReopening] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [evalRes, logsRes] = await Promise.all([api.getAdminEvaluations(), api.getAuditLogs()]);
      setJudge1Stats(evalRes.judge1);
      setJudge2Stats(evalRes.judge2);
      setRows(evalRes.evaluations);
      setAuditLogs(logsRes.logs);

      if (inspectRow) {
        const refreshed = evalRes.evaluations.find((r) => r.team.teamId === inspectRow.team.teamId) || null;
        setInspectRow(refreshed);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load evaluation monitoring.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast, inspectRow]);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReopen = async () => {
    if (!reopenTarget) return;
    setReopening(true);
    try {
      await api.reopenEvaluation(reopenTarget.teamId, reopenTarget.judgeId);
      showToast(`Reopened ${reopenTarget.judgeLabel} evaluation for ${reopenTarget.teamName}.`, 'success');
      setReopenTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reopen evaluation.', 'error');
    } finally {
      setReopening(false);
    }
  };

  return (
    <AdminLayout
      title="Evaluations"
      subtitle="Monitor Judge 1 and Judge 2 completion progress, inspect scores, and reopen locked records"
    >
      <div className="space-y-8">
        {/* Two Separate Judge Progress Sections */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { label: 'Judge 1', stats: judge1Stats },
            { label: 'Judge 2', stats: judge2Stats },
          ].map((item) => (
            <div key={item.label} className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#421C70] text-[#E3EF70] flex items-center justify-center">
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-[#301052]">{item.label}</h2>
                    <p className="text-xs text-[#421C70]/70">Approved Teams Evaluation Progress</p>
                  </div>
                </div>
                <span className="text-2xl font-extrabold text-[#58259A] tabular-nums">
                  {item.stats.percentage}%
                </span>
              </div>

              <div className="h-3 w-full rounded-full bg-[#F0E8FA] overflow-hidden">
                <div
                  className="h-full bg-[#58259A] transition-all duration-300"
                  style={{ width: `${item.stats.percentage}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#F0E8FA]">
                <div>
                  <p className="text-xs text-[#421C70]/70">Total Teams</p>
                  <p className="text-lg font-extrabold text-[#301052] tabular-nums">{item.stats.totalTeams}</p>
                </div>
                <div>
                  <p className="text-xs text-[#421C70]/70">Completed</p>
                  <p className="text-lg font-extrabold text-emerald-700 tabular-nums">{item.stats.completed}</p>
                </div>
                <div>
                  <p className="text-xs text-[#421C70]/70">Pending</p>
                  <p className="text-lg font-extrabold text-amber-700 tabular-nums">{item.stats.pending}</p>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Evaluation Table */}
        <section className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F0E8FA]">
            <h2 className="text-lg font-extrabold text-[#301052]">Team Evaluation Matrix</h2>
            <p className="text-xs text-[#421C70]/70">
              Average score is calculated only after both Judge 1 and Judge 2 submit their evaluations
            </p>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-[#421C70]">Loading evaluations...</div>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#421C70]/80">
              No approved participating teams yet. Approve teams in Team Management or Registrations first.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0E8FA] bg-[#F0E8FA]/45 text-xs font-bold text-[#421C70]">
                    <th className="py-3.5 px-4">Team ID</th>
                    <th className="py-3.5 px-4">Team Name</th>
                    <th className="py-3.5 px-4">Judge 1 Status</th>
                    <th className="py-3.5 px-4 text-right">Judge 1 Score</th>
                    <th className="py-3.5 px-4">Judge 2 Status</th>
                    <th className="py-3.5 px-4 text-right">Judge 2 Score</th>
                    <th className="py-3.5 px-4 text-right">Average Score</th>
                    <th className="py-3.5 px-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8FA] text-sm">
                  {rows.map((row) => (
                    <tr key={row.team.teamId} className="hover:bg-[#F0E8FA]/25">
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#58259A] tabular-nums whitespace-nowrap">
                        {row.team.teamId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#301052]">{row.team.teamName}</p>
                        <p className="text-xs text-[#421C70]/70 max-w-[200px] truncate">
                          {row.team.projectTitle}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <EvaluationStatusLabel status={row.judge1?.status || 'PENDING'} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold tabular-nums text-[#301052]">
                        {row.judge1?.status === 'SUBMITTED' ? `${row.judge1.totalScore} / 100` : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <EvaluationStatusLabel status={row.judge2?.status || 'PENDING'} />
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold tabular-nums text-[#301052]">
                        {row.judge2?.status === 'SUBMITTED' ? `${row.judge2.totalScore} / 100` : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold tabular-nums text-[#58259A]">
                        {row.averageScore !== null ? `${row.averageScore} / 100` : 'PENDING'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectRow(row)}
                          className="min-h-[34px] px-3 rounded-xl bg-[#F0E8FA] text-[#421C70] text-xs font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Audit Log */}
        <section className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F0E8FA]">
            <h2 className="text-lg font-extrabold text-[#301052]">Event Audit Log</h2>
            <p className="text-xs text-[#421C70]/70">Recorded administrative, evaluation, and credential changes</p>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#421C70]/75">No audit entries recorded yet.</div>
          ) : (
            <div className="divide-y divide-[#F0E8FA] max-h-80 overflow-y-auto">
              {auditLogs.slice(0, 30).map((log) => (
                <div key={log.id} className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#301052]">{log.description}</p>
                    <p className="text-[#421C70]/70">
                      Actor: <strong>{log.actorLabel}</strong> · Action: {log.action}
                    </p>
                  </div>
                  <span className="text-[#421C70]/70 tabular-nums shrink-0">{formatDateTime(log.timestamp)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Inspect Evaluation Modal */}
      <Modal
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={inspectRow ? `${inspectRow.team.teamName} (${inspectRow.team.teamId})` : ''}
        subtitle={inspectRow?.team.projectTitle}
        maxWidthClass="max-w-3xl"
      >
        {inspectRow && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                { label: 'Judge 1', judgeId: 'judge_1' as JudgeId, evalRec: inspectRow.judge1 },
                { label: 'Judge 2', judgeId: 'judge_2' as JudgeId, evalRec: inspectRow.judge2 },
              ].map((panel) => (
                <div key={panel.judgeId} className="rounded-2xl border border-[#BDA9D4]/50 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-extrabold text-[#301052]">{panel.label}</h3>
                      <EvaluationStatusLabel status={panel.evalRec?.status || 'PENDING'} />
                    </div>
                    <span className="text-xl font-extrabold text-[#58259A] tabular-nums">
                      {panel.evalRec ? `${panel.evalRec.totalScore} / 100` : '—'}
                    </span>
                  </div>

                  {panel.evalRec ? (
                    <>
                      <div className="divide-y divide-[#F0E8FA] text-xs">
                        {EVALUATION_CRITERIA.map((c) => (
                          <div key={c.key} className="py-2 flex items-center justify-between gap-2">
                            <span className="text-[#301052] font-medium">{c.label}</span>
                            <span className="font-bold text-[#301052] tabular-nums">
                              {panel.evalRec![c.key]} / {c.maxMarks}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-xl bg-[#F0E8FA]/60 p-3 space-y-1">
                        <p className="text-xs font-bold text-[#58259A]">Judge Feedback</p>
                        <p className="text-xs text-[#301052] leading-relaxed">
                          {panel.evalRec.feedback || 'No overall comments provided.'}
                        </p>
                      </div>

                      {panel.evalRec.submittedAt && (
                        <p className="text-xs text-[#421C70]/70 tabular-nums">
                          Submitted: {formatDateTime(panel.evalRec.submittedAt)}
                        </p>
                      )}

                      {panel.evalRec.status === 'SUBMITTED' && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<RotateCcw className="w-3.5 h-3.5" />}
                          onClick={() =>
                            setReopenTarget({
                              teamId: inspectRow.team.teamId,
                              teamName: inspectRow.team.teamName,
                              judgeId: panel.judgeId,
                              judgeLabel: panel.label,
                            })
                          }
                        >
                          Reopen {panel.label} Evaluation
                        </Button>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-[#421C70]/70 py-4">
                      {panel.label} has not started evaluating this team yet.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(reopenTarget)}
        onClose={() => setReopenTarget(null)}
        onConfirm={handleReopen}
        title="Reopen Submitted Evaluation"
        message={`Allow ${reopenTarget?.judgeLabel} to edit and resubmit their evaluation for "${reopenTarget?.teamName}"? This change is recorded in the audit log.`}
        confirmLabel="Reopen Evaluation"
        loading={reopening}
      />
    </AdminLayout>
  );
}
