import React, { useState } from 'react';
import { Check, Crown, Shield, Sparkles, X } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { JOB_CHANGE_MIN_LEVEL, JOB_CLASSES } from '../lib/systemMechanics';
import type { JobClassKey } from '../types/system';

interface JobChangeModalProps {
  open: boolean;
  onClose: () => void;
}

const SELECTABLE_CLASSES: JobClassKey[] = [
  'shadow_monarch',
  'arcane_scholar',
  'iron_vanguard',
  'master_architect',
];

export function JobChangeModal({ open, onClose }: JobChangeModalProps) {
  const { state, startJobChangeTrial, completeJobChange } = useSystem();
  const lang = state.player.language;
  const copy = getCopy(lang);
  const { player, jobChange } = state;

  const [selected, setSelected] = useState<JobClassKey>(
    player.jobClass !== 'none' ? player.jobClass : 'shadow_monarch'
  );

  if (!open) return null;

  const meetsLevel = player.level >= JOB_CHANGE_MIN_LEVEL || jobChange.unlocked;
  const completedQuestsTotal = state.quests.filter((q) => q.status === 'completed').length;
  const trialReadyToClaim =
    jobChange.completedAt !== undefined ||
    (jobChange.trialActive &&
      (jobChange.questsDuringTrial >= 1 || jobChange.focusDuringTrial >= 1)) ||
    completedQuestsTotal >= 2;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#01050E]/82 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl sys-panel rounded-md p-6 space-y-5 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#9BE7FF]/20">
          <div className="flex items-center gap-2 text-base font-extrabold text-[#F4FBFF] sys-text-glow-soft">
            <Crown className="w-5 h-5 text-[#A78BFA]" />
            <span>
              {lang === 'ar'
                ? 'مهمة تغيير الوظيفة (Job Change Quest)'
                : 'Job Change Quest'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.common.close}
            className="p-1.5 rounded-xs text-[#8CC2E8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Banner */}
        <div className="p-4 rounded-xs bg-[#04142E]/85 border border-[#A78BFA]/35 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold text-[#E9D5FF]">
              {lang === 'ar' ? 'الوظيفة الحالية:' : 'Current Class:'}{' '}
              <strong style={{ color: JOB_CLASSES[player.jobClass].accentColor }}>
                {lang === 'ar'
                  ? JOB_CLASSES[player.jobClass].nameAr
                  : JOB_CLASSES[player.jobClass].nameEn}
              </strong>
            </span>
            <span className="font-mono text-[#9CCAF0] tabular-nums">
              {lang === 'ar'
                ? `المستوى المطلوب: ${player.level}/${JOB_CHANGE_MIN_LEVEL}`
                : `Required Level: ${player.level}/${JOB_CHANGE_MIN_LEVEL}`}
            </span>
          </div>

          {!meetsLevel ? (
            <p className="text-[#8CC2E8] leading-relaxed">
              {lang === 'ar'
                ? `يُفتح اختبار تغيير الوظيفة تلقائيًا عند بلوغ المستوى ${JOB_CHANGE_MIN_LEVEL}، أو يمكنك بدء الاختبار التمهيدي الآن لإثبات جدارتك.`
                : `Job Change automatically unlocks at Level ${JOB_CHANGE_MIN_LEVEL}, or you can initiate the early proving trial right now.`}
            </p>
          ) : jobChange.trialActive && !trialReadyToClaim ? (
            <p className="text-[#FDE68A] leading-relaxed">
              {lang === 'ar'
                ? 'اختبار تغيير الوظيفة نشط الآن! أنجز مهمة واحدة موثّقة أو جلسة تركيز واحدة لإتمام الاختبار واختيار تخصصك.'
                : 'Trial Active! Complete 1 verified mission or 1 focus session to finish the trial and claim your class.'}
            </p>
          ) : (
            <p className="text-[#86EFAC] leading-relaxed">
              {lang === 'ar'
                ? 'أثبتّ أهليتك! اختر التخصص الذي يعكس أسلوب تطورك واحصل على +120 XP و +100 ذهب.'
                : 'Qualification verified! Select your specialization class below to claim +120 XP and +100 Gold.'}
            </p>
          )}
        </div>

        {/* Selectable Class Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {SELECTABLE_CLASSES.map((clsKey) => {
            const cls = JOB_CLASSES[clsKey];
            const isSelected = selected === clsKey;
            const isCurrent = player.jobClass === clsKey;
            return (
              <button
                key={clsKey}
                type="button"
                onClick={() => setSelected(clsKey)}
                className="text-start p-4 rounded-xs border transition-all space-y-2 cursor-pointer"
                style={{
                  borderColor: isSelected ? cls.accentColor : 'rgba(155, 231, 255, 0.2)',
                  backgroundColor: isSelected ? `${cls.accentColor}16` : 'rgba(3, 14, 34, 0.85)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold" style={{ color: cls.accentColor }}>
                    {lang === 'ar' ? cls.nameAr : cls.nameEn}
                  </span>
                  {isCurrent ? (
                    <span className="text-[11px] font-bold text-[#4ADE80]">
                      {lang === 'ar' ? 'الحالي' : 'Active'}
                    </span>
                  ) : isSelected ? (
                    <Check className="w-4 h-4 text-[#5CE1FF]" />
                  ) : null}
                </div>
                <p className="text-xs text-[#C6E8FF] leading-relaxed">
                  {lang === 'ar' ? cls.subtitleAr : cls.subtitleEn}
                </p>
                <p className="text-[11px] font-mono text-[#4ADE80] pt-1">
                  {lang === 'ar' ? cls.buffSummaryAr : cls.buffSummaryEn}
                </p>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#9BE7FF]/15 flex-wrap">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xs border border-[#1B4B8A] text-xs font-semibold text-[#C6E8FF] hover:text-white cursor-pointer"
          >
            {copy.common.cancel}
          </button>

          {!trialReadyToClaim && !jobChange.trialActive ? (
            <button
              type="button"
              onClick={() => {
                startJobChangeTrial();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xs bg-[#7C3AED] hover:bg-[#8B5CF6] text-white text-xs font-extrabold cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              <span>{lang === 'ar' ? 'بدء اختبار تغيير الوظيفة' : 'Start Job Change Trial'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!trialReadyToClaim}
              onClick={() => {
                completeJobChange(selected);
                onClose();
              }}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xs text-xs font-extrabold ${
                trialReadyToClaim
                  ? 'sys-btn-primary cursor-pointer'
                  : 'bg-[#041022] border border-[#1B3E70] text-[#5B7FA8] cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {player.jobClass === 'none'
                  ? lang === 'ar'
                    ? 'اعتماد التخصص الآن'
                    : 'Advance to Class Now'
                  : lang === 'ar'
                    ? 'تبديل التخصص'
                    : 'Switch Class'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
