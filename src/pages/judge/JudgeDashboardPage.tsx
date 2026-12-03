import { CheckCircle2, ClipboardCheck, Clock, Download, Eye, Users } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { JudgeLayout } from '../../components/layouts/JudgeLayout';
import { TeamDetailsModal } from '../../components/shared/TeamDetailsModal';
import { StatCard } from '../../components/ui/StatCard';
import { EvaluationStatusLabel, PptStatusLabel } from '../../components/ui/StatusLabel';
import { useToast } from '../../context/ToastContext';
import { api, downloadTeamPpt } from '../../services/api';
import type { JudgeDashboardData, TeamRecord } from '../../types/datanova';

export function JudgeDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<JudgeDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewTeam, setViewTeam] = useState<TeamRecord | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await api.getJudgeDashboard();
      setData(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load judge dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDownload = async (team: TeamRecord) => {
    try {
      await downloadTeamPpt(team.teamId, team.pptFileName);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed.', 'error');
    }
  };

  return (
    <JudgeLayout
      title={data ? `Welcome, ${data.judgeLabel}` : 'Judge Dashboard'}
      subtitle="Evaluate approved DATA NOVA participating teams independently"
    >
      {loading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-3xl bg-white/70 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Total Participating Teams"
              value={data.stats.totalParticipatingTeams}
              helper="Approved for physical presentation"
              tone="purple"
              icon={<Users className="w-5 h-5 text-[#E3EF70]" />}
            />
            <StatCard
              label="Completed Evaluations"
              value={data.stats.completedEvaluations}
              helper="Submitted & locked"
              tone="lime"
              icon={<CheckCircle2 className="w-5 h-5 text-[#301052]" />}
            />
            <StatCard
              label="Pending Evaluations"
              value={data.stats.pendingEvaluations}
              helper="Awaiting your submission"
              icon={<Clock className="w-5 h-5 text-amber-600" />}
            />
          </section>

          <section className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F0E8FA] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#301052]">Approved Participating Teams</h2>
                <p className="text-xs text-[#421C70]/70">
                  Review team PPTs for reference and submit your independent 100-mark evaluation
                </p>
              </div>
              <span className="text-xs font-bold text-[#58259A]">{data.judgeLabel}</span>
            </div>

            {data.teams.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#421C70]/80">
                No approved teams are ready for evaluation yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#F0E8FA] bg-[#F0E8FA]/45 text-xs font-bold text-[#421C70]">
                      <th className="py-3.5 px-4">Team ID</th>
                      <th className="py-3.5 px-4">Team Name</th>
                      <th className="py-3.5 px-4">College &amp; Dept</th>
                      <th className="py-3.5 px-4">Project Title</th>
                      <th className="py-3.5 px-4">PPT Availability</th>
                      <th className="py-3.5 px-4">Your Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E8FA] text-sm">
                    {data.teams.map(({ team, myEvaluation }) => (
                      <tr key={team.teamId} className="hover:bg-[#F0E8FA]/25">
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#58259A] tabular-nums whitespace-nowrap">
                          {team.teamId}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#301052]">{team.teamName}</td>
                        <td className="py-3.5 px-4 text-xs">
                          <p className="text-[#301052] font-medium">{team.collegeName}</p>
                          <p className="text-[#421C70]/70">{team.department}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#301052] max-w-[200px] truncate">
                          {team.projectTitle}
                        </td>
                        <td className="py-3.5 px-4">
                          <PptStatusLabel status={team.pptStatus} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-0.5">
                            <EvaluationStatusLabel status={myEvaluation?.status || 'PENDING'} />
                            {myEvaluation && (
                              <span className="text-xs font-bold text-[#58259A] tabular-nums">
                                {myEvaluation.totalScore} / 100
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewTeam(team)}
                              className="min-h-[34px] px-3 rounded-xl bg-[#F0E8FA] text-[#421C70] text-xs font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            {team.pptFileName && (
                              <button
                                type="button"
                                onClick={() => handleDownload(team)}
                                className="min-h-[34px] px-3 rounded-xl bg-[#58259A] text-white text-xs font-semibold hover:bg-[#7134AC] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>PPT</span>
                              </button>
                            )}
                            <Link
                              to={`/judge/evaluate/${encodeURIComponent(team.teamId)}`}
                              className={`min-h-[34px] px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap ${
                                myEvaluation?.status === 'SUBMITTED'
                                  ? 'bg-[#F0E8FA] text-[#421C70] border border-[#BDA9D4]/60'
                                  : 'bg-[#E3EF70] text-[#301052] hover:bg-[#d7e556]'
                              }`}
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              <span>{myEvaluation?.status === 'SUBMITTED' ? 'Review' : 'Evaluate'}</span>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <TeamDetailsModal
        team={viewTeam}
        open={Boolean(viewTeam)}
        onClose={() => setViewTeam(null)}
        hidePrivateContacts
      />
    </JudgeLayout>
  );
}
