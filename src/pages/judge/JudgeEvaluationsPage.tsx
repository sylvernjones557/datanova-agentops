import { ClipboardCheck } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { JudgeLayout } from '../../components/layouts/JudgeLayout';
import { EvaluationStatusLabel } from '../../components/ui/StatusLabel';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { EvaluationRecord } from '../../types/datanova';
import { formatDateTime } from '../../utils/validation';

type JudgeEvaluationRow = EvaluationRecord & {
  teamName: string;
  collegeName: string;
  department: string;
  projectTitle: string;
};

export function JudgeEvaluationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [evaluations, setEvaluations] = useState<JudgeEvaluationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await api.getJudgeEvaluations();
      setEvaluations(res.evaluations);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load your evaluations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <JudgeLayout
      title="My Evaluations"
      subtitle={`Private evaluation records authored by ${user?.displayName || 'Judge'}`}
    >
      <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#421C70]">Loading evaluations...</div>
        ) : evaluations.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-base font-bold text-[#301052]">No evaluations saved yet</p>
            <p className="text-sm text-[#421C70]/75">
              Select an approved team from your dashboard to begin scoring.
            </p>
            <Link
              to="/judge/dashboard"
              className="inline-flex min-h-[42px] px-5 items-center rounded-full bg-[#E3EF70] text-[#301052] text-sm font-bold hover:bg-[#d7e556]"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F0E8FA] bg-[#F0E8FA]/45 text-xs font-bold text-[#421C70]">
                  <th className="py-3.5 px-4">Team ID</th>
                  <th className="py-3.5 px-4">Team &amp; Project</th>
                  <th className="py-3.5 px-4 text-right">Tech (25)</th>
                  <th className="py-3.5 px-4 text-right">Innov (20)</th>
                  <th className="py-3.5 px-4 text-right">Problem (20)</th>
                  <th className="py-3.5 px-4 text-right">Results (20)</th>
                  <th className="py-3.5 px-4 text-right">Pres/QA (15)</th>
                  <th className="py-3.5 px-4 text-right">Total</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Updated</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8FA] text-sm">
                {evaluations.map((ev) => (
                  <tr key={ev.evaluationId} className="hover:bg-[#F0E8FA]/25">
                    <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#58259A] tabular-nums whitespace-nowrap">
                      {ev.teamId}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-[#301052]">{ev.teamName}</p>
                      <p className="text-xs text-[#421C70]/70 max-w-[180px] truncate">{ev.projectTitle}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{ev.technicalDepth}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{ev.innovation}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{ev.problemIdentification}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{ev.resultsDemonstration}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{ev.presentationQA}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-[#58259A] tabular-nums">
                      {ev.totalScore} / 100
                    </td>
                    <td className="py-3.5 px-4">
                      <EvaluationStatusLabel status={ev.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#421C70]/75 tabular-nums whitespace-nowrap">
                      {formatDateTime(ev.submittedAt || ev.updatedAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/judge/evaluate/${encodeURIComponent(ev.teamId)}`}
                        className="min-h-[34px] px-3 rounded-xl bg-[#F0E8FA] text-[#421C70] text-xs font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-1"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>{ev.status === 'SUBMITTED' ? 'View' : 'Edit Draft'}</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </JudgeLayout>
  );
}
