import { CheckCircle2, Clock, FileCheck2, FileX2, Lock, XCircle } from 'lucide-react';
import React from 'react';

export function VerificationStatusLabel({ status }: { status: 'PENDING' | 'APPROVED' | 'REJECTED' }) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Approved</span>
      </span>
    );
  }
  if (status === 'REJECTED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
        <XCircle className="w-4 h-4 shrink-0" />
        <span>Rejected</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
      <Clock className="w-4 h-4 shrink-0" />
      <span>Pending</span>
    </span>
  );
}

export function PptStatusLabel({ status }: { status: 'NOT_SUBMITTED' | 'SUBMITTED' | 'VERIFIED' }) {
  if (status === 'VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#58259A] whitespace-nowrap">
        <FileCheck2 className="w-4 h-4 shrink-0" />
        <span>Verified</span>
      </span>
    );
  }
  if (status === 'SUBMITTED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Submitted</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#421C70]/65 whitespace-nowrap">
      <FileX2 className="w-4 h-4 shrink-0" />
      <span>Not Submitted</span>
    </span>
  );
}

export function EvaluationStatusLabel({ status }: { status: 'PENDING' | 'DRAFT' | 'SUBMITTED' }) {
  if (status === 'SUBMITTED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        <span>Completed</span>
      </span>
    );
  }
  if (status === 'DRAFT') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#58259A] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>Draft Saved</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>Pending</span>
    </span>
  );
}
