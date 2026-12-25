import type { MathTopic } from '../types/math';
import { PRIMARY_MATH_TOPICS } from './curriculumPrimary.ts';
import { MIDDLE_MATH_TOPICS } from './curriculumMiddle.ts';
import { SECONDARY_MATH_TOPICS } from './curriculumSecondary.ts';
import { SENIOR_MATH_TOPICS } from './curriculumSenior.ts';

export const MATH_TOPICS: MathTopic[] = [
  {
    id: 'bodmas',
    title: 'BODMAS & Order of Operations',
    category: 'Arithmetic',
    gradeBand: 'Class 5–7',
    summary: 'Follow a strict priority order so every multi-step arithmetic expression yields one exact answer.',
    coreIdea:
      'When an expression mixes brackets, exponents, division, multiplication, addition, and subtraction, always evaluate inside Brackets first, then Orders (powers/roots), then Division and Multiplication left-to-right, and finally Addition and Subtraction left-to-right.',
    formulas: [
      {
        label: 'B · O · DM · AS',
        expression: 'Brackets → Orders → Division/Multiplication (L→R) → Addition/Subtraction (L→R)',
        whenToUse: 'Whenever an expression contains two or more different operations.',
      },
      {
        label: 'Left-to-Right Tie-Breaker',
        expression: '18 ÷ 3 × 2 = (18 ÷ 3) × 2 = 12',
        whenToUse: 'Division and multiplication share equal priority; solve whichever appears first on the left.',
      },
    ],
    commonMistakes: [
      'Adding before multiplying (e.g. computing 2 + 3 × 4 as 20 instead of 14).',
      'Always doing division before multiplication even when multiplication appears to the left.',
    ],
    workedExamples: [
      {
        topic: 'BODMAS / Order of Operations',
        question: '24 + 12 ÷ 3 × 2 - 4',
        steps: [
          { lhs: '', op: '', rhs: '24 + 12 ÷ 3 × 2 - 4', note: 'Write the given expression' },
          { lhs: '', op: '=', rhs: '24 + 4 × 2 - 4', note: 'Divide first: 12 ÷ 3 = 4' },
          { lhs: '', op: '=', rhs: '24 + 8 - 4', note: 'Multiply next: 4 × 2 = 8' },
          { lhs: '', op: '=', rhs: '32 - 4', note: 'Add left-to-right: 24 + 8 = 32' },
          { lhs: '', op: '=', rhs: '28', note: 'Subtract: 32 - 4 = 28' },
        ],
        answer: '28',
      },
      {
        topic: 'BODMAS with Brackets',
        question: '5 × (8 + 4) - 18 ÷ 3',
        steps: [
          { lhs: '', op: '', rhs: '5 × (8 + 4) - 18 ÷ 3', note: 'Write the given expression' },
          { lhs: '', op: '=', rhs: '5 × 12 - 18 ÷ 3', note: 'Evaluate inside brackets: 8 + 4 = 12' },
          { lhs: '', op: '=', rhs: '60 - 6', note: 'Multiply and divide: 5×12 = 60, 18÷3 = 6' },
          { lhs: '', op: '=', rhs: '54', note: 'Subtract: 60 - 6 = 54' },
        ],
        answer: '54',
      },
    ],
    practiceProblems: [
      {
        id: 'bodmas-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: 15 + 6 × 3 - 4',
        placeholder: 'e.g. 29',
        acceptedAnswers: ['29'],
        hint: 'Multiply 6 × 3 before adding 15 or subtracting 4.',
        solution: {
          topic: 'BODMAS Practice 1',
          question: '15 + 6 × 3 - 4',
          steps: [
            { lhs: '', op: '', rhs: '15 + 6 × 3 - 4', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '15 + 18 - 4', note: 'Multiply first: 6 × 3 = 18' },
            { lhs: '', op: '=', rhs: '33 - 4', note: 'Add: 15 + 18 = 33' },
            { lhs: '', op: '=', rhs: '29', note: 'Subtract: 33 - 4 = 29' },
          ],
          answer: '29',
        },
      },
      {
        id: 'bodmas-2',
        difficulty: 'Intermediate',
        prompt: 'Evaluate: 36 ÷ (4 + 2) + 5 × 2',
        placeholder: 'e.g. 16',
        acceptedAnswers: ['16'],
        hint: 'Start inside the parentheses (4 + 2), then divide and multiply before adding.',
        solution: {
          topic: 'BODMAS Practice 2',
          question: '36 ÷ (4 + 2) + 5 × 2',
          steps: [
            { lhs: '', op: '', rhs: '36 ÷ (4 + 2) + 5 × 2', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '36 ÷ 6 + 5 × 2', note: 'Brackets first: 4 + 2 = 6' },
            { lhs: '', op: '=', rhs: '6 + 10', note: 'Divide (36÷6 = 6) and multiply (5×2 = 10)' },
            { lhs: '', op: '=', rhs: '16', note: 'Add: 6 + 10 = 16' },
          ],
          answer: '16',
        },
      },
      {
        id: 'bodmas-3',
        difficulty: 'Challenge',
        prompt: 'Evaluate: 48 ÷ 4 × 2 + (3² - 5)',
        placeholder: 'e.g. 28',
        acceptedAnswers: ['28'],
        hint: 'Solve (3² - 5) first, and remember 48 ÷ 4 × 2 goes left to right!',
        solution: {
          topic: 'BODMAS Practice 3',
          question: '48 ÷ 4 × 2 + (3² - 5)',
          steps: [
            { lhs: '', op: '', rhs: '48 ÷ 4 × 2 + (3² - 5)', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '48 ÷ 4 × 2 + (9 - 5)', note: 'Order inside brackets: 3² = 9' },
            { lhs: '', op: '=', rhs: '48 ÷ 4 × 2 + 4', note: 'Finish brackets: 9 - 5 = 4' },
            { lhs: '', op: '=', rhs: '12 × 2 + 4', note: 'Left-to-right divide: 48 ÷ 4 = 12' },
            { lhs: '', op: '=', rhs: '24 + 4 = 28', note: 'Multiply then add' },
          ],
          answer: '28',
        },
      },
    ],
  },
  {
    id: 'fractions',
    title: 'Fractions & Mixed Numbers',
    category: 'Arithmetic',
    gradeBand: 'Class 5–7',
    summary: 'Add, subtract, multiply, and divide fractions cleanly using LCM and reciprocals.',
    coreIdea:
      'To add or subtract fractions, match their denominators using the Least Common Multiple (LCM). To multiply, multiply numerators together and denominators together. To divide, keep the first fraction and multiply by the reciprocal of the second.',
    formulas: [
      {
        label: 'Addition / Subtraction',
        expression: 'a/b + c/d = (ad + bc) / (bd)',
        whenToUse: 'Use the LCM of b and d to keep numbers as small as possible.',
      },
      {
        label: 'Multiplication & Division',
        expression: '(a/b) ÷ (c/d) = (a/b) × (d/c)',
        whenToUse: 'Flip the second fraction (reciprocal) and multiply straight across.',
      },
    ],
    commonMistakes: [
      'Adding denominators directly (e.g. writing 1/2 + 1/3 = 2/5 instead of 5/6).',
      'Forgetting to convert mixed numbers to improper fractions before multiplying or dividing.',
    ],
    workedExamples: [
      {
        topic: 'Addition of Fractions',
        question: '2/3 + 3/4',
        steps: [
          { lhs: '', op: '', rhs: '2/3 + 3/4', note: 'Given unlike fractions' },
          { lhs: '', op: '=', rhs: '(2×4)/(3×4) + (3×3)/(4×3)', note: 'LCM of 3 and 4 is 12' },
          { lhs: '', op: '=', rhs: '8/12 + 9/12', note: 'Convert to equivalent fractions' },
          { lhs: '', op: '=', rhs: '(8 + 9) / 12', note: 'Add numerators over common denominator' },
          { lhs: '', op: '=', rhs: '17/12 = 1 5/12', note: 'Write as improper fraction or mixed number' },
        ],
        answer: '17/12 (or 1 5/12)',
      },
      {
        topic: 'Division of Fractions',
        question: '3/5 ÷ 9/10',
        steps: [
          { lhs: '', op: '', rhs: '3/5 ÷ 9/10', note: 'Given division' },
          { lhs: '', op: '=', rhs: '3/5 × 10/9', note: 'Multiply by reciprocal of 9/10' },
          { lhs: '', op: '=', rhs: '30 / 45', note: 'Multiply numerators and denominators' },
          { lhs: '', op: '=', rhs: '2/3', note: 'Divide top and bottom by HCF (15)' },
        ],
        answer: '2/3',
      },
    ],
    practiceProblems: [
      {
        id: 'frac-1',
        difficulty: 'Foundation',
        prompt: 'Add and simplify: 1/4 + 2/5',
        placeholder: 'e.g. 13/20',
        acceptedAnswers: ['13/20', '0.65'],
        hint: 'Find the LCM of 4 and 5, which is 20.',
        solution: {
          topic: 'Fractions Practice 1',
          question: '1/4 + 2/5',
          steps: [
            { lhs: '', op: '', rhs: '1/4 + 2/5', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '5/20 + 8/20', note: 'Convert to denominator 20 (LCM of 4 and 5)' },
            { lhs: '', op: '=', rhs: '13/20', note: 'Add numerators: 5 + 8 = 13' },
          ],
          answer: '13/20',
        },
      },
      {
        id: 'frac-2',
        difficulty: 'Intermediate',
        prompt: 'Subtract: 5/6 - 1/4',
        placeholder: 'e.g. 7/12',
        acceptedAnswers: ['7/12'],
        hint: 'The LCM of 6 and 4 is 12.',
        solution: {
          topic: 'Fractions Practice 2',
          question: '5/6 - 1/4',
          steps: [
            { lhs: '', op: '', rhs: '5/6 - 1/4', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '10/12 - 3/12', note: 'LCM of 6 and 4 is 12' },
            { lhs: '', op: '=', rhs: '7/12', note: 'Subtract numerators: 10 - 3 = 7' },
          ],
          answer: '7/12',
        },
      },
      {
        id: 'frac-3',
        difficulty: 'Challenge',
        prompt: 'Divide and simplify: 1 1/2 ÷ 3/4',
        placeholder: 'e.g. 2',
        acceptedAnswers: ['2'],
        hint: 'Convert 1 1/2 into the improper fraction 3/2 first.',
        solution: {
          topic: 'Fractions Practice 3',
          question: '1 1/2 ÷ 3/4',
          steps: [
            { lhs: '', op: '', rhs: '1 1/2 ÷ 3/4', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '3/2 ÷ 3/4', note: 'Convert mixed number: 1 1/2 = 3/2' },
            { lhs: '', op: '=', rhs: '3/2 × 4/3', note: 'Multiply by reciprocal of 3/4' },
            { lhs: '', op: '=', rhs: '12/6 = 2', note: 'Simplify 12 ÷ 6 = 2' },
          ],
          answer: '2',
        },
      },
    ],
  },
  {
    id: 'decimals',
    title: 'Decimals & Powers of 10',
    category: 'Arithmetic',
    gradeBand: 'Class 5–7',
    summary: 'Align decimal points for addition/subtraction and shift decimal places for powers of 10.',
    coreIdea:
      'For addition and subtraction, stack numbers with decimal points lined up vertically. For multiplication, multiply ignoring decimal points, then count total decimal places from both factors. Multiplying by 10ⁿ shifts the point right by n places; dividing shifts left.',
    formulas: [
      {
        label: 'Multiply by 10ⁿ',
        expression: '3.45 × 100 = 345',
        whenToUse: 'Shift the decimal point right by the number of zeros.',
      },
      {
        label: 'Divide by Decimal',
        expression: '2.4 ÷ 0.6 = 24 ÷ 6 = 4',
        whenToUse: 'Multiply both dividend and divisor by 10 (or 100) to make the divisor a whole number.',
      },
    ],
    commonMistakes: [
      'Forgetting to add trailing zeros when subtracting decimals like 5.4 - 1.28.',
      'Placing the decimal point in the wrong spot after multiplying two decimals (0.3 × 0.2 = 0.06, not 0.6).',
    ],
    workedExamples: [
      {
        topic: 'Multiplying & Adding Decimals',
        question: '2.4 × 1.5 + 0.4',
        steps: [
          { lhs: '', op: '', rhs: '2.4 × 1.5 + 0.4', note: 'Given expression' },
          { lhs: '', op: '=', rhs: '(24 × 15) ÷ 100 + 0.4', note: 'Multiply whole numbers; 2 total decimal places' },
          { lhs: '', op: '=', rhs: '3.60 + 0.4', note: '24 × 15 = 360 → 3.60' },
          { lhs: '', op: '=', rhs: '4.0', note: 'Align decimal points and add' },
        ],
        answer: '4',
      },
      {
        topic: 'Dividing by a Decimal',
        question: '6.3 ÷ 0.9 + 1.25 × 10',
        steps: [
          { lhs: '6.3 ÷ 0.9', op: '=', rhs: '63 ÷ 9 = 7', note: 'Multiply both by 10 to remove decimal' },
          { lhs: '1.25 × 10', op: '=', rhs: '12.5', note: 'Shift decimal point 1 place right' },
          { lhs: 'Total', op: '=', rhs: '7 + 12.5 = 19.5', note: 'Align decimal points and add' },
        ],
        answer: '19.5',
      },
    ],
    practiceProblems: [
      {
        id: 'dec-1',
        difficulty: 'Foundation',
        prompt: 'Calculate: 7.5 - 2.35',
        placeholder: 'e.g. 5.15',
        acceptedAnswers: ['5.15'],
        hint: 'Write 7.5 as 7.50 so both numbers have two decimal places.',
        solution: {
          topic: 'Decimals Practice 1',
          question: '7.5 - 2.35',
          steps: [
            { lhs: '', op: '', rhs: '7.50 - 2.35', note: 'Pad 7.5 with a zero to align hundredths' },
            { lhs: '', op: '=', rhs: '5.15', note: 'Subtract column by column' },
          ],
          answer: '5.15',
        },
      },
      {
        id: 'dec-2',
        difficulty: 'Intermediate',
        prompt: 'Calculate: 0.4 × 0.05',
        placeholder: 'e.g. 0.02',
        acceptedAnswers: ['0.02', '0.020'],
        hint: 'Multiply 4 × 5 = 20, then place 3 decimal places.',
        solution: {
          topic: 'Decimals Practice 2',
          question: '0.4 × 0.05',
          steps: [
            { lhs: '', op: '', rhs: '0.4 × 0.05', note: 'Count decimal places: 1 + 2 = 3 places' },
            { lhs: '', op: '=', rhs: '4 × 5 = 20', note: 'Multiply ignoring decimal points' },
            { lhs: '', op: '=', rhs: '0.020 = 0.02', note: 'Move decimal point 3 places left' },
          ],
          answer: '0.02',
        },
      },
      {
        id: 'dec-3',
        difficulty: 'Challenge',
        prompt: 'Divide: 4.8 ÷ 0.12',
        placeholder: 'e.g. 40',
        acceptedAnswers: ['40'],
        hint: 'Multiply both numbers by 100 to turn 0.12 into 12.',
        solution: {
          topic: 'Decimals Practice 3',
          question: '4.8 ÷ 0.12',
          steps: [
            { lhs: '', op: '', rhs: '4.8 ÷ 0.12', note: 'Given division' },
            { lhs: '', op: '=', rhs: '(4.8 × 100) ÷ (0.12 × 100)', note: 'Make divisor a whole number' },
            { lhs: '', op: '=', rhs: '480 ÷ 12', note: 'Divide whole numbers' },
            { lhs: '', op: '=', rhs: '40', note: '48 ÷ 12 = 4, so 480 ÷ 12 = 40' },
          ],
          answer: '40',
        },
      },
    ],
  },
  {
    id: 'percentage',
    title: 'Percentages, Profit & Loss',
    category: 'Commercial Math',
    gradeBand: 'Class 6–8',
    summary: 'Understand parts per hundred, percentage change, discounts, and simple profit/loss.',
    coreIdea:
      'Percent means "out of 100", so p% = p/100. Profit and Loss percentages are always measured against the Cost Price (CP), while discounts are measured against the Marked Price.',
    formulas: [
      {
        label: 'Part of a Whole',
        expression: 'Value = (Percent / 100) × Total',
        whenToUse: 'Finding a percentage of any quantity (tax, discount, tip, marks).',
      },
      {
        label: 'Profit / Loss %',
        expression: 'Profit% = (Profit / Cost Price) × 100',
        whenToUse: 'Comparing Selling Price (SP) to Cost Price (CP).',
      },
    ],
    commonMistakes: [
      'Dividing profit by Selling Price instead of Cost Price when computing Profit%.',
      'Applying a 20% increase followed by a 20% decrease and expecting to return to the original price (100 → 120 → 96).',
    ],
    workedExamples: [
      {
        topic: 'Percentage of a Quantity',
        question: 'Find 25% of 160',
        steps: [
          { lhs: '25% of 160', op: '=', rhs: '(25 / 100) × 160', note: 'Convert percent to fraction over 100' },
          { lhs: '', op: '=', rhs: '(1 / 4) × 160', note: 'Simplify 25/100 to 1/4' },
          { lhs: '', op: '=', rhs: '160 ÷ 4', note: 'Divide 160 by 4' },
          { lhs: '', op: '=', rhs: '40', note: 'Final result' },
        ],
        answer: '40',
      },
      {
        topic: 'Profit Percentage',
        question: 'A book bought for $20 is sold for $25. Find the profit %.',
        steps: [
          { lhs: 'Cost Price (CP)', op: '=', rhs: '$20', note: 'Given buying price' },
          { lhs: 'Selling Price (SP)', op: '=', rhs: '$25', note: 'Given selling price' },
          { lhs: 'Profit', op: '=', rhs: 'SP - CP = 25 - 20 = $5', note: 'Subtract CP from SP' },
          { lhs: 'Profit %', op: '=', rhs: '(5 / 20) × 100', note: 'Divide Profit by Cost Price × 100' },
          { lhs: '', op: '=', rhs: '25%', note: '5/20 = 1/4 = 25%' },
        ],
        answer: '25%',
      },
    ],
    practiceProblems: [
      {
        id: 'pct-1',
        difficulty: 'Foundation',
        prompt: 'Find 15% of 200.',
        placeholder: 'e.g. 30',
        acceptedAnswers: ['30'],
        hint: 'Write 15% as 15/100 and multiply by 200.',
        solution: {
          topic: 'Percentage Practice 1',
          question: 'Find 15% of 200',
          steps: [
            { lhs: '15% of 200', op: '=', rhs: '(15 / 100) × 200', note: 'Convert % to fraction' },
            { lhs: '', op: '=', rhs: '15 × 2', note: '200 ÷ 100 = 2' },
            { lhs: '', op: '=', rhs: '30', note: 'Multiply 15 × 2' },
          ],
          answer: '30',
        },
      },
      {
        id: 'pct-2',
        difficulty: 'Intermediate',
        prompt: 'A jacket costs $80 and is on sale for 20% off. What is the sale price?',
        placeholder: 'e.g. 64',
        acceptedAnswers: ['64', '$64'],
        hint: 'First find 20% of 80, then subtract that discount from 80.',
        solution: {
          topic: 'Percentage Practice 2',
          question: 'Sale price of $80 jacket after 20% discount',
          steps: [
            { lhs: 'Discount', op: '=', rhs: '(20 / 100) × 80 = $16', note: 'Find 20% of $80' },
            { lhs: 'Sale Price', op: '=', rhs: '80 - 16', note: 'Subtract discount from original price' },
            { lhs: '', op: '=', rhs: '$64', note: 'Final sale price' },
          ],
          answer: '$64',
        },
      },
      {
        id: 'pct-3',
        difficulty: 'Challenge',
        prompt: 'A student scores 42 out of 50. What is the percentage score?',
        placeholder: 'e.g. 84%',
        acceptedAnswers: ['84%', '84'],
        hint: 'Divide 42 by 50 and multiply by 100.',
        solution: {
          topic: 'Percentage Practice 3',
          question: 'Percentage for 42 out of 50',
          steps: [
            { lhs: 'Percentage', op: '=', rhs: '(42 / 50) × 100', note: 'Part divided by whole × 100' },
            { lhs: '', op: '=', rhs: '42 × 2', note: '100 ÷ 50 = 2' },
            { lhs: '', op: '=', rhs: '84%', note: 'Multiply 42 × 2' },
          ],
          answer: '84%',
        },
      },
    ],
  },
  {
    id: 'ratio',
    title: 'Ratio, Proportion & Unitary Method',
    category: 'Commercial Math',
    gradeBand: 'Class 6–8',
    summary: 'Compare quantities fairly, divide totals in given ratios, and scale unit rates.',
    coreIdea:
      'A ratio a : b compares two quantities in the same units. To split a total into a : b, divide the total by (a + b) to find the value of 1 part, then multiply by a and b. Proportion means two ratios are equal: a/b = c/d.',
    formulas: [
      {
        label: 'Dividing in Ratio a : b',
        expression: 'First Share = [a / (a + b)] × Total',
        whenToUse: 'Splitting money, ingredients, or angles according to a ratio.',
      },
      {
        label: 'Cross Multiplication',
        expression: 'a : b :: c : d  ⇒  a × d = b × c',
        whenToUse: 'Solving for an unknown term in a proportion.',
      },
    ],
    commonMistakes: [
      'Comparing quantities with different units (e.g. 50 cm to 2 m must become 50 : 200 = 1 : 4).',
      'Dividing by one term of the ratio instead of the sum of all ratio parts.',
    ],
    workedExamples: [
      {
        topic: 'Ratio & Proportion',
        question: 'Divide Rs. 500 in the ratio 2 : 3',
        steps: [
          { lhs: 'Sum of parts', op: '=', rhs: '2 + 3 = 5', note: 'Add both ratio terms' },
          { lhs: 'Value of 1 part', op: '=', rhs: '500 ÷ 5 = Rs. 100', note: 'Divide total by total parts' },
          { lhs: 'First share', op: '=', rhs: '2 × 100 = Rs. 200', note: 'Multiply 1 part by 2' },
          { lhs: 'Second share', op: '=', rhs: '3 × 100 = Rs. 300', note: 'Multiply 1 part by 3' },
        ],
        answer: 'Rs. 200 and Rs. 300',
      },
      {
        topic: 'Solving a Proportion',
        question: 'Find x if 4 : 7 = x : 28',
        steps: [
          { lhs: '4 / 7', op: '=', rhs: 'x / 28', note: 'Write both ratios as fractions' },
          { lhs: '7 × x', op: '=', rhs: '4 × 28', note: 'Cross-multiply' },
          { lhs: '7x', op: '=', rhs: '112', note: 'Multiply 4 × 28 = 112' },
          { lhs: 'x', op: '=', rhs: '112 ÷ 7 = 16', note: 'Divide both sides by 7' },
        ],
        answer: 'x = 16',
      },
    ],
    practiceProblems: [
      {
        id: 'ratio-1',
        difficulty: 'Foundation',
        prompt: 'Simplify the ratio 24 : 36 to lowest terms.',
        placeholder: 'e.g. 2:3',
        acceptedAnswers: ['2:3', '2 : 3'],
        hint: 'Divide both 24 and 36 by their greatest common factor, 12.',
        solution: {
          topic: 'Ratio Practice 1',
          question: 'Simplify 24 : 36',
          steps: [
            { lhs: '24 : 36', op: '=', rhs: '(24 ÷ 12) : (36 ÷ 12)', note: 'HCF of 24 and 36 is 12' },
            { lhs: '', op: '=', rhs: '2 : 3', note: 'Ratio in simplest form' },
          ],
          answer: '2 : 3',
        },
      },
      {
        id: 'ratio-2',
        difficulty: 'Intermediate',
        prompt: 'Find x if 3 : 5 = x : 35.',
        placeholder: 'e.g. 21',
        acceptedAnswers: ['21', 'x = 21'],
        hint: 'Since 5 × 7 = 35, multiply 3 by 7 as well (or cross-multiply).',
        solution: {
          topic: 'Ratio Practice 2',
          question: 'Solve 3 : 5 = x : 35',
          steps: [
            { lhs: '3 / 5', op: '=', rhs: 'x / 35', note: 'Write ratios as fractions' },
            { lhs: '5 × x', op: '=', rhs: '3 × 35', note: 'Cross-multiply' },
            { lhs: '5x', op: '=', rhs: '105', note: 'Multiply 3 × 35' },
            { lhs: 'x', op: '=', rhs: '105 ÷ 5 = 21', note: 'Divide by 5' },
          ],
          answer: 'x = 21',
        },
      },
      {
        id: 'ratio-3',
        difficulty: 'Challenge',
        prompt: 'If 6 notebooks cost $18, how much do 11 notebooks cost?',
        placeholder: 'e.g. 33',
        acceptedAnswers: ['33', '$33'],
        hint: 'Find the cost of 1 notebook first (unitary method), then multiply by 11.',
        solution: {
          topic: 'Unitary Method Practice 3',
          question: 'Cost of 11 notebooks if 6 cost $18',
          steps: [
            { lhs: 'Cost of 6 notebooks', op: '=', rhs: '$18', note: 'Given information' },
            { lhs: 'Cost of 1 notebook', op: '=', rhs: '18 ÷ 6 = $3', note: 'Find unit price' },
            { lhs: 'Cost of 11 notebooks', op: '=', rhs: '11 × 3 = $33', note: 'Multiply unit price by 11' },
          ],
          answer: '$33',
        },
      },
    ],
  },
  {
    id: 'exponents',
    title: 'Integers & Laws of Exponents',
    category: 'Arithmetic',
    gradeBand: 'Class 6–8',
    summary: 'Master negative number sign rules and simplify powers cleanly using exponent laws.',
    coreIdea:
      'Multiplying or dividing two numbers with the same sign gives a positive result; opposite signs give a negative result. For powers with the same base, add exponents when multiplying and subtract exponents when dividing.',
    formulas: [
      {
        label: 'Product & Quotient Laws',
        expression: 'aᵐ × aⁿ = aᵐ⁺ⁿ   and   aᵐ ÷ aⁿ = aᵐ⁻ⁿ',
        whenToUse: 'When bases are identical.',
      },
      {
        label: 'Power of a Power & Zero Power',
        expression: '(aᵐ)ⁿ = aᵐⁿ   and   a⁰ = 1 (a ≠ 0)',
        whenToUse: 'Simplifying nested brackets or zero exponents.',
      },
    ],
    commonMistakes: [
      'Computing (-3)² as -9 instead of +9 (when the minus is inside parentheses, (-3)×(-3) = +9).',
      'Multiplying exponents during base multiplication: 2³ × 2⁴ is 2⁷, not 2¹².',
    ],
    workedExamples: [
      {
        topic: 'Laws of Exponents',
        question: 'Simplify: (2³ × 2⁴) ÷ 2⁵',
        steps: [
          { lhs: '', op: '', rhs: '(2³ × 2⁴) ÷ 2⁵', note: 'Given expression with base 2' },
          { lhs: '', op: '=', rhs: '2^(3+4) ÷ 2⁵', note: 'Product rule: add exponents' },
          { lhs: '', op: '=', rhs: '2⁷ ÷ 2⁵', note: 'Simplify exponent: 3 + 4 = 7' },
          { lhs: '', op: '=', rhs: '2^(7-5) = 2²', note: 'Quotient rule: subtract exponents' },
          { lhs: '', op: '=', rhs: '4', note: 'Evaluate 2² = 2 × 2 = 4' },
        ],
        answer: '4 (or 2²)',
      },
      {
        topic: 'Negative Bases & Power of a Power',
        question: 'Evaluate: (-3)² + (2²)³ ÷ 2⁴',
        steps: [
          { lhs: '(-3)²', op: '=', rhs: '(-3) × (-3) = 9', note: 'Same signs multiply to positive' },
          { lhs: '(2²)³ ÷ 2⁴', op: '=', rhs: '2⁶ ÷ 2⁴ = 2²', note: 'Multiply 2×3 = 6, then subtract 6 - 4 = 2' },
          { lhs: '9 + 2²', op: '=', rhs: '9 + 4 = 13', note: 'Evaluate 2² = 4 and add' },
        ],
        answer: '13',
      },
    ],
    practiceProblems: [
      {
        id: 'exp-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: (-4) × (-5) + (-3)',
        placeholder: 'e.g. 17',
        acceptedAnswers: ['17'],
        hint: 'Negative times negative is positive: (-4) × (-5) = +20.',
        solution: {
          topic: 'Integers Practice 1',
          question: '(-4) × (-5) + (-3)',
          steps: [
            { lhs: '', op: '', rhs: '(-4) × (-5) + (-3)', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '20 + (-3)', note: 'Same signs multiply to positive: 20' },
            { lhs: '', op: '=', rhs: '20 - 3 = 17', note: 'Add -3' },
          ],
          answer: '17',
        },
      },
      {
        id: 'exp-2',
        difficulty: 'Intermediate',
        prompt: 'Evaluate: (3²)³ ÷ 3⁴',
        placeholder: 'e.g. 9',
        acceptedAnswers: ['9', '3^2'],
        hint: 'First multiply exponents in (3²)³ to get 3⁶, then subtract 4.',
        solution: {
          topic: 'Exponents Practice 2',
          question: '(3²)³ ÷ 3⁴',
          steps: [
            { lhs: '', op: '', rhs: '(3²)³ ÷ 3⁴', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '3^(2×3) ÷ 3⁴', note: 'Power of a power: multiply exponents' },
            { lhs: '', op: '=', rhs: '3⁶ ÷ 3⁴', note: '2 × 3 = 6' },
            { lhs: '', op: '=', rhs: '3^(6-4) = 3² = 9', note: 'Subtract exponents then evaluate' },
          ],
          answer: '9',
        },
      },
      {
        id: 'exp-3',
        difficulty: 'Challenge',
        prompt: 'Evaluate: 5⁰ + 2³ - (-1)⁴',
        placeholder: 'e.g. 8',
        acceptedAnswers: ['8'],
        hint: 'Any nonzero number to the power 0 equals 1, and (-1) to an even power is +1.',
        solution: {
          topic: 'Exponents Practice 3',
          question: '5⁰ + 2³ - (-1)⁴',
          steps: [
            { lhs: '', op: '', rhs: '5⁰ + 2³ - (-1)⁴', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '1 + 8 - 1', note: '5⁰ = 1, 2³ = 8, (-1)⁴ = +1' },
            { lhs: '', op: '=', rhs: '8', note: '1 + 8 - 1 = 8' },
          ],
          answer: '8',
        },
      },
    ],
  },
  {
    id: 'linear',
    title: 'Linear Equations in One Variable',
    category: 'Algebra',
    gradeBand: 'Class 6–9',
    summary: 'Isolate the unknown variable step-by-step using balanced inverse operations.',
    coreIdea:
      'Think of an equation as a balanced scale. Whatever you add, subtract, multiply, or divide on one side, do the exact same thing to the other side until the variable stands alone.',
    formulas: [
      {
        label: 'Standard One-Variable Form',
        expression: 'ax + b = c  ⇒  x = (c - b) / a',
        whenToUse: 'Undo addition/subtraction first, then undo multiplication/division.',
      },
      {
        label: 'Variables on Both Sides',
        expression: 'ax + b = cx + d  ⇒  (a - c)x = d - b',
        whenToUse: 'Collect all variable terms on one side and constants on the other.',
      },
    ],
    commonMistakes: [
      'Forgetting to flip the sign when moving a term across the equals sign.',
      'Distributing a number outside parentheses to only the first term instead of every term inside.',
    ],
    workedExamples: [
      {
        topic: 'Linear Equation',
        question: '3x + 5 = 20',
        steps: [
          { lhs: '3x + 5', op: '=', rhs: '20', note: 'Given equation' },
          { lhs: '3x', op: '=', rhs: '20 - 5', note: 'Subtract 5 from both sides' },
          { lhs: '3x', op: '=', rhs: '15', note: 'Simplify the right side' },
          { lhs: 'x', op: '=', rhs: '15 ÷ 3', note: 'Divide both sides by 3' },
          { lhs: 'x', op: '=', rhs: '5', note: 'Final value of x' },
        ],
        answer: 'x = 5',
      },
      {
        topic: 'Variables on Both Sides',
        question: '5x - 4 = 2x + 11',
        steps: [
          { lhs: '5x - 4', op: '=', rhs: '2x + 11', note: 'Given equation' },
          { lhs: '5x - 2x - 4', op: '=', rhs: '11', note: 'Subtract 2x from both sides' },
          { lhs: '3x - 4', op: '=', rhs: '11', note: 'Combine like terms: 5x - 2x = 3x' },
          { lhs: '3x', op: '=', rhs: '11 + 4 = 15', note: 'Add 4 to both sides' },
          { lhs: 'x', op: '=', rhs: '15 ÷ 3 = 5', note: 'Divide both sides by 3' },
        ],
        answer: 'x = 5',
      },
    ],
    practiceProblems: [
      {
        id: 'lin-1',
        difficulty: 'Foundation',
        prompt: 'Solve for x: 4x - 7 = 21',
        placeholder: 'e.g. 7',
        acceptedAnswers: ['7', 'x = 7'],
        hint: 'Add 7 to both sides first, then divide by 4.',
        solution: {
          topic: 'Linear Equation Practice 1',
          question: '4x - 7 = 21',
          steps: [
            { lhs: '4x - 7', op: '=', rhs: '21', note: 'Given equation' },
            { lhs: '4x', op: '=', rhs: '21 + 7', note: 'Add 7 to both sides' },
            { lhs: '4x', op: '=', rhs: '28', note: 'Simplify' },
            { lhs: 'x', op: '=', rhs: '28 ÷ 4 = 7', note: 'Divide both sides by 4' },
          ],
          answer: 'x = 7',
        },
      },
      {
        id: 'lin-2',
        difficulty: 'Intermediate',
        prompt: 'Solve for y: 2(y + 3) = 18',
        placeholder: 'e.g. 6',
        acceptedAnswers: ['6', 'y = 6'],
        hint: 'Divide both sides by 2 (or expand 2y + 6 = 18) first.',
        solution: {
          topic: 'Linear Equation Practice 2',
          question: '2(y + 3) = 18',
          steps: [
            { lhs: '2(y + 3)', op: '=', rhs: '18', note: 'Given equation' },
            { lhs: '2y + 6', op: '=', rhs: '18', note: 'Distribute 2 over (y + 3)' },
            { lhs: '2y', op: '=', rhs: '18 - 6 = 12', note: 'Subtract 6 from both sides' },
            { lhs: 'y', op: '=', rhs: '12 ÷ 2 = 6', note: 'Divide both sides by 2' },
          ],
          answer: 'y = 6',
        },
      },
      {
        id: 'lin-3',
        difficulty: 'Challenge',
        prompt: 'Solve for x: 7x - 9 = 3x + 15',
        placeholder: 'e.g. 6',
        acceptedAnswers: ['6', 'x = 6'],
        hint: 'Move 3x to the left side and -9 to the right side.',
        solution: {
          topic: 'Linear Equation Practice 3',
          question: '7x - 9 = 3x + 15',
          steps: [
            { lhs: '7x - 9', op: '=', rhs: '3x + 15', note: 'Given equation' },
            { lhs: '7x - 3x', op: '=', rhs: '15 + 9', note: 'Group x terms left, numbers right' },
            { lhs: '4x', op: '=', rhs: '24', note: 'Combine like terms' },
            { lhs: 'x', op: '=', rhs: '24 ÷ 4 = 6', note: 'Divide by 4' },
          ],
          answer: 'x = 6',
        },
      },
    ],
  },
  {
    id: 'polynomials',
    title: 'Algebraic Identities & Factoring',
    category: 'Algebra',
    gradeBand: 'Class 8–10',
    summary: 'Expand brackets cleanly, combine like terms, and factor expressions into products.',
    coreIdea:
      'Only "like terms" (terms with the exact same variables and powers) can be added or subtracted. Algebraic identities let you expand or factor squares and differences of squares in one clean step.',
    formulas: [
      {
        label: 'Square of Sum / Difference',
        expression: '(a ± b)² = a² ± 2ab + b²',
        whenToUse: 'Expanding squared binomials or recognizing perfect square trinomials.',
      },
      {
        label: 'Difference of Squares',
        expression: 'a² - b² = (a - b)(a + b)',
        whenToUse: 'Factoring any subtraction of two perfect squares.',
      },
    ],
    commonMistakes: [
      'Writing (x + 3)² as x² + 9 and forgetting the middle term +6x.',
      'Leaving a minus sign outside parentheses undistributed: -(x - 4) = -x + 4, not -x - 4.',
    ],
    workedExamples: [
      {
        topic: 'Expanding & Simplifying Binomials',
        question: 'Expand and simplify: (x + 4)² - 2x',
        steps: [
          { lhs: '', op: '', rhs: '(x + 4)² - 2x', note: 'Given expression' },
          { lhs: '', op: '=', rhs: '(x² + 2·x·4 + 4²) - 2x', note: 'Apply (a + b)² = a² + 2ab + b²' },
          { lhs: '', op: '=', rhs: 'x² + 8x + 16 - 2x', note: 'Simplify products and squares' },
          { lhs: '', op: '=', rhs: 'x² + 6x + 16', note: 'Combine like terms: 8x - 2x = 6x' },
        ],
        answer: 'x² + 6x + 16',
      },
      {
        topic: 'Factoring Difference of Squares',
        question: 'Factor completely: 9x² - 25',
        steps: [
          { lhs: '9x² - 25', op: '=', rhs: '(3x)² - 5²', note: 'Write each term as a perfect square' },
          { lhs: '', op: '=', rhs: '(3x - 5)(3x + 5)', note: 'Apply a² - b² = (a - b)(a + b)' },
        ],
        answer: '(3x - 5)(3x + 5)',
      },
    ],
    practiceProblems: [
      {
        id: 'poly-1',
        difficulty: 'Foundation',
        prompt: 'Simplify: 3(2x + 5) - (x - 4)',
        placeholder: 'e.g. 5x + 19',
        acceptedAnswers: ['5x + 19', '5x+19'],
        hint: 'Be careful distributing the negative sign over (x - 4) to get -x + 4.',
        solution: {
          topic: 'Algebraic Simplification Practice 1',
          question: '3(2x + 5) - (x - 4)',
          steps: [
            { lhs: '', op: '', rhs: '3(2x + 5) - (x - 4)', note: 'Given expression' },
            { lhs: '', op: '=', rhs: '6x + 15 - x + 4', note: 'Expand both brackets carefully' },
            { lhs: '', op: '=', rhs: '5x + 19', note: 'Combine like terms: 6x - x = 5x, 15 + 4 = 19' },
          ],
          answer: '5x + 19',
        },
      },
      {
        id: 'poly-2',
        difficulty: 'Intermediate',
        prompt: 'Factor completely: x² - 49',
        placeholder: 'e.g. (x - 7)(x + 7)',
        acceptedAnswers: ['(x - 7)(x + 7)', '(x+7)(x-7)', '(x-7)(x+7)'],
        hint: '49 is 7², so use the difference of squares identity a² - b² = (a - b)(a + b).',
        solution: {
          topic: 'Factoring Practice 2',
          question: 'Factor: x² - 49',
          steps: [
            { lhs: '', op: '', rhs: 'x² - 49', note: 'Given expression' },
            { lhs: '', op: '=', rhs: 'x² - 7²', note: 'Write 49 as 7²' },
            { lhs: '', op: '=', rhs: '(x - 7)(x + 7)', note: 'Apply a² - b² = (a - b)(a + b)' },
          ],
          answer: '(x - 7)(x + 7)',
        },
      },
      {
        id: 'poly-3',
        difficulty: 'Challenge',
        prompt: 'Factor: x² + 7x + 12',
        placeholder: 'e.g. (x + 3)(x + 4)',
        acceptedAnswers: ['(x + 3)(x + 4)', '(x+3)(x+4)', '(x + 4)(x + 3)', '(x+4)(x+3)'],
        hint: 'Find two numbers that multiply to 12 and add up to 7.',
        solution: {
          topic: 'Factoring Trinomials Practice 3',
          question: 'Factor: x² + 7x + 12',
          steps: [
            { lhs: '', op: '', rhs: 'x² + 7x + 12', note: 'Need two numbers: product = 12, sum = 7' },
            { lhs: '', op: '=', rhs: 'x² + 3x + 4x + 12', note: 'Split 7x using 3 and 4 (3×4=12, 3+4=7)' },
            { lhs: '', op: '=', rhs: 'x(x + 3) + 4(x + 3)', note: 'Factor pairs by grouping' },
            { lhs: '', op: '=', rhs: '(x + 3)(x + 4)', note: 'Factor out common (x + 3)' },
          ],
          answer: '(x + 3)(x + 4)',
        },
      },
    ],
  },
  {
    id: 'quadratics',
    title: 'Quadratic Equations',
    category: 'Algebra',
    gradeBand: 'Class 9–11',
    summary: 'Solve second-degree equations by factoring or the quadratic formula.',
    coreIdea:
      'Set the equation to standard form ax² + bx + c = 0 first. If the quadratic factors cleanly, use the zero-product rule (if A·B = 0, then A = 0 or B = 0). Otherwise use the quadratic formula.',
    formulas: [
      {
        label: 'Quadratic Formula',
        expression: 'x = [ -b ± √(b² - 4ac) ] / (2a)',
        whenToUse: 'Works for any quadratic ax² + bx + c = 0.',
      },
      {
        label: 'Discriminant',
        expression: 'Δ = b² - 4ac',
        whenToUse: 'Δ > 0 gives 2 real roots; Δ = 0 gives 1 repeated root; Δ < 0 gives no real roots.',
      },
    ],
    commonMistakes: [
      'Using the quadratic formula before moving all terms to one side so the right side equals 0.',
      'Dividing only -b by 2a instead of dividing the entire numerator (-b ± √Δ) by 2a.',
    ],
    workedExamples: [
      {
        topic: 'Quadratic Equation by Factoring',
        question: 'x² - 5x + 6 = 0',
        steps: [
          { lhs: 'x² - 5x + 6', op: '=', rhs: '0', note: 'Already in standard form' },
          { lhs: '(x - 2)(x - 3)', op: '=', rhs: '0', note: 'Factor: (-2) + (-3) = -5 and (-2)×(-3) = 6' },
          { lhs: 'x - 2 = 0  or  x - 3', op: '=', rhs: '0', note: 'Apply zero-product property' },
          { lhs: 'x', op: '=', rhs: '2  or  3', note: 'Solve each linear factor' },
        ],
        answer: 'x = 2, 3',
      },
      {
        topic: 'Quadratic Formula',
        question: 'Solve: 2x² + 5x - 3 = 0',
        steps: [
          { lhs: 'a = 2, b = 5, c', op: '=', rhs: '-3', note: 'Identify coefficients in ax² + bx + c = 0' },
          { lhs: 'Δ = b² - 4ac', op: '=', rhs: '5² - 4(2)(-3) = 25 + 24 = 49', note: 'Calculate discriminant' },
          { lhs: 'x', op: '=', rhs: '(-5 ± √49) / (2×2) = (-5 ± 7) / 4', note: 'Substitute into quadratic formula' },
          { lhs: 'x', op: '=', rhs: '2/4 = 1/2  or  -12/4 = -3', note: 'Split into + and - roots' },
        ],
        answer: 'x = 1/2, -3',
      },
    ],
    practiceProblems: [
      {
        id: 'quad-1',
        difficulty: 'Foundation',
        prompt: 'Find the positive root of x² - 9 = 0.',
        placeholder: 'e.g. 3',
        acceptedAnswers: ['3', 'x = 3'],
        hint: 'Add 9 to both sides and take the square root.',
        solution: {
          topic: 'Quadratic Practice 1',
          question: 'Positive root of x² - 9 = 0',
          steps: [
            { lhs: 'x² - 9', op: '=', rhs: '0', note: 'Given equation' },
            { lhs: '(x - 3)(x + 3)', op: '=', rhs: '0', note: 'Factor difference of squares' },
            { lhs: 'x', op: '=', rhs: '3 or -3', note: 'Set each factor to zero' },
            { lhs: 'Positive root', op: '=', rhs: '3', note: 'Select the positive solution' },
          ],
          answer: '3',
        },
      },
      {
        id: 'quad-2',
        difficulty: 'Intermediate',
        prompt: 'Solve x² + 5x + 6 = 0 (list roots separated by comma, e.g. -2, -3).',
        placeholder: 'e.g. -2, -3',
        acceptedAnswers: ['-2, -3', '-3, -2', '-2,-3', '-3,-2'],
        hint: 'Two numbers that multiply to 6 and add to 5 are 2 and 3.',
        solution: {
          topic: 'Quadratic Practice 2',
          question: 'x² + 5x + 6 = 0',
          steps: [
            { lhs: 'x² + 5x + 6', op: '=', rhs: '0', note: 'Given quadratic' },
            { lhs: '(x + 2)(x + 3)', op: '=', rhs: '0', note: 'Factor using 2 and 3' },
            { lhs: 'x', op: '=', rhs: '-2, -3', note: 'Solve x + 2 = 0 and x + 3 = 0' },
          ],
          answer: 'x = -2, -3',
        },
      },
      {
        id: 'quad-3',
        difficulty: 'Challenge',
        prompt: 'Compute the discriminant (b² - 4ac) of 2x² - 4x + 3 = 0.',
        placeholder: 'e.g. -8',
        acceptedAnswers: ['-8'],
        hint: 'Here a = 2, b = -4, and c = 3. Careful with (-4)² = 16.',
        solution: {
          topic: 'Quadratic Discriminant Practice 3',
          question: 'Discriminant of 2x² - 4x + 3 = 0',
          steps: [
            { lhs: 'a = 2, b = -4, c', op: '=', rhs: '3', note: 'Identify coefficients' },
            { lhs: 'Δ', op: '=', rhs: 'b² - 4ac', note: 'Discriminant formula' },
            { lhs: '', op: '=', rhs: '(-4)² - 4(2)(3)', note: 'Substitute values' },
            { lhs: '', op: '=', rhs: '16 - 24 = -8', note: 'Since Δ < 0, there are no real roots' },
          ],
          answer: '-8',
        },
      },
    ],
  },
  {
    id: 'mensuration',
    title: 'Area, Perimeter & Volume',
    category: 'Geometry & Trig',
    gradeBand: 'Class 5–9',
    summary: 'Measure 2D boundaries, flat areas, circles, and 3D space inside prisms and cylinders.',
    coreIdea:
      'Perimeter measures the 1D distance around a shape (cm, m). Area measures the 2D flat surface covered (cm², m²). Volume measures the 3D space inside a solid (cm³, m³).',
    formulas: [
      {
        label: 'Rectangle & Triangle',
        expression: 'Area(Rect) = L × W   |   Area(Tri) = ½ × b × h',
        whenToUse: 'Height h must be perpendicular (90°) to the base b.',
      },
      {
        label: 'Circle & Cylinder',
        expression: 'C = 2πr,  A = πr²   |   V(Cylinder) = πr²h',
        whenToUse: 'Use r = diameter ÷ 2 before squaring.',
      },
    ],
    commonMistakes: [
      'Using diameter instead of radius in A = πr².',
      'Confusing perimeter (adding all sides) with area (multiplying dimensions).',
    ],
    workedExamples: [
      {
        topic: 'Area & Perimeter of Rectangle',
        question: 'Length = 12 cm, Width = 7 cm',
        steps: [
          { lhs: 'Area', op: '=', rhs: 'Length × Width', note: 'Formula for rectangle area' },
          { lhs: '', op: '=', rhs: '12 × 7 = 84 cm²', note: 'Multiply length and width' },
          { lhs: 'Perimeter', op: '=', rhs: '2 × (Length + Width)', note: 'Formula for perimeter' },
          { lhs: '', op: '=', rhs: '2 × (12 + 7) = 2 × 19', note: 'Add inside parentheses first' },
          { lhs: '', op: '=', rhs: '38 cm', note: 'Multiply by 2' },
        ],
        answer: 'Area = 84 cm², Perimeter = 38 cm',
      },
      {
        topic: 'Volume of a Cylinder',
        question: 'Find the volume of a cylinder with radius 7 cm and height 10 cm (π = 22/7)',
        steps: [
          { lhs: 'V', op: '=', rhs: 'πr²h', note: 'Cylinder volume formula' },
          { lhs: '', op: '=', rhs: '(22 / 7) × 7 × 7 × 10', note: 'Substitute r = 7, h = 10' },
          { lhs: '', op: '=', rhs: '22 × 7 × 10 = 1540 cm³', note: 'Cancel one 7 and multiply' },
        ],
        answer: '1540 cm³',
      },
    ],
    practiceProblems: [
      {
        id: 'mens-1',
        difficulty: 'Foundation',
        prompt: 'Find the area (in cm²) of a triangle with base 10 cm and height 6 cm.',
        placeholder: 'e.g. 30',
        acceptedAnswers: ['30', '30 cm2', '30 cm²'],
        hint: 'Use Area = ½ × base × height.',
        solution: {
          topic: 'Triangle Area Practice 1',
          question: 'Triangle with base = 10 cm, height = 6 cm',
          steps: [
            { lhs: 'Area', op: '=', rhs: '½ × base × height', note: 'Triangle area formula' },
            { lhs: '', op: '=', rhs: '½ × 10 × 6', note: 'Substitute base and height' },
            { lhs: '', op: '=', rhs: '5 × 6 = 30 cm²', note: 'Simplify' },
          ],
          answer: '30 cm²',
        },
      },
      {
        id: 'mens-2',
        difficulty: 'Intermediate',
        prompt: 'Find the area of a circle with radius 7 cm (use π = 22/7).',
        placeholder: 'e.g. 154',
        acceptedAnswers: ['154', '154 cm2', '154 cm²'],
        hint: 'Substitute π = 22/7 and r = 7 into πr².',
        solution: {
          topic: 'Circle Area Practice 2',
          question: 'Area of circle with r = 7 cm (π = 22/7)',
          steps: [
            { lhs: 'Area', op: '=', rhs: 'π × r²', note: 'Circle area formula' },
            { lhs: '', op: '=', rhs: '(22 / 7) × 7 × 7', note: 'Substitute π = 22/7 and r = 7' },
            { lhs: '', op: '=', rhs: '22 × 7 = 154 cm²', note: 'Cancel one 7 with denominator 7' },
          ],
          answer: '154 cm²',
        },
      },
      {
        id: 'mens-3',
        difficulty: 'Challenge',
        prompt: 'Find the volume (in cm³) of a rectangular box measuring 5 cm × 4 cm × 3 cm.',
        placeholder: 'e.g. 60',
        acceptedAnswers: ['60', '60 cm3', '60 cm³'],
        hint: 'Multiply Length × Width × Height.',
        solution: {
          topic: 'Cuboid Volume Practice 3',
          question: 'Volume of 5 cm × 4 cm × 3 cm box',
          steps: [
            { lhs: 'Volume', op: '=', rhs: 'Length × Width × Height', note: 'Volume formula for cuboid' },
            { lhs: '', op: '=', rhs: '5 × 4 × 3', note: 'Substitute dimensions' },
            { lhs: '', op: '=', rhs: '20 × 3 = 60 cm³', note: 'Multiply step-by-step' },
          ],
          answer: '60 cm³',
        },
      },
    ],
  },
  {
    id: 'trigonometry',
    title: 'Pythagoras & Trigonometry',
    category: 'Geometry & Trig',
    gradeBand: 'Class 8–11',
    summary: 'Relate the side lengths and angles of right-angled triangles cleanly.',
    coreIdea:
      'In any right-angled triangle, the longest side opposite the 90° angle is the Hypotenuse (H). Pythagoras connects all three sides: a² + b² = c². SOH-CAH-TOA connects an acute angle θ to side ratios.',
    formulas: [
      {
        label: 'Pythagorean Theorem',
        expression: 'a² + b² = c²',
        whenToUse: 'Finding a missing side in a right triangle when two sides are known.',
      },
      {
        label: 'SOH · CAH · TOA',
        expression: 'sin θ = Opp/Hyp  |  cos θ = Adj/Hyp  |  tan θ = Opp/Adj',
        whenToUse: 'Finding unknown angles or sides using a right triangle angle.',
      },
    ],
    commonMistakes: [
      'Swapping Opposite and Adjacent sides (Opposite always faces the angle θ you are using).',
      'Forgetting to take the square root at the end of Pythagoras (c² = 25 means c = 5).',
    ],
    workedExamples: [
      {
        topic: 'Pythagorean Theorem',
        question: 'Find hypotenuse c when legs are a = 6 cm and b = 8 cm',
        steps: [
          { lhs: 'c²', op: '=', rhs: 'a² + b²', note: 'Pythagorean theorem' },
          { lhs: 'c²', op: '=', rhs: '6² + 8²', note: 'Substitute leg lengths' },
          { lhs: 'c²', op: '=', rhs: '36 + 64 = 100', note: 'Square and add' },
          { lhs: 'c', op: '=', rhs: '√100 = 10 cm', note: 'Take positive square root' },
        ],
        answer: '10 cm',
      },
      {
        topic: 'Finding a Trigonometric Ratio',
        question: 'In a right triangle with Opp = 3, Adj = 4, and Hyp = 5, find sin θ, cos θ, and tan θ',
        steps: [
          { lhs: 'sin θ', op: '=', rhs: 'Opp / Hyp = 3/5', note: 'SOH: Opposite over Hypotenuse' },
          { lhs: 'cos θ', op: '=', rhs: 'Adj / Hyp = 4/5', note: 'CAH: Adjacent over Hypotenuse' },
          { lhs: 'tan θ', op: '=', rhs: 'Opp / Adj = 3/4', note: 'TOA: Opposite over Adjacent' },
        ],
        answer: 'sin θ = 3/5, cos θ = 4/5, tan θ = 3/4',
      },
    ],
    practiceProblems: [
      {
        id: 'trig-1',
        difficulty: 'Foundation',
        prompt: 'In a right triangle with legs 3 and 4, find the hypotenuse.',
        placeholder: 'e.g. 5',
        acceptedAnswers: ['5'],
        hint: 'Calculate √(3² + 4²).',
        solution: {
          topic: 'Pythagoras Practice 1',
          question: 'Hypotenuse for legs 3 and 4',
          steps: [
            { lhs: 'c²', op: '=', rhs: '3² + 4²', note: 'Apply a² + b² = c²' },
            { lhs: 'c²', op: '=', rhs: '9 + 16 = 25', note: 'Add squares' },
            { lhs: 'c', op: '=', rhs: '√25 = 5', note: 'Take square root' },
          ],
          answer: '5',
        },
      },
      {
        id: 'trig-2',
        difficulty: 'Intermediate',
        prompt: 'If sin θ = 5/13 in a right triangle (Opp = 5, Hyp = 13), find the Adjacent side.',
        placeholder: 'e.g. 12',
        acceptedAnswers: ['12'],
        hint: 'Use Adj² + 5² = 13².',
        solution: {
          topic: 'Trigonometry Practice 2',
          question: 'Adjacent side when Opp = 5 and Hyp = 13',
          steps: [
            { lhs: 'Adj² + Opp²', op: '=', rhs: 'Hyp²', note: 'Pythagoras theorem' },
            { lhs: 'Adj² + 5²', op: '=', rhs: '13²', note: 'Substitute known sides' },
            { lhs: 'Adj²', op: '=', rhs: '169 - 25 = 144', note: 'Subtract 25 from 169' },
            { lhs: 'Adj', op: '=', rhs: '√144 = 12', note: 'Take square root' },
          ],
          answer: '12',
        },
      },
      {
        id: 'trig-3',
        difficulty: 'Challenge',
        prompt: 'Evaluate: sin²(30°) + cos²(30°)',
        placeholder: 'e.g. 1',
        acceptedAnswers: ['1'],
        hint: 'Remember the Pythagorean identity sin²θ + cos²θ = 1, or compute (1/2)² + (√3/2)².',
        solution: {
          topic: 'Trigonometric Identity Practice 3',
          question: 'sin²(30°) + cos²(30°)',
          steps: [
            { lhs: 'sin(30°)', op: '=', rhs: '1/2', note: 'Exact value of sin 30°' },
            { lhs: 'cos(30°)', op: '=', rhs: '√3/2', note: 'Exact value of cos 30°' },
            { lhs: 'sin²(30°) + cos²(30°)', op: '=', rhs: '(1/2)² + (√3/2)²', note: 'Square both ratios' },
            { lhs: '', op: '=', rhs: '1/4 + 3/4 = 4/4 = 1', note: 'Matches identity sin²θ + cos²θ = 1' },
          ],
          answer: '1',
        },
      },
    ],
  },
  {
    id: 'coordinate',
    title: 'Coordinate Geometry & Slope',
    category: 'Geometry & Trig',
    gradeBand: 'Class 8–10',
    summary: 'Measure line steepness, midpoints, and distances between points on the x-y plane.',
    coreIdea:
      'Every point is an ordered pair (x, y). Slope m measures rise over run between two points. Distance uses Pythagoras on the horizontal and vertical gaps.',
    formulas: [
      {
        label: 'Slope & Line Equation',
        expression: 'm = (y₂ - y₁) / (x₂ - x₁)   |   y = mx + c',
        whenToUse: 'Finding steepness m and y-intercept c of a straight line.',
      },
      {
        label: 'Midpoint & Distance',
        expression: 'M = ((x₁+x₂)/2, (y₁+y₂)/2)   |   d = √[(x₂-x₁)² + (y₂-y₁)²]',
        whenToUse: 'Finding the exact halfway point or length of a segment.',
      },
    ],
    commonMistakes: [
      'Putting x-difference on top instead of y-difference in the slope formula (rise goes over run!).',
      'Subtracting coordinates in inconsistent order between numerator and denominator.',
    ],
    workedExamples: [
      {
        topic: 'Slope Between Two Points',
        question: 'Find the slope of the line through (2, 3) and (6, 11)',
        steps: [
          { lhs: 'm', op: '=', rhs: '(y₂ - y₁) / (x₂ - x₁)', note: 'Slope formula (rise over run)' },
          { lhs: '', op: '=', rhs: '(11 - 3) / (6 - 2)', note: 'Substitute (2, 3) and (6, 11)' },
          { lhs: '', op: '=', rhs: '8 / 4', note: 'Subtract numerator and denominator' },
          { lhs: '', op: '=', rhs: '2', note: 'Simplify' },
        ],
        answer: 'm = 2',
      },
      {
        topic: 'Distance & Midpoint',
        question: 'Find the midpoint and distance between A(1, 2) and B(7, 10)',
        steps: [
          { lhs: 'Midpoint M', op: '=', rhs: '((1 + 7)/2, (2 + 10)/2) = (4, 6)', note: 'Average x- and y-coordinates' },
          { lhs: 'd', op: '=', rhs: '√[(7 - 1)² + (10 - 2)²]', note: 'Distance formula' },
          { lhs: '', op: '=', rhs: '√(6² + 8²) = √(36 + 64) = √100 = 10', note: 'Simplify' },
        ],
        answer: 'M = (4, 6), d = 10',
      },
    ],
    practiceProblems: [
      {
        id: 'coord-1',
        difficulty: 'Foundation',
        prompt: 'Find the slope of the line passing through (1, 2) and (4, 14).',
        placeholder: 'e.g. 4',
        acceptedAnswers: ['4', 'm = 4'],
        hint: 'Compute (14 - 2) ÷ (4 - 1).',
        solution: {
          topic: 'Slope Practice 1',
          question: 'Slope through (1, 2) and (4, 14)',
          steps: [
            { lhs: 'm', op: '=', rhs: '(14 - 2) / (4 - 1)', note: 'Apply (y₂ - y₁) / (x₂ - x₁)' },
            { lhs: '', op: '=', rhs: '12 / 3 = 4', note: 'Divide' },
          ],
          answer: '4',
        },
      },
      {
        id: 'coord-2',
        difficulty: 'Intermediate',
        prompt: 'Find the distance between (0, 0) and (5, 12).',
        placeholder: 'e.g. 13',
        acceptedAnswers: ['13'],
        hint: 'Compute √(5² + 12²).',
        solution: {
          topic: 'Distance Practice 2',
          question: 'Distance between (0, 0) and (5, 12)',
          steps: [
            { lhs: 'd', op: '=', rhs: '√[(5 - 0)² + (12 - 0)²]', note: 'Distance formula' },
            { lhs: '', op: '=', rhs: '√(25 + 144) = √169', note: 'Square and add' },
            { lhs: '', op: '=', rhs: '13', note: 'Square root of 169 is 13' },
          ],
          answer: '13',
        },
      },
      {
        id: 'coord-3',
        difficulty: 'Challenge',
        prompt: 'What is the y-coordinate of the midpoint between (3, 7) and (9, 15)?',
        placeholder: 'e.g. 11',
        acceptedAnswers: ['11'],
        hint: 'Average the two y-values: (7 + 15) ÷ 2.',
        solution: {
          topic: 'Midpoint Practice 3',
          question: 'y-coordinate of midpoint between (3, 7) and (9, 15)',
          steps: [
            { lhs: 'y_mid', op: '=', rhs: '(y₁ + y₂) / 2', note: 'Midpoint y-coordinate formula' },
            { lhs: '', op: '=', rhs: '(7 + 15) / 2 = 22 / 2', note: 'Add y-values' },
            { lhs: '', op: '=', rhs: '11', note: 'Divide by 2' },
          ],
          answer: '11',
        },
      },
    ],
  },
  {
    id: 'statistics',
    title: 'Mean, Median, Mode & Probability',
    category: 'Statistics & Calculus',
    gradeBand: 'Class 6–10',
    summary: 'Summarize data distributions cleanly and measure event likelihood from 0 to 1.',
    coreIdea:
      'Mean is the arithmetic average. Median is the middle number after sorting in ascending order. Mode is the most frequent value. Probability equals favorable outcomes divided by total equally likely outcomes.',
    formulas: [
      {
        label: 'Arithmetic Mean',
        expression: 'Mean = (Sum of all values) / (Number of values)',
        whenToUse: 'Finding the typical average of a dataset.',
      },
      {
        label: 'Classical Probability',
        expression: 'P(Event) = (Favorable outcomes) / (Total outcomes)',
        whenToUse: 'Always lies between 0 (impossible) and 1 (certain).',
      },
    ],
    commonMistakes: [
      'Finding the Median without sorting the numbers from smallest to largest first.',
      'Writing a probability greater than 1 (probabilities must be ≤ 1 or ≤ 100%).',
    ],
    workedExamples: [
      {
        topic: 'Mean & Median',
        question: 'Find the Mean and Median of: 8, 3, 10, 5, 9',
        steps: [
          { lhs: 'Sorted list', op: '=', rhs: '3, 5, 8, 9, 10', note: 'Arrange in ascending order first' },
          { lhs: 'Median', op: '=', rhs: '8', note: 'Middle value (3rd of 5 numbers)' },
          { lhs: 'Sum', op: '=', rhs: '3 + 5 + 8 + 9 + 10 = 35', note: 'Add all 5 values' },
          { lhs: 'Mean', op: '=', rhs: '35 ÷ 5 = 7', note: 'Divide sum by count' },
        ],
        answer: 'Mean = 7, Median = 8',
      },
      {
        topic: 'Classical Probability',
        question: 'A bag holds 3 red, 5 blue, and 2 green marbles. Find P(red) and P(not blue).',
        steps: [
          { lhs: 'Total marbles', op: '=', rhs: '3 + 5 + 2 = 10', note: 'Count all equally likely outcomes' },
          { lhs: 'P(red)', op: '=', rhs: '3/10', note: '3 red out of 10 total' },
          { lhs: 'P(not blue)', op: '=', rhs: '(3 + 2) / 10 = 5/10 = 1/2', note: 'Combine red and green marbles' },
        ],
        answer: 'P(red) = 3/10, P(not blue) = 1/2',
      },
    ],
    practiceProblems: [
      {
        id: 'stat-1',
        difficulty: 'Foundation',
        prompt: 'Find the Mean of: 12, 15, 18, 25',
        placeholder: 'e.g. 17.5',
        acceptedAnswers: ['17.5', '35/2'],
        hint: 'Add all four numbers and divide by 4.',
        solution: {
          topic: 'Mean Practice 1',
          question: 'Mean of 12, 15, 18, 25',
          steps: [
            { lhs: 'Sum', op: '=', rhs: '12 + 15 + 18 + 25 = 70', note: 'Add all values' },
            { lhs: 'Mean', op: '=', rhs: '70 ÷ 4 = 17.5', note: 'Divide by number of items (4)' },
          ],
          answer: '17.5',
        },
      },
      {
        id: 'stat-2',
        difficulty: 'Intermediate',
        prompt: 'Find the Median of: 14, 7, 21, 9, 11',
        placeholder: 'e.g. 11',
        acceptedAnswers: ['11'],
        hint: 'Sort the list from smallest to largest first: 7, 9, 11, 14, 21.',
        solution: {
          topic: 'Median Practice 2',
          question: 'Median of 14, 7, 21, 9, 11',
          steps: [
            { lhs: 'Sorted', op: '=', rhs: '7, 9, 11, 14, 21', note: 'Sort ascending' },
            { lhs: 'Median', op: '=', rhs: '11', note: 'Pick the exact middle number' },
          ],
          answer: '11',
        },
      },
      {
        id: 'stat-3',
        difficulty: 'Challenge',
        prompt: 'A fair 6-sided die is rolled once. What is the probability of rolling an even number (as a fraction)?',
        placeholder: 'e.g. 1/2',
        acceptedAnswers: ['1/2', '0.5', '3/6'],
        hint: 'Even numbers on a die are {2, 4, 6} out of 6 total outcomes.',
        solution: {
          topic: 'Probability Practice 3',
          question: 'P(even number on a fair 6-sided die)',
          steps: [
            { lhs: 'Total outcomes', op: '=', rhs: '6  (1, 2, 3, 4, 5, 6)', note: 'Sample space size' },
            { lhs: 'Even outcomes', op: '=', rhs: '3  (2, 4, 6)', note: 'Favorable outcomes' },
            { lhs: 'P(even)', op: '=', rhs: '3 / 6 = 1/2', note: 'Simplify fraction' },
          ],
          answer: '1/2',
        },
      },
    ],
  },
  {
    id: 'calculus',
    title: 'Derivatives & Integrals (Calculus)',
    category: 'Statistics & Calculus',
    gradeBand: 'Class 11–12',
    summary: 'Compute instantaneous rates of change (derivatives) and accumulated area (integrals).',
    coreIdea:
      'The derivative d/dx of xⁿ multiplies by the power n and lowers the exponent by 1. Integration reverses differentiation: raise the exponent by 1 and divide by the new exponent (plus constant C for indefinite integrals).',
    formulas: [
      {
        label: 'Power Rule (Derivative)',
        expression: 'd/dx (xⁿ) = n·xⁿ⁻¹',
        whenToUse: 'Differentiating any polynomial or power term; derivative of a constant is 0.',
      },
      {
        label: 'Power Rule (Integral)',
        expression: '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C   (n ≠ -1)',
        whenToUse: 'Finding antiderivatives and areas under polynomial curves.',
      },
    ],
    commonMistakes: [
      'Forgetting that the derivative of a constant like 7 is 0.',
      'Forgetting the constant of integration +C in indefinite integrals.',
    ],
    workedExamples: [
      {
        topic: 'Derivative Using Power Rule',
        question: 'Differentiate f(x) = 3x⁴ - 5x² + 7',
        steps: [
          { lhs: 'f(x)', op: '=', rhs: '3x⁴ - 5x² + 7', note: 'Given function' },
          { lhs: "f'(x)", op: '=', rhs: '3(4x³) - 5(2x¹) + 0', note: 'Apply power rule term-by-term; constant → 0' },
          { lhs: "f'(x)", op: '=', rhs: '12x³ - 10x', note: 'Multiply coefficients' },
        ],
        answer: "f'(x) = 12x³ - 10x",
      },
      {
        topic: 'Definite Integral',
        question: 'Evaluate: ∫₁³ (2x + 1) dx',
        steps: [
          { lhs: '∫ (2x + 1) dx', op: '=', rhs: 'x² + x', note: 'Find antiderivative term-by-term' },
          { lhs: '[x² + x]₁³', op: '=', rhs: '(3² + 3) - (1² + 1)', note: 'Evaluate at upper limit minus lower limit' },
          { lhs: '', op: '=', rhs: '12 - 2 = 10', note: 'Subtract' },
        ],
        answer: '10',
      },
    ],
    practiceProblems: [
      {
        id: 'calc-1',
        difficulty: 'Foundation',
        prompt: 'Find the derivative f\'(x) of f(x) = x³ + 4x.',
        placeholder: 'e.g. 3x^2 + 4',
        acceptedAnswers: ['3x^2 + 4', '3x^2+4', '3x² + 4', '3x²+4'],
        hint: 'Derivative of x³ is 3x² and derivative of 4x is 4.',
        solution: {
          topic: 'Derivative Practice 1',
          question: 'd/dx (x³ + 4x)',
          steps: [
            { lhs: 'f(x)', op: '=', rhs: 'x³ + 4x', note: 'Given function' },
            { lhs: "f'(x)", op: '=', rhs: '3x² + 4', note: 'Apply power rule to each term' },
          ],
          answer: '3x² + 4',
        },
      },
      {
        id: 'calc-2',
        difficulty: 'Intermediate',
        prompt: 'Evaluate f\'(2) for f(x) = 2x³ - 3x.',
        placeholder: 'e.g. 21',
        acceptedAnswers: ['21'],
        hint: 'First differentiate to get 6x² - 3, then plug in x = 2.',
        solution: {
          topic: 'Derivative Evaluation Practice 2',
          question: "Evaluate f'(2) for f(x) = 2x³ - 3x",
          steps: [
            { lhs: "f'(x)", op: '=', rhs: '6x² - 3', note: 'Differentiate using power rule' },
            { lhs: "f'(2)", op: '=', rhs: '6(2)² - 3', note: 'Substitute x = 2' },
            { lhs: '', op: '=', rhs: '6(4) - 3 = 24 - 3 = 21', note: 'Simplify arithmetic' },
          ],
          answer: '21',
        },
      },
      {
        id: 'calc-3',
        difficulty: 'Challenge',
        prompt: 'Evaluate the definite integral: ∫₀² 3x² dx',
        placeholder: 'e.g. 8',
        acceptedAnswers: ['8'],
        hint: 'Antiderivative of 3x² is x³. Evaluate x³ at x = 2 minus x = 0.',
        solution: {
          topic: 'Definite Integral Practice 3',
          question: '∫₀² 3x² dx',
          steps: [
            { lhs: '∫ 3x² dx', op: '=', rhs: '3(x³ / 3) = x³', note: 'Find antiderivative' },
            { lhs: '[x³]₀²', op: '=', rhs: '2³ - 0³', note: 'Apply limits from 0 to 2' },
            { lhs: '', op: '=', rhs: '8 - 0 = 8', note: 'Evaluate 2³ = 8' },
          ],
          answer: '8',
        },
      },
    ],
  },
  ...PRIMARY_MATH_TOPICS,
  ...MIDDLE_MATH_TOPICS,
  ...SECONDARY_MATH_TOPICS,
  ...SENIOR_MATH_TOPICS,
];
