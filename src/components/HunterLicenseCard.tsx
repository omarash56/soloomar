import React, { useMemo, useState } from 'react';
import { Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import { getCopy } from '../lib/i18n';
import { addDaysToDateKey, computeStreaks, getLocalDateKey, getRankTier, getTitleById } from '../lib/progression';
import { JOB_CLASSES } from '../lib/systemMechanics';
import type { AttributeKey } from '../types/system';

const ATTR_ORDER: Array<{ key: AttributeKey; code: string }> = [
  { key: 'physical', code: 'STR' },
  { key: 'discipline', code: 'VIT' },
  { key: 'skills', code: 'AGI' },
  { key: 'academic', code: 'INT' },
  { key: 'perception', code: 'PER' },
];

export function HunterLicenseCard() {
  const { state } = useSystem();
  const { player, quests, focusSessions, activityByDate, shadows } = state;
  const lang = player.language;
  const copy = getCopy(lang);

  const [evaluatedAt, setEvaluatedAt] = useState<string | null>(null);

  const rankTier = getRankTier(player.rank);
  const jobDef = JOB_CLASSES[player.jobClass] ?? JOB_CLASSES.none;
  const titleDef = getTitleById(player.equippedTitleId, player.customTitles);
  const { currentStreak, bestStreak } = computeStreaks(activityByDate);

  // Last 30-day Re-Evaluation Metrics
  const eval30 = useMemo(() => {
    const today = getLocalDateKey();
    let xp30 = 0;
    let quests30 = 0;
    let focus30 = 0;
    let activeDays30 = 0;

    for (let i = 0; i < 30; i++) {
      const k = addDaysToDateKey(today, -i);
      const rec = activityByDate[k];
      if (rec) {
        xp30 += rec.xpEarned;
        quests30 += rec.questsCompleted;
        focus30 += rec.focusMinutes;
        if (rec.xpEarned > 0 || rec.questsCompleted > 0 || rec.focusMinutes > 0) {
          activeDays30 += 1;
        }
      }
    }

    const verdictAr =
      xp30 >= 2500
        ? 'نتيجة إعادة التقييم: طاقة غير قابلة للقياس — صياد من النخبة العليا!'
        : xp30 >= 1000
          ? 'نتيجة إعادة التقييم: يقظة ثانية واضحة — تطور متسارع وثابت.'
          : xp30 >= 300
            ? 'نتيجة إعادة التقييم: نمو متصاعد — استمر في رفع الحصة اليومية.'
            : 'نتيجة إعادة التقييم: بداية الاستيقاظ — ركّز على تثبيت البروتوكول اليومي.';

    const verdictEn =
      xp30 >= 2500
        ? 'Re-Evaluation Verdict: Unmeasurable Mana Output — Peak Elite Hunter!'
        : xp30 >= 1000
          ? 'Re-Evaluation Verdict: Secondary Awakening Confirmed — Strong Momentum.'
          : xp30 >= 300
            ? 'Re-Evaluation Verdict: Steady Climb — Keep Expanding Your Daily Quota.'
            : 'Re-Evaluation Verdict: Early Awakening — Lock In Your Daily Protocol.';

    return { xp30, quests30, focus30, activeDays30, verdictAr, verdictEn };
  }, [activityByDate]);

  const completedTotal = quests.filter((q) => q.status === 'completed').length;
  const totalFocusHrs = Math.round((focusSessions.reduce((a, s) => a + s.durationMinutes, 0) / 60) * 10) / 10;

  // High-Resolution PNG Export via Canvas
  const handleDownloadCard = () => {
    const canvas = document.createElement('canvas');
    const W = 1200;
    const H = 680;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Deep dark metallic background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#020918');
    bg.addColorStop(0.55, '#071B3B');
    bg.addColorStop(1, '#020B1C');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric grid
    ctx.strokeStyle = 'rgba(92, 225, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer Holographic Border
    ctx.strokeStyle = rankTier.color;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = 'rgba(155, 231, 255, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Header
    ctx.fillStyle = '#5CE1FF';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('HUNTER ASSOCIATION · OFFICIAL LICENSE', 70, 92);

    ctx.fillStyle = '#7EA8D6';
    ctx.font = '18px monospace';
    const joined = new Date(player.joinedAt).toISOString().slice(0, 10);
    ctx.fillText(`ISSUED: ${joined}`, W - 290, 92);

    // Divider
    ctx.strokeStyle = 'rgba(155, 231, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(70, 114);
    ctx.lineTo(W - 70, 114);
    ctx.stroke();

    // Rank Crest Box
    ctx.fillStyle = 'rgba(4, 18, 42, 0.9)';
    ctx.fillRect(70, 150, 210, 220);
    ctx.strokeStyle = rankTier.color;
    ctx.lineWidth = 3;
    ctx.strokeRect(70, 150, 210, 220);

    ctx.fillStyle = rankTier.color;
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(player.rank, 175, 275);
    ctx.fillStyle = '#C6E8FF';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`LV. ${player.level}`, 175, 336);
    ctx.textAlign = 'start';

    // Player Identity
    ctx.fillStyle = '#F4FBFF';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText(player.name || 'Hunter', 320, 206);

    ctx.fillStyle = jobDef.accentColor;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`JOB: ${lang === 'ar' ? jobDef.nameAr : jobDef.nameEn}`, 320, 256);

    ctx.fillStyle = titleDef.accentColor;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`TITLE: [${lang === 'ar' ? titleDef.nameAr : titleDef.nameEn}]`, 320, 300);

    ctx.fillStyle = '#9CCAF0';
    ctx.font = '20px monospace';
    ctx.fillText(
      `TOTAL XP: ${player.totalXp}  ·  QUESTS: ${completedTotal}  ·  SHADOWS: ${shadows.length}  ·  BEST STREAK: ${bestStreak}D`,
      320,
      352
    );

    // 5 Core Attributes Strip
    ctx.strokeStyle = 'rgba(155, 231, 255, 0.2)';
    ctx.beginPath();
    ctx.moveTo(70, 412);
    ctx.lineTo(W - 70, 412);
    ctx.stroke();

    const colW = (W - 140) / 5;
    ATTR_ORDER.forEach((item, idx) => {
      const attr = player.attributes[item.key];
      const x = 70 + idx * colW;
      ctx.fillStyle = 'rgba(5, 22, 48, 0.85)';
      ctx.fillRect(x, 440, colW - 18, 128);
      ctx.strokeStyle = 'rgba(92, 225, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, 440, colW - 18, 128);

      ctx.fillStyle = '#5CE1FF';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(item.code, x + 20, 478);

      ctx.fillStyle = '#F4FBFF';
      ctx.font = 'bold 38px monospace';
      ctx.fillText(String(attr?.level ?? 1), x + 20, 526);

      ctx.fillStyle = '#4ADE80';
      ctx.font = '15px monospace';
      ctx.fillText(`+${attr?.allocatedPoints ?? 0} PTS`, x + 20, 554);
    });

    // Footer Signature
    ctx.fillStyle = '#6FA0CC';
    ctx.font = '16px monospace';
    ctx.fillText('THE SYSTEM · PERSONAL EVOLUTION PROTOCOL', 70, 622);
    ctx.fillStyle = '#4ADE80';
    ctx.fillText(`30-DAY XP: ${eval30.xp30}  ·  FOCUS: ${totalFocusHrs}H`, W - 400, 622);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `hunter-license-${player.rank}-lv${player.level}.png`;
    a.click();
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="text-lg font-extrabold text-[#F4FBFF] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#5CE1FF]" />
            <span>
              {lang === 'ar'
                ? 'إعادة التقييم وبطاقة الصياد الرسمية'
                : 'Hunter Re-Evaluation & Official License Card'}
            </span>
          </h3>
          <p className="text-xs text-[#8CC2E8] mt-0.5">
            {lang === 'ar'
              ? 'قياس أدائك خلال آخر 30 يومًا وتصدير بطاقة الصياد الخاصة بك كصورة عالية الدقة.'
              : 'Measure your last 30 days of execution and export your official Hunter License as a crisp PNG.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setEvaluatedAt(new Date().toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US'))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xs bg-[#061A3B] hover:bg-[#0B2A5C] border border-[#38D4FF]/45 text-xs font-bold text-[#D6F2FF] whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#38D4FF]" />
            <span>{lang === 'ar' ? 'إجراء إعادة التقييم الآن' : 'Run Re-Evaluation'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xs sys-btn-primary text-xs font-extrabold whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'حفظ البطاقة (PNG)' : 'Download Card (PNG)'}</span>
          </button>
        </div>
      </div>

      {/* Live Hunter License Preview Card */}
      <div
        className="sys-panel rounded-xs p-6 space-y-5 relative overflow-hidden"
        style={{
          borderColor: `${rankTier.color}88`,
          boxShadow: `0 0 32px -12px ${rankTier.glow}`,
        }}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#9BE7FF]/20">
          <div className="flex items-center gap-4">
            <div
              className="w-20 h-20 rounded-xs flex flex-col items-center justify-center border-2 shrink-0"
              style={{
                borderColor: rankTier.color,
                backgroundColor: `${rankTier.color}18`,
              }}
            >
              <span
                className="text-3xl font-black font-display leading-none"
                style={{ color: rankTier.color }}
              >
                {player.rank}
              </span>
              <span className="text-[11px] font-mono text-[#D6F2FF] mt-1 tabular-nums">
                Lv.{player.level}
              </span>
            </div>

            <div className="space-y-1 min-w-0">
              <p className="text-xs font-mono text-[#5CE1FF]">
                {lang === 'ar' ? 'جمعية الصيادين · رخصة رسمية' : 'HUNTER ASSOCIATION · OFFICIAL LICENSE'}
              </p>
              <h4 className="text-2xl font-extrabold text-[#F4FBFF] truncate">
                {player.name || (lang === 'ar' ? 'الصياد' : 'Hunter')}
              </h4>
              <div className="flex items-center gap-2 text-xs flex-wrap">
                <span style={{ color: jobDef.accentColor }} className="font-bold">
                  {lang === 'ar' ? jobDef.nameAr : jobDef.nameEn}
                </span>
                <span aria-hidden="true" className="text-[#4B82B8]">
                  ·
                </span>
                <span style={{ color: titleDef.accentColor }} className="font-semibold">
                  [{lang === 'ar' ? titleDef.nameAr : titleDef.nameEn}]
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono tabular-nums">
            <div>
              <p className="text-[#7EA8D6]">{lang === 'ar' ? 'خبرة 30 يوم' : '30D XP'}</p>
              <p className="text-base font-extrabold text-[#38D4FF]">{eval30.xp30}</p>
            </div>
            <div>
              <p className="text-[#7EA8D6]">{lang === 'ar' ? 'مهام 30 يوم' : '30D Quests'}</p>
              <p className="text-base font-extrabold text-[#4ADE80]">{eval30.quests30}</p>
            </div>
            <div>
              <p className="text-[#7EA8D6]">{lang === 'ar' ? 'جيش الظلال' : 'Shadows'}</p>
              <p className="text-base font-extrabold text-[#C084FC]">{shadows.length}</p>
            </div>
            <div>
              <p className="text-[#7EA8D6]">{lang === 'ar' ? 'السلسلة' : 'Streak'}</p>
              <p className="text-base font-extrabold text-[#FBBF24]">
                {currentStreak} / {bestStreak}
              </p>
            </div>
          </div>
        </div>

        {/* 5 Attributes Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
          {ATTR_ORDER.map((item) => {
            const attr = player.attributes[item.key];
            return (
              <div
                key={item.key}
                className="p-3 rounded-xs bg-[#031026]/80 border border-[#9BE7FF]/18 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-[11px] font-mono text-[#5CE1FF] font-bold">{item.code}</p>
                  <p className="text-[11px] text-[#9CCAF0]">{copy.attributes[item.key]}</p>
                </div>
                <div className="text-end font-mono">
                  <p className="text-lg font-extrabold text-[#F4FBFF] leading-none">
                    {attr?.level ?? 1}
                  </p>
                  <p className="text-[10px] text-[#4ADE80] mt-0.5">
                    +{attr?.allocatedPoints ?? 0}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Re-Evaluation Verdict Footer */}
        <div className="pt-3 border-t border-[#9BE7FF]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <p className="font-semibold text-[#D6F2FF]">
            {lang === 'ar' ? eval30.verdictAr : eval30.verdictEn}
          </p>
          {evaluatedAt && (
            <span className="font-mono text-[#4ADE80] tabular-nums whitespace-nowrap">
              {lang === 'ar' ? `تم التحديث ${evaluatedAt}` : `Evaluated ${evaluatedAt}`}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
