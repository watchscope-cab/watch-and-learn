export type BoardTheme = 'whiteboard' | 'chalkboard';
export type BoardPattern = 'plain' | 'grid' | 'lined';
export type BoardFontSize = 'sm' | 'md' | 'lg';
export type WorkspaceTab = 'home' | 'topics' | 'practice' | 'solver' | 'figures' | 'classroom' | 'reader';

export type GeometryFigureCategory =
  | '2D Shapes'
  | 'Circles & Arcs'
  | '3D Solids'
  | 'Angles & Lines'
  | 'Coordinate';

export type GeometryFigureType =
  | 'triangle'
  | 'right-triangle'
  | 'equilateral-triangle'
  | 'isosceles-triangle'
  | 'rectangle'
  | 'square'
  | 'parallelogram'
  | 'trapezoid'
  | 'rhombus'
  | 'pentagon'
  | 'hexagon'
  | 'circle'
  | 'semicircle'
  | 'sector'
  | 'cube'
  | 'cuboid'
  | 'cylinder'
  | 'cone'
  | 'sphere'
  | 'hemisphere'
  | 'triangular-prism'
  | 'square-pyramid'
  | 'angles-types'
  | 'complementary-angles'
  | 'supplementary-angles'
  | 'parallel-transversal'
  | 'coordinate-plane'
  | 'angle-measure'
  | 'clock-angle'
  | 'compass-rose'
  | 'ruler-segment'
  | 'point-line-ray'
  | 'points-on-line'
  | 'rays-vertex'
  | 'spoked-wheel';

export interface GeometryFigureSpec {
  type: GeometryFigureType;
  caption?: string;
  labels?: Record<string, string>;
}

export type TopicCategory =
  | 'Arithmetic'
  | 'Commercial Math'
  | 'Algebra'
  | 'Geometry & Trig'
  | 'Statistics & Calculus';

export interface SolutionStep {
  lhs: string;
  op: string;
  rhs: string;
  note: string;
  noteUr?: string;
}

export interface MathSolution {
  exercise?: string;
  questionNumber?: string;
  kind?: 'problem' | 'topic';
  topic: string;
  definition?: string;
  explanation?: string;
  definitionUr?: string;
  explanationUr?: string;
  keyFormula?: string;
  diagram?: GeometryFigureSpec;
  question: string;
  steps: SolutionStep[];
  answer: string;
}

export type DifficultyLevel = 'Foundation' | 'Intermediate' | 'Challenge';

export interface PracticeProblem {
  id: string;
  difficulty: DifficultyLevel;
  prompt: string;
  placeholder: string;
  acceptedAnswers: string[];
  hint: string;
  solution: MathSolution;
}

export interface FormulaItem {
  label: string;
  expression: string;
  whenToUse: string;
}

export interface MathTopic {
  id: string;
  title: string;
  category: TopicCategory;
  gradeBand: string;
  summary: string;
  coreIdea: string;
  formulas: FormulaItem[];
  commonMistakes: string[];
  workedExamples: MathSolution[];
  practiceProblems: PracticeProblem[];
}

export interface PracticeAttemptState {
  input: string;
  status: 'idle' | 'correct' | 'incorrect';
  hintOpen: boolean;
}

export interface SolverHistoryEntry {
  id: string;
  label: string;
  savedAt: string;
  problems: MathSolution[];
}

export interface BookExampleItem {
  id: string;
  label: string;
  question: string;
  solutionText: string;
  answer: string;
  chapter?: string;
  pageNumber?: number;
}

export interface BookQuestionPart {
  id: string;
  partLabel: string;
  text: string;
}

export interface BookQuestionItem {
  id: string;
  questionNumber: string;
  text: string;
  parts?: BookQuestionPart[];
}

export interface BookExerciseItem {
  id: string;
  order: number;
  chapter: string;
  exercise: string;
  pageNumber?: number;
  relatedExamples: BookExampleItem[];
  questions: BookQuestionItem[];
}

export interface BookChapterGroup {
  id: string;
  chapterKey: string;
  chapterLabel: string;
  chapterName: string;
  fullTitle: string;
  exercises: BookExerciseItem[];
  totalQuestions: number;
  totalParts: number;
  totalExamples: number;
}

export interface ExtractedBookRecord {
  id: string;
  title: string;
  fileName: string;
  classLevel: number;
  pageCount: number;
  usedOcr: boolean;
  extractedAt: string;
  chapters: string[];
  exercises: BookExerciseItem[];
  totalQuestions: number;
  totalExamples: number;
}
