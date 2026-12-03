import { ClipboardCheck, Download, Eye, Search } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { JudgeLayout } from '../../components/layouts/JudgeLayout';
import { TeamDetailsModal } from '../../components/shared/TeamDetailsModal';
import { EvaluationStatusLabel, PptStatusLabel } from '../../components/ui/StatusLabel';
import { useToast } from '../../context/ToastContext';
import { api, downloadTeamPpt } from '../../services/api';
import type { JudgeTeamRow, TeamRecord } from '../../types/datanova';

export function JudgeTeamsPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<JudgeTeamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewTeam, setViewTeam] = useState<TeamRecord | null>(null);

  const loadTeams = useCallback(async () => {
    try {
      const res = await api.getJudgeDashboard();
      setRows(res.teams);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load teams.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      ({ team }) =>
        team.teamId.toLowerCase().includes(q) ||
        team.teamName.toLowerCase().includes(q) ||
        team.collegeName.toLowerCase().includes(q) ||
        team.projectTitle.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleDownload = async (team: TeamRecord) => {
    try {
      await downloadTeamPpt(team.teamId, team.pptFileName);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed.', 'error');
    }
  };

  return (
    <JudgeLayout
      title="Participating Teams"
      subtitle="Browse approved teams, download reference presentations, and open evaluation forms"
    >
      <div className="space-y-6">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#7134AC] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by team ID, name, college, or project..."
            className="w-full min-h-[44px] rounded-2xl bg-white pl-10 pr-4 text-sm text-[#301052] border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A]"
          />
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-[#421C70]">Loading teams...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-10 text-center text-sm text-[#421C70]/80">
            No approved teams match your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map(({ team, myEvaluation }) => (
              <div
                key={team.teamId}
                className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 shadow-xs flex flex-col justify-between space-y-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#58259A] tabular-nums">
                      {team.teamId}
                    </span>
                    <EvaluationStatusLabel status={myEvaluation?.status || 'PENDING'} />
                  </div>
                  <h2 className="text-lg font-extrabold text-[#301052]">{team.teamName}</h2>
                  <p className="text-sm font-semibold text-[#58259A]">{team.projectTitle}</p>
                  <p className="text-xs text-[#421C70]/75">
                    {team.collegeName} · {team.department}
                  </p>
                  <p className="text-xs text-[#301052] pt-1">
                    Participants: <strong>{team.participant1.name}</strong> &amp;{' '}
                    <strong>{team.participant2.name}</strong>
                  </p>
                  <div className="pt-1">
                    <PptStatusLabel status={team.pptStatus} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F0E8FA]">
                  <button
                    type="button"
                    onClick={() => setViewTeam(team)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#F0E8FA] text-[#421C70] text-xs font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Details</span>
                  </button>
                  {team.pptFileName && (
                    <button
                      type="button"
                      onClick={() => handleDownload(team)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#58259A] text-white text-xs font-semibold hover:bg-[#7134AC] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PPT</span>
                    </button>
                  )}
                  <Link
                    to={`/judge/evaluate/${encodeURIComponent(team.teamId)}`}
                    className="min-h-[38px] px-4 rounded-full bg-[#E3EF70] text-[#301052] text-xs font-bold hover:bg-[#d7e556] inline-flex items-center gap-1.5 ml-auto"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>{myEvaluation?.status === 'SUBMITTED' ? 'View Score' : 'Evaluate'}</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <TeamDetailsModal
        team={viewTeam}
        open={Boolean(viewTeam)}
        onClose={() => setViewTeam(null)}
        hidePrivateContacts
      />
    </JudgeLayout>
  );
}
