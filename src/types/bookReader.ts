import type { SolutionStep } from './math';

export type BookQuestionType =
  | 'exercise'
  | 'mcq'
  | 'fill_blank'
  | 'true_false'
  | 'short'
  | 'long'
  | 'word_problem'
  | 'numerical'
  | 'practical';

export type DetectedSourceType = 'pdf' | 'word' | 'image' | 'photo' | 'other';

export interface ReaderQuestionPart {
  id: string;
  label: string;
  text: string;
  answer?: string;
  steps?: SolutionStep[];
  unclear?: boolean;
}

export interface ReaderQuestion {
  id: string;
  number: string;
  type: BookQuestionType;
  statement: string;
  parts: ReaderQuestionPart[];
  options?: string[];
  answer?: string;
  steps?: SolutionStep[];
  pageRef?: number;
  diagramNote?: string;
  unclear?: boolean;
}

export interface ReaderExample {
  id: string;
  label: string;
  statement: string;
  solution?: string;
  answer?: string;
  pageRef?: number;
  diagramNote?: string;
  unclear?: boolean;
}

export interface ReaderExercise {
  id: string;
  title: string;
  number: string;
  pageRef?: number;
  questions: ReaderQuestion[];
}

export interface ReaderChapter {
  id: string;
  chapterNumber: string;
  title: string;
  pageRange?: string;
  examples: ReaderExample[];
  exercises: ReaderExercise[];
}

export interface ExtractedReaderBook {
  id: string;
  bookName: string;
  subject: string;
  classLevel: number;
  curriculum: string;
  pageCount: number;
  sourceFiles: string[];
  usedAi: boolean;
  usedOcr: boolean;
  extractedAt: string;
  warnings: string[];
  chapters: ReaderChapter[];
}

export interface BookReaderAttachmentPayload {
  base64: string;
  mimeType: string;
  fileName: string;
  pageNumber?: number;
}
