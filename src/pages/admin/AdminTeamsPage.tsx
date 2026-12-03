import { Check, Edit3, Eye, Plus, Search, Trash2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { TeamDetailsModal } from '../../components/shared/TeamDetailsModal';
import { TeamFormModal } from '../../components/shared/TeamFormModal';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import { PptStatusLabel, VerificationStatusLabel } from '../../components/ui/StatusLabel';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { TeamRecord } from '../../types/datanova';

export function AdminTeamsPage() {
  const { showToast } = useToast();
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [maxPptMb, setMaxPptMb] = useState(15);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [pptFilter, setPptFilter] = useState('ALL');

  const [addOpen, setAddOpen] = useState(false);
  const [editTeam, setEditTeam] = useState<TeamRecord | null>(null);
  const [viewTeam, setViewTeam] = useState<TeamRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TeamRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTeams = useCallback(async () => {
    try {
      const [teamsRes, settingsRes] = await Promise.all([api.getAdminTeams(), api.getAdminSettings()]);
      setTeams(teamsRes.teams);
      setMaxPptMb(settingsRes.settings.pptMaximumFileSizeMb);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load teams.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const colleges = useMemo(() => {
    const unique = Array.from(new Set(teams.map((t) => t.collegeName))).sort();
    return unique;
  }, [teams]);

  const filteredTeams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((t) => {
      if (collegeFilter !== 'ALL' && t.collegeName !== collegeFilter) return false;
      if (statusFilter !== 'ALL' && t.registrationStatus !== statusFilter) return false;
      if (pptFilter === 'SUBMITTED' && t.pptStatus === 'NOT_SUBMITTED') return false;
      if (pptFilter === 'NOT_SUBMITTED' && t.pptStatus !== 'NOT_SUBMITTED') return false;
      if (pptFilter === 'VERIFIED' && t.pptStatus !== 'VERIFIED') return false;

      if (!q) return true;
      return (
        t.teamId.toLowerCase().includes(q) ||
        t.teamName.toLowerCase().includes(q) ||
        t.collegeName.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        t.projectTitle.toLowerCase().includes(q) ||
        t.participant1.name.toLowerCase().includes(q) ||
        t.participant2.name.toLowerCase().includes(q)
      );
    });
  }, [teams, search, collegeFilter, statusFilter, pptFilter]);

  const handleApprove = async (team: TeamRecord) => {
    try {
      const res = await api.updateTeamStatus(team.teamId, 'APPROVED');
      setTeams((prev) => prev.map((item) => (item.teamId === team.teamId ? res.team : item)));
      showToast(`Approved ${team.teamName} (${team.teamId}).`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to approve team.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteTeam(deleteTarget.teamId);
      setTeams((prev) => prev.filter((item) => item.teamId !== deleteTarget.teamId));
      showToast(`Deleted team ${deleteTarget.teamName}.`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete team.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Team Management"
      subtitle="Search, verify, edit, or manually register participating teams"
      actions={
        <Button variant="primary" size="md" icon={<Plus className="w-4 h-4" />} onClick={() => setAddOpen(true)}>
          Add Team
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Search & Filters */}
        <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#7134AC] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team, ID, leader, project..."
              aria-label="Search teams"
              className="w-full min-h-[44px] rounded-2xl bg-[#F0E8FA]/50 pl-10 pr-4 text-sm text-[#301052] placeholder:text-[#7134AC]/60 border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A]"
            />
          </div>

          <select
            value={collegeFilter}
            onChange={(e) => setCollegeFilter(e.target.value)}
            aria-label="Filter by college"
            className="min-h-[44px] rounded-2xl bg-[#F0E8FA]/50 px-4 text-sm text-[#301052] border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A]"
          >
            <option value="ALL">All Colleges</option>
            {colleges.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by verification status"
            className="min-h-[44px] rounded-2xl bg-[#F0E8FA]/50 px-4 text-sm text-[#301052] border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A]"
          >
            <option value="ALL">All Verification Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select
            value={pptFilter}
            onChange={(e) => setPptFilter(e.target.value)}
            aria-label="Filter by PPT status"
            className="min-h-[44px] rounded-2xl bg-[#F0E8FA]/50 px-4 text-sm text-[#301052] border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A]"
          >
            <option value="ALL">All PPT Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="VERIFIED">Verified</option>
            <option value="NOT_SUBMITTED">Not Submitted</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#421C70]">Loading teams...</div>
          ) : filteredTeams.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-base font-bold text-[#301052]">No matching teams found</p>
              <p className="text-sm text-[#421C70]/75">
                {teams.length === 0
                  ? 'Add a team manually or share the QR registration link with participants.'
                  : 'Try clearing your search or filter selections.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0E8FA] bg-[#F0E8FA]/45 text-xs font-bold text-[#421C70]">
                    <th className="py-3.5 px-4">Team ID</th>
                    <th className="py-3.5 px-4">Team Name</th>
                    <th className="py-3.5 px-4">College</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4">Team Leader</th>
                    <th className="py-3.5 px-4">Second Participant</th>
                    <th className="py-3.5 px-4">Method</th>
                    <th className="py-3.5 px-4">PPT Status</th>
                    <th className="py-3.5 px-4">Verification</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8FA] text-sm">
                  {filteredTeams.map((team) => (
                    <tr key={team.teamId} className="hover:bg-[#F0E8FA]/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#58259A] tabular-nums whitespace-nowrap">
                        {team.teamId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#301052]">{team.teamName}</p>
                        <p className="text-xs text-[#421C70]/70 max-w-[200px] truncate">{team.projectTitle}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#301052] max-w-[160px] truncate">
                        {team.collegeName}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#421C70]">{team.department}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#301052] whitespace-nowrap">
                        {team.participant1.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#301052] whitespace-nowrap">
                        {team.participant2.name}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#58259A] whitespace-nowrap">
                        {team.registrationMethod === 'MANUAL' ? 'MANUAL' : 'QR / ONLINE'}
                      </td>
                      <td className="py-3.5 px-4">
                        <PptStatusLabel status={team.pptStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <VerificationStatusLabel status={team.registrationStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewTeam(team)}
                            className="min-h-[34px] min-w-[34px] rounded-xl bg-[#F0E8FA] text-[#421C70] hover:bg-[#e5d8f6] inline-flex items-center justify-center cursor-pointer"
                            title="View team details"
                            aria-label={`View ${team.teamName}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditTeam(team)}
                            className="min-h-[34px] min-w-[34px] rounded-xl bg-[#F0E8FA] text-[#421C70] hover:bg-[#e5d8f6] inline-flex items-center justify-center cursor-pointer"
                            title="Edit team"
                            aria-label={`Edit ${team.teamName}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {team.registrationStatus !== 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() => handleApprove(team)}
                              className="min-h-[34px] min-w-[34px] rounded-xl bg-[#E3EF70] text-[#301052] hover:bg-[#d7e556] inline-flex items-center justify-center cursor-pointer"
                              title="Approve registration"
                              aria-label={`Approve ${team.teamName}`}
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(team)}
                            className="min-h-[34px] min-w-[34px] rounded-xl bg-red-50 text-red-600 hover:bg-red-100 inline-flex items-center justify-center cursor-pointer"
                            title="Delete team"
                            aria-label={`Delete ${team.teamName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      <TeamFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={(created) => setTeams((prev) => [created, ...prev])}
        maxPptMb={maxPptMb}
      />

      <TeamFormModal
        open={Boolean(editTeam)}
        onClose={() => setEditTeam(null)}
        editTeam={editTeam}
        onSaved={(updated) => setTeams((prev) => prev.map((t) => (t.teamId === updated.teamId ? updated : t)))}
        maxPptMb={maxPptMb}
      />

      <TeamDetailsModal team={viewTeam} open={Boolean(viewTeam)} onClose={() => setViewTeam(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Participating Team"
        message={`Are you sure you want to permanently delete "${deleteTarget?.teamName}" (${deleteTarget?.teamId})? This will remove their uploaded PPT and any evaluation records.`}
        confirmLabel="Delete Team"
        destructive
        loading={deleting}
      />
    </AdminLayout>
  );
}
