import type { MathTopic } from '../types/math';

export const SECONDARY_MATH_TOPICS: MathTopic[] = [
  {
    id: 'real-numbers-surds',
    title: 'Real Numbers, Rational & Surds',
    category: 'Arithmetic',
    gradeBand: 'Class 8–10',
    summary: 'Classify rational vs. irrational numbers, simplify radicals (surds), and rationalize denominators.',
    coreIdea:
      'Rational numbers can be written as a fraction p/q (terminating or repeating decimals). Irrational numbers like √2 and π never terminate or repeat. Always remove square roots from denominators by multiplying top and bottom by the radical or its conjugate.',
    formulas: [
      {
        label: 'Surd Laws',
        expression: '√(ab) = √a · √b,   √(a/b) = √a / √b',
        whenToUse: 'Pull perfect-square factors outside the square root sign.',
      },
      {
        label: 'Rationalize Conjugate',
        expression: '1 / (a + √b) = (a - √b) / (a² - b)',
        whenToUse: 'Clear binomial square-root denominators using difference of squares.',
      },
    ],
    commonMistakes: [
      'Writing √(a + b) = √a + √b (incorrect! Only multiplication and division split under √).',
      'Forgetting to multiply the numerator as well when rationalizing a denominator.',
    ],
    workedExamples: [
      {
        topic: 'Simplifying Surds',
        question: 'Simplify: √50 + √18',
        steps: [
          { lhs: '√50', op: '=', rhs: '√(25 × 2) = 5√2', note: 'Extract perfect square 25' },
          { lhs: '√18', op: '=', rhs: '√(9 × 2) = 3√2', note: 'Extract perfect square 9' },
          { lhs: 'Sum', op: '=', rhs: '5√2 + 3√2 = 8√2', note: 'Combine like surds' },
        ],
        answer: '8√2',
      },
      {
        topic: 'Rationalizing Denominator',
        question: 'Rationalize: 6 / √3',
        steps: [
          { lhs: '', op: '=', rhs: '(6 × √3) / (√3 × √3)', note: 'Multiply top and bottom by √3' },
          { lhs: '', op: '=', rhs: '6√3 / 3 = 2√3', note: 'Simplify fraction 6/3 = 2' },
        ],
        answer: '2√3',
      },
    ],
    practiceProblems: [
      {
        id: 'surd-1',
        difficulty: 'Foundation',
        prompt: 'Evaluate: √4 × √9',
        placeholder: 'e.g. 6',
        acceptedAnswers: ['6'],
        hint: 'Multiply under the root: √36, or compute 2 × 3.',
        solution: {
          topic: 'Surds Practice 1',
          question: '√4 × √9',
          steps: [
            { lhs: '', op: '=', rhs: '2 × 3 = 6', note: 'Evaluate each exact square root' },
          ],
          answer: '6',
        },
      },
      {
        id: 'surd-2',
        difficulty: 'Intermediate',
        prompt: 'If √72 = k√2, find k.',
        placeholder: 'e.g. 6',
        acceptedAnswers: ['6'],
        hint: 'Factor 72 = 36 × 2.',
        solution: {
          topic: 'Surds Practice 2',
          question: 'Simplify √72',
          steps: [
            { lhs: '√72', op: '=', rhs: '√(36 × 2) = 6√2', note: 'Pull out √36 = 6' },
          ],
          answer: '6',
        },
      },
      {
        id: 'surd-3',
        difficulty: 'Challenge',
        prompt: 'Find the value of (√5 + √3)(√5 - √3).',
        placeholder: 'e.g. 2',
        acceptedAnswers: ['2'],
        hint: 'Use (a + b)(a - b) = a² - b².',
        solution: {
          topic: 'Conjugate Product Practice 3',
          question: '(√5 + √3)(√5 - √3)',
          steps: [
            { lhs: '', op: '=', rhs: '(√5)² - (√3)² = 5 - 3 = 2', note: 'Difference of squares identity' },
          ],
          answer: '2',
        },
      },
    ],
  },
  {
    id: 'simultaneous-equations',
    title: 'Pair of Linear Equations (Simultaneous)',
    category: 'Algebra',
    gradeBand: 'Class 9–10',
    summary: 'Solve systems of two linear equations using substitution, elimination, and consistency checks.',
    coreIdea:
      'A pair of linear equations in x and y finds the exact point where two straight lines intersect. Eliminate one variable by adding/subtracting scaled equations, or substitute one equation into the other.',
    formulas: [
      {
        label: 'Unique Solution Check',
        expression: 'a₁/a₂ ≠ b₁/b₂',
        whenToUse: 'Lines intersect at exactly one point.',
      },
      {
        label: 'Parallel / Infinite Check',
        expression: 'a₁/a₂ = b₁/b₂ ≠ c₁/c₂ (No solution),   all equal (Infinite)',
        whenToUse: 'Classify consistent vs. inconsistent linear systems quickly.',
      },
    ],
    commonMistakes: [
      'Forgetting to substitute the first found variable back to solve for the second variable.',
      'Sign errors when subtracting one equation from another.',
    ],
    workedExamples: [
      {
        topic: 'Elimination Method',
        question: 'Solve: x + y = 10 and x - y = 4',
        steps: [
          { lhs: 'Add equations', op: ':', rhs: '(x + y) + (x - y) = 10 + 4', note: 'y terms cancel cleanly' },
          { lhs: '2x', op: '=', rhs: '14 ⇒ x = 7', note: 'Divide by 2' },
          { lhs: 'Substitute', op: ':', rhs: '7 + y = 10 ⇒ y = 3', note: 'Check: 7 - 3 = 4' },
        ],
        answer: 'x = 7, y = 3',
      },
      {
        topic: 'Substitution Method',
        question: 'Solve: y = 2x and 3x + y = 15',
        steps: [
          { lhs: 'Substitute y', op: ':', rhs: '3x + 2x = 15', note: 'Replace y with 2x' },
          { lhs: '5x', op: '=', rhs: '15 ⇒ x = 3', note: 'Divide by 5' },
          { lhs: 'y', op: '=', rhs: '2(3) = 6', note: 'Back-substitute x = 3' },
        ],
        answer: 'x = 3, y = 6',
      },
    ],
    practiceProblems: [
      {
        id: 'sim-1',
        difficulty: 'Foundation',
        prompt: 'If x + y = 12 and x - y = 2, find x.',
        placeholder: 'e.g. 7',
        acceptedAnswers: ['7'],
        hint: 'Add both equations to cancel y: 2x = 14.',
        solution: {
          topic: 'Simultaneous Practice 1',
          question: 'x + y = 12, x - y = 2',
          steps: [
            { lhs: '2x', op: '=', rhs: '14 ⇒ x = 7', note: 'Add equations' },
            { lhs: 'y', op: '=', rhs: '5', note: '12 - 7 = 5' },
          ],
          answer: 'x = 7',
        },
      },
      {
        id: 'sim-2',
        difficulty: 'Intermediate',
        prompt: 'Solve: y = 3x and x + y = 20. Find y.',
        placeholder: 'e.g. 15',
        acceptedAnswers: ['15'],
        hint: 'Substitute y = 3x into x + y = 20 to find x first.',
        solution: {
          topic: 'Substitution Practice 2',
          question: 'y = 3x, x + y = 20',
          steps: [
            { lhs: '4x', op: '=', rhs: '20 ⇒ x = 5', note: 'Combine x + 3x' },
            { lhs: 'y', op: '=', rhs: '3 × 5 = 15', note: 'Compute y' },
          ],
          answer: 'y = 15',
        },
      },
      {
        id: 'sim-3',
        difficulty: 'Challenge',
        prompt: 'Two pens and one book cost $13. One pen and one book cost $10. Find the price of 1 pen.',
        placeholder: 'e.g. 3',
        acceptedAnswers: ['3', '$3'],
        hint: 'Subtract the second equation from the first.',
        solution: {
          topic: 'System Word Problem 3',
          question: '2p + b = 13, p + b = 10',
          steps: [
            { lhs: 'Subtract', op: ':', rhs: '(2p + b) - (p + b) = 13 - 10', note: 'Eliminate b' },
            { lhs: 'p', op: '=', rhs: '$3', note: '1 pen costs $3' },
          ],
          answer: '$3',
        },
      },
    ],
  },
  {
    id: 'arithmetic-geometric-progressions',
    title: 'Arithmetic & Geometric Progressions (AP & GP)',
    category: 'Algebra',
    gradeBand: 'Class 10–11',
    summary: 'Find nth terms and sums of arithmetic sequences (constant difference) and geometric sequences (constant ratio).',
    coreIdea:
      'In an Arithmetic Progression (AP), add the same common difference d each step (e.g. 3, 7, 11, 15). In a Geometric Progression (GP), multiply by the same common ratio r each step (e.g. 2, 6, 18, 54).',
    formulas: [
      {
        label: 'AP nth Term & Sum',
        expression: 'aₙ = a + (n - 1)d,   Sₙ = (n / 2)(2a + (n - 1)d)',
        whenToUse: 'Sequence grows by adding/subtracting a constant difference d.',
      },
      {
        label: 'GP nth Term & Sum',
        expression: 'aₙ = a·rⁿ⁻¹,   Sₙ = a(rⁿ - 1) / (r - 1)',
        whenToUse: 'Sequence grows by multiplying by a constant ratio r (r ≠ 1).',
      },
    ],
    commonMistakes: [
      'Using n instead of (n - 1) in the nth term formula.',
      'Forgetting the negative sign on d when an AP decreases (e.g. 10, 7, 4 ⇒ d = -3).',
    ],
    workedExamples: [
      {
        topic: 'Arithmetic Progression (AP)',
        question: 'Find the 10th term and sum of the first 10 terms of 2, 5, 8, 11, ...',
        steps: [
          { lhs: 'Identify', op: ':', rhs: 'a = 2, d = 3, n = 10', note: 'Common difference 5 - 2 = 3' },
          { lhs: 'a₁₀', op: '=', rhs: '2 + (10 - 1)(3) = 29', note: 'Apply nth term formula' },
          { lhs: 'S₁₀', op: '=', rhs: '(10 / 2)(2 + 29) = 5 × 31 = 155', note: 'Use (n/2)(first + last)' },
        ],
        answer: 'a₁₀ = 29, S₁₀ = 155',
      },
      {
        topic: 'Geometric Progression (GP)',
        question: 'Find the 5th term of the GP: 3, 6, 12, 24, ...',
        steps: [
          { lhs: 'Identify', op: ':', rhs: 'a = 3, r = 6/3 = 2, n = 5', note: 'Common ratio r = 2' },
          { lhs: 'a₅', op: '=', rhs: '3 × 2^(5-1) = 3 × 16 = 48', note: 'Apply a·r^(n-1)' },
        ],
        answer: '48',
      },
    ],
    practiceProblems: [
      {
        id: 'apgp-1',
        difficulty: 'Foundation',
        prompt: 'Find the 8th term of the AP: 4, 7, 10, 13, ...',
        placeholder: 'e.g. 25',
        acceptedAnswers: ['25'],
        hint: 'a = 4, d = 3, n = 8. Use a + (n - 1)d.',
        solution: {
          topic: 'AP Practice 1',
          question: 'a₈ for 4, 7, 10, ...',
          steps: [
            { lhs: 'a₈', op: '=', rhs: '4 + 7(3) = 25', note: 'Substitute into AP formula' },
          ],
          answer: '25',
        },
      },
      {
        id: 'apgp-2',
        difficulty: 'Intermediate',
        prompt: 'Find the sum of the first 10 positive integers (1 + 2 + ... + 10).',
        placeholder: 'e.g. 55',
        acceptedAnswers: ['55'],
        hint: 'Use Sₙ = n(n + 1) / 2.',
        solution: {
          topic: 'AP Sum Practice 2',
          question: '1 + 2 + ... + 10',
          steps: [
            { lhs: 'S₁₀', op: '=', rhs: '(10 × 11) / 2 = 55', note: 'Gauss sum formula' },
          ],
          answer: '55',
        },
      },
      {
        id: 'apgp-3',
        difficulty: 'Challenge',
        prompt: 'Find the 4th term of the GP: 5, 15, 45, ...',
        placeholder: 'e.g. 135',
        acceptedAnswers: ['135'],
        hint: 'Common ratio r = 3. Multiply 45 by 3.',
        solution: {
          topic: 'GP Practice 3',
          question: 'a₄ for 5, 15, 45, ...',
          steps: [
            { lhs: 'a₄', op: '=', rhs: '5 × 3³ = 5 × 27 = 135', note: 'Apply a·r^(n-1)' },
          ],
          answer: '135',
        },
      },
    ],
  },
  {
    id: 'circles-theorems',
    title: 'Circles, Chords, Tangents & Sectors',
    category: 'Geometry & Trig',
    gradeBand: 'Class 9–10',
    summary: 'Compute arc lengths, sector areas, tangent right-angle properties, and chord theorems.',
    coreIdea:
      'Every point on a circle sits at equal distance (radius r) from its center. A tangent touches a circle at exactly one point and is always perpendicular (90°) to the radius there. Sector area and arc length scale linearly with the central angle θ out of 360°.',
    formulas: [
      {
        label: 'Arc Length & Sector Area',
        expression: 'L = (θ / 360°) × 2πr,   A = (θ / 360°) × πr²',
        whenToUse: 'Find length of a curved arc or area of a pizza-slice sector.',
      },
      {
        label: 'Tangent-Radius Theorem',
        expression: 'Radius ⊥ Tangent at point of contact (90°)',
        whenToUse: 'Solve right-triangle tangent length problems using Pythagoras.',
      },
    ],
    commonMistakes: [
      'Using the diameter instead of the radius in πr² or 2πr.',
      'Forgetting to add the two straight radii when asked for the perimeter of a sector.',
    ],
    workedExamples: [
      {
        topic: 'Sector Area & Arc Length',
        question: 'Find the arc length and area of a 90° sector in a circle of radius 7 cm (π = 22/7).',
        diagram: { type: 'sector', caption: 'Circle sector & arc' },
        steps: [
          { lhs: 'Arc length', op: '=', rhs: '(90 / 360) × 2 × (22/7) × 7 = 11 cm', note: 'Quarter circumference' },
          { lhs: 'Sector area', op: '=', rhs: '(90 / 360) × (22/7) × 49 = 38.5 cm²', note: 'Quarter circle area' },
        ],
        answer: 'Arc = 11 cm, Area = 38.5 cm²',
      },
      {
        topic: 'Semicircle Perimeter',
        question: 'Find the area of a semicircle of radius 7 cm (use π = 22/7).',
        diagram: { type: 'semicircle', caption: 'Semicircle', labels: { r: 'r = 7 cm' } },
        steps: [
          { lhs: 'Area', op: '=', rhs: '½ × (22/7) × 7² = 11 × 7 = 77 cm²', note: 'Half of full circle area' },
        ],
        answer: '77 cm²',
      },
    ],
    practiceProblems: [
      {
        id: 'cir-1',
        difficulty: 'Foundation',
        prompt: 'Find the circumference of a circle with radius 7 cm (use π = 22/7).',
        placeholder: 'e.g. 44',
        acceptedAnswers: ['44', '44 cm'],
        hint: 'C = 2πr = 2 × (22/7) × 7.',
        solution: {
          topic: 'Circle Circumference Practice 1',
          question: 'Circle radius = 7 cm',
          diagram: { type: 'circle', caption: 'Circle', labels: { r: 'r = 7 cm' } },
          steps: [
            { lhs: 'C', op: '=', rhs: '2 × (22/7) × 7 = 44 cm', note: 'Apply 2πr' },
          ],
          answer: '44 cm',
        },
      },
      {
        id: 'cir-2',
        difficulty: 'Intermediate',
        prompt: 'Find the area (in cm²) of a semicircle with radius 7 cm (use π = 22/7).',
        placeholder: 'e.g. 77',
        acceptedAnswers: ['77', '77 cm²'],
        hint: 'Semicircle area = ½πr².',
        solution: {
          topic: 'Semicircle Area Practice 2',
          question: 'Semicircle radius = 7 cm',
          diagram: { type: 'semicircle', caption: 'Semicircle', labels: { r: 'r = 7 cm' } },
          steps: [
            { lhs: 'Area', op: '=', rhs: '½ × (22/7) × 49 = 77 cm²', note: 'Half circle area' },
          ],
          answer: '77 cm²',
        },
      },
      {
        id: 'cir-3',
        difficulty: 'Challenge',
        prompt: 'Find the arc length of a 60° sector of a circle with radius 21 cm (use π = 22/7).',
        placeholder: 'e.g. 22',
        acceptedAnswers: ['22', '22 cm'],
        hint: '60/360 = 1/6. Compute (1/6) × 2πr.',
        solution: {
          topic: 'Sector Arc Practice 3',
          question: 'Sector θ = 60°, r = 21 cm',
          diagram: { type: 'sector', caption: 'Circle sector & arc' },
          steps: [
            { lhs: 'Arc', op: '=', rhs: '(60 / 360) × 2 × (22/7) × 21 = 22 cm', note: 'One-sixth of circumference' },
          ],
          answer: '22 cm',
        },
      },
    ],
  },
  {
    id: 'surface-area-volume-3d',
    title: 'Surface Area & Volume of 3D Solids',
    category: 'Geometry & Trig',
    gradeBand: 'Class 8–10',
    summary: 'Compute volume, curved surface area, and total surface area for cylinders, cones, spheres, prisms, and pyramids.',
    coreIdea:
      'Volume measures the 3D space inside a solid (cubic units), while Surface Area measures the total outer skin (square units). Notice how cones and pyramids hold exactly one-third the volume of their matching cylinder or prism!',
    formulas: [
      {
        label: 'Cylinder & Cone',
        expression: 'V_cyl = πr²h,   V_cone = (1/3)πr²h',
        whenToUse: 'Use slant height l = √(r² + h²) for cone curved surface area πrl.',
      },
      {
        label: 'Sphere & Hemisphere',
        expression: 'V_sphere = (4/3)πr³,   SA_sphere = 4πr²',
        whenToUse: 'For a solid hemisphere, total surface area is 3πr².',
      },
    ],
    commonMistakes: [
      'Using vertical height h instead of slant height l in a cone’s curved surface area πrl.',
      'Forgetting the factor 1/3 for cones and pyramids.',
    ],
    workedExamples: [
      {
        topic: 'Volume of a Right Circular Cone',
        question: 'Find the volume of a cone with radius 7 cm and height 12 cm (π = 22/7).',
        diagram: { type: 'cone', caption: 'Right circular cone', labels: { r: 'r = 7 cm', h: 'h = 12 cm' } },
        steps: [
          { lhs: 'V', op: '=', rhs: '(1/3) × (22/7) × 7² × 12', note: 'Apply (1/3)πr²h' },
          { lhs: 'V', op: '=', rhs: '22 × 7 × 4 = 616 cm³', note: 'Cancel 7 and divide 12 by 3' },
        ],
        answer: '616 cm³',
      },
      {
        topic: 'Surface Area of a Sphere',
        question: 'Find the surface area of a sphere with radius 7 cm (π = 22/7).',
        diagram: { type: 'sphere', caption: 'Sphere', labels: { r: 'r = 7 cm' } },
        steps: [
          { lhs: 'SA', op: '=', rhs: '4 × (22/7) × 7² = 4 × 22 × 7 = 616 cm²', note: 'Apply 4πr²' },
        ],
        answer: '616 cm²',
      },
    ],
    practiceProblems: [
      {
        id: 'sav-1',
        difficulty: 'Foundation',
        prompt: 'Find the volume of a cube with edge 4 cm.',
        placeholder: 'e.g. 64',
        acceptedAnswers: ['64', '64 cm³'],
        hint: 'V = a³ = 4 × 4 × 4.',
        solution: {
          topic: 'Cube Volume Practice 1',
          question: 'Cube edge a = 4 cm',
          diagram: { type: 'cube', caption: 'Cube', labels: { a: 'a = 4 cm' } },
          steps: [
            { lhs: 'V', op: '=', rhs: '4³ = 64 cm³', note: 'Volume of cube' },
          ],
          answer: '64 cm³',
        },
      },
      {
        id: 'sav-2',
        difficulty: 'Intermediate',
        prompt: 'Find the total surface area of a cylinder with r = 7 cm and h = 3 cm (π = 22/7).',
        placeholder: 'e.g. 440',
        acceptedAnswers: ['440', '440 cm²'],
        hint: 'TSA = 2πr(r + h).',
        solution: {
          topic: 'Cylinder Surface Area Practice 2',
          question: 'Cylinder r = 7 cm, h = 3 cm',
          diagram: { type: 'cylinder', caption: 'Cylinder', labels: { r: 'r = 7 cm', h: 'h = 3 cm' } },
          steps: [
            { lhs: 'TSA', op: '=', rhs: '2 × (22/7) × 7 × (7 + 3) = 44 × 10 = 440 cm²', note: 'Apply 2πr(r+h)' },
          ],
          answer: '440 cm²',
        },
      },
      {
        id: 'sav-3',
        difficulty: 'Challenge',
        prompt: 'Find the curved surface area of a hemisphere of radius 7 cm (π = 22/7).',
        placeholder: 'e.g. 308',
        acceptedAnswers: ['308', '308 cm²'],
        hint: 'CSA of hemisphere = 2πr².',
        solution: {
          topic: 'Hemisphere Surface Area Practice 3',
          question: 'Hemisphere r = 7 cm',
          diagram: { type: 'hemisphere', caption: 'Hemisphere', labels: { r: 'r = 7 cm' } },
          steps: [
            { lhs: 'CSA', op: '=', rhs: '2 × (22/7) × 49 = 308 cm²', note: 'Half of sphere surface area' },
          ],
          answer: '308 cm²',
        },
      },
    ],
  },
  {
    id: 'heights-distances-trig',
    title: 'Trig Identities, Heights & Distances',
    category: 'Geometry & Trig',
    gradeBand: 'Class 10–11',
    summary: 'Apply angles of elevation/depression and core Pythagorean identities to solve real heights.',
    coreIdea:
      'Heights and distances turn real-world viewing angles (elevation looking up, depression looking down) into right triangles. Combine tan(θ) = height / distance with exact values for 30°, 45°, and 60°.',
    formulas: [
      {
        label: 'Fundamental Identity',
        expression: 'sin²θ + cos²θ = 1,   1 + tan²θ = sec²θ',
        whenToUse: 'Prove identities or find other trig ratios from one given ratio.',
      },
      {
        label: 'Tangent for Height',
        expression: 'tan(θ) = Height / Horizontal Distance',
        whenToUse: 'Find tower height or shadow length from an angle of elevation.',
      },
    ],
    commonMistakes: [
      'Using sin or cos instead of tan when both height (opposite) and ground distance (adjacent) are involved.',
      'Measuring the angle of depression from the vertical wall instead of the horizontal line of sight.',
    ],
    workedExamples: [
      {
        topic: 'Angle of Elevation',
        question: 'A tower casts a 20 m shadow when the sun’s elevation is 45°. Find the tower height.',
        diagram: { type: 'right-triangle', caption: 'Right-angled triangle (45°)', labels: { b: '20 m', a: 'h = ?' } },
        steps: [
          { lhs: 'tan(45°)', op: '=', rhs: 'h / 20', note: 'Opposite / Adjacent' },
          { lhs: '1', op: '=', rhs: 'h / 20 ⇒ h = 20 m', note: 'tan(45°) = 1' },
        ],
        answer: '20 m',
      },
      {
        topic: 'Pythagorean Identity',
        question: 'Find sin²(30°) + cos²(30°).',
        diagram: { type: 'right-triangle', caption: 'Right-angled triangle' },
        steps: [
          { lhs: '', op: '=', rhs: '(1/2)² + (√3/2)² = 1/4 + 3/4 = 1', note: 'Matches sin²θ + cos²θ = 1' },
        ],
        answer: '1',
      },
    ],
    practiceProblems: [
      {
        id: 'hdt-1',
        difficulty: 'Foundation',
        prompt: 'If a building is 15 m tall and the angle of elevation is 45°, find the shadow length in meters.',
        placeholder: 'e.g. 15',
        acceptedAnswers: ['15', '15 m'],
        hint: 'tan(45°) = 1, so shadow = height.',
        solution: {
          topic: 'Right Triangle Elevation Practice 1',
          question: 'tan(45°) = 15 / shadow',
          diagram: { type: 'right-triangle', caption: 'Right-angled triangle', labels: { a: '15 m', b: 'd = ?' } },
          steps: [
            { lhs: 'd', op: '=', rhs: '15 / tan(45°) = 15 / 1 = 15 m', note: 'At 45° both legs are equal' },
          ],
          answer: '15 m',
        },
      },
      {
        id: 'hdt-2',
        difficulty: 'Intermediate',
        prompt: 'Evaluate: sec²(45°) - tan²(45°).',
        placeholder: 'e.g. 1',
        acceptedAnswers: ['1'],
        hint: 'Use the identity 1 + tan²θ = sec²θ.',
        solution: {
          topic: 'Trigonometric Identity Practice 2',
          question: 'sec²(45°) - tan²(45°)',
          diagram: { type: 'right-triangle', caption: 'Right-angled triangle' },
          steps: [
            { lhs: '', op: '=', rhs: '(√2)² - 1² = 2 - 1 = 1', note: 'Exact identity result' },
          ],
          answer: '1',
        },
      },
      {
        id: 'hdt-3',
        difficulty: 'Challenge',
        prompt: 'A ladder leans against a wall reaching 8 m high, with base 6 m from the wall. Find the ladder length.',
        placeholder: 'e.g. 10',
        acceptedAnswers: ['10', '10 m'],
        hint: 'Use Pythagoras on right triangle legs 6 and 8.',
        solution: {
          topic: 'Right Triangle Ladder Practice 3',
          question: 'Hypotenuse for legs 6 m and 8 m',
          diagram: { type: 'right-triangle', caption: 'Right-angled triangle', labels: { a: '8 m', b: '6 m', c: 'L = ?' } },
          steps: [
            { lhs: 'L²', op: '=', rhs: '6² + 8² = 36 + 64 = 100', note: 'Apply Pythagoras' },
            { lhs: 'L', op: '=', rhs: '√100 = 10 m', note: 'Take positive square root' },
          ],
          answer: '10 m',
        },
      },
    ],
  },
  {
    id: 'constructions-similarity',
    title: 'Similar Triangles & Congruence',
    category: 'Geometry & Trig',
    gradeBand: 'Class 7–10',
    summary: 'Prove triangles congruent (SSS, SAS, ASA, RHS) or similar (AA, SSS, SAS) and scale sides/areas.',
    coreIdea:
      'Congruent triangles have the exact same shape AND size. Similar triangles have the exact same shape (equal angles) but scaled sides in constant ratio k — and their areas scale by k²!',
    formulas: [
      {
        label: 'Congruence Rules',
        expression: 'SSS · SAS · ASA · AAS · RHS',
        whenToUse: 'Prove two triangles match identically in size and angles.',
      },
      {
        label: 'Similar Triangle Area Ratio',
        expression: 'Area₁ / Area₂ = (Side₁ / Side₂)² = k²',
        whenToUse: 'Find area of a scaled similar triangle from side ratio k.',
      },
    ],
    commonMistakes: [
      'Using SSA as a congruence rule (SSA is NOT guaranteed congruent).',
      'Scaling area by k instead of k².',
    ],
    workedExamples: [
      {
        topic: 'Similar Triangles Side Scaling',
        question: 'Two triangles are similar with scale factor 1 : 3. If a side of the smaller is 4 cm, find the corresponding side of the larger.',
        diagram: { type: 'triangle', caption: 'Triangle similarity' },
        steps: [
          { lhs: 'Scale factor k', op: '=', rhs: '3', note: 'Multiply lengths by 3' },
          { lhs: 'Larger side', op: '=', rhs: '4 × 3 = 12 cm', note: 'Corresponding sides are proportional' },
        ],
        answer: '12 cm',
      },
      {
        topic: 'Area Ratio of Similar Triangles',
        question: 'Two similar triangles have sides in ratio 2 : 5. Find the ratio of their areas.',
        diagram: { type: 'triangle', caption: 'Similar triangles' },
        steps: [
          { lhs: 'Area ratio', op: '=', rhs: '2² : 5² = 4 : 25', note: 'Square the side ratio' },
        ],
        answer: '4 : 25',
      },
    ],
    practiceProblems: [
      {
        id: 'simt-1',
        difficulty: 'Foundation',
        prompt: 'Two similar triangles have corresponding sides 3 cm and 9 cm. Find the scale factor from small to large.',
        placeholder: 'e.g. 3',
        acceptedAnswers: ['3'],
        hint: 'Divide the larger side by the smaller side.',
        solution: {
          topic: 'Similar Triangle Scale Practice 1',
          question: '9 cm ÷ 3 cm',
          diagram: { type: 'triangle', caption: 'Similar triangle' },
          steps: [
            { lhs: 'k', op: '=', rhs: '9 / 3 = 3', note: 'Ratio of corresponding sides' },
          ],
          answer: '3',
        },
      },
      {
        id: 'simt-2',
        difficulty: 'Intermediate',
        prompt: 'If two similar triangles have side ratio 1 : 2 and the smaller area is 10 cm², find the larger area.',
        placeholder: 'e.g. 40',
        acceptedAnswers: ['40', '40 cm²'],
        hint: 'Area scales by k² = 2² = 4.',
        solution: {
          topic: 'Similar Triangle Area Practice 2',
          question: 'Larger area = 10 × 2²',
          diagram: { type: 'triangle', caption: 'Similar triangle' },
          steps: [
            { lhs: 'Area₂', op: '=', rhs: '10 × 4 = 40 cm²', note: 'Multiply area by k²' },
          ],
          answer: '40 cm²',
        },
      },
      {
        id: 'simt-3',
        difficulty: 'Challenge',
        prompt: 'Two equilateral triangles have sides 4 cm and 6 cm. What is the ratio of their perimeters in simplest form?',
        placeholder: 'e.g. 2:3',
        acceptedAnswers: ['2:3', '2 : 3', '2/3'],
        hint: 'Perimeter scales linearly with side length (same ratio as sides).',
        solution: {
          topic: 'Equilateral Similarity Practice 3',
          question: 'Perimeter ratio 4:6',
          diagram: { type: 'equilateral-triangle', caption: 'Equilateral triangle' },
          steps: [
            { lhs: 'Ratio', op: '=', rhs: '12 : 18 = 2 : 3', note: 'Same as side ratio 4 : 6' },
          ],
          answer: '2 : 3',
        },
      },
    ],
  },
];
