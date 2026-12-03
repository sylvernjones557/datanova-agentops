import { AlertTriangle, CalendarClock, CheckCircle2, Clock, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { Button } from '../components/ui/Button';
import { FileDropzone } from '../components/ui/FileDropzone';
import { Input } from '../components/ui/Input';
import { api, registerPublicTeamWithProgress } from '../services/api';
import type { PublicEventInfo } from '../types/datanova';
import { isValidEmail, isValidMobile, validatePptFile } from '../utils/validation';

export function PublicRegisterPage() {
  const navigate = useNavigate();
  const [eventInfo, setEventInfo] = useState<PublicEventInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);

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

  const [pptFile, setPptFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getPublicEventInfo()
      .then(setEventInfo)
      .catch(() => {
        setSubmitError('Unable to load event registration details. Please refresh the page.');
      })
      .finally(() => setLoadingInfo(false));
  }, []);

  const maxMb = eventInfo?.pptMaximumFileSizeMb || 15;

  const validateForm = () => {
    const next: Record<string, string> = {};
    if (!teamName.trim()) next.teamName = 'Team name is required.';
    if (!collegeName.trim()) next.collegeName = 'College name is required.';
    if (!department.trim()) next.department = 'Department is required.';
    if (!projectTitle.trim()) next.projectTitle = 'Project title is required.';

    if (!p1Name.trim()) next.p1Name = 'Participant 1 full name is required.';
    if (!isValidMobile(p1Mobile)) next.p1Mobile = 'Enter a valid 10–14 digit mobile number.';
    if (!isValidEmail(p1Email)) next.p1Email = 'Enter a valid email address.';

    if (!p2Name.trim()) next.p2Name = 'Participant 2 full name is required.';
    if (!isValidMobile(p2Mobile)) next.p2Mobile = 'Enter a valid 10–14 digit mobile number.';
    if (!isValidEmail(p2Email)) next.p2Email = 'Enter a valid email address.';

    if (
      p1Email.trim() &&
      p2Email.trim() &&
      p1Email.trim().toLowerCase() === p2Email.trim().toLowerCase()
    ) {
      next.p2Email = 'Participant 2 must use a different email address from Participant 1.';
    }

    if (!pptFile) {
      next.pptFile = 'Please upload your project presentation (.ppt or .pptx).';
    } else {
      const fileErr = validatePptFile(pptFile, maxMb);
      if (fileErr) next.pptFile = fileErr;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (!validateForm() || !pptFile) {
      setSubmitError('Please fix the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    setUploadProgress(5);

    try {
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
      fd.append('pptFile', pptFile);

      const res = await registerPublicTeamWithProgress(fd, (pct) => setUploadProgress(pct));

      navigate('/register/success', {
        replace: true,
        state: {
          teamId: res.teamId,
          teamName: res.teamName,
          projectTitle: res.projectTitle,
          message: res.message,
        },
      });
    } catch (err) {
      setUploadProgress(null);
      setSubmitError(err instanceof Error ? err.message : 'Registration submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout minimal>
      <div className="bg-[#421C70] text-white py-10 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-4">
          <p className="text-xs sm:text-sm font-bold tracking-wider text-[#E3EF70]">
            PROJECT PRESENTATION · PUBLIC REGISTRATION
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {eventInfo?.eventName || 'DATA NOVA'} Team Registration
          </h1>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[#F0E8FA]/90 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-[#E3EF70]" />
              <span className="tabular-nums">
                {eventInfo ? `${eventInfo.eventStartTime} – ${eventInfo.eventEndTime}` : '10:00 AM – 11:30 AM'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#E3EF70]" />
              <span className="tabular-nums">
                Presentations: {eventInfo ? `${eventInfo.presentationStartTime} – ${eventInfo.presentationEndTime}` : '10:15 AM – 11:05 AM'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#E3EF70]" />
              <span>Maximum 2 participants per team</span>
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
        {loadingInfo ? (
          <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-8 text-center text-sm font-medium text-[#421C70]">
            Loading event registration form...
          </div>
        ) : eventInfo && !eventInfo.registrationOpen ? (
          <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-8 sm:p-10 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#301052]">Registration Closed</h2>
            <p className="text-sm text-[#421C70]/80 max-w-md mx-auto leading-relaxed">
              Participant registrations for {eventInfo.eventName} are currently closed by the Event Administrator. If you have already registered, please report to the presentation venue on time.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {submitError && (
              <div className="rounded-2xl bg-red-50 border border-red-300 px-5 py-4 text-sm font-semibold text-red-700">
                {submitError}
              </div>
            )}

            {/* Step 1: Team Information */}
            <section className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-[#421C70] text-[#E3EF70] font-extrabold text-sm flex items-center justify-center tabular-nums">
                  1
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[#301052]">Team Information</h2>
                  <p className="text-xs text-[#421C70]/70">Enter your team identity and project details</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Team Name"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  error={errors.teamName}
                  placeholder="Enter your team name"
                />
                <Input
                  label="College Name"
                  required
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  error={errors.collegeName}
                  placeholder="Enter your college name"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Department"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  error={errors.department}
                  placeholder="e.g. Data Science / CSE"
                />
                <Input
                  label="Project Title"
                  required
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  error={errors.projectTitle}
                  placeholder="Title of your project"
                />
              </div>
            </section>

            {/* Step 2: Participant 1 */}
            <section className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-[#421C70] text-[#E3EF70] font-extrabold text-sm flex items-center justify-center tabular-nums">
                  2
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[#301052]">Participant 1 (Team Leader)</h2>
                  <p className="text-xs text-[#421C70]/70">Primary contact for event coordination</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Full Name"
                  required
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  error={errors.p1Name}
                  placeholder="Full name"
                />
                <Input
                  label="Mobile Number"
                  required
                  type="tel"
                  value={p1Mobile}
                  onChange={(e) => setP1Mobile(e.target.value)}
                  error={errors.p1Mobile}
                  placeholder="10-digit mobile number"
                />
                <Input
                  label="Email Address"
                  required
                  type="email"
                  value={p1Email}
                  onChange={(e) => setP1Email(e.target.value)}
                  error={errors.p1Email}
                  placeholder="name@college.edu"
                />
              </div>
            </section>

            {/* Step 3: Participant 2 */}
            <section className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-[#421C70] text-[#E3EF70] font-extrabold text-sm flex items-center justify-center tabular-nums">
                  3
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[#301052]">Participant 2</h2>
                  <p className="text-xs text-[#421C70]/70">Exactly two participants are required per team</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Full Name"
                  required
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  error={errors.p2Name}
                  placeholder="Full name"
                />
                <Input
                  label="Mobile Number"
                  required
                  type="tel"
                  value={p2Mobile}
                  onChange={(e) => setP2Mobile(e.target.value)}
                  error={errors.p2Mobile}
                  placeholder="10-digit mobile number"
                />
                <Input
                  label="Email Address"
                  required
                  type="email"
                  value={p2Email}
                  onChange={(e) => setP2Email(e.target.value)}
                  error={errors.p2Email}
                  placeholder="name@college.edu"
                />
              </div>
            </section>

            {/* Step 4: PPT Upload */}
            <section className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-[#421C70] text-[#E3EF70] font-extrabold text-sm flex items-center justify-center tabular-nums">
                  4
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-[#301052]">UPLOAD YOUR PROJECT PRESENTATION</h2>
                  <p className="text-xs sm:text-sm text-[#421C70]/80 mt-0.5 leading-relaxed">
                    Upload your project presentation PPT for event documentation and judge reference. Your project will be presented physically during the event.
                  </p>
                </div>
              </div>

              <FileDropzone
                file={pptFile}
                onFileSelect={(f) => {
                  setPptFile(f);
                  if (f) {
                    setErrors((prev) => {
                      const copy = { ...prev };
                      delete copy.pptFile;
                      return copy;
                    });
                  }
                }}
                maxSizeMb={maxMb}
                error={errors.pptFile}
                uploadProgress={uploadProgress}
                disabled={submitting}
              />
            </section>

            {/* Step 5: Submit Registration */}
            <section className="bg-[#421C70] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-[#E3EF70]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Step 5 · Confirm &amp; Submit</span>
                </div>
                <p className="text-xs sm:text-sm text-[#F0E8FA]/85">
                  Double-check both participant emails and your attached PPT file before submitting.
                </p>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full sm:w-auto"
              >
                Submit Registration
              </Button>
            </section>
          </form>
        )}
      </div>
    </PublicLayout>
  );
}
