import { useState, useMemo } from 'react';
import { Search, Play, ArrowRight, BookOpen } from 'lucide-react';
import type { MathSolution, MathTopic, TopicCategory } from '../types/math';
import { computeTopicProgress } from '../utils/mathEngine';
import { MathText } from './MathText';
import { GeometryFigure } from './GeometryFigure';
import { GEOMETRY_FIGURES } from '../data/geometryFigures';
import { getTopicGeometryFigures } from '../utils/geometryMatcher';
import {
  ALL_CLASS_LEVELS,
  sortTopics,
  topicMatchesClass,
  type TopicSortMode,
} from '../utils/curriculumFilters';

interface TopicExplorerPanelProps {
  topics: MathTopic[];
  selectedTopicId: string;
  completedProblemIds: string[];
  onSelectTopic: (topicId: string) => void;
  onLoadSolutions: (solutions: MathSolution[], startIndex?: number) => void;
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
  const [selectedClass, setSelectedClass] = useState<'All' | number>('All');
  const [sortMode, setSortMode] = useState<TopicSortMode>('class');

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = topics.filter((topic) => {
      const matchesCat = selectedCategory === 'All' || topic.category === selectedCategory;
      const matchesClass = topicMatchesClass(topic, selectedClass);
      const matchesQuery =
        !q ||
        topic.title.toLowerCase().includes(q) ||
        topic.summary.toLowerCase().includes(q) ||
        topic.category.toLowerCase().includes(q) ||
        topic.gradeBand.toLowerCase().includes(q);
      return matchesCat && matchesClass && matchesQuery;
    });
    return sortTopics(matched, sortMode);
  }, [topics, searchQuery, selectedCategory, selectedClass, sortMode]);

  const activeTopic =
    topics.find((t) => t.id === selectedTopicId) || filteredTopics[0] || topics[0];

  const activeProgress = computeTopicProgress(
    activeTopic.practiceProblems,
    completedProblemIds,
  );

  const overallProgress = computeTopicProgress(
    topics.flatMap((t) => t.practiceProblems),
    completedProblemIds,
  );

  return (
    <div className="space-y-5">
      {/* Search & Category Filter */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900" data-testid="topic-total-count">
            Class 1–12 · {topics.length} Topics ({filteredTopics.length} shown)
          </span>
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
            Search mathematics topics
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
              placeholder="Search topics (e.g. fractions, quadratic, calculus)..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>
        </div>

        {/* Class 1–12 Filter & Sort Toggle */}
        <div className="flex items-center gap-2">
          <label htmlFor="topic-class-filter" className="sr-only">
            Filter by class level
          </label>
          <select
            id="topic-class-filter"
            data-testid="topic-class-filter"
            value={selectedClass}
            onChange={(e) => {
              const v = e.target.value;
              setSelectedClass(v === 'All' ? 'All' : Number(v));
            }}
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Classes (Class 1–12)</option>
            {ALL_CLASS_LEVELS.map((cls) => (
              <option key={cls} value={cls}>
                Class {cls}
              </option>
            ))}
          </select>

          <div
            className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 shrink-0"
            role="group"
            aria-label="Sort topics"
          >
            <button
              type="button"
              data-testid="sort-by-class"
              onClick={() => setSortMode('class')}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                sortMode === 'class' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Class 1→12
            </button>
            <button
              type="button"
              data-testid="sort-az"
              onClick={() => setSortMode('az')}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                sortMode === 'az' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              A–Z
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by math branch">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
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

        {/* Topic List */}
        <div
          data-testid="topic-list"
          className="max-h-72 overflow-y-auto divide-y divide-slate-100 border-t border-slate-100 pt-2 space-y-0.5"
        >
          {filteredTopics.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No matching topics found. Try clearing your search.
            </p>
          ) : (
            filteredTopics.map((topic) => {
              const isSelected = topic.id === activeTopic.id;
              const prog = computeTopicProgress(topic.practiceProblems, completedProblemIds);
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
                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span>{topic.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{topic.gradeBand}</span>
                    </div>
                  </div>
                  <div className="text-xs font-medium text-slate-600 tabular-nums shrink-0">
                    {prog.completed}/{prog.total}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Clear Concept Explanation Card */}
      <article className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <span>{activeTopic.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activeTopic.gradeBand}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {activeProgress.completed} of {activeProgress.total} practice solved
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 text-balance">
            {activeTopic.title}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            <MathText text={activeTopic.coreIdea} />
          </p>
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
        <div className="space-y-2.5 pt-3 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Key Rules &amp; Formulas</h3>
          <div className="space-y-2.5">
            {activeTopic.formulas.map((f) => (
              <div
                key={f.label}
                className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 space-y-1"
              >
                <div className="text-xs font-semibold text-slate-600">{f.label}</div>
                <div className="font-math text-sm font-semibold text-slate-900 break-words leading-loose">
                  <MathText text={f.expression} />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <MathText text={f.whenToUse} />
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Common Mistakes */}
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Watch Out For</h3>
          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 list-disc pl-4">
            {activeTopic.commonMistakes.map((mistake) => (
              <li key={mistake} className="leading-relaxed">
                <MathText text={mistake} />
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
                  )
                }
                className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-500 font-medium">
                    Example {idx + 1} · {ex.topic}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 truncate leading-relaxed">
                    <MathText text={ex.question} />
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
    </div>
  );
}
