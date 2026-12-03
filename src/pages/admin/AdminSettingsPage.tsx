import { Save } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [eventName, setEventName] = useState('DATA NOVA');
  const [eventCategory, setEventCategory] = useState('Project Presentation');
  const [eventStartTime, setEventStartTime] = useState('10:00 AM');
  const [eventEndTime, setEventEndTime] = useState('11:30 AM');
  const [presentationStartTime, setPresentationStartTime] = useState('10:15 AM');
  const [presentationEndTime, setPresentationEndTime] = useState('11:05 AM');
  const [maximumTeamSize, setMaximumTeamSize] = useState(2);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [pptMaximumFileSizeMb, setPptMaximumFileSizeMb] = useState(15);
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [eventInformation, setEventInformation] = useState('');

  const loadSettings = useCallback(async () => {
    try {
      const res = await api.getAdminSettings();
      const s = res.settings;
      setEventName(s.eventName);
      setEventCategory(s.eventCategory);
      setEventStartTime(s.eventStartTime);
      setEventEndTime(s.eventEndTime);
      setPresentationStartTime(s.presentationStartTime);
      setPresentationEndTime(s.presentationEndTime);
      setMaximumTeamSize(s.maximumTeamSize);
      setRegistrationOpen(s.registrationOpen);
      setPptMaximumFileSizeMb(s.pptMaximumFileSizeMb);
      setRegistrationUrl(s.registrationUrl || `${window.location.origin}/register`);
      setEventInformation(s.eventInformation);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load settings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateAdminSettings({
        eventName: eventName.trim(),
        eventCategory: eventCategory.trim(),
        eventStartTime: eventStartTime.trim(),
        eventEndTime: eventEndTime.trim(),
        presentationStartTime: presentationStartTime.trim(),
        presentationEndTime: presentationEndTime.trim(),
        maximumTeamSize,
        registrationOpen,
        pptMaximumFileSizeMb,
        registrationUrl: registrationUrl.trim(),
        eventInformation: eventInformation.trim(),
      });
      showToast('Event settings saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Settings"
      subtitle="Configure DATA NOVA timings, registration availability, and PPT upload limits"
    >
      {loading ? (
        <div className="p-10 text-center text-sm text-[#421C70]">Loading settings...</div>
      ) : (
        <form onSubmit={handleSave} className="max-w-4xl space-y-6">
          <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-5">
            <h2 className="text-lg font-extrabold text-[#301052]">Event Schedule &amp; Capacity</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Event Name"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
              />
              <Input
                label="Event Category"
                required
                value={eventCategory}
                onChange={(e) => setEventCategory(e.target.value)}
              />
              <Input
                label="Event Start Time"
                required
                value={eventStartTime}
                onChange={(e) => setEventStartTime(e.target.value)}
              />
              <Input
                label="Event End Time"
                required
                value={eventEndTime}
                onChange={(e) => setEventEndTime(e.target.value)}
              />
              <Input
                label="Presentation Start Time"
                required
                value={presentationStartTime}
                onChange={(e) => setPresentationStartTime(e.target.value)}
              />
              <Input
                label="Presentation End Time"
                required
                value={presentationEndTime}
                onChange={(e) => setPresentationEndTime(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Maximum Team Size"
                type="number"
                min={2}
                max={2}
                value={maximumTeamSize}
                onChange={(e) => setMaximumTeamSize(Number(e.target.value) || 2)}
                hint="Fixed at 2 participants per team for DATA NOVA"
                disabled
              />
              <Input
                label="PPT Maximum File Size (MB)"
                type="number"
                min={1}
                max={50}
                required
                value={pptMaximumFileSizeMb}
                onChange={(e) => setPptMaximumFileSizeMb(Number(e.target.value) || 15)}
                hint="Allowed range: 1 MB to 50 MB"
              />
            </div>

            <Input
              label="Registration URL (Used in QR Code)"
              type="url"
              value={registrationUrl}
              onChange={(e) => setRegistrationUrl(e.target.value)}
              hint="Leave as current site URL or enter custom public domain /register link"
            />

            <Textarea
              label="Event Information"
              rows={4}
              value={eventInformation}
              onChange={(e) => setEventInformation(e.target.value)}
            />
          </div>

          <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#301052]">Public Registration Status</h2>
              <p className="text-xs sm:text-sm text-[#421C70]/75 mt-0.5">
                {registrationOpen
                  ? 'Registration is currently OPEN for students via QR and online form.'
                  : 'Registration is CLOSED. Public form submissions are blocked.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRegistrationOpen((prev) => !prev)}
              className={`min-h-[44px] px-5 rounded-full text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                registrationOpen
                  ? 'bg-[#E3EF70] text-[#301052] border border-[#d1df4c]'
                  : 'bg-[#F0E8FA] text-[#421C70] border border-[#BDA9D4]'
              }`}
            >
              {registrationOpen ? 'Registration: OPEN' : 'Registration: CLOSED'}
            </button>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="lg" loading={saving} icon={<Save className="w-4 h-4" />}>
              Save Event Settings
            </Button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}
