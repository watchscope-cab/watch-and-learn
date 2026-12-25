import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildBoardShareText,
  extractBoardQuery,
  formatDueDate,
  formatSubmissionState,
  getMaterialSummary,
  isClassroomUnauthorized,
  parseIsoDateInput,
} from './classroomHelpers.ts';
import { ClassroomApiError } from './classroomApi.ts';

test('formatDueDate formats date with and without time', () => {
  assert.equal(formatDueDate({ year: 2026, month: 3, day: 15 }), 'Mar 15, 2026');
  assert.equal(
    formatDueDate({ year: 2026, month: 11, day: 4 }, { hours: 14, minutes: 5 }),
    'Nov 4, 2026 · 2:05 PM',
  );
  assert.equal(
    formatDueDate({ year: 2026, month: 1, day: 9 }, { hours: 0, minutes: 30 }),
    'Jan 9, 2026 · 12:30 AM',
  );
  assert.equal(formatDueDate(undefined), null);
});

test('formatSubmissionState maps standard Classroom states', () => {
  assert.deepEqual(formatSubmissionState('TURNED_IN'), {
    label: 'Turned in',
    tone: 'blue',
  });
  assert.deepEqual(formatSubmissionState('RETURNED'), {
    label: 'Returned',
    tone: 'emerald',
  });
  assert.deepEqual(formatSubmissionState('CREATED'), {
    label: 'Assigned',
    tone: 'slate',
  });
});

test('extractBoardQuery prefers description over title', () => {
  assert.equal(
    extractBoardQuery('Homework 5', 'Solve 2x + 5 = 15'),
    'Solve 2x + 5 = 15',
  );
  assert.equal(extractBoardQuery('Find area of circle r = 7 cm', ''), 'Find area of circle r = 7 cm');
});

test('getMaterialSummary extracts Drive, Link, YouTube, and Form metadata', () => {
  assert.deepEqual(
    getMaterialSummary({
      driveFile: {
        driveFile: { title: 'Worksheet 9A.pdf', alternateLink: 'https://drive.google.com/x' },
      },
    }),
    { label: 'Worksheet 9A.pdf', url: 'https://drive.google.com/x', kind: 'Drive' },
  );
  assert.deepEqual(
    getMaterialSummary({
      link: { title: 'Reference', url: 'https://example.com' },
    }),
    { label: 'Reference', url: 'https://example.com', kind: 'Link' },
  );
  assert.equal(getMaterialSummary({}), null);
});

test('parseIsoDateInput validates YYYY-MM-DD strings', () => {
  assert.deepEqual(parseIsoDateInput('2026-05-12'), { year: 2026, month: 5, day: 12 });
  assert.equal(parseIsoDateInput('2026-13-01'), undefined);
  assert.equal(parseIsoDateInput('invalid'), undefined);
});

test('buildBoardShareText formats whiteboard solution clearly for Classroom', () => {
  const text = buildBoardShareText(
    'Linear Equation',
    'Solve 2x + 4 = 10',
    [
      { lhs: '2x', op: '=', rhs: '6', note: 'Subtract 4' },
      { lhs: 'x', op: '=', rhs: '3', note: 'Divide by 2' },
    ],
    'x = 3',
  );
  assert.match(text, /Linear Equation/);
  assert.match(text, /Problem: Solve 2x \+ 4 = 10/);
  assert.match(text, /1\. 2x = 6 \(Subtract 4\)/);
  assert.match(text, /Answer: x = 3/);
});

test('isClassroomUnauthorized detects 401 ClassroomApiError instances', () => {
  assert.equal(isClassroomUnauthorized(new ClassroomApiError('Expired', 401)), true);
  assert.equal(isClassroomUnauthorized(new ClassroomApiError('Forbidden', 403)), false);
  assert.equal(isClassroomUnauthorized(new Error('Other')), false);
});
