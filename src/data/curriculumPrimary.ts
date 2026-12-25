import type { MathTopic } from '../types/math';

export const PRIMARY_MATH_TOPICS: MathTopic[] = [
  {
    id: 'counting-place-value',
    title: 'Counting, Numbers & Place Value',
    category: 'Arithmetic',
    gradeBand: 'Class 1–3',
    summary: 'Read, write, compare, and expand numbers using Ones, Tens, Hundreds, and Thousands.',
    coreIdea:
      'Every digit in a number has a value determined by its position (place). Moving one place to the left multiplies a digit’s value by 10: Ones (×1), Tens (×10), Hundreds (×100), Thousands (×1000).',
    formulas: [
      {
        label: 'Expanded Form (3-Digit)',
        expression: 'ABC = A×100 + B×10 + C',
        whenToUse: 'Break any number into hundreds, tens, and ones to understand its size.',
      },
      {
        label: 'Comparison Symbols',
        expression: 'a < b (less than), a = b (equal), a > b (greater than)',
        whenToUse: 'Compare digits from left to right starting at the highest place value.',
      },
    ],
    commonMistakes: [
      'Confusing the face value of a digit (e.g. 5) with its place value (e.g. 500 in 542).',
      'Ignoring zero placeholders (writing 4 hundreds and 7 ones as 47 instead of 407).',
    ],
    workedExamples: [
      {
        topic: 'Place Value & Expanded Form',
        question: 'Write 4,308 in expanded form and find the place value of 3.',
        steps: [
          { lhs: 'Digits', op: ':', rhs: '4 (Th), 3 (H), 0 (T), 8 (O)', note: 'Label each place from right to left' },
          { lhs: '4,308', op: '=', rhs: '4000 + 300 + 0 + 8', note: 'Multiply each digit by its place value' },
          { lhs: 'Place value of 3', op: '=', rhs: '3 × 100 = 300', note: '3 is in the hundreds place' },
        ],
        answer: '4000 + 300 + 8 (Place value of 3 is 300)',
      },
      {
        topic: 'Comparing & Ordering Numbers',
        question: 'Arrange in ascending order: 509, 590, 495, 519',
        steps: [
          { lhs: 'Hundreds', op: ':', rhs: '495 is smallest (4 < 5)', note: 'Compare hundreds digit first' },
          { lhs: 'Tens (5xx)', op: ':', rhs: '509 (0) < 519 (1) < 590 (9)', note: 'Compare tens digit for the remaining three' },
          { lhs: 'Ascending', op: ':', rhs: '495 < 509 < 519 < 590', note: 'Order from smallest to largest' },
        ],
        answer: '495, 509, 519, 590',
      },
    ],
    practiceProblems: [
      {
        id: 'cpv-1',
        difficulty: 'Foundation',
        prompt: 'What is the place value of 7 in the number 742?',
        placeholder: 'e.g. 700',
        acceptedAnswers: ['700'],
        hint: 'The digit 7 is in the hundreds place.',
        solution: {
          topic: 'Place Value Practice 1',
          question: 'Place value of 7 in 742',
          steps: [
            { lhs: 'Position', op: ':', rhs: '7 (Hundreds), 4 (Tens), 2 (Ones)', note: 'Identify column of 7' },
            { lhs: 'Value', op: '=', rhs: '7 × 100 = 700', note: 'Multiply digit by 100' },
          ],
          answer: '700',
        },
      },
      {
        id: 'cpv-2',
        difficulty: 'Intermediate',
        prompt: 'Write the number for: 6 hundreds + 0 tens + 5 ones.',
        placeholder: 'e.g. 605',
        acceptedAnswers: ['605'],
        hint: 'Keep 0 in the tens place as a placeholder.',
        solution: {
          topic: 'Place Value Practice 2',
          question: '600 + 0 + 5',
          steps: [
            { lhs: 'Add parts', op: '=', rhs: '600 + 0 + 5 = 605', note: 'Combine place values' },
          ],
          answer: '605',
        },
      },
      {
        id: 'cpv-3',
        difficulty: 'Challenge',
        prompt: 'Find the difference between the place value and face value of 8 in 3,841.',
        placeholder: 'e.g. 792',
        acceptedAnswers: ['792'],
        hint: 'Place value is 800 and face value is 8.',
        solution: {
          topic: 'Place Value Practice 3',
          question: 'Place value of 8 minus face value of 8 in 3,841',
          steps: [
            { lhs: 'Place value', op: '=', rhs: '800', note: '8 is in hundreds place' },
            { lhs: 'Face value', op: '=', rhs: '8', note: 'Digit itself' },
            { lhs: 'Difference', op: '=', rhs: '800 - 8 = 792', note: 'Subtract face value' },
          ],
          answer: '792',
        },
      },
    ],
  },
  {
    id: 'addition-subtraction',
    title: 'Addition & Subtraction (Carry & Borrow)',
    category: 'Arithmetic',
    gradeBand: 'Class 1–3',
    summary: 'Add and subtract single- and multi-digit numbers accurately using regrouping.',
    coreIdea:
      'Line up digits by place value (ones under ones, tens under tens). In addition, whenever a column sums to 10 or more, carry the tens digit left. In subtraction, if the top digit is smaller than the bottom digit, borrow 1 ten (worth 10) from the next column left.',
    formulas: [
      {
        label: 'Inverse Check Rule',
        expression: 'If a - b = c, then c + b = a',
        whenToUse: 'Always check subtraction answers by adding the result back to the subtracted number.',
      },
      {
        label: 'Commutative Law (Addition)',
        expression: 'a + b = b + a',
        whenToUse: 'Start counting from the larger number to add faster.',
      },
    ],
    commonMistakes: [
      'Subtracting the smaller digit from the larger digit regardless of which is on top (writing 52 - 28 = 36).',
      'Forgetting to reduce the borrowed-from column by 1.',
    ],
    workedExamples: [
      {
        topic: 'Addition with Carrying',
        question: '368 + 275',
        steps: [
          { lhs: 'Ones', op: ':', rhs: '8 + 5 = 13 (write 3, carry 1)', note: 'Add ones column' },
          { lhs: 'Tens', op: ':', rhs: '6 + 7 + 1 = 14 (write 4, carry 1)', note: 'Include carried 1' },
          { lhs: 'Hundreds', op: ':', rhs: '3 + 2 + 1 = 6', note: 'Add hundreds + carry' },
          { lhs: 'Total', op: '=', rhs: '643', note: 'Combine digits from left to right' },
        ],
        answer: '643',
      },
      {
        topic: 'Subtraction with Borrowing',
        question: '502 - 168',
        steps: [
          { lhs: 'Regroup', op: ':', rhs: '502 = 4 hundreds, 9 tens, 12 ones', note: 'Borrow across 0 ten' },
          { lhs: 'Ones', op: ':', rhs: '12 - 8 = 4', note: 'Subtract ones' },
          { lhs: 'Tens', op: ':', rhs: '9 - 6 = 3', note: 'Subtract tens' },
          { lhs: 'Hundreds', op: ':', rhs: '4 - 1 = 3', note: 'Subtract hundreds' },
        ],
        answer: '334',
      },
    ],
    practiceProblems: [
      {
        id: 'addsub-1',
        difficulty: 'Foundation',
        prompt: 'Calculate: 47 + 36',
        placeholder: 'e.g. 83',
        acceptedAnswers: ['83'],
        hint: 'Add ones (7 + 6 = 13), carry 1 to the tens column.',
        solution: {
          topic: 'Addition Practice 1',
          question: '47 + 36',
          steps: [
            { lhs: 'Ones', op: ':', rhs: '7 + 6 = 13 (write 3, carry 1)', note: 'Regroup 13 ones' },
            { lhs: 'Tens', op: ':', rhs: '4 + 3 + 1 = 8', note: 'Sum tens' },
          ],
          answer: '83',
        },
      },
      {
        id: 'addsub-2',
        difficulty: 'Intermediate',
        prompt: 'Calculate: 82 - 47',
        placeholder: 'e.g. 35',
        acceptedAnswers: ['35'],
        hint: 'Borrow 1 ten from 8 so 2 becomes 12, and 8 becomes 7.',
        solution: {
          topic: 'Subtraction Practice 2',
          question: '82 - 47',
          steps: [
            { lhs: 'Ones', op: ':', rhs: '12 - 7 = 5', note: 'Borrow 1 ten from 8' },
            { lhs: 'Tens', op: ':', rhs: '7 - 4 = 3', note: 'Subtract remaining tens' },
          ],
          answer: '35',
        },
      },
      {
        id: 'addsub-3',
        difficulty: 'Challenge',
        prompt: 'A library had 405 books. It lent out 168 books. How many books remain?',
        placeholder: 'e.g. 237',
        acceptedAnswers: ['237'],
        hint: 'Subtract 168 from 405 by borrowing across the zero.',
        solution: {
          topic: 'Subtraction Word Problem 3',
          question: '405 - 168',
          steps: [
            { lhs: 'Regroup', op: ':', rhs: '405 = 3H + 9T + 15O', note: 'Borrow across 0' },
            { lhs: 'Subtract', op: '=', rhs: '(3-1)H (9-6)T (15-8)O = 237', note: 'Check: 237 + 168 = 405' },
          ],
          answer: '237',
        },
      },
    ],
  },
  {
    id: 'multiplication-tables',
    title: 'Multiplication & Times Tables',
    category: 'Arithmetic',
    gradeBand: 'Class 2–4',
    summary: 'Master repeated addition, times tables 1–12, and multi-digit column multiplication.',
    coreIdea:
      'Multiplication is fast repeated addition: 4 × 6 means 4 equal groups of 6. Using place value (splitting numbers into tens and ones) makes multiplying larger numbers quick and mistake-free.',
    formulas: [
      {
        label: 'Distributive Split Trick',
        expression: 'a × (b + c) = (a × b) + (a × c)',
        whenToUse: 'Multiply bigger numbers mentally (e.g. 7 × 14 = 7×10 + 7×4 = 98).',
      },
      {
        label: 'Identity & Zero Properties',
        expression: 'a × 1 = a,   a × 0 = 0',
        whenToUse: 'Multiplying by 1 keeps the number; multiplying by 0 always gives 0.',
      },
    ],
    commonMistakes: [
      'Forgetting the placeholder 0 when multiplying by the tens digit in 2-digit multiplication.',
      'Confusing 6 × 0 with 6 instead of 0.',
    ],
    workedExamples: [
      {
        topic: 'Column Multiplication',
        question: '34 × 26',
        steps: [
          { lhs: '34 × 6', op: '=', rhs: '204', note: 'Multiply by ones digit 6' },
          { lhs: '34 × 20', op: '=', rhs: '680', note: 'Write 0 placeholder, then multiply by 2' },
          { lhs: 'Sum', op: '=', rhs: '204 + 680 = 884', note: 'Add partial products' },
        ],
        answer: '884',
      },
      {
        topic: 'Distributive Mental Multiplication',
        question: '8 × 19',
        steps: [
          { lhs: 'Split 19', op: '=', rhs: '20 - 1', note: 'Rewrite near a friendly ten' },
          { lhs: '8 × (20 - 1)', op: '=', rhs: '160 - 8', note: 'Multiply each part by 8' },
          { lhs: 'Result', op: '=', rhs: '152', note: 'Subtract 8 from 160' },
        ],
        answer: '152',
      },
    ],
    practiceProblems: [
      {
        id: 'mul-1',
        difficulty: 'Foundation',
        prompt: 'Calculate: 9 × 8',
        placeholder: 'e.g. 72',
        acceptedAnswers: ['72'],
        hint: '9 × 8 is 8 less than 10 × 8 = 80.',
        solution: {
          topic: 'Multiplication Practice 1',
          question: '9 × 8',
          steps: [
            { lhs: '9 × 8', op: '=', rhs: '(10 - 1) × 8 = 80 - 8 = 72', note: 'Use times table or 10 - 1 trick' },
          ],
          answer: '72',
        },
      },
      {
        id: 'mul-2',
        difficulty: 'Intermediate',
        prompt: 'Calculate: 24 × 5',
        placeholder: 'e.g. 120',
        acceptedAnswers: ['120'],
        hint: 'Split 24 into 20 + 4, then multiply each by 5.',
        solution: {
          topic: 'Multiplication Practice 2',
          question: '24 × 5',
          steps: [
            { lhs: '24 × 5', op: '=', rhs: '(20 × 5) + (4 × 5)', note: 'Distributive property' },
            { lhs: '', op: '=', rhs: '100 + 20 = 120', note: 'Add partial products' },
          ],
          answer: '120',
        },
      },
      {
        id: 'mul-3',
        difficulty: 'Challenge',
        prompt: 'There are 16 rows with 12 chairs in each row. How many chairs in total?',
        placeholder: 'e.g. 192',
        acceptedAnswers: ['192'],
        hint: 'Compute 16 × 10 + 16 × 2.',
        solution: {
          topic: 'Multiplication Word Problem 3',
          question: '16 × 12',
          steps: [
            { lhs: '16 × 10', op: '=', rhs: '160', note: 'Multiply by tens digit' },
            { lhs: '16 × 2', op: '=', rhs: '32', note: 'Multiply by ones digit' },
            { lhs: 'Total', op: '=', rhs: '160 + 32 = 192', note: 'Add partial products' },
          ],
          answer: '192',
        },
      },
    ],
  },
  {
    id: 'division-basics',
    title: 'Division, Quotients & Remainders',
    category: 'Arithmetic',
    gradeBand: 'Class 2–4',
    summary: 'Share equally into groups using long division, quotients, and remainders.',
    coreIdea:
      'Division splits a total (Dividend) into equal groups of a chosen size (Divisor). The number of full groups is the Quotient, and any leftover amount smaller than the divisor is the Remainder.',
    formulas: [
      {
        label: 'Division Check Algorithm',
        expression: 'Dividend = (Divisor × Quotient) + Remainder',
        whenToUse: 'Verify every division answer; the remainder must satisfy 0 ≤ R < Divisor.',
      },
    ],
    commonMistakes: [
      'Stopping with a remainder larger than or equal to the divisor.',
      'Attempting to divide by zero (division by 0 is undefined).',
    ],
    workedExamples: [
      {
        topic: 'Long Division with Remainder',
        question: 'Divide 75 by 4.',
        steps: [
          { lhs: 'Tens', op: ':', rhs: '7 ÷ 4 = 1 remainder 3', note: '4 × 1 = 4, 7 - 4 = 3' },
          { lhs: 'Bring down 5', op: ':', rhs: '35 ÷ 4 = 8 remainder 3', note: '4 × 8 = 32, 35 - 32 = 3' },
          { lhs: 'Check', op: ':', rhs: '(4 × 18) + 3 = 72 + 3 = 75', note: 'Matches dividend!' },
        ],
        answer: 'Quotient = 18, Remainder = 3',
      },
      {
        topic: 'Exact Division',
        question: '96 ÷ 6',
        steps: [
          { lhs: 'Split 96', op: '=', rhs: '60 + 36', note: 'Use multiples of 6' },
          { lhs: 'Divide parts', op: '=', rhs: '(60 ÷ 6) + (36 ÷ 6) = 10 + 6', note: 'Divide each chunk' },
          { lhs: 'Quotient', op: '=', rhs: '16', note: 'Remainder = 0' },
        ],
        answer: '16',
      },
    ],
    practiceProblems: [
      {
        id: 'div-1',
        difficulty: 'Foundation',
        prompt: 'Calculate: 56 ÷ 7',
        placeholder: 'e.g. 8',
        acceptedAnswers: ['8'],
        hint: 'Ask yourself: 7 times what equals 56?',
        solution: {
          topic: 'Division Practice 1',
          question: '56 ÷ 7',
          steps: [
            { lhs: 'Check', op: ':', rhs: '7 × 8 = 56', note: 'Exact factor match' },
          ],
          answer: '8',
        },
      },
      {
        id: 'div-2',
        difficulty: 'Intermediate',
        prompt: 'What is the remainder when 47 is divided by 5?',
        placeholder: 'e.g. 2',
        acceptedAnswers: ['2'],
        hint: 'Find the largest multiple of 5 below 47.',
        solution: {
          topic: 'Division Remainder Practice 2',
          question: '47 ÷ 5',
          steps: [
            { lhs: '5 × 9', op: '=', rhs: '45', note: 'Closest multiple of 5 ≤ 47' },
            { lhs: 'Remainder', op: '=', rhs: '47 - 45 = 2', note: 'Leftover amount' },
          ],
          answer: '2',
        },
      },
      {
        id: 'div-3',
        difficulty: 'Challenge',
        prompt: '84 apples are packed equally into 7 boxes. How many apples are in each box?',
        placeholder: 'e.g. 12',
        acceptedAnswers: ['12'],
        hint: 'Split 84 into 70 + 14 and divide both by 7.',
        solution: {
          topic: 'Division Word Problem 3',
          question: '84 ÷ 7',
          steps: [
            { lhs: '70 ÷ 7', op: '=', rhs: '10', note: 'First chunk' },
            { lhs: '14 ÷ 7', op: '=', rhs: '2', note: 'Second chunk' },
            { lhs: 'Total per box', op: '=', rhs: '10 + 2 = 12', note: 'Add quotients' },
          ],
          answer: '12',
        },
      },
    ],
  },
  {
    id: 'time-calendar-money',
    title: 'Time, Clock, Calendar & Money',
    category: 'Commercial Math',
    gradeBand: 'Class 1–4',
    summary: 'Read analog/digital clocks, compute elapsed time, days in months, and money bills/change.',
    coreIdea:
      'Time runs in base 60 (60 seconds = 1 minute, 60 minutes = 1 hour), days in a year total 365 (366 in a leap year), and currency splits cleanly into dollars and cents (or rupees and paise) using base 100.',
    formulas: [
      {
        label: 'Time Conversions',
        expression: '1 hour = 60 min,   1 min = 60 sec,   1 day = 24 hr',
        whenToUse: 'Convert hours/minutes when finding elapsed time or adding durations.',
      },
      {
        label: 'Change Returned',
        expression: 'Change = Amount Paid - Total Bill',
        whenToUse: 'Calculate how much money a buyer gets back at a shop.',
      },
    ],
    commonMistakes: [
      'Carrying 100 minutes to 1 hour instead of 60 minutes to 1 hour.',
      'Forgetting whether a leap year has 29 days in February.',
    ],
    workedExamples: [
      {
        topic: 'Elapsed Time',
        question: 'A movie starts at 2:45 PM and lasts 1 hour 35 minutes. When does it end?',
        steps: [
          { lhs: 'Add hour', op: ':', rhs: '2:45 PM + 1 hr = 3:45 PM', note: 'Add hours first' },
          { lhs: 'Add 15 min', op: ':', rhs: '3:45 PM + 15 min = 4:00 PM', note: 'Reach next full hour' },
          { lhs: 'Add 20 min', op: ':', rhs: '4:00 PM + 20 min = 4:20 PM', note: '35 - 15 = 20 minutes left' },
        ],
        answer: '4:20 PM',
      },
      {
        topic: 'Shopping Bill & Change',
        question: 'Sam buys a book for $12.50 and a pen for $3.25. He pays $20. Find his change.',
        steps: [
          { lhs: 'Total Bill', op: '=', rhs: '$12.50 + $3.25 = $15.75', note: 'Align decimal points' },
          { lhs: 'Change', op: '=', rhs: '$20.00 - $15.75 = $4.25', note: 'Subtract bill from $20' },
        ],
        answer: '$4.25',
      },
    ],
    practiceProblems: [
      {
        id: 'tcm-1',
        difficulty: 'Foundation',
        prompt: 'How many minutes are in 3 hours?',
        placeholder: 'e.g. 180',
        acceptedAnswers: ['180'],
        hint: 'Multiply the number of hours by 60.',
        solution: {
          topic: 'Time Conversion Practice 1',
          question: '3 hours in minutes',
          steps: [
            { lhs: 'Minutes', op: '=', rhs: '3 × 60 = 180 minutes', note: '1 hour = 60 minutes' },
          ],
          answer: '180 minutes',
        },
      },
      {
        id: 'tcm-2',
        difficulty: 'Intermediate',
        prompt: 'If a toy costs $14 and you pay with a $20 bill, how much change do you get?',
        placeholder: 'e.g. 6',
        acceptedAnswers: ['6', '$6'],
        hint: 'Subtract the cost from the amount paid.',
        solution: {
          topic: 'Money Practice 2',
          question: '$20 - $14',
          steps: [
            { lhs: 'Change', op: '=', rhs: '$20 - $14 = $6', note: 'Paid minus cost' },
          ],
          answer: '$6',
        },
      },
      {
        id: 'tcm-3',
        difficulty: 'Challenge',
        prompt: 'How many days are there in a leap year?',
        placeholder: 'e.g. 366',
        acceptedAnswers: ['366'],
        hint: 'February has 29 days instead of 28 in a leap year.',
        solution: {
          topic: 'Calendar Practice 3',
          question: 'Days in a leap year',
          steps: [
            { lhs: 'Regular year', op: '=', rhs: '365 days', note: 'Standard calendar year' },
            { lhs: 'Leap year', op: '=', rhs: '365 + 1 = 366 days', note: 'Extra day on Feb 29' },
          ],
          answer: '366 days',
        },
      },
    ],
  },
  {
    id: 'measurement-units',
    title: 'Measurement: Length, Weight & Capacity',
    category: 'Arithmetic',
    gradeBand: 'Class 1–5',
    summary: 'Convert smoothly between metric units of length (mm, cm, m, km), mass (g, kg), and volume (mL, L).',
    coreIdea:
      'The metric system works in neat powers of 10. Remember: King Henry Doesn’t Usually Drink Chocolate Milk (kilo, hecto, deca, unit, deci, centi, milli). Going to a smaller unit means multiplying; going to a larger unit means dividing.',
    formulas: [
      {
        label: 'Length Conversions',
        expression: '1 km = 1000 m,   1 m = 100 cm,   1 cm = 10 mm',
        whenToUse: 'Switch between kilometers, meters, centimeters, and millimeters.',
      },
      {
        label: 'Mass & Capacity',
        expression: '1 kg = 1000 g,   1 L = 1000 mL',
        whenToUse: 'Convert groceries, ingredients, and liquid containers.',
      },
    ],
    commonMistakes: [
      'Dividing when converting from a larger unit to a smaller unit (e.g. 2 m = 0.02 cm instead of 200 cm).',
      'Adding mixed units directly without converting them to the same unit first.',
    ],
    workedExamples: [
      {
        topic: 'Metric Length Conversion',
        question: 'Convert 3.5 meters into centimeters and millimeters.',
        steps: [
          { lhs: 'To cm', op: '=', rhs: '3.5 × 100 = 350 cm', note: '1 m = 100 cm' },
          { lhs: 'To mm', op: '=', rhs: '350 × 10 = 3500 mm', note: '1 cm = 10 mm' },
        ],
        answer: '350 cm (or 3500 mm)',
      },
      {
        topic: 'Adding Metric Weights',
        question: 'Add 2 kg 450 g and 1 kg 750 g.',
        steps: [
          { lhs: 'Convert to g', op: ':', rhs: '2450 g + 1750 g', note: '1 kg = 1000 g' },
          { lhs: 'Sum', op: '=', rhs: '4200 g', note: 'Add grams together' },
          { lhs: 'To kg & g', op: '=', rhs: '4 kg 200 g', note: 'Divide by 1000' },
        ],
        answer: '4 kg 200 g (4.2 kg)',
      },
    ],
    practiceProblems: [
      {
        id: 'meas-1',
        difficulty: 'Foundation',
        prompt: 'Convert 5 meters to centimeters.',
        placeholder: 'e.g. 500',
        acceptedAnswers: ['500', '500 cm'],
        hint: '1 meter = 100 centimeters.',
        solution: {
          topic: 'Measurement Practice 1',
          question: '5 m to cm',
          steps: [
            { lhs: 'cm', op: '=', rhs: '5 × 100 = 500 cm', note: 'Multiply by 100' },
          ],
          answer: '500 cm',
        },
      },
      {
        id: 'meas-2',
        difficulty: 'Intermediate',
        prompt: 'Convert 2.4 kg into grams.',
        placeholder: 'e.g. 2400',
        acceptedAnswers: ['2400', '2400 g'],
        hint: '1 kg = 1000 g.',
        solution: {
          topic: 'Measurement Practice 2',
          question: '2.4 kg to g',
          steps: [
            { lhs: 'g', op: '=', rhs: '2.4 × 1000 = 2400 g', note: 'Shift decimal 3 places right' },
          ],
          answer: '2400 g',
        },
      },
      {
        id: 'meas-3',
        difficulty: 'Challenge',
        prompt: 'How many 250 mL glasses can be filled from a 2 L bottle?',
        placeholder: 'e.g. 8',
        acceptedAnswers: ['8'],
        hint: 'First convert 2 L to 2000 mL, then divide by 250.',
        solution: {
          topic: 'Capacity Practice 3',
          question: '2 L ÷ 250 mL',
          steps: [
            { lhs: '2 L', op: '=', rhs: '2000 mL', note: 'Convert to same unit' },
            { lhs: 'Glasses', op: '=', rhs: '2000 ÷ 250 = 8', note: 'Divide total capacity by glass size' },
          ],
          answer: '8 glasses',
        },
      },
    ],
  },
  {
    id: 'basic-shapes-patterns',
    title: 'Shapes, Patterns & Symmetry',
    category: 'Geometry & Trig',
    gradeBand: 'Class 1–4',
    summary: 'Identify 2D shapes, 3D solids, sides, corners, lines of symmetry, and repeating number patterns.',
    coreIdea:
      'Every flat (2D) shape is named by its sides and corners (vertices): triangle (3), square/rectangle (4), pentagon (5), hexagon (6). A line of symmetry divides a shape into two identical mirror-image halves.',
    formulas: [
      {
        label: 'Lines of Symmetry',
        expression: 'Square: 4,   Rectangle: 2,   Equilateral Triangle: 3,   Circle: Infinite',
        whenToUse: 'Fold a shape mentally to check how many mirror lines match both halves.',
      },
      {
        label: 'Regular Polygon Sides',
        expression: 'Triangle (3), Pentagon (5), Hexagon (6)',
        whenToUse: 'Count straight sides and vertices to classify any closed polygon.',
      },
    ],
    commonMistakes: [
      'Thinking a rectangle’s diagonal is a line of symmetry (folding along it does not match corners!).',
      'Confusing flat 2D shapes (circle, square) with solid 3D objects (sphere, cube).',
    ],
    workedExamples: [
      {
        topic: 'Lines of Symmetry in a Square',
        question: 'How many sides, corners, and lines of symmetry does a square have?',
        diagram: { type: 'square', caption: 'Square (4 equal sides & 4 right angles)' },
        steps: [
          { lhs: 'Sides & corners', op: '=', rhs: '4 equal sides, 4 right-angle corners', note: 'Regular quadrilateral' },
          { lhs: 'Symmetry lines', op: '=', rhs: '1 vertical + 1 horizontal + 2 diagonals', note: 'Fold in half 4 ways' },
          { lhs: 'Total', op: '=', rhs: '4 lines of symmetry', note: 'Regular n-gon has n lines of symmetry' },
        ],
        answer: '4 sides, 4 corners, 4 lines of symmetry',
      },
      {
        topic: 'Triangle Properties',
        question: 'Identify the sides and angles of an equilateral triangle.',
        diagram: { type: 'equilateral-triangle', caption: 'Equilateral triangle (3 equal sides)' },
        steps: [
          { lhs: 'Equal sides', op: '=', rhs: '3 equal sides', note: 'Marked with matching tick marks' },
          { lhs: 'Equal angles', op: '=', rhs: '3 × 60° = 180°', note: 'Every angle measures 60°' },
          { lhs: 'Symmetry', op: '=', rhs: '3 lines of symmetry', note: 'One through each vertex' },
        ],
        answer: '3 equal sides, three 60° angles',
      },
    ],
    practiceProblems: [
      {
        id: 'shape-1',
        difficulty: 'Foundation',
        prompt: 'How many straight sides does a regular pentagon have?',
        placeholder: 'e.g. 5',
        acceptedAnswers: ['5'],
        hint: 'Count the sides on the pentagon figure.',
        solution: {
          topic: 'Pentagon Sides Practice 1',
          question: 'Sides of a regular pentagon',
          diagram: { type: 'pentagon', caption: 'Regular pentagon' },
          steps: [
            { lhs: 'Penta-', op: '=', rhs: '5 sides and 5 vertices', note: 'Prefix penta means five' },
          ],
          answer: '5',
        },
      },
      {
        id: 'shape-2',
        difficulty: 'Intermediate',
        prompt: 'How many straight sides does a regular hexagon have?',
        placeholder: 'e.g. 6',
        acceptedAnswers: ['6'],
        hint: 'Count the edges around the hexagon figure (like a honeycomb cell).',
        solution: {
          topic: 'Hexagon Sides Practice 2',
          question: 'Sides of a regular hexagon',
          diagram: { type: 'hexagon', caption: 'Regular hexagon' },
          steps: [
            { lhs: 'Hexa-', op: '=', rhs: '6 sides and 6 vertices', note: 'Prefix hexa means six' },
          ],
          answer: '6',
        },
      },
      {
        id: 'shape-3',
        difficulty: 'Challenge',
        prompt: 'How many lines of symmetry does a non-square rectangle have?',
        placeholder: 'e.g. 2',
        acceptedAnswers: ['2'],
        hint: 'A rectangle folds evenly horizontally and vertically — not along its diagonals.',
        solution: {
          topic: 'Rectangle Symmetry Practice 3',
          question: 'Lines of symmetry of a rectangle',
          diagram: { type: 'rectangle', caption: 'Rectangle' },
          steps: [
            { lhs: 'Mirror folds', op: '=', rhs: '1 horizontal + 1 vertical = 2', note: 'Diagonals do not fold cleanly' },
          ],
          answer: '2',
        },
      },
    ],
  },
  {
    id: 'factors-multiples-hcf-lcm',
    title: 'Factors, Multiples, Primes, HCF & LCM',
    category: 'Arithmetic',
    gradeBand: 'Class 4–6',
    summary: 'Factorize numbers into primes, spot divisibility rules, and compute HCF (GCD) and LCM cleanly.',
    coreIdea:
      'Factors divide evenly into a number (e.g. factors of 12 are 1,2,3,4,6,12), while multiples come from multiplying it by 1,2,3... Prime factorization breaks every composite number into a unique product of primes.',
    formulas: [
      {
        label: 'HCF & LCM Identity',
        expression: 'HCF(a, b) × LCM(a, b) = a × b',
        whenToUse: 'Check your HCF and LCM for any pair of positive whole numbers.',
      },
      {
        label: 'Prime Factorization Rule',
        expression: 'HCF = lowest powers of common primes,   LCM = highest powers of all primes',
        whenToUse: 'Solve HCF and LCM quickly for 2 or 3 numbers.',
      },
    ],
    commonMistakes: [
      'Swapping HCF and LCM (remember: HCF ≤ smallest number, LCM ≥ largest number).',
      'Counting 1 as a prime number (1 has only one factor; primes have exactly two).',
    ],
    workedExamples: [
      {
        topic: 'HCF & LCM via Prime Factorization',
        question: 'Find the HCF and LCM of 12 and 18.',
        steps: [
          { lhs: '12', op: '=', rhs: '2² × 3¹', note: 'Prime factor tree for 12' },
          { lhs: '18', op: '=', rhs: '2¹ × 3²', note: 'Prime factor tree for 18' },
          { lhs: 'HCF', op: '=', rhs: '2¹ × 3¹ = 6', note: 'Lowest power of common primes' },
          { lhs: 'LCM', op: '=', rhs: '2² × 3² = 36', note: 'Highest power of every prime' },
        ],
        answer: 'HCF = 6, LCM = 36',
      },
      {
        topic: 'Divisibility Rules Check',
        question: 'Is 432 divisible by 3, 4, and 9?',
        steps: [
          { lhs: 'Sum of digits', op: '=', rhs: '4 + 3 + 2 = 9', note: 'Divisible by 3 and 9' },
          { lhs: 'Last 2 digits', op: '=', rhs: '32 ÷ 4 = 8', note: 'Divisible by 4' },
          { lhs: 'Result', op: '∴', rhs: 'Yes, divisible by 3, 4, and 9', note: 'All three rules pass' },
        ],
        answer: 'Yes (divisible by 3, 4, and 9)',
      },
    ],
    practiceProblems: [
      {
        id: 'hcf-1',
        difficulty: 'Foundation',
        prompt: 'Find the HCF (GCD) of 16 and 24.',
        placeholder: 'e.g. 8',
        acceptedAnswers: ['8'],
        hint: 'List factors of 16 (1,2,4,8,16) and 24 (1,2,3,4,6,8,12,24).',
        solution: {
          topic: 'HCF Practice 1',
          question: 'HCF(16, 24)',
          steps: [
            { lhs: '16', op: '=', rhs: '2⁴', note: 'Prime factors' },
            { lhs: '24', op: '=', rhs: '2³ × 3', note: 'Prime factors' },
            { lhs: 'HCF', op: '=', rhs: '2³ = 8', note: 'Lowest power of common prime 2' },
          ],
          answer: '8',
        },
      },
      {
        id: 'hcf-2',
        difficulty: 'Intermediate',
        prompt: 'Find the LCM of 6 and 8.',
        placeholder: 'e.g. 24',
        acceptedAnswers: ['24'],
        hint: '6 = 2 × 3 and 8 = 2³. Take highest powers.',
        solution: {
          topic: 'LCM Practice 2',
          question: 'LCM(6, 8)',
          steps: [
            { lhs: 'LCM', op: '=', rhs: '2³ × 3 = 24', note: 'First common multiple of 6 and 8' },
          ],
          answer: '24',
        },
      },
      {
        id: 'hcf-3',
        difficulty: 'Challenge',
        prompt: 'Two numbers have HCF = 4 and LCM = 48. If one number is 12, find the other number.',
        placeholder: 'e.g. 16',
        acceptedAnswers: ['16'],
        hint: 'Use a × b = HCF × LCM.',
        solution: {
          topic: 'HCF-LCM Relation Practice 3',
          question: 'Other number = (4 × 48) / 12',
          steps: [
            { lhs: '12 × b', op: '=', rhs: '4 × 48 = 192', note: 'Product equals HCF × LCM' },
            { lhs: 'b', op: '=', rhs: '192 ÷ 12 = 16', note: 'Divide by 12' },
          ],
          answer: '16',
        },
      },
    ],
  },
  {
    id: 'roman-numerals-rounding',
    title: 'Roman Numerals, Rounding & Estimation',
    category: 'Arithmetic',
    gradeBand: 'Class 3–5',
    summary: 'Read and write Roman numerals (I to M) and round numbers to nearest 10, 100, or 1000.',
    coreIdea:
      'Roman numerals combine seven symbols: I(1), V(5), X(10), L(50), C(100), D(500), M(1000). When a smaller symbol sits before a larger one, subtract (IV = 4, IX = 9, XL = 40, XC = 90). For rounding, look one digit right: 0–4 rounds down, 5–9 rounds up.',
    formulas: [
      {
        label: 'Roman Symbols',
        expression: 'I=1, V=5, X=10, L=50, C=100, D=500, M=1000',
        whenToUse: 'Never repeat I, X, C, or M more than 3 times in a row.',
      },
      {
        label: 'Rounding Rule',
        expression: 'Next digit 0–4 → keep same;   5–9 → add 1',
        whenToUse: 'Estimate sums and products quickly before exact calculation.',
      },
    ],
    commonMistakes: [
      'Writing 4 as IIII instead of IV or 49 as IL instead of XLIX.',
      'Checking the wrong digit when rounding to the nearest hundred (always inspect the tens digit).',
    ],
    workedExamples: [
      {
        topic: 'Converting to Roman Numerals',
        question: 'Write 94 and 249 in Roman numerals.',
        steps: [
          { lhs: '94', op: '=', rhs: '90 + 4 = XC + IV = XCIV', note: 'XC = 100 - 10, IV = 5 - 1' },
          { lhs: '249', op: '=', rhs: '200 + 40 + 9 = CC + XL + IX = CCXLIX', note: 'Break into place values' },
        ],
        answer: 'XCIV and CCXLIX',
      },
      {
        topic: 'Rounding to Nearest Hundred',
        question: 'Round 678 and 1,432 to the nearest 100.',
        steps: [
          { lhs: '678', op: ':', rhs: 'Tens digit is 7 (≥ 5) → round up to 700', note: 'Between 600 and 700' },
          { lhs: '1,432', op: ':', rhs: 'Tens digit is 3 (< 5) → round down to 1,400', note: 'Between 1,400 and 1,500' },
        ],
        answer: '700 and 1,400',
      },
    ],
    practiceProblems: [
      {
        id: 'rom-1',
        difficulty: 'Foundation',
        prompt: 'Write the Roman numeral XLIX as a regular number.',
        placeholder: 'e.g. 49',
        acceptedAnswers: ['49'],
        hint: 'XL = 40 and IX = 9.',
        solution: {
          topic: 'Roman Numeral Practice 1',
          question: 'XLIX',
          steps: [
            { lhs: 'Split', op: '=', rhs: 'XL (40) + IX (9) = 49', note: 'Add values' },
          ],
          answer: '49',
        },
      },
      {
        id: 'rom-2',
        difficulty: 'Intermediate',
        prompt: 'Round 846 to the nearest hundred.',
        placeholder: 'e.g. 800',
        acceptedAnswers: ['800'],
        hint: 'Look at the tens digit (4). Since 4 < 5, round down.',
        solution: {
          topic: 'Rounding Practice 2',
          question: 'Round 846 to nearest 100',
          steps: [
            { lhs: 'Tens digit', op: '=', rhs: '4 (< 5) → 800', note: 'Round down to 800' },
          ],
          answer: '800',
        },
      },
      {
        id: 'rom-3',
        difficulty: 'Challenge',
        prompt: 'Convert 74 into Roman numerals.',
        placeholder: 'e.g. LXXIV',
        acceptedAnswers: ['LXXIV', 'lxxiv'],
        hint: '70 = LXX and 4 = IV.',
        solution: {
          topic: 'Roman Numeral Practice 3',
          question: '74 in Roman numerals',
          steps: [
            { lhs: '70 + 4', op: '=', rhs: 'LXX + IV = LXXIV', note: 'Combine tens and ones' },
          ],
          answer: 'LXXIV',
        },
      },
    ],
  },
];
