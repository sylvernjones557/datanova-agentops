import { Check, Copy, Download, ExternalLink, Lock, Unlock } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { QrCodeCard } from '../../components/ui/QrCodeCard';
import { StatCard } from '../../components/ui/StatCard';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { EventSettings } from '../../types/datanova';

export function AdminQrRegistrationPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [onlineCount, setOnlineCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [toggling, setToggling] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [settingsRes, teamsRes] = await Promise.all([api.getAdminSettings(), api.getAdminTeams()]);
      setSettings(settingsRes.settings);
      setTotalCount(teamsRes.teams.length);
      setOnlineCount(teamsRes.teams.filter((t) => t.registrationMethod === 'ONLINE_QR').length);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load QR settings.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const effectiveUrl =
    settings?.registrationUrl && settings.registrationUrl.trim().length > 0
      ? settings.registrationUrl.trim()
      : `${window.location.origin}/register`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(effectiveUrl);
      setCopied(true);
      showToast('Registration URL copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Unable to copy automatically. Please copy the URL text.', 'error');
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'DATA_NOVA_Registration_QR.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleToggleRegistration = async () => {
    if (!settings) return;
    setToggling(true);
    try {
      const next = !settings.registrationOpen;
      const res = await api.updateAdminSettings({ registrationOpen: next });
      setSettings(res.settings);
      showToast(
        next ? 'Public registration is now OPEN.' : 'Public registration is now CLOSED.',
        next ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to toggle registration status.', 'error');
    } finally {
      setToggling(false);
    }
  };

  return (
    <AdminLayout
      title="QR Registration"
      subtitle="Generate the live registration QR code and control public intake"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-[#421C70] text-white rounded-3xl p-7 sm:p-9 flex flex-col items-center text-center space-y-6 shadow-sm">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#E3EF70]">SCAN TO REGISTER</p>
            <h2 className="text-xl font-extrabold mt-1">DATA NOVA · Project Presentation</h2>
          </div>

          <QrCodeCard value={effectiveUrl} size={280} onDataUrlReady={setQrDataUrl} />

          <div className="w-full space-y-3">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              icon={<Download className="w-4 h-4" />}
            >
              Download QR Code (PNG)
            </Button>
            <a
              href="/register"
              target="_blank"
              rel="noreferrer"
              className="min-h-[44px] w-full px-5 rounded-full bg-[#58259A] hover:bg-[#7134AC] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Open Public Registration Page</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard
              label="QR / Online Registrations"
              value={onlineCount}
              helper={`${totalCount} total teams including manual`}
              tone="default"
            />
            <StatCard
              label="Public Registration Status"
              value={settings?.registrationOpen ? 'OPEN' : 'CLOSED'}
              helper={
                settings?.registrationOpen
                  ? 'Participants can submit teams & PPTs'
                  : 'New public submissions are blocked'
              }
              tone={settings?.registrationOpen ? 'lime' : 'default'}
            />
          </div>

          <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-7 shadow-xs space-y-4">
            <h3 className="text-lg font-extrabold text-[#301052]">Registration URL</h3>
            <p className="text-xs sm:text-sm text-[#421C70]/80">
              Scanning the QR code opens this exact registration form directly on mobile browsers.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex-1 rounded-2xl bg-[#F0E8FA] px-4 py-3 font-mono text-xs sm:text-sm text-[#301052] break-all border border-[#BDA9D4]/40">
                {effectiveUrl}
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={handleCopy}
                icon={copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              >
                {copied ? 'Copied' : 'Copy URL'}
              </Button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#301052]">Registration Intake Control</h3>
              <p className="text-xs sm:text-sm text-[#421C70]/80">
                {settings?.registrationOpen
                  ? 'Closing registration immediately blocks new QR and online submissions.'
                  : 'Reopen registration to resume accepting public team submissions.'}
              </p>
            </div>
            <Button
              variant={settings?.registrationOpen ? 'destructive' : 'primary'}
              size="md"
              loading={toggling}
              onClick={handleToggleRegistration}
              icon={settings?.registrationOpen ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            >
              {settings?.registrationOpen ? 'Close Registration' : 'Open Registration'}
            </Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
