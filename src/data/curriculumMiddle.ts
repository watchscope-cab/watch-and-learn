import type { MathTopic } from '../types/math';

export const MIDDLE_MATH_TOPICS: MathTopic[] = [
  {
    id: 'lines-angles-polygons',
    title: 'Lines, Angles, Triangles & Quadrilaterals',
    category: 'Geometry & Trig',
    gradeBand: 'Class 5–8',
    summary: 'Classify angles, solve parallel lines with transversals, and apply triangle & polygon angle-sum rules.',
    coreIdea:
      'Angles measure turn in degrees: acute (<90°), right (=90°), obtuse (90°–180°), straight (=180°), reflex (180°–360°). Parallel lines cut by a transversal create equal corresponding and alternate interior angles.',
    formulas: [
      {
        label: 'Angle Pairs',
        expression: 'Complementary: a + b = 90°,   Supplementary: a + b = 180°',
        whenToUse: 'Find missing angles in right angles or straight lines.',
      },
      {
        label: 'Polygon Interior Angle Sum',
        expression: 'Sum = (n - 2) × 180°',
        whenToUse: 'Triangle = 180°, Quadrilateral = 360°, Pentagon = 540°, Hexagon = 720°.',
      },
    ],
    commonMistakes: [
      'Confusing complementary (90°) with supplementary (180°).',
      'Assuming co-interior angles on parallel lines are equal instead of adding to 180°.',
    ],
    workedExamples: [
      {
        topic: 'Parallel Lines & Transversal',
        question: 'Two parallel lines are cut by a transversal. If one alternate interior angle is 62°, find its pair and the co-interior angle.',
        diagram: { type: 'parallel-transversal', caption: 'Parallel lines & transversal' },
        steps: [
          { lhs: 'Alternate interior', op: '=', rhs: '62°', note: 'Alternate interior angles are equal' },
          { lhs: 'Co-interior angle', op: '=', rhs: '180° - 62° = 118°', note: 'Co-interior angles sum to 180°' },
        ],
        answer: 'Alternate = 62°, Co-interior = 118°',
      },
      {
        topic: 'Supplementary Angles',
        question: 'Two supplementary angles are x and 2x + 30°. Find both angles.',
        diagram: { type: 'supplementary-angles', caption: 'Supplementary angles (180°)' },
        steps: [
          { lhs: 'x + (2x + 30°)', op: '=', rhs: '180°', note: 'Supplementary angles add to 180°' },
          { lhs: '3x', op: '=', rhs: '150° ⇒ x = 50°', note: 'Subtract 30° and divide by 3' },
          { lhs: 'Second angle', op: '=', rhs: '2(50°) + 30° = 130°', note: 'Check: 50° + 130° = 180°' },
        ],
        answer: '50° and 130°',
      },
    ],
    practiceProblems: [
      {
        id: 'lap-1',
        difficulty: 'Foundation',
        prompt: 'Find the complement of a 35° angle.',
        placeholder: 'e.g. 55',
        acceptedAnswers: ['55', '55°'],
        hint: 'Complementary angles add up to 90°.',
        solution: {
          topic: 'Complementary Angles Practice 1',
          question: '90° - 35°',
          diagram: { type: 'complementary-angles', caption: 'Complementary angles (90°)' },
          steps: [
            { lhs: 'Complement', op: '=', rhs: '90° - 35° = 55°', note: 'Sum must equal 90°' },
          ],
          answer: '55°',
        },
      },
      {
        id: 'lap-2',
        difficulty: 'Intermediate',
        prompt: 'Find the supplement of a 112° angle.',
        placeholder: 'e.g. 68',
        acceptedAnswers: ['68', '68°'],
        hint: 'Supplementary angles add up to 180°.',
        solution: {
          topic: 'Supplementary Angles Practice 2',
          question: '180° - 112°',
          diagram: { type: 'supplementary-angles', caption: 'Supplementary angles (180°)' },
          steps: [
            { lhs: 'Supplement', op: '=', rhs: '180° - 112° = 68°', note: 'Sum must equal 180°' },
          ],
          answer: '68°',
        },
      },
      {
        id: 'lap-3',
        difficulty: 'Challenge',
        prompt: 'In an isosceles triangle, the vertex angle is 40°. Find one base angle.',
        placeholder: 'e.g. 70',
        acceptedAnswers: ['70', '70°'],
        hint: 'Angles in a triangle sum to 180°, and both base angles are equal.',
        solution: {
          topic: 'Isosceles Triangle Angles Practice 3',
          question: 'Base angle when vertex angle = 40°',
          diagram: { type: 'isosceles-triangle', caption: 'Isosceles triangle' },
          steps: [
            { lhs: 'Sum of base angles', op: '=', rhs: '180° - 40° = 140°', note: 'Triangle angle sum = 180°' },
            { lhs: 'One base angle', op: '=', rhs: '140° ÷ 2 = 70°', note: 'Base angles are equal' },
          ],
          answer: '70°',
        },
      },
    ],
  },
  {
    id: 'simple-compound-interest',
    title: 'Simple & Compound Interest',
    category: 'Commercial Math',
    gradeBand: 'Class 6–8',
    summary: 'Calculate bank interest, total maturity amount, and compare simple vs. compound growth.',
    coreIdea:
      'Simple interest grows by the exact same amount each year because it is calculated only on the original principal (P). Compound interest earns interest on both the principal and past interest, creating exponential growth.',
    formulas: [
      {
        label: 'Simple Interest',
        expression: 'SI = (P × R × T) / 100,   A = P + SI',
        whenToUse: 'Loans or savings with flat annual interest.',
      },
      {
        label: 'Compound Interest (Annual)',
        expression: 'A = P(1 + R/100)ⁿ,   CI = A - P',
        whenToUse: 'Bank accounts and investments where interest compounds each year.',
      },
    ],
    commonMistakes: [
      'Reporting the total Amount (A) when the question asks only for Interest (SI or CI).',
      'Forgetting to convert months to years (e.g. 6 months = 0.5 years).',
    ],
    workedExamples: [
      {
        topic: 'Simple Interest',
        question: 'Find SI and Amount on $2000 at 6% per year for 3 years.',
        steps: [
          { lhs: 'SI', op: '=', rhs: '(2000 × 6 × 3) / 100 = $360', note: 'Apply (P×R×T)/100' },
          { lhs: 'Amount', op: '=', rhs: '2000 + 360 = $2360', note: 'A = P + SI' },
        ],
        answer: 'SI = $360, Amount = $2360',
      },
      {
        topic: 'Compound Interest',
        question: 'Find CI on $1000 at 10% per year for 2 years compounded annually.',
        steps: [
          { lhs: 'A', op: '=', rhs: '1000 × (1 + 10/100)² = 1000 × 1.21 = $1210', note: 'Compound growth factor' },
          { lhs: 'CI', op: '=', rhs: '1210 - 1000 = $210', note: 'Subtract original principal' },
        ],
        answer: 'CI = $210',
      },
    ],
    practiceProblems: [
      {
        id: 'sci-1',
        difficulty: 'Foundation',
        prompt: 'Find the simple interest on $500 at 4% per year for 2 years.',
        placeholder: 'e.g. 40',
        acceptedAnswers: ['40', '$40'],
        hint: 'Use SI = (P × R × T) / 100.',
        solution: {
          topic: 'Simple Interest Practice 1',
          question: 'P = $500, R = 4%, T = 2 yr',
          steps: [
            { lhs: 'SI', op: '=', rhs: '(500 × 4 × 2) / 100 = $40', note: 'Compute simple interest' },
          ],
          answer: '$40',
        },
      },
      {
        id: 'sci-2',
        difficulty: 'Intermediate',
        prompt: 'Find the total amount after 2 years if $1000 grows at 10% compound interest per year.',
        placeholder: 'e.g. 1210',
        acceptedAnswers: ['1210', '$1210'],
        hint: 'Multiply 1000 by 1.1 twice.',
        solution: {
          topic: 'Compound Interest Practice 2',
          question: 'A = 1000 × (1.1)²',
          steps: [
            { lhs: 'A', op: '=', rhs: '1000 × 1.21 = $1210', note: 'Apply compound formula' },
          ],
          answer: '$1210',
        },
      },
      {
        id: 'sci-3',
        difficulty: 'Challenge',
        prompt: 'At what simple interest rate (%) per year will $400 earn $60 in 3 years?',
        placeholder: 'e.g. 5',
        acceptedAnswers: ['5', '5%'],
        hint: 'Rearrange: R = (SI × 100) / (P × T).',
        solution: {
          topic: 'Interest Rate Practice 3',
          question: 'Find R when P=400, SI=60, T=3',
          steps: [
            { lhs: 'R', op: '=', rhs: '(60 × 100) / (400 × 3) = 6000 / 1200 = 5%', note: 'Solve for rate R' },
          ],
          answer: '5%',
        },
      },
    ],
  },
  {
    id: 'direct-inverse-proportion',
    title: 'Direct & Inverse Proportion',
    category: 'Commercial Math',
    gradeBand: 'Class 7–8',
    summary: 'Model quantities that rise together (direct) or trade off against each other (inverse).',
    coreIdea:
      'In direct proportion, both values grow or shrink at the same ratio (x/y is constant, e.g. more pens cost more money). In inverse proportion, one increases as the other decreases (x × y is constant, e.g. more workers finish a job in less time).',
    formulas: [
      {
        label: 'Direct Proportion',
        expression: 'x₁ / y₁ = x₂ / y₂',
        whenToUse: 'Cost & quantity, distance & time at fixed speed.',
      },
      {
        label: 'Inverse Proportion',
        expression: 'x₁ × y₁ = x₂ × y₂',
        whenToUse: 'Workers & days, speed & travel time for fixed distance.',
      },
    ],
    commonMistakes: [
      'Using direct proportion for workers-and-days problems (doubling workers halves the time, not doubles it!).',
    ],
    workedExamples: [
      {
        topic: 'Inverse Proportion (Workers & Days)',
        question: '6 workers paint a wall in 12 days. How long will 9 workers take?',
        steps: [
          { lhs: 'Constant product', op: '=', rhs: '6 × 12 = 72 worker-days', note: 'Total work stays fixed' },
          { lhs: 'Days for 9', op: '=', rhs: '72 ÷ 9 = 8 days', note: 'Inverse proportion' },
        ],
        answer: '8 days',
      },
      {
        topic: 'Direct Proportion (Fuel & Distance)',
        question: 'A car travels 120 km on 8 L of fuel. How far on 14 L?',
        steps: [
          { lhs: 'Rate', op: '=', rhs: '120 / 8 = 15 km/L', note: 'Find unit rate' },
          { lhs: 'Distance', op: '=', rhs: '15 × 14 = 210 km', note: 'Multiply by 14 L' },
        ],
        answer: '210 km',
      },
    ],
    practiceProblems: [
      {
        id: 'dip-1',
        difficulty: 'Foundation',
        prompt: 'If 5 pens cost $15, how much do 8 pens cost?',
        placeholder: 'e.g. 24',
        acceptedAnswers: ['24', '$24'],
        hint: 'Direct proportion: find cost of 1 pen first.',
        solution: {
          topic: 'Direct Proportion Practice 1',
          question: '5 pens = $15, find 8 pens',
          steps: [
            { lhs: '1 pen', op: '=', rhs: '$15 ÷ 5 = $3', note: 'Unit rate' },
            { lhs: '8 pens', op: '=', rhs: '8 × $3 = $24', note: 'Multiply by 8' },
          ],
          answer: '$24',
        },
      },
      {
        id: 'dip-2',
        difficulty: 'Intermediate',
        prompt: '4 pipes fill a tank in 15 hours. How many hours will 6 pipes take?',
        placeholder: 'e.g. 10',
        acceptedAnswers: ['10'],
        hint: 'Inverse proportion: 4 × 15 = 6 × t.',
        solution: {
          topic: 'Inverse Proportion Practice 2',
          question: '4 × 15 = 6 × t',
          steps: [
            { lhs: 't', op: '=', rhs: '60 ÷ 6 = 10 hours', note: 'Total pipe-hours = 60' },
          ],
          answer: '10 hours',
        },
      },
      {
        id: 'dip-3',
        difficulty: 'Challenge',
        prompt: 'At 60 km/h a trip takes 4 hours. How fast (in km/h) must you drive to do it in 3 hours?',
        placeholder: 'e.g. 80',
        acceptedAnswers: ['80'],
        hint: 'Total distance = speed × time = 240 km.',
        solution: {
          topic: 'Inverse Speed Practice 3',
          question: '60 × 4 = s × 3',
          steps: [
            { lhs: 'Distance', op: '=', rhs: '60 × 4 = 240 km', note: 'Fixed distance' },
            { lhs: 'New speed', op: '=', rhs: '240 ÷ 3 = 80 km/h', note: 'Divide by new time' },
          ],
          answer: '80 km/h',
        },
      },
    ],
  },
  {
    id: 'squares-cubes-roots',
    title: 'Squares, Cubes & Roots',
    category: 'Arithmetic',
    gradeBand: 'Class 6–8',
    summary: 'Compute perfect squares, cubes, square roots, and cube roots by prime factorization.',
    coreIdea:
      'Squaring multiplies a number by itself (n² = n × n), while cubing uses three copies (n³ = n × n × n). Roots reverse those operations: group prime factors in pairs for √ and in triples for ∛.',
    formulas: [
      {
        label: 'Square & Cube Roots',
        expression: '√(a²) = a,   ∛(a³) = a  (for a ≥ 0)',
        whenToUse: 'Use prime factorization to simplify exact roots quickly.',
      },
      {
        label: 'Square of a Binomial',
        expression: '(a + b)² = a² + 2ab + b²',
        whenToUse: 'Square numbers mentally (e.g. 21² = (20+1)² = 441).',
      },
    ],
    commonMistakes: [
      'Confusing √x with x ÷ 2 (√16 is 4, not 8).',
      'Assuming negative numbers have real square roots (they do not; only odd roots like ∛(-8) = -2 are real).',
    ],
    workedExamples: [
      {
        topic: 'Square Root by Prime Factorization',
        question: 'Find √144 and ∛216.',
        steps: [
          { lhs: '144', op: '=', rhs: '2⁴ × 3² ⇒ √144 = 2² × 3 = 12', note: 'Halve each exponent' },
          { lhs: '216', op: '=', rhs: '2³ × 3³ ⇒ ∛216 = 2 × 3 = 6', note: 'Divide each exponent by 3' },
        ],
        answer: '√144 = 12, ∛216 = 6',
      },
      {
        topic: 'Mental Square Check',
        question: 'Compute 15² + 8² and find its square root.',
        steps: [
          { lhs: '15² + 8²', op: '=', rhs: '225 + 64 = 289', note: 'Add squares' },
          { lhs: '√289', op: '=', rhs: '17', note: '17 × 17 = 289' },
        ],
        answer: '17',
      },
    ],
    practiceProblems: [
      {
        id: 'sqr-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: √81 + 4²',
        placeholder: 'e.g. 25',
        acceptedAnswers: ['25'],
        hint: '√81 = 9 and 4² = 16.',
        solution: {
          topic: 'Roots Practice 1',
          question: '√81 + 4²',
          steps: [
            { lhs: '', op: '=', rhs: '9 + 16 = 25', note: 'Evaluate root and power then add' },
          ],
          answer: '25',
        },
      },
      {
        id: 'sqr-2',
        difficulty: 'Intermediate',
        prompt: 'Find the cube root: ∛125',
        placeholder: 'e.g. 5',
        acceptedAnswers: ['5'],
        hint: 'Which number multiplied by itself 3 times equals 125?',
        solution: {
          topic: 'Cube Root Practice 2',
          question: '∛125',
          steps: [
            { lhs: '5 × 5 × 5', op: '=', rhs: '125 ⇒ ∛125 = 5', note: 'Exact perfect cube' },
          ],
          answer: '5',
        },
      },
      {
        id: 'sqr-3',
        difficulty: 'Challenge',
        prompt: 'Find the smallest positive integer by which 18 must be multiplied to make a perfect square.',
        placeholder: 'e.g. 2',
        acceptedAnswers: ['2'],
        hint: '18 = 2 × 3². Pair up the unpaired factor.',
        solution: {
          topic: 'Perfect Square Practice 3',
          question: 'Make 18 a perfect square',
          steps: [
            { lhs: '18', op: '=', rhs: '2¹ × 3²', note: '2 is unpaired' },
            { lhs: '18 × 2', op: '=', rhs: '36 = 6²', note: 'Multiply by 2 to pair all primes' },
          ],
          answer: '2',
        },
      },
    ],
  },
  {
    id: 'speed-distance-time',
    title: 'Speed, Distance, Time & Work',
    category: 'Commercial Math',
    gradeBand: 'Class 6–9',
    summary: 'Solve motion problems (km/h ↔ m/s), average speed, and combined work-rate problems.',
    coreIdea:
      'Speed measures distance covered per unit time. Always make sure distance and time share matching units before dividing. For combined work problems, add individual rates (fraction of the job done per hour).',
    formulas: [
      {
        label: 'D · S · T Triangle',
        expression: 'Speed = Distance / Time,   Distance = Speed × Time',
        whenToUse: 'Use unit conversion: km/h × (5/18) = m/s.',
      },
      {
        label: 'Combined Work Rate',
        expression: '1/T = 1/A + 1/B',
        whenToUse: 'Find how fast two people or pipes finish a job working together.',
      },
    ],
    commonMistakes: [
      'Taking the simple average of two speeds for equal distances instead of Total Distance / Total Time.',
      'Mixing kilometers with minutes instead of hours.',
    ],
    workedExamples: [
      {
        topic: 'Speed Unit Conversion',
        question: 'Convert 72 km/h to m/s and find how far it travels in 15 seconds.',
        steps: [
          { lhs: 'm/s', op: '=', rhs: '72 × (5 / 18) = 20 m/s', note: 'Multiply km/h by 5/18' },
          { lhs: 'Distance', op: '=', rhs: '20 × 15 = 300 m', note: 'Distance = Speed × Time' },
        ],
        answer: '20 m/s (300 m in 15 s)',
      },
      {
        topic: 'Work & Time Together',
        question: 'A finishes a job in 6 days, B in 12 days. Working together, how many days do they take?',
        steps: [
          { lhs: 'Combined rate', op: '=', rhs: '1/6 + 1/12 = 3/12 = 1/4 job/day', note: 'Add daily fractions' },
          { lhs: 'Time', op: '=', rhs: '1 ÷ (1/4) = 4 days', note: 'Take reciprocal of rate' },
        ],
        answer: '4 days',
      },
    ],
    practiceProblems: [
      {
        id: 'sdt-1',
        difficulty: 'Foundation',
        prompt: 'A cyclist rides 45 km in 3 hours. Find the average speed in km/h.',
        placeholder: 'e.g. 15',
        acceptedAnswers: ['15', '15 km/h'],
        hint: 'Speed = Distance ÷ Time.',
        solution: {
          topic: 'Speed Practice 1',
          question: '45 km ÷ 3 h',
          steps: [
            { lhs: 'Speed', op: '=', rhs: '45 / 3 = 15 km/h', note: 'Divide distance by time' },
          ],
          answer: '15 km/h',
        },
      },
      {
        id: 'sdt-2',
        difficulty: 'Intermediate',
        prompt: 'Convert 36 km/h into m/s.',
        placeholder: 'e.g. 10',
        acceptedAnswers: ['10', '10 m/s'],
        hint: 'Multiply by 5/18.',
        solution: {
          topic: 'Speed Conversion Practice 2',
          question: '36 × 5/18',
          steps: [
            { lhs: 'm/s', op: '=', rhs: '36 × (5 / 18) = 10 m/s', note: 'Convert km/h to m/s' },
          ],
          answer: '10 m/s',
        },
      },
      {
        id: 'sdt-3',
        difficulty: 'Challenge',
        prompt: 'Tap A fills a tank in 4 hours and Tap B fills it in 12 hours. How many hours together?',
        placeholder: 'e.g. 3',
        acceptedAnswers: ['3'],
        hint: 'Add rates: 1/4 + 1/12.',
        solution: {
          topic: 'Combined Work Practice 3',
          question: '1/T = 1/4 + 1/12',
          steps: [
            { lhs: '1/T', op: '=', rhs: '3/12 + 1/12 = 4/12 = 1/3', note: 'Sum hourly rates' },
            { lhs: 'T', op: '=', rhs: '3 hours', note: 'Take reciprocal' },
          ],
          answer: '3 hours',
        },
      },
    ],
  },
  {
    id: 'data-handling-graphs',
    title: 'Data Handling, Bar Graphs & Pie Charts',
    category: 'Statistics & Calculus',
    gradeBand: 'Class 4–8',
    summary: 'Organize raw data using tally charts, frequency tables, ranges, bar graphs, and pie-chart angles.',
    coreIdea:
      'Graphs turn lists of numbers into clear visual comparisons. In a pie chart, the full circle equals 360°, so each category’s slice angle is proportional to its fraction of the total.',
    formulas: [
      {
        label: 'Pie Chart Sector Angle',
        expression: 'Angle = (Category Value / Total) × 360°',
        whenToUse: 'Draw or read slices of a circle (pie) chart.',
      },
      {
        label: 'Data Range',
        expression: 'Range = Maximum - Minimum',
        whenToUse: 'Measure how spread out the dataset is.',
      },
    ],
    commonMistakes: [
      'Multiplying by 100 instead of 360° when finding pie-chart central angles.',
      'Forgetting to check that all pie-chart angles add up to exactly 360°.',
    ],
    workedExamples: [
      {
        topic: 'Pie Chart Central Angle',
        question: 'Out of 40 students, 10 prefer soccer. Find the central angle for soccer on a pie chart.',
        steps: [
          { lhs: 'Fraction', op: '=', rhs: '10 / 40 = 1/4', note: 'Category over total' },
          { lhs: 'Angle', op: '=', rhs: '(1/4) × 360° = 90°', note: 'Multiply by full circle 360°' },
        ],
        answer: '90°',
      },
      {
        topic: 'Range & Frequency',
        question: 'Find the range of quiz scores: 12, 18, 9, 25, 16, 14.',
        steps: [
          { lhs: 'Max & Min', op: ':', rhs: 'Max = 25, Min = 9', note: 'Locate extremes' },
          { lhs: 'Range', op: '=', rhs: '25 - 9 = 16', note: 'Max minus Min' },
        ],
        answer: '16',
      },
    ],
    practiceProblems: [
      {
        id: 'data-1',
        difficulty: 'Foundation',
        prompt: 'Find the range of: 8, 15, 3, 21, 12.',
        placeholder: 'e.g. 18',
        acceptedAnswers: ['18'],
        hint: 'Subtract the smallest value from the largest.',
        solution: {
          topic: 'Range Practice 1',
          question: 'Range of 8, 15, 3, 21, 12',
          steps: [
            { lhs: 'Range', op: '=', rhs: '21 - 3 = 18', note: 'Max - Min' },
          ],
          answer: '18',
        },
      },
      {
        id: 'data-2',
        difficulty: 'Intermediate',
        prompt: 'In a pie chart of 36 items, a category has 9 items. What is its angle in degrees?',
        placeholder: 'e.g. 90',
        acceptedAnswers: ['90', '90°'],
        hint: '(9 / 36) × 360°.',
        solution: {
          topic: 'Pie Chart Practice 2',
          question: '(9 / 36) × 360°',
          steps: [
            { lhs: 'Angle', op: '=', rhs: '(1/4) × 360° = 90°', note: 'Quarter of a full circle' },
          ],
          answer: '90°',
        },
      },
      {
        id: 'data-3',
        difficulty: 'Challenge',
        prompt: 'If a pie chart slice measures 72° out of 100 total votes, how many votes does it represent?',
        placeholder: 'e.g. 20',
        acceptedAnswers: ['20'],
        hint: 'Find (72 / 360) × 100.',
        solution: {
          topic: 'Pie Chart Votes Practice 3',
          question: '(72 / 360) × 100',
          steps: [
            { lhs: 'Fraction', op: '=', rhs: '72 / 360 = 1/5', note: 'Simplify fraction of circle' },
            { lhs: 'Votes', op: '=', rhs: '(1/5) × 100 = 20 votes', note: 'Multiply by total votes' },
          ],
          answer: '20',
        },
      },
    ],
  },
  {
    id: 'linear-inequalities',
    title: 'Linear Inequalities & Number Line',
    category: 'Algebra',
    gradeBand: 'Class 7–11',
    summary: 'Solve <, ≤, >, ≥ inequalities, graph intervals, and handle the negative-multiplication flip rule.',
    coreIdea:
      'Solve linear inequalities exactly like linear equations — with one golden exception: whenever you multiply or divide both sides by a negative number, FLIP the inequality sign.',
    formulas: [
      {
        label: 'Negative Flip Rule',
        expression: 'If -ax < b (a > 0), then x > -b/a',
        whenToUse: 'Any time you multiply or divide across an inequality by a negative number.',
      },
      {
        label: 'Interval Notation',
        expression: 'a ≤ x < b ⇒ [a, b)',
        whenToUse: 'Square bracket [ ] includes the endpoint; round bracket ( ) excludes it.',
      },
    ],
    commonMistakes: [
      'Forgetting to reverse < to > when dividing by a negative coefficient.',
      'Flipping the inequality sign when subtracting a number (only multiplying/dividing by a negative flips it!).',
    ],
    workedExamples: [
      {
        topic: 'Linear Inequality with Negative Flip',
        question: 'Solve: -3x + 5 ≤ 17',
        steps: [
          { lhs: '-3x', op: '≤', rhs: '12', note: 'Subtract 5 from both sides (no flip)' },
          { lhs: 'x', op: '≥', rhs: '-4', note: 'Divide by -3 and FLIP ≤ to ≥' },
        ],
        answer: 'x ≥ -4  (or [-4, ∞))',
      },
      {
        topic: 'Compound Inequality',
        question: 'Solve: 1 < 2x - 3 ≤ 7',
        steps: [
          { lhs: '4 < 2x', op: '≤', rhs: '10', note: 'Add 3 to all three parts' },
          { lhs: '2 < x', op: '≤', rhs: '5', note: 'Divide all three parts by 2' },
        ],
        answer: '2 < x ≤ 5  (or (2, 5])',
      },
    ],
    practiceProblems: [
      {
        id: 'ineq-1',
        difficulty: 'Foundation',
        prompt: 'If 2x + 3 > 11, what is the smallest integer value of x?',
        placeholder: 'e.g. 5',
        acceptedAnswers: ['5'],
        hint: 'Solve 2x > 8 to get x > 4.',
        solution: {
          topic: 'Inequality Practice 1',
          question: '2x + 3 > 11',
          steps: [
            { lhs: '2x', op: '>', rhs: '8 ⇒ x > 4', note: 'Subtract 3, divide by 2' },
            { lhs: 'Smallest integer', op: '=', rhs: '5', note: 'Strictly greater than 4' },
          ],
          answer: '5',
        },
      },
      {
        id: 'ineq-2',
        difficulty: 'Intermediate',
        prompt: 'Solve -2x < 10. Enter the largest integer NOT allowed (the boundary value).',
        placeholder: 'e.g. -5',
        acceptedAnswers: ['-5'],
        hint: 'Divide by -2 and flip the inequality sign: x > -5.',
        solution: {
          topic: 'Inequality Flip Practice 2',
          question: '-2x < 10',
          steps: [
            { lhs: 'x', op: '>', rhs: '-5', note: 'Flip < to > when dividing by -2' },
          ],
          answer: 'x > -5 (boundary -5)',
        },
      },
      {
        id: 'ineq-3',
        difficulty: 'Challenge',
        prompt: 'How many integers satisfy 3 ≤ 2x - 1 ≤ 9?',
        placeholder: 'e.g. 4',
        acceptedAnswers: ['4'],
        hint: 'Solve to get 2 ≤ x ≤ 5, then count 2, 3, 4, 5.',
        solution: {
          topic: 'Compound Inequality Practice 3',
          question: '3 ≤ 2x - 1 ≤ 9',
          steps: [
            { lhs: '4 ≤ 2x', op: '≤', rhs: '10', note: 'Add 1 across' },
            { lhs: '2 ≤ x', op: '≤', rhs: '5', note: 'Divide by 2 ⇒ {2, 3, 4, 5} (4 integers)' },
          ],
          answer: '4',
        },
      },
    ],
  },
];
