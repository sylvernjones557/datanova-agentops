import { CheckCircle2, ArrowLeft } from 'lucide-react';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PublicLayout } from '../components/layouts/PublicLayout';

interface SuccessState {
  teamId?: string;
  teamName?: string;
  projectTitle?: string;
  message?: string;
}

export function RegisterSuccessPage() {
  const location = useLocation();
  const state = (location.state as SuccessState | null) || {};

  return (
    <PublicLayout minimal>
      <div className="max-w-xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
        <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-8 sm:p-10 text-center shadow-sm space-y-6">
          <div className="w-16 h-16 rounded-3xl bg-[#E3EF70] text-[#301052] flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-extrabold tracking-widest text-[#58259A]">
              DATA NOVA · PROJECT PRESENTATION
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#301052]">
              REGISTRATION SUCCESSFUL
            </h1>
            <p className="text-sm text-[#421C70]/80 leading-relaxed">
              {state.message ||
                'Your team details and presentation file have been saved. Please arrive on time for your physical presentation round.'}
            </p>
          </div>

          {state.teamId && (
            <div className="rounded-2xl bg-[#F0E8FA] p-5 text-left space-y-3 border border-[#BDA9D4]/40">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-[#58259A]">Registration Reference ID</span>
                <span className="text-lg font-extrabold font-mono text-[#301052] tabular-nums">
                  {state.teamId}
                </span>
              </div>
              {state.teamName && (
                <div className="flex items-center justify-between gap-4 border-t border-[#BDA9D4]/30 pt-3">
                  <span className="text-xs font-semibold text-[#58259A]">Team Name</span>
                  <span className="text-sm font-bold text-[#301052] text-right">{state.teamName}</span>
                </div>
              )}
              {state.projectTitle && (
                <div className="flex items-center justify-between gap-4 border-t border-[#BDA9D4]/30 pt-3">
                  <span className="text-xs font-semibold text-[#58259A]">Project Title</span>
                  <span className="text-sm font-medium text-[#301052] text-right">{state.projectTitle}</span>
                </div>
              )}
            </div>
          )}

          <div className="pt-2">
            <Link
              to="/"
              className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#421C70] text-white text-sm font-bold hover:bg-[#58259A] transition-colors inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Event Page</span>
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
