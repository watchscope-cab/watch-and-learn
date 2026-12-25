import type {
  GeometryFigureCategory,
  GeometryFigureType,
  MathSolution,
} from '../types/math';

export interface GeometryFigureEntry {
  id: GeometryFigureType;
  title: string;
  category: GeometryFigureCategory;
  shortFormula: string;
  aliases: string[];
  solution: MathSolution;
}

export const GEOMETRY_FIGURE_CATEGORIES: Array<'All' | GeometryFigureCategory> = [
  'All',
  '2D Shapes',
  'Circles & Arcs',
  '3D Solids',
  'Angles & Lines',
  'Coordinate',
];

export const GEOMETRY_FIGURES: GeometryFigureEntry[] = [
  // ── 2D Shapes ──
  {
    id: 'triangle',
    title: 'Triangle',
    category: '2D Shapes',
    shortFormula: 'A = ½ × b × h',
    aliases: ['triangle', 'triangles', 'scalene triangle', 'area of triangle'],
    solution: {
      kind: 'topic',
      topic: 'Triangle',
      definition:
        'A triangle is a closed 2D polygon with three straight sides, three vertices, and three interior angles that always add up to 180°.',
      explanation:
        'Triangles are classified by sides (scalene, isosceles, equilateral) or angles (acute, right, obtuse). Draw a perpendicular altitude h from the opposite vertex to the base b to calculate the area.',
      keyFormula: 'Area = ½ × b × h,   ∠A + ∠B + ∠C = 180°',
      diagram: { type: 'triangle', caption: 'Triangle with base b and height h' },
      question: 'Find the area of a triangle with base b = 10 cm and height h = 6 cm.',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'b = 10 cm, h = 6 cm', note: 'Identify base and perpendicular height' },
        { lhs: 'Area', op: '=', rhs: '½ × b × h', note: 'Apply triangle area formula' },
        { lhs: 'Area', op: '=', rhs: '½ × 10 × 6 = 30 cm²', note: 'Simplify' },
      ],
      answer: '30 cm²',
    },
  },
  {
    id: 'right-triangle',
    title: 'Right-Angled Triangle',
    category: '2D Shapes',
    shortFormula: 'a² + b² = c²',
    aliases: ['right triangle', 'right-angled triangle', 'right angled triangle', 'hypotenuse'],
    solution: {
      kind: 'topic',
      topic: 'Right-Angled Triangle',
      definition:
        'A right-angled triangle has one interior angle measuring exactly 90° (marked with a small square). The side opposite the 90° angle is the hypotenuse c.',
      explanation:
        'Use Pythagoras Theorem (a² + b² = c²) to find a missing side, or SOH-CAH-TOA trigonometric ratios (sin, cos, tan) to connect acute angle θ with the side lengths.',
      keyFormula: 'a² + b² = c²,   Area = ½ × a × b',
      diagram: {
        type: 'right-triangle',
        caption: 'Right triangle with legs a, b, hypotenuse c, and angle θ',
        labels: { a: 'a = 6 cm', b: 'b = 8 cm', c: 'c = ?' },
      },
      question: 'Find hypotenuse c of a right triangle with legs a = 6 cm and b = 8 cm.',
      steps: [
        { lhs: 'Formula', op: ':', rhs: 'a² + b² = c²', note: 'Pythagoras Theorem' },
        { lhs: 'c²', op: '=', rhs: '6² + 8² = 36 + 64 = 100', note: 'Substitute legs a and b' },
        { lhs: 'c', op: '=', rhs: '√100 = 10 cm', note: 'Take positive square root' },
      ],
      answer: '10 cm',
    },
  },
  {
    id: 'equilateral-triangle',
    title: 'Equilateral Triangle',
    category: '2D Shapes',
    shortFormula: 'A = (√3 / 4)a²',
    aliases: ['equilateral triangle', 'equilateral'],
    solution: {
      kind: 'topic',
      topic: 'Equilateral Triangle',
      definition:
        'An equilateral triangle has all three sides equal in length (a = b = c) and all three interior angles equal to 60°.',
      explanation:
        'Because it is perfectly symmetric, the altitude splits it into two 30°-60°-90° right triangles. Its perimeter is simply 3a.',
      keyFormula: 'Perimeter = 3a,   Height = (√3 / 2)a,   Area = (√3 / 4)a²',
      diagram: { type: 'equilateral-triangle', caption: 'Equal sides a and three 60° angles' },
      question: 'Find the perimeter and area of an equilateral triangle with side a = 6 cm.',
      steps: [
        { lhs: 'Perimeter', op: '=', rhs: '3 × 6 = 18 cm', note: 'Three equal sides' },
        { lhs: 'Area', op: '=', rhs: '(√3 / 4) × 6² = (36√3) / 4', note: 'Substitute a = 6' },
        { lhs: 'Area', op: '=', rhs: '9√3 cm² ≈ 15.59 cm²', note: 'Simplify exact and decimal value' },
      ],
      answer: 'P = 18 cm, A = 9√3 cm²',
    },
  },
  {
    id: 'isosceles-triangle',
    title: 'Isosceles Triangle',
    category: '2D Shapes',
    shortFormula: 'P = 2a + b',
    aliases: ['isosceles triangle', 'isosceles'],
    solution: {
      kind: 'topic',
      topic: 'Isosceles Triangle',
      definition:
        'An isosceles triangle has two sides of equal length (marked with matching tick marks) and two equal base angles opposite those sides.',
      explanation:
        'Dropping an altitude from the top vertex to the base cuts the base exactly in half, letting you use Pythagoras Theorem to find the height h.',
      keyFormula: 'Perimeter = 2a + b,   Area = ½ × b × h',
      diagram: { type: 'isosceles-triangle', caption: 'Two equal sides a and equal base angles' },
      question: 'An isosceles triangle has equal sides 5 cm and base 6 cm. Find its height and area.',
      steps: [
        { lhs: 'Half base', op: '=', rhs: '6/2 = 3 cm', note: 'Altitude bisects the base' },
        { lhs: 'h²', op: '=', rhs: '5² - 3² = 25 - 9 = 16', note: 'Apply Pythagoras Theorem' },
        { lhs: 'h', op: '=', rhs: '√16 = 4 cm', note: 'Take positive root' },
        { lhs: 'Area', op: '=', rhs: '½ × 6 × 4 = 12 cm²', note: 'Use Area = ½ × b × h' },
      ],
      answer: 'h = 4 cm, Area = 12 cm²',
    },
  },
  {
    id: 'rectangle',
    title: 'Rectangle',
    category: '2D Shapes',
    shortFormula: 'A = l × w',
    aliases: ['rectangle', 'rectangles', 'area of rectangle'],
    solution: {
      kind: 'topic',
      topic: 'Rectangle',
      definition:
        'A rectangle is a quadrilateral with four right angles (90°) and opposite sides equal and parallel.',
      explanation:
        'Multiply length (l) by width (w) to get the area inside. Add all four sides together, 2(l + w), for the perimeter around the outside.',
      keyFormula: 'Area = l × w,   Perimeter = 2(l + w),   Diagonal = √(l² + w²)',
      diagram: {
        type: 'rectangle',
        caption: 'Rectangle with length l, width w, and four 90° corners',
        labels: { l: 'l = 12 cm', w: 'w = 5 cm' },
      },
      question: 'Find the area, perimeter, and diagonal of a rectangle with l = 12 cm and w = 5 cm.',
      steps: [
        { lhs: 'Area', op: '=', rhs: '12 × 5 = 60 cm²', note: 'Multiply length and width' },
        { lhs: 'Perimeter', op: '=', rhs: '2(12 + 5) = 2 × 17 = 34 cm', note: 'Sum all four sides' },
        { lhs: 'Diagonal', op: '=', rhs: '√(12² + 5²) = √169 = 13 cm', note: 'Use Pythagoras on right triangle' },
      ],
      answer: 'A = 60 cm², P = 34 cm, d = 13 cm',
    },
  },
  {
    id: 'square',
    title: 'Square',
    category: '2D Shapes',
    shortFormula: 'A = s²',
    aliases: ['square', 'squares', 'area of square'],
    solution: {
      kind: 'topic',
      topic: 'Square',
      definition:
        'A square is a regular quadrilateral with four equal sides and four 90° right angles.',
      explanation:
        'A square is both a rectangle and a rhombus. Square the side length s for area, multiply s by 4 for perimeter, and multiply s by √2 for the diagonal.',
      keyFormula: 'Area = s²,   Perimeter = 4s,   Diagonal = s√2',
      diagram: {
        type: 'square',
        caption: 'Four equal sides s and four 90° angles',
        labels: { s: 's = 7 cm' },
      },
      question: 'Find the area and perimeter of a square with side s = 7 cm.',
      steps: [
        { lhs: 'Area', op: '=', rhs: '7² = 49 cm²', note: 'Area = side × side' },
        { lhs: 'Perimeter', op: '=', rhs: '4 × 7 = 28 cm', note: 'Four equal sides' },
        { lhs: 'Diagonal', op: '=', rhs: '7√2 ≈ 9.9 cm', note: 'Diagonal = s√2' },
      ],
      answer: 'A = 49 cm², P = 28 cm',
    },
  },
  {
    id: 'parallelogram',
    title: 'Parallelogram',
    category: '2D Shapes',
    shortFormula: 'A = b × h',
    aliases: ['parallelogram', 'parallelograms'],
    solution: {
      kind: 'topic',
      topic: 'Parallelogram',
      definition:
        'A parallelogram is a four-sided shape whose opposite sides are parallel and equal in length, and whose opposite angles are equal.',
      explanation:
        'Always multiply the base b by the perpendicular height h (NOT the slanted side a) to find the area, because a parallelogram rearranges cleanly into a rectangle of base b and height h.',
      keyFormula: 'Area = b × h,   Perimeter = 2(a + b)',
      diagram: { type: 'parallelogram', caption: 'Opposite sides parallel with perpendicular height h' },
      question: 'Find the area of a parallelogram with base b = 9 cm and perpendicular height h = 5 cm.',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'b = 9 cm, h = 5 cm', note: 'Use perpendicular height' },
        { lhs: 'Area', op: '=', rhs: 'b × h = 9 × 5', note: 'Substitute into formula' },
        { lhs: 'Area', op: '=', rhs: '45 cm²', note: 'Final area' },
      ],
      answer: '45 cm²',
    },
  },
  {
    id: 'trapezoid',
    title: 'Trapezoid (Trapezium)',
    category: '2D Shapes',
    shortFormula: 'A = ½(a + b)h',
    aliases: ['trapezoid', 'trapezium', 'trapezoids', 'trapeziums'],
    solution: {
      kind: 'topic',
      topic: 'Trapezoid (Trapezium)',
      definition:
        'A trapezoid (or trapezium) is a quadrilateral with exactly one pair of parallel opposite sides (called bases a and b).',
      explanation:
        'Find the average of the two parallel bases, (a + b) / 2, and multiply by the perpendicular distance (height h) between them.',
      keyFormula: 'Area = ½ × (a + b) × h',
      diagram: { type: 'trapezoid', caption: 'Parallel bases a, b and perpendicular height h' },
      question: 'Find the area of a trapezoid with parallel bases a = 6 cm, b = 10 cm, and height h = 5 cm.',
      steps: [
        { lhs: 'Sum bases', op: '=', rhs: 'a + b = 6 + 10 = 16 cm', note: 'Add the two parallel sides' },
        { lhs: 'Average', op: '=', rhs: '16/2 = 8 cm', note: 'Half the sum of bases' },
        { lhs: 'Area', op: '=', rhs: '8 × 5 = 40 cm²', note: 'Multiply by height h = 5' },
      ],
      answer: '40 cm²',
    },
  },
  {
    id: 'rhombus',
    title: 'Rhombus',
    category: '2D Shapes',
    shortFormula: 'A = ½ × d₁ × d₂',
    aliases: ['rhombus', 'diamond shape', 'rhombi'],
    solution: {
      kind: 'topic',
      topic: 'Rhombus',
      definition:
        'A rhombus is a quadrilateral with all four sides equal in length. Its diagonals bisect each other at exactly 90° (right angles).',
      explanation:
        'Because the diagonals cross perpendicularly, you can compute the area as half the product of the two diagonals d₁ and d₂.',
      keyFormula: 'Area = ½ × d₁ × d₂,   Perimeter = 4s',
      diagram: { type: 'rhombus', caption: 'Equal sides s; diagonals d₁, d₂ meet at 90°' },
      question: 'Find the area of a rhombus whose diagonals measure d₁ = 8 cm and d₂ = 6 cm.',
      steps: [
        { lhs: 'Given', op: ':', rhs: 'd₁ = 8 cm, d₂ = 6 cm', note: 'List diagonal lengths' },
        { lhs: 'Area', op: '=', rhs: '(d₁ × d₂) / 2 = (8 × 6) / 2', note: 'Apply rhombus area formula' },
        { lhs: 'Area', op: '=', rhs: '48/2 = 24 cm²', note: 'Final area' },
      ],
      answer: '24 cm²',
    },
  },
  {
    id: 'pentagon',
    title: 'Regular Pentagon',
    category: '2D Shapes',
    shortFormula: 'Σ∠ = 540°',
    aliases: ['pentagon', 'regular pentagon', '5 sided polygon'],
    solution: {
      kind: 'topic',
      topic: 'Regular Pentagon',
      definition:
        'A regular pentagon is a five-sided polygon with all sides equal and all five interior angles measuring exactly 108°.',
      explanation:
        'For any n-sided polygon, the interior angle sum is (n - 2) × 180°. Plugging in n = 5 gives (5 - 2) × 180° = 540°, and dividing by 5 gives 108° per angle.',
      keyFormula: 'Perimeter = 5s,   Each Interior Angle = 108°,   Sum = 540°',
      diagram: { type: 'pentagon', caption: 'Five equal sides s; each interior angle is 108°' },
      question: 'Find the perimeter and sum of interior angles of a regular pentagon with side 6 cm.',
      steps: [
        { lhs: 'Perimeter', op: '=', rhs: '5 × 6 = 30 cm', note: '5 equal sides' },
        { lhs: 'Angle Sum', op: '=', rhs: '(5 - 2) × 180° = 540°', note: 'Polygon angle sum rule' },
        { lhs: 'Each Angle', op: '=', rhs: '540° / 5 = 108°', note: 'Divide equally among 5 vertices' },
      ],
      answer: 'P = 30 cm, Each ∠ = 108°',
    },
  },
  {
    id: 'hexagon',
    title: 'Regular Hexagon',
    category: '2D Shapes',
    shortFormula: 'A = (3√3 / 2)s²',
    aliases: ['hexagon', 'regular hexagon', '6 sided polygon'],
    solution: {
      kind: 'topic',
      topic: 'Regular Hexagon',
      definition:
        'A regular hexagon is a six-sided polygon with all sides equal and each interior angle equal to 120°.',
      explanation:
        'A regular hexagon splits perfectly into 6 identical equilateral triangles of side s, which is why its area formula is 6 × (√3 / 4)s² = (3√3 / 2)s².',
      keyFormula: 'Perimeter = 6s,   Area = (3√3 / 2)s²,   Each Angle = 120°',
      diagram: { type: 'hexagon', caption: 'Six equal sides s; splits into 6 equilateral triangles' },
      question: 'Find the perimeter and exact area of a regular hexagon with side s = 4 cm.',
      steps: [
        { lhs: 'Perimeter', op: '=', rhs: '6 × 4 = 24 cm', note: 'Six equal sides' },
        { lhs: 'Area', op: '=', rhs: '(3√3 / 2) × 4² = (3√3 / 2) × 16', note: 'Substitute s = 4' },
        { lhs: 'Area', op: '=', rhs: '24√3 cm² ≈ 41.57 cm²', note: 'Simplify' },
      ],
      answer: 'P = 24 cm, A = 24√3 cm²',
    },
  },

  // ── Circles & Arcs ──
  {
    id: 'circle',
    title: 'Circle',
    category: 'Circles & Arcs',
    shortFormula: 'A = πr², C = 2πr',
    aliases: ['circle', 'circles', 'radius', 'diameter', 'circumference', 'chord'],
    solution: {
      kind: 'topic',
      topic: 'Circle',
      definition:
        'A circle is the set of all points in a plane at a fixed distance (radius r) from a central point O. The diameter d runs straight through O and equals 2r.',
      explanation:
        'Use Circumference (2πr) for the distance around the circle and Area (πr²) for the space enclosed inside. A line joining two points on the circle is called a chord.',
      keyFormula: 'C = 2πr = πd,   Area = πr²   (π ≈ 22/7 or 3.14)',
      diagram: {
        type: 'circle',
        caption: 'Circle showing center O, radius r, and diameter d',
        labels: { r: 'r = 7 cm' },
      },
      question: 'Find the circumference and area of a circle with radius r = 7 cm (use π = 22/7).',
      steps: [
        { lhs: 'C', op: '=', rhs: '2 × 22/7 × 7 = 44 cm', note: 'Cancel 7 in numerator & denominator' },
        { lhs: 'Area', op: '=', rhs: '22/7 × 7² = 22/7 × 49', note: 'Square the radius first' },
        { lhs: 'Area', op: '=', rhs: '22 × 7 = 154 cm²', note: 'Simplify 49/7 = 7' },
      ],
      answer: 'C = 44 cm, Area = 154 cm²',
    },
  },
  {
    id: 'semicircle',
    title: 'Semicircle',
    category: 'Circles & Arcs',
    shortFormula: 'A = ½πr²',
    aliases: ['semicircle', 'semi-circle', 'semi circle', 'half circle'],
    solution: {
      kind: 'topic',
      topic: 'Semicircle',
      definition:
        'A semicircle is exactly half of a circle formed by cutting along a diameter.',
      explanation:
        'Its area is half of a full circle (½πr²). Its total perimeter includes BOTH the curved half-circle arc (πr) AND the straight diameter (2r).',
      keyFormula: 'Area = ½πr²,   Perimeter = πr + 2r',
      diagram: { type: 'semicircle', caption: 'Half circle with radius r and straight base d = 2r' },
      question: 'Find the area and perimeter of a semicircle with radius r = 7 cm (π = 22/7).',
      steps: [
        { lhs: 'Area', op: '=', rhs: '½ × 22/7 × 7² = 77 cm²', note: 'Half of full circle area (154 cm²)' },
        { lhs: 'Curved arc', op: '=', rhs: '22/7 × 7 = 22 cm', note: 'π × r' },
        { lhs: 'Perimeter', op: '=', rhs: '22 + 2(7) = 36 cm', note: 'Add straight diameter (14 cm)' },
      ],
      answer: 'A = 77 cm², P = 36 cm',
    },
  },
  {
    id: 'sector',
    title: 'Sector & Arc',
    category: 'Circles & Arcs',
    shortFormula: 'A = (θ/360°)πr²',
    aliases: ['sector', 'arc', 'arc length', 'circle sector', 'minor sector'],
    solution: {
      kind: 'topic',
      topic: 'Sector & Arc of a Circle',
      definition:
        'A sector is a "slice of pizza" region of a circle bounded by two radii and the curved arc between them with central angle θ.',
      explanation:
        'Multiply the full circle area or circumference by the fraction θ/360° to get the exact sector area or arc length.',
      keyFormula: 'Sector Area = (θ/360°) × πr²,   Arc Length = (θ/360°) × 2πr',
      diagram: { type: 'sector', caption: 'Sector with radius r, central angle θ, and arc length l' },
      question: 'Find the area of a sector with radius r = 7 cm and central angle θ = 90° (π = 22/7).',
      steps: [
        { lhs: 'Fraction', op: '=', rhs: '90°/360° = 1/4', note: 'Quarter of a full circle' },
        { lhs: 'Area', op: '=', rhs: '1/4 × 22/7 × 7² = 1/4 × 154', note: 'Substitute r = 7' },
        { lhs: 'Area', op: '=', rhs: '38.5 cm²', note: 'Final sector area' },
      ],
      answer: '38.5 cm²',
    },
  },

  // ── 3D Solids ──
  {
    id: 'cube',
    title: 'Cube',
    category: '3D Solids',
    shortFormula: 'V = a³, TSA = 6a²',
    aliases: ['cube', 'cubes', 'volume of cube'],
    solution: {
      kind: 'topic',
      topic: 'Cube (3D Solid)',
      definition:
        'A cube is a 3D solid with 6 identical square faces, 12 equal edges of length a, and 8 vertices.',
      explanation:
        'Volume equals edge cubed (a³). Because all 6 faces are squares of area a², the total surface area is 6a².',
      keyFormula: 'Volume = a³,   Total Surface Area = 6a²,   Space Diagonal = a√3',
      diagram: {
        type: 'cube',
        caption: '6 square faces, 12 equal edges a, dashed hidden edges',
        labels: { a: 'a = 5 cm' },
      },
      question: 'Find the volume and total surface area of a cube with edge a = 5 cm.',
      steps: [
        { lhs: 'Volume', op: '=', rhs: '5³ = 5 × 5 × 5 = 125 cm³', note: 'Cube the edge length' },
        { lhs: 'TSA', op: '=', rhs: '6 × 5² = 6 × 25 = 150 cm²', note: 'Six identical square faces' },
      ],
      answer: 'V = 125 cm³, TSA = 150 cm²',
    },
  },
  {
    id: 'cuboid',
    title: 'Cuboid (Box)',
    category: '3D Solids',
    shortFormula: 'V = l × w × h',
    aliases: ['cuboid', 'rectangular prism', 'box', 'cuboids'],
    solution: {
      kind: 'topic',
      topic: 'Cuboid (Rectangular Prism)',
      definition:
        'A cuboid is a 3D box with 6 rectangular faces, 12 edges, and 8 vertices defined by length l, width w, and height h.',
      explanation:
        'Multiply the three dimensions for volume. Add the areas of all 3 pairs of opposite faces to find the total surface area.',
      keyFormula: 'Volume = lwh,   TSA = 2(lw + lh + wh)',
      diagram: { type: 'cuboid', caption: 'Rectangular box with length l, width w, and height h' },
      question: 'Find the volume and surface area of a cuboid with l = 6 cm, w = 4 cm, and h = 3 cm.',
      steps: [
        { lhs: 'Volume', op: '=', rhs: '6 × 4 × 3 = 72 cm³', note: 'V = l × w × h' },
        { lhs: 'TSA', op: '=', rhs: '2(6×4 + 6×3 + 4×3)', note: 'Sum opposite face pairs' },
        { lhs: 'TSA', op: '=', rhs: '2(24 + 18 + 12) = 2 × 54 = 108 cm²', note: 'Total surface area' },
      ],
      answer: 'V = 72 cm³, TSA = 108 cm²',
    },
  },
  {
    id: 'cylinder',
    title: 'Cylinder',
    category: '3D Solids',
    shortFormula: 'V = πr²h',
    aliases: ['cylinder', 'cylinders', 'volume of cylinder', 'right circular cylinder'],
    solution: {
      kind: 'topic',
      topic: 'Cylinder (3D Solid)',
      definition:
        'A cylinder has two parallel, congruent circular bases of radius r joined by a smooth curved surface of height h.',
      explanation:
        'Think of volume as stacking circular discs of area πr² up to height h. The curved surface unrolls into a rectangle of width 2πr and height h.',
      keyFormula: 'Volume = πr²h,   CSA = 2πrh,   TSA = 2πr(r + h)',
      diagram: { type: 'cylinder', caption: 'Circular bases of radius r and vertical height h' },
      question: 'Find the volume of a cylinder with radius r = 7 cm and height h = 10 cm (π = 22/7).',
      steps: [
        { lhs: 'Volume', op: '=', rhs: 'πr²h = 22/7 × 7² × 10', note: 'Substitute r and h' },
        { lhs: 'Volume', op: '=', rhs: '22 × 7 × 10 = 1540 cm³', note: 'Cancel one 7 with 7' },
      ],
      answer: '1540 cm³',
    },
  },
  {
    id: 'cone',
    title: 'Cone',
    category: '3D Solids',
    shortFormula: 'V = ⅓πr²h',
    aliases: ['cone', 'cones', 'volume of cone', 'right circular cone'],
    solution: {
      kind: 'topic',
      topic: 'Cone (3D Solid)',
      definition:
        'A cone has a flat circular base of radius r that tapers smoothly to a single point (apex) at vertical height h.',
      explanation:
        'A cone holds exactly one-third the volume of a cylinder with the same base and height. Use Pythagoras Theorem to relate radius r, height h, and slant height l: l² = r² + h².',
      keyFormula: 'V = (1/3)πr²h,   l = √(r² + h²),   CSA = πrl',
      diagram: { type: 'cone', caption: 'Radius r, vertical height h, and slant height l' },
      question: 'Find the slant height and volume of a cone with r = 3 cm and h = 4 cm (π ≈ 3.14).',
      steps: [
        { lhs: 'l', op: '=', rhs: '√(3² + 4²) = √25 = 5 cm', note: 'Slant height via Pythagoras' },
        { lhs: 'V', op: '=', rhs: '(1/3) × 3.14 × 3² × 4', note: 'Substitute into V = (1/3)πr²h' },
        { lhs: 'V', op: '=', rhs: '3.14 × 12 = 37.68 cm³', note: 'Cancel 3 with 9 → 3×4 = 12' },
      ],
      answer: 'l = 5 cm, V = 37.68 cm³',
    },
  },
  {
    id: 'sphere',
    title: 'Sphere',
    category: '3D Solids',
    shortFormula: 'V = (4/3)πr³',
    aliases: ['sphere', 'spheres', 'ball 3d', 'volume of sphere'],
    solution: {
      kind: 'topic',
      topic: 'Sphere (3D Solid)',
      definition:
        'A sphere is a perfectly round 3D solid where every point on its surface is exactly the same distance (radius r) from its center.',
      explanation:
        'A sphere has no flat faces or edges—only one smooth continuous surface. Its surface area equals exactly four times the area of a flat circle with the same radius.',
      keyFormula: 'Volume = (4/3)πr³,   Surface Area = 4πr²',
      diagram: { type: 'sphere', caption: '3D sphere with center O, radius r, and equator ring' },
      question: 'Find the surface area of a sphere with radius r = 7 cm (use π = 22/7).',
      steps: [
        { lhs: 'SA', op: '=', rhs: '4πr² = 4 × 22/7 × 7²', note: 'Substitute r = 7' },
        { lhs: 'SA', op: '=', rhs: '4 × 22 × 7 = 616 cm²', note: 'Simplify 49/7 = 7' },
      ],
      answer: '616 cm²',
    },
  },
  {
    id: 'hemisphere',
    title: 'Hemisphere',
    category: '3D Solids',
    shortFormula: 'V = (2/3)πr³',
    aliases: ['hemisphere', 'half sphere'],
    solution: {
      kind: 'topic',
      topic: 'Hemisphere',
      definition:
        'A hemisphere is exactly half of a sphere, with one curved dome and one flat circular base of radius r.',
      explanation:
        'Its volume and curved surface area are half those of a sphere. For Total Surface Area, add the flat circular base (πr²) to the curved dome (2πr²) to get 3πr².',
      keyFormula: 'V = (2/3)πr³,   CSA = 2πr²,   TSA = 3πr²',
      diagram: { type: 'hemisphere', caption: 'Half sphere showing flat circular base and radius r' },
      question: 'Find the total surface area of a solid hemisphere with radius r = 7 cm (π = 22/7).',
      steps: [
        { lhs: 'TSA', op: '=', rhs: '3πr² = 3 × 22/7 × 7²', note: 'Dome (2πr²) + base (πr²)' },
        { lhs: 'TSA', op: '=', rhs: '3 × 22 × 7 = 462 cm²', note: 'Final total surface area' },
      ],
      answer: '462 cm²',
    },
  },
  {
    id: 'triangular-prism',
    title: 'Triangular Prism',
    category: '3D Solids',
    shortFormula: 'V = ½bhl',
    aliases: ['triangular prism', 'prism', 'prisms'],
    solution: {
      kind: 'topic',
      topic: 'Triangular Prism',
      definition:
        'A triangular prism has two identical triangular ends connected by three rectangular side faces along its length L.',
      explanation:
        'Any prism has volume equal to (Base Area) × Length. For a triangular prism, compute the triangle area (½bh) first and multiply by the prism length L.',
      keyFormula: 'Volume = (½ × b × h) × L',
      diagram: { type: 'triangular-prism', caption: 'Triangular cross-section (b, h) stretched length L' },
      question: 'Find the volume of a triangular prism with b = 6 cm, triangle height h = 4 cm, and length L = 10 cm.',
      steps: [
        { lhs: 'Base Area', op: '=', rhs: '½ × 6 × 4 = 12 cm²', note: 'Area of triangular end' },
        { lhs: 'Volume', op: '=', rhs: '12 × 10 = 120 cm³', note: 'Multiply by length L' },
      ],
      answer: '120 cm³',
    },
  },
  {
    id: 'square-pyramid',
    title: 'Square Pyramid',
    category: '3D Solids',
    shortFormula: 'V = ⅓a²h',
    aliases: ['pyramid', 'square pyramid', 'pyramids'],
    solution: {
      kind: 'topic',
      topic: 'Square Pyramid',
      definition:
        'A square pyramid has a square base of side a and four triangular side faces that meet at a single top point (apex).',
      explanation:
        'Like a cone, a pyramid takes up exactly one-third the volume of a box with the same base and height.',
      keyFormula: 'Volume = (1/3) × a² × h',
      diagram: { type: 'square-pyramid', caption: 'Square base a, vertical height h, and slant edge' },
      question: 'Find the volume of a square pyramid with base side a = 6 cm and height h = 9 cm.',
      steps: [
        { lhs: 'Base Area', op: '=', rhs: '6² = 36 cm²', note: 'Area of square base' },
        { lhs: 'Volume', op: '=', rhs: '(1/3) × 36 × 9 = 12 × 9', note: 'Divide 36 by 3' },
        { lhs: 'Volume', op: '=', rhs: '108 cm³', note: 'Final volume' },
      ],
      answer: '108 cm³',
    },
  },

  // ── Angles & Lines ──
  {
    id: 'angles-types',
    title: 'Types of Angles',
    category: 'Angles & Lines',
    shortFormula: '0° < Acute < 90° < Obtuse < 180°',
    aliases: ['angle', 'angles', 'types of angles', 'acute angle', 'obtuse angle', 'right angle', 'straight angle', 'reflex angle'],
    solution: {
      kind: 'topic',
      topic: 'Types of Angles',
      definition:
        'An angle measures the turn between two rays sharing a common vertex, measured in degrees (°).',
      explanation:
        'Acute angles are less than 90°. Right angles equal exactly 90°. Obtuse angles lie between 90° and 180°. Straight angles form a flat line of 180°. Reflex angles are between 180° and 360°.',
      keyFormula: 'Acute < 90°,  Right = 90°,  90° < Obtuse < 180°,  Straight = 180°',
      diagram: { type: 'angles-types', caption: 'Comparison: Acute, Right (90°), Obtuse, and Straight (180°)' },
      question: 'Classify the angles: 42°, 90°, 135°, and 180°.',
      steps: [
        { lhs: '42°', op: '→', rhs: 'Acute Angle', note: 'Less than 90°' },
        { lhs: '90°', op: '→', rhs: 'Right Angle', note: 'Exact quarter turn' },
        { lhs: '135°', op: '→', rhs: 'Obtuse Angle', note: 'Between 90° and 180°' },
        { lhs: '180°', op: '→', rhs: 'Straight Angle', note: 'Forms a straight line' },
      ],
      answer: 'Acute, Right, Obtuse, Straight',
    },
  },
  {
    id: 'complementary-angles',
    title: 'Complementary Angles',
    category: 'Angles & Lines',
    shortFormula: 'α + β = 90°',
    aliases: ['complementary angle', 'complementary angles'],
    solution: {
      kind: 'topic',
      topic: 'Complementary Angles',
      definition:
        'Two angles are complementary if their measures add up to exactly 90° (a right angle).',
      explanation:
        'To find the complement of any acute angle, simply subtract it from 90°.',
      keyFormula: 'α + β = 90°   ⇒   Complement = 90° - α',
      diagram: { type: 'complementary-angles', caption: 'Adjacent angles α and β forming 90°' },
      question: 'Find the complement of an angle measuring 35°.',
      steps: [
        { lhs: 'α + β', op: '=', rhs: '90°', note: 'Complementary angles sum to 90°' },
        { lhs: 'β', op: '=', rhs: '90° - 35° = 55°', note: 'Subtract known angle' },
      ],
      answer: '55°',
    },
  },
  {
    id: 'supplementary-angles',
    title: 'Supplementary Angles',
    category: 'Angles & Lines',
    shortFormula: 'α + β = 180°',
    aliases: ['supplementary angle', 'supplementary angles', 'linear pair'],
    solution: {
      kind: 'topic',
      topic: 'Supplementary Angles',
      definition:
        'Two angles are supplementary if their measures add up to exactly 180° (forming a straight line when placed side-by-side).',
      explanation:
        'To find the supplement of any angle, subtract it from 180°.',
      keyFormula: 'α + β = 180°   ⇒   Supplement = 180° - α',
      diagram: { type: 'supplementary-angles', caption: 'Angles α and β on a straight line (180°)' },
      question: 'Find the supplement of an angle measuring 115°.',
      steps: [
        { lhs: 'α + β', op: '=', rhs: '180°', note: 'Supplementary angles sum to 180°' },
        { lhs: 'β', op: '=', rhs: '180° - 115° = 65°', note: 'Subtract known angle' },
      ],
      answer: '65°',
    },
  },
  {
    id: 'parallel-transversal',
    title: 'Parallel Lines & Transversal',
    category: 'Angles & Lines',
    shortFormula: 'Alternate & Corresponding ∠ equal',
    aliases: ['parallel lines', 'transversal', 'parallel lines and transversal', 'alternate angles', 'corresponding angles'],
    solution: {
      kind: 'topic',
      topic: 'Parallel Lines & Transversal',
      definition:
        'When a straight line (transversal) crosses two parallel lines, it creates special pairs of equal and supplementary angles.',
      explanation:
        'Corresponding angles (F-shape) are equal. Alternate interior angles (Z-shape) are equal. Co-interior angles (C-shape) add up to 180°.',
      keyFormula: '∠1 = ∠5 (Corresponding),   ∠3 = ∠6 (Alternate),   ∠3 + ∠5 = 180°',
      diagram: { type: 'parallel-transversal', caption: 'Parallel lines l₁ ∥ l₂ crossed by transversal t' },
      question: 'If ∠1 = 65° on parallel lines cut by a transversal, find its corresponding and co-interior angle.',
      steps: [
        { lhs: 'Corresponding ∠', op: '=', rhs: '65°', note: 'F-shape angles are equal' },
        { lhs: 'Co-interior ∠', op: '=', rhs: '180° - 65° = 115°', note: 'C-shape angles sum to 180°' },
      ],
      answer: 'Corresponding = 65°, Co-interior = 115°',
    },
  },

  // ── Coordinate ──
  {
    id: 'coordinate-plane',
    title: 'Coordinate Plane & Slope',
    category: 'Coordinate',
    shortFormula: 'm = (y₂ - y₁) / (x₂ - x₁)',
    aliases: ['coordinate plane', 'cartesian plane', 'slope', 'gradient', 'coordinate geometry', 'distance formula', 'midpoint formula'],
    solution: {
      kind: 'topic',
      topic: 'Coordinate Geometry & Slope',
      definition:
        'The coordinate plane uses a horizontal x-axis and vertical y-axis meeting at origin (0, 0) to locate any point as an ordered pair (x, y).',
      explanation:
        'Slope (m) measures how steep a line is: vertical rise divided by horizontal run. Distance between two points uses Pythagoras on the rise and run triangle.',
      keyFormula: 'Slope m = (y₂ - y₁) / (x₂ - x₁),   d = √((x₂ - x₁)² + (y₂ - y₁)²)',
      diagram: {
        type: 'coordinate-plane',
        caption: 'Points A(1, 2) & B(5, 5) showing rise Δy and run Δx',
        labels: { p1: '(1, 2)', p2: '(5, 5)', rise: 'Δy = 3', run: 'Δx = 4' },
      },
      question: 'Find the slope and distance between A(1, 2) and B(5, 5).',
      steps: [
        { lhs: 'Slope m', op: '=', rhs: '(5 - 2) / (5 - 1) = 3/4', note: 'Rise ÷ Run' },
        { lhs: 'Distance d', op: '=', rhs: '√((5 - 1)² + (5 - 2)²)', note: 'Distance formula' },
        { lhs: 'd', op: '=', rhs: '√(16 + 9) = √25 = 5 units', note: 'Exact segment length' },
      ],
      answer: 'Slope = 3/4, Distance = 5 units',
    },
  },
  {
    id: 'point-line-ray',
    title: 'Point, Line, Ray & Segment',
    category: 'Angles & Lines',
    shortFormula: '0 / 1 / 2 endpoints',
    aliases: ['point line ray', 'line segment', 'ray', 'collinear points', 'basic geometric figures'],
    solution: {
      kind: 'topic',
      topic: 'Point, Line, Ray & Line Segment',
      definition:
        'A point marks an exact location with no size. A line extends forever in both directions (0 endpoints), a ray starts at 1 fixed endpoint and goes forever one way, and a line segment has 2 fixed endpoints.',
      explanation:
        'Only a line segment can be measured with a ruler because it has a finite length. Always name a ray with its fixed endpoint first (Ray AB ≠ Ray BA).',
      keyFormula: 'Endpoints: Line = 0,  Ray = 1,  Segment = 2',
      diagram: { type: 'point-line-ray', caption: 'Building blocks of geometry with endpoint counts' },
      question: 'How many endpoints do a line, a ray, and a line segment have?',
      steps: [
        { lhs: 'Line ↔AB', op: ':', rhs: '0 endpoints (infinite both ways)', note: 'Cannot be measured' },
        { lhs: 'Ray →AB', op: ':', rhs: '1 endpoint (starts at A)', note: 'Extends endlessly past B' },
        { lhs: 'Segment AB', op: ':', rhs: '2 endpoints (fixed A and B)', note: 'Finite measurable length' },
      ],
      answer: 'Line: 0, Ray: 1, Segment: 2',
    },
  },
  {
    id: 'points-on-line',
    title: 'Counting Segments on a Line',
    category: 'Angles & Lines',
    shortFormula: 'n(n − 1) ÷ 2',
    aliases: ['counting segments', 'segments on a line', 'points on a line'],
    solution: {
      kind: 'topic',
      topic: 'Counting Line Segments',
      definition:
        'Every pair of distinct points on a straight line determines exactly one unique line segment.',
      explanation:
        'For n collinear points on a line, count all distinct pairs using n(n − 1) ÷ 2 instead of listing by hand and risking duplicates.',
      keyFormula: 'Segments = n(n − 1) / 2',
      diagram: {
        type: 'points-on-line',
        caption: '5 points A, B, C, D, E form 10 unique line segments',
        labels: { count: '5', names: 'A,B,C,D,E', total: '10 line segments' },
      },
      question: 'How many line segments are formed by 5 points A, B, C, D, E on a line?',
      steps: [
        { lhs: 'Formula', op: '=', rhs: 'n(n − 1) / 2', note: 'n = 5 points' },
        { lhs: 'Count', op: '=', rhs: '(5 × 4) / 2 = 20 / 2 = 10', note: 'AB, AC, AD, AE, BC, BD, BE, CD, CE, DE' },
      ],
      answer: '10 line segments',
    },
  },
  {
    id: 'rays-vertex',
    title: 'Angles from Rays at a Vertex',
    category: 'Angles & Lines',
    shortFormula: 'k(k − 1) ÷ 2',
    aliases: ['counting angles', 'rays from vertex', 'rays at one vertex'],
    solution: {
      kind: 'topic',
      topic: 'Counting Angles from Rays',
      definition:
        'When k rays share the same starting point (vertex), every pair of rays forms one angle at that vertex.',
      explanation:
        'Use the exact same pair-counting rule k(k − 1) ÷ 2 to count all single, double, and combined angles cleanly.',
      keyFormula: 'Angles = k(k − 1) / 2',
      diagram: {
        type: 'rays-vertex',
        caption: '4 rays from vertex A form 6 angles',
        labels: { count: '4', vertex: 'A', names: 'B,C,D,E', total: '6 angles' },
      },
      question: 'How many angles are formed by 4 rays AB, AC, AD, AE starting at vertex A?',
      steps: [
        { lhs: 'Formula', op: '=', rhs: 'k(k − 1) / 2', note: 'k = 4 rays' },
        { lhs: 'Count', op: '=', rhs: '(4 × 3) / 2 = 6 angles', note: '3 single + 2 double + 1 outer' },
      ],
      answer: '6 angles',
    },
  },
  {
    id: 'angle-measure',
    title: 'Angle Measure & Classification',
    category: 'Angles & Lines',
    shortFormula: '0° to 360°',
    aliases: ['angle measure', 'reflex angle', 'complete angle', 'zero angle', 'protractor'],
    solution: {
      kind: 'topic',
      topic: 'Angle Classification (0°–360°)',
      definition:
        'Angles are classified by their degree opening: Zero (0°), Acute (0°–90°), Right (90°), Obtuse (90°–180°), Straight (180°), Reflex (180°–360°), and Complete (360°).',
      explanation:
        'Extending the arms of an angle does NOT change its measure — only the amount of turn between the two rays matters.',
      keyFormula: '0° < Acute < 90° < Obtuse < 180° < Reflex < 360°',
      diagram: {
        type: 'angle-measure',
        caption: '230° — Reflex angle (> 180° and < 360°)',
        labels: { deg: '230', degLabel: '230°', kind: 'Reflex Angle' },
      },
      question: 'What type of angle is 230°?',
      steps: [
        { lhs: 'Compare', op: ':', rhs: '180° < 230° < 360°', note: 'More than a straight line, less than a full turn' },
        { lhs: 'Type', op: '=', rhs: 'Reflex Angle', note: 'Final classification' },
      ],
      answer: 'Reflex Angle',
    },
  },
  {
    id: 'clock-angle',
    title: 'Clock Angles & Rotations',
    category: 'Angles & Lines',
    shortFormula: '|30H − 5.5M|',
    aliases: ['clock angle', 'clock hands', 'minute hand', 'hour hand'],
    solution: {
      kind: 'topic',
      topic: 'Clock Angles',
      definition:
        'A full clock face covers 360°. The minute hand moves 6° per minute, and the hour hand moves 30° per hour (0.5° per minute).',
      explanation:
        'To find the minor angle between both hands at H:M, compute |30H − 5.5M| and take the smaller angle ≤ 180°. The reflex angle is 360° − minor angle.',
      keyFormula: 'θ = |30 × H − 5.5 × M|',
      diagram: {
        type: 'clock-angle',
        caption: 'Hands at 9:00 form 90° (minor) and 270° (reflex)',
        labels: { hour: '9', minute: '0', angle: '90°', time: '9:00' },
      },
      question: 'Find the two angles between the clock hands at 9 o’clock.',
      steps: [
        { lhs: 'Minor angle', op: '=', rhs: '3 × 30° = 90°', note: '3 hour spaces from 9 to 12' },
        { lhs: 'Reflex angle', op: '=', rhs: '360° − 90° = 270°', note: 'Major angle around the clock' },
      ],
      answer: '90° and 270°',
    },
  },
  {
    id: 'compass-rose',
    title: 'Compass Directions & Turns',
    category: 'Angles & Lines',
    shortFormula: '45° per step',
    aliases: ['compass', 'compass directions', 'north east', 'compass turn'],
    solution: {
      kind: 'topic',
      topic: 'Compass Directions & Turn Angles',
      definition:
        'An 8-direction compass divides 360° into 8 equal steps of 45° each: N, NE, E, SE, S, SW, W, and NW.',
      explanation:
        'Adjacent cardinal directions (like N to E) are 90° apart. Adjacent cardinal to intercardinal directions (like N to NE) are 45° apart.',
      keyFormula: 'Turn Angle = Steps × 45°',
      diagram: {
        type: 'compass-rose',
        caption: 'Turning clockwise from NE to NW is 6 steps = 270°',
        labels: { from: 'NE', to: 'NW', dir: 'CW', angle: '270°' },
      },
      question: 'Through what angle do you turn clockwise from North-East to North-West?',
      steps: [
        { lhs: 'Steps', op: '=', rhs: 'NE→E→SE→S→SW→W→NW = 6 steps', note: 'Count clockwise 45° steps' },
        { lhs: 'Angle', op: '=', rhs: '6 × 45° = 270°', note: 'Multiply by 45° per step' },
      ],
      answer: '270°',
    },
  },
  {
    id: 'ruler-segment',
    title: 'Ruler Segment Construction',
    category: 'Angles & Lines',
    shortFormula: '1 cm = 10 mm',
    aliases: ['ruler segment', 'midpoint construction', 'construct segment', 'equal division'],
    solution: {
      kind: 'topic',
      topic: 'Measuring & Dividing Line Segments',
      definition:
        'On a centimetre ruler, each 1 cm interval is divided into 10 equal 1 mm divisions (0.1 cm each).',
      explanation:
        'Always align the starting point with the 0 cm mark. To find a midpoint divide by 2; to divide into k equal parts, mark multiples of length ÷ k.',
      keyFormula: 'Part Length = Total Length ÷ Number of Parts',
      diagram: {
        type: 'ruler-segment',
        caption: 'AB = 8.2 cm with AC = 3.7 cm cut off leaves CB = 4.5 cm',
        labels: { total: '8.2', name: 'AB', mark: '3.7', markLabel: 'C', title: 'AB = 8.2 cm' },
      },
      question: 'From AB = 8.2 cm, cut off AC = 3.7 cm. Find remaining CB.',
      steps: [
        { lhs: 'Formula', op: '=', rhs: 'CB = AB − AC', note: 'Subtract cut-off part' },
        { lhs: 'CB', op: '=', rhs: '8.2 − 3.7 = 4.5 cm', note: 'Verify on ruler scale' },
      ],
      answer: '4.5 cm',
    },
  },
  {
    id: 'spoked-wheel',
    title: 'Wheel Spokes & Equal Sectors',
    category: 'Circles & Arcs',
    shortFormula: '360° ÷ n',
    aliases: ['spoked wheel', 'wheel spokes', 'equal divisions circle', 'bicycle wheel'],
    solution: {
      kind: 'topic',
      topic: 'Equal Divisions of a Circle',
      definition:
        'When a wheel or circle is divided into n equally spaced spokes or parts around its centre, every consecutive pair forms the same central angle.',
      explanation:
        'Since a complete rotation around the centre is 360°, divide 360° by the total number of spokes or equal parts.',
      keyFormula: 'Angle = 360° ÷ n',
      diagram: {
        type: 'spoked-wheel',
        caption: '48 spokes → 360° ÷ 48 = 7.5° (7½°) between adjacent spokes',
        labels: { spokes: '48', angle: '7.5°' },
      },
      question: 'A bicycle wheel has 48 spokes. Find the angle between two consecutive spokes.',
      steps: [
        { lhs: 'Full circle', op: '=', rhs: '360°', note: 'Complete revolution around hub' },
        { lhs: 'Angle', op: '=', rhs: '360° ÷ 48 = 7.5° (7½°)', note: 'Divide equally by 48 spokes' },
      ],
      answer: '7½° (7.5°)',
    },
  },
];

export function findGeometryFigureByAlias(normalizedPhrase: string): GeometryFigureEntry | null {
  for (const fig of GEOMETRY_FIGURES) {
    if (fig.aliases.some((alias) => alias === normalizedPhrase)) {
      return fig;
    }
  }
  return null;
}
