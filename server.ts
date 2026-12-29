import express from 'express';
import path from 'path';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey = '';
let hydrogenCooldownUntil = 0;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

const CACHE_MAX = 64;
const MAX_BATCH_FILES = 10;

interface SolvePayload {
  problems: unknown[];
  warnings?: string[];
}

interface AttachmentPayload {
  base64: string;
  mimeType: string;
  fileName?: string;
}

const solveCache = new Map<string, SolvePayload>();
const inFlightSolves = new Map<string, Promise<SolvePayload>>();
const extractCache = new Map<string, string>();
const inFlightExtracts = new Map<string, Promise<string>>();
const docxCache = new Map<string, string>();

function hashKey(value: string): string {
  return createHash('sha256').update(value).digest('hex').slice(0, 24);
}

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T) {
  if (cache.has(key)) cache.delete(key);
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, value);
}

function mergeDocTexts(entries: Array<{ fileName: string; text: string }>): string {
  const valid = entries
    .map((e) => ({ fileName: (e.fileName || 'Document').trim(), text: (e.text || '').trim() }))
    .filter((e) => e.text.length > 0);
  if (valid.length === 0) return '';
  if (valid.length === 1) return valid[0].text;
  return valid.map((e) => `--- ${e.fileName} ---\n${e.text}`).join('\n\n');
}

function relabelBatch(groups: Array<{ problems: Array<Record<string, unknown>> }>) {
  const nonEmpty = groups.filter((g) => g.problems.length > 0);
  if (nonEmpty.length === 0) return [];
  if (nonEmpty.length === 1) {
    return nonEmpty[0].problems.map((p, idx) => ({
      ...p,
      questionNumber:
        typeof p.questionNumber === 'string' && p.questionNumber.trim()
          ? p.questionNumber.trim()
          : `Q${idx + 1}`,
    }));
  }

  const allSingle = nonEmpty.every((g) => g.problems.length === 1);
  if (allSingle) {
    return nonEmpty.map((g, idx) => ({
      ...g.problems[0],
      questionNumber: `Q${idx + 1}`,
    }));
  }

  const flattened: Array<Record<string, unknown>> = [];
  nonEmpty.forEach((g, docIdx) => {
    const prefix = `D${docIdx + 1}`;
    g.problems.forEach((p, probIdx) => {
      const raw =
        typeof p.questionNumber === 'string' && p.questionNumber.trim()
          ? p.questionNumber.trim()
          : `Q${probIdx + 1}`;
      flattened.push({
        ...p,
        questionNumber: raw.startsWith('D') ? raw : `${prefix}·${raw}`,
      });
    });
  });
  return flattened;
}

const SOLUTION_SCHEMA = {
  type: 'object',
  properties: {
    problems: {
      type: 'array',
      description: 'One or more solved math problems extracted or entered.',
      items: {
        type: 'object',
        properties: {
          exercise: {
            type: 'string',
            description:
              'Exact exercise or section heading if present in the file, e.g. "Exercise 1.1", "Exercise 2.3", "Practice Set 1.2", "Review Exercise", "Worksheet 1", "Section A". Empty string if none.',
          },
          questionNumber: {
            type: 'string',
            description:
              'Exact question and sub-part label, e.g. "Q1", "Q1(a)", "Q1(b)", "Q2", "Q3(i)".',
          },
          kind: {
            type: 'string',
            description: '"topic" when user asks for a math topic name/definition/explanation; "problem" otherwise.',
          },
          topic: { type: 'string' },
          definition: {
            type: 'string',
            description: 'Short, very simple 1-2 sentence meaning in easy everyday words when kind is "topic". Empty string for normal problems.',
          },
          explanation: {
            type: 'string',
            description: 'Very easy explanation using simple everyday words and short sentences (like explaining to a beginner) when kind is "topic". Empty string for normal problems.',
          },
          keyFormula: {
            type: 'string',
            description: 'Key formula or rule with clean math symbols (no LaTeX) when kind is "topic". Empty string for normal problems.',
          },
          diagramType: {
            type: 'string',
            description:
              'Optional exact geometry figure ID when the problem/topic involves a shape: triangle, right-triangle, equilateral-triangle, isosceles-triangle, rectangle, square, parallelogram, trapezoid, rhombus, pentagon, hexagon, circle, semicircle, sector, cube, cuboid, cylinder, cone, sphere, hemisphere, triangular-prism, square-pyramid, angles-types, complementary-angles, supplementary-angles, parallel-transversal, coordinate-plane, angle-measure, clock-angle, compass-rose, ruler-segment, point-line-ray, points-on-line, rays-vertex, spoked-wheel. Empty string otherwise.',
          },
          question: { type: 'string' },
          steps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                lhs: { type: 'string' },
                op: { type: 'string' },
                rhs: { type: 'string' },
                note: {
                  type: 'string',
                  description: 'Very short reason using simple, everyday words (no hard jargon).',
                },
              },
              required: ['lhs', 'op', 'rhs', 'note'],
            },
          },
          answer: { type: 'string' },
        },
        required: ['questionNumber', 'topic', 'question', 'steps', 'answer'],
      },
    },
  },
  required: ['problems'],
};

const PRACTICE_SCHEMA = {
  type: 'object',
  properties: {
    problems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          difficulty: { type: 'string' },
          prompt: { type: 'string' },
          placeholder: { type: 'string' },
          acceptedAnswers: {
            type: 'array',
            items: { type: 'string' },
          },
          hint: { type: 'string' },
          solution: {
            type: 'object',
            properties: {
              topic: { type: 'string' },
              question: { type: 'string' },
              steps: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    lhs: { type: 'string' },
                    op: { type: 'string' },
                    rhs: { type: 'string' },
                    note: {
                      type: 'string',
                      description: 'Very short reason using simple, everyday words.',
                    },
                  },
                  required: ['lhs', 'op', 'rhs', 'note'],
                },
              },
              answer: { type: 'string' },
            },
            required: ['topic', 'question', 'steps', 'answer'],
          },
        },
        required: [
          'id',
          'difficulty',
          'prompt',
          'placeholder',
          'acceptedAnswers',
          'hint',
          'solution',
        ],
      },
    },
  },
  required: ['problems'],
};

type SupportedModel = 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
type InteractionRequestOptions = { timeout: number; maxRetries: number };

const FAST_RETRY_DELAY_MS = 250;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isQuotaError(msg: string) {
  return /429|RESOURCE_EXHAUSTED|Rate limit/i.test(msg);
}

function isHighDemandError(msg: string) {
  return /503|UNAVAILABLE|high demand|overloaded|timed out|timeout|aborted/i.test(msg);
}

async function callWithFastFallback<T>(
  run: (
    model: SupportedModel,
    thinkingLevel: 'minimal' | 'low',
    reqOptions: InteractionRequestOptions,
  ) => Promise<T>,
  preferLowThinkingForLite = false,
): Promise<T> {
  const liteThinking: 'minimal' | 'low' = preferLowThinkingForLite ? 'low' : 'minimal';
  const liteOpts: InteractionRequestOptions = {
    timeout: preferLowThinkingForLite ? 40000 : 20000,
    maxRetries: 0,
  };

  // Primary fast route: gemini-3.5-flash-lite with fail-fast timeout (avoid double-waiting after a timeout)
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptStartedAt = Date.now();
    try {
      return await run('gemini-3.5-flash-lite', liteThinking, liteOpts);
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const elapsed = Date.now() - attemptStartedAt;
      if (attempt === 0 && elapsed < 4000 && isHighDemandError(msg) && !isQuotaError(msg)) {
        await sleep(FAST_RETRY_DELAY_MS);
        continue;
      }
      break;
    }
  }

  const liteMsg = lastErr instanceof Error ? lastErr.message : String(lastErr);
  if (Date.now() < hydrogenCooldownUntil) {
    if (isQuotaError(liteMsg)) {
      throw new Error(
        'Daily free scan limit reached right now. Type an equation above to solve instantly offline, or try scanning again shortly.',
      );
    }
    if (isHighDemandError(liteMsg)) {
      throw new Error(
        'The online solver is briefly busy right now. Please tap Solve again in a moment, or type a math equation to solve instantly offline.',
      );
    }
    throw lastErr;
  }

  // Secondary fallback: gemini-4-hydrogen with strict timeout & cooldown circuit breaker on 429
  try {
    return await run('gemini-4-hydrogen', 'low', {
      timeout: preferLowThinkingForLite ? 50000 : 25000,
      maxRetries: 0,
    });
  } catch (hydroErr) {
    const hydroMsg = hydroErr instanceof Error ? hydroErr.message : String(hydroErr);
    if (isQuotaError(hydroMsg)) {
      hydrogenCooldownUntil = Date.now() + 15 * 60 * 1000;
      throw new Error(
        isHighDemandError(liteMsg)
          ? 'The online solver is briefly busy right now. Please tap Solve again in a moment, or type a math equation to solve instantly offline.'
          : 'Daily free scan limit reached right now. Type an equation above to solve instantly offline, or try scanning again shortly.',
      );
    }
    if (isHighDemandError(hydroMsg) || isHighDemandError(liteMsg)) {
      throw new Error(
        'The online solver is briefly busy right now. Please tap Solve again in a moment, or type a math equation to solve instantly offline.',
      );
    }
    throw hydroErr;
  }
}

function cleanBoardText(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\pm/g, '±')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\approx/g, '≈')
    .replace(/\\pi/g, 'π')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeSolvedProblems(rawProblems: unknown[]) {
  return rawProblems.map((item) => {
    const p = (item || {}) as Record<string, unknown>;
    const rawSteps = Array.isArray(p.steps) ? p.steps : [];
    const steps = rawSteps.map((st) => {
      const s = (st || {}) as Record<string, unknown>;
      const lhs = cleanBoardText(s.lhs);
      const rhs = cleanBoardText(s.rhs);
      let op = cleanBoardText(s.op);
      const isValidOp = /^(?:=|≈|!=|≠|<|>|<=|>=|≤|≥|⇒|=>|→|∴|∝|≡|:)$/.test(op);
      if (!isValidOp && (lhs || op === '_' || op === '__')) {
        op = rhs && lhs ? '=' : op === '_' || op === '__' ? '=' : '';
      } else if (lhs && rhs && !op) {
        op = '=';
      }
      return {
        lhs,
        op,
        rhs,
        note: cleanBoardText(s.note),
      };
    });
    const definition = cleanBoardText(p.definition);
    const explanation = cleanBoardText(p.explanation);
    const keyFormula = cleanBoardText(p.keyFormula);
    const rawDiagramType = cleanBoardText(p.diagramType).toLowerCase();
    const diagram =
      /^(?:triangle|right-triangle|equilateral-triangle|isosceles-triangle|rectangle|square|parallelogram|trapezoid|rhombus|pentagon|hexagon|circle|semicircle|sector|cube|cuboid|cylinder|cone|sphere|hemisphere|triangular-prism|square-pyramid|angles-types|complementary-angles|supplementary-angles|parallel-transversal|coordinate-plane|angle-measure|clock-angle|compass-rose|ruler-segment|point-line-ray|points-on-line|rays-vertex|spoked-wheel)$/.test(
        rawDiagramType,
      )
        ? { type: rawDiagramType }
        : undefined;
    const kind =
      p.kind === 'topic' || Boolean(definition || explanation) ? 'topic' : 'problem';
    const exercise = cleanBoardText(p.exercise);
    return {
      ...(exercise ? { exercise } : {}),
      questionNumber: cleanBoardText(p.questionNumber) || undefined,
      kind,
      topic: cleanBoardText(p.topic) || 'Mathematics',
      ...(definition ? { definition } : {}),
      ...(explanation ? { explanation } : {}),
      ...(keyFormula ? { keyFormula } : {}),
      ...(diagram ? { diagram } : {}),
      question: cleanBoardText(p.question),
      steps,
      answer: cleanBoardText(p.answer),
    };
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '150mb' }));
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (
        err &&
        typeof err === 'object' &&
        'type' in err &&
        (err as { type?: string }).type === 'entity.too.large'
      ) {
        res.status(413).json({
          error: 'This upload is too large (maximum file size is 100 MB). Please upload a smaller file.',
        });
        return;
      }
      if (err instanceof SyntaxError) {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }
      next(err);
    },
  );

  // Parse one or multiple .docx files in parallel with content-hash caching
  app.post('/api/parse-docx', async (req, res) => {
    try {
      const body = req.body as {
        base64?: string;
        fileName?: string;
        files?: Array<{ base64: string; fileName?: string }>;
      };

      const parseOne = async (base64: string, fileName = 'Word Document') => {
        const key = hashKey(base64);
        const cached = docxCache.get(key);
        if (cached !== undefined) {
          return { fileName, text: cached };
        }
        const buffer = Buffer.from(base64, 'base64');
        const result = await mammoth.extractRawText({ buffer });
        const text = (result.value || '').trim();
        if (!text) {
          throw new Error(`No readable text found in ${fileName}.`);
        }
        setBoundedCache(docxCache, key, text);
        return { fileName, text };
      };

      if (Array.isArray(body.files) && body.files.length > 0) {
        const batch = body.files.slice(0, MAX_BATCH_FILES).filter((f) => f?.base64);
        if (batch.length === 0) {
          res.status(400).json({ error: 'Missing Word document data.' });
          return;
        }
        const settled = await Promise.allSettled(
          batch.map((f, idx) => parseOne(f.base64, f.fileName || `Document ${idx + 1}.docx`)),
        );
        const results: Array<{ fileName: string; text: string }> = [];
        const warnings: string[] = [];
        settled.forEach((item, idx) => {
          if (item.status === 'fulfilled') {
            results.push(item.value);
          } else {
            const label = batch[idx].fileName || `Document ${idx + 1}.docx`;
            warnings.push(
              item.reason instanceof Error ? item.reason.message : `Could not read ${label}.`,
            );
          }
        });
        if (results.length === 0) {
          res.status(422).json({ error: warnings[0] || 'No readable text found in uploaded .docx files.' });
          return;
        }
        res.json({ text: mergeDocTexts(results), results, warnings });
        return;
      }

      if (!body.base64 || typeof body.base64 !== 'string') {
        res.status(400).json({ error: 'Missing Word document data.' });
        return;
      }
      const parsed = await parseOne(body.base64, body.fileName || 'Word Document');
      res.json({ text: parsed.text });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to read Word document.';
      res.status(500).json({ error: message });
    }
  });

  // Extract math text from one or multiple images/PDFs in parallel with caching
  app.post('/api/extract', async (req, res) => {
    try {
      const body = req.body as {
        base64?: string;
        mimeType?: string;
        fileName?: string;
        attachments?: AttachmentPayload[];
      };

      const items: AttachmentPayload[] =
        Array.isArray(body.attachments) && body.attachments.length > 0
          ? body.attachments.slice(0, MAX_BATCH_FILES).filter((a) => a?.base64 && a?.mimeType)
          : body.base64 && body.mimeType
            ? [{ base64: body.base64, mimeType: body.mimeType, fileName: body.fileName }]
            : [];

      if (items.length === 0) {
        res.status(400).json({ error: 'Missing file payload or MIME type.' });
        return;
      }

      const ai = getGeminiClient();

      const extractSingle = async (item: AttachmentPayload): Promise<string> => {
        const key = hashKey(`${item.mimeType}:${item.base64}`);
        const cached = extractCache.get(key);
        if (cached !== undefined) return cached;

        const existing = inFlightExtracts.get(key);
        if (existing) return existing;

        const task = (async () => {
          const contentBlock =
            item.mimeType === 'application/pdf'
              ? { type: 'document' as const, mime_type: 'application/pdf', data: item.base64 }
              : { type: 'image' as const, mime_type: item.mimeType, data: item.base64 };

          const interaction = await callWithFastFallback(
            (model, thinkingLevel, reqOptions) =>
              ai.interactions.create(
                {
                  model,
                  system_instruction: `You are a fast, accurate mathematical OCR specialist reading PDFs, typed sheets, textbooks, and blurry/dim/handwritten photos.
RULES:
1. Read EVERY page and line. Preserve exercise/section headings on their own line (e.g. "Exercise 1.1", "Exercise 2.3", "Practice Set 1.2", "Review Exercise", "Worksheet 1", "Section A").
2. ALSO transcribe theoretical content verbatim on its own line with clear labels (e.g. "Definition: ...", "Theorem: ...", "Rule: ...", "Property: ...", "Formula: ...", "Example: ..."). Do NOT skip definitions or theory!
3. Put each question or sub-part on its own line starting with its label (e.g. "Q1(a): ...", "Q2: ...").
4. Carefully check signs, decimals, fractions "(a)/(b)", exponents "x^2", "×" vs "x", and "+" vs "÷".
5. Output ONLY the clean transcribed headings, definitions/theory, examples, and math problems—no solving or commentary.`,
                  input: [
                    contentBlock,
                    {
                      type: 'text',
                      text: 'Transcribe every exercise heading, definition/theorem/rule/formula, math question, and sub-part across all pages in exact order—one per line with labels.',
                    },
                  ],
                  generation_config: { thinking_level: thinkingLevel },
                  store: false,
                },
                reqOptions,
              ),
            false,
          );

          const extracted = interaction.output_text?.trim();
          if (!extracted) {
            throw new Error(`No readable math text detected in ${item.fileName || 'this file'}.`);
          }
          setBoundedCache(extractCache, key, extracted);
          return extracted;
        })();

        inFlightExtracts.set(key, task);
        try {
          return await task;
        } finally {
          inFlightExtracts.delete(key);
        }
      };

      const settled = await Promise.allSettled(items.map((item) => extractSingle(item)));
      const extractedEntries: Array<{ fileName: string; text: string }> = [];
      const warnings: string[] = [];

      settled.forEach((result, idx) => {
        const label = items[idx].fileName || `Document ${idx + 1}`;
        if (result.status === 'fulfilled') {
          extractedEntries.push({ fileName: label, text: result.value });
        } else {
          warnings.push(
            result.reason instanceof Error ? result.reason.message : `Could not read ${label}.`,
          );
        }
      });

      if (extractedEntries.length === 0) {
        res.status(422).json({
          error: warnings[0] || 'No readable math text was detected in the file(s).',
        });
        return;
      }

      res.json({
        text: mergeDocTexts(extractedEntries),
        results: extractedEntries,
        warnings,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to extract text right now.';
      res.status(502).json({ error: message });
    }
  });

  // Solve math problem(s) downward step-by-step (supports text + parallel multi-document PDF/photo batches)
  app.post('/api/solve', async (req, res) => {
    try {
      const { query, attachment, attachments } = req.body as {
        query?: string;
        attachment?: AttachmentPayload | null;
        attachments?: AttachmentPayload[];
      };

      const trimmed = (query || '').trim();
      const docList: AttachmentPayload[] =
        Array.isArray(attachments) && attachments.length > 0
          ? attachments.slice(0, MAX_BATCH_FILES).filter((a) => a?.base64 && a?.mimeType)
          : attachment?.base64 && attachment?.mimeType
            ? [attachment]
            : [];

      if (!trimmed && docList.length === 0) {
        res.status(400).json({ error: 'Please enter a math problem or attach an image/PDF.' });
        return;
      }

      const normQuery = trimmed.toLowerCase().replace(/\s+/g, ' ');
      const batchCacheKey =
        docList.length === 0
          ? `t:${hashKey(normQuery)}`
          : `b:${hashKey(
              `${normQuery}|${docList.map((d) => `${d.mimeType}:${hashKey(d.base64)}`).join(',')}`,
            )}`;

      const cached = solveCache.get(batchCacheKey);
      if (cached) {
        res.json(cached);
        return;
      }
      const inFlight = inFlightSolves.get(batchCacheKey);
      if (inFlight) {
        const payload = await inFlight;
        res.json(payload);
        return;
      }

      const ai = getGeminiClient();
      const systemInstruction = `You are a clear, accurate math teacher solving equations, word problems of EVERY type of mathematics, photos, and PDFs step-by-step on a whiteboard.
COVER ALL WORD PROBLEM TYPES:
- Arithmetic, fractions, decimals, ratios & proportions, unitary method, percentages
- Commercial math: discount, markup, tax, profit & loss, simple & compound interest (annual, half-yearly, quarterly, monthly)
- Rate problems: speed/distance/time, average speed, relative speed, upstream/downstream boats, trains, work & time, pipes & cisterns
- Algebraic modeling: age problems, number problems, coins/money, mixtures & alligations, linear, simultaneous, and quadratic word problems
- Geometry & trigonometry: area, perimeter, surface area, volume, Pythagoras, heights & distances (angles of elevation/depression), circles & sectors
- Statistics, probability, permutations & combinations, sets/Venn diagrams, AP/GP sequences & series
- Calculus & advanced math: optimization (max/min), related rates, kinematics, growth/decay, area under curves, matrices/vectors
RULES:
1. For blurry, faint, shadowed, or tilted scans/PDFs, carefully verify digits, signs, decimals, fractions, exponents, and units before solving. Put the full question in "question".
2. NEVER skip, omit, merge, or abbreviate any exercise, question, or sub-part. Solve EXERCISE-WISE and QUESTION-WISE in exact file order: set "exercise" to the exact heading above each group (e.g. "Exercise 1.1", "Exercise 2.3", "Section A", "Review Exercise"; "" if no heading exists) and set "questionNumber" to the exact label (e.g. "Q1", "Q1(a)", "Q1(b)", "Q2", "Q3(i)"). Keep every question and sub-part as a separate item in "problems".
3. For word problems, ALWAYS start by defining variables / listing Given values, then state the Formula or Equation, then solve step-by-step downward, then verify and state the final answer WITH exact units (e.g. "60 km/h", "$24", "Sam = 10 years, Maria = 24 years", "24 cm²").
4. Write steps downward one line each:
- lhs: left side ("" when simplifying an expression)
- op: "=" for equations/equalities; "" only when lhs is ""
- rhs: right side for that step
- note: short reason in very simple, everyday words (for example: "Put in the numbers", "Add both sides", "Divide by 2", "Work out the power", "Flip the second fraction", "Cancel the same numbers"). Avoid hard words like "transpose", "evaluate", "substitute", "compute", "consequently", or "hence".
5. Write ALL math in crisp textbook notation using clean Unicode symbols (×, ÷, −, √, ∛, /, ², ³, π, θ, α, β, °, ±, ≤, ≥, ≠, ≈, ⇒, ∴, ∵, ∞), geometry symbols (△ABC, ∠ABC, ⊥, ∥, ≅, ∼), limits (lim(x→0) [sin(x)/x]), integrals (∫₀² 3x² dx, [x³]₀²), derivatives (dy/dx, d²y/dx², f'(x)), summations (∑_{i=1}^{n}), and subscripts (a₁, x₂, log₁₀). Use standard LaTeX commands only if needed (e.g. \\overline{AB}, \\vec{a}, \\hat{i}). Set "topic" to the exact math branch (e.g. "Trigonometry", "Geometry", "Calculus — Integration", "Limits").
6. ALWAYS use simple, easy words in every explanation, definition, and step note—write like a kind teacher talking to a student so anyone can understand it on the first read. Use short sentences and everyday words.
7. THEORY, DEFINITIONS & CONCEPTS (FROM TEXT OR UPLOADED FILES): Whenever the input or uploaded PDF/image/Word file contains theoretical content (definitions, theorems, rules, properties, formulas, types, concepts, notes) OR the user enters a topic name / asks to define or explain a topic (e.g. "Binomial Theorem", "define probability", "what is a rational number"), extract EACH theoretical item as its own entry in "problems" with:
   - kind: "topic"
   - exercise: matching section/exercise heading if present (e.g. "Exercise 1.1", "Section A", "" if none)
   - questionNumber: short label (e.g. "Def 1", "Theorem 1", "Q1" as written in the file)
   - topic: clean textbook title of the concept (e.g. "Prime Numbers", "Pythagoras Theorem")
   - definition: short, simple 1-2 sentence meaning in very easy words
   - explanation: very easy explanation using simple everyday words and 2-3 short sentences showing how to remember and use it
   - keyFormula: main formula or rule using clean symbols (e.g. "(a + b)² = a² + 2ab + b²", "SI = (P × R × T) / 100")
   - question: an EASY, concrete worked example illustrating the definition (use the file's example if given, otherwise create a very simple example)
   - steps: complete downward easy step-by-step walkthrough of that example with simple-word notes
   - answer: exact final answer of that example.
8. GEOMETRY FIGURES: Whenever a problem or topic involves a geometric shape, solid, angle, basic geometric figure, clock angle, compass turn, ruler segment construction, collinear points, rays from a vertex, or wheel spokes, set "diagramType" to the exact matching figure ID (e.g. "right-triangle", "cylinder", "cone", "sphere", "parallelogram", "trapezoid", "rhombus", "sector", "cube", "cuboid", "square-pyramid", "parallel-transversal", "coordinate-plane", "angle-measure", "clock-angle", "compass-rose", "ruler-segment", "point-line-ray", "points-on-line", "rays-vertex", "spoked-wheel"). Also cover ALL Basic Geometric Figures questions: point/line/ray/segment/plane definitions, endpoints, collinear/coplanar, vertical/horizontal/oblique, clock angles, compass direction turns, counting segments n(n-1)/2, counting angles k(k-1)/2, wheel spokes 360°/n, protractor/ruler constructions, and angle classification.`;

      const isTopicRequest =
        docList.length === 0 &&
        !/[\r\n]/.test(trimmed) &&
        ((!/[=+×÷*/^√<>≤≥%$]/.test(trimmed) && !/\d/.test(trimmed) && trimmed.split(/\s+/).length <= 6) ||
          /\b(define|definition|def\.?|what is|what are|explain|meaning of|concept of|describe|theorem|propert(?:y|ies)|types of|difference between|formula for)\b/i.test(trimmed));

      const isWordProblem =
        isTopicRequest ||
        /[a-zA-Z]{3,}\s+[a-zA-Z]{2,}\s+[a-zA-Z]{2,}/.test(trimmed) ||
        /\b(how many|how much|how old|how long|how far|find the|calculate|what is|total|ratio|percent|profit|loss|interest|discount|speed|distance|time|train|boat|pipe|cistern|work|days|hours|years|age|mixture|area|perimeter|volume|radius|triangle|rectangle|circle|angle|height|probability|dice|cards|balls|average|mean|median|maximum|minimum|optimize|rate of change)\b/i.test(
          trimmed,
        );

      const runSolveCall = async (
        inputParts: Array<
          | { type: 'text'; text: string }
          | { type: 'image'; mime_type: string; data: string }
          | { type: 'document'; mime_type: string; data: string }
        >,
        preferLowThinking: boolean,
      ) => {
        const interaction = await callWithFastFallback(
          (model, thinkingLevel, reqOptions) =>
            ai.interactions.create(
              {
                model,
                input: inputParts,
                system_instruction: systemInstruction,
                generation_config: { thinking_level: thinkingLevel },
                store: false,
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: SOLUTION_SCHEMA,
                },
              },
              reqOptions,
            ),
          preferLowThinking,
        );

        const raw = interaction.output_text?.trim();
        if (!raw) {
          throw new Error('The solver returned an empty response.');
        }

        const stripped = raw
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        let jsonText = stripped;
        if (!jsonText.startsWith('{')) {
          const firstBrace = jsonText.indexOf('{');
          const lastBrace = jsonText.lastIndexOf('}');
          if (firstBrace >= 0 && lastBrace > firstBrace) {
            jsonText = jsonText.slice(firstBrace, lastBrace + 1);
          }
        }
        const parsed = JSON.parse(jsonText) as { problems?: unknown[] };
        if (!Array.isArray(parsed.problems) || parsed.problems.length === 0) {
          throw new Error('No solution steps were generated.');
        }

        return sanitizeSolvedProblems(parsed.problems);
      };

      const executeSolve = async (): Promise<SolvePayload> => {
        if (docList.length === 0) {
          const promptText = isTopicRequest
            ? `The user entered a mathematics topic name or asked for a concept explanation:\n"${trimmed}"\n\nReturn ONE item with kind: "topic" including a simple "definition", an easy "explanation" written in simple everyday words, "keyFormula", a simple worked example in "question", complete step-by-step downward "steps" with simple-word notes, and final "answer".`
            : `Solve ALL math problem(s), word problems, and sub-parts below step-by-step without skipping a single one. Use simple, easy everyday words in every step note. List every question with Given values, formula/equation setup, downward steps, and exact units. One item per question/part in "problems" with exact "questionNumber":\n${trimmed}`;
          const problems = await runSolveCall(
            [
              {
                type: 'text',
                text: promptText,
              },
            ],
            isWordProblem,
          );
          const payload: SolvePayload = { problems };
          setBoundedCache(solveCache, batchCacheKey, payload);
          return payload;
        }

        // Solve every attached PDF/image document in parallel for fast batch turnaround
        const settled = await Promise.allSettled(
          docList.map((doc, idx) => {
            const mediaPart =
              doc.mimeType === 'application/pdf'
                ? { type: 'document' as const, mime_type: 'application/pdf', data: doc.base64 }
                : { type: 'image' as const, mime_type: doc.mimeType, data: doc.base64 };

            const noteText =
              docList.length === 1 && trimmed
                ? `Inspect all pages of this math photo/PDF (note: ${trimmed}). Solve EXERCISE-WISE and QUESTION-WISE: extract EVERY theoretical item (definition, theorem, rule, property, formula) as kind: "topic" with an explanation in very simple everyday words + simple worked example, AND solve every question and sub-part step-by-step using simple everyday words in every step note, as separate items in "problems" with exact "exercise" heading and "questionNumber" labels.`
                : `Inspect all pages of ${doc.fileName || `document ${idx + 1}`}. Solve EXERCISE-WISE and QUESTION-WISE: extract EVERY theoretical item (definition, theorem, rule, property, formula) as kind: "topic" with an explanation in very simple everyday words + simple worked example, AND solve every question and sub-part step-by-step using simple everyday words in every step note, as separate items in "problems" with exact "exercise" heading and "questionNumber" labels.`;

            const perDocKey = `d:${hashKey(`${docList.length === 1 ? normQuery : ''}|${doc.mimeType}:${hashKey(doc.base64)}`)}`;
            const cachedDoc = solveCache.get(perDocKey);
            if (cachedDoc) {
              return Promise.resolve(cachedDoc.problems as Array<Record<string, unknown>>);
            }

            return runSolveCall([mediaPart, { type: 'text', text: noteText }], true).then(
              (probs) => {
                setBoundedCache(solveCache, perDocKey, { problems: probs });
                return probs as Array<Record<string, unknown>>;
              },
            );
          }),
        );

        const groups: Array<{ problems: Array<Record<string, unknown>> }> = [];
        const warnings: string[] = [];

        settled.forEach((result, idx) => {
          const label = docList[idx].fileName || `Document ${idx + 1}`;
          if (result.status === 'fulfilled') {
            groups.push({ problems: result.value });
          } else {
            warnings.push(
              result.reason instanceof Error ? `${label}: ${result.reason.message}` : `Failed to solve ${label}.`,
            );
          }
        });

        // If user also supplied standalone typed problems alongside multiple docs, solve them in parallel too
        if (docList.length > 1 && trimmed) {
          try {
            const textProbs = await runSolveCall(
              [
                {
                  type: 'text',
                  text: `Solve ALL math problem(s) and sub-parts below step-by-step, one item per question/part in "problems" with "questionNumber":\n${trimmed}`,
                },
              ],
              false,
            );
            groups.unshift({ problems: textProbs as Array<Record<string, unknown>> });
          } catch (textErr) {
            warnings.push(
              textErr instanceof Error ? textErr.message : 'Could not solve typed text alongside attachments.',
            );
          }
        }

        if (groups.length === 0) {
          throw new Error(warnings[0] || 'Could not read or solve the uploaded document(s).');
        }

        const merged = relabelBatch(groups);
        const payload: SolvePayload =
          warnings.length > 0 ? { problems: merged, warnings } : { problems: merged };
        if (warnings.length === 0) {
          setBoundedCache(solveCache, batchCacheKey, payload);
        }
        return payload;
      };

      const solvePromise = executeSolve();
      inFlightSolves.set(batchCacheKey, solvePromise);
      try {
        const payload = await solvePromise;
        res.json(payload);
      } finally {
        inFlightSolves.delete(batchCacheKey);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to solve problem.';
      res.status(502).json({ error: message });
    }
  });

  // Generate fresh practice problems for any topic
  app.post('/api/practice/generate', async (req, res) => {
    try {
      const { topicTitle, gradeBand, coreIdea } = req.body as {
        topicTitle?: string;
        gradeBand?: string;
        coreIdea?: string;
      };
      if (!topicTitle) {
        res.status(400).json({ error: 'Topic title is required.' });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await callWithFastFallback(
        (model, thinkingLevel, reqOptions) =>
          ai.interactions.create(
            {
              model,
              system_instruction: `You are a math curriculum designer creating 3 practice problems (1 Foundation, 1 Intermediate, 1 Challenge) for "${topicTitle}" (${gradeBand || 'School Math'}).
Each problem must have:
- a clear single-question prompt whose answer is concise and checkable (a number, simplified fraction, algebraic expression, or short pair)
- acceptedAnswers array containing equivalent valid string formats (e.g. ["7", "x = 7"] or ["0.75", "3/4"])
- a helpful 1-sentence hint in simple, everyday words
- a complete vertical step-by-step whiteboard solution (lhs, op, rhs, note) using simple, everyday words in every note, and final answer.`,
              input: `Create 3 fresh practice problems for: ${topicTitle}. Concept summary: ${coreIdea || topicTitle}.`,
              generation_config: { thinking_level: thinkingLevel },
              store: false,
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: PRACTICE_SCHEMA,
              },
            },
            reqOptions,
          ),
        false,
      );

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Could not generate practice problems.' });
        return;
      }

      const parsed = JSON.parse(raw) as { problems?: unknown[] };
      if (!Array.isArray(parsed.problems) || parsed.problems.length === 0) {
        res.status(502).json({ error: 'No practice problems returned.' });
        return;
      }

      res.json({ problems: parsed.problems });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate practice set.';
      res.status(502).json({ error: message });
    }
  });

  // Server-side MS Word (.docx / legacy .doc) extraction fallback
  app.post('/api/book-reader/parse-doc', async (req, res) => {
    try {
      const { base64, fileName } = req.body as { base64?: string; fileName?: string };
      if (!base64 || typeof base64 !== 'string') {
        res.status(400).json({ error: 'Word document data is required.' });
        return;
      }
      const buffer = Buffer.from(base64, 'base64');
      let text = '';
      try {
        const result = await mammoth.extractRawText({ buffer });
        text = (result.value || '').trim();
      } catch {
        // Legacy binary .doc fallback: extract readable ASCII/Latin-1 AND UTF-16LE runs (supports Urdu/Unicode)
        const latin = buffer.toString('latin1');
        const asciiRuns = latin.match(/[A-Za-z0-9][A-Za-z0-9 \t.,:;?!()[\]{}+\-*/=^_'"%<>]{5,}/g) || [];
        const filteredAscii = asciiRuns
          .map((s) => s.replace(/[ \t]{2,}/g, ' ').trim())
          .filter((s) => /[A-Za-z]{2,}/.test(s) && !/^WordDocument|Microsoft|Normal\.dotm|Root Entry|SummaryInformation/i.test(s));

        const utf16 = buffer.toString('utf16le');
        const unicodeRuns =
          utf16.match(/[\u0600-\u06FF\u0750-\u077F][\u0600-\u06FF\u0750-\u077F0-9 \t.,:;?!()+\-*/=]{4,}/g) || [];
        const filteredUnicode = unicodeRuns.map((s) => s.replace(/[ \t]{2,}/g, ' ').trim()).filter(Boolean);

        text = [...filteredAscii, ...filteredUnicode].join('\n').trim();
      }
      if (!text) {
        res.status(422).json({ error: `No readable text found in ${fileName || 'this Word document'}.` });
        return;
      }
      res.json({ text });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not read Word document.';
      res.status(500).json({ error: message });
    }
  });

  const BOOK_READER_SCHEMA = {
    type: 'object',
    properties: {
      bookName: { type: 'string' },
      subject: { type: 'string' },
      classLevel: { type: 'integer' },
      warnings: {
        type: 'array',
        items: { type: 'string' },
      },
      chapters: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            chapterNumber: { type: 'string' },
            title: { type: 'string' },
            pageRange: { type: 'string' },
            examples: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  statement: { type: 'string' },
                  solution: { type: 'string' },
                  answer: { type: 'string' },
                  pageRef: { type: 'integer' },
                  diagramNote: { type: 'string' },
                  unclear: { type: 'boolean' },
                },
                required: ['label', 'statement'],
              },
            },
            exercises: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  number: { type: 'string' },
                  pageRef: { type: 'integer' },
                  questions: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        number: { type: 'string' },
                        type: {
                          type: 'string',
                          enum: [
                            'exercise',
                            'mcq',
                            'fill_blank',
                            'true_false',
                            'short',
                            'long',
                            'word_problem',
                            'numerical',
                            'practical',
                          ],
                        },
                        statement: { type: 'string' },
                        parts: {
                          type: 'array',
                          items: {
                            type: 'object',
                            properties: {
                              label: { type: 'string' },
                              text: { type: 'string' },
                              unclear: { type: 'boolean' },
                            },
                            required: ['label', 'text'],
                          },
                        },
                        options: {
                          type: 'array',
                          items: { type: 'string' },
                        },
                        answer: { type: 'string' },
                        pageRef: { type: 'integer' },
                        diagramNote: { type: 'string' },
                        unclear: { type: 'boolean' },
                      },
                      required: ['number', 'type', 'statement', 'parts'],
                    },
                  },
                },
                required: ['title', 'number', 'questions'],
              },
            },
          },
          required: ['chapterNumber', 'title', 'examples', 'exercises'],
        },
      },
    },
    required: ['bookName', 'subject', 'classLevel', 'chapters'],
  };

  const BOOK_READER_SYSTEM_INSTRUCTION = `You are an expert AI Educational Book Reader & Exercise Extractor specialized in Pakistan curriculum textbooks (Class 1 to Class 12) in both English and Urdu.

TASK: Read the provided textbook text or scanned/photographed page images and extract ONLY:
1. Solved Examples, Worked Examples, and Practice Examples (into chapters[].examples)
2. Exercises & ALL Exercise Questions (into chapters[].exercises) including:
   - Sub-questions / parts (a), (b), (c), (d), (i), (ii), etc. KEPT TOGETHER inside their parent question's "parts" array
   - Multiple-choice questions (MCQs) with type "mcq" and choices inside "options"
   - Fill in the blanks with type "fill_blank"
   - True/False questions with type "true_false"
   - Short questions with type "short"
   - Long / detailed questions with type "long"
   - Word problems with type "word_problem"
   - Numerical problems with type "numerical"
   - Practical exercises with type "practical"

STRICT ACCURACY RULES:
- Do NOT include general textbook prose, chapter introductions, summaries, objectives, notes, or activities unless they are a solved example or an exercise question.
- Preserve exact question numbering (e.g. "Question 1", "Question 2"), sub-part labels ("(a)", "(b)", "(i)"), equations, scientific notation, mathematical symbols (use clean Unicode like ×, ÷, ±, ≤, ≥, ≠, √, ², ³, π, θ rather than raw LaTeX), and original wording.
- Keep all parts of a question together under its parent question. Do NOT merge separate questions. Do NOT invent imaginary questions.
- Support both English and Urdu text faithfully without translating Urdu into English or vice versa.
- If a question has a diagram, figure, graph, or table, describe it briefly in "diagramNote".
- Keep accurate "pageRef" integers using [[PAGE:N]] markers or visible page numbers.
- NEVER silently omit unreadable or blurry content: mark it with unclear: true and write "[Text unclear – check original page]" in its text.
- Detect accurate bookName, subject (e.g. Mathematics, Physics, Chemistry, Biology, General Science, Computer Science, English, Urdu, Islamiat, Pakistan Studies), and classLevel (1–12).`;

  // AI Educational Book Reader & Exercise Extractor (supports text chunks AND multimodal page images/scanned PDFs)
  app.post('/api/book-reader/extract', async (req, res) => {
    try {
      const {
        textChunk,
        files,
        fileName,
        classHint,
        subjectHint,
      } = req.body as {
        textChunk?: string;
        files?: Array<{ base64?: string; mimeType?: string; fileName?: string; pageNumber?: number }>;
        fileName?: string;
        classHint?: number;
        subjectHint?: string;
      };

      const validFiles = Array.isArray(files)
        ? files.filter(
            (f): f is { base64: string; mimeType: string; fileName?: string; pageNumber?: number } =>
              Boolean(f && typeof f.base64 === 'string' && f.base64.length > 0 && typeof f.mimeType === 'string'),
          )
        : [];
      const cleanText = typeof textChunk === 'string' ? textChunk.trim() : '';

      if (!cleanText && validFiles.length === 0) {
        res.status(400).json({ error: 'Please provide textbook text or page images to extract.' });
        return;
      }

      const ai = getGeminiClient();
      const inputBlocks: Array<Record<string, unknown>> = [];

      const hintLines = [
        fileName ? `Source file: ${fileName}` : '',
        classHint && classHint >= 1 && classHint <= 12 ? `Selected class hint: Class ${classHint}` : '',
        subjectHint ? `Subject hint: ${subjectHint}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      for (const f of validFiles.slice(0, 8)) {
        const mime = f.mimeType.startsWith('image/') || f.mimeType === 'application/pdf'
          ? f.mimeType
          : 'image/jpeg';
        inputBlocks.push({
          type: mime === 'application/pdf' ? 'document' : 'image',
          mime_type: mime,
          data: f.base64,
        });
        if (f.pageNumber) {
          inputBlocks.push({
            type: 'text',
            text: `The file/image above corresponds to page ${f.pageNumber} (${f.fileName || fileName || 'uploaded page'}).`,
          });
        }
      }

      inputBlocks.push({
        type: 'text',
        text: [
          hintLines,
          'Extract ALL chapters, solved/worked/practice examples, exercises, questions, sub-parts, MCQs, fill in the blanks, true/false, short/long/word/numerical/practical questions in original order with page references.',
          cleanText ? `\nTEXTBOOK CONTENT:\n${cleanText}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      });

      const runExtract = async (
        model: SupportedModel,
        thinkingLevel: 'minimal' | 'low',
        timeout: number,
      ) => {
        const interaction = await ai.interactions.create(
          {
            model,
            system_instruction: BOOK_READER_SYSTEM_INSTRUCTION,
            input: inputBlocks as never,
            generation_config: { thinking_level: thinkingLevel },
            store: false,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: BOOK_READER_SCHEMA,
            },
          },
          { timeout, maxRetries: 1 },
        );
        const raw = interaction.output_text?.trim();
        if (!raw) {
          throw new Error('The AI extractor returned an empty response.');
        }
        const stripped = raw
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        let jsonText = stripped;
        if (!jsonText.startsWith('{')) {
          const firstBrace = jsonText.indexOf('{');
          const lastBrace = jsonText.lastIndexOf('}');
          if (firstBrace >= 0 && lastBrace > firstBrace) {
            jsonText = jsonText.slice(firstBrace, lastBrace + 1);
          }
        }
        return JSON.parse(jsonText) as {
          bookName?: string;
          subject?: string;
          classLevel?: number;
          warnings?: string[];
          chapters?: unknown[];
        };
      };

      let parsed: {
        bookName?: string;
        subject?: string;
        classLevel?: number;
        warnings?: string[];
        chapters?: unknown[];
      };

      try {
        parsed = await runExtract('gemini-3.5-flash-lite', 'low', 45000);
      } catch (liteErr) {
        const msg = liteErr instanceof Error ? liteErr.message : String(liteErr);
        if (Date.now() < hydrogenCooldownUntil) {
          throw liteErr;
        }
        try {
          parsed = await runExtract('gemini-4-hydrogen', 'low', 55000);
        } catch (hydroErr) {
          const hydroMsg = hydroErr instanceof Error ? hydroErr.message : String(hydroErr);
          if (isQuotaError(hydroMsg)) {
            hydrogenCooldownUntil = Date.now() + 15 * 60 * 1000;
          }
          throw new Error(
            isQuotaError(msg) || isQuotaError(hydroMsg)
              ? 'API quota reached right now. Please try again shortly.'
              : isHighDemandError(msg) || isHighDemandError(hydroMsg)
                ? 'The AI book extractor is briefly busy. Please try again in a moment.'
                : hydroMsg || msg,
          );
        }
      }

      res.json({
        bookName: typeof parsed.bookName === 'string' ? parsed.bookName.trim() : fileName || 'Textbook',
        subject: typeof parsed.subject === 'string' ? parsed.subject.trim() : subjectHint || 'Mathematics',
        classLevel:
          typeof parsed.classLevel === 'number' && parsed.classLevel >= 1 && parsed.classLevel <= 12
            ? Math.floor(parsed.classLevel)
            : classHint && classHint >= 1 && classHint <= 12
              ? classHint
              : 9,
        warnings: Array.isArray(parsed.warnings)
          ? parsed.warnings.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
          : [],
        chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to extract educational book content.';
      res.status(502).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const safeClient = result.code
          .replace(
            'await wsTransport.connect(handlers);',
            '/* HMR WebSocket disabled */',
          )
          .replace('wsTransport.send(data);', '/* HMR WebSocket disabled */');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(safeClient);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ error: 'API route not found.' });
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MathBoard Studio running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
