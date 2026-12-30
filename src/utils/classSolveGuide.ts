export const MIN_CLASS_LEVEL = 1;
export const MAX_CLASS_LEVEL = 12;

export function normalizeSelectedClassLevel(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= MIN_CLASS_LEVEL && value <= MAX_CLASS_LEVEL) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const match = value.trim().match(/^(?:class\s*)?(\d{1,2})$/i);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed >= MIN_CLASS_LEVEL && parsed <= MAX_CLASS_LEVEL) {
        return parsed;
      }
    }
  }
  return null;
}

export function isValidSelectedClass(value: unknown): value is number {
  return normalizeSelectedClassLevel(value) !== null;
}

export function buildClassSolveInstruction(classLevel: number): string {
  const valid = normalizeSelectedClassLevel(classLevel);
  if (!valid) return '';

  if (valid <= 3) {
    return `TARGET CLASS: Class ${valid} (Early Primary). Use very short, gentle sentences and simple everyday words. Show counting, place value, basic addition/subtraction/multiplication/division, and elementary shapes step-by-step without algebra variables or advanced formulas.`;
  }
  if (valid <= 5) {
    return `TARGET CLASS: Class ${valid} (Primary). Solve strictly at Class ${valid} textbook level using simple words and clear line-by-line arithmetic, factors/HCF/LCM, fractions, decimals, basic percentages, unitary method, and simple perimeter/area. Avoid high-school algebra unless the question explicitly asks for it.`;
  }
  if (valid <= 8) {
    return `TARGET CLASS: Class ${valid} (Middle School). Solve strictly at Class ${valid} textbook level with clean step-by-step working for integers, ratios, proportions, percentages, commercial math, basic algebra, linear equations, and middle-school geometry. Keep notes simple and clear for a Class ${valid} student.`;
  }
  if (valid <= 10) {
    return `TARGET CLASS: Class ${valid} (Matric / Secondary). Solve strictly at Class ${valid} board-exam textbook level using proper standard formulas, algebraic factorization, quadratics, logarithms, matrices, theorems, trigonometry, and geometry proofs with neat downward steps suitable for full exam marks.`;
  }
  return `TARGET CLASS: Class ${valid} (Intermediate / Higher Secondary). Solve strictly at Class ${valid} textbook and board-exam level with accurate notation, clear intermediate steps, justifications, and exact simplified/radical/symbolic answers suitable for Class ${valid} exams (functions, vectors, complex numbers, matrices, sequences, limits, calculus, conics, probability).`;
}

export function buildClassScopedCacheKey(query: string, classLevel?: number | null): string {
  const base = (query || '').trim().replace(/\s+/g, ' ').toLowerCase();
  if (!base) return '';
  const valid = normalizeSelectedClassLevel(classLevel);
  return valid ? `class:${valid}::${base}` : base;
}
