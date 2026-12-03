import { CheckCircle2, Download, Eye, Search, Upload } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { TeamDetailsModal } from '../../components/shared/TeamDetailsModal';
import { Button } from '../../components/ui/Button';
import { FileDropzone } from '../../components/ui/FileDropzone';
import { Modal } from '../../components/ui/Modal';
import { PptStatusLabel } from '../../components/ui/StatusLabel';
import { useToast } from '../../context/ToastContext';
import { api, downloadTeamPpt } from '../../services/api';
import type { TeamRecord } from '../../types/datanova';
import { formatDateTime, formatFileSize } from '../../utils/validation';

export function AdminSubmissionsPage() {
  const { showToast } = useToast();
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [maxPptMb, setMaxPptMb] = useState(15);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'SUBMITTED' | 'NOT_SUBMITTED' | 'VERIFIED'>('ALL');
  const [search, setSearch] = useState('');

  const [viewTeam, setViewTeam] = useState<TeamRecord | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<TeamRecord | null>(null);
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [teamsRes, settingsRes] = await Promise.all([api.getAdminTeams(), api.getAdminSettings()]);
      setTeams(teamsRes.teams);
      setMaxPptMb(settingsRes.settings.pptMaximumFileSizeMb);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load PPT submissions.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(
    () => ({
      ALL: teams.length,
      SUBMITTED: teams.filter((t) => t.pptStatus === 'SUBMITTED' || t.pptStatus === 'VERIFIED').length,
      NOT_SUBMITTED: teams.filter((t) => t.pptStatus === 'NOT_SUBMITTED').length,
      VERIFIED: teams.filter((t) => t.pptStatus === 'VERIFIED').length,
    }),
    [teams]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teams.filter((t) => {
      if (filter === 'SUBMITTED' && t.pptStatus === 'NOT_SUBMITTED') return false;
      if (filter === 'NOT_SUBMITTED' && t.pptStatus !== 'NOT_SUBMITTED') return false;
      if (filter === 'VERIFIED' && t.pptStatus !== 'VERIFIED') return false;

      if (!q) return true;
      return (
        t.teamId.toLowerCase().includes(q) ||
        t.teamName.toLowerCase().includes(q) ||
        t.collegeName.toLowerCase().includes(q) ||
        t.projectTitle.toLowerCase().includes(q) ||
        (t.pptFileName || '').toLowerCase().includes(q)
      );
    });
  }, [teams, filter, search]);

  const handleDownload = async (team: TeamRecord) => {
    try {
      await downloadTeamPpt(team.teamId, team.pptFileName);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed.', 'error');
    }
  };

  const handleVerifyToggle = async (team: TeamRecord) => {
    try {
      const res = await api.togglePptVerify(team.teamId);
      setTeams((prev) => prev.map((t) => (t.teamId === team.teamId ? res.team : t)));
      showToast(
        res.team.pptStatus === 'VERIFIED'
          ? `Marked ${team.teamName} PPT as Verified.`
          : `Unmarked verification for ${team.teamName}.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update verification.', 'error');
    }
  };

  const handleReplaceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replaceTarget || !replacementFile) return;
    setUploading(true);
    try {
      const res = await api.uploadTeamPpt(replaceTarget.teamId, replacementFile);
      setTeams((prev) => prev.map((t) => (t.teamId === replaceTarget.teamId ? res.team : t)));
      showToast(`Uploaded PPT for ${replaceTarget.teamName}.`, 'success');
      setReplaceTarget(null);
      setReplacementFile(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AdminLayout
      title="PPT Submissions"
      subtitle="Manage, verify, replace, and download submitted project presentation decks"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-white rounded-2xl border border-[#BDA9D4]/40 overflow-x-auto">
            {([
              ['ALL', 'All'],
              ['SUBMITTED', 'Submitted'],
              ['NOT_SUBMITTED', 'Not Submitted'],
              ['VERIFIED', 'Verified'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[38px] px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === key
                    ? 'bg-[#421C70] text-[#E3EF70]'
                    : 'text-[#421C70]/80 hover:bg-[#F0E8FA]'
                }`}
              >
                {label} ({counts[key]})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#7134AC] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team or filename..."
              className="w-full min-h-[42px] rounded-2xl bg-white pl-10 pr-4 text-sm text-[#301052] border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A]"
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#421C70]">Loading PPT submissions...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#421C70]/80">
              No PPT submissions match your filter criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0E8FA] bg-[#F0E8FA]/45 text-xs font-bold text-[#421C70]">
                    <th className="py-3.5 px-4">Team ID</th>
                    <th className="py-3.5 px-4">Team Name</th>
                    <th className="py-3.5 px-4">College</th>
                    <th className="py-3.5 px-4">Project Title</th>
                    <th className="py-3.5 px-4">File Name</th>
                    <th className="py-3.5 px-4">Upload Date</th>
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
                      <td className="py-3.5 px-4 font-bold text-[#301052]">{team.teamName}</td>
                      <td className="py-3.5 px-4 text-xs text-[#421C70]">{team.collegeName}</td>
                      <td className="py-3.5 px-4 text-xs text-[#301052] max-w-[190px] truncate">
                        {team.projectTitle}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {team.pptFileName ? (
                          <div>
                            <p className="font-semibold text-[#301052] max-w-[180px] truncate">
                              {team.pptFileName}
                            </p>
                            <p className="text-[#421C70]/70 tabular-nums">{formatFileSize(team.pptFileSize)}</p>
                          </div>
                        ) : (
                          <span className="text-[#421C70]/60">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#421C70]/75 tabular-nums whitespace-nowrap">
                        {formatDateTime(team.pptUploadedAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <PptStatusLabel status={team.pptStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {team.pptFileName && (
                            <button
                              type="button"
                              onClick={() => handleDownload(team)}
                              className="min-h-[34px] px-3 rounded-xl bg-[#58259A] text-white text-xs font-semibold hover:bg-[#7134AC] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setReplacementFile(null);
                              setReplaceTarget(team);
                            }}
                            className="min-h-[34px] px-3 rounded-xl bg-[#F0E8FA] text-[#421C70] text-xs font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{team.pptFileName ? 'Replace' : 'Upload'}</span>
                          </button>
                          {team.pptFileName && (
                            <button
                              type="button"
                              onClick={() => handleVerifyToggle(team)}
                              className={`min-h-[34px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                                team.pptStatus === 'VERIFIED'
                                  ? 'bg-[#E3EF70] text-[#301052]'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{team.pptStatus === 'VERIFIED' ? 'Verified' : 'Mark Verified'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewTeam(team)}
                            className="min-h-[34px] min-w-[34px] rounded-xl bg-[#F0E8FA] text-[#421C70] hover:bg-[#e5d8f6] inline-flex items-center justify-center cursor-pointer"
                            title="View team details"
                          >
                            <Eye className="w-4 h-4" />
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

      <TeamDetailsModal team={viewTeam} open={Boolean(viewTeam)} onClose={() => setViewTeam(null)} />

      <Modal
        open={Boolean(replaceTarget)}
        onClose={() => setReplaceTarget(null)}
        title={replaceTarget?.pptFileName ? 'Replace Presentation File' : 'Upload Presentation File'}
        subtitle={replaceTarget ? `${replaceTarget.teamName} (${replaceTarget.teamId})` : undefined}
      >
        <form onSubmit={handleReplaceSubmit} className="space-y-5">
          <FileDropzone
            file={replacementFile}
            onFileSelect={setReplacementFile}
            maxSizeMb={maxPptMb}
          />
          <div className="flex items-center justify-end gap-3">
            <Button variant="outline" onClick={() => setReplaceTarget(null)} disabled={uploading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={!replacementFile} loading={uploading}>
              Save Presentation
            </Button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
