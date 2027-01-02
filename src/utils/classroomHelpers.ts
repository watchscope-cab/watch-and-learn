import type {
  ClassroomDate,
  ClassroomMaterial,
  ClassroomTimeOfDay,
} from './classroomApi';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDueDate(
  dueDate?: ClassroomDate,
  dueTime?: ClassroomTimeOfDay,
): string | null {
  if (!dueDate || !dueDate.year || !dueDate.month || !dueDate.day) {
    return null;
  }
  const monthLabel = MONTHS[dueDate.month - 1] || String(dueDate.month);
  const base = `${monthLabel} ${dueDate.day}, ${dueDate.year}`;
  if (dueTime && typeof dueTime.hours === 'number') {
    const mins = typeof dueTime.minutes === 'number' ? dueTime.minutes : 0;
    const period = dueTime.hours >= 12 ? 'PM' : 'AM';
    const hour12 = dueTime.hours % 12 || 12;
    const minStr = String(mins).padStart(2, '0');
    return `${base} · ${hour12}:${minStr} ${period}`;
  }
  return base;
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatSubmissionState(state?: string): {
  label: string;
  tone: 'emerald' | 'blue' | 'slate';
} {
  switch (state) {
    case 'TURNED_IN':
      return { label: 'Turned in', tone: 'blue' };
    case 'RETURNED':
      return { label: 'Returned', tone: 'emerald' };
    case 'RECLAIMED_BY_STUDENT':
      return { label: 'Reclaimed', tone: 'slate' };
    case 'CREATED':
    case 'NEW':
      return { label: 'Assigned', tone: 'slate' };
    default:
      return { label: state ? state.replace(/_/g, ' ') : 'Pending', tone: 'slate' };
  }
}

export function extractBoardQuery(title?: string, description?: string): string {
  const cleanDesc = (description || '').trim();
  const cleanTitle = (title || '').trim();
  if (cleanDesc) return cleanDesc;
  return cleanTitle;
}

export function getMaterialSummary(
  material: ClassroomMaterial,
): { label: string; url: string | null; kind: 'Drive' | 'YouTube' | 'Link' | 'Form' } | null {
  if (material.driveFile?.driveFile) {
    return {
      label: material.driveFile.driveFile.title || 'Google Drive file',
      url: material.driveFile.driveFile.alternateLink || null,
      kind: 'Drive',
    };
  }
  if (material.youtubeVideo) {
    return {
      label: material.youtubeVideo.title || 'YouTube video',
      url: material.youtubeVideo.alternateLink || null,
      kind: 'YouTube',
    };
  }
  if (material.link) {
    return {
      label: material.link.title || material.link.url || 'Link',
      url: material.link.url || null,
      kind: 'Link',
    };
  }
  if (material.form) {
    return {
      label: material.form.title || 'Google Form',
      url: material.form.formUrl || null,
      kind: 'Form',
    };
  }
  return null;
}

export function parseIsoDateInput(value: string): ClassroomDate | undefined {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  return { year, month, day };
}

export function buildBoardShareText(
  title: string,
  question: string,
  steps: { lhs: string; op: string; rhs: string; note: string; noteUr?: string }[],
  answer: string,
): string {
  const lines: string[] = [];
  if (title.trim()) lines.push(title.trim());
  if (question.trim()) lines.push(`Problem: ${question.trim()}`);
  if (steps.length > 0) {
    lines.push('Steps:');
    steps.forEach((s, i) => {
      const expr = [s.lhs, s.op, s.rhs].filter(Boolean).join(' ').trim();
      const noteText = [s.note, s.noteUr && s.noteUr !== s.note ? s.noteUr : ''].filter(Boolean).join(' | ');
      lines.push(`${i + 1}. ${expr}${noteText ? ` (${noteText})` : ''}`);
    });
  }
  if (answer.trim()) lines.push(`Answer: ${answer.trim()}`);
  return lines.join('\n');
}

export function isClassroomUnauthorized(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'isUnauthorized' in err &&
    Boolean((err as { isUnauthorized?: unknown }).isUnauthorized)
  );
}
