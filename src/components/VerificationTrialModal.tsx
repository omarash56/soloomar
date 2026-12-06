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
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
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

export function VerificationTrialModal({ quest, onClose }: VerificationTrialModalProps) {
  const { state, completeQuestWithTrial } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);

  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [questionData, setQuestionData] = useState<QuestionPayload | null>(null);
  const [answer, setAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saveToVault, setSaveToVault] = useState(true);

  const fetchQuestion = useCallback(
    async (targetQuest: Quest) => {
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
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to generate verification question.');
        }
        setQuestionData({
          question: data.question,
          hint: data.hint,
          evaluationFocus: data.evaluationFocus,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unexpected network error.');
      } finally {
        setLoadingQuestion(false);
      }
    },
    [lang]
  );

  useEffect(() => {
    if (!quest) return;
    setAnswer('');
    setEvaluation(null);
    setQuestionData(null);
    setSaveToVault(quest.category === 'academic' || quest.category === 'skills');
    fetchQuestion(quest);
  }, [quest, fetchQuestion]);

  if (!quest) return null;

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionData || evaluating) return;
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
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate answer.');
      }
      const safeScore = Number(data.score) || 0;
      const fallback = buildFallbackQuestTitle(quest.title, quest.category, safeScore);
      const result: EvaluationPayload = {
        passed: Boolean(data.passed),
        score: safeScore,
        bonusPercent: Number(data.bonusPercent) || 0,
        verdictTitle: data.verdictTitle,
        feedback: data.feedback,
        earnedTitleAr: (typeof data.earnedTitleAr === 'string' && data.earnedTitleAr.trim()) || fallback.nameAr,
        earnedTitleEn: (typeof data.earnedTitleEn === 'string' && data.earnedTitleEn.trim()) || fallback.nameEn,
      };
      setEvaluation(result);
      if (!result.passed) {
        playSystemSound('fail', state.player.soundEnabled);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unexpected network error.');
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
            <div className="p-4 rounded-md bg-[#2A101B] border border-[#F43F5E]/50 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 text-sm text-[#FECDD3]">
                <AlertTriangle className="w-4 h-4 text-[#F43F5E] shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {!questionData && (
                <button
                  type="button"
                  onClick={() => fetchQuestion(quest)}
                  className="px-3 py-1.5 rounded-md bg-[#F43F5E]/20 hover:bg-[#F43F5E]/30 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copy.common.retry}
                </button>
              )}
            </div>
          )}

          {/* Question + Answer Form */}
          {!loadingQuestion && questionData && (
            <div className="space-y-5">
              {/* System Question Block */}
              <div className="p-5 rounded-md bg-[#030D20] border border-[#1E5499] space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#38D4FF]">{copy.trial.questionLabel}</span>
                  {!evaluation?.passed && (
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
                    <p className="text-xs text-[#7EA8D6]">{copy.trial.minCharsHint}</p>
                  </div>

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
                      disabled={evaluating || answer.trim().length < 4}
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
