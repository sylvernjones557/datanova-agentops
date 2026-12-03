import { Download, FileSpreadsheet, Mail, Phone, User } from 'lucide-react';
import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { downloadTeamPpt } from '../../services/api';
import type { TeamRecord } from '../../types/datanova';
import { formatDateTime, formatFileSize } from '../../utils/validation';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { PptStatusLabel, VerificationStatusLabel } from '../ui/StatusLabel';

interface TeamDetailsModalProps {
  team: TeamRecord | null;
  open: boolean;
  onClose: () => void;
  hidePrivateContacts?: boolean;
}

export function TeamDetailsModal({
  team,
  open,
  onClose,
  hidePrivateContacts = false,
}: TeamDetailsModalProps) {
  const { showToast } = useToast();
  const [downloading, setDownloading] = useState(false);

  if (!team) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadTeamPpt(team.teamId, team.pptFileName);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Download failed.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={team.teamName}
      subtitle={`${team.teamId} · ${team.collegeName}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-[#F0E8FA]/70 p-4 sm:p-5 space-y-2">
          <p className="text-xs font-semibold text-[#58259A]">Project Title</p>
          <p className="text-base font-bold text-[#301052] leading-snug">{team.projectTitle}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs text-[#421C70]/80">
            <span>Department: <strong className="text-[#301052]">{team.department}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Method: <strong className="text-[#301052]">{team.registrationMethod === 'MANUAL' ? 'Manual' : 'QR / Online'}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Registered: <strong className="text-[#301052] tabular-nums">{formatDateTime(team.createdAt)}</strong></span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'Participant 1 (Team Leader)', p: team.participant1 },
            { label: 'Participant 2', p: team.participant2 },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-[#BDA9D4]/40 p-4 space-y-2">
              <p className="text-xs font-semibold text-[#58259A]">{item.label}</p>
              <div className="flex items-center gap-2 text-sm font-bold text-[#301052]">
                <User className="w-4 h-4 text-[#7134AC] shrink-0" />
                <span>{item.p.name}</span>
              </div>
              {!hidePrivateContacts && (
                <>
                  <div className="flex items-center gap-2 text-xs text-[#421C70]/80 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#7134AC] shrink-0" />
                    <span>{item.p.mobile}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#421C70]/80 break-all">
                    <Mail className="w-3.5 h-3.5 text-[#7134AC] shrink-0" />
                    <span>{item.p.email}</span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#BDA9D4]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-[#421C70]/75">
                <span>Verification:</span>
                <VerificationStatusLabel status={team.registrationStatus} />
              </div>
              <div className="flex items-center gap-2 text-xs text-[#421C70]/75">
                <span>PPT:</span>
                <PptStatusLabel status={team.pptStatus} />
              </div>
            </div>
            {team.pptFileName ? (
              <div className="flex items-center gap-2 text-sm font-semibold text-[#301052] pt-1 min-w-0">
                <FileSpreadsheet className="w-4 h-4 text-[#58259A] shrink-0" />
                <span className="truncate">{team.pptFileName}</span>
                <span className="text-xs font-normal text-[#421C70]/70 tabular-nums shrink-0">
                  ({formatFileSize(team.pptFileSize)})
                </span>
              </div>
            ) : (
              <p className="text-xs text-[#421C70]/70 pt-1">No presentation file uploaded yet.</p>
            )}
          </div>

          {team.pptFileName && (
            <Button
              variant="secondary"
              size="sm"
              loading={downloading}
              onClick={handleDownload}
              icon={<Download className="w-4 h-4" />}
            >
              Download PPT
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
