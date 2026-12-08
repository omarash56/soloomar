import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IS_PROD = process.env.NODE_ENV === 'production';

function readCliArg(name: string): string | undefined {
  const idx = process.argv.indexOf(name);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('-')) {
    return process.argv[idx + 1];
  }
  const prefix = `${name}=`;
  const found = process.argv.find((arg) => arg.startsWith(prefix));
  return found ? found.slice(prefix.length) : undefined;
}

function resolvePort(): number {
  const cliPort = Number(readCliArg('--port'));
  if (Number.isFinite(cliPort) && cliPort > 0) {
    return cliPort;
  }
  if (IS_PROD) {
    const envPort = Number(process.env.PORT);
    if (Number.isFinite(envPort) && envPort > 0) {
      return envPort;
    }
  }
  return 3000;
}

const PORT = resolvePort();
const HOST = readCliArg('--host') || '0.0.0.0';

const DEFAULT_GEMINI_MODEL = (process.env.GEMINI_MODEL || '').trim() || 'gemini-4-hydrogen';

function resolveGeminiApiKey(): string | null {
  const candidates = [process.env.GEMINI_API_KEY, process.env.API_KEY];
  for (const raw of candidates) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim().replace(/^["']|["']$/g, '');
    if (!trimmed || trimmed === 'MY_GEMINI_API_KEY') continue;
    return trimmed;
  }
  return null;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_KEY_MISSING: GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function mapGeminiError(
  err: unknown,
  lang: 'ar' | 'en'
): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_KEY_MISSING') || raw.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 503,
      code: 'GEMINI_KEY_MISSING',
      message:
        lang === 'ar'
          ? 'مفتاح Gemini API غير موجود في إعدادات النسخة المنشورة (Settings > Secrets). التقييم الذكي غير متاح حاليًا.'
          : 'Gemini API key is missing in the deployed environment (Settings > Secrets). AI evaluation is currently unavailable.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('API key not valid')) {
    return {
      status: 503,
      code: 'GEMINI_KEY_INVALID',
      message:
        lang === 'ar'
          ? 'مفتاح Gemini API المضاف في بيئة النشر غير صالح. يرجى تحديثه في Settings > Secrets ثم إعادة النشر.'
          : 'The configured Gemini API key is invalid. Please update it in Settings > Secrets and redeploy.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 503,
      code: 'GEMINI_PERMISSION_DENIED',
      message:
        lang === 'ar'
          ? 'مفتاح Gemini API الحالي لا يملك صلاحية الوصول إلى الموديل المطلوب. تحقق من صلاحيات المفتاح في Settings > Secrets.'
          : 'The configured Gemini API key lacks permission for this model. Please check key permissions in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      code: 'GEMINI_RATE_LIMITED',
      message:
        lang === 'ar'
          ? 'تم تجاوز حد الطلبات المؤقت للنظام. حاول مرة أخرى بعد قليل.'
          : 'Rate limit reached temporarily. Please try again in a moment.',
    };
  }
  return {
    status: 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message:
      lang === 'ar'
        ? 'تعذر الاتصال بمحرك التقييم الذكي حاليًا. يرجى إعادة المحاولة أو استخدام التحقق المحلي.'
        : 'Unable to reach the AI verification engine right now. Please retry or use local verification.',
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      geminiConfigured: Boolean(resolveGeminiApiKey()),
      mode: IS_PROD ? 'production' : 'development',
    });
  });

  // Reliable HTTP attachment export endpoint (avoids blob: URL failures in mobile/iframe browsers)
  app.post('/api/backup/export', (req: Request, res: Response) => {
    const rawPayload = typeof req.body?.payload === 'string' ? req.body.payload : '';
    const requestedName =
      typeof req.body?.filename === 'string'
        ? req.body.filename.replace(/[^a-zA-Z0-9._-]/g, '')
        : '';
    const filename =
      requestedName && requestedName.endsWith('.json')
        ? requestedName
        : `the-system-backup-${new Date().toISOString().slice(0, 10)}.json`;

    try {
      const parsed = JSON.parse(rawPayload);
      const formatted = JSON.stringify(parsed, null, 2);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(formatted);
    } catch {
      res.status(400).json({ error: 'Invalid backup JSON payload.' });
    }
  });

  // 1. Generate a targeted open-ended verification question for a user's custom task
  app.post('/api/trial/question', async (req: Request, res: Response) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    const title = sanitizeText(req.body?.title, 180);
    const description = sanitizeText(req.body?.description, 600);
    const category = sanitizeText(req.body?.category, 40) || 'discipline';
    const difficulty = sanitizeText(req.body?.difficulty, 40) || 'medium';

    if (!title) {
      res.status(400).json({
        error: lang === 'ar' ? 'عنوان المهمة مطلوب لإنشاء اختبار التحقق.' : 'Mission title is required to generate a verification trial.',
      });
      return;
    }

    try {
      const ai = getGeminiClient();

      const systemInstruction =
        lang === 'ar'
          ? `أنت "النظام" (The System) في تطبيق تطور شخصي مستوحى من Solo Leveling.
مهمتك إنشاء سؤال تحقق مفتوح ذكي وقصير ومباشر للتأكد من أن اللاعب أنجز مهمته فعليًا وليس مجرد تشطيب شكلي.
قواعد السؤال:
- إذا كانت المهمة دراسة أو قراءة أو تعلم: اطلب منه شرح فكرة محددة تعلمها أو تطبيقها بأسلوبه الخاص.
- إذا كانت المهمة رياضية أو جسدية: اطلب تفاصيل محددة (التمارين، المجموعات، المدة، أو أصعب لحظة تجاوزها).
- إذا كانت المهمة مهارة أو عمل أو برمجة: اطلب وصف خطوة ملموسة أنجزها أو مشكلة حلّها.
- إذا كانت المهمة انضباط أو عادة يومية: اطلب منه وصف كيف التزم بها وما العقبة التي تغلب عليها.
- اجعل السؤال موجزًا (جملة أو جملتين بحد أقصى) بلغة عربية فصيحة سلسة وحاسمة، وأضف تلميحًا قصيرًا يوضح ما نوع الدليل المطلوب.`
          : `You are "THE SYSTEM" in a Solo Leveling-inspired personal progression app.
Your job is to craft ONE crisp, targeted open-ended verification question to verify that the player genuinely completed their custom task rather than checking it off blindly.
Question rules:
- If academic/reading/learning: ask them to explain one concrete concept, takeaway, or insight in their own words.
- If physical/workout: ask for concrete execution specifics (exercises, sets/reps, duration, or toughest moment overcome).
- If skill/coding/work: ask what specific output they built, practiced, or problem they solved.
- If discipline/habit: ask how they followed through and what friction or temptation they overcame.
- Keep the question concise (1-2 sentences max), grounded, and respectful yet firm, plus a short 1-line hint of what concrete detail proves completion.`;

      const prompt =
        lang === 'ar'
          ? `عنوان المهمة: ${title}\nالتفاصيل: ${description || 'لا توجد تفاصيل إضافية'}\nالفئة: ${category}\nالصعوبة: ${difficulty}\n\nأنشئ سؤال التحقق المفتوح الآن.`
          : `Mission Title: ${title}\nDetails: ${description || 'None provided'}\nCategory: ${category}\nDifficulty: ${difficulty}\n\nGenerate the open-ended verification question now.`;

      const response = await ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: 'The open-ended verification question addressed directly to the player.',
              },
              hint: {
                type: Type.STRING,
                description: 'A brief 1-line tip explaining what concrete specifics will satisfy the System.',
              },
              evaluationFocus: {
                type: Type.STRING,
                description: 'Key criterion used to judge honesty and completion in the player answer.',
              },
            },
            required: ['question', 'hint', 'evaluationFocus'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);

      res.json({
        question: parsed.question,
        hint: parsed.hint,
        evaluationFocus: parsed.evaluationFocus,
      });
    } catch (err) {
      console.error('[/api/trial/question] error:', err);
      const mapped = mapGeminiError(err, lang);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // 2. Evaluate the player's open-ended response to verify genuine completion
  app.post('/api/trial/evaluate', async (req: Request, res: Response) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    const title = sanitizeText(req.body?.title, 180);
    const description = sanitizeText(req.body?.description, 600);
    const category = sanitizeText(req.body?.category, 40) || 'discipline';
    const question = sanitizeText(req.body?.question, 500);
    const evaluationFocus = sanitizeText(req.body?.evaluationFocus, 300);
    const answer = sanitizeText(req.body?.answer, 2000);

    if (!title || !question) {
      res.status(400).json({
        error: lang === 'ar' ? 'بيانات الاختبار غير مكتملة.' : 'Incomplete trial payload.',
      });
      return;
    }

    if (answer.length < 4) {
      res.status(400).json({
        error:
          lang === 'ar'
            ? 'يرجى كتابة إجابة واضحة تصف ما أنجزته قبل إرسالها للتقييم.'
            : 'Please write a clear answer describing what you accomplished before submitting.',
      });
      return;
    }

    try {
      const ai = getGeminiClient();

      const systemInstruction =
        lang === 'ar'
          ? `أنت "النظام" (The System) المسؤول عن تقييم صدق وجودة إنجاز اللاعب لمهمته اليومية.
مهمتك فحص إجابة اللاعب المفتوحة بإنصاف وحزم:
- ينجح الاختبار (passed: true) إذا أظهرت الإجابة دليلًا حقيقيًا وذا صلة بإنجاز المهمة (حتى لو كانت قصيرة نسبيًا ولكنها محددة وصادقة).
- يفشل الاختبار (passed: false) إذا كانت الإجابة عشوائية (مثل حروف مكررة)، أو مبهمة جدًا بدون أي تفاصيل (مثل "خلصت" أو "تم" أو "عملتها وخلاص")، أو خارج الموضوع، أو يعترف فيها أنه لم ينجز المهمة.
- الدرجة (score) من 0 إلى 100:
  - أقل من 60 تعني passed: false.
  - 60 إلى 79: إنجاز مقبول (bonusPercent: 0).
  - 80 إلى 89: إنجاز جيد جدًا (bonusPercent: 10).
  - 90 إلى 95: إنجاز ممتاز (bonusPercent: 20).
  - 96 إلى 100: إنجاز استثنائي وتفاصيل عميقة (bonusPercent: 25).
- اجعل الملاحظة (feedback) من جملتين واضحتين ومشجعتين بنبرة "النظام" الحازمة: إن نجح اشكره وحدد نقطة قوته، وإن فشل أوضح له بدقة ما ينقص الإجابة ليعيد المحاولة بجدية.
- عند النجاح (passed: true): امنح اللاعب لقبًا بطوليًا قصيرًا ومميزًا مستوحى مباشرةً من المهمة التي أتقنها (من كلمتين إلى 3 كلمات، مثل "قاهر الفيزياء" أو "ذراع الفولاذ" أو "حارس التركيز") في earnedTitleAr ومقابله بالإنجليزية في earnedTitleEn.`
          : `You are "THE SYSTEM" responsible for grading whether the player genuinely completed their daily mission.
Evaluate the player's open-ended answer fairly yet firmly:
- Mark passed: true if the answer provides relevant, believable, concrete details showing they genuinely did the task (even if concise, as long as it is specific and honest).
- Mark passed: false if the answer is gibberish, copy-pasted filler, overly vague with zero specifics (e.g., "done", "I did it", "finished"), completely off-topic, or admits they didn't do it.
- Score from 0 to 100:
  - Below 60 => passed: false, bonusPercent: 0.
  - 60–79 => passed: true, bonusPercent: 0.
  - 80–89 => passed: true, bonusPercent: 10.
  - 90–95 => passed: true, bonusPercent: 20.
  - 96–100 => passed: true, bonusPercent: 25.
- Write 2 crisp, motivating yet disciplined sentences in feedback: if passed, acknowledge the specific effort; if failed, explain clearly what concrete detail is missing so they can retry honestly.
- When passed is true: grant a short, epic 2-3 word Solo Leveling mastery title directly inspired by this mission in earnedTitleEn and its natural Arabic equivalent in earnedTitleAr (e.g., "Iron Push-up Striker" / "فارس الضغط الحديدي").`;

      const prompt =
        lang === 'ar'
          ? `المهمة: ${title}\nالتفاصيل: ${description || 'بدون تفاصيل إضافية'}\nالفئة: ${category}\nسؤال التحقق: ${question}\nمعيار التركيز: ${evaluationFocus || 'الصدق والتفاصيل المحددة'}\nإجابة اللاعب: """${answer}"""\n\nقيّم إجابة اللاعب وأصدر قرار النظام.`
          : `Mission: ${title}\nDetails: ${description || 'None'}\nCategory: ${category}\nVerification Question: ${question}\nEvaluation Focus: ${evaluationFocus || 'Honesty and concrete specifics'}\nPlayer Answer: """${answer}"""\n\nEvaluate the answer and issue the System verdict.`;

      const response = await ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              passed: {
                type: Type.BOOLEAN,
                description: 'True if the player convincingly demonstrated genuine completion.',
              },
              score: {
                type: Type.INTEGER,
                description: 'Score from 0 to 100.',
              },
              bonusPercent: {
                type: Type.INTEGER,
                description: 'Bonus XP percentage: 0, 10, 20, or 25 (0 if failed).',
              },
              verdictTitle: {
                type: Type.STRING,
                description: 'Short 2-4 word System verdict header.',
              },
              feedback: {
                type: Type.STRING,
                description: 'Concise 2-sentence System commentary explaining the verdict.',
              },
              earnedTitleAr: {
                type: Type.STRING,
                description: 'Short epic 2-3 word Arabic title earned for mastering this quest (empty string if failed).',
              },
              earnedTitleEn: {
                type: Type.STRING,
                description: 'Short epic 2-3 word English title earned for mastering this quest (empty string if failed).',
              },
            },
            required: ['passed', 'score', 'bonusPercent', 'verdictTitle', 'feedback', 'earnedTitleAr', 'earnedTitleEn'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);

      const safeScore = Math.max(0, Math.min(100, Number(parsed.score) || 0));
      const safePassed = Boolean(parsed.passed) && safeScore >= 60;
      const safeBonus = !safePassed
        ? 0
        : safeScore >= 96
          ? 25
          : safeScore >= 90
            ? 20
            : safeScore >= 80
              ? 10
              : 0;

      res.json({
        passed: safePassed,
        score: safeScore,
        bonusPercent: safeBonus,
        verdictTitle: parsed.verdictTitle,
        feedback: parsed.feedback,
        earnedTitleAr: safePassed ? sanitizeText(parsed.earnedTitleAr, 60) : '',
        earnedTitleEn: safePassed ? sanitizeText(parsed.earnedTitleEn, 60) : '',
      });
    } catch (err) {
      console.error('[/api/trial/evaluate] error:', err);
      const mapped = mapGeminiError(err, lang);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  // 3. AI Roadmap Architect — breaks a major life goal into weekly phases and actionable daily quests
  app.post('/api/roadmap/generate', async (req: Request, res: Response) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    const goal = sanitizeText(req.body?.goal, 400);
    const contextNotes = sanitizeText(req.body?.contextNotes, 600);
    const timeframeWeeks = Math.max(1, Math.min(52, Math.round(Number(req.body?.timeframeWeeks) || 4)));
    const dailyMinutes = Math.max(5, Math.min(600, Math.round(Number(req.body?.dailyMinutes) || 60)));
    const rawCat = sanitizeText(req.body?.category, 30);
    const primaryCategory =
      rawCat === 'academic' || rawCat === 'physical' || rawCat === 'skills' || rawCat === 'discipline'
        ? rawCat
        : 'skills';

    if (goal.length < 4) {
      res.status(400).json({
        error:
          lang === 'ar'
            ? 'يرجى كتابة هدف واضح ليتمكن النظام من تصميم خارطة طريق عملية.'
            : 'Please enter a clear goal so the System can architect an actionable roadmap.',
      });
      return;
    }

    try {
      const ai = getGeminiClient();

      const systemInstruction =
        lang === 'ar'
          ? `أنت «مهندس الأهداف» داخل تطبيق «النظام — THE SYSTEM».
مهمتك تحويل أي هدف حياتي كبير يكتبه المستخدم إلى خارطة طريق عملية واقعية مقسّمة إلى 3 أو 4 مراحل أسبوعية، وفي كل مرحلة 3 إلى 4 مهام تنفيذية واضحة قابلة للإنجاز والقياس الفوري.
القواعد:
- اجعل كل مهمة محددة بزمن واقعي يناسب الوقت اليومي المتاح للمستخدم (${dailyMinutes} دقيقة يوميًا) والمدة الزمنية (${timeframeWeeks} أسابيع).
- وزّع dayOffset تصاعديًا (ابتداءً من 0 لليوم، 1 للغد، وهكذا ضمن خطة واقعية متدرجة).
- الفئات المسموحة فقط: academic, physical, skills, discipline.
- الصعوبات المسموحة فقط: easy, medium, hard, boss (اجعل آخر مهمة في آخر مرحلة boss لتكون معركة التتويج).
- الأولويات المسموحة فقط: low, medium, high.
- استخدم لغة عربية فصيحة حماسية عملية ومباشرة بلا حشو.`
          : `You are the "AI Roadmap Architect" inside "THE SYSTEM".
Your job is to transform a user's major life goal into a realistic, executable roadmap structured into 3 to 4 progressive phases, each containing 3 to 4 concrete, measurable daily quests.
Rules:
- Tailor every quest duration realistically to the user's daily budget (${dailyMinutes} min/day) across ${timeframeWeeks} weeks.
- Assign progressive dayOffset integers starting from 0 (today), 1 (tomorrow), etc.
- Allowed categories ONLY: academic, physical, skills, discipline.
- Allowed difficulties ONLY: easy, medium, hard, boss (make the final capstone quest of the last phase "boss").
- Allowed priorities ONLY: low, medium, high.
- Keep titles crisp, actionable, and concrete.`;

      const prompt =
        lang === 'ar'
          ? `الهدف الكبير: ${goal}\nالفئة الرئيسية: ${primaryCategory}\nالمدة المستهدفة: ${timeframeWeeks} أسابيع\nالوقت اليومي المتاح: ${dailyMinutes} دقيقة\nملاحظات أو مستوى حالي: ${contextNotes || 'لا توجد ملاحظات إضافية'}\n\nصمّم خارطة الطريق الآن.`
          : `Major Goal: ${goal}\nPrimary Attribute: ${primaryCategory}\nTimeframe: ${timeframeWeeks} weeks\nDaily Time Budget: ${dailyMinutes} minutes\nCurrent Level / Notes: ${contextNotes || 'None provided'}\n\nArchitect the roadmap now.`;

      const response = await ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              roadmapTitle: {
                type: Type.STRING,
                description: 'Concise motivating title for the roadmap.',
              },
              summary: {
                type: Type.STRING,
                description: '2-sentence strategic diagnosis and execution strategy.',
              },
              phases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phaseLabel: {
                      type: Type.STRING,
                      description: 'Week range label, e.g., Week 1 or الأسبوع 1.',
                    },
                    phaseTitle: {
                      type: Type.STRING,
                      description: 'Short title for this phase.',
                    },
                    objective: {
                      type: Type.STRING,
                      description: 'Concrete milestone outcome by the end of this phase.',
                    },
                    quests: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          description: { type: Type.STRING },
                          category: { type: Type.STRING },
                          difficulty: { type: Type.STRING },
                          priority: { type: Type.STRING },
                          durationMinutes: { type: Type.INTEGER },
                          dayOffset: { type: Type.INTEGER },
                        },
                        required: [
                          'title',
                          'description',
                          'category',
                          'difficulty',
                          'priority',
                          'durationMinutes',
                          'dayOffset',
                        ],
                      },
                    },
                  },
                  required: ['phaseLabel', 'phaseTitle', 'objective', 'quests'],
                },
              },
            },
            required: ['roadmapTitle', 'summary', 'phases'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);

      const validCats = new Set(['academic', 'physical', 'skills', 'discipline']);
      const validDiffs = new Set(['easy', 'medium', 'hard', 'boss']);
      const validPrios = new Set(['low', 'medium', 'high']);

      const safePhases = Array.isArray(parsed.phases)
        ? parsed.phases.slice(0, 6).map((phase: Record<string, unknown>, pIdx: number) => ({
            phaseLabel: sanitizeText(phase.phaseLabel, 60) || (lang === 'ar' ? `المرحلة ${pIdx + 1}` : `Phase ${pIdx + 1}`),
            phaseTitle: sanitizeText(phase.phaseTitle, 120) || (lang === 'ar' ? `مرحلة التنفيذ ${pIdx + 1}` : `Execution Phase ${pIdx + 1}`),
            objective: sanitizeText(phase.objective, 300),
            quests: Array.isArray(phase.quests)
              ? phase.quests.slice(0, 6).map((q: Record<string, unknown>, qIdx: number) => {
                  const cat = String(q.category || primaryCategory);
                  const diff = String(q.difficulty || 'medium');
                  const prio = String(q.priority || 'medium');
                  return {
                    title: sanitizeText(q.title, 140),
                    description: sanitizeText(q.description, 350),
                    category: validCats.has(cat) ? cat : primaryCategory,
                    difficulty: validDiffs.has(diff) ? diff : 'medium',
                    priority: validPrios.has(prio) ? prio : 'medium',
                    durationMinutes: Math.max(5, Math.min(360, Math.round(Number(q.durationMinutes) || 30))),
                    dayOffset: Math.max(0, Math.min(timeframeWeeks * 7, Math.round(Number(q.dayOffset) ?? pIdx * 7 + qIdx))),
                  };
                }).filter((q: { title: string }) => q.title.length > 0)
              : [],
          }))
        : [];

      res.json({
        roadmapTitle: sanitizeText(parsed.roadmapTitle, 140) || goal,
        summary: sanitizeText(parsed.summary, 400),
        phases: safePhases,
      });
    } catch (err) {
      console.error('[/api/roadmap/generate] error:', err);
      const mapped = mapGeminiError(err, lang);
      res.status(mapped.status).json({ error: mapped.message, code: mapped.code });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, HOST, () => {
    console.log(`[THE SYSTEM] Server running at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
