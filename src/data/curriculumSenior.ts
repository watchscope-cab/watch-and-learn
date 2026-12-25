import type { MathTopic } from '../types/math';

export const SENIOR_MATH_TOPICS: MathTopic[] = [
  {
    id: 'sets-relations-functions',
    title: 'Sets, Relations & Functions',
    category: 'Algebra',
    gradeBand: 'Class 11–12',
    summary: 'Master Venn diagrams, union/intersection, domain & range, and one-to-one/onto functions.',
    coreIdea:
      'A set is a well-defined collection of distinct elements. A function maps every input (domain) to exactly one output (codomain/range). Use the inclusion-exclusion rule to count overlapping sets cleanly.',
    formulas: [
      {
        label: 'Union & Intersection Count',
        expression: 'n(A ∪ B) = n(A) + n(B) - n(A ∩ B)',
        whenToUse: 'Count elements in either set A or B without double-counting the overlap.',
      },
      {
        label: 'Number of Subsets',
        expression: '|P(A)| = 2ⁿ  (where n = |A|)',
        whenToUse: 'Count all possible subsets including the empty set ∅.',
      },
    ],
    commonMistakes: [
      'Forgetting to subtract n(A ∩ B) when adding sizes of two overlapping sets.',
      'Forgetting the empty set ∅ when counting subsets of a set.',
    ],
    workedExamples: [
      {
        topic: 'Union of Two Sets',
        question: 'If n(A) = 20, n(B) = 15, and n(A ∩ B) = 6, find n(A ∪ B).',
        steps: [
          { lhs: 'n(A ∪ B)', op: '=', rhs: '20 + 15 - 6', note: 'Inclusion-exclusion principle' },
          { lhs: '', op: '=', rhs: '29', note: 'Avoid double counting 6 shared items' },
        ],
        answer: '29',
      },
      {
        topic: 'Evaluating a Composite Function',
        question: 'Given f(x) = 2x + 3 and g(x) = x², find f(g(2)).',
        steps: [
          { lhs: 'g(2)', op: '=', rhs: '2² = 4', note: 'Evaluate inner function first' },
          { lhs: 'f(4)', op: '=', rhs: '2(4) + 3 = 11', note: 'Plug result into outer function f' },
        ],
        answer: '11',
      },
    ],
    practiceProblems: [
      {
        id: 'set-1',
        difficulty: 'Foundation',
        prompt: 'How many total subsets does a set with 3 elements have?',
        placeholder: 'e.g. 8',
        acceptedAnswers: ['8'],
        hint: 'Number of subsets = 2ⁿ.',
        solution: {
          topic: 'Power Set Practice 1',
          question: 'Subsets of a 3-element set',
          steps: [
            { lhs: '2³', op: '=', rhs: '8 subsets', note: 'Includes ∅ and full set' },
          ],
          answer: '8',
        },
      },
      {
        id: 'set-2',
        difficulty: 'Intermediate',
        prompt: 'If n(A) = 12, n(B) = 10, and n(A ∪ B) = 18, find n(A ∩ B).',
        placeholder: 'e.g. 4',
        acceptedAnswers: ['4'],
        hint: 'n(A ∩ B) = n(A) + n(B) - n(A ∪ B).',
        solution: {
          topic: 'Set Intersection Practice 2',
          question: '12 + 10 - 18',
          steps: [
            { lhs: 'n(A ∩ B)', op: '=', rhs: '22 - 18 = 4', note: 'Rearrange union formula' },
          ],
          answer: '4',
        },
      },
      {
        id: 'set-3',
        difficulty: 'Challenge',
        prompt: 'If f(x) = 3x - 2, find f(f(2)).',
        placeholder: 'e.g. 10',
        acceptedAnswers: ['10'],
        hint: 'Compute f(2) = 4 first, then compute f(4).',
        solution: {
          topic: 'Function Composition Practice 3',
          question: 'f(f(2)) for f(x) = 3x - 2',
          steps: [
            { lhs: 'f(2)', op: '=', rhs: '3(2) - 2 = 4', note: 'Inner call' },
            { lhs: 'f(4)', op: '=', rhs: '3(4) - 2 = 10', note: 'Outer call' },
          ],
          answer: '10',
        },
      },
    ],
  },
  {
    id: 'complex-numbers',
    title: 'Complex Numbers & Argand Plane',
    category: 'Algebra',
    gradeBand: 'Class 11',
    summary: 'Compute with i = √(-1), conjugates, modulus |z|, and plot complex numbers on the Argand plane.',
    coreIdea:
      'Complex numbers extend the real number line with the imaginary unit i where i² = -1. Every complex number z = a + bi has a real part (a), imaginary part (b), conjugate (a - bi), and modulus (distance from origin) √(a² + b²).',
    formulas: [
      {
        label: 'Powers of i',
        expression: 'i¹ = i,   i² = -1,   i³ = -i,   i⁴ = 1',
        whenToUse: 'Cycle repeats every 4 powers; divide exponent by 4 and use remainder.',
      },
      {
        label: 'Modulus & Conjugate',
        expression: '|a + bi| = √(a² + b²),   z̄ = a - bi',
        whenToUse: 'Compute magnitude or divide two complex numbers cleanly.',
      },
    ],
    commonMistakes: [
      'Forgetting that i² = -1 when multiplying (a + bi)(c + di).',
      'Including i inside the modulus √(a² + b²) (b is real!).',
    ],
    workedExamples: [
      {
        topic: 'Modulus of a Complex Number',
        question: 'Find the modulus |z| and conjugate of z = 3 + 4i.',
        steps: [
          { lhs: 'Conjugate z̄', op: '=', rhs: '3 - 4i', note: 'Flip sign of imaginary part' },
          { lhs: '|z|', op: '=', rhs: '√(3² + 4²) = √25 = 5', note: 'Distance from origin' },
        ],
        answer: '|z| = 5, z̄ = 3 - 4i',
      },
      {
        topic: 'Multiplying Complex Numbers',
        question: 'Multiply: (2 + i)(3 - 2i)',
        steps: [
          { lhs: 'Expand', op: '=', rhs: '6 - 4i + 3i - 2i²', note: 'FOIL terms' },
          { lhs: 'Simplify', op: '=', rhs: '6 - i - 2(-1) = 8 - i', note: 'Replace i² with -1' },
        ],
        answer: '8 - i',
      },
    ],
    practiceProblems: [
      {
        id: 'cmp-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: i⁴ + i²',
        placeholder: 'e.g. 0',
        acceptedAnswers: ['0'],
        hint: 'i⁴ = 1 and i² = -1.',
        solution: {
          topic: 'Powers of i Practice 1',
          question: 'i⁴ + i²',
          steps: [
            { lhs: '', op: '=', rhs: '1 + (-1) = 0', note: 'Substitute exact powers of i' },
          ],
          answer: '0',
        },
      },
      {
        id: 'cmp-2',
        difficulty: 'Intermediate',
        prompt: 'Find the modulus |6 + 8i|.',
        placeholder: 'e.g. 10',
        acceptedAnswers: ['10'],
        hint: 'Compute √(6² + 8²).',
        solution: {
          topic: 'Complex Modulus Practice 2',
          question: '|6 + 8i|',
          steps: [
            { lhs: '|z|', op: '=', rhs: '√(36 + 64) = √100 = 10', note: 'Apply modulus formula' },
          ],
          answer: '10',
        },
      },
      {
        id: 'cmp-3',
        difficulty: 'Challenge',
        prompt: 'Compute (3 + 2i)(3 - 2i).',
        placeholder: 'e.g. 13',
        acceptedAnswers: ['13'],
        hint: 'z · z̄ = a² + b².',
        solution: {
          topic: 'Conjugate Product Practice 3',
          question: '(3 + 2i)(3 - 2i)',
          steps: [
            { lhs: '', op: '=', rhs: '3² + 2² = 9 + 4 = 13', note: 'Product with conjugate is always real' },
          ],
          answer: '13',
        },
      },
    ],
  },
  {
    id: 'permutations-combinations',
    title: 'Permutations, Combinations & Binomial Theorem',
    category: 'Algebra',
    gradeBand: 'Class 11',
    summary: 'Count ordered arrangements (nPr), unordered selections (nCr), and expand binomial powers.',
    coreIdea:
      'Use Permutations (nPr) when order MATTERS (rankings, passwords). Use Combinations (nCr) when order does NOT matter (committees, teams). Binomial Theorem expands (a + b)ⁿ using nCr coefficients.',
    formulas: [
      {
        label: 'Permutations & Combinations',
        expression: 'nPr = n! / (n - r)!,   nCr = n! / (r!(n - r)!)',
        whenToUse: 'Choose nPr for ordered lists, nCr for groups/teams.',
      },
      {
        label: 'Binomial Expansion Term',
        expression: '(a + b)ⁿ = Σ C(n, r) · aⁿ⁻ʳ · bʳ',
        whenToUse: 'Find any specific term or full expansion of (a + b)ⁿ.',
      },
    ],
    commonMistakes: [
      'Using permutations when order does not matter (overcounting by r!).',
      'Forgetting that 0! = 1.',
    ],
    workedExamples: [
      {
        topic: 'Combinations (Team Selection)',
        question: 'In how many ways can 2 students be chosen from 5 students?',
        steps: [
          { lhs: '5C2', op: '=', rhs: '5! / (2! × 3!) = (5 × 4) / (2 × 1)', note: 'Order does not matter' },
          { lhs: '', op: '=', rhs: '10 ways', note: 'Simplify fraction' },
        ],
        answer: '10 ways',
      },
      {
        topic: 'Permutations (Podium Finishes)',
        question: 'In how many ways can 1st and 2nd prizes be awarded among 6 runners?',
        steps: [
          { lhs: '6P2', op: '=', rhs: '6 × 5 = 30 ways', note: 'Order matters (1st ≠ 2nd)' },
        ],
        answer: '30 ways',
      },
    ],
    practiceProblems: [
      {
        id: 'pnc-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: 4! (4 factorial)',
        placeholder: 'e.g. 24',
        acceptedAnswers: ['24'],
        hint: '4! = 4 × 3 × 2 × 1.',
        solution: {
          topic: 'Factorial Practice 1',
          question: '4!',
          steps: [
            { lhs: '4!', op: '=', rhs: '4 × 3 × 2 × 1 = 24', note: 'Multiply downward to 1' },
          ],
          answer: '24',
        },
      },
      {
        id: 'pnc-2',
        difficulty: 'Intermediate',
        prompt: 'Evaluate the combination 6C2.',
        placeholder: 'e.g. 15',
        acceptedAnswers: ['15'],
        hint: '6C2 = (6 × 5) / 2.',
        solution: {
          topic: 'Combination Practice 2',
          question: '6C2',
          steps: [
            { lhs: '6C2', op: '=', rhs: '(6 × 5) / (2 × 1) = 15', note: 'Apply nCr formula' },
          ],
          answer: '15',
        },
      },
      {
        id: 'pnc-3',
        difficulty: 'Challenge',
        prompt: 'What is the coefficient of x²y in the expansion of (x + y)³?',
        placeholder: 'e.g. 3',
        acceptedAnswers: ['3'],
        hint: 'Binomial row for n = 3 is 1, 3, 3, 1.',
        solution: {
          topic: 'Binomial Theorem Practice 3',
          question: 'Coefficient of x²y in (x + y)³',
          steps: [
            { lhs: '3C1', op: '=', rhs: '3', note: '(x+y)³ = x³ + 3x²y + 3xy² + y³' },
          ],
          answer: '3',
        },
      },
    ],
  },
  {
    id: 'logarithms-exponentials',
    title: 'Logarithms & Exponential Functions',
    category: 'Algebra',
    gradeBand: 'Class 11–12',
    summary: 'Convert between logs and exponents and simplify products, quotients, and powers using log laws.',
    coreIdea:
      'A logarithm asks: "What power must I raise the base to, to get this number?" So log_b(x) = y means b^y = x. Log rules mirror exponent rules by turning multiplication into addition.',
    formulas: [
      {
        label: 'Core Log Definition',
        expression: 'log_b(x) = y  ⇔  bʸ = x  (b > 0, b ≠ 1, x > 0)',
        whenToUse: 'Convert any exponential equation into a logarithm or vice versa.',
      },
      {
        label: 'Product, Quotient & Power Laws',
        expression: 'log(MN) = log M + log N,   log(M/N) = log M - log N,   log(Mᵏ) = k·log M',
        whenToUse: 'Expand or condense logarithmic expressions.',
      },
    ],
    commonMistakes: [
      'Writing log(a + b) = log a + log b (incorrect — only products split into sums!).',
      'Trying to take the log of 0 or a negative real number (undefined).',
    ],
    workedExamples: [
      {
        topic: 'Evaluating Logarithms',
        question: 'Evaluate: log₂(32) + log₁₀(100)',
        steps: [
          { lhs: 'log₂(32)', op: '=', rhs: '5  (since 2⁵ = 32)', note: 'Ask what power of 2 gives 32' },
          { lhs: 'log₁₀(100)', op: '=', rhs: '2  (since 10² = 100)', note: 'Ask what power of 10 gives 100' },
          { lhs: 'Sum', op: '=', rhs: '5 + 2 = 7', note: 'Add results' },
        ],
        answer: '7',
      },
      {
        topic: 'Log Quotient Law',
        question: 'Simplify: log₃(54) - log₃(2)',
        steps: [
          { lhs: '', op: '=', rhs: 'log₃(54 / 2) = log₃(27)', note: 'Combine difference into quotient' },
          { lhs: '', op: '=', rhs: '3', note: 'Since 3³ = 27' },
        ],
        answer: '3',
      },
    ],
    practiceProblems: [
      {
        id: 'log-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: log₂(16)',
        placeholder: 'e.g. 4',
        acceptedAnswers: ['4'],
        hint: '2 to what power equals 16?',
        solution: {
          topic: 'Logarithm Practice 1',
          question: 'log₂(16)',
          steps: [
            { lhs: '2⁴', op: '=', rhs: '16 ⇒ log₂(16) = 4', note: 'Convert to exponential form' },
          ],
          answer: '4',
        },
      },
      {
        id: 'log-2',
        difficulty: 'Intermediate',
        prompt: 'Evaluate: log₁₀(1000) - log₁₀(10)',
        placeholder: 'e.g. 2',
        acceptedAnswers: ['2'],
        hint: 'Use quotient law: log₁₀(1000 / 10) = log₁₀(100).',
        solution: {
          topic: 'Log Law Practice 2',
          question: 'log₁₀(1000) - log₁₀(10)',
          steps: [
            { lhs: '', op: '=', rhs: '3 - 1 = 2', note: '10³ = 1000 and 10¹ = 10' },
          ],
          answer: '2',
        },
      },
      {
        id: 'log-3',
        difficulty: 'Challenge',
        prompt: 'Solve for x: log₃(x) = 3',
        placeholder: 'e.g. 27',
        acceptedAnswers: ['27'],
        hint: 'Rewrite in exponential form: x = 3³.',
        solution: {
          topic: 'Log Equation Practice 3',
          question: 'log₃(x) = 3',
          steps: [
            { lhs: 'x', op: '=', rhs: '3³ = 27', note: 'Exponential form' },
          ],
          answer: '27',
        },
      },
    ],
  },
  {
    id: 'conic-sections',
    title: 'Conic Sections: Lines, Circles, Parabola & Ellipse',
    category: 'Geometry & Trig',
    gradeBand: 'Class 11–12',
    summary: 'Write standard equations of circles, parabolas, ellipses, and hyperbolas on the coordinate plane.',
    coreIdea:
      'Slicing a double cone at different angles produces circles, ellipses, parabolas, and hyperbolas. Each curve has a clean algebraic equation centered at (h, k) or the origin (0, 0).',
    formulas: [
      {
        label: 'Standard Circle Equation',
        expression: '(x - h)² + (y - k)² = r²',
        whenToUse: 'Circle with center (h, k) and radius r.',
      },
      {
        label: 'Parabola & Ellipse',
        expression: 'Parabola: y² = 4ax,   Ellipse: x²/a² + y²/b² = 1',
        whenToUse: 'Identify focus, vertex, and major/minor axes.',
      },
    ],
    commonMistakes: [
      'Forgetting to take the square root of r² when reading a circle’s radius.',
      'Reversing the signs of center coordinates (h, k) from (x - h)² + (y - k)².',
    ],
    workedExamples: [
      {
        topic: 'Circle Equation on Coordinate Plane',
        question: 'Find the center and radius of (x - 2)² + (y + 3)² = 25.',
        diagram: { type: 'coordinate-plane', caption: 'Coordinate plane (center & radius)' },
        steps: [
          { lhs: 'Center (h, k)', op: '=', rhs: '(2, -3)', note: 'Match (x - h)² + (y - k)²' },
          { lhs: 'Radius r', op: '=', rhs: '√25 = 5', note: 'Take positive square root' },
        ],
        answer: 'Center (2, -3), Radius = 5',
      },
      {
        topic: 'Focus of a Parabola',
        question: 'Find the focus of the parabola y² = 12x.',
        diagram: { type: 'coordinate-plane', caption: 'Coordinate plane' },
        steps: [
          { lhs: '4a', op: '=', rhs: '12 ⇒ a = 3', note: 'Compare with y² = 4ax' },
          { lhs: 'Focus', op: '=', rhs: '(3, 0)', note: 'Focus lies at (a, 0)' },
        ],
        answer: '(3, 0)',
      },
    ],
    practiceProblems: [
      {
        id: 'con-1',
        difficulty: 'Foundation',
        prompt: 'What is the radius of the circle x² + y² = 49?',
        placeholder: 'e.g. 7',
        acceptedAnswers: ['7'],
        hint: 'r² = 49, so take the square root.',
        solution: {
          topic: 'Circle Radius Practice 1',
          question: 'Circle x² + y² = 49',
          diagram: { type: 'circle', caption: 'Circle', labels: { r: 'r = 7' } },
          steps: [
            { lhs: 'r', op: '=', rhs: '√49 = 7', note: 'Standard circle centered at origin' },
          ],
          answer: '7',
        },
      },
      {
        id: 'con-2',
        difficulty: 'Intermediate',
        prompt: 'For the parabola y² = 16x, find the x-coordinate of the focus (a).',
        placeholder: 'e.g. 4',
        acceptedAnswers: ['4'],
        hint: 'Compare with y² = 4ax.',
        solution: {
          topic: 'Parabola Focus Coordinate Practice 2',
          question: 'y² = 16x ⇒ 4a = 16',
          diagram: { type: 'coordinate-plane', caption: 'Coordinate plane' },
          steps: [
            { lhs: 'a', op: '=', rhs: '16 / 4 = 4', note: 'Focus is at (4, 0)' },
          ],
          answer: '4',
        },
      },
      {
        id: 'con-3',
        difficulty: 'Challenge',
        prompt: 'Find the semi-major axis length a of the ellipse x²/25 + y²/9 = 1.',
        placeholder: 'e.g. 5',
        acceptedAnswers: ['5'],
        hint: 'Compare with x²/a² + y²/b² = 1.',
        solution: {
          topic: 'Ellipse Axis Coordinate Practice 3',
          question: 'x²/25 + y²/9 = 1',
          diagram: { type: 'coordinate-plane', caption: 'Coordinate plane' },
          steps: [
            { lhs: 'a²', op: '=', rhs: '25 ⇒ a = 5', note: 'Larger denominator gives semi-major axis' },
          ],
          answer: '5',
        },
      },
    ],
  },
  {
    id: 'matrices-determinants',
    title: 'Matrices & Determinants',
    category: 'Algebra',
    gradeBand: 'Class 12',
    summary: 'Add, multiply, transpose matrices, compute 2×2 determinants, and find matrix inverses.',
    coreIdea:
      'A matrix arranges numbers into rows and columns to represent linear transformations and systems of equations compactly. Its determinant is a single number that tells whether the matrix is invertible (det ≠ 0).',
    formulas: [
      {
        label: '2×2 Determinant',
        expression: 'det([[a, b], [c, d]]) = ad - bc',
        whenToUse: 'Multiply main diagonal minus anti-diagonal.',
      },
      {
        label: '2×2 Inverse Matrix',
        expression: 'A⁻¹ = (1 / det A) · [[d, -b], [-c, a]]',
        whenToUse: 'Exists only when det(A) ≠ 0.',
      },
    ],
    commonMistakes: [
      'Assuming matrix multiplication is commutative (in general, AB ≠ BA!).',
      'Adding ad + bc instead of subtracting ad - bc in a determinant.',
    ],
    workedExamples: [
      {
        topic: '2×2 Determinant',
        question: 'Find the determinant of A = [[3, 2], [1, 4]].',
        steps: [
          { lhs: 'det(A)', op: '=', rhs: '(3 × 4) - (2 × 1)', note: 'ad - bc' },
          { lhs: '', op: '=', rhs: '12 - 2 = 10', note: 'Since det ≠ 0, A⁻¹ exists' },
        ],
        answer: '10',
      },
      {
        topic: 'Matrix Trace & Addition',
        question: 'If A = [[1, 2], [3, 4]] and B = [[5, 0], [1, 2]], find A + B.',
        steps: [
          { lhs: 'A + B', op: '=', rhs: '[[1+5, 2+0], [3+1, 4+2]]', note: 'Add matching entries' },
          { lhs: '', op: '=', rhs: '[[6, 2], [4, 6]]', note: 'Resulting 2×2 matrix' },
        ],
        answer: '[[6, 2], [4, 6]]',
      },
    ],
    practiceProblems: [
      {
        id: 'mat-1',
        difficulty: 'Foundation',
        prompt: 'Find the determinant of [[5, 2], [3, 4]].',
        placeholder: 'e.g. 14',
        acceptedAnswers: ['14'],
        hint: 'Use ad - bc = (5 × 4) - (2 × 3).',
        solution: {
          topic: 'Determinant Practice 1',
          question: 'det([[5, 2], [3, 4]])',
          steps: [
            { lhs: 'det', op: '=', rhs: '20 - 6 = 14', note: 'ad - bc' },
          ],
          answer: '14',
        },
      },
      {
        id: 'mat-2',
        difficulty: 'Intermediate',
        prompt: 'Find the trace (sum of main diagonal entries) of [[7, 2], [1, 5]].',
        placeholder: 'e.g. 12',
        acceptedAnswers: ['12'],
        hint: 'Add top-left and bottom-right entries.',
        solution: {
          topic: 'Matrix Trace Practice 2',
          question: 'tr([[7, 2], [1, 5]])',
          steps: [
            { lhs: 'Trace', op: '=', rhs: '7 + 5 = 12', note: 'Sum of diagonal' },
          ],
          answer: '12',
        },
      },
      {
        id: 'mat-3',
        difficulty: 'Challenge',
        prompt: 'If det([[k, 2], [3, 6]]) = 0 (singular matrix), find k.',
        placeholder: 'e.g. 1',
        acceptedAnswers: ['1'],
        hint: 'Set 6k - 6 = 0 and solve for k.',
        solution: {
          topic: 'Singular Matrix Practice 3',
          question: '6k - 6 = 0',
          steps: [
            { lhs: '6k', op: '=', rhs: '6 ⇒ k = 1', note: 'Determinant equals 0 when singular' },
          ],
          answer: '1',
        },
      },
    ],
  },
  {
    id: 'vectors-3d-geometry',
    title: 'Vectors & 3D Geometry',
    category: 'Geometry & Trig',
    gradeBand: 'Class 12',
    summary: 'Compute vector magnitude, dot product, cross product, and perpendicularity in 2D/3D space.',
    coreIdea:
      'A vector has both magnitude (length) and direction, written in components a = a₁i + a₂j + a₃k. The dot product outputs a scalar and equals 0 when two non-zero vectors are perpendicular.',
    formulas: [
      {
        label: 'Magnitude & Dot Product',
        expression: '|a| = √(a₁² + a₂² + a₃²),   a · b = a₁b₁ + a₂b₂ + a₃b₃',
        whenToUse: 'Find lengths, angles between vectors, and test perpendicularity (a · b = 0).',
      },
      {
        label: 'Unit Vector',
        expression: 'â = a / |a|',
        whenToUse: 'Rescale any non-zero vector to length 1.',
      },
    ],
    commonMistakes: [
      'Outputting a vector instead of a scalar for the dot product.',
      'Forgetting that cos(θ) = (a · b) / (|a||b|).',
    ],
    workedExamples: [
      {
        topic: 'Dot Product & Magnitude',
        question: 'For a = (3, 4) and b = (2, -1), find |a| and a · b.',
        diagram: { type: 'coordinate-plane', caption: 'Coordinate vector components', labels: { p1: '(0, 0)', p2: '(3, 4)' } },
        steps: [
          { lhs: '|a|', op: '=', rhs: '√(3² + 4²) = 5', note: 'Vector length from origin' },
          { lhs: 'a · b', op: '=', rhs: '(3)(2) + (4)(-1) = 6 - 4 = 2', note: 'Multiply matching components & add' },
        ],
        answer: '|a| = 5, a · b = 2',
      },
      {
        topic: 'Perpendicular Vectors Test',
        question: 'Are u = (2, 3) and v = (-3, 2) perpendicular?',
        diagram: { type: 'coordinate-plane', caption: 'Orthogonal vectors on plane' },
        steps: [
          { lhs: 'u · v', op: '=', rhs: '(2)(-3) + (3)(2) = -6 + 6 = 0', note: 'Dot product is 0 ⇒ 90° angle' },
        ],
        answer: 'Yes (perpendicular)',
      },
    ],
    practiceProblems: [
      {
        id: 'vec-1',
        difficulty: 'Foundation',
        prompt: 'Find the magnitude of vector (3, 4).',
        placeholder: 'e.g. 5',
        acceptedAnswers: ['5'],
        hint: 'Use √(x² + y²).',
        solution: {
          topic: 'Vector Magnitude Coordinate Practice 1',
          question: '|(3, 4)|',
          diagram: { type: 'coordinate-plane', caption: 'Coordinate vector (3, 4)', labels: { p1: '(0, 0)', p2: '(3, 4)' } },
          steps: [
            { lhs: '|v|', op: '=', rhs: '√(3² + 4²) = √25 = 5', note: 'Length of vector' },
          ],
          answer: '5',
        },
      },
      {
        id: 'vec-2',
        difficulty: 'Intermediate',
        prompt: 'Find the dot product of (2, 5) and (4, 1).',
        placeholder: 'e.g. 13',
        acceptedAnswers: ['13'],
        hint: 'Compute (2 × 4) + (5 × 1).',
        solution: {
          topic: 'Vector Dot Product Coordinate Practice 2',
          question: '(2, 5) · (4, 1)',
          diagram: { type: 'coordinate-plane', caption: 'Coordinate plane' },
          steps: [
            { lhs: 'Dot', op: '=', rhs: '8 + 5 = 13', note: 'Sum component products' },
          ],
          answer: '13',
        },
      },
      {
        id: 'vec-3',
        difficulty: 'Challenge',
        prompt: 'Find the magnitude of the 3D vector (2, 3, 6).',
        placeholder: 'e.g. 7',
        acceptedAnswers: ['7'],
        hint: 'Compute √(2² + 3² + 6²).',
        solution: {
          topic: '3D Vector Magnitude Cuboid Practice 3',
          question: '|(2, 3, 6)|',
          diagram: { type: 'cuboid', caption: '3D space diagonal', labels: { l: '2', w: '3', h: '6' } },
          steps: [
            { lhs: '|v|', op: '=', rhs: '√(4 + 9 + 36) = √49 = 7', note: 'Space diagonal length' },
          ],
          answer: '7',
        },
      },
    ],
  },
  {
    id: 'limits-continuity',
    title: 'Limits, Continuity & Differentiability',
    category: 'Statistics & Calculus',
    gradeBand: 'Class 11–12',
    summary: 'Evaluate 0/0 limits by factoring, apply standard trig limits, and test continuity at a point.',
    coreIdea:
      'A limit describes what value f(x) approaches as x gets arbitrarily close to a point c. When direct substitution gives 0/0 (indeterminate form), factor and cancel the common factor before substituting again.',
    formulas: [
      {
        label: 'Standard Trigonometric Limit',
        expression: 'lim(x→0) [sin(x) / x] = 1',
        whenToUse: 'Radians only; fundamental building block of trig derivatives.',
      },
      {
        label: 'Continuity Condition at x = c',
        expression: 'lim(x→c⁻) f(x) = lim(x→c⁺) f(x) = f(c)',
        whenToUse: 'Graph has no hole, jump, or break at x = c.',
      },
    ],
    commonMistakes: [
      'Stopping and calling 0/0 "does not exist" instead of factoring or simplifying.',
      'Forgetting angles must be in radians for sin(x)/x → 1.',
    ],
    workedExamples: [
      {
        topic: 'Evaluating 0/0 Limit by Factoring',
        question: 'Evaluate: lim(x→3) (x² - 9) / (x - 3)',
        steps: [
          { lhs: 'Factor numerator', op: '=', rhs: '(x - 3)(x + 3) / (x - 3)', note: 'Direct plug-in gives 0/0' },
          { lhs: 'Cancel (x - 3)', op: '=', rhs: 'lim(x→3) (x + 3)', note: 'Since x approaches 3 (x ≠ 3)' },
          { lhs: 'Substitute', op: '=', rhs: '3 + 3 = 6', note: 'Exact limit value' },
        ],
        answer: '6',
      },
      {
        topic: 'Polynomial Limit',
        question: 'Evaluate: lim(x→2) (3x² - 2x + 1)',
        steps: [
          { lhs: 'Direct plug-in', op: '=', rhs: '3(2²) - 2(2) + 1 = 12 - 4 + 1 = 9', note: 'Polynomials are continuous everywhere' },
        ],
        answer: '9',
      },
    ],
    practiceProblems: [
      {
        id: 'lim-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: lim(x→4) (2x + 5)',
        placeholder: 'e.g. 13',
        acceptedAnswers: ['13'],
        hint: 'Substitute x = 4 directly.',
        solution: {
          topic: 'Limit Practice 1',
          question: 'lim(x→4) (2x + 5)',
          steps: [
            { lhs: '', op: '=', rhs: '2(4) + 5 = 13', note: 'Direct substitution' },
          ],
          answer: '13',
        },
      },
      {
        id: 'lim-2',
        difficulty: 'Intermediate',
        prompt: 'Evaluate: lim(x→2) (x² - 4) / (x - 2)',
        placeholder: 'e.g. 4',
        acceptedAnswers: ['4'],
        hint: 'Factor numerator as (x - 2)(x + 2) and cancel.',
        solution: {
          topic: 'Factoring Limit Practice 2',
          question: 'lim(x→2) (x² - 4)/(x - 2)',
          steps: [
            { lhs: '', op: '=', rhs: 'lim(x→2) (x + 2) = 4', note: 'Cancel common factor (x - 2)' },
          ],
          answer: '4',
        },
      },
      {
        id: 'lim-3',
        difficulty: 'Challenge',
        prompt: 'Evaluate: lim(x→0) [sin(3x) / x]',
        placeholder: 'e.g. 3',
        acceptedAnswers: ['3'],
        hint: 'Multiply and divide by 3 to use sin(u)/u → 1.',
        solution: {
          topic: 'Trig Limit Practice 3',
          question: 'lim(x→0) sin(3x)/x',
          steps: [
            { lhs: '', op: '=', rhs: '3 × lim(x→0) [sin(3x)/(3x)] = 3 × 1 = 3', note: 'Standard sin(u)/u limit' },
          ],
          answer: '3',
        },
      },
    ],
  },
  {
    id: 'differential-equations',
    title: 'Differential Equations',
    category: 'Statistics & Calculus',
    gradeBand: 'Class 12',
    summary: 'Identify order & degree and solve first-order separable differential equations.',
    coreIdea:
      'A differential equation links a function with its derivatives (rates of change). For separable equations, gather all y terms on the left and all x terms on the right, integrate both sides, and include constant +C.',
    formulas: [
      {
        label: 'Variable Separable Method',
        expression: 'dy/dx = f(x)·g(y)  ⇒  ∫ (1/g(y)) dy = ∫ f(x) dx + C',
        whenToUse: 'Separate y and x cleanly before integrating both sides.',
      },
      {
        label: 'Exponential Growth / Decay',
        expression: 'dy/dx = ky  ⇒  y = C·eᵏˣ',
        whenToUse: 'Model population growth, cooling, and radioactive decay.',
      },
    ],
    commonMistakes: [
      'Forgetting the integration constant +C in the general solution.',
      'Confusing order (highest derivative) with degree (power of highest derivative).',
    ],
    workedExamples: [
      {
        topic: 'Order & Degree Check',
        question: 'Find the order and degree of (d²y/dx²)³ + dy/dx = 0.',
        steps: [
          { lhs: 'Order', op: '=', rhs: '2', note: 'Highest derivative is d²y/dx²' },
          { lhs: 'Degree', op: '=', rhs: '3', note: 'Exponent on highest derivative is 3' },
        ],
        answer: 'Order = 2, Degree = 3',
      },
      {
        topic: 'Initial Value Problem',
        question: 'Solve dy/dx = 2x given y(0) = 5. Find y(3).',
        steps: [
          { lhs: 'Integrate', op: ':', rhs: 'y = x² + C', note: 'Antiderivative of 2x is x²' },
          { lhs: 'Apply y(0)=5', op: ':', rhs: '5 = 0 + C ⇒ C = 5', note: 'Particular solution y = x² + 5' },
          { lhs: 'Evaluate y(3)', op: '=', rhs: '3² + 5 = 14', note: 'Substitute x = 3' },
        ],
        answer: 'y = x² + 5, y(3) = 14',
      },
    ],
    practiceProblems: [
      {
        id: 'de-1',
        difficulty: 'Foundation',
        prompt: 'What is the order of the differential equation d³y/dx³ + 2(dy/dx) = x?',
        placeholder: 'e.g. 3',
        acceptedAnswers: ['3'],
        hint: 'Order is the highest derivative present.',
        solution: {
          topic: 'ODE Order Practice 1',
          question: 'Order of d³y/dx³ + 2y′ = x',
          steps: [
            { lhs: 'Order', op: '=', rhs: '3', note: 'Third derivative is highest' },
          ],
          answer: '3',
        },
      },
      {
        id: 'de-2',
        difficulty: 'Intermediate',
        prompt: 'If dy/dx = 4 and y(0) = 1, find y(5).',
        placeholder: 'e.g. 21',
        acceptedAnswers: ['21'],
        hint: 'Integrate to get y = 4x + C, then solve for C.',
        solution: {
          topic: 'ODE IVP Practice 2',
          question: 'dy/dx = 4, y(0) = 1',
          steps: [
            { lhs: 'y', op: '=', rhs: '4x + 1', note: 'Particular solution' },
            { lhs: 'y(5)', op: '=', rhs: '4(5) + 1 = 21', note: 'Substitute x = 5' },
          ],
          answer: '21',
        },
      },
      {
        id: 'de-3',
        difficulty: 'Challenge',
        prompt: 'If dy/dx = 3x² and y(1) = 4, find y(2).',
        placeholder: 'e.g. 11',
        acceptedAnswers: ['11'],
        hint: 'y = x³ + C. Use y(1) = 4 to find C = 3.',
        solution: {
          topic: 'ODE Separable Practice 3',
          question: 'dy/dx = 3x², y(1) = 4',
          steps: [
            { lhs: 'y', op: '=', rhs: 'x³ + C ⇒ 4 = 1 + C ⇒ C = 3', note: 'Find constant' },
            { lhs: 'y(2)', op: '=', rhs: '2³ + 3 = 11', note: 'Substitute x = 2' },
          ],
          answer: '11',
        },
      },
    ],
  },
  {
    id: 'probability-distributions',
    title: 'Conditional Probability, Bayes & Distributions',
    category: 'Statistics & Calculus',
    gradeBand: 'Class 11–12',
    summary: 'Compute conditional probabilities P(A|B), independence tests, variance, and expected value.',
    coreIdea:
      'Conditional probability updates the chance of event A once you know event B has already happened. For independent events, P(A ∩ B) = P(A)·P(B), so knowing B does not change the probability of A.',
    formulas: [
      {
        label: 'Conditional Probability',
        expression: 'P(A | B) = P(A ∩ B) / P(B)',
        whenToUse: 'Restrict the sample space to outcomes where B occurred.',
      },
      {
        label: 'Binomial Mean & Variance',
        expression: 'Mean μ = np,   Variance σ² = npq  (q = 1 - p)',
        whenToUse: 'For n independent yes/no trials with success probability p.',
      },
    ],
    commonMistakes: [
      'Confusing P(A | B) with P(B | A) (Bayes’ Theorem connects the two!).',
      'Dividing by P(A) instead of P(B) when computing P(A | B).',
    ],
    workedExamples: [
      {
        topic: 'Conditional Probability',
        question: 'If P(A ∩ B) = 0.2 and P(B) = 0.5, find P(A | B).',
        steps: [
          { lhs: 'P(A | B)', op: '=', rhs: '0.2 / 0.5 = 0.4', note: 'Divide intersection by given event B' },
        ],
        answer: '0.4 (or 2/5)',
      },
      {
        topic: 'Binomial Distribution Mean',
        question: 'A fair coin is tossed 20 times. Find the expected number of heads (mean).',
        steps: [
          { lhs: 'Identify', op: ':', rhs: 'n = 20, p = 0.5', note: 'Fair coin has p = 0.5' },
          { lhs: 'Mean np', op: '=', rhs: '20 × 0.5 = 10', note: 'Expected heads' },
        ],
        answer: '10',
      },
    ],
    practiceProblems: [
      {
        id: 'pd-1',
        difficulty: 'Foundation',
        prompt: 'If P(A ∩ B) = 0.15 and P(B) = 0.5, find P(A | B).',
        placeholder: 'e.g. 0.3',
        acceptedAnswers: ['0.3', '3/10'],
        hint: 'P(A | B) = P(A ∩ B) / P(B).',
        solution: {
          topic: 'Conditional Probability Practice 1',
          question: '0.15 / 0.5',
          steps: [
            { lhs: 'P(A | B)', op: '=', rhs: '0.15 / 0.5 = 0.3', note: 'Conditional formula' },
          ],
          answer: '0.3',
        },
      },
      {
        id: 'pd-2',
        difficulty: 'Intermediate',
        prompt: 'Two independent events have P(A) = 0.4 and P(B) = 0.5. Find P(A ∩ B).',
        placeholder: 'e.g. 0.2',
        acceptedAnswers: ['0.2', '1/5'],
        hint: 'For independent events, multiply probabilities.',
        solution: {
          topic: 'Independent Events Practice 2',
          question: '0.4 × 0.5',
          steps: [
            { lhs: 'P(A ∩ B)', op: '=', rhs: '0.4 × 0.5 = 0.2', note: 'Independence rule' },
          ],
          answer: '0.2',
        },
      },
      {
        id: 'pd-3',
        difficulty: 'Challenge',
        prompt: 'In a binomial distribution with n = 16 and p = 0.5, find the variance σ².',
        placeholder: 'e.g. 4',
        acceptedAnswers: ['4'],
        hint: 'Variance = n × p × (1 - p).',
        solution: {
          topic: 'Binomial Variance Practice 3',
          question: 'np(1 - p) for n=16, p=0.5',
          steps: [
            { lhs: 'σ²', op: '=', rhs: '16 × 0.5 × 0.5 = 4', note: 'Apply npq' },
          ],
          answer: '4',
        },
      },
    ],
  },
  {
    id: 'linear-programming',
    title: 'Linear Programming Problems (LPP)',
    category: 'Commercial Math',
    gradeBand: 'Class 12',
    summary: 'Maximize profit or minimize cost subject to linear inequality constraints using corner points.',
    coreIdea:
      'Linear Programming finds the best outcome (maximum profit or minimum cost) inside a shaded feasible region bounded by linear constraints. By the Corner Point Theorem, the optimum always occurs at a vertex (corner) of that region!',
    formulas: [
      {
        label: 'Objective Function',
        expression: 'Z = ax + by   (Maximize or Minimize)',
        whenToUse: 'Evaluate Z at every corner point of the feasible region.',
      },
      {
        label: 'Non-Negativity Constraints',
        expression: 'x ≥ 0,   y ≥ 0',
        whenToUse: 'Real-world quantities produced cannot be negative.',
      },
    ],
    commonMistakes: [
      'Testing interior points instead of the corner vertices of the feasible region.',
      'Forgetting to check which side of a constraint line satisfies the inequality.',
    ],
    workedExamples: [
      {
        topic: 'Maximizing Objective Function',
        question: 'Maximize Z = 3x + 4y given corner points (0, 0), (4, 0), (2, 3), and (0, 4).',
        steps: [
          { lhs: '(0, 0)', op: '→', rhs: 'Z = 0', note: 'Evaluate at origin' },
          { lhs: '(4, 0)', op: '→', rhs: 'Z = 12', note: '3(4) + 4(0)' },
          { lhs: '(2, 3)', op: '→', rhs: 'Z = 6 + 12 = 18', note: 'Maximum value!' },
          { lhs: '(0, 4)', op: '→', rhs: 'Z = 16', note: '3(0) + 4(4)' },
        ],
        answer: 'Maximum Z = 18 at (2, 3)',
      },
      {
        topic: 'Minimizing Cost',
        question: 'Minimize C = 2x + 5y at corners (6, 0), (2, 2), and (0, 5).',
        steps: [
          { lhs: '(6, 0)', op: '→', rhs: 'C = 12', note: 'Evaluate corner' },
          { lhs: '(2, 2)', op: '→', rhs: 'C = 4 + 10 = 14', note: 'Evaluate corner' },
          { lhs: '(0, 5)', op: '→', rhs: 'C = 25', note: 'Evaluate corner' },
        ],
        answer: 'Minimum C = 12 at (6, 0)',
      },
    ],
    practiceProblems: [
      {
        id: 'lpp-1',
        difficulty: 'Foundation',
        prompt: 'Find the maximum value of Z = 4x + y at corner points (0, 0), (3, 0), and (0, 5).',
        placeholder: 'e.g. 12',
        acceptedAnswers: ['12'],
        hint: 'Evaluate Z at all three corners: 0, 12, and 5.',
        solution: {
          topic: 'LPP Corner Point Practice 1',
          question: 'Maximize Z = 4x + y',
          steps: [
            { lhs: 'Max', op: '=', rhs: 'Z(3, 0) = 12', note: 'Compare 0, 12, 5' },
          ],
          answer: '12',
        },
      },
      {
        id: 'lpp-2',
        difficulty: 'Intermediate',
        prompt: 'Find the minimum value of C = 5x + 2y at corners (4, 0), (2, 3), and (0, 6).',
        placeholder: 'e.g. 12',
        acceptedAnswers: ['12'],
        hint: 'Evaluate C at (4,0)=20, (2,3)=16, (0,6)=12.',
        solution: {
          topic: 'LPP Minimization Practice 2',
          question: 'Minimize C = 5x + 2y',
          steps: [
            { lhs: 'Min', op: '=', rhs: 'C(0, 6) = 12', note: 'Smallest of 20, 16, 12' },
          ],
          answer: '12',
        },
      },
      {
        id: 'lpp-3',
        difficulty: 'Challenge',
        prompt: 'Maximize Z = 2x + 3y subject to x ≥ 0, y ≥ 0, and x + y ≤ 4.',
        placeholder: 'e.g. 12',
        acceptedAnswers: ['12'],
        hint: 'Corners are (0, 0), (4, 0), and (0, 4).',
        solution: {
          topic: 'LPP Optimization Practice 3',
          question: 'Maximize Z = 2x + 3y for x+y ≤ 4',
          steps: [
            { lhs: 'Corners', op: ':', rhs: 'Z(0,0)=0, Z(4,0)=8, Z(0,4)=12', note: 'Evaluate all vertices' },
            { lhs: 'Maximum', op: '=', rhs: '12 at (0, 4)', note: 'Optimal solution' },
          ],
          answer: '12',
        },
      },
    ],
  },
];
