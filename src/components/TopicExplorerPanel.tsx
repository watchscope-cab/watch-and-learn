import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Play, ArrowRight, BookOpen, HelpCircle, List, Volume2, Square } from 'lucide-react';
import type { MathSolution, MathTopic, TopicCategory } from '../types/math';
import { computeTopicProgress } from '../utils/mathEngine';
import { getTopicTheory, type TheoreticalQuestion } from '../data/topicTheory';
import { formatBookStyleWriting } from '../utils/bookStyleFormat';
import { mathTextToSpeech, mathTextToSpeechUr } from '../utils/mathSpeech';
import { useSpeechNarration } from '../hooks/useSpeechNarration';
import { VoiceLangToggle } from './VoiceLangToggle';
import { MathText } from './MathText';
import { GeometryFigure } from './GeometryFigure';
import { GEOMETRY_FIGURES } from '../data/geometryFigures';
import { getTopicGeometryFigures } from '../utils/geometryMatcher';
import { sortTopics } from '../utils/curriculumFilters';

interface TopicExplorerPanelProps {
  topics: MathTopic[];
  selectedTopicId: string;
  completedProblemIds: string[];
  onSelectTopic: (topicId: string) => void;
  onLoadSolutions: (solutions: MathSolution[], startIndex?: number, sourceLabel?: string | null) => void;
  onGoToPractice: () => void;
}

const CATEGORIES: Array<'All' | TopicCategory> = [
  'All',
  'Arithmetic',
  'Commercial Math',
  'Algebra',
  'Geometry & Trig',
  'Statistics & Calculus',
];

function theoryQuestionToBoardSolution(
  topic: MathTopic,
  item: TheoreticalQuestion,
  index: number,
): MathSolution {
  return {
    questionNumber: `Theory Q${index + 1}`,
    kind: 'topic',
    topic: topic.title,
    definition: formatBookStyleWriting(item.question),
    explanation: formatBookStyleWriting(item.answer),
    ...(item.formula ? { keyFormula: formatBookStyleWriting(item.formula) } : {}),
    question: formatBookStyleWriting(item.question),
    steps: [
      {
        lhs: 'Question',
        op: ':',
        rhs: formatBookStyleWriting(item.question),
        note: 'Read the concept carefully',
      },
      ...(item.formula
        ? [
            {
              lhs: 'Formula',
              op: ':',
              rhs: formatBookStyleWriting(item.formula),
              note: 'Key rule to remember',
            },
          ]
        : []),
      {
        lhs: 'Answer',
        op: ':',
        rhs: formatBookStyleWriting(item.answer),
        note: 'Clear explanation in simple words',
      },
    ],
    answer: item.formula
      ? formatBookStyleWriting(item.formula)
      : formatBookStyleWriting(item.answer),
  };
}

export function TopicExplorerPanel({
  topics,
  selectedTopicId,
  completedProblemIds,
  onSelectTopic,
  onLoadSolutions,
  onGoToPractice,
}: TopicExplorerPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | TopicCategory>('All');
  const [showAllTopics, setShowAllTopics] = useState(false);
  const narration = useSpeechNarration();
  const [urduExplainers, setUrduExplainers] = useState<
    Record<string, { definitionUr: string; explanationUr: string; loading?: boolean }>
  >({});
  const requestedTopicIdsRef = useRef<Set<string>>(new Set());

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = topics.filter((topic) => {
      const matchesCat = selectedCategory === 'All' || topic.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const theory = getTopicTheory(topic);
      const inMeta =
        topic.title.toLowerCase().includes(q) ||
        topic.summary.toLowerCase().includes(q) ||
        topic.category.toLowerCase().includes(q) ||
        topic.gradeBand.toLowerCase().includes(q);
      if (inMeta) return true;
      const inFormulas = theory.formulas.some(
        (f) =>
          f.label.toLowerCase().includes(q) ||
          f.expression.toLowerCase().includes(q) ||
          f.whenToUse.toLowerCase().includes(q),
      );
      if (inFormulas) return true;
      return theory.questions.some(
        (tq) =>
          tq.question.toLowerCase().includes(q) ||
          tq.answer.toLowerCase().includes(q) ||
          (tq.formula || '').toLowerCase().includes(q),
      );
    });
    return sortTopics(matched, 'class');
  }, [topics, searchQuery, selectedCategory]);

  const showTopicList =
    showAllTopics || searchQuery.trim().length > 0 || selectedCategory !== 'All';

  const groupedFilteredTopics = useMemo(() => {
    const order = CATEGORIES.filter((cat): cat is TopicCategory => cat !== 'All');
    return order
      .map((cat) => ({
        category: cat,
        items: filteredTopics.filter((t) => t.category === cat),
      }))
      .filter((group) => group.items.length > 0);
  }, [filteredTopics]);

  const activeTopic =
    filteredTopics.find((t) => t.id === selectedTopicId) || filteredTopics[0] || null;

  const activeTheory = useMemo(
    () => (activeTopic ? getTopicTheory(activeTopic) : null),
    [activeTopic],
  );

  // Fetch simple Urdu explainer for the currently viewed topic (local per-session state only)
  useEffect(() => {
    if (!activeTopic) return;
    const topicId = activeTopic.id;
    if (requestedTopicIdsRef.current.has(topicId)) return;
    requestedTopicIdsRef.current.add(topicId);

    let cancelled = false;
    setUrduExplainers((prev) => ({
      ...prev,
      [topicId]: { definitionUr: '', explanationUr: '', loading: true },
    }));

    fetch('/api/translate-explainer-ur', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: activeTopic.title,
        definition: activeTopic.coreIdea,
        explanation: activeTopic.summary,
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Translation unavailable');
        return (await res.json()) as { definitionUr?: string; explanationUr?: string };
      })
      .then((data) => {
        if (cancelled) return;
        setUrduExplainers((prev) => ({
          ...prev,
          [topicId]: {
            definitionUr: (data.definitionUr || '').trim(),
            explanationUr: (data.explanationUr || '').trim(),
            loading: false,
          },
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setUrduExplainers((prev) => ({
          ...prev,
          [topicId]: { definitionUr: '', explanationUr: '', loading: false },
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [activeTopic]);

  const activeUrdu = activeTopic ? urduExplainers[activeTopic.id] : undefined;

  const activeProgress = activeTopic
    ? computeTopicProgress(activeTopic.practiceProblems, completedProblemIds)
    : { completed: 0, total: 0, percent: 0 };

  const overallProgress = computeTopicProgress(
    topics.flatMap((t) => t.practiceProblems),
    completedProblemIds,
  );

  return (
    <div className="space-y-5">
      {/* Search & Category Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-700">{topics.length} topics</span>
          <span className="tabular-nums font-medium">
            {overallProgress.completed}/{overallProgress.total} mastered ({overallProgress.percent}%)
          </span>
        </div>
        <div
          className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"
          role="progressbar"
          aria-valuenow={overallProgress.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall math curriculum mastery"
        >
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${overallProgress.percent}%` }}
          />
        </div>
        <div>
          <label htmlFor="topic-search" className="sr-only">
            Search mathematics topics, formulas, or theoretical questions
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="topic-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics, formulas, or theory Q&A..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by math branch">
          <button
            type="button"
            aria-pressed={showAllTopics}
            data-testid="toggle-all-topics-btn"
            onClick={() => setShowAllTopics((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
              showAllTopics
                ? 'bg-[#185abd] text-white'
                : 'bg-blue-50 text-[#185abd] hover:bg-blue-100'
            }`}
          >
            <List className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Topics</span>
          </button>
          {CATEGORIES.filter((cat) => cat !== 'All').map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  const nextCat = active ? 'All' : cat;
                  setSelectedCategory(nextCat);
                  if (nextCat !== 'All') {
                    const firstInCat = sortTopics(
                      topics.filter((t) => t.category === nextCat),
                      'class',
                    )[0];
                    if (firstInCat && !topics.some((t) => t.id === selectedTopicId && t.category === nextCat)) {
                      onSelectTopic(firstInCat.id);
                    }
                  }
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Topic List — strictly separated by math branch so topics never mix */}
        {showTopicList && (
          <div
            data-testid="topic-list"
            className="max-h-72 overflow-y-auto border-t border-slate-100 pt-2 space-y-3"
          >
            {groupedFilteredTopics.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No matching topics found. Try clearing your search.
              </p>
            ) : (
              groupedFilteredTopics.map((group) => (
                <div
                  key={group.category}
                  data-testid={`topic-group-${group.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  className="space-y-1"
                >
                  <div className="sticky top-0 z-10 bg-slate-100/95 backdrop-blur px-2.5 py-1 rounded-md text-[10.5px] font-bold uppercase tracking-wider text-slate-600 flex items-center justify-between">
                    <span>{group.category}</span>
                    <span className="tabular-nums">{group.items.length}</span>
                  </div>
                  <div className="divide-y divide-slate-100 space-y-0.5">
                    {group.items.map((topic) => {
                      const isSelected = activeTopic?.id === topic.id;
                      const prog = computeTopicProgress(topic.practiceProblems, completedProblemIds);
                      const theory = getTopicTheory(topic);
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'bg-blue-50 text-blue-950 ring-1 ring-blue-200'
                              : 'hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{topic.title}</div>
                            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span>{topic.gradeBand}</span>
                              <span aria-hidden="true">·</span>
                              <span>{theory.formulas.length} formulas</span>
                              <span aria-hidden="true">·</span>
                              <span>{theory.questions.length} theory Q&amp;A</span>
                            </div>
                          </div>
                          <div className="text-xs font-medium text-slate-600 tabular-nums shrink-0">
                            {prog.completed}/{prog.total}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Clear Concept Explanation Card — strictly one topic at a time */}
      {!activeTopic || !activeTheory ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">No topic matches this filter</p>
          <p className="text-xs text-slate-500">
            Clear your search or choose another branch to view a topic’s own formulas and theory questions.
          </p>
        </div>
      ) : (
      <article
        key={activeTopic.id}
        data-testid="active-topic-card"
        data-topic-id={activeTopic.id}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-5"
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-[#185abd]">{activeTopic.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeTopic.gradeBand}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activeProgress.completed} of {activeProgress.total} practice solved
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <VoiceLangToggle
                voiceLang={narration.voiceLang}
                onChange={narration.setVoiceLang}
                testId="explorer-voice-lang-selector"
                compact
              />
              {narration.supported && (
                <button
                  type="button"
                  data-testid="explorer-listen-btn"
                  onClick={() => {
                    const targetKey = `explorer-${activeTopic.id}`;
                    if (narration.activeTargetKey === targetKey && narration.isSpeaking) {
                      narration.stop();
                      return;
                    }
                    if (narration.voiceLang === 'ur') {
                      const urText = [
                        activeUrdu?.definitionUr,
                        activeUrdu?.explanationUr,
                      ]
                        .filter(Boolean)
                        .join('۔ ');
                      const speakUr = urText
                        ? mathTextToSpeechUr(urText)
                        : mathTextToSpeechUr(`${activeTopic.title}۔ ${activeTopic.coreIdea}`);
                      narration.speakText(speakUr, targetKey, 'ur');
                    } else {
                      narration.speakText(
                        `${activeTopic.title}. ${mathTextToSpeech(activeTopic.coreIdea)}`,
                        targetKey,
                        'en',
                      );
                    }
                  }}
                  className={`h-7 px-2.5 rounded border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    narration.activeTargetKey === `explorer-${activeTopic.id}` && narration.isSpeaking
                      ? 'bg-rose-600 text-white border-rose-700'
                      : 'bg-white hover:bg-blue-50 text-[#0f4799] border-blue-200'
                  }`}
                >
                  {narration.activeTargetKey === `explorer-${activeTopic.id}` && narration.isSpeaking ? (
                    <>
                      <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                      {narration.voiceLang === 'ur' ? (
                        <span lang="ur" className="font-urdu-inline">
                          سنیں
                        </span>
                      ) : (
                        <span>Listen</span>
                      )}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 text-balance">
            {activeTopic.title}
          </h2>
          <p className="font-serif text-[14px] text-slate-800 leading-relaxed">
            <MathText text={formatBookStyleWriting(activeTopic.coreIdea)} />
          </p>
          {(activeUrdu?.loading || activeUrdu?.definitionUr || activeUrdu?.explanationUr) && (
            <div
              data-testid="explorer-urdu-explainer"
              dir="rtl"
              lang="ur"
              className="font-urdu rounded-lg bg-emerald-50/80 border border-emerald-200 px-3.5 py-2.5 space-y-1.5 text-slate-900"
            >
              {activeUrdu.loading ? (
                <p className="text-xs text-emerald-800">اردو وضاحت لوڈ ہو رہی ہے…</p>
              ) : (
                <>
                  {activeUrdu.definitionUr && (
                    <div className="text-sm sm:text-[15px]">
                      <span className="font-bold text-emerald-900">اردو وضاحت: </span>
                      <span>{activeUrdu.definitionUr}</span>
                    </div>
                  )}
                  {activeUrdu.explanationUr && (
                    <div className="text-sm sm:text-[15px]">
                      <span className="font-bold text-emerald-900">آسان خلاصہ: </span>
                      <span>{activeUrdu.explanationUr}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Key Geometry Figures (shown for every geometry topic) */}
        {(() => {
          const figIds = getTopicGeometryFigures(activeTopic.id);
          if (figIds.length === 0) return null;
          const entries = figIds
            .map((id) => GEOMETRY_FIGURES.find((f) => f.id === id))
            .filter((f): f is NonNullable<typeof f> => Boolean(f));
          if (entries.length === 0) return null;
          return (
            <div
              data-testid="topic-geometry-figures"
              className="space-y-2.5 pt-3 border-t border-slate-100"
            >
              <h3 className="text-sm font-semibold text-slate-900">Key Figures</h3>
              <div className="grid grid-cols-2 gap-2">
                {entries.map((fig) => (
                  <button
                    key={fig.id}
                    type="button"
                    data-testid="topic-figure-card"
                    onClick={() =>
                      onLoadSolutions(
                        [
                          {
                            ...fig.solution,
                            questionNumber: fig.title,
                          },
                        ],
                        0,
                        activeTopic.title,
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/60 p-2 transition-colors flex flex-col items-center gap-1"
                  >
                    <GeometryFigure
                      spec={{ type: fig.id, caption: fig.title }}
                      theme="whiteboard"
                      compact
                    />
                    <span className="text-[11px] font-semibold text-slate-800 text-center leading-tight">
                      {fig.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Key Rules & Formulas */}
        <div
          data-testid="topic-formulas-section"
          className="space-y-2.5 pt-3 border-t border-slate-100"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Key Rules &amp; Formulas ({activeTheory.formulas.length})
            </h3>
          </div>
          <div className="space-y-2.5">
            {activeTheory.formulas.map((f) => (
              <div
                key={`${f.label}-${f.expression}`}
                className="rounded-lg bg-[#fdfbf7] border border-[#e3dccd] px-3.5 py-2.5 space-y-1"
              >
                <div className="text-xs font-semibold text-[#0f4799]">
                  {formatBookStyleWriting(f.label)}
                </div>
                <div className="font-serif text-[14px] font-semibold text-slate-900 break-words leading-loose">
                  <MathText text={formatBookStyleWriting(f.expression)} />
                </div>
                <p className="font-serif text-xs text-slate-700 leading-relaxed">
                  <MathText text={formatBookStyleWriting(f.whenToUse)} />
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Theoretical Questions & Answers */}
        {activeTheory.questions.length > 0 && (
          <div
            data-testid="topic-theory-questions-section"
            className="space-y-2.5 pt-3 border-t border-slate-100"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#185abd]" aria-hidden="true" />
                <span>Theoretical Questions &amp; Answers ({activeTheory.questions.length})</span>
              </h3>
              <button
                type="button"
                data-testid="topic-theory-all-board-btn"
                onClick={() =>
                  onLoadSolutions(
                    activeTheory.questions.map((item, i) =>
                      theoryQuestionToBoardSolution(activeTopic, item, i),
                    ),
                    0,
                    `${activeTopic.title} — Theory Q&A`,
                  )
                }
                className="text-[11px] font-semibold text-[#185abd] hover:underline whitespace-nowrap shrink-0"
              >
                All on Board
              </button>
            </div>
            <div className="space-y-2.5">
              {activeTheory.questions.map((item, idx) => (
                <div
                  key={`${activeTopic.id}-tq-${idx}`}
                  data-testid="topic-theory-question-card"
                  className="rounded-lg border border-[#d6cfc0] bg-[#fdfbf7] px-3.5 py-3 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-serif text-[13.5px] font-bold text-slate-900 leading-snug">
                      <span className="font-sans text-[10.5px] font-bold uppercase tracking-wide text-[#0f4799] mr-1.5">
                        Q{idx + 1}.
                      </span>
                      <MathText text={formatBookStyleWriting(item.question)} />
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onLoadSolutions(
                          activeTheory.questions.map((q, i) =>
                            theoryQuestionToBoardSolution(activeTopic, q, i),
                          ),
                          idx,
                          `${activeTopic.title} — Theory Q&A`,
                        )
                      }
                      className="text-[10.5px] font-semibold text-[#185abd] hover:underline shrink-0 whitespace-nowrap"
                    >
                      Board
                    </button>
                  </div>
                  <p className="font-serif text-[13px] text-[#14532d] font-medium leading-relaxed">
                    <strong className="font-sans text-[10.5px] font-bold uppercase tracking-wide text-[#14532d] mr-1">
                      Ans:
                    </strong>
                    <MathText text={formatBookStyleWriting(item.answer)} />
                  </p>
                  {item.formula && (
                    <div className="rounded-sm bg-[#f7f3ea] border border-[#e3dccd] px-2.5 py-1.5 font-serif text-[13px] font-semibold text-[#0f4799]">
                      <span className="font-sans text-[10px] font-bold uppercase tracking-wide text-slate-500 mr-1.5">
                        Formula:
                      </span>
                      <MathText text={formatBookStyleWriting(item.formula)} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Common Mistakes */}
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Watch Out For</h3>
          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 list-disc pl-4">
            {activeTopic.commonMistakes.map((mistake) => (
              <li key={mistake} className="leading-relaxed">
                <MathText text={formatBookStyleWriting(mistake)} />
              </li>
            ))}
          </ul>
        </div>

        {/* Worked Examples & Practice CTA */}
        <div className="space-y-2.5 pt-3 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Worked Examples on Board</h3>
          <div className="space-y-2">
            {activeTopic.workedExamples.map((ex, idx) => (
              <button
                key={`${activeTopic.id}-ex-${idx}`}
                type="button"
                onClick={() =>
                  onLoadSolutions(
                    activeTopic.workedExamples.map((e, i) => ({
                      ...e,
                      questionNumber: e.questionNumber || `Example ${i + 1}`,
                    })),
                    idx,
                    activeTopic.title,
                  )
                }
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 font-medium">
                    Example {idx + 1} · {activeTopic.title}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 truncate leading-relaxed">
                    <MathText text={formatBookStyleWriting(ex.question)} />
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 shrink-0 whitespace-nowrap">
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show on Board</span>
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onGoToPractice}
            className="w-full mt-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Practice {activeTopic.title}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </article>
      )}
    </div>
  );
}
