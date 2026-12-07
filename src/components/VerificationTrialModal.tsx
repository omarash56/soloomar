import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookMarked,
  CheckCircle2,
  Coins,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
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

async function parseJsonSafe(res: Response, lang: 'ar' | 'en'): Promise<Record<string, unknown>> {
  const rawText = await res.text();
  if (!rawText) return {};
  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    throw new Error(
      lang === 'ar'
        ? 'تعذر الاتصال بخادم التقييم الذكي حاليًا (استجابة غير متوقعة). يمكنك إعادة المحاولة أو استخدام التحقق المحلي.'
        : 'Unable to reach the AI evaluation server right now (unexpected response). You can retry or continue with local verification.'
    );
  }
}

export function VerificationTrialModal({ quest, onClose }: VerificationTrialModalProps) {
  const { state, completeQuestWithTrial } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [verificationMode, setVerificationMode] = useState<'ai' | 'local'>('ai');
  const [aiUnavailableReason, setAiUnavailableReason] = useState<string | null>(null);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [questionData, setQuestionData] = useState<QuestionPayload | null>(null);
  const [answer, setAnswer] = useState('');
  const [actualMinutes, setActualMinutes] = useState<string>('20');
  const [confirmedExecution, setConfirmedExecution] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveToVault, setSaveToVault] = useState(true);

  const activateLocalVerification = useCallback(
    (targetQuest: Quest, reason?: string) => {
      setVerificationMode('local');
      if (reason) {
        setAiUnavailableReason(reason);
      }
      setErrorMsg(null);
      setEvaluation(null);
      setQuestionData(buildLocalVerificationPrompt(targetQuest, lang));
    },
    [lang]
  );

  const fetchQuestion = useCallback(
    async (targetQuest: Quest) => {
      setVerificationMode('ai');
      setAiUnavailableReason(null);
      setLoadingQuestion(true);
      setErrorMsg(null);
      setEvaluation(null);
      try {
        const res = await fetch('/api/trial/question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: targetQuest.title,
            description: targetQuest.description,
            category: targetQuest.category,
            difficulty: targetQuest.difficulty,
            lang,
          }),
        });
        const data = await parseJsonSafe(res, lang);
        if (!res.ok) {
          throw new Error(
            (typeof data.error === 'string' && data.error) ||
              (lang === 'ar'
                ? 'تعذر إنشاء سؤال التحقق الذكي حاليًا.'
                : 'Failed to generate verification question.')
          );
        }
        setQuestionData({
          question: String(data.question ?? ''),
          hint: String(data.hint ?? ''),
          evaluationFocus: String(data.evaluationFocus ?? ''),
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذر الاتصال بالشبكة حاليًا.'
              : 'Unexpected network error.';
        setErrorMsg(msg);
      } finally {
        setLoadingQuestion(false);
      }
    },
    [lang]
  );

  useEffect(() => {
    if (!quest) return;
    setVerificationMode('ai');
    setAiUnavailableReason(null);
    setAnswer('');
    setActualMinutes(String(Math.max(1, quest.durationMinutes || 20)));
    setConfirmedExecution(false);
    setEvaluation(null);
    setQuestionData(null);
    setSaveToVault(quest.category === 'academic' || quest.category === 'skills');
    fetchQuestion(quest);
  }, [quest, fetchQuestion]);

  if (!quest) return null;

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionData || evaluating) return;

    if (verificationMode === 'local') {
      setErrorMsg(null);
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
      return;
    }

    if (answer.trim().length < 4) {
      setErrorMsg(copy.trial.minCharsHint);
      return;
    }

    setEvaluating(true);
    setErrorMsg(null);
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
      const data = await parseJsonSafe(res, lang);
      if (!res.ok) {
        throw new Error(
          (typeof data.error === 'string' && data.error) ||
            (lang === 'ar' ? 'تعذر تقييم الإجابة حاليًا.' : 'Failed to evaluate answer.')
        );
      }
      const safeScore = Number(data.score) || 0;
      const fallback = buildFallbackQuestTitle(quest.title, quest.category, safeScore);
      const result: EvaluationPayload = {
        passed: Boolean(data.passed),
        score: safeScore,
        bonusPercent: Number(data.bonusPercent) || 0,
        verdictTitle: String(data.verdictTitle ?? ''),
        feedback: String(data.feedback ?? ''),
        earnedTitleAr: (typeof data.earnedTitleAr === 'string' && data.earnedTitleAr.trim()) || fallback.nameAr,
        earnedTitleEn: (typeof data.earnedTitleEn === 'string' && data.earnedTitleEn.trim()) || fallback.nameEn,
      };
      setEvaluation(result);
      if (!result.passed) {
        playSystemSound('fail', state.player.soundEnabled);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذر الاتصال بالشبكة حاليًا.'
            : 'Unexpected network error.'
      );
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
      className="fixed inset-0 z-50 bg-[#01040A]/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <SystemWindowFrame innerClassName="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#143668]">
            <div className="space-y-3 min-w-0 flex-1">
              <div className="flex justify-start">
                <SystemHeaderBox title={copy.trial.header} compact />
              </div>
              <h3 className="text-xl font-extrabold text-[#E8FAFF] sys-text-glow leading-snug">
                {quest.title}
              </h3>
              <div className="flex items-center gap-2 text-xs text-[#7EA8D6] tabular-nums">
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
              className="p-2 rounded-md text-[#7EA8D6] hover:text-white hover:bg-[#072042] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Loading Question State */}
          {loadingQuestion && (
            <div className="py-10 text-center space-y-4">
              <Loader2 className="w-8 h-8 text-[#38D4FF] animate-spin mx-auto" />
              <p className="text-sm text-[#9CCAF0]">{copy.trial.loadingQuestion}</p>
            </div>
          )}

          {/* Error Alert */}
          {errorMsg && !loadingQuestion && (
            <div className="p-4 rounded-md bg-[#2A101B] border border-[#F43F5E]/50 space-y-3">
              <div className="flex items-start gap-3 text-sm text-[#FECDD3]">
                <AlertTriangle className="w-4 h-4 text-[#F43F5E] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
              <div className="flex items-center justify-end gap-2.5 flex-wrap">
                {!questionData && (
                  <button
                    type="button"
                    onClick={() => fetchQuestion(quest)}
                    className="px-3 py-1.5 rounded-md bg-[#F43F5E]/20 hover:bg-[#F43F5E]/30 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copy.common.retry}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => activateLocalVerification(quest, errorMsg)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#051B3B] hover:bg-[#082957] border border-[#38D4FF]/60 text-xs font-bold text-[#E8FAFF] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#38D4FF]" />
                  <span>
                    {lang === 'ar'
                      ? 'المتابعة بالتحقق المحلي (بدون AI)'
                      : 'Continue with Local Verification (No AI)'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Question + Answer Form */}
          {!loadingQuestion && questionData && (
            <div className="space-y-5">
              {/* Transparent notice when using local verification mode */}
              {verificationMode === 'local' && (
                <div className="p-3.5 rounded-md bg-[#041530] border border-[#1E5499] flex items-center justify-between gap-3 flex-wrap text-xs text-[#9CCAF0]">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <ShieldCheck className="w-4 h-4 text-[#38D4FF] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      {lang === 'ar'
                        ? 'وضع التحقق الموضوعي المحلي (التقييم الذكي بـ Gemini غير متاح حاليًا). يمنح نقاط XP الأساسية فقط بعد توثيق فعلي.'
                        : 'Local objective verification mode (Gemini AI evaluation is currently unavailable). Awards base XP only after genuine documentation.'}
                      {aiUnavailableReason ? ` — ${aiUnavailableReason}` : ''}
                    </span>
                  </div>
                  {!evaluation?.passed && (
                    <button
                      type="button"
                      onClick={() => fetchQuestion(quest)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#5CE1FF] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'إعادة تجربة AI' : 'Retry AI'}</span>
                    </button>
                  )}
                </div>
              )}

              {/* System Question Block */}
              <div className="p-5 rounded-md bg-[#030D20] border border-[#1E5499] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#38D4FF]">
                    {verificationMode === 'local'
                      ? lang === 'ar'
                        ? 'سؤال التحقق المحلي'
                        : 'Local Verification Prompt'
                      : copy.trial.questionLabel}
                  </span>
                  {verificationMode === 'ai' && !evaluation?.passed && (
                    <button
                      type="button"
                      onClick={() => fetchQuestion(quest)}
                      disabled={evaluating}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7EA8D6] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{copy.trial.regenerateQuestion}</span>
                    </button>
                  )}
                </div>
                <p className="text-base font-bold text-[#E8FAFF] leading-relaxed">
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
                    <label htmlFor="trial-answer" className="block text-sm font-semibold text-[#C6E8FF]">
                      {copy.trial.answerLabel}
                    </label>
                    <textarea
                      id="trial-answer"
                      rows={4}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      disabled={evaluating}
                      placeholder={copy.trial.answerPlaceholder}
                      className="w-full px-4 py-3 rounded-md bg-[#030B1B] border border-[#1B4B8A] text-white placeholder-[#4E79A8] focus:outline-none focus:border-[#38D4FF] transition-colors resize-y leading-relaxed"
                    />
                    <p className="text-xs text-[#7EA8D6]">
                      {verificationMode === 'local'
                        ? lang === 'ar'
                          ? 'اكتب وصفًا حقيقيًا من 4 كلمات واضحة على الأقل (20 حرفًا+) — يتم رفض النص العشوائي أو القصير.'
                          : 'Write at least 4 distinct real words (20+ characters) describing what you did — random or short filler is rejected.'
                        : copy.trial.minCharsHint}
                    </p>
                  </div>

                  {/* Objective execution details required in local verification mode */}
                  {verificationMode === 'local' && (
                    <div className="p-4 rounded-md bg-[#030B1B] border border-[#1B4B8A] space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <label
                          htmlFor="local-actual-minutes"
                          className="text-xs font-semibold text-[#C6E8FF]"
                        >
                          {lang === 'ar'
                            ? 'المدة الفعلية التي استغرقتها في الإنجاز (بالدقائق):'
                            : 'Actual time spent completing this mission (minutes):'}
                        </label>
                        <input
                          id="local-actual-minutes"
                          type="number"
                          min={1}
                          max={600}
                          value={actualMinutes}
                          onChange={(e) => setActualMinutes(e.target.value)}
                          className="w-28 px-3 py-1.5 rounded-md bg-[#020816] border border-[#1E5499] text-sm font-mono text-white tabular-nums focus:outline-none focus:border-[#38D4FF]"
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
                            : 'I honestly confirm that I completed this mission and the details written above are real.'}
                        </span>
                      </label>
                    </div>
                  )}

                  {/* Failed Evaluation Feedback */}
                  {evaluation && !evaluation.passed && (
                    <div className="p-4 rounded-md bg-[#26190E] border border-[#FBBF24]/50 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-bold text-[#FBBF24]">{evaluation.verdictTitle}</span>
                        <span className="font-mono text-xs font-bold text-[#FBBF24] tabular-nums">
                          {copy.trial.scoreText}: {evaluation.score}/100
                        </span>
                      </div>
                      <p className="text-sm text-[#FDE68A]/90 leading-relaxed">{evaluation.feedback}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      disabled={evaluating}
                      className="px-4 py-2.5 rounded-md border border-[#1B4B8A] text-sm font-semibold text-[#C6E8FF] hover:text-white transition-colors cursor-pointer"
                    >
                      {copy.common.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={
                        evaluating ||
                        (verificationMode === 'ai'
                          ? answer.trim().length < 4
                          : answer.trim().length < 4 || !confirmedExecution)
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md sys-btn-primary disabled:opacity-50 text-sm font-extrabold cursor-pointer"
                    >
                      {evaluating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>{copy.trial.evaluating}</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>
                            {verificationMode === 'local'
                              ? lang === 'ar'
                                ? 'اعتماد التحقق المحلي'
                                : 'Verify Locally'
                              : evaluation && !evaluation.passed
                                ? copy.trial.tryAgainBtn
                                : copy.trial.submitAnswer}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Passed Verdict Panel with Preview of Earned Mastery Title */}
              {evaluation && evaluation.passed && (
                <div className="space-y-5">
                  <div className="p-5 rounded-md bg-[#041F1B] border border-[#4ADE80]/55 space-y-3">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2.5 text-[#4ADE80]">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span className="text-base font-extrabold">{evaluation.verdictTitle}</span>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#4ADE80] tabular-nums">
                        {copy.trial.scoreText}: {evaluation.score}/100
                      </span>
                    </div>
                    <p className="text-sm text-[#DCFCE7] leading-relaxed">{evaluation.feedback}</p>

                    <div className="pt-3 border-t border-[#4ADE80]/25 space-y-2 text-sm tabular-nums">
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
                        <span className="inline-flex items-center gap-1.5 text-[#FDE68A] text-xs font-semibold">
                          <Coins className="w-4 h-4 text-[#FBBF24]" />
                          <span>{copy.shop.goldUnit}</span>
                        </span>
                        <span className="font-mono font-extrabold text-[#FBBF24]">
                          +{goldAwarded} {copy.shop.goldUnit}
                        </span>
                      </div>

                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <span className="inline-flex items-center gap-1.5 text-[#7CE6FF] text-xs font-semibold">
                          <Award className="w-4 h-4 text-[#4ADE80]" />
                          <span>{copy.trial.earnedTitleReward}</span>
                        </span>
                        <span className="font-extrabold text-[#4ADE80] sys-text-glow-green">
                          [{lang === 'ar' ? evaluation.earnedTitleAr : evaluation.earnedTitleEn}]
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Feature #9: Archive Trial insight directly to Knowledge Vault */}
                  <label className="flex items-start gap-3 p-3.5 rounded-xs bg-[#030D20] border border-[#1E5499] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveToVault}
                      onChange={(e) => setSaveToVault(e.target.checked)}
                      className="mt-0.5 accent-[#5CE1FF] cursor-pointer"
                    />
                    <span className="text-xs text-[#C6E8FF] leading-relaxed inline-flex items-center gap-1.5">
                      <BookMarked className="w-3.5 h-3.5 text-[#5CE1FF] shrink-0" />
                      <span>{copy.vault.saveToVaultCheckbox}</span>
                    </span>
                  </label>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleClaim}
                      className="px-6 py-3 rounded-md bg-[#4ADE80] hover:bg-[#22C55E] text-[#02120B] font-extrabold text-sm transition-colors shadow-[0_0_22px_rgba(74,222,128,0.45)] cursor-pointer"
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
