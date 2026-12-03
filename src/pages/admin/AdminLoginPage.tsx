import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { isValidEmail } from '../../utils/validation';

export function AdminLoginPage() {
  const { user, login, setupAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [checkingStatus, setCheckingStatus] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      navigate('/admin/dashboard', { replace: true });
      return;
    }
    api
      .getAdminStatus()
      .then((res) => setSetupRequired(res.setupRequired))
      .catch(() => setSetupRequired(false))
      .finally(() => setCheckingStatus(false));
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError('Enter a valid administrator email address.');
      return;
    }

    if (setupRequired) {
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await setupAdmin(email.trim(), password);
        showToast('Event Administrator account configured.', 'success');
        navigate('/admin/dashboard', { replace: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to configure administrator account.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password, 'ADMIN');
      showToast('Signed in to DATA NOVA Command Centre.', 'success');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#421C70] flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link to="/">
          <BrandMark variant="light" size="md" />
        </Link>
        <Link
          to="/"
          className="text-xs sm:text-sm font-semibold text-[#F0E8FA] hover:text-[#E3EF70] inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Event Home</span>
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto my-8">
        <div className="bg-white rounded-3xl p-7 sm:p-9 shadow-xl space-y-6">
          <div className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F0E8FA] text-[#58259A] flex items-center justify-center">
              {setupRequired ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
            </div>
            <h1 className="text-2xl font-extrabold text-[#301052] tracking-tight">
              {setupRequired ? 'Set Up Event Administrator' : 'Admin Command Centre'}
            </h1>
            <p className="text-sm text-[#421C70]/75">
              {setupRequired
                ? 'First-time setup: claim the administrator account for DATA NOVA.'
                : 'Sign in with your administrator email and password.'}
            </p>
          </div>

          {checkingStatus ? (
            <div className="py-8 text-center text-sm text-[#421C70]">Checking portal status...</div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm font-medium text-red-700">
                  {error}
                </div>
              )}

              <Input
                label="Administrator Email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@college.edu"
              />

              <Input
                label="Password"
                type="password"
                required
                autoComplete={setupRequired ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={setupRequired ? 'Minimum 8 characters' : 'Enter your password'}
              />

              {setupRequired && (
                <Input
                  label="Confirm Password"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                />
              )}

              <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full mt-2">
                {setupRequired ? 'Create Admin Account & Sign In' : 'Sign In to Dashboard'}
              </Button>
            </form>
          )}

          <div className="pt-4 border-t border-[#F0E8FA] text-center">
            <Link to="/judge/login" className="text-xs font-semibold text-[#58259A] hover:underline">
              Are you a Judge? Go to Judge Portal
            </Link>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#BDA9D4]">
        DATA NOVA · Protected Administrative Access
      </p>
    </div>
  );
}
