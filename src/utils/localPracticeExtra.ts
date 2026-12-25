import type { PracticeProblem } from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeProblem(
  topicId: string,
  uid: string,
  index: number,
  difficulty: 'Foundation' | 'Intermediate' | 'Challenge',
  topicTitle: string,
  prompt: string,
  answer: string,
  hint: string,
  note: string,
  extraAccepted: string[] = [],
  diagram?: PracticeProblem['solution']['diagram'],
): PracticeProblem {
  return {
    id: `${topicId}-gen-${uid}-${index}`,
    difficulty,
    prompt,
    placeholder: `e.g. ${answer}`,
    acceptedAnswers: [answer, ...extraAccepted],
    hint,
    solution: {
      topic: topicTitle,
      question: prompt,
      diagram,
      steps: [
        { lhs: 'Step 1', op: ':', rhs: hint, note: 'Key rule' },
        { lhs: 'Answer', op: '=', rhs: answer, note },
      ],
      answer,
    },
  };
}

export function generateExtraTopicPractice(
  topicId: string,
  topicTitle: string,
  uid: string,
): PracticeProblem[] | null {
  switch (topicId) {
    case 'counting-place-value': {
      const h = randInt(2, 9), t = randInt(0, 9), o = randInt(1, 9);
      const n = h * 100 + t * 10 + o;
      const pv = h * 100;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `What is the place value of ${h} in ${n}?`, String(pv), `${h} is in the hundreds place.`, `${h} × 100 = ${pv}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Write the number for ${h} hundreds + ${t} tens + ${o} ones.`, String(n), 'Combine each place value.', `${pv} + ${t * 10} + ${o} = ${n}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find the difference between the place value and face value of ${h} in ${n}.`, String(pv - h), `Subtract ${h} from ${pv}.`, `${pv} - ${h} = ${pv - h}`),
      ];
    }
    case 'addition-subtraction': {
      const a = randInt(24, 68), b = randInt(15, 49);
      const c = randInt(60, 95), d = randInt(18, 49);
      const e = randInt(120, 350), f = randInt(45, 115);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Calculate: ${a} + ${b}`, String(a + b), 'Add ones first and carry any ten left.', `${a} + ${b} = ${a + b}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Calculate: ${c} - ${d}`, String(c - d), 'Borrow 1 ten if the top ones digit is smaller.', `${c} - ${d} = ${c - d}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `A school had ${e} books and lent out ${f}. How many remain?`, String(e - f), `Subtract ${f} from ${e}.`, `${e} - ${f} = ${e - f}`),
      ];
    }
    case 'multiplication-tables': {
      const a = randInt(4, 12), b = randInt(3, 9);
      const c = randInt(12, 24), d = randInt(3, 6);
      const e = randInt(11, 16), f = randInt(11, 14);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Calculate: ${a} × ${b}`, String(a * b), 'Use your times tables.', `${a} × ${b} = ${a * b}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Calculate: ${c} × ${d}`, String(c * d), `Split ${c} into tens and ones, multiply each by ${d}.`, `${c} × ${d} = ${c * d}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `${e} rows have ${f} seats each. How many seats total?`, String(e * f), `Multiply ${e} × ${f}.`, `${e} × ${f} = ${e * f}`),
      ];
    }
    case 'division-basics': {
      const d1 = randInt(3, 9), q1 = randInt(4, 12);
      const d2 = randInt(3, 7), q2 = randInt(4, 9), r2 = randInt(1, d2 - 1);
      const d3 = randInt(4, 8), q3 = randInt(8, 15);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Calculate: ${d1 * q1} ÷ ${d1}`, String(q1), `${d1} times what equals ${d1 * q1}?`, `${d1} × ${q1} = ${d1 * q1}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `What is the remainder when ${d2 * q2 + r2} is divided by ${d2}?`, String(r2), `Largest multiple below ${d2 * q2 + r2} is ${d2 * q2}.`, `Remainder = ${r2}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `${d3 * q3} apples are packed equally into ${d3} boxes. How many per box?`, String(q3), `Divide ${d3 * q3} by ${d3}.`, `${d3 * q3} ÷ ${d3} = ${q3}`),
      ];
    }
    case 'time-calendar-money': {
      const hrs = randInt(2, 6);
      const cost = randInt(8, 17);
      const weeks = randInt(2, 8);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `How many minutes are in ${hrs} hours?`, String(hrs * 60), 'Multiply hours by 60.', `${hrs} × 60 = ${hrs * 60}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `You buy an item for $${cost} and pay with $20. How much change do you get?`, String(20 - cost), `Subtract ${cost} from 20.`, `$20 - $${cost} = $${20 - cost}`, [`$${20 - cost}`]),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `How many days are there in ${weeks} weeks?`, String(weeks * 7), '1 week = 7 days.', `${weeks} × 7 = ${weeks * 7}`),
      ];
    }
    case 'measurement-units': {
      const m = randInt(2, 12);
      const kg = randInt(2, 9);
      const l = randInt(1, 5);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Convert ${m} meters into centimeters.`, String(m * 100), '1 m = 100 cm.', `${m} × 100 = ${m * 100} cm`, [`${m * 100} cm`]),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Convert ${kg}.5 kg into grams.`, String(kg * 1000 + 500), '1 kg = 1000 g.', `${kg}.5 × 1000 = ${kg * 1000 + 500} g`, [`${kg * 1000 + 500} g`]),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `How many 250 mL cups fill a ${l} L jug?`, String(l * 4), `Convert ${l} L to ${l * 1000} mL and divide by 250.`, `${l * 1000} ÷ 250 = ${l * 4}`),
      ];
    }
    case 'basic-shapes-patterns': {
      const side = randInt(3, 9);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, 'How many sides does a regular pentagon have?', '5', 'Prefix penta means 5.', '5 sides', [], { type: 'pentagon', caption: 'Regular pentagon' }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, 'How many lines of symmetry does an equilateral triangle have?', '3', 'One fold line through each vertex.', '3 lines of symmetry', [], { type: 'equilateral-triangle', caption: 'Equilateral triangle' }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find the perimeter of a square with side ${side} cm.`, String(side * 4), 'Perimeter of a square = 4 × side.', `4 × ${side} = ${side * 4} cm`, [`${side * 4} cm`], { type: 'square', caption: 'Square', labels: { s: `s = ${side} cm` } }),
      ];
    }
    case 'factors-multiples-hcf-lcm': {
      const g = randInt(2, 6);
      const a = g * 2, b = g * 3;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the HCF of ${a} and ${b}.`, String(g), 'Find the largest number dividing both evenly.', `HCF(${a}, ${b}) = ${g}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the LCM of ${a} and ${b}.`, String(g * 6), 'Use LCM = (a × b) / HCF.', `LCM(${a}, ${b}) = ${g * 6}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `If HCF = ${g}, LCM = ${g * 6}, and one number is ${a}, find the other number.`, String(b), 'Other = (HCF × LCM) / given.', `${b}`),
      ];
    }
    case 'roman-numerals-rounding': {
      const tens = randInt(2, 8) * 100;
      const small = randInt(12, 46);
      const big = randInt(54, 89);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Round ${tens + small} to the nearest hundred.`, String(tens), `Tens digit < 5, round down to ${tens}.`, `${tens}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Round ${tens + big} to the nearest hundred.`, String(tens + 100), `Tens digit ≥ 5, round up to ${tens + 100}.`, `${tens + 100}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, 'Write the Roman numeral XCIV as a regular number.', '94', 'XC = 90 and IV = 4.', '90 + 4 = 94'),
      ];
    }
    case 'lines-angles-polygons': {
      const a1 = randInt(20, 65);
      const a2 = randInt(45, 135);
      const v = randInt(30, 80) * 2;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the complement of a ${a1}° angle.`, String(90 - a1), 'Complementary angles add to 90°.', `90° - ${a1}° = ${90 - a1}°`, [`${90 - a1}°`], { type: 'complementary-angles', caption: 'Complementary angles (90°)' }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the supplement of a ${a2}° angle.`, String(180 - a2), 'Supplementary angles add to 180°.', `180° - ${a2}° = ${180 - a2}°`, [`${180 - a2}°`], { type: 'supplementary-angles', caption: 'Supplementary angles (180°)' }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `An isosceles triangle has vertex angle ${v}°. Find one base angle.`, String((180 - v) / 2), 'Subtract from 180° and divide by 2.', `${(180 - v) / 2}°`, [`${(180 - v) / 2}°`], { type: 'isosceles-triangle', caption: 'Isosceles triangle' }),
      ];
    }
    case 'simple-compound-interest': {
      const p = randInt(4, 12) * 100, r = randInt(3, 8), t = randInt(2, 4);
      const si = (p * r * t) / 100;
      const p2 = randInt(1, 5) * 1000;
      const amt2 = Math.round(p2 * 1.21);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find simple interest on $${p} at ${r}% per year for ${t} years.`, String(si), 'Use SI = (P × R × T) / 100.', `$${si}`, [`$${si}`]),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the maturity amount on $${p} at ${r}% simple interest for ${t} years.`, String(p + si), 'Amount = Principal + SI.', `$${p + si}`, [`$${p + si}`]),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find the compound amount on $${p2} at 10% annually for 2 years.`, String(amt2), `Multiply ${p2} × 1.21.`, `$${amt2}`, [`$${amt2}`]),
      ];
    }
    case 'direct-inverse-proportion': {
      const price = randInt(2, 7), q1 = randInt(3, 6), q2 = randInt(7, 10);
      const workers = randInt(3, 5), days = 6;
      const speed = randInt(4, 8) * 10;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `If ${q1} pens cost $${q1 * price}, how much do ${q2} pens cost?`, String(q2 * price), `1 pen costs $${price}.`, `$${q2 * price}`, [`$${q2 * price}`]),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `${workers} workers finish a job in ${days} days. How many days for ${workers * 2} workers?`, String(days / 2), 'Doubling workers halves the time.', `${days / 2} days`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `At ${speed} km/h a trip takes 4 hours. What speed (km/h) takes 2 hours?`, String(speed * 2), 'Halving time doubles required speed.', `${speed * 2} km/h`),
      ];
    }
    case 'squares-cubes-roots': {
      const s = randInt(5, 13), c = randInt(2, 6);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Evaluate: √${s * s}`, String(s), `What positive number squared equals ${s * s}?`, String(s)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Evaluate: ∛${c * c * c}`, String(c), `What number cubed equals ${c * c * c}?`, String(c)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Evaluate: ${s}² - ${s - 1}²`, String(2 * s - 1), 'Use a² - b² = (a - b)(a + b).', String(2 * s - 1)),
      ];
    }
    case 'speed-distance-time': {
      const s = randInt(4, 9) * 10, t = randInt(2, 5);
      const k = randInt(1, 5);
      const a = 3 * k;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `A car travels at ${s} km/h for ${t} hours. Find the distance in km.`, String(s * t), 'Distance = Speed × Time.', `${s * t} km`, [`${s * t} km`]),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Convert ${k * 18} km/h into m/s.`, String(k * 5), 'Multiply km/h by 5/18.', `${k * 5} m/s`, [`${k * 5} m/s`]),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Tap A fills a tank in ${a} h and Tap B in ${a * 2} h. Total hours together?`, `${(a * 2) / 3}`, 'Add hourly rates: 1/A + 1/B.', `${(a * 2) / 3}`),
      ];
    }
    case 'data-handling-graphs': {
      const base = randInt(2, 10), spread = randInt(8, 22);
      const deg = randInt(1, 4) * 36;
      const tot = randInt(2, 6) * 20;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the range of: ${base}, ${base + 4}, ${base + spread}, ${base + 2}`, String(spread), 'Range = Max - Min.', String(spread)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `A category is 1/4 of a pie chart. What is its central angle in degrees?`, '90', '(1/4) × 360°.', '90°', ['90°']),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `A pie chart slice of ${deg}° represents how many items out of ${tot}?`, String((deg / 360) * tot), 'Compute (angle / 360) × total.', String((deg / 360) * tot)),
      ];
    }
    case 'linear-inequalities': {
      const k = randInt(2, 6), rhs = randInt(3, 9) * k;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `What is the smallest integer x satisfying ${k}x > ${rhs}?`, String(rhs / k + 1), `Divide by ${k} to get x > ${rhs / k}.`, String(rhs / k + 1)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `If -x < ${k}, what is the boundary value for x?`, String(-k), 'Flip < to > when dividing by -1.', `x > ${-k}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `How many integers satisfy 1 ≤ x ≤ ${k + 2}?`, String(k + 2), `Count from 1 through ${k + 2} inclusive.`, String(k + 2)),
      ];
    }
    case 'real-numbers-surds': {
      const a = randInt(2, 6), b = randInt(2, 5);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Evaluate: √${a * a} × √${b * b}`, String(a * b), 'Evaluate each square root first.', `${a} × ${b} = ${a * b}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `If √${a * a * 2} = k√2, find k.`, String(a), `Factor out ${a * a}.`, `k = ${a}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Evaluate: (√${a + 3} + √${a})(√${a + 3} - √${a})`, '3', 'Use (p + q)(p - q) = p² - q².', `${a + 3} - ${a} = 3`),
      ];
    }
    case 'simultaneous-equations': {
      const x = randInt(4, 12), y = randInt(1, x - 1);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `If x + y = ${x + y} and x - y = ${x - y}, find x.`, String(x), 'Add the two equations and divide by 2.', `x = ${x}`),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `If x + y = ${x + y} and x - y = ${x - y}, find y.`, String(y), 'Subtract the second equation from the first.', `y = ${y}`),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `If y = 2x and x + y = ${3 * y}, find x.`, String(y), 'Substitute y = 2x ⇒ 3x = total.', `x = ${y}`),
      ];
    }
    case 'arithmetic-geometric-progressions': {
      const a = randInt(2, 7), d = randInt(2, 5), n = randInt(5, 9);
      const r = randInt(2, 3);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the ${n}th term of the AP: ${a}, ${a + d}, ${a + 2 * d}, ...`, String(a + (n - 1) * d), 'Use a + (n - 1)d.', String(a + (n - 1) * d)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the sum of the first ${n} positive integers.`, String((n * (n + 1)) / 2), 'Use n(n + 1) / 2.', String((n * (n + 1)) / 2)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find the 4th term of the GP: ${a}, ${a * r}, ${a * r * r}, ...`, String(a * r * r * r), `Multiply by r = ${r} three times.`, String(a * r * r * r)),
      ];
    }
    case 'circles-theorems': {
      const r = randInt(1, 3) * 7;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the circumference of a circle with radius ${r} cm (π = 22/7).`, String(2 * 22 * (r / 7)), 'Use C = 2πr.', `${2 * 22 * (r / 7)} cm`, [`${2 * 22 * (r / 7)} cm`], { type: 'circle', caption: 'Circle', labels: { r: `r = ${r} cm` } }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the area of a semicircle with radius ${r} cm (π = 22/7).`, String(11 * (r / 7) * r), 'Use ½πr².', `${11 * (r / 7) * r} cm²`, [`${11 * (r / 7) * r} cm²`], { type: 'semicircle', caption: 'Semicircle', labels: { r: `r = ${r} cm` } }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find the arc length of a 90° sector with radius ${r} cm (π = 22/7).`, String((11 * r) / 7), 'One-quarter of circumference 2πr.', `${(11 * r) / 7} cm`, [`${(11 * r) / 7} cm`], { type: 'sector', caption: 'Circle sector & arc' }),
      ];
    }
    case 'surface-area-volume-3d': {
      const a = randInt(2, 6);
      const r = 7, h = randInt(1, 4) * 3;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the volume of a cube of edge ${a} cm.`, String(a ** 3), 'V = a³.', `${a ** 3} cm³`, [`${a ** 3} cm³`], { type: 'cube', caption: 'Cube', labels: { a: `a = ${a} cm` } }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the volume of a cylinder with r = 7 cm and h = ${h} cm (π = 22/7).`, String(154 * h), 'V = πr²h.', `${154 * h} cm³`, [`${154 * h} cm³`], { type: 'cylinder', caption: 'Cylinder', labels: { r: 'r = 7 cm', h: `h = ${h} cm` } }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find the volume of a cone with r = 7 cm and h = ${h} cm (π = 22/7).`, String((154 * h) / 3), 'V = (1/3)πr²h.', `${(154 * h) / 3} cm³`, [`${(154 * h) / 3} cm³`], { type: 'cone', caption: 'Right circular cone', labels: { r: 'r = 7 cm', h: `h = ${h} cm` } }),
      ];
    }
    case 'heights-distances-trig': {
      const h = randInt(8, 30);
      const k = randInt(1, 3);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `A ${h} m tower casts a shadow at 45° elevation. Find the shadow length (m).`, String(h), 'tan(45°) = 1.', `${h} m`, [`${h} m`], { type: 'right-triangle', caption: 'Right-angled triangle (45°)', labels: { a: `${h} m` } }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, 'Evaluate: sin²(60°) + cos²(60°).', '1', 'Fundamental identity sin²θ + cos²θ = 1.', '1', [], { type: 'right-triangle', caption: 'Right-angled triangle' }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `A ladder reaches ${4 * k} m up a wall with its base ${3 * k} m away. Find ladder length.`, String(5 * k), 'Apply Pythagoras theorem.', `${5 * k} m`, [`${5 * k} m`], { type: 'right-triangle', caption: 'Right-angled triangle', labels: { a: `${4 * k} m`, b: `${3 * k} m` } }),
      ];
    }
    case 'constructions-similarity': {
      const k = randInt(2, 5), baseArea = randInt(4, 12);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Similar triangles have corresponding sides 4 cm and ${4 * k} cm. Find scale factor.`, String(k), 'Divide larger side by smaller side.', String(k), [], { type: 'triangle', caption: 'Similar triangles' }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Side ratio is 1:${k}. If smaller triangle area is ${baseArea} cm², find larger area.`, String(baseArea * k * k), 'Area scales by k².', `${baseArea * k * k} cm²`, [`${baseArea * k * k} cm²`], { type: 'triangle', caption: 'Similar triangles' }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `An equilateral triangle has side ${k * 3} cm. Find its perimeter.`, String(k * 9), 'All 3 sides are equal.', `${k * 9} cm`, [`${k * 9} cm`], { type: 'equilateral-triangle', caption: 'Equilateral triangle' }),
      ];
    }
    case 'sets-relations-functions': {
      const n = randInt(2, 5);
      const a = randInt(8, 16), b = randInt(7, 14), inter = randInt(2, 5);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `How many subsets does a set of ${n} elements have?`, String(2 ** n), 'Use 2ⁿ.', String(2 ** n)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `If n(A) = ${a}, n(B) = ${b}, n(A ∩ B) = ${inter}, find n(A ∪ B).`, String(a + b - inter), 'Add n(A)+n(B) and subtract intersection.', String(a + b - inter)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `If f(x) = 2x + ${inter}, find f(3).`, String(6 + inter), 'Substitute x = 3.', String(6 + inter)),
      ];
    }
    case 'complex-numbers': {
      const k = randInt(1, 3);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, 'Evaluate: i² + 1', '0', 'Remember i² = -1.', '-1 + 1 = 0'),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the modulus |${3 * k} + ${4 * k}i|.`, String(5 * k), 'Use √(a² + b²).', String(5 * k)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Evaluate: (${k} + 2i)(${k} - 2i)`, String(k * k + 4), 'z · z̄ = a² + b².', String(k * k + 4)),
      ];
    }
    case 'permutations-combinations': {
      const n = randInt(4, 7);
      const fact = n === 4 ? 24 : n === 5 ? 120 : n === 6 ? 720 : 5040;
      const comb = (n * (n - 1)) / 2;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Evaluate: ${n}!`, String(fact), 'Multiply integers from n down to 1.', String(fact)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Evaluate: ${n}C2`, String(comb), 'Use n(n - 1) / 2.', String(comb)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Evaluate: ${n}P2`, String(n * (n - 1)), 'Use n(n - 1).', String(n * (n - 1))),
      ];
    }
    case 'logarithms-exponentials': {
      const p = randInt(2, 6);
      const q = randInt(2, 4);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Evaluate: log₂(${2 ** p})`, String(p), `2 to what power gives ${2 ** p}?`, String(p)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Evaluate: log₁₀(${10 ** q})`, String(q), `Count zeros in ${10 ** q}.`, String(q)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Solve for x: log₃(x) = ${q}`, String(3 ** q), `Rewrite as x = 3^${q}.`, String(3 ** q)),
      ];
    }
    case 'conic-sections': {
      const r = randInt(3, 11), a = randInt(2, 8);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the radius of the circle x² + y² = ${r * r}.`, String(r), 'Take √r².', String(r), [], { type: 'circle', caption: 'Circle', labels: { r: `r = ${r}` } }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `For parabola y² = ${4 * a}x, find focus x-coordinate a.`, String(a), 'Compare with y² = 4ax.', String(a), [], { type: 'coordinate-plane', caption: 'Coordinate plane' }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `For ellipse x²/${(a + 2) ** 2} + y²/${a ** 2} = 1, find semi-major axis a.`, String(a + 2), 'Square root of larger denominator.', String(a + 2), [], { type: 'coordinate-plane', caption: 'Coordinate plane' }),
      ];
    }
    case 'matrices-determinants': {
      const a = randInt(2, 7), b = randInt(1, 5), c = randInt(1, 4), d = randInt(2, 6);
      const det = a * d - b * c;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find det([[${a}, ${b}], [${c}, ${d}]]).`, String(det), 'Use ad - bc.', String(det)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the trace of [[${a}, ${b}], [${c}, ${d}]].`, String(a + d), 'Add main diagonal entries.', String(a + d)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `If det([[k, 2], [${c}, ${2 * c}]]) = 0, find k.`, '1', 'Set 2ck - 2c = 0.', '1'),
      ];
    }
    case 'vectors-3d-geometry': {
      const k = randInt(1, 3), a = randInt(2, 6), b = randInt(2, 6);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Find the magnitude of vector (${3 * k}, ${4 * k}).`, String(5 * k), 'Use √(x² + y²).', String(5 * k), [], { type: 'coordinate-plane', caption: 'Coordinate vector' }),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find the dot product of (${a}, 2) and (3, ${b}).`, String(3 * a + 2 * b), 'Multiply matching components & add.', String(3 * a + 2 * b), [], { type: 'coordinate-plane', caption: 'Coordinate plane' }),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find the magnitude of 3D vector (2, 3, 6).`, '7', '√(4 + 9 + 36) = √49.', '7', [], { type: 'cuboid', caption: '3D space diagonal' }),
      ];
    }
    case 'limits-continuity': {
      const c = randInt(2, 7), m = randInt(2, 5);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Evaluate: lim(x→${c}) (${m}x + 1)`, String(m * c + 1), `Substitute x = ${c}.`, String(m * c + 1)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Evaluate: lim(x→${c}) (x² - ${c * c}) / (x - ${c})`, String(2 * c), 'Factor numerator and cancel.', String(2 * c)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Evaluate: lim(x→0) [sin(${m}x) / x]`, String(m), `Factor out ${m} to use sin(u)/u → 1.`, String(m)),
      ];
    }
    case 'differential-equations': {
      const ord = randInt(2, 4), k = randInt(2, 6);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `What is the order of d^${ord}y/dx^${ord} + y = 0?`, String(ord), 'Highest derivative order.', String(ord)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `If dy/dx = ${k} and y(0) = 2, find y(3).`, String(3 * k + 2), `y = ${k}x + 2.`, String(3 * k + 2)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `If dy/dx = 2x and y(0) = ${k}, find y(3).`, String(9 + k), `y = x² + ${k}.`, String(9 + k)),
      ];
    }
    case 'probability-distributions': {
      const n = randInt(2, 6) * 4;
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, 'If P(A ∩ B) = 0.2 and P(B) = 0.5, find P(A | B).', '0.4', 'P(A ∩ B) / P(B).', '0.4', ['2/5']),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Find binomial mean for n = ${n}, p = 0.5.`, String(n / 2), 'Mean = np.', String(n / 2)),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Find binomial variance for n = ${n}, p = 0.5.`, String(n / 4), 'Variance = np(1 - p).', String(n / 4)),
      ];
    }
    case 'linear-programming': {
      const a = randInt(2, 6), b = randInt(2, 5);
      return [
        makeProblem(topicId, uid, 1, 'Foundation', topicTitle, `Maximize Z = ${a}x + y at corners (0,0), (4,0), (0,3).`, String(4 * a), 'Evaluate Z at all corners.', String(4 * a)),
        makeProblem(topicId, uid, 2, 'Intermediate', topicTitle, `Minimize C = 5x + ${b}y at corners (3,0), (0,4).`, String(Math.min(15, 4 * b)), 'Compare corner values.', String(Math.min(15, 4 * b))),
        makeProblem(topicId, uid, 3, 'Challenge', topicTitle, `Maximize Z = ${a}x + ${b}y subject to x,y ≥ 0 and x + y ≤ 5.`, String(5 * Math.max(a, b)), 'Check (5,0) and (0,5).', String(5 * Math.max(a, b))),
      ];
    }
    default:
      return null;
  }
}
