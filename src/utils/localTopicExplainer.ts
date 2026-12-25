import type { MathSolution } from '../types/math';
import { MATH_TOPICS } from '../data/curriculum.ts';
import { findGeometryFigureByAlias } from '../data/geometryFigures.ts';

interface TopicGuideSpec {
  aliases: string[];
  solution: MathSolution;
}

const EXTRA_TOPIC_GUIDES: TopicGuideSpec[] = [
  {
    aliases: ['prime number', 'prime numbers', 'prime', 'primes'],
    solution: {
      kind: 'topic',
      topic: 'Prime Numbers',
      definition:
        'A prime number is a natural number greater than 1 that has exactly two positive factors: 1 and itself.',
      explanation:
        'Because a prime cannot be divided evenly by any other whole number, primes are the building blocks of all integers. The number 1 is neither prime nor composite (it has only one factor). The number 2 is the smallest and only even prime number.',
      keyFormula: 'Factors of p = {1, p}  (where p > 1)',
      question: 'Check whether 17 and 18 are prime numbers.',
      steps: [
        { lhs: 'Test 17', op: ':', rhs: 'Check divisors 2, 3, 4 (since √17 ≈ 4.1)', note: 'Only need to test up to √n' },
        { lhs: '17 ÷ 2, 3, 4', op: '→', rhs: 'All leave remainders', note: '17 has only factors 1 and 17' },
        { lhs: 'Test 18', op: ':', rhs: '18 ÷ 2 = 9', note: 'Factors include 1, 2, 3, 6, 9, 18' },
        { lhs: 'Conclusion', op: '∴', rhs: '17 is prime; 18 is composite', note: 'More than 2 factors means composite' },
      ],
      answer: '17 is Prime, 18 is Composite',
    },
  },
  {
    aliases: ['composite number', 'composite numbers', 'composite'],
    solution: {
      kind: 'topic',
      topic: 'Composite Numbers',
      definition:
        'A composite number is a natural number greater than 1 that has more than two positive factors.',
      explanation:
        'Every composite number can be written as a product of smaller prime numbers (called prime factorization). Examples include 4, 6, 8, 9, 10, and 12. The numbers 0 and 1 are neither prime nor composite.',
      keyFormula: 'n = a × b  (with 1 < a, b < n)',
      question: 'Find all factors of 12 and write its prime factorization.',
      steps: [
        { lhs: 'Factors of 12', op: '=', rhs: '1, 2, 3, 4, 6, 12', note: '6 factors (more than 2), so 12 is composite' },
        { lhs: '12', op: '=', rhs: '2 × 6', note: 'Divide by smallest prime 2' },
        { lhs: '12', op: '=', rhs: '2 × 2 × 3', note: 'Factor 6 into primes 2 × 3' },
        { lhs: '12', op: '=', rhs: '2² × 3', note: 'Write using exponents' },
      ],
      answer: '12 = 2² × 3 (Composite)',
    },
  },
  {
    aliases: ['lcm', 'hcf', 'gcd', 'lcm and hcf', 'hcf and lcm', 'gcd and lcm', 'least common multiple', 'highest common factor', 'greatest common divisor'],
    solution: {
      kind: 'topic',
      topic: 'LCM & HCF (GCD)',
      definition:
        'HCF (Highest Common Factor) is the largest number that divides two or more numbers evenly. LCM (Least Common Multiple) is the smallest positive number that is a multiple of both.',
      explanation:
        'Use prime factorization to find both quickly: HCF multiplies the lowest powers of common primes, while LCM multiplies the highest powers of all primes present. For any two numbers a and b, HCF(a, b) × LCM(a, b) = a × b.',
      keyFormula: 'HCF(a, b) × LCM(a, b) = a × b',
      question: 'Find the HCF and LCM of 12 and 18.',
      steps: [
        { lhs: '12', op: '=', rhs: '2² × 3¹', note: 'Prime factorization of 12' },
        { lhs: '18', op: '=', rhs: '2¹ × 3²', note: 'Prime factorization of 18' },
        { lhs: 'HCF', op: '=', rhs: '2¹ × 3¹ = 6', note: 'Lowest power of common primes' },
        { lhs: 'LCM', op: '=', rhs: '2² × 3² = 36', note: 'Highest power of every prime' },
      ],
      answer: 'HCF = 6, LCM = 36',
    },
  },
  {
    aliases: ['simple interest', 'si'],
    solution: {
      kind: 'topic',
      topic: 'Simple Interest',
      definition:
        'Simple interest is the extra money earned or paid calculated only on the original principal amount over time.',
      explanation:
        'Unlike compound interest, the interest added each year does not change. Multiply the principal (P), annual interest rate in percent (R), and time in years (T), then divide by 100. Add the interest back to P to get the total amount (A).',
      keyFormula: 'SI = (P × R × T) / 100,   Amount = P + SI',
      question: 'Find the simple interest and total amount on $1000 at 5% per year for 3 years.',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'P = $1000, R = 5%, T = 3 years', note: 'List principal, rate, and time' },
        { lhs: 'SI', op: '=', rhs: '(1000 × 5 × 3) / 100', note: 'Substitute into (P × R × T) / 100' },
        { lhs: 'SI', op: '=', rhs: '15000 / 100 = $150', note: 'Simplify fraction' },
        { lhs: 'Amount', op: '=', rhs: '1000 + 150 = $1150', note: 'Total = Principal + Simple Interest' },
      ],
      answer: 'SI = $150, Amount = $1150',
    },
  },
  {
    aliases: ['compound interest', 'ci'],
    solution: {
      kind: 'topic',
      topic: 'Compound Interest',
      definition:
        'Compound interest is interest calculated on both the initial principal and the accumulated interest from previous periods.',
      explanation:
        'Because interest earns more interest each period, the balance grows faster than simple interest over time. Use the formula to find the total amount A first, then subtract the principal P to get the compound interest (CI).',
      keyFormula: 'A = P × (1 + R/100)ⁿ,   CI = A - P',
      question: 'Find the compound interest on $1000 at 10% per year for 2 years (compounded annually).',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'P = $1000, R = 10%, n = 2 years', note: 'Identify values' },
        { lhs: 'A', op: '=', rhs: '1000 × (1 + 10/100)²', note: 'Substitute into compound formula' },
        { lhs: 'A', op: '=', rhs: '1000 × (1.1)² = 1000 × 1.21 = $1210', note: 'Compute growth factor' },
        { lhs: 'CI', op: '=', rhs: '1210 - 1000 = $210', note: 'Subtract principal from amount' },
      ],
      answer: 'CI = $210 (Amount = $1210)',
    },
  },
  {
    aliases: ['profit and loss', 'profit & loss', 'profit loss', 'profit', 'loss', 'discount'],
    solution: {
      kind: 'topic',
      topic: 'Profit & Loss',
      definition:
        'Profit is the money gained when the selling price (SP) is greater than the cost price (CP). Loss occurs when the selling price is less than the cost price.',
      explanation:
        'Always compare profit or loss against the Cost Price (CP) to calculate the percentage. A markup raises the price, while a discount reduces the marked price.',
      keyFormula: 'Profit % = (Profit / CP) × 100,   Loss % = (Loss / CP) × 100',
      question: 'A bag is bought for $400 and sold for $500. Find the profit percent.',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'CP = $400, SP = $500', note: 'SP > CP, so there is a profit' },
        { lhs: 'Profit', op: '=', rhs: '500 - 400 = $100', note: 'Profit = SP - CP' },
        { lhs: 'Profit %', op: '=', rhs: '(100 / 400) × 100', note: 'Divide profit by cost price' },
        { lhs: 'Profit %', op: '=', rhs: '25%', note: 'Convert to percentage' },
      ],
      answer: '25% Profit ($100)',
    },
  },
  {
    aliases: ['probability', 'chance'],
    solution: {
      kind: 'topic',
      topic: 'Probability',
      definition:
        'Probability measures how likely an event is to happen, expressed as a number between 0 (impossible) and 1 (certain).',
      explanation:
        'Count how many outcomes match what you want (favorable outcomes) and divide by the total number of equally likely outcomes. Probability can be written as a fraction, decimal, or percentage.',
      keyFormula: 'P(Event) = Favorable Outcomes / Total Outcomes',
      question: 'A bag has 3 red and 5 blue balls. Find the probability of picking a red ball.',
      steps: [
        { lhs: 'Total balls', op: '=', rhs: '3 + 5 = 8', note: 'Count all possible outcomes' },
        { lhs: 'Favorable', op: '=', rhs: '3', note: 'Number of red balls' },
        { lhs: 'P(Red)', op: '=', rhs: '3/8', note: 'Favorable ÷ Total outcomes' },
        { lhs: 'Decimal', op: '=', rhs: '0.375 = 37.5%', note: 'Optional decimal/percent form' },
      ],
      answer: '3/8 (37.5%)',
    },
  },
  {
    aliases: ['mean', 'median', 'mode', 'average', 'averages', 'mean median mode', 'statistics'],
    solution: {
      kind: 'topic',
      topic: 'Mean, Median & Mode',
      definition:
        'Mean is the arithmetic average of a data set, Median is the middle value when sorted in order, and Mode is the value that appears most often.',
      explanation:
        'Use the Mean for balanced data, the Median when extreme outliers skew the data, and the Mode to find the most common category or score. Always sort the numbers from smallest to largest before finding the Median.',
      keyFormula: 'Mean = (Sum of values) / (Number of values)',
      question: 'Find the mean, median, and mode of: 4, 2, 7, 4, 8.',
      steps: [
        { lhs: 'Sorted', op: ':', rhs: '2, 4, 4, 7, 8', note: 'Order values from least to greatest' },
        { lhs: 'Mean', op: '=', rhs: '(2 + 4 + 4 + 7 + 8) / 5 = 25/5 = 5', note: 'Sum divided by count (5)' },
        { lhs: 'Median', op: '=', rhs: '4', note: 'The middle (3rd) value in sorted list' },
        { lhs: 'Mode', op: '=', rhs: '4', note: 'Appears twice (most frequent)' },
      ],
      answer: 'Mean = 5, Median = 4, Mode = 4',
    },
  },
  {
    aliases: ['pythagoras', 'pythagoras theorem', 'pythagorean theorem', 'pythagorean'],
    solution: {
      kind: 'topic',
      topic: 'Pythagoras Theorem',
      definition:
        'In any right-angled triangle, the square of the hypotenuse (longest side, opposite the 90° angle) equals the sum of the squares of the other two sides.',
      explanation:
        'Use this theorem to find a missing side of a right triangle whenever you know the other two sides. Side c must always be the hypotenuse across from the right angle.',
      keyFormula: 'a² + b² = c²',
      question: 'Find the hypotenuse c of a right triangle with legs a = 6 cm and b = 8 cm.',
      steps: [
        { lhs: 'Formula', op: ':', rhs: 'a² + b² = c²', note: 'Write Pythagoras Theorem' },
        { lhs: 'c²', op: '=', rhs: '6² + 8² = 36 + 64', note: 'Substitute legs a = 6, b = 8' },
        { lhs: 'c²', op: '=', rhs: '100', note: 'Add squares' },
        { lhs: 'c', op: '=', rhs: '√100 = 10 cm', note: 'Take positive square root' },
      ],
      answer: '10 cm',
    },
  },
  {
    aliases: ['trigonometry', 'trig', 'sine cosine tangent', 'sin cos tan', 'sohcahtoa'],
    solution: {
      kind: 'topic',
      topic: 'Trigonometry (SOH-CAH-TOA)',
      definition:
        'Trigonometry studies the relationship between the angles and side lengths of right-angled triangles using ratios: sine (sin), cosine (cos), and tangent (tan).',
      explanation:
        'Label the three sides relative to the acute angle θ: Opposite (across from θ), Adjacent (next to θ), and Hypotenuse (longest side). Then remember SOH-CAH-TOA to pick the right ratio.',
      keyFormula: 'sin θ = Opp/Hyp,   cos θ = Adj/Hyp,   tan θ = Opp/Adj',
      question: 'In a right triangle with Opposite = 3 and Adjacent = 4, find tan θ and sin θ.',
      steps: [
        { lhs: 'Hypotenuse', op: '=', rhs: '√(3² + 4²) = √25 = 5', note: 'Use Pythagoras to get Hyp' },
        { lhs: 'tan θ', op: '=', rhs: 'Opp/Adj = 3/4', note: 'Apply TOA ratio' },
        { lhs: 'sin θ', op: '=', rhs: 'Opp/Hyp = 3/5', note: 'Apply SOH ratio' },
        { lhs: 'cos θ', op: '=', rhs: 'Adj/Hyp = 4/5', note: 'Apply CAH ratio' },
      ],
      answer: 'tan θ = 3/4, sin θ = 3/5, cos θ = 4/5',
    },
  },
  {
    aliases: ['arithmetic progression', 'ap', 'arithmetic sequence'],
    solution: {
      kind: 'topic',
      topic: 'Arithmetic Progression (AP)',
      definition:
        'An arithmetic progression is a sequence of numbers where the difference between any two consecutive terms is always constant (called the common difference, d).',
      explanation:
        'Start at the first term a and add d repeatedly to build the sequence. Use the nth-term formula to jump straight to any position without listing every term before it.',
      keyFormula: 'aₙ = a + (n - 1)d,   Sₙ = (n/2) × (2a + (n - 1)d)',
      question: 'Find the 10th term of the AP: 3, 7, 11, 15, ...',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'a = 3, d = 7 - 3 = 4, n = 10', note: 'First term, common difference, position' },
        { lhs: 'a₁₀', op: '=', rhs: '3 + (10 - 1) × 4', note: 'Substitute into aₙ = a + (n - 1)d' },
        { lhs: 'a₁₀', op: '=', rhs: '3 + 9 × 4 = 3 + 36', note: 'Multiply before adding' },
        { lhs: 'a₁₀', op: '=', rhs: '39', note: '10th term of the sequence' },
      ],
      answer: 'a₁₀ = 39',
    },
  },
  {
    aliases: ['geometric progression', 'gp', 'geometric sequence'],
    solution: {
      kind: 'topic',
      topic: 'Geometric Progression (GP)',
      definition:
        'A geometric progression is a sequence of numbers where each term after the first is found by multiplying the previous term by a fixed non-zero number called the common ratio (r).',
      explanation:
        'Use the nth-term formula with powers of r to compute far-out terms quickly. Divide any term by the previous term to verify the common ratio r.',
      keyFormula: 'aₙ = a × r^(n - 1)',
      question: 'Find the 5th term of the GP: 2, 6, 18, ...',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'a = 2, r = 6/2 = 3, n = 5', note: 'First term, common ratio, position' },
        { lhs: 'a₅', op: '=', rhs: '2 × 3^(5 - 1)', note: 'Substitute into aₙ = a × r^(n - 1)' },
        { lhs: 'a₅', op: '=', rhs: '2 × 3⁴ = 2 × 81', note: 'Evaluate power first' },
        { lhs: 'a₅', op: '=', rhs: '162', note: '5th term of the sequence' },
      ],
      answer: 'a₅ = 162',
    },
  },
  {
    aliases: ['logarithm', 'logarithms', 'log', 'logs'],
    solution: {
      kind: 'topic',
      topic: 'Logarithms',
      definition:
        'A logarithm answers the question: "To what exponent must a base b be raised to produce a given number x?"',
      explanation:
        'Logarithms are the inverse (opposite) of exponents. When no base is written, log(x) usually means base 10, while ln(x) means base e (≈ 2.718).',
      keyFormula: 'log_b(x) = y  ⟺  b^y = x',
      question: 'Evaluate log₂(32) and log₁₀(1000).',
      steps: [
        { lhs: 'log₂(32) = y', op: '⇒', rhs: '2^y = 32', note: 'Rewrite in exponential form' },
        { lhs: '2⁵', op: '=', rhs: '32', note: '2×2×2×2×2 = 32, so y = 5' },
        { lhs: 'log₁₀(1000)', op: '⇒', rhs: '10^k = 1000 = 10³', note: 'Count zeros for base-10 log' },
        { lhs: 'Values', op: '=', rhs: 'log₂(32) = 5, log₁₀(1000) = 3', note: 'Final answers' },
      ],
      answer: 'log₂(32) = 5, log₁₀(1000) = 3',
    },
  },
  {
    aliases: ['matrix', 'matrices'],
    solution: {
      kind: 'topic',
      topic: 'Matrices',
      definition:
        'A matrix is a rectangular grid of numbers arranged in rows and columns inside brackets, used to organize data and solve systems of equations.',
      explanation:
        'A matrix with m rows and n columns has size (order) m × n. To add or subtract two matrices, they must have the exact same size—just add or subtract matching entries in the same positions.',
      keyFormula: '[a  b; c  d] + [e  f; g  h] = [a+e  b+f; c+g  d+h]',
      question: 'Add the two 2×2 matrices: A = [1  2; 3  4] and B = [5  6; 7  8].',
      steps: [
        { lhs: 'Row 1', op: '=', rhs: '[1+5   2+6] = [6   8]', note: 'Add matching entries in row 1' },
        { lhs: 'Row 2', op: '=', rhs: '[3+7   4+8] = [10  12]', note: 'Add matching entries in row 2' },
        { lhs: 'A + B', op: '=', rhs: '[6   8; 10  12]', note: 'Combine into final 2×2 matrix' },
      ],
      answer: '[6  8; 10  12]',
    },
  },
  {
    aliases: ['set', 'sets', 'set theory', 'venn diagram', 'venn diagrams'],
    solution: {
      kind: 'topic',
      topic: 'Sets & Venn Diagrams',
      definition:
        'A set is a well-defined collection of distinct objects (called elements), written inside curly braces { }.',
      explanation:
        'Use Union (A ∪ B) to combine all elements from either set without repeating duplicates. Use Intersection (A ∩ B) to list only the elements that belong to BOTH sets.',
      keyFormula: 'n(A ∪ B) = n(A) + n(B) - n(A ∩ B)',
      question: 'Given A = {1, 2, 3, 4} and B = {3, 4, 5, 6}, find A ∪ B and A ∩ B.',
      steps: [
        { lhs: 'A ∪ B', op: '=', rhs: '{1, 2, 3, 4, 5, 6}', note: 'Union: all distinct elements in A or B' },
        { lhs: 'A ∩ B', op: '=', rhs: '{3, 4}', note: 'Intersection: elements common to both' },
        { lhs: 'Check', op: ':', rhs: 'n(A)+n(B)-n(A∩B) = 4+4-2 = 6', note: 'Matches n(A ∪ B) = 6' },
      ],
      answer: 'A ∪ B = {1, 2, 3, 4, 5, 6}, A ∩ B = {3, 4}',
    },
  },
  {
    aliases: ['simultaneous equations', 'system of equations', 'systems of equations'],
    solution: {
      kind: 'topic',
      topic: 'Simultaneous Equations',
      definition:
        'Simultaneous equations are two or more equations with the same unknown variables that must all be true at the exact same time.',
      explanation:
        'Solve them by Substitution (isolate one variable and plug it in) or Elimination (add or subtract the equations to cancel one variable). Once you find the first value, plug it back in to find the second.',
      keyFormula: 'Eliminate one variable → Solve → Substitute back',
      question: 'Solve simultaneously: x + y = 10 and x - y = 4.',
      steps: [
        { lhs: 'Add equations', op: ':', rhs: '(x + y) + (x - y) = 10 + 4', note: '+y and -y cancel out' },
        { lhs: '2x', op: '=', rhs: '14', note: 'Simplify' },
        { lhs: 'x', op: '=', rhs: '14/2 = 7', note: 'Divide both sides by 2' },
        { lhs: 'y', op: '=', rhs: '10 - 7 = 3', note: 'Substitute x = 7 into x + y = 10' },
      ],
      answer: 'x = 7, y = 3',
    },
  },
  {
    aliases: ['circle', 'circles', 'circumference', 'area of circle'],
    solution: {
      kind: 'topic',
      topic: 'Circles (Area & Circumference)',
      definition:
        'A circle is the set of all points in a plane that are the same distance (the radius, r) from a fixed center point.',
      explanation:
        'The diameter (d) goes straight across the center and equals twice the radius (d = 2r). Use Circumference for the distance around the edge and Area for the space inside.',
      keyFormula: 'Circumference = 2πr,   Area = πr²  (π ≈ 22/7 or 3.14)',
      question: 'Find the circumference and area of a circle with radius r = 7 cm (use π = 22/7).',
      steps: [
        { lhs: 'Circumference', op: '=', rhs: '2 × 22/7 × 7 = 44 cm', note: 'Cancel 7 with 7' },
        { lhs: 'Area', op: '=', rhs: '22/7 × 7² = 22/7 × 49', note: 'Square the radius first' },
        { lhs: 'Area', op: '=', rhs: '22 × 7 = 154 cm²', note: 'Simplify 49/7 = 7' },
      ],
      answer: 'C = 44 cm, Area = 154 cm²',
    },
  },
  {
    aliases: ['speed distance time', 'speed, distance and time', 'speed, distance & time', 'speed'],
    solution: {
      kind: 'topic',
      topic: 'Speed, Distance & Time',
      definition:
        'Speed is the rate at which an object covers distance over time, measured in units such as km/h or m/s.',
      explanation:
        'Use the DST triangle to remember all three formulas: cover the quantity you want to find. Always make sure distance and time use matching units before dividing or multiplying.',
      keyFormula: 'Speed = Distance / Time,   Distance = Speed × Time',
      question: 'A car travels 180 km in 3 hours. Find its average speed.',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'Distance = 180 km, Time = 3 h', note: 'List known values' },
        { lhs: 'Speed', op: '=', rhs: '180 / 3', note: 'Apply Speed = Distance / Time' },
        { lhs: 'Speed', op: '=', rhs: '60 km/h', note: 'Include speed units' },
      ],
      answer: '60 km/h',
    },
  },
  {
    aliases: ['permutation', 'permutations', 'combination', 'combinations', 'permutations and combinations', 'permutations & combinations'],
    solution: {
      kind: 'topic',
      topic: 'Permutations & Combinations',
      definition:
        'A permutation counts ordered arrangements (order matters), while a combination counts selections where order does NOT matter.',
      explanation:
        'Remember: PIN codes and race rankings are permutations (ABC ≠ BAC). Teams and committees are combinations (Alice & Bob = Bob & Alice). Both use factorials (n!).',
      keyFormula: 'nPr = n! / (n - r)!,   nCr = n! / (r! × (n - r)!)',
      question: 'How many ways can you choose 2 students from 5 (order does not matter)?',
      steps: [
        { lhs: 'Use ₅C₂', op: '=', rhs: '5! / (2! × 3!)', note: 'Order does not matter → Combination' },
        { lhs: 'Expand', op: '=', rhs: '(5 × 4 × 3!) / (2 × 1 × 3!)', note: 'Cancel 3! from top and bottom' },
        { lhs: 'Simplify', op: '=', rhs: '20/2 = 10', note: '10 distinct pairs' },
      ],
      answer: '10 ways',
    },
  },
  {
    aliases: ['work and time', 'work & time', 'time and work', 'pipes and cisterns'],
    solution: {
      kind: 'topic',
      topic: 'Work & Time',
      definition:
        'Work & Time problems find how fast people or machines finish a job by adding their individual work rates (fraction of the job completed per hour or day).',
      explanation:
        'If a person finishes a job in A days, their 1-day rate is 1/A. Add the 1-day rates when working together, then flip (take the reciprocal of) the combined rate to get total time.',
      keyFormula: 'Combined Rate = 1/A + 1/B,   Total Time = 1 / (1/A + 1/B)',
      question: 'A finishes a job in 6 hours and B in 3 hours. How long will they take together?',
      steps: [
        { lhs: 'Rates', op: ':', rhs: 'A = 1/6 job/h, B = 1/3 job/h', note: 'Find each 1-hour rate' },
        { lhs: 'Together', op: '=', rhs: '1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2', note: 'Add rates using common denominator' },
        { lhs: 'Time', op: '=', rhs: '1 ÷ 1/2 = 2 hours', note: 'Take reciprocal of combined rate' },
      ],
      answer: '2 hours',
    },
  },
  {
    aliases: ['number system', 'types of numbers', 'real numbers', 'natural numbers', 'whole numbers', 'rational numbers', 'irrational numbers'],
    solution: {
      kind: 'topic',
      topic: 'Types of Numbers',
      definition:
        'Numbers are grouped into Natural (1, 2, 3...), Whole (0, 1, 2...), Integers (...-1, 0, 1...), Rational (fractions p/q), and Irrational (non-repeating decimals like √2 and π).',
      explanation:
        'Each set fits inside the next bigger set like nested boxes: every natural number is a whole number, every whole number is an integer, and every integer is rational (e.g. 5 = 5/1). Together, rational and irrational numbers form the Real Numbers.',
      keyFormula: 'ℕ ⊂ 𝕎 ⊂ ℤ ⊂ ℚ ⊂ ℝ',
      question: 'Classify the numbers: 5, 0, -3, 3/4, and √2.',
      steps: [
        { lhs: '5', op: '→', rhs: 'Natural, Whole, Integer, Rational', note: 'Counting number' },
        { lhs: '0', op: '→', rhs: 'Whole, Integer, Rational', note: 'Whole number, not natural' },
        { lhs: '-3', op: '→', rhs: 'Integer, Rational', note: 'Negative whole number' },
        { lhs: '3/4', op: '→', rhs: 'Rational', note: 'Fraction p/q with q ≠ 0' },
        { lhs: '√2', op: '→', rhs: 'Irrational', note: 'Decimal 1.4142... never repeats or ends' },
      ],
      answer: 'All 5 are Real Numbers (4 rational, 1 irrational)',
    },
  },
  {
    aliases: ['derivative', 'derivatives', 'differentiation', 'integral', 'integrals', 'integration', 'calculus'],
    solution: {
      kind: 'topic',
      topic: 'Calculus: Derivatives & Integrals',
      definition:
        'A derivative measures the instantaneous rate of change (slope of a curve), while an integral accumulates total area under a curve.',
      explanation:
        'Differentiation and integration are reverse processes. For any power term xⁿ, the Power Rule makes both quick: multiply by the exponent and lower it by 1 to differentiate, or add 1 and divide to integrate.',
      keyFormula: 'd/dx(xⁿ) = n·x^(n-1),   ∫xⁿ dx = x^(n+1)/(n+1) + C',
      question: 'Find the derivative of f(x) = x³ and the integral of x².',
      steps: [
        { lhs: "f'(x)", op: '=', rhs: 'd/dx(x³) = 3x^(3-1) = 3x²', note: 'Power rule for derivative' },
        { lhs: '∫x² dx', op: '=', rhs: 'x^(2+1)/(2+1) + C', note: 'Power rule for integral' },
        { lhs: '∫x² dx', op: '=', rhs: 'x³/3 + C', note: 'Always add constant C for indefinite integral' },
      ],
      answer: "f'(x) = 3x²,  ∫x² dx = x³/3 + C",
    },
  },
];

const CURRICULUM_ALIASES: Record<string, string[]> = {
  bodmas: ['bodmas', 'pemdas', 'bidmas', 'order of operations'],
  fractions: ['fraction', 'fractions', 'mixed number', 'mixed numbers', 'fractions and mixed numbers'],
  decimals: ['decimal', 'decimals', 'powers of 10', 'decimal numbers'],
  percentage: ['percentage', 'percentages', 'percent', 'percents'],
  ratio: ['ratio', 'ratios', 'proportion', 'proportions', 'ratio and proportion', 'unitary method'],
  exponents: ['exponent', 'exponents', 'indices', 'powers', 'integer', 'integers', 'laws of exponents'],
  linear: ['linear equation', 'linear equations', 'linear algebra equation', 'one variable equation'],
  polynomials: ['polynomial', 'polynomials', 'algebraic identity', 'algebraic identities', 'factoring', 'factorization', 'factorisation'],
  quadratics: ['quadratic', 'quadratics', 'quadratic equation', 'quadratic equations', 'quadratic formula'],
  mensuration: ['mensuration', 'area', 'perimeter', 'volume', 'area and perimeter', 'area perimeter and volume', 'surface area'],
  trigonometry: ['pythagoras and trigonometry'],
  coordinate: ['coordinate geometry', 'slope', 'gradient', 'straight line equation', 'distance formula'],
  statistics: ['mean median mode and probability'],
  calculus: ['derivatives and integrals'],
};

function normalizeTopicPhrase(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[?!.,:;]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(?:please\s+)?(?:define|definition\s+of|what\s+is\s+(?:a\s+|an\s+|the\s+)?|what\s+are\s+(?:the\s+)?|explain\s+(?:the\s+|about\s+)?|tell\s+me\s+about\s+|teach\s+me\s+(?:about\s+)?|meaning\s+of\s+|concept\s+of\s+|describe\s+)\s*/i, '')
    .replace(/\s+(?:definition|meaning|concept|explanation|formula|rules?|with\s+(?:an?\s+)?examples?|and\s+(?:an?\s+)?examples?|example|explained)$/i, '')
    .replace(/[?!.,:;]+$/g, '')
    .trim();
}

export function looksLikeTopicQuery(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /[\r\n]/.test(trimmed)) return false;

  // Reject math expressions, equations, or operators
  if (/[=+\-×÷*/^√<>≤≥%$]/.test(trimmed)) return false;

  // Allow explicit "define ...", "what is ...", "explain ..." questions (as long as no math calculation)
  const hasExplicitPrompt =
    /^(?:please\s+)?(?:define|definition\s+of|what\s+is\b|what\s+are\b|explain\b|tell\s+me\s+about\b|teach\s+me\b|meaning\s+of\b|concept\s+of\b|describe\b)/i.test(
      trimmed,
    ) ||
    /\b(?:definition|meaning|with\s+(?:an?\s+)?examples?|explained|concept\s+of)\b/i.test(trimmed);

  // Reject calculation / word-problem phrases
  if (
    /\b(?:how many|how much|how old|how long|how far|solve|evaluate|calculate|compute|simplify|find the (?:value|profit|loss|interest|speed|area|perimeter|volume|probability|mean|median|mode|ratio|sum|total|age)|bought for|sold for|travels|fills a tank)\b/i.test(
      trimmed,
    )
  ) {
    return false;
  }

  const core = normalizeTopicPhrase(trimmed);
  if (!core) return false;

  // Reject numeric word problems unless specifically "powers of 10"
  if (/\d/.test(core) && !/^powers?\s+of\s+10$/i.test(core)) {
    return false;
  }

  const words = core.split(/\s+/).filter(Boolean);
  if (words.length === 0) return false;

  if (hasExplicitPrompt && words.length <= 6) {
    return true;
  }

  // Standalone short topic name (1 to 5 words, letters/ampersand/hyphens only)
  return words.length <= 5 && /^[a-z&'\s]+$/i.test(core);
}

function buildSolutionFromCurriculum(topicId: string): MathSolution | null {
  const topic = MATH_TOPICS.find((t) => t.id === topicId);
  if (!topic) return null;
  const example = topic.workedExamples[0];
  if (!example) return null;

  const firstFormula = topic.formulas[0];
  return {
    kind: 'topic',
    topic: topic.title,
    definition: topic.summary,
    explanation: topic.coreIdea,
    keyFormula: firstFormula ? firstFormula.expression : undefined,
    question: example.question,
    steps: example.steps,
    answer: example.answer,
  };
}

/**
 * Matches a topic name (e.g. "Fractions", "define quadratic equations", "Prime Numbers")
 * and returns a textbook Definition + Explanation + Key Formula + Worked Example.
 * Returns null if input is an equation, calculation, word problem, or unknown online-only topic.
 */
export function explainTopicLocally(raw: string): MathSolution | null {
  if (!looksLikeTopicQuery(raw)) return null;
  const core = normalizeTopicPhrase(raw);
  if (!core) return null;

  // 1. Check geometry figures catalog first so typing any shape name shows its drawn figure + guide
  const geoMatch = findGeometryFigureByAlias(core);
  if (geoMatch) {
    return {
      ...geoMatch.solution,
      diagram: geoMatch.solution.diagram ? { ...geoMatch.solution.diagram } : undefined,
      steps: geoMatch.solution.steps.map((s) => ({ ...s })),
    };
  }

  // 2. Check extra curated topic guides (e.g. "Simple Interest", "LCM & HCF", "Prime Numbers")
  for (const entry of EXTRA_TOPIC_GUIDES) {
    if (entry.aliases.some((alias) => alias === core)) {
      return {
        ...entry.solution,
        steps: entry.solution.steps.map((s) => ({ ...s })),
      };
    }
  }

  // 2. Check all 14 core curriculum topics
  for (const [topicId, aliases] of Object.entries(CURRICULUM_ALIASES)) {
    if (aliases.some((alias) => alias === core)) {
      return buildSolutionFromCurriculum(topicId);
    }
  }

  // 3. Exact normalized title match against MATH_TOPICS
  const exactTitle = MATH_TOPICS.find(
    (t) => t.title.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim() === core,
  );
  if (exactTitle) {
    return buildSolutionFromCurriculum(exactTitle.id);
  }

  return null;
}
