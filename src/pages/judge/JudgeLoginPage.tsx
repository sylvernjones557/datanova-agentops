import { ArrowLeft, Scale } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isValidEmail } from '../../utils/validation';

export function JudgeLoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.role === 'JUDGE') {
      navigate('/judge/dashboard', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidEmail(email)) {
      setError('Enter a valid judge email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const authed = await login(email.trim(), password, 'JUDGE');
      showToast(`Signed in as ${authed.displayName}.`, 'success');
      navigate('/judge/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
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
              <Scale className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-[#301052] tracking-tight">Judge Evaluation Portal</h1>
            <p className="text-sm text-[#421C70]/75">
              Sign in with the credentials assigned to Judge 1 or Judge 2 by the Event Administrator.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <Input
              label="Judge Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="judge1@college.edu"
            />

            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />

            <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full mt-2">
              Sign In to Evaluation Portal
            </Button>
          </form>

          <div className="pt-4 border-t border-[#F0E8FA] text-center">
            <Link to="/admin/login" className="text-xs font-semibold text-[#58259A] hover:underline">
              Event Administrator? Go to Admin Sign In
            </Link>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#BDA9D4]">
        DATA NOVA · Isolated Judge Evaluation Workspace
      </p>
    </div>
  );
}
