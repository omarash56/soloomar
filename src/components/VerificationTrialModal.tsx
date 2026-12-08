import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookMarked,
  CheckCircle2,
  Coins,
  Cpu,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import {
  buildLocalVerificationPrompt,
  evaluateLocalVerificationAnswer,
} from '../lib/localVerification';
import { ATTRIBUTE_META, buildFallbackQuestTitle, xpToGold } from '../lib/progression';
import { playSystemSound } from '../lib/sound';
import type { Quest, TrialRecord } from '../types/system';
import { SystemHeaderBox, SystemWindowFrame } from './SystemFrame';

interface VerificationTrialModalProps {
  quest: Quest | null;
  onClose: () => void;
}

interface QuestionPayload {
  question: string;
  hint: string;
  evaluationFocus: string;
}

interface EvaluationPayload {
  passed: boolean;
  score: number;
  bonusPercent: number;
  verdictTitle: string;
  feedback: string;
  earnedTitleAr: string;
  earnedTitleEn: string;
}

// Session-level detection: if static deployment has no /api backend, open Local Verification in 0ms
let trialApiAvailable: boolean | null = null;

export function VerificationTrialModal({ quest, onClose }: VerificationTrialModalProps) {
  const { state, completeQuestWithTrial } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [verificationMode, setVerificationMode] = useState<'ai' | 'local'>('local');
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [questionData, setQuestionData] = useState<QuestionPayload | null>(null);
  const [answer, setAnswer] = useState('');
  const [actualMinutes, setActualMinutes] = useState<string>('20');
  const [confirmedExecution, setConfirmedExecution] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationPayload | null>(null);
  const [saveToVault, setSaveToVault] = useState(true);

  const activateLocalVerification = useCallback(
    (targetQuest: Quest) => {
      setVerificationMode('local');
      setLoadingQuestion(false);
      setEvaluation(null);
      setQuestionData(buildLocalVerificationPrompt(targetQuest, lang));
    },
    [lang]
  );

  const fetchQuestion = useCallback(
    async (targetQuest: Quest, forceRetry = false) => {
      // Instant local mode when offline or static build detected
      if (
        (!forceRetry && trialApiAvailable === false) ||
        (typeof navigator !== 'undefined' && !navigator.onLine)
      ) {
        activateLocalVerification(targetQuest);
        return;
      }

      setLoadingQuestion(true);
      setEvaluation(null);

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);

      try {
        const res = await fetch('/api/trial/question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            title: targetQuest.title,
            description: targetQuest.description,
            category: targetQuest.category,
            difficulty: targetQuest.difficulty,
            lang,
          }),
        });
        window.clearTimeout(timeoutId);

        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          trialApiAvailable = false;
          activateLocalVerification(targetQuest);
          return;
        }

        const data = (await res.json()) as Record<string, unknown>;
        if (!data.question) {
          trialApiAvailable = false;
          activateLocalVerification(targetQuest);
          return;
        }

        trialApiAvailable = true;
        setVerificationMode('ai');
        setQuestionData({
          question: String(data.question ?? ''),
          hint: String(data.hint ?? ''),
          evaluationFocus: String(data.evaluationFocus ?? ''),
        });
      } catch {
        window.clearTimeout(timeoutId);
        trialApiAvailable = false;
        activateLocalVerification(targetQuest);
      } finally {
        setLoadingQuestion(false);
      }
    },
    [lang, activateLocalVerification]
  );

  useEffect(() => {
    if (!quest) return;
    setAnswer('');
    setActualMinutes(String(Math.max(1, quest.durationMinutes || 20)));
    setConfirmedExecution(true);
    setEvaluation(null);
    setQuestionData(null);
    setSaveToVault(quest.category === 'academic' || quest.category === 'skills');
    void fetchQuestion(quest);
  }, [quest, fetchQuestion]);

  useEffect(() => {
    if (!quest) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quest, onClose]);

  if (!quest) return null;

  const runLocalEvaluation = () => {
    const localResult = evaluateLocalVerificationAnswer({
      answer,
      confirmedExecution,
      actualMinutes: Number(actualMinutes),
      lang,
    });
    const fallback = buildFallbackQuestTitle(quest.title, quest.category, localResult.score);
    const result: EvaluationPayload = {
      ...localResult,
      earnedTitleAr: localResult.passed ? fallback.nameAr : '',
      earnedTitleEn: localResult.passed ? fallback.nameEn : '',
    };
    setEvaluation(result);
    if (!result.passed) {
      playSystemSound('fail', state.player.soundEnabled);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionData || evaluating) return;

    if (verificationMode === 'local') {
      runLocalEvaluation();
      return;
    }

    if (answer.trim().length < 4) return;

    setEvaluating(true);
    try {
      const res = await fetch('/api/trial/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: quest.title,
          description: quest.description,
          category: quest.category,
          difficulty: quest.difficulty,
          question: questionData.question,
          evaluationFocus: questionData.evaluationFocus,
          answer: answer.trim(),
          lang,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        trialApiAvailable = false;
        setVerificationMode('local');
        runLocalEvaluation();
        return;
      }
      const data = (await res.json()) as Record<string, unknown>;
      const safeScore = Number(data.score) || 0;
      const fallback = buildFallbackQuestTitle(quest.title, quest.category, safeScore);
      const result: EvaluationPayload = {
        passed: Boolean(data.passed),
        score: safeScore,
        bonusPercent: Number(data.bonusPercent) || 0,
        verdictTitle: String(data.verdictTitle ?? ''),
        feedback: String(data.feedback ?? ''),
        earnedTitleAr:
          (typeof data.earnedTitleAr === 'string' && data.earnedTitleAr.trim()) || fallback.nameAr,
        earnedTitleEn:
          (typeof data.earnedTitleEn === 'string' && data.earnedTitleEn.trim()) || fallback.nameEn,
      };
      setEvaluation(result);
      if (!result.passed) {
        playSystemSound('fail', state.player.soundEnabled);
      }
    } catch {
      trialApiAvailable = false;
      setVerificationMode('local');
      runLocalEvaluation();
    } finally {
      setEvaluating(false);
    }
  };

  const bonusXp =
    evaluation && evaluation.passed
      ? Math.round((quest.xpReward * evaluation.bonusPercent) / 100)
      : 0;
  const totalAwardedXp = quest.xpReward + bonusXp;
  const goldAwarded = xpToGold(totalAwardedXp);

  const handleClaim = () => {
    if (!evaluation || !evaluation.passed || !questionData) return;
    const record: TrialRecord = {
      question: questionData.question,
      answer: answer.trim(),
      score: evaluation.score,
      bonusPercent: evaluation.bonusPercent,
      verdictTitle: evaluation.verdictTitle,
      feedback: evaluation.feedback,
      awardedXp: totalAwardedXp,
      completedAt: new Date().toISOString(),
      earnedTitleAr: evaluation.earnedTitleAr,
      earnedTitleEn: evaluation.earnedTitleEn,
    };
    completeQuestWithTrial(quest.id, record, saveToVault);
    onClose();
  };

  const attrColor = ATTRIBUTE_META[quest.category].color;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01050E]/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <SystemWindowFrame innerClassName="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1B4B8A]">
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <SystemHeaderBox title={copy.trial.header} compact />
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#8CC2E8]">
                  {verificationMode === 'local' ? (
                    <>
                      <Cpu className="w-3.5 h-3.5 text-[#38D4FF]" />
                      <span>{lang === 'ar' ? 'تحقق محلي فوري' : 'Instant Local Engine'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#38D4FF]" />
                      <span>{lang === 'ar' ? 'تقييم ذكي متصل' : 'AI Connected'}</span>
                    </>
                  )}
                </span>
              </div>

              <h3 className="text-lg font-bold text-[#F4FBFF] leading-snug">{quest.title}</h3>
              <div className="flex items-center gap-2 text-xs text-[#8CC2E8] tabular-nums">
                <span style={{ color: attrColor }} className="font-semibold">
                  {copy.attributes[quest.category]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#38D4FF]">+{quest.xpReward} XP</span>
                <span aria-hidden="true">·</span>
                <span>{copy.difficulties[quest.difficulty]}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.common.close}
              className="p-2 rounded-md text-[#8CC2E8] hover:text-white hover:bg-[#072149]/80 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Loading Question State */}
          {loadingQuestion && (
            <div className="py-10 text-center space-y-3">
              <Loader2 className="w-7 h-7 text-[#38D4FF] animate-spin mx-auto" />
              <p className="text-sm text-[#8CC2E8]">{copy.trial.loadingQuestion}</p>
            </div>
          )}

          {/* Question + Answer Form */}
          {!loadingQuestion && questionData && (
            <div className="space-y-5">
              {/* System Question Block */}
              <div className="p-4 rounded-lg bg-[#041530]/65 border border-[#1B4B8A] space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#38D4FF] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{copy.trial.questionLabel}</span>
                  </span>
                  {verificationMode === 'ai' && !evaluation?.passed && (
                    <button
                      type="button"
                      onClick={() => void fetchQuestion(quest, true)}
                      disabled={evaluating}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8CC2E8] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{copy.trial.regenerateQuestion}</span>
                    </button>
                  )}
                </div>
                <p className="text-sm sm:text-base font-semibold text-[#F4FBFF] leading-relaxed">
                  {questionData.question}
                </p>
                {questionData.hint && (
                  <p className="text-xs text-[#8CC2E8] leading-relaxed">{questionData.hint}</p>
                )}
              </div>

              {/* Answer Form (hidden once passed) */}
              {!evaluation?.passed && (
                <form onSubmit={handleEvaluate} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="trial-answer" className="block text-xs font-semibold text-[#C6E8FF]">
                      {copy.trial.answerLabel}
                    </label>
                    <textarea
                      id="trial-answer"
                      rows={4}
                      autoFocus
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      disabled={evaluating}
                      placeholder={copy.trial.answerPlaceholder}
                      className="sys-input w-full px-3.5 py-3 rounded-md text-sm resize-y leading-relaxed"
                    />
                    <p className="text-xs text-[#6FA0CC]">
                      {verificationMode === 'local'
                        ? lang === 'ar'
                          ? 'اكتب وصفًا واضحًا من 4 كلمات حقيقية على الأقل — كلما كانت تفاصيلك أدق زادت درجتك وبونص الـ XP.'
                          : 'Write at least 4 distinct real words — richer specifics unlock higher scores and bonus XP.'
                        : copy.trial.minCharsHint}
                    </p>
                  </div>

                  {/* Objective execution details in local mode */}
                  {verificationMode === 'local' && (
                    <div className="p-4 rounded-lg bg-[#041430]/55 border border-[#9BE7FF]/20 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <label
                          htmlFor="local-actual-minutes"
                          className="text-xs font-medium text-[#C6E8FF]"
                        >
                          {lang === 'ar'
                            ? 'المدة الفعلية المستغرقة (بالدقائق):'
                            : 'Actual time spent (minutes):'}
                        </label>
                        <input
                          id="local-actual-minutes"
                          type="number"
                          min={1}
                          max={600}
                          value={actualMinutes}
                          onChange={(e) => setActualMinutes(e.target.value)}
                          className="sys-input w-24 px-3 py-1.5 rounded-md text-sm font-mono tabular-nums"
                        />
                      </div>

                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmedExecution}
                          onChange={(e) => setConfirmedExecution(e.target.checked)}
                          className="mt-0.5 accent-[#38D4FF] cursor-pointer"
                        />
                        <span className="text-xs text-[#C6E8FF] leading-relaxed">
                          {lang === 'ar'
                            ? 'أؤكد بصدق أنني أنجزت هذه المهمة فعليًا وأن التفاصيل المكتوبة أعلاه حقيقية.'
                            : 'I honestly confirm that I completed this mission and the details above are real.'}
                        </span>
                      </label>
                    </div>
                  )}

                  {/* Failed Evaluation Feedback */}
                  {evaluation && !evaluation.passed && (
                    <div className="p-4 rounded-lg bg-[#26190E] border border-[#F59E0B]/40 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-[#FBBF24]">
                          {evaluation.verdictTitle}
                        </span>
                        <span className="font-mono text-xs font-bold text-[#FBBF24] tabular-nums">
                          {copy.trial.scoreText}: {evaluation.score}/100
                        </span>
                      </div>
                      <p className="text-xs text-[#FDE68A]/90 leading-relaxed">
                        {evaluation.feedback}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={evaluating}
                      className="px-4 py-2 rounded-md border border-[#225CA6] text-xs font-medium text-[#C6E8FF] hover:text-white hover:bg-[#051B3B]/75 transition-colors cursor-pointer"
                    >
                      {copy.common.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={
                        evaluating ||
                        answer.trim().length < 4 ||
                        (verificationMode === 'local' && !confirmedExecution)
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-md sys-btn-primary disabled:opacity-45 text-xs font-semibold cursor-pointer"
                    >
                      {evaluating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>{copy.trial.evaluating}</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {evaluation && !evaluation.passed
                              ? copy.trial.tryAgainBtn
                              : copy.trial.submitAnswer}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Passed Verdict Panel */}
              {evaluation && evaluation.passed && (
                <div className="space-y-4">
                  <div className="p-5 rounded-lg bg-[#072018] border border-[#22C55E]/40 space-y-3">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 text-[#4ADE80]">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span className="text-sm font-bold">{evaluation.verdictTitle}</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#4ADE80] tabular-nums">
                        {copy.trial.scoreText}: {evaluation.score}/100
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#DCFCE7] leading-relaxed">
                      {evaluation.feedback}
                    </p>

                    <div className="pt-3 border-t border-[#22C55E]/25 space-y-2 text-xs sm:text-sm tabular-nums">
                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <span className="text-[#86EFAC]">{copy.trial.passedReward}</span>
                        <div className="font-mono font-bold text-white flex items-center gap-2">
                          <span>+{quest.xpReward} XP</span>
                          {bonusXp > 0 && (
                            <span className="text-[#FBBF24]">
                              (+{bonusXp} {copy.missions.bonusLabel})
                            </span>
                          )}
                          <span className="text-[#4ADE80]">= +{totalAwardedXp} XP</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1.5 text-[#FDE68A] text-xs font-medium">
                          <Coins className="w-4 h-4 text-[#FBBF24]" />
                          <span>{copy.shop.goldUnit}</span>
                        </span>
                        <span className="font-mono font-bold text-[#FBBF24]">
                          +{goldAwarded} {copy.shop.goldUnit}
                        </span>
                      </div>

                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1.5 text-[#C6E8FF] text-xs font-medium">
                          <Award className="w-4 h-4 text-[#4ADE80]" />
                          <span>{copy.trial.earnedTitleReward}</span>
                        </span>
                        <span className="font-bold text-[#4ADE80]">
                          [{lang === 'ar' ? evaluation.earnedTitleAr : evaluation.earnedTitleEn}]
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Archive Trial insight directly to Knowledge Vault */}
                  <label className="flex items-start gap-3 p-3.5 rounded-lg bg-[#041430]/55 border border-[#9BE7FF]/20 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveToVault}
                      onChange={(e) => setSaveToVault(e.target.checked)}
                      className="mt-0.5 accent-[#38D4FF] cursor-pointer"
                    />
                    <span className="text-xs text-[#C6E8FF] leading-relaxed inline-flex items-center gap-1.5">
                      <BookMarked className="w-3.5 h-3.5 text-[#38D4FF] shrink-0" />
                      <span>{copy.vault.saveToVaultCheckbox}</span>
                    </span>
                  </label>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleClaim}
                      className="px-5 py-2.5 rounded-md bg-[#22C55E] hover:bg-[#16A34A] text-[#052E16] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                    >
                      {copy.trial.claimAndContinue}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </SystemWindowFrame>
      </div>
    </div>
  );
}
