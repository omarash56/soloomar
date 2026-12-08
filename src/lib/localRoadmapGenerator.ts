import type {
  AttributeKey,
  DifficultyKey,
  Language,
  PriorityKey,
  RoadmapPhase,
  SavedRoadmap,
} from '../types/system';

export interface LocalRoadmapInput {
  goal: string;
  contextNotes: string;
  category: AttributeKey;
  timeframeWeeks: number;
  dailyMinutes: number;
  lang: Language;
}

interface PhaseBlueprint {
  titleAr: string;
  titleEn: string;
  objectiveAr: (goal: string) => string;
  objectiveEn: (goal: string) => string;
  quests: Array<{
    titleAr: (goal: string) => string;
    titleEn: (goal: string) => string;
    descAr: (goal: string, notes: string, mins: number) => string;
    descEn: (goal: string, notes: string, mins: number) => string;
    difficulty: DifficultyKey;
    priority: PriorityKey;
    durationFactor: number;
  }>;
}

function clampDuration(dailyMinutes: number, factor: number): number {
  const raw = Math.round((dailyMinutes * factor) / 5) * 5;
  return Math.max(10, Math.min(Math.max(dailyMinutes, 15), Math.min(240, raw || 20)));
}

function getBlueprints(category: AttributeKey): PhaseBlueprint[] {
  const map: Record<AttributeKey, PhaseBlueprint[]> = {
    academic: [
      {
        titleAr: 'التأسيس وبناء الخريطة الذهنية',
        titleEn: 'Foundation & Mental Mapping',
        objectiveAr: (g) => `فهم الصورة الكاملة وتحديد المحاور الأساسية لـ «${g}».`,
        objectiveEn: (g) => `Map out core concepts, key sources, and scope for "${g}".`,
        quests: [
          {
            titleAr: (g) => `تفكيك محاور ومنهج: ${g}`,
            titleEn: (g) => `Deconstruct syllabus & scope: ${g}`,
            descAr: (_g, n, m) =>
              `خصّص ${m} دقيقة لكتابة الفهرس الرئيسي وتحديد أصعب 3 موضوعات تحتاج تركيزًا.${n ? ` ملاحظتك: ${n}` : ''}`,
            descEn: (_g, n, m) =>
              `Spend ${m} min outlining the main syllabus and identifying the top 3 concepts to master.${n ? ` Note: ${n}` : ''}`,
            difficulty: 'easy',
            priority: 'high',
            durationFactor: 0.7,
          },
          {
            titleAr: (g) => `دراسة الوحدة الأولى وتلخيصها بأسلوبك — ${g}`,
            titleEn: (g) => `Study & summarize Module 1 — ${g}`,
            descAr: (_g, _n, m) =>
              `جلسة قراءة عميقة لمدة ${m} دقيقة متبوعة بكتابة ملخص مركز من 5 نقاط في خزينة المعرفة.`,
            descEn: (_g, _n, m) =>
              `Focused ${m}-minute study session followed by a 5-bullet synthesis in your Knowledge Vault.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 0.9,
          },
          {
            titleAr: () => 'إنشاء بطاقات استرجاع نشط للأساسيات',
            titleEn: () => 'Create active-recall prompts for fundamentals',
            descAr: (_g, _n, m) =>
              `صِغ 10 أسئلة اختبار ذاتي بدون النظر للمصدر خلال ${m} دقيقة لتثبيت المفاهيم الأساسية.`,
            descEn: (_g, _n, m) =>
              `Draft 10 closed-book recall questions in ${m} minutes to lock in core terminology.`,
            difficulty: 'medium',
            priority: 'medium',
            durationFactor: 0.75,
          },
        ],
      },
      {
        titleAr: 'التعمّق والتطبيق العملي',
        titleEn: 'Deep Study & Active Application',
        objectiveAr: (g) => `تحويل الفهم النظري في «${g}» إلى حلول وتمارين عملية دقيقة.`,
        objectiveEn: (g) => `Convert theory in "${g}" into solved problems and active recall.`,
        quests: [
          {
            titleAr: (g) => `حل تمارين ومسائل تطبيقية على ${g}`,
            titleEn: (g) => `Solve applied practice set for ${g}`,
            descAr: (_g, _n, m) =>
              `طبّق المفاهيم عمليًا لمدة ${m} دقيقة وسجّل كل خطأ لتجنّب تكراره لاحقًا.`,
            descEn: (_g, _n, m) =>
              `Work through practice problems for ${m} minutes and log every mistake for review.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 1.0,
          },
          {
            titleAr: () => 'شرح أصعب مفهوم بصوت عالٍ (أسلوب فاينمان)',
            titleEn: () => 'Feynman explanation of the hardest concept',
            descAr: (_g, _n, m) =>
              `اختر أعقد نقطة واجهتك واشرحها ببساطة كتابيًا خلال ${m} دقيقة حتى تتضح كل فجوة.`,
            descEn: (_g, _n, m) =>
              `Explain the most complex subtopic in plain language for ${m} minutes to expose gaps.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 0.85,
          },
          {
            titleAr: () => 'مراجعة تراكمية للأخطاء والنقاط الحرجة',
            titleEn: () => 'Targeted review of weak spots & error log',
            descAr: (_g, _n, m) =>
              `أعد حل النقاط التي تعثرت فيها سابقًا لمدة ${m} دقيقة دون الاستعانة بالحل الجاهز.`,
            descEn: (_g, _n, m) =>
              `Re-attempt previously missed concepts cold for ${m} minutes without hints.`,
            difficulty: 'medium',
            priority: 'medium',
            durationFactor: 0.8,
          },
        ],
      },
      {
        titleAr: 'الإتقان والاختبار النهائي',
        titleEn: 'Mastery & Capstone Exam',
        objectiveAr: (g) => `إثبات الإتقان الكامل لـ «${g}» تحت ضغط الوقت وتوثيق الخلاصة.`,
        objectiveEn: (g) => `Validate full mastery of "${g}" under timed conditions.`,
        quests: [
          {
            titleAr: (g) => `مراجعة شاملة ومكثفة لكل محاور ${g}`,
            titleEn: (g) => `Comprehensive synthesis review of ${g}`,
            descAr: (_g, _n, m) =>
              `اربط جميع الوحدات في صفحة مرجعية واحدة خلال ${m} دقيقة للوصول لوضوح تام.`,
            descEn: (_g, _n, m) =>
              `Connect every module into a one-page cheat sheet in ${m} minutes.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 0.95,
          },
          {
            titleAr: (g) => `تحدي التتويج: اختبار محاكاة شامل — ${g}`,
            titleEn: (g) => `Capstone Boss Trial: Timed full evaluation — ${g}`,
            descAr: (_g, _n, m) =>
              `أكمل اختبارًا شاملًا بوقت محدد (${m} دقيقة) دون مقاطعة وقيّم نتيجتك النهائية بصدق.`,
            descEn: (_g, _n, m) =>
              `Complete a full timed simulation (${m} min) with zero distractions and grade your mastery.`,
            difficulty: 'boss',
            priority: 'high',
            durationFactor: 1.0,
          },
        ],
      },
    ],

    physical: [
      {
        titleAr: 'التهيئة وبناء العادة الحركية',
        titleEn: 'Conditioning & Movement Baseline',
        objectiveAr: (g) => `إرساء أساس بدني آمن ومنضبط لتحقيق «${g}» دون إجهاد مفرط.`,
        objectiveEn: (g) => `Establish safe technique, baseline metrics, and consistency for "${g}".`,
        quests: [
          {
            titleAr: (g) => `قياس المستوى الحالي وجلسة إحماء وتأسيس — ${g}`,
            titleEn: (g) => `Baseline assessment & form session — ${g}`,
            descAr: (_g, n, m) =>
              `سجّل أرقامك الحالية ونفّذ تمرينًا تأسيسيًا لمدة ${m} دقيقة مع تركيز كامل على جودة الأداء.${n ? ` ملاحظتك: ${n}` : ''}`,
            descEn: (_g, n, m) =>
              `Log starting numbers and complete a ${m}-minute form-focused foundation workout.${n ? ` Note: ${n}` : ''}`,
            difficulty: 'easy',
            priority: 'high',
            durationFactor: 0.8,
          },
          {
            titleAr: () => 'جلسة مقاومة وحركة متوازنة + إطالة',
            titleEn: () => 'Balanced strength/conditioning + mobility',
            descAr: (_g, _n, m) =>
              `أدِّ التمرين الرئيسي لمدة ${m} دقيقة مع 5 دقائق إحماء و5 دقائق إطالة وتبريد.`,
            descEn: (_g, _n, m) =>
              `Execute your core routine for ${m} minutes including warm-up and cool-down mobility.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 0.9,
          },
          {
            titleAr: () => 'تعافٍ نشط وضبط النوم والترطيب',
            titleEn: () => 'Active recovery, hydration & sleep protocol',
            descAr: (_g, _n, m) =>
              `مشي خفيف أو إطالة لمدة ${m} دقيقة مع الالتزام بشرب الماء والنوم المبكر لدعم البناء العضلي.`,
            descEn: (_g, _n, m) =>
              `Light walking or mobility for ${m} minutes plus full hydration and recovery targets.`,
            difficulty: 'easy',
            priority: 'medium',
            durationFactor: 0.65,
          },
        ],
      },
      {
        titleAr: 'التصعيد التدريجي وكسر الحاجز',
        titleEn: 'Progressive Overload & Capacity Push',
        objectiveAr: (g) => `رفع شدة الأداء والقدرة على التحمل خطوة بخطوة نحو «${g}».`,
        objectiveEn: (g) => `Increase volume and intensity steadily to advance toward "${g}".`,
        quests: [
          {
            titleAr: (g) => `جلسة تصعيد تدريجي (+10% حجم أو شدة) — ${g}`,
            titleEn: (g) => `Progressive overload session (+10% volume) — ${g}`,
            descAr: (_g, _n, m) =>
              `زد التكرارات أو المدة أو الوزن تدريجيًا خلال ${m} دقيقة مع الحفاظ على تنفس وأداء نظيف.`,
            descEn: (_g, _n, m) =>
              `Push slightly beyond last week's output for ${m} minutes while keeping strict form.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 1.0,
          },
          {
            titleAr: () => 'تمرين التحمل والثبات تحت الإجهاد',
            titleEn: () => 'Endurance & tempo stamina workout',
            descAr: (_g, _n, m) =>
              `حافظ على وتيرة ثابتة ومنضبطة طوال ${m} دقيقة دون استسلام مبكر.`,
            descEn: (_g, _n, m) =>
              `Maintain a steady, disciplined pace for the entire ${m}-minute training block.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 0.9,
          },
          {
            titleAr: () => 'تقييم منتصف الخطة وتعديل الحمل التدريبي',
            titleEn: () => 'Mid-plan checkpoint & recovery check',
            descAr: (_g, _n, m) =>
              `قارن أداءك ببداية الخطة خلال ${m} دقيقة وحدد نقطة القوة ونقطة الضعف الحالية.`,
            descEn: (_g, _n, m) =>
              `Compare your current output against Day 1 during a ${m}-minute check-in session.`,
            difficulty: 'medium',
            priority: 'medium',
            durationFactor: 0.75,
          },
        ],
      },
      {
        titleAr: 'ذروة الأداء واختبار القوة النهائي',
        titleEn: 'Peak Performance & Final Physical Trial',
        objectiveAr: (g) => `تحقيق رقم قياسي شخصي جديد يثبت وصولك إلى «${g}».`,
        objectiveEn: (g) => `Hit a new personal benchmark proving you achieved "${g}".`,
        quests: [
          {
            titleAr: (g) => `جلسة صقل الأداء والجاهزية القصوى — ${g}`,
            titleEn: (g) => `Peak conditioning & sharp form — ${g}`,
            descAr: (_g, _n, m) =>
              `تمرين عالي التركيز لمدة ${m} دقيقة لتحضير الجسم لاختبار التتويج النهائي.`,
            descEn: (_g, _n, m) =>
              `High-focus ${m}-minute sharpening workout preparing for your final test.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 0.9,
          },
          {
            titleAr: (g) => `معركة التتويج: اختبار الرقم القياسي — ${g}`,
            titleEn: (g) => `Capstone Boss Trial: Personal Record Test — ${g}`,
            descAr: (_g, _n, m) =>
              `نفّذ الاختبار النهائي الكامل لمدة ${m} دقيقة ووثّق نتيجتك وإنجازك الجديد.`,
            descEn: (_g, _n, m) =>
              `Execute the full final physical benchmark (${m} min) and record your personal best.`,
            difficulty: 'boss',
            priority: 'high',
            durationFactor: 1.0,
          },
        ],
      },
    ],

    skills: [
      {
        titleAr: 'الإعداد وبناء النواة الأولى',
        titleEn: 'Setup & First Working Slice',
        objectiveAr: (g) => `تجهيز بيئة العمل وبناء أول مخرج عملي ملموس في «${g}».`,
        objectiveEn: (g) => `Configure your workspace and ship the first tangible slice of "${g}".`,
        quests: [
          {
            titleAr: (g) => `تجهيز الأدوات ووضع خطة المشروع لـ ${g}`,
            titleEn: (g) => `Tooling setup & blueprint for ${g}`,
            descAr: (_g, n, m) =>
              `جهّز الأدوات والمراجع وحدد 3 مخرجات قابلة للقياس خلال ${m} دقيقة.${n ? ` ملاحظتك: ${n}` : ''}`,
            descEn: (_g, n, m) =>
              `Prepare your tools and define 3 concrete deliverables in ${m} minutes.${n ? ` Note: ${n}` : ''}`,
            difficulty: 'easy',
            priority: 'high',
            durationFactor: 0.75,
          },
          {
            titleAr: (g) => `تطبيق عملي موجه وبناء النموذج الأولي — ${g}`,
            titleEn: (g) => `Hands-on drill & first prototype — ${g}`,
            descAr: (_g, _n, m) =>
              `ابتعد عن المشاهدة السلبية وطبّق بيدك لمدة ${m} دقيقة حتى يظهر أول نموذج يعمل.`,
            descEn: (_g, _n, m) =>
              `Skip passive watching and build hands-on for ${m} minutes until a first slice works.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 1.0,
          },
          {
            titleAr: () => 'توثيق الأنماط والمشكلات التي تم حلها',
            titleEn: () => 'Document patterns & solved blockers',
            descAr: (_g, _n, m) =>
              `لخّص أهم الملاحظات التقنية والخطوات القابلة لإعادة الاستخدام خلال ${m} دقيقة في خزينة المعرفة.`,
            descEn: (_g, _n, m) =>
              `Capture reusable workflows and solved blockers in your Knowledge Vault (${m} min).`,
            difficulty: 'easy',
            priority: 'medium',
            durationFactor: 0.65,
          },
        ],
      },
      {
        titleAr: 'البناء العميق ورفع الجودة',
        titleEn: 'Deep Execution & Craft Refinement',
        objectiveAr: (g) => `تطوير مهارة «${g}» عبر حل تحديات حقيقية بدون قوالب جاهزة.`,
        objectiveEn: (g) => `Level up "${g}" by solving real challenges independently.`,
        quests: [
          {
            titleAr: (g) => `بناء ميزة أو تمرين متقدم باستقلالية — ${g}`,
            titleEn: (g) => `Build an intermediate feature independently — ${g}`,
            descAr: (_g, _n, m) =>
              `نفّذ جزءًا متقدمًا لمدة ${m} دقيقة بالاعتماد على فهمك والتوثيق الرسمي فقط.`,
            descEn: (_g, _n, m) =>
              `Implement an advanced component in ${m} minutes relying on docs and first principles.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 1.0,
          },
          {
            titleAr: () => 'مراجعة العمل وتحسين الجودة والأداء',
            titleEn: () => 'Refactor, critique & polish output',
            descAr: (_g, _n, m) =>
              `أعد فحص ما أنجزته لمدة ${m} دقيقة وعالج 3 نقاط ضعف لرفع مستوى الاحترافية.`,
            descEn: (_g, _n, m) =>
              `Critically audit your work for ${m} minutes and upgrade 3 quality bottlenecks.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 0.85,
          },
          {
            titleAr: () => 'تحدي السرعة والدقة بدون تشتت',
            titleEn: () => 'Timed precision drill (zero distraction)',
            descAr: (_g, _n, m) =>
              `أنجز مهمة تطبيقية محددة بوقت (${m} دقيقة) لقياس تحسّن سرعتك وثقتك العملية.`,
            descEn: (_g, _n, m) =>
              `Complete a focused ${m}-minute timed drill to sharpen execution speed and fluency.`,
            difficulty: 'medium',
            priority: 'medium',
            durationFactor: 0.8,
          },
        ],
      },
      {
        titleAr: 'المشروع النهائي والإطلاق',
        titleEn: 'Capstone Delivery & Showcase',
        objectiveAr: (g) => `إخراج مشروع أو نموذج متكامل يثبت إتقانك لـ «${g}».`,
        objectiveEn: (g) => `Ship a complete portfolio-grade deliverable proving mastery of "${g}".`,
        quests: [
          {
            titleAr: (g) => `تجهيز واختبار النسخة شبه النهائية لـ ${g}`,
            titleEn: (g) => `Integrate & polish release candidate for ${g}`,
            descAr: (_g, _n, m) =>
              `ادمج كل الأجزاء واختبر جميع الحالات خلال ${m} دقيقة لضمان جاهزية كاملة.`,
            descEn: (_g, _n, m) =>
              `Integrate all pieces and test edge cases for ${m} minutes until rock-solid.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 0.95,
          },
          {
            titleAr: (g) => `معركة التتويج: إتمام وإطلاق مشروع — ${g}`,
            titleEn: (g) => `Capstone Boss Trial: Ship final project — ${g}`,
            descAr: (_g, _n, m) =>
              `أنهِ اللمسات الأخيرة خلال ${m} دقيقة وانشر أو اعرض عملك النهائي كدليل ملموس على تطورك.`,
            descEn: (_g, _n, m) =>
              `Complete final delivery in ${m} minutes and archive or publish your finished artifact.`,
            difficulty: 'boss',
            priority: 'high',
            durationFactor: 1.0,
          },
        ],
      },
    ],

    discipline: [
      {
        titleAr: 'إزالة العوائق وتثبيت الروتين',
        titleEn: 'Friction Removal & Routine Lock',
        objectiveAr: (g) => `تصميم بيئة واضحة تجعل الالتزام بـ «${g}» تلقائيًا وسهل البدء.`,
        objectiveEn: (g) => `Remove friction and design daily triggers that make "${g}" automatic.`,
        quests: [
          {
            titleAr: (g) => `تحديد المشتتات ووضع قواعد الالتزام لـ ${g}`,
            titleEn: (g) => `Audit triggers & define non-negotiable rules for ${g}`,
            descAr: (_g, n, m) =>
              `خصّص ${m} دقيقة لكتابة 3 مشتتات ستزيلها وتحديد ساعة يومية ثابتة للتنفيذ.${n ? ` ملاحظتك: ${n}` : ''}`,
            descEn: (_g, n, m) =>
              `Take ${m} minutes to list 3 distractions to eliminate and lock in a daily execution cue.${n ? ` Note: ${n}` : ''}`,
            difficulty: 'easy',
            priority: 'high',
            durationFactor: 0.65,
          },
          {
            titleAr: (g) => `أول جلسة التزام كاملة دون مقاطعة — ${g}`,
            titleEn: (g) => `First zero-interruption execution block — ${g}`,
            descAr: (g, _n, m) =>
              `أغلق الإشعارات والتزم بتنفيذ «${g}» لمدة ${m} دقيقة كاملة بتركيز تام.`,
            descEn: (g, _n, m) =>
              `Silence notifications and complete a full ${m}-minute block dedicated to "${g}".`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 0.9,
          },
          {
            titleAr: () => 'مراجعة نهاية اليوم وتثبيت إشارة الغد',
            titleEn: () => 'Evening review & tomorrow cue preparation',
            descAr: (_g, _n, m) =>
              `جهّز بيئة الغد مسبقًا خلال ${m} دقيقة لتبدأ فورًا دون تردد أو تسويف.`,
            descEn: (_g, _n, m) =>
              `Prepare tomorrow's environment in ${m} minutes so starting requires zero willpower.`,
            difficulty: 'easy',
            priority: 'medium',
            durationFactor: 0.5,
          },
        ],
      },
      {
        titleAr: 'بناء السلسلة وتجاوز المقاومة',
        titleEn: 'Streak Momentum & Resistance Training',
        objectiveAr: (g) => `الحفاظ على استمرارية «${g}» حتى في الأيام الصعبة والمزدحمة.`,
        objectiveEn: (g) => `Protect your streak in "${g}" even on high-friction days.`,
        quests: [
          {
            titleAr: (g) => `جلسة التزام عميقة رغم التعب أو الانشغال — ${g}`,
            titleEn: (g) => `Execute under resistance — ${g}`,
            descAr: (_g, _n, m) =>
              `أثبت انضباطك بإنجاز ${m} دقيقة متواصلة في وقتها المحدد دون تأجيل.`,
            descEn: (_g, _n, m) =>
              `Honor your scheduled ${m}-minute commitment on time without negotiating with excuses.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 1.0,
          },
          {
            titleAr: () => 'تدقيق الوقت واسترداد ساعة ضائعة',
            titleEn: () => 'Time audit & reclaim wasted focus',
            descAr: (_g, _n, m) =>
              `راجع أين ذهب وقتك هذا الأسبوع خلال ${m} دقيقة واستبدل عادة مشتتة بجلسة تركيز.`,
            descEn: (_g, _n, m) =>
              `Review your week in ${m} minutes and replace one distraction loop with deep work.`,
            difficulty: 'medium',
            priority: 'medium',
            durationFactor: 0.75,
          },
          {
            titleAr: () => 'تثبيت سلسلة 3 أيام متتالية بلا انقطاع',
            titleEn: () => 'Lock a 3-day unbroken execution streak',
            descAr: (_g, _n, m) =>
              `أنجز وردك اليومي لمدة ${m} دقيقة ووثّق شعورك بعد كسر حاجز التسويف.`,
            descEn: (_g, _n, m) =>
              `Complete your ${m}-minute daily standard and log the momentum boost.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 0.85,
          },
        ],
      },
      {
        titleAr: 'الهوية الجديدة والثبات طويل المدى',
        titleEn: 'Identity Lock & Long-Term Standard',
        objectiveAr: (g) => `تحويل «${g}» من جهد مؤقت إلى معيار يومي راسخ في شخصيتك.`,
        objectiveEn: (g) => `Cement "${g}" into a permanent personal standard.`,
        quests: [
          {
            titleAr: (g) => `يوم الانضباط الكامل حول ${g}`,
            titleEn: (g) => `Full-discipline alignment day — ${g}`,
            descAr: (_g, _n, m) =>
              `نفّذ جميع طقوسك اليومية وجلسة ${m} دقيقة كاملة بأعلى جودة ممكنة.`,
            descEn: (_g, _n, m) =>
              `Execute your morning ritual, ${m}-minute core block, and evening shutdown cleanly.`,
            difficulty: 'hard',
            priority: 'high',
            durationFactor: 0.95,
          },
          {
            titleAr: (g) => `معركة التتويج: اختبار الثبات والتقييم الشامل — ${g}`,
            titleEn: (g) => `Capstone Boss Trial: Discipline Audit — ${g}`,
            descAr: (_g, _n, m) =>
              `أكمل جلسة التحدي النهائي (${m} دقيقة) واكتب ميثاقك المستمر للمرحلة القادمة في خزينة المعرفة.`,
            descEn: (_g, _n, m) =>
              `Complete your final ${m}-minute discipline benchmark and write your ongoing standard in the Vault.`,
            difficulty: 'boss',
            priority: 'high',
            durationFactor: 1.0,
          },
        ],
      },
    ],

    perception: [
      {
        titleAr: 'الرصد الاستراتيجي وكشف الثغرات',
        titleEn: 'Strategic Reconnaissance & Gap Audit',
        objectiveAr: (g) => `تحليل الوضع الراهن لـ «${g}» بدقة وتحديد نقاط التأثير الأعلى.`,
        objectiveEn: (g) => `Analyze your current baseline for "${g}" and isolate highest-leverage moves.`,
        quests: [
          {
            titleAr: (g) => `تحليل شامل لنقاط القوة والثغرات في ${g}`,
            titleEn: (g) => `Full baseline & blind-spot audit for ${g}`,
            descAr: (_g, n, m) =>
              `خصّص ${m} دقيقة لرصد 3 فرص عالية الأثر و3 عقبات خفية تعيق تقدمك.${n ? ` ملاحظتك: ${n}` : ''}`,
            descEn: (_g, n, m) =>
              `Spend ${m} minutes mapping 3 high-leverage opportunities and 3 hidden bottlenecks.${n ? ` Note: ${n}` : ''}`,
            difficulty: 'easy',
            priority: 'high',
            durationFactor: 0.7,
          },
          {
            titleAr: (g) => `بناء نظام مؤشرات قياس أسبوعي لـ ${g}`,
            titleEn: (g) => `Design weekly feedback metrics for ${g}`,
            descAr: (_g, _n, m) =>
              `حدّد 3 مؤشرات رقمية واضحة خلال ${m} دقيقة لتقيس تطورك بلا تخمين.`,
            descEn: (_g, _n, m) =>
              `Define 3 measurable weekly signals in ${m} minutes so progress is always visible.`,
            difficulty: 'medium',
            priority: 'high',
            durationFactor: 0.85,
          },
          {
            titleAr: (g) => `معركة التتويج: المراجعة الاستراتيجية الشاملة — ${g}`,
            titleEn: (g) => `Capstone Boss Trial: Strategic Masterplan — ${g}`,
            descAr: (_g, _n, m) =>
              `نفّذ مراجعة قراراتك ونتائجك خلال ${m} دقيقة واكتب خطة المرحلة التالية في خزينة المعرفة.`,
            descEn: (_g, _n, m) =>
              `Run a complete ${m}-minute strategic review and archive your next-phase plan in the Vault.`,
            difficulty: 'boss',
            priority: 'high',
            durationFactor: 1.0,
          },
        ],
      },
    ],
  };

  return map[category] ?? map.discipline;
}

export function generateLocalRoadmap(input: LocalRoadmapInput): SavedRoadmap {
  const { goal, contextNotes, category, timeframeWeeks, dailyMinutes, lang } = input;
  const cleanGoal = goal.trim();
  const cleanNotes = contextNotes.trim();
  const blueprints = getBlueprints(category);
  const roadmapId = `rm-${Date.now()}`;
  const totalDays = Math.max(7, timeframeWeeks * 7);

  // Spread quests progressively across the chosen timeframe
  const totalQuests = blueprints.reduce((sum, b) => sum + b.quests.length, 0);
  let questCounter = 0;

  const phases: RoadmapPhase[] = blueprints.map((bp, pIdx) => {
    const weekStart = Math.max(1, Math.floor((pIdx * timeframeWeeks) / blueprints.length) + 1);
    const weekEnd = Math.max(
      weekStart,
      Math.floor(((pIdx + 1) * timeframeWeeks) / blueprints.length)
    );
    const phaseLabel =
      lang === 'ar'
        ? weekStart === weekEnd
          ? `الأسبوع ${weekStart}`
          : `الأسبوع ${weekStart}–${weekEnd}`
        : weekStart === weekEnd
          ? `Week ${weekStart}`
          : `Weeks ${weekStart}–${weekEnd}`;

    return {
      phaseLabel,
      phaseTitle: lang === 'ar' ? bp.titleAr : bp.titleEn,
      objective: lang === 'ar' ? bp.objectiveAr(cleanGoal) : bp.objectiveEn(cleanGoal),
      quests: bp.quests.map((q, qIdx) => {
        const dayOffset =
          totalQuests <= 1
            ? 0
            : Math.min(
                totalDays - 1,
                Math.round((questCounter / Math.max(1, totalQuests - 1)) * (totalDays - 2))
              );
        questCounter += 1;
        const durationMinutes = clampDuration(dailyMinutes, q.durationFactor);

        return {
          id: `${roadmapId}-p${pIdx}-q${qIdx}`,
          title: lang === 'ar' ? q.titleAr(cleanGoal) : q.titleEn(cleanGoal),
          description:
            lang === 'ar'
              ? q.descAr(cleanGoal, cleanNotes, durationMinutes)
              : q.descEn(cleanGoal, cleanNotes, durationMinutes),
          category,
          difficulty: q.difficulty,
          priority: q.priority,
          durationMinutes,
          dayOffset,
        };
      }),
    };
  });

  const roadmapTitle =
    lang === 'ar' ? `خطة الإنجاز: ${cleanGoal}` : `Execution Roadmap: ${cleanGoal}`;

  const summary =
    lang === 'ar'
      ? `خارطة طريق عملية من ${phases.length} مراحل على مدى ${timeframeWeeks} أسابيع بمعدل ${dailyMinutes} دقيقة يوميًا، مصمّمة لتنفيذ «${cleanGoal}» بخطوات قابلة للقياس وتختتم بتحدي تتويج نهائي.`
      : `A ${phases.length}-phase execution plan spanning ${timeframeWeeks} weeks at ${dailyMinutes} min/day, structured to turn "${cleanGoal}" into measurable daily missions ending in a capstone boss trial.`;

  return {
    id: roadmapId,
    goal: cleanGoal,
    roadmapTitle,
    summary,
    category,
    timeframeWeeks,
    dailyMinutes,
    phases,
    createdAt: new Date().toISOString(),
  };
}
