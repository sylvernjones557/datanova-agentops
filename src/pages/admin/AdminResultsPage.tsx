import { Award, CheckCircle2, Download, Eye, Lock, Unlock } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layouts/AdminLayout';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog, Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { api, downloadResultsCsv } from '../../services/api';
import type { ResultRow } from '../../types/datanova';
import { formatDateTime } from '../../utils/validation';

export function AdminResultsPage() {
  const { showToast } = useToast();
  const [results, setResults] = useState<ResultRow[]>([]);
  const [finalized, setFinalized] = useState(false);
  const [finalizedAt, setFinalizedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [feedbackRow, setFeedbackRow] = useState<ResultRow | null>(null);

  const loadResults = useCallback(async () => {
    try {
      const res = await api.getAdminResults();
      setResults(res.results);
      setFinalized(res.resultsFinalized);
      setFinalizedAt(res.resultsFinalizedAt);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load results.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleFinalizeToggle = async () => {
    setFinalizing(true);
    try {
      const res = await api.finalizeResults(!finalized);
      setFinalized(res.resultsFinalized);
      setFinalizedAt(res.resultsFinalizedAt);
      setConfirmOpen(false);
      showToast(
        res.resultsFinalized
          ? 'DATA NOVA final results have been confirmed and finalized.'
          : 'Finalization unlocked for review.',
        res.resultsFinalized ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update finalization.', 'error');
    } finally {
      setFinalizing(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await downloadResultsCsv();
      showToast('Exported DATA_NOVA_Results.csv', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const readyCount = results.filter((r) => r.resultStatus === 'READY').length;
  const pendingCount = results.filter((r) => r.resultStatus === 'PENDING').length;

  return (
    <AdminLayout
      title="Results & Rankings"
      subtitle="Final score = (Judge 1 Score + Judge 2 Score) / 2 · Missing evaluations remain PENDING"
      actions={
        <>
          <Button
            variant="outline"
            size="md"
            loading={exporting}
            onClick={handleExportCsv}
            icon={<Download className="w-4 h-4" />}
          >
            Export CSV
          </Button>
          <Button
            variant={finalized ? 'secondary' : 'primary'}
            size="md"
            onClick={() => setConfirmOpen(true)}
            icon={finalized ? <Unlock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          >
            {finalized ? 'Unlock Results' : 'Finalize Results'}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <div
          className={`rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border ${
            finalized
              ? 'bg-[#421C70] text-white border-[#58259A]'
              : 'bg-white text-[#301052] border-[#BDA9D4]/40'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                finalized ? 'bg-[#E3EF70] text-[#301052]' : 'bg-[#F0E8FA] text-[#58259A]'
              }`}
            >
              {finalized ? <Lock className="w-5 h-5" /> : <Award className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-lg font-extrabold">
                {finalized ? 'Results Finalized' : 'Results Pending Final Confirmation'}
              </h2>
              <p className={`text-xs sm:text-sm mt-0.5 ${finalized ? 'text-[#F0E8FA]/85' : 'text-[#421C70]/75'}`}>
                {finalized && finalizedAt
                  ? `Confirmed by Event Administrator on ${formatDateTime(finalizedAt)}`
                  : `${readyCount} teams fully evaluated · ${pendingCount} teams pending one or both judge scores`}
              </p>
            </div>
          </div>
          <p className={`text-xs font-semibold tabular-nums ${finalized ? 'text-[#E3EF70]' : 'text-[#58259A]'}`}>
            Tied averages share equal rank
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-[#421C70]">Calculating rankings...</div>
          ) : results.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#421C70]/80">
              No approved participating teams found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#F0E8FA] bg-[#F0E8FA]/45 text-xs font-bold text-[#421C70]">
                    <th className="py-3.5 px-4">Rank</th>
                    <th className="py-3.5 px-4">Team ID</th>
                    <th className="py-3.5 px-4">Team Name</th>
                    <th className="py-3.5 px-4">College</th>
                    <th className="py-3.5 px-4">Project Title</th>
                    <th className="py-3.5 px-4 text-right">Judge 1</th>
                    <th className="py-3.5 px-4 text-right">Judge 2</th>
                    <th className="py-3.5 px-4 text-right">Final Average</th>
                    <th className="py-3.5 px-4 text-right">Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8FA] text-sm">
                  {results.map((row) => (
                    <tr key={row.teamId} className="hover:bg-[#F0E8FA]/25">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {row.rank !== null ? (
                          <span className="font-extrabold text-base text-[#301052] tabular-nums">
                            #{row.rank}
                            {row.isTied ? ' (Tied)' : ''}
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-amber-700">PENDING</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#58259A] tabular-nums whitespace-nowrap">
                        {row.teamId}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#301052]">{row.teamName}</td>
                      <td className="py-3.5 px-4 text-xs text-[#421C70]">{row.collegeName}</td>
                      <td className="py-3.5 px-4 text-xs text-[#301052] max-w-[200px] truncate">
                        {row.projectTitle}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[#301052]">
                        {row.judge1Score !== null ? row.judge1Score : <span className="text-xs text-amber-700">PENDING</span>}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-[#301052]">
                        {row.judge2Score !== null ? row.judge2Score : <span className="text-xs text-amber-700">PENDING</span>}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold tabular-nums text-[#58259A]">
                        {row.finalAverage !== null ? (
                          <span>{row.finalAverage} / 100</span>
                        ) : (
                          <span className="text-xs text-amber-700">PENDING</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setFeedbackRow(row)}
                          className="min-h-[34px] px-3 rounded-xl bg-[#F0E8FA] text-[#421C70] text-xs font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(feedbackRow)}
        onClose={() => setFeedbackRow(null)}
        title={feedbackRow ? `${feedbackRow.teamName} (${feedbackRow.teamId})` : ''}
        subtitle={feedbackRow?.projectTitle}
      >
        {feedbackRow && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#F0E8FA]/60 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#58259A]">Judge 1 Feedback</span>
                <span className="text-xs font-extrabold text-[#301052] tabular-nums">
                  {feedbackRow.judge1Score !== null ? `${feedbackRow.judge1Score} / 100` : 'PENDING'}
                </span>
              </div>
              <p className="text-sm text-[#301052]">
                {feedbackRow.judge1Feedback || 'No comments recorded.'}
              </p>
            </div>

            <div className="rounded-2xl bg-[#F0E8FA]/60 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#58259A]">Judge 2 Feedback</span>
                <span className="text-xs font-extrabold text-[#301052] tabular-nums">
                  {feedbackRow.judge2Score !== null ? `${feedbackRow.judge2Score} / 100` : 'PENDING'}
                </span>
              </div>
              <p className="text-sm text-[#301052]">
                {feedbackRow.judge2Feedback || 'No comments recorded.'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleFinalizeToggle}
        title={finalized ? 'Unlock Finalized Results' : 'Confirm Final Results'}
        message={
          finalized
            ? 'Unlocking allows further review before final publication.'
            : `Confirm and finalize DATA NOVA results? (${readyCount} teams fully scored, ${pendingCount} pending.)`
        }
        confirmLabel={finalized ? 'Unlock Results' : 'Finalize Results'}
        loading={finalizing}
      />
    </AdminLayout>
  );
}
