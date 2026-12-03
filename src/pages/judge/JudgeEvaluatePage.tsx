import { ArrowLeft, CheckCircle2, Download, Lock, Save } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { JudgeLayout } from '../../components/layouts/JudgeLayout';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, downloadTeamPpt } from '../../services/api';
import { EVALUATION_CRITERIA, type EvaluationRecord, type TeamRecord } from '../../types/datanova';
import { formatDateTime } from '../../utils/validation';

export function JudgeEvaluatePage() {
  const { teamId = '' } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [team, setTeam] = useState<TeamRecord | null>(null);
  const [evaluation, setEvaluation] = useState<EvaluationRecord | null>(null);
  const [loading, setLoading] = useState(true);

  const [scores, setScores] = useState<Record<string, string>>({
    technicalDepth: '0',
    innovation: '0',
    problemIdentification: '0',
    resultsDemonstration: '0',
    presentationQA: '0',
  });
  const [criteriaFeedback, setCriteriaFeedback] = useState<Record<string, string>>({
    technicalDepth: '',
    innovation: '',
    problemIdentification: '',
    resultsDemonstration: '',
    presentationQA: '',
  });
  const [overallFeedback, setOverallFeedback] = useState('');

  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const loadTeam = useCallback(async () => {
    try {
      const res = await api.getJudgeTeam(teamId);
      setTeam(res.team);
      setEvaluation(res.myEvaluation);
      if (res.myEvaluation) {
        setScores({
          technicalDepth: String(res.myEvaluation.technicalDepth),
          innovation: String(res.myEvaluation.innovation),
          problemIdentification: String(res.myEvaluation.problemIdentification),
          resultsDemonstration: String(res.myEvaluation.resultsDemonstration),
          presentationQA: String(res.myEvaluation.presentationQA),
        });
        setCriteriaFeedback({
          technicalDepth: res.myEvaluation.criteriaFeedback?.technicalDepth || '',
          innovation: res.myEvaluation.criteriaFeedback?.innovation || '',
          problemIdentification: res.myEvaluation.criteriaFeedback?.problemIdentification || '',
          resultsDemonstration: res.myEvaluation.criteriaFeedback?.resultsDemonstration || '',
          presentationQA: res.myEvaluation.criteriaFeedback?.presentationQA || '',
        });
        setOverallFeedback(res.myEvaluation.feedback || '');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to load team.', 'error');
    } finally {
      setLoading(false);
    }
  }, [teamId, showToast]);

  useEffect(() => {
    loadTeam();
  }, [loadTeam]);

  const isLocked = evaluation?.status === 'SUBMITTED';

  const validationErrors = useMemo(() => {
    const errs: Record<string, string> = {};
    for (const c of EVALUATION_CRITERIA) {
      const raw = scores[c.key];
      const num = Number(raw);
      if (raw === '' || Number.isNaN(num) || num < 0 || num > c.maxMarks) {
        errs[c.key] = `Score must be between 0 and ${c.maxMarks}.`;
      }
    }
    return errs;
  }, [scores]);

  const liveTotal = useMemo(() => {
    let sum = 0;
    for (const c of EVALUATION_CRITERIA) {
      const num = Number(scores[c.key]);
      if (Number.isFinite(num) && num >= 0 && num <= c.maxMarks) {
        sum += num;
      }
    }
    return Math.round(sum * 100) / 100;
  }, [scores]);

  const handleSave = async (submit: boolean) => {
    if (Object.keys(validationErrors).length > 0) {
      showToast('Please enter valid numeric scores within each criterion limit.', 'error');
      return;
    }

    if (submit) setSubmitting(true);
    else setSavingDraft(true);

    try {
      const res = await api.saveJudgeEvaluation(teamId, {
        technicalDepth: Number(scores.technicalDepth),
        innovation: Number(scores.innovation),
        problemIdentification: Number(scores.problemIdentification),
        resultsDemonstration: Number(scores.resultsDemonstration),
        presentationQA: Number(scores.presentationQA),
        feedback: overallFeedback,
        criteriaFeedback,
        submit,
      });
      setEvaluation(res.evaluation);
      setConfirmOpen(false);
      showToast(
        submit
          ? 'Evaluation submitted and locked.'
          : 'Draft evaluation saved.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save evaluation.', 'error');
    } finally {
      setSavingDraft(false);
      setSubmitting(false);
    }
  };

  const handleDownloadPpt = async () => {
    if (!team) return;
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
    <JudgeLayout
      title={team ? `Evaluate · ${team.teamName}` : 'Project Evaluation'}
      subtitle={team ? `${team.teamId} · ${team.collegeName}` : undefined}
      actions={
        <Link
          to="/judge/dashboard"
          className="min-h-[40px] px-4 rounded-2xl bg-[#F0E8FA] text-[#421C70] text-sm font-semibold hover:bg-[#e5d8f6] inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
      }
    >
      {loading ? (
        <div className="p-10 text-center text-sm text-[#421C70]">Loading evaluation form...</div>
      ) : !team ? (
        <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-10 text-center text-sm text-[#421C70]">
          Team not found or not approved for evaluation.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Evaluation Form */}
          <div className="lg:col-span-8 space-y-6">
            {isLocked && (
              <div className="rounded-3xl bg-[#421C70] text-white p-5 flex items-center gap-4">
                <div className="w-10 h-10 rounded-2xl bg-[#E3EF70] text-[#301052] flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#E3EF70]">Evaluation Submitted &amp; Locked</p>
                  <p className="text-xs text-[#F0E8FA]/85 mt-0.5 tabular-nums">
                    Submitted by {user?.displayName} on {formatDateTime(evaluation?.submittedAt)}. Contact the Event Administrator if reopening is required.
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex items-center justify-between gap-4 border-b border-[#F0E8FA] pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-[#301052]">Scoring Rubric</h2>
                  <p className="text-xs text-[#421C70]/75">
                    Enter marks within each criterion maximum. Total is calculated automatically.
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-[#58259A]">Live Total</p>
                  <p className="text-3xl font-extrabold text-[#301052] tabular-nums">
                    {liveTotal} <span className="text-base font-bold text-[#421C70]/60">/ 100</span>
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {EVALUATION_CRITERIA.map((c, index) => {
                  const err = validationErrors[c.key];
                  return (
                    <div
                      key={c.key}
                      className="rounded-2xl bg-[#F0E8FA]/45 border border-[#BDA9D4]/30 p-5 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-[#301052]">
                            0{index + 1}. {c.label}
                          </h3>
                          <p className="text-xs text-[#421C70]/75 mt-0.5">{c.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <label htmlFor={`score-${c.key}`} className="sr-only">
                            {c.label} Score
                          </label>
                          <input
                            id={`score-${c.key}`}
                            type="number"
                            min={0}
                            max={c.maxMarks}
                            step="0.5"
                            disabled={isLocked}
                            value={scores[c.key]}
                            onChange={(e) =>
                              setScores((prev) => ({ ...prev, [c.key]: e.target.value }))
                            }
                            className={`w-24 min-h-[44px] rounded-2xl bg-white px-3 text-center text-lg font-extrabold text-[#301052] tabular-nums border focus:outline-none focus:ring-2 focus:ring-[#58259A]/30 ${
                              err ? 'border-red-500' : 'border-[#BDA9D4]'
                            } disabled:bg-[#F0E8FA]`}
                          />
                          <span className="text-sm font-bold text-[#58259A] tabular-nums">
                            / {c.maxMarks}
                          </span>
                        </div>
                      </div>

                      {err && <p className="text-xs font-semibold text-red-600">{err}</p>}

                      <div>
                        <label
                          htmlFor={`note-${c.key}`}
                          className="block text-xs font-semibold text-[#421C70]/80 mb-1"
                        >
                          Optional Criterion Feedback
                        </label>
                        <input
                          id={`note-${c.key}`}
                          type="text"
                          disabled={isLocked}
                          value={criteriaFeedback[c.key] || ''}
                          onChange={(e) =>
                            setCriteriaFeedback((prev) => ({ ...prev, [c.key]: e.target.value }))
                          }
                          placeholder={`Notes on ${c.label.toLowerCase()}...`}
                          className="w-full min-h-[40px] rounded-xl bg-white px-3.5 text-xs text-[#301052] border border-[#BDA9D4]/50 focus:outline-none focus:border-[#58259A] disabled:bg-[#F0E8FA]/60"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <Textarea
                label="Overall Judge Feedback (Optional)"
                rows={4}
                disabled={isLocked}
                value={overallFeedback}
                onChange={(e) => setOverallFeedback(e.target.value)}
                placeholder="Summarize strengths, technical remarks, and Q&A observations..."
              />

              {!isLocked && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-[#F0E8FA]">
                  <Button
                    variant="outline"
                    size="lg"
                    loading={savingDraft}
                    disabled={submitting}
                    onClick={() => handleSave(false)}
                    icon={<Save className="w-4 h-4" />}
                  >
                    Save Draft
                  </Button>
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={savingDraft || Object.keys(validationErrors).length > 0}
                    onClick={() => setConfirmOpen(true)}
                    icon={<CheckCircle2 className="w-4 h-4" />}
                  >
                    Submit Evaluation
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Right Reference Column: Team Info & PPT */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            <div className="bg-white rounded-3xl border border-[#BDA9D4]/40 p-6 shadow-xs space-y-4">
              <div>
                <p className="text-xs font-mono font-bold text-[#58259A] tabular-nums">{team.teamId}</p>
                <h3 className="text-xl font-extrabold text-[#301052] mt-1">{team.teamName}</h3>
                <p className="text-sm font-semibold text-[#58259A] mt-1">{team.projectTitle}</p>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#F0E8FA] text-xs text-[#301052]">
                <p>
                  <span className="text-[#421C70]/70">College:</span> <strong>{team.collegeName}</strong>
                </p>
                <p>
                  <span className="text-[#421C70]/70">Department:</span> <strong>{team.department}</strong>
                </p>
                <p>
                  <span className="text-[#421C70]/70">Participants:</span>{' '}
                  <strong>{team.participant1.name}</strong> &amp; <strong>{team.participant2.name}</strong>
                </p>
              </div>

              <div className="pt-3 border-t border-[#F0E8FA] space-y-3">
                <p className="text-xs font-bold text-[#58259A]">Reference Presentation</p>
                {team.pptFileName ? (
                  <>
                    <p className="text-xs font-medium text-[#301052] break-all">{team.pptFileName}</p>
                    <Button
                      variant="secondary"
                      size="md"
                      className="w-full"
                      loading={downloading}
                      onClick={handleDownloadPpt}
                      icon={<Download className="w-4 h-4" />}
                    >
                      Download PPT
                    </Button>
                  </>
                ) : (
                  <p className="text-xs text-[#421C70]/70">No presentation file uploaded for this team.</p>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-[#421C70] text-white p-6 space-y-2">
              <p className="text-xs font-bold text-[#E3EF70]">5-Minute Presentation Format</p>
              <p className="text-xs text-[#F0E8FA]/90">1 min · Technical Preparation</p>
              <p className="text-xs text-[#F0E8FA]/90">3 min · Project Presentation</p>
              <p className="text-xs text-[#F0E8FA]/90">1 min · Questions &amp; Answers</p>
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => handleSave(true)}
        title="Submit Final Evaluation"
        message={`Submit your final score of ${liveTotal} / 100 for "${team?.teamName}"? Once submitted, this evaluation is locked and only the Event Administrator can reopen it.`}
        confirmLabel="Confirm & Submit"
        loading={submitting}
      />
    </JudgeLayout>
  );
}
