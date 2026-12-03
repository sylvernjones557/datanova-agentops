import React, { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { RegistrationStatus, TeamRecord } from '../../types/datanova';
import { isValidEmail, isValidMobile } from '../../utils/validation';
import { Button } from '../ui/Button';
import { FileDropzone } from '../ui/FileDropzone';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

interface TeamFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (team: TeamRecord) => void;
  editTeam?: TeamRecord | null;
  maxPptMb?: number;
}

export function TeamFormModal({
  open,
  onClose,
  onSaved,
  editTeam,
  maxPptMb = 15,
}: TeamFormModalProps) {
  const { showToast } = useToast();
  const isEdit = Boolean(editTeam);

  const [teamName, setTeamName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [p1Name, setP1Name] = useState('');
  const [p1Mobile, setP1Mobile] = useState('');
  const [p1Email, setP1Email] = useState('');
  const [p2Name, setP2Name] = useState('');
  const [p2Mobile, setP2Mobile] = useState('');
  const [p2Email, setP2Email] = useState('');
  const [registrationStatus, setRegistrationStatus] = useState<RegistrationStatus>('APPROVED');
  const [pptFile, setPptFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPptFile(null);
    if (editTeam) {
      setTeamName(editTeam.teamName);
      setCollegeName(editTeam.collegeName);
      setDepartment(editTeam.department);
      setProjectTitle(editTeam.projectTitle);
      setP1Name(editTeam.participant1.name);
      setP1Mobile(editTeam.participant1.mobile);
      setP1Email(editTeam.participant1.email);
      setP2Name(editTeam.participant2.name);
      setP2Mobile(editTeam.participant2.mobile);
      setP2Email(editTeam.participant2.email);
      setRegistrationStatus(editTeam.registrationStatus);
    } else {
      setTeamName('');
      setCollegeName('');
      setDepartment('');
      setProjectTitle('');
      setP1Name('');
      setP1Mobile('');
      setP1Email('');
      setP2Name('');
      setP2Mobile('');
      setP2Email('');
      setRegistrationStatus('APPROVED');
    }
  }, [open, editTeam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!teamName.trim() || !collegeName.trim() || !department.trim() || !projectTitle.trim()) {
      setError('Please complete all team information fields.');
      return;
    }
    if (!p1Name.trim() || !p2Name.trim()) {
      setError('Full names for both Participant 1 and Participant 2 are required.');
      return;
    }
    if (!isValidMobile(p1Mobile) || !isValidMobile(p2Mobile)) {
      setError('Enter valid 10–14 digit mobile numbers for both participants.');
      return;
    }
    if (!isValidEmail(p1Email) || !isValidEmail(p2Email)) {
      setError('Enter valid email addresses for both participants.');
      return;
    }
    if (p1Email.trim().toLowerCase() === p2Email.trim().toLowerCase()) {
      setError('Participant 1 and Participant 2 must use different email addresses.');
      return;
    }

    setSaving(true);
    try {
      if (editTeam) {
        const res = await api.updateTeam(editTeam.teamId, {
          teamName: teamName.trim(),
          collegeName: collegeName.trim(),
          department: department.trim(),
          projectTitle: projectTitle.trim(),
          p1Name: p1Name.trim(),
          p1Mobile: p1Mobile.trim(),
          p1Email: p1Email.trim(),
          p2Name: p2Name.trim(),
          p2Mobile: p2Mobile.trim(),
          p2Email: p2Email.trim(),
          registrationStatus,
        });
        showToast(`Updated team ${res.team.teamName}.`, 'success');
        onSaved(res.team);
      } else {
        const fd = new FormData();
        fd.append('teamName', teamName.trim());
        fd.append('collegeName', collegeName.trim());
        fd.append('department', department.trim());
        fd.append('projectTitle', projectTitle.trim());
        fd.append('p1Name', p1Name.trim());
        fd.append('p1Mobile', p1Mobile.trim());
        fd.append('p1Email', p1Email.trim());
        fd.append('p2Name', p2Name.trim());
        fd.append('p2Mobile', p2Mobile.trim());
        fd.append('p2Email', p2Email.trim());
        fd.append('registrationStatus', registrationStatus);
        if (pptFile) {
          fd.append('pptFile', pptFile);
        }
        const res = await api.createManualTeam(fd);
        showToast(`Team ${res.team.teamName} (${res.team.teamId}) added.`, 'success');
        onSaved(res.team);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save team.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Team · ${editTeam?.teamId}` : 'Manual Team Registration'}
      subtitle={
        isEdit
          ? 'Update team details and verification status'
          : 'Add a previously registered team with automatic Team ID generation'
      }
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <h3 className="text-sm font-bold text-[#58259A]">Team Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Team Name"
              required
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g. Neural Sparks"
            />
            <Input
              label="College Name"
              required
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              placeholder="Institution name"
            />
            <Input
              label="Department"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Computer Science"
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="team-status-select" className="text-sm font-semibold text-[#301052]">
                Verification Status
              </label>
              <select
                id="team-status-select"
                value={registrationStatus}
                onChange={(e) => setRegistrationStatus(e.target.value as RegistrationStatus)}
                className="w-full min-h-[46px] rounded-2xl bg-white px-4 py-2.5 text-sm text-[#301052] border border-[#BDA9D4]/70 focus:outline-none focus:border-[#58259A]"
              >
                <option value="APPROVED">Approved</option>
                <option value="PENDING">Pending Verification</option>
                {isEdit && <option value="REJECTED">Rejected</option>}
              </select>
            </div>
          </div>
          <Input
            label="Project Title"
            required
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder="Full project presentation title"
          />
        </div>

        <div className="space-y-4 pt-2 border-t border-[#F0E8FA]">
          <h3 className="text-sm font-bold text-[#58259A]">Participant 1 (Team Leader)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Full Name" required value={p1Name} onChange={(e) => setP1Name(e.target.value)} />
            <Input
              label="Mobile Number"
              required
              type="tel"
              value={p1Mobile}
              onChange={(e) => setP1Mobile(e.target.value)}
              placeholder="10-digit mobile"
            />
            <Input
              label="Email"
              required
              type="email"
              value={p1Email}
              onChange={(e) => setP1Email(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t border-[#F0E8FA]">
          <h3 className="text-sm font-bold text-[#58259A]">Participant 2</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Full Name" required value={p2Name} onChange={(e) => setP2Name(e.target.value)} />
            <Input
              label="Mobile Number"
              required
              type="tel"
              value={p2Mobile}
              onChange={(e) => setP2Mobile(e.target.value)}
              placeholder="10-digit mobile"
            />
            <Input
              label="Email"
              required
              type="email"
              value={p2Email}
              onChange={(e) => setP2Email(e.target.value)}
            />
          </div>
        </div>

        {!isEdit && (
          <div className="pt-2 border-t border-[#F0E8FA]">
            <FileDropzone
              file={pptFile}
              onFileSelect={setPptFile}
              maxSizeMb={maxPptMb}
              label="Presentation PPT (Optional for Manual Entry)"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#F0E8FA]">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            {isEdit ? 'Save Changes' : 'Register Team'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
