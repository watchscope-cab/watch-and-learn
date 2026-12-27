import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  GEOMETRY_FIGURE_CATEGORIES,
  GEOMETRY_FIGURES,
  type GeometryFigureEntry,
} from '../data/geometryFigures';
import type { GeometryFigureCategory, MathSolution } from '../types/math';
import { GeometryFigure } from './GeometryFigure';
import { MathText } from './MathText';

interface GeometryFiguresPanelProps {
  onLoadFigure: (solution: MathSolution) => void;
}

export function GeometryFiguresPanel({ onLoadFigure }: GeometryFiguresPanelProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | GeometryFigureCategory>('All');
  const [activeId, setActiveId] = useState<string>(GEOMETRY_FIGURES[1].id);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GEOMETRY_FIGURES.filter((fig) => {
      if (category !== 'All' && fig.category !== category) return false;
      if (!q) return true;
      return (
        fig.title.toLowerCase().includes(q) ||
        fig.category.toLowerCase().includes(q) ||
        fig.shortFormula.toLowerCase().includes(q) ||
        fig.aliases.some((a) => a.includes(q))
      );
    });
  }, [search, category]);

  const handlePick = (fig: GeometryFigureEntry) => {
    setActiveId(fig.id);
    onLoadFigure({
      ...fig.solution,
      questionNumber: fig.title,
    });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900">
            Geometry Figures ({GEOMETRY_FIGURES.length})
          </h2>
          <span className="text-xs text-slate-500">Tap any shape</span>
        </div>
        <p className="text-xs text-slate-600">
          Labeled textbook diagrams for 2D shapes, circles, 3D solids, angles, and coordinate graphs.
        </p>
      </div>

      <div className="relative">
        <Search
          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <label htmlFor="geometry-figure-search" className="sr-only">
          Search geometry figures
        </label>
        <input
          id="geometry-figure-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search figures (e.g. cylinder, cone, rhombus)..."
          className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter geometry figures">
        {GEOMETRY_FIGURE_CATEGORIES.map((cat) => {
          const isSelected = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5 lg:max-h-[540px] lg:overflow-y-auto pr-0.5">
        {filtered.length === 0 ? (
          <div className="col-span-2 text-center text-sm text-slate-500 py-8">
            No matching geometry figures found.
          </div>
        ) : (
          filtered.map((fig) => {
            const isActive = activeId === fig.id;
            return (
              <button
                key={fig.id}
                type="button"
                data-testid="geometry-figure-card"
                onClick={() => handlePick(fig)}
                className={`text-left rounded-lg border p-2.5 transition-colors flex flex-col items-center gap-1.5 ${
                  isActive
                    ? 'border-blue-600 bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <GeometryFigure
                  spec={{ type: fig.id, caption: fig.title }}
                  theme="whiteboard"
                  compact
                />
                <div className="w-full min-w-0 text-center space-y-0.5">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {fig.title}
                  </div>
                  <div className="text-[11px] font-math text-slate-600 break-words leading-loose py-0.5">
                    <MathText text={fig.shortFormula} />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
