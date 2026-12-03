import { Check, Eye, Search, X } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { TeamDetailsModal } from '../../components/shared/TeamDetailsModal';
import { PptStatusLabel, VerificationStatusLabel } from '../../components/ui/StatusLabel';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { RegistrationStatus, TeamRecord } from '../../types/datanova';
import { formatDateTime } from '../../utils/validation';

export function AdminRegistrationsPage() {
  const { showToast } = useToast();
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | RegistrationStatus>('PENDING');
  const [search, setSearch] = useState('');
  const [viewTeam, setViewTeam] = useState<TeamRecord | null>(null);

  const loadRegistrations = useCallback(async () => {
    try {
      const res = await api.getAdminTeams();
      setTeams(res.teams);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load registrations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const counts = useMemo(() => {
    return {
      ALL: teams.length,
      PENDING: teams.filter((t) => t.registrationStatus === 'PENDING').length,
      APPROVED: teams.filter((t) => t.registrationStatus === 'APPROVED').length,
      REJECTED: teams.filter((t) => t.registrationStatus === 'REJECTED').length,
    };
  }, [teams]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((t) => {
      if (filter !== 'ALL' && t.registrationStatus !== filter) return false;
      if (!q) return true;
      return (
        t.teamId.toLowerCase().includes(q) ||
        t.teamName.toLowerCase().includes(q) ||
        t.collegeName.toLowerCase().includes(q) ||
        t.participant1.name.toLowerCase().includes(q)
      );
    });
  }, [teams, filter, search]);

  const updateStatus = async (team: TeamRecord, status: RegistrationStatus) => {
    try {
      const res = await api.updateTeamStatus(team.teamId, status);
      setTeams((prev) => prev.map((t) => (t.teamId === team.teamId ? res.team : t)));
      showToast(`${team.teamName} marked as ${status}.`, status === 'APPROVED' ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  return (
    <AdminLayout
      title="Registrations"
      subtitle="Verify incoming online/QR team submissions before judges evaluate"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-white rounded-2xl border border-[#BDA9D4]/40 overflow-x-auto">
            {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab
                    ? 'bg-[#421C70] text-[#E3EF70]'
                    : 'text-[#421C70]/80 hover:bg-[#F0E8FA]'
                }`}
              >
                {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()} ({counts[tab]})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#7134AC] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team or college..."
              className="w-full min-h-[42px] rounded-2xl bg-white pl-10 pr-4 text-sm text-[#301052] border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A]"
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#421C70]">Loading registrations...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#421C70]/80">
              No registrations match the selected filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0E8FA] bg-[#F0E8FA]/45 text-xs font-bold text-[#421C70]">
                    <th className="py-3.5 px-4">Team ID</th>
                    <th className="py-3.5 px-4">Team &amp; Project</th>
                    <th className="py-3.5 px-4">Participants</th>
                    <th className="py-3.5 px-4">Submitted</th>
                    <th className="py-3.5 px-4">PPT</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8FA] text-sm">
                  {filtered.map((team) => (
                    <tr key={team.teamId} className="hover:bg-[#F0E8FA]/25">
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#58259A] tabular-nums whitespace-nowrap">
                        {team.teamId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#301052]">{team.teamName}</p>
                        <p className="text-xs text-[#421C70]/75">{team.projectTitle}</p>
                        <p className="text-xs text-[#421C70]/60">{team.collegeName}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#301052]">
                        <p className="font-semibold">{team.participant1.name}</p>
                        <p className="text-[#421C70]/75">{team.participant2.name}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#421C70]/75 tabular-nums whitespace-nowrap">
                        {formatDateTime(team.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <PptStatusLabel status={team.pptStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <VerificationStatusLabel status={team.registrationStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setViewTeam(team)}
                            className="min-h-[34px] px-3 rounded-xl bg-[#F0E8FA] text-[#421C70] text-xs font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                          {team.registrationStatus !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => updateStatus(team, 'APPROVED')}
                              className="min-h-[34px] px-3 rounded-xl bg-[#E3EF70] text-[#301052] text-xs font-bold hover:bg-[#d7e556] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          )}
                          {team.registrationStatus !== 'REJECTED' && (
                            <button
                              type="button"
                              onClick={() => updateStatus(team, 'REJECTED')}
                              className="min-h-[34px] px-3 rounded-xl bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <TeamDetailsModal team={viewTeam} open={Boolean(viewTeam)} onClose={() => setViewTeam(null)} />
    </AdminLayout>
  );
}
