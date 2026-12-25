import type { PracticeProblem } from '../types/math';
import { generateExtraTopicPractice } from './localPracticeExtra.ts';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function simpFrac(n: number, d: number): string {
  const g = gcd(n, d);
  const sn = n / g;
  const sd = d / g;
  return sd === 1 ? String(sn) : `${sn}/${sd}`;
}

let genCounter = 0;

export function generateLocalPracticeSet(
  topicId: string,
  topicTitle: string,
): PracticeProblem[] {
  genCounter += 1;
  const uid = `${Date.now().toString(36)}-${genCounter}`;

  switch (topicId) {
    case 'bodmas': {
      const a1 = randInt(3, 9), b1 = randInt(2, 6), c1 = randInt(2, 5);
      const ans1 = a1 + b1 * c1;
      const a2 = randInt(4, 8), b2 = randInt(2, 5), c2 = randInt(3, 7), d2 = randInt(2, 6);
      const ans2 = (a2 + b2) * c2 - d2;
      const p3 = randInt(2, 4), q3 = randInt(2, 4), r3 = randInt(2, 5);
      const ans3 = Math.pow(p3, 2) + q3 * (r3 + 2);
      return [
        {
          id: `bodmas-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Evaluate: ${a1} + ${b1} × ${c1}`,
          placeholder: `e.g. ${ans1}`,
          acceptedAnswers: [String(ans1)],
          hint: 'Multiply before adding (DM before AS).',
          solution: {
            topic: topicTitle,
            question: `${a1} + ${b1} × ${c1}`,
            steps: [
              { lhs: '', op: '', rhs: `${a1} + ${b1} × ${c1}`, note: 'Given expression' },
              { lhs: '', op: '=', rhs: `${a1} + ${b1 * c1}`, note: 'Multiply first' },
              { lhs: '', op: '=', rhs: String(ans1), note: 'Add remaining terms' },
            ],
            answer: String(ans1),
          },
        },
        {
          id: `bodmas-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Simplify: (${a2} + ${b2}) × ${c2} - ${d2}`,
          placeholder: `e.g. ${ans2}`,
          acceptedAnswers: [String(ans2)],
          hint: 'Solve inside brackets first, then multiply, then subtract.',
          solution: {
            topic: topicTitle,
            question: `(${a2} + ${b2}) × ${c2} - ${d2}`,
            steps: [
              { lhs: '', op: '', rhs: `(${a2} + ${b2}) × ${c2} - ${d2}`, note: 'Given expression' },
              { lhs: '', op: '=', rhs: `${a2 + b2} × ${c2} - ${d2}`, note: 'Evaluate brackets first' },
              { lhs: '', op: '=', rhs: `${(a2 + b2) * c2} - ${d2}`, note: 'Multiply next' },
              { lhs: '', op: '=', rhs: String(ans2), note: 'Subtract to finish' },
            ],
            answer: String(ans2),
          },
        },
        {
          id: `bodmas-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Evaluate: ${p3}² + ${q3} × (${r3} + 2)`,
          placeholder: `e.g. ${ans3}`,
          acceptedAnswers: [String(ans3)],
          hint: 'Solve brackets, then the exponent, then multiply and add.',
          solution: {
            topic: topicTitle,
            question: `${p3}² + ${q3} × (${r3} + 2)`,
            steps: [
              { lhs: '', op: '', rhs: `${p3}² + ${q3} × (${r3} + 2)`, note: 'Given expression' },
              { lhs: '', op: '=', rhs: `${p3}² + ${q3} × ${r3 + 2}`, note: 'Evaluate brackets first' },
              { lhs: '', op: '=', rhs: `${p3 * p3} + ${q3} × ${r3 + 2}`, note: 'Evaluate power next' },
              { lhs: '', op: '=', rhs: `${p3 * p3} + ${q3 * (r3 + 2)}`, note: 'Multiply next' },
              { lhs: '', op: '=', rhs: String(ans3), note: 'Add for final answer' },
            ],
            answer: String(ans3),
          },
        },
      ];
    }

    case 'fractions': {
      const d1 = randInt(3, 6), n1 = randInt(1, d1 - 1), n2 = randInt(1, d1 - 1);
      const ans1 = simpFrac(n1 + n2, d1);
      const a2 = randInt(1, 3), b2 = randInt(3, 5), c2 = randInt(1, 2), d2 = b2 + 1;
      const lcd = lcm(b2, d2);
      const num2 = a2 * (lcd / b2) + c2 * (lcd / d2);
      const ans2 = simpFrac(num2, lcd);
      const p3 = randInt(2, 5), q3 = randInt(3, 7), r3 = randInt(1, 4), s3 = randInt(2, 5);
      const ans3 = simpFrac(p3 * s3, q3 * r3);
      return [
        {
          id: `frac-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Add and simplify: ${n1}/${d1} + ${n2}/${d1}`,
          placeholder: 'e.g. 5/4',
          acceptedAnswers: [ans1, `${n1 + n2}/${d1}`],
          hint: 'With the same denominator, add the numerators and simplify.',
          solution: {
            topic: topicTitle,
            question: `${n1}/${d1} + ${n2}/${d1}`,
            steps: [
              { lhs: '', op: '', rhs: `${n1}/${d1} + ${n2}/${d1}`, note: 'Common denominator already present' },
              { lhs: '', op: '=', rhs: `${n1 + n2}/${d1}`, note: 'Add numerators' },
              { lhs: '', op: '=', rhs: ans1, note: 'Simplified form' },
            ],
            answer: ans1,
          },
        },
        {
          id: `frac-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Add and simplify: ${a2}/${b2} + ${c2}/${d2}`,
          placeholder: 'e.g. 11/12',
          acceptedAnswers: [ans2, `${num2}/${lcd}`],
          hint: `Use the least common denominator (${lcd}).`,
          solution: {
            topic: topicTitle,
            question: `${a2}/${b2} + ${c2}/${d2}`,
            steps: [
              { lhs: '', op: '', rhs: `${a2}/${b2} + ${c2}/${d2}`, note: 'Given fractions' },
              { lhs: '', op: '=', rhs: `${a2 * (lcd / b2)}/${lcd} + ${c2 * (lcd / d2)}/${lcd}`, note: `Convert to LCD = ${lcd}` },
              { lhs: '', op: '=', rhs: `${num2}/${lcd}`, note: 'Add numerators' },
              { lhs: '', op: '=', rhs: ans2, note: 'Simplified answer' },
            ],
            answer: ans2,
          },
        },
        {
          id: `frac-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Divide and simplify: ${p3}/${q3} ÷ ${r3}/${s3}`,
          placeholder: 'e.g. 8/9',
          acceptedAnswers: [ans3, `${p3 * s3}/${q3 * r3}`],
          hint: 'Keep the first fraction, change ÷ to ×, and flip the second fraction.',
          solution: {
            topic: topicTitle,
            question: `${p3}/${q3} ÷ ${r3}/${s3}`,
            steps: [
              { lhs: '', op: '', rhs: `${p3}/${q3} ÷ ${r3}/${s3}`, note: 'Given division' },
              { lhs: '', op: '=', rhs: `${p3}/${q3} × ${s3}/${r3}`, note: 'Keep, Change, Flip' },
              { lhs: '', op: '=', rhs: `${p3 * s3}/${q3 * r3}`, note: 'Multiply across' },
              { lhs: '', op: '=', rhs: ans3, note: 'Simplify to lowest terms' },
            ],
            answer: ans3,
          },
        },
      ];
    }

    case 'decimals': {
      const a1 = Number((randInt(12, 48) / 10).toFixed(1));
      const b1 = Number((randInt(11, 39) / 10).toFixed(1));
      const ans1 = Number((a1 + b1).toFixed(2));
      const a2 = Number((randInt(14, 45) / 10).toFixed(1));
      const b2 = randInt(2, 6);
      const ans2 = Number((a2 * b2).toFixed(2));
      const a3 = Number((randInt(25, 95) / 100).toFixed(2));
      const ans3 = Number((a3 * 100).toFixed(2));
      return [
        {
          id: `dec-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Calculate: ${a1} + ${b1}`,
          placeholder: `e.g. ${ans1}`,
          acceptedAnswers: [String(ans1)],
          hint: 'Line up the decimal points vertically before adding.',
          solution: {
            topic: topicTitle,
            question: `${a1} + ${b1}`,
            steps: [
              { lhs: '', op: '', rhs: `${a1} + ${b1}`, note: 'Align decimal points' },
              { lhs: '', op: '=', rhs: String(ans1), note: 'Add tenths and ones' },
            ],
            answer: String(ans1),
          },
        },
        {
          id: `dec-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Multiply: ${a2} × ${b2}`,
          placeholder: `e.g. ${ans2}`,
          acceptedAnswers: [String(ans2)],
          hint: 'Multiply ignoring the decimal point, then place 1 decimal digit back.',
          solution: {
            topic: topicTitle,
            question: `${a2} × ${b2}`,
            steps: [
              { lhs: '', op: '', rhs: `${Math.round(a2 * 10)} × ${b2} = ${Math.round(a2 * 10) * b2}`, note: 'Multiply whole numbers first' },
              { lhs: '', op: '=', rhs: String(ans2), note: 'Place 1 decimal place from right' },
            ],
            answer: String(ans2),
          },
        },
        {
          id: `dec-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Evaluate: ${a3} × 10²`,
          placeholder: `e.g. ${ans3}`,
          acceptedAnswers: [String(ans3)],
          hint: 'Multiplying by 10² shifts the decimal point 2 places to the right.',
          solution: {
            topic: topicTitle,
            question: `${a3} × 10²`,
            steps: [
              { lhs: '', op: '', rhs: `${a3} × 100`, note: '10² = 100' },
              { lhs: '', op: '=', rhs: String(ans3), note: 'Shift decimal point 2 places right' },
            ],
            answer: String(ans3),
          },
        },
      ];
    }

    case 'percentage': {
      const p1 = randInt(2, 8) * 5;
      const base1 = randInt(2, 9) * 20;
      const ans1 = (p1 / 100) * base1;
      const cost = randInt(4, 10) * 50;
      const profitPct = randInt(2, 5) * 5;
      const ans2 = cost + (cost * profitPct) / 100;
      const orig = randInt(4, 10) * 20;
      const inc = orig / 4;
      return [
        {
          id: `pct-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Find ${p1}% of ${base1}.`,
          placeholder: `e.g. ${ans1}`,
          acceptedAnswers: [String(ans1)],
          hint: `Multiply ${p1}/100 by ${base1}.`,
          solution: {
            topic: topicTitle,
            question: `${p1}% of ${base1}`,
            steps: [
              { lhs: '', op: '', rhs: `(${p1} / 100) × ${base1}`, note: 'Write % as fraction' },
              { lhs: '', op: '=', rhs: String(ans1), note: 'Compute value' },
            ],
            answer: String(ans1),
          },
        },
        {
          id: `pct-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `An item bought for $${cost} is sold at a ${profitPct}% profit. Find the selling price.`,
          placeholder: `e.g. ${ans2}`,
          acceptedAnswers: [String(ans2), `$${ans2}`],
          hint: `Compute ${profitPct}% of ${cost}, then add it to $${cost}.`,
          solution: {
            topic: topicTitle,
            question: `CP = $${cost}, Profit = ${profitPct}%`,
            steps: [
              { lhs: 'Profit', op: '=', rhs: `${profitPct}% of ${cost} = $${(cost * profitPct) / 100}`, note: 'Calculate profit amount' },
              { lhs: 'SP', op: '=', rhs: `${cost} + ${(cost * profitPct) / 100} = $${ans2}`, note: 'Selling Price = CP + Profit' },
            ],
            answer: `$${ans2}`,
          },
        },
        {
          id: `pct-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `A price rises from $${orig} to $${orig + inc}. What is the percentage increase?`,
          placeholder: 'e.g. 25%',
          acceptedAnswers: ['25', '25%'],
          hint: 'Divide the increase by the original value and multiply by 100%.',
          solution: {
            topic: topicTitle,
            question: `Original = $${orig}, New = $${orig + inc}`,
            steps: [
              { lhs: 'Increase', op: '=', rhs: `${orig + inc} - ${orig} = ${inc}`, note: 'Find change amount' },
              { lhs: '% Increase', op: '=', rhs: `(${inc} / ${orig}) × 100% = 25%`, note: 'Divide by original × 100%' },
            ],
            answer: '25%',
          },
        },
      ];
    }

    case 'ratio': {
      const k1 = randInt(2, 6), a1 = randInt(2, 5), b1 = a1 + 1;
      const ans1 = `${a1}:${b1}`;
      const unitPrice = randInt(3, 8), n2 = randInt(3, 5), m2 = randInt(6, 9);
      const ans2 = unitPrice * m2;
      const totalShare = randInt(4, 9) * 10;
      const rA = 2, rB = 3;
      const ans3 = (totalShare * rA) / (rA + rB);
      return [
        {
          id: `ratio-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Simplify the ratio ${a1 * k1}:${b1 * k1} to lowest terms.`,
          placeholder: `e.g. ${ans1}`,
          acceptedAnswers: [ans1],
          hint: `Divide both numbers by ${k1}.`,
          solution: {
            topic: topicTitle,
            question: `Simplify ${a1 * k1}:${b1 * k1}`,
            steps: [
              { lhs: '', op: '', rhs: `${a1 * k1} ÷ ${k1} : ${b1 * k1} ÷ ${k1}`, note: `Divide both terms by GCF ${k1}` },
              { lhs: '', op: '=', rhs: ans1, note: 'Simplest ratio' },
            ],
            answer: ans1,
          },
        },
        {
          id: `ratio-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `If ${n2} notebooks cost $${n2 * unitPrice}, how much do ${m2} notebooks cost?`,
          placeholder: `e.g. ${ans2}`,
          acceptedAnswers: [String(ans2), `$${ans2}`],
          hint: `Find the price of 1 notebook first by dividing by ${n2}.`,
          solution: {
            topic: topicTitle,
            question: `${n2} notebooks = $${n2 * unitPrice}`,
            steps: [
              { lhs: '1 notebook', op: '=', rhs: `$${n2 * unitPrice} ÷ ${n2} = $${unitPrice}`, note: 'Unitary step: find cost of 1' },
              { lhs: `${m2} notebooks`, op: '=', rhs: `${m2} × $${unitPrice} = $${ans2}`, note: `Multiply by ${m2}` },
            ],
            answer: `$${ans2}`,
          },
        },
        {
          id: `ratio-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Split $${totalShare} in the ratio 2:3. What is the smaller share?`,
          placeholder: `e.g. ${ans3}`,
          acceptedAnswers: [String(ans3), `$${ans3}`],
          hint: 'Total parts = 2 + 3 = 5. Find 2/5 of the total.',
          solution: {
            topic: topicTitle,
            question: `Split $${totalShare} in ratio 2:3`,
            steps: [
              { lhs: '1 part', op: '=', rhs: `$${totalShare} ÷ 5 = $${totalShare / 5}`, note: 'Divide by total parts (2 + 3)' },
              { lhs: 'Smaller share (2 parts)', op: '=', rhs: `2 × $${totalShare / 5} = $${ans3}`, note: 'Multiply by 2' },
            ],
            answer: `$${ans3}`,
          },
        },
      ];
    }

    case 'exponents': {
      const e1 = randInt(2, 4), e2 = randInt(2, 3), ans1 = Math.pow(2, e1 + e2);
      const ans2 = -randInt(4, 9) + randInt(10, 18);
      const expB = randInt(4, 7), expSub = randInt(2, 3);
      const ans3 = Math.pow(3, expB - expSub);
      return [
        {
          id: `exp-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Evaluate: 2^${e1} × 2^${e2}`,
          placeholder: `e.g. ${ans1}`,
          acceptedAnswers: [String(ans1), `2^${e1 + e2}`],
          hint: 'Same base multiplication: add the exponents.',
          solution: {
            topic: topicTitle,
            question: `2^${e1} × 2^${e2}`,
            steps: [
              { lhs: '', op: '', rhs: `2^(${e1} + ${e2}) = 2^${e1 + e2}`, note: 'a^m × a^n = a^(m+n)' },
              { lhs: '', op: '=', rhs: String(ans1), note: 'Evaluate power' },
            ],
            answer: String(ans1),
          },
        },
        {
          id: `exp-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Evaluate: ${ans2 - 12} + 12 - 0 × 5`,
          placeholder: `e.g. ${ans2}`,
          acceptedAnswers: [String(ans2)],
          hint: 'Multiply 0 × 5 = 0 first, then add integers carefully.',
          solution: {
            topic: topicTitle,
            question: `${ans2 - 12} + 12 - 0 × 5`,
            steps: [
              { lhs: '', op: '', rhs: `${ans2 - 12} + 12 - 0`, note: '0 × 5 = 0' },
              { lhs: '', op: '=', rhs: String(ans2), note: 'Combine integers' },
            ],
            answer: String(ans2),
          },
        },
        {
          id: `exp-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Evaluate: 3^${expB} ÷ 3^${expSub}`,
          placeholder: `e.g. ${ans3}`,
          acceptedAnswers: [String(ans3), `3^${expB - expSub}`],
          hint: 'Same base division: subtract the exponents.',
          solution: {
            topic: topicTitle,
            question: `3^${expB} ÷ 3^${expSub}`,
            steps: [
              { lhs: '', op: '', rhs: `3^(${expB} - ${expSub}) = 3^${expB - expSub}`, note: 'a^m ÷ a^n = a^(m-n)' },
              { lhs: '', op: '=', rhs: String(ans3), note: 'Compute result' },
            ],
            answer: String(ans3),
          },
        },
      ];
    }

    case 'linear': {
      const a1 = randInt(2, 6), x1 = randInt(2, 9), b1 = randInt(3, 12);
      const rhs1 = a1 * x1 + b1;
      const a2 = randInt(2, 5), x2 = randInt(2, 8), c2 = randInt(1, 6);
      const rhs2 = a2 * (x2 + c2);
      const m3 = randInt(5, 8), n3 = randInt(2, 4), x3 = randInt(2, 7), p3 = randInt(2, 9);
      const q3 = (m3 - n3) * x3 - p3;
      return [
        {
          id: `lin-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Solve for x: ${a1}x + ${b1} = ${rhs1}`,
          placeholder: `e.g. ${x1}`,
          acceptedAnswers: [String(x1), `x=${x1}`],
          hint: `Subtract ${b1} from both sides, then divide by ${a1}.`,
          solution: {
            topic: topicTitle,
            question: `${a1}x + ${b1} = ${rhs1}`,
            steps: [
              { lhs: `${a1}x + ${b1}`, op: '=', rhs: String(rhs1), note: 'Given equation' },
              { lhs: `${a1}x`, op: '=', rhs: String(rhs1 - b1), note: `Subtract ${b1} from both sides` },
              { lhs: 'x', op: '=', rhs: String(x1), note: `Divide both sides by ${a1}` },
            ],
            answer: `x = ${x1}`,
          },
        },
        {
          id: `lin-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Solve for y: ${a2}(y + ${c2}) = ${rhs2}`,
          placeholder: `e.g. ${x2}`,
          acceptedAnswers: [String(x2), `y=${x2}`],
          hint: `Divide both sides by ${a2} first, or distribute ${a2} into brackets.`,
          solution: {
            topic: topicTitle,
            question: `${a2}(y + ${c2}) = ${rhs2}`,
            steps: [
              { lhs: `${a2}(y + ${c2})`, op: '=', rhs: String(rhs2), note: 'Given equation' },
              { lhs: `y + ${c2}`, op: '=', rhs: String(x2 + c2), note: `Divide both sides by ${a2}` },
              { lhs: 'y', op: '=', rhs: String(x2), note: `Subtract ${c2} from both sides` },
            ],
            answer: `y = ${x2}`,
          },
        },
        {
          id: `lin-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Solve for x: ${m3}x - ${p3} = ${n3}x + ${q3}`,
          placeholder: `e.g. ${x3}`,
          acceptedAnswers: [String(x3), `x=${x3}`],
          hint: `Move ${n3}x to the left side and -${p3} to the right side.`,
          solution: {
            topic: topicTitle,
            question: `${m3}x - ${p3} = ${n3}x + ${q3}`,
            steps: [
              { lhs: `${m3}x - ${p3}`, op: '=', rhs: `${n3}x + ${q3}`, note: 'Given equation' },
              { lhs: `${m3 - n3}x`, op: '=', rhs: String(q3 + p3), note: `Collect x terms and constants` },
              { lhs: 'x', op: '=', rhs: String(x3), note: `Divide both sides by ${m3 - n3}` },
            ],
            answer: `x = ${x3}`,
          },
        },
      ];
    }

    case 'polynomials': {
      const a1 = randInt(2, 6);
      const ans1 = `x² + ${2 * a1}x + ${a1 * a1}`;
      const b2 = randInt(3, 8);
      const ans2 = `(x - ${b2})(x + ${b2})`;
      const p3 = randInt(1, 4), q3 = randInt(2, 5);
      const ans3 = `(x + ${p3})(x + ${q3})`;
      return [
        {
          id: `poly-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Expand: (x + ${a1})²`,
          placeholder: `e.g. x^2 + ${2 * a1}x + ${a1 * a1}`,
          acceptedAnswers: [ans1, `x^2+${2 * a1}x+${a1 * a1}`],
          hint: 'Use (a + b)² = a² + 2ab + b².',
          solution: {
            topic: topicTitle,
            question: `(x + ${a1})²`,
            steps: [
              { lhs: '', op: '', rhs: `x² + 2(x)(${a1}) + ${a1}²`, note: 'Apply (a + b)² identity' },
              { lhs: '', op: '=', rhs: ans1, note: 'Simplify terms' },
            ],
            answer: ans1,
          },
        },
        {
          id: `poly-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Factorize: x² - ${b2 * b2}`,
          placeholder: `e.g. (x - ${b2})(x + ${b2})`,
          acceptedAnswers: [ans2, `(x+${b2})(x-${b2})`],
          hint: 'Use difference of squares: a² - b² = (a - b)(a + b).',
          solution: {
            topic: topicTitle,
            question: `Factorize x² - ${b2 * b2}`,
            steps: [
              { lhs: '', op: '', rhs: `x² - ${b2}²`, note: 'Write as a² - b²' },
              { lhs: '', op: '=', rhs: ans2, note: 'Apply a² - b² = (a - b)(a + b)' },
            ],
            answer: ans2,
          },
        },
        {
          id: `poly-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Factorize: x² + ${p3 + q3}x + ${p3 * q3}`,
          placeholder: `e.g. (x + ${p3})(x + ${q3})`,
          acceptedAnswers: [ans3, `(x+${q3})(x+${p3})`],
          hint: `Find two numbers adding to ${p3 + q3} and multiplying to ${p3 * q3}.`,
          solution: {
            topic: topicTitle,
            question: `Factorize x² + ${p3 + q3}x + ${p3 * q3}`,
            steps: [
              { lhs: '', op: '', rhs: `${p3} + ${q3} = ${p3 + q3} and ${p3} × ${q3} = ${p3 * q3}`, note: 'Split the middle term' },
              { lhs: '', op: '=', rhs: ans3, note: 'Factored form' },
            ],
            answer: ans3,
          },
        },
      ];
    }

    case 'quadratics': {
      const r1 = randInt(2, 6);
      const a2 = randInt(1, 4), b2 = randInt(2, 6);
      const c3 = randInt(1, 3), d3 = randInt(3, 5);
      return [
        {
          id: `quad-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Solve for positive x: x² = ${r1 * r1}`,
          placeholder: `e.g. ${r1}`,
          acceptedAnswers: [String(r1), `${r1}, -${r1}`],
          hint: `Take the square root of ${r1 * r1}.`,
          solution: {
            topic: topicTitle,
            question: `x² = ${r1 * r1}`,
            steps: [
              { lhs: 'x', op: '=', rhs: `±√${r1 * r1} = ±${r1}`, note: 'Take square root' },
              { lhs: 'Positive root', op: '=', rhs: String(r1), note: 'Positive solution' },
            ],
            answer: String(r1),
          },
        },
        {
          id: `quad-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Find the larger root of: x² - ${a2 + b2}x + ${a2 * b2} = 0`,
          placeholder: `e.g. ${Math.max(a2, b2)}`,
          acceptedAnswers: [String(Math.max(a2, b2)), `${a2}, ${b2}`],
          hint: `Factor as (x - ${a2})(x - ${b2}) = 0.`,
          solution: {
            topic: topicTitle,
            question: `x² - ${a2 + b2}x + ${a2 * b2} = 0`,
            steps: [
              { lhs: `(x - ${a2})(x - ${b2})`, op: '=', rhs: '0', note: 'Factorize quadratic' },
              { lhs: 'x', op: '=', rhs: `${a2} or ${b2}`, note: 'Set each factor to 0' },
              { lhs: 'Larger root', op: '=', rhs: String(Math.max(a2, b2)), note: 'Compare roots' },
            ],
            answer: String(Math.max(a2, b2)),
          },
        },
        {
          id: `quad-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Find the positive root of: x² - ${d3 - c3}x - ${c3 * d3} = 0`,
          placeholder: `e.g. ${d3}`,
          acceptedAnswers: [String(d3)],
          hint: `Factor as (x - ${d3})(x + ${c3}) = 0.`,
          solution: {
            topic: topicTitle,
            question: `x² - ${d3 - c3}x - ${c3 * d3} = 0`,
            steps: [
              { lhs: `(x - ${d3})(x + ${c3})`, op: '=', rhs: '0', note: 'Factorize trinomial' },
              { lhs: 'x', op: '=', rhs: `${d3} or -${c3}`, note: 'Solve factors' },
              { lhs: 'Positive root', op: '=', rhs: String(d3), note: 'Keep positive root' },
            ],
            answer: String(d3),
          },
        },
      ];
    }

    case 'mensuration': {
      const l = randInt(5, 12), w = randInt(3, 8), area1 = l * w;
      const b = randInt(4, 10) * 2, h = randInt(3, 9), area2 = (b * h) / 2;
      const side = randInt(2, 6), vol3 = Math.pow(side, 3);
      return [
        {
          id: `mens-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Find the area of a rectangle with length ${l} cm and width ${w} cm.`,
          placeholder: `e.g. ${area1}`,
          acceptedAnswers: [String(area1)],
          hint: 'Area of rectangle = length × width.',
          solution: {
            topic: topicTitle,
            question: `Rectangle l = ${l} cm, w = ${w} cm`,
            steps: [
              { lhs: 'Area', op: '=', rhs: `${l} × ${w} = ${area1} cm²`, note: 'Area = l × w' },
            ],
            answer: `${area1} cm²`,
          },
        },
        {
          id: `mens-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Find the area of a triangle with base ${b} cm and height ${h} cm.`,
          placeholder: `e.g. ${area2}`,
          acceptedAnswers: [String(area2)],
          hint: 'Area = ½ × base × height.',
          solution: {
            topic: topicTitle,
            question: `Triangle base = ${b}, height = ${h}`,
            steps: [
              { lhs: 'Area', op: '=', rhs: `0.5 × ${b} × ${h} = ${area2} cm²`, note: 'Apply ½bh' },
            ],
            answer: `${area2} cm²`,
          },
        },
        {
          id: `mens-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Find the volume of a cube whose side length is ${side} cm.`,
          placeholder: `e.g. ${vol3}`,
          acceptedAnswers: [String(vol3)],
          hint: 'Volume of a cube = side³.',
          solution: {
            topic: topicTitle,
            question: `Cube side = ${side} cm`,
            steps: [
              { lhs: 'Volume', op: '=', rhs: `${side} × ${side} × ${side} = ${vol3} cm³`, note: 'V = s³' },
            ],
            answer: `${vol3} cm³`,
          },
        },
      ];
    }

    case 'trigonometry': {
      const k = randInt(1, 4);
      const a = 3 * k, b = 4 * k, c = 5 * k;
      const opp = randInt(3, 9), hyp = opp * 2;
      return [
        {
          id: `trig-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `A right triangle has legs ${a} and ${b}. Find the hypotenuse.`,
          placeholder: `e.g. ${c}`,
          acceptedAnswers: [String(c)],
          hint: 'Use a² + b² = c².',
          solution: {
            topic: topicTitle,
            question: `Right triangle legs ${a}, ${b}`,
            steps: [
              { lhs: 'c²', op: '=', rhs: `${a}² + ${b}² = ${a * a + b * b}`, note: 'Pythagoras Theorem' },
              { lhs: 'c', op: '=', rhs: String(c), note: 'Take square root' },
            ],
            answer: String(c),
          },
        },
        {
          id: `trig-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `In a right triangle, opposite side = ${opp} and hypotenuse = ${hyp}. Find sin(θ) as a decimal.`,
          placeholder: 'e.g. 0.5',
          acceptedAnswers: ['0.5', '1/2'],
          hint: 'sin(θ) = Opposite / Hypotenuse.',
          solution: {
            topic: topicTitle,
            question: `Opposite = ${opp}, Hypotenuse = ${hyp}`,
            steps: [
              { lhs: 'sin(θ)', op: '=', rhs: `${opp} / ${hyp} = 0.5`, note: 'SOH: Opposite / Hypotenuse' },
            ],
            answer: '0.5',
          },
        },
        {
          id: `trig-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Evaluate sin(30°) + cos(60°).`,
          placeholder: 'e.g. 1',
          acceptedAnswers: ['1'],
          hint: 'Both sin(30°) and cos(60°) equal 0.5.',
          solution: {
            topic: topicTitle,
            question: 'sin(30°) + cos(60°)',
            steps: [
              { lhs: '', op: '=', rhs: '0.5 + 0.5', note: 'Substitute standard trig values' },
              { lhs: '', op: '=', rhs: '1', note: 'Add values' },
            ],
            answer: '1',
          },
        },
      ];
    }

    case 'coordinate': {
      const x1 = randInt(1, 4), y1 = randInt(2, 6), m = randInt(2, 5);
      const x2 = x1 + 2, y2 = y1 + 2 * m;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      return [
        {
          id: `coord-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Find the slope between (${x1}, ${y1}) and (${x2}, ${y2}).`,
          placeholder: `e.g. ${m}`,
          acceptedAnswers: [String(m)],
          hint: 'm = (y₂ - y₁) / (x₂ - x₁).',
          solution: {
            topic: topicTitle,
            question: `Points (${x1}, ${y1}) and (${x2}, ${y2})`,
            steps: [
              { lhs: 'm', op: '=', rhs: `(${y2} - ${y1}) / (${x2} - ${x1}) = ${y2 - y1} / 2 = ${m}`, note: 'Apply slope formula' },
            ],
            answer: String(m),
          },
        },
        {
          id: `coord-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Find the x-coordinate of the midpoint between (${x1}, ${y1}) and (${x2}, ${y2}).`,
          placeholder: `e.g. ${mx}`,
          acceptedAnswers: [String(mx)],
          hint: 'Average the two x-coordinates: (x₁ + x₂) / 2.',
          solution: {
            topic: topicTitle,
            question: `Midpoint of (${x1}, ${y1}) and (${x2}, ${y2})`,
            steps: [
              { lhs: 'Midpoint', op: '=', rhs: `((${x1}+${x2})/2, (${y1}+${y2})/2) = (${mx}, ${my})`, note: 'Average coordinates' },
            ],
            answer: `(${mx}, ${my})`,
          },
        },
        {
          id: `coord-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Find the distance between (0, 0) and (6, 8).`,
          placeholder: 'e.g. 10',
          acceptedAnswers: ['10'],
          hint: 'Use √((x₂ - x₁)² + (y₂ - y₁)²).',
          solution: {
            topic: topicTitle,
            question: 'Distance (0, 0) to (6, 8)',
            steps: [
              { lhs: 'd', op: '=', rhs: '√(6² + 8²) = √(36 + 64) = √100 = 10', note: 'Apply distance formula' },
            ],
            answer: '10',
          },
        },
      ];
    }

    case 'statistics': {
      const k = randInt(2, 8);
      const nums = [k, k + 2, k + 4, k + 6, k + 8];
      const mean = k + 4;
      const modeVal = randInt(4, 12);
      return [
        {
          id: `stat-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Find the mean (average) of: ${nums.join(', ')}`,
          placeholder: `e.g. ${mean}`,
          acceptedAnswers: [String(mean)],
          hint: 'Sum all 5 values and divide by 5.',
          solution: {
            topic: topicTitle,
            question: `Mean of ${nums.join(', ')}`,
            steps: [
              { lhs: 'Sum', op: '=', rhs: String(mean * 5), note: 'Add all 5 numbers' },
              { lhs: 'Mean', op: '=', rhs: `${mean * 5} ÷ 5 = ${mean}`, note: 'Divide by count (5)' },
            ],
            answer: String(mean),
          },
        },
        {
          id: `stat-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Find the mode of: ${modeVal - 1}, ${modeVal}, ${modeVal}, ${modeVal + 2}, ${modeVal}`,
          placeholder: `e.g. ${modeVal}`,
          acceptedAnswers: [String(modeVal)],
          hint: 'The mode is the value that appears most frequently.',
          solution: {
            topic: topicTitle,
            question: `Mode of dataset`,
            steps: [
              { lhs: 'Most frequent', op: '=', rhs: `${modeVal} (appears 3 times)`, note: 'Identify highest frequency value' },
            ],
            answer: String(modeVal),
          },
        },
        {
          id: `stat-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `A fair 6-sided die is rolled. What is the probability of rolling an even number?`,
          placeholder: 'e.g. 1/2',
          acceptedAnswers: ['1/2', '0.5', '3/6'],
          hint: 'There are 3 even outcomes (2, 4, 6) out of 6 total outcomes.',
          solution: {
            topic: topicTitle,
            question: 'P(even on fair 6-sided die)',
            steps: [
              { lhs: 'P(even)', op: '=', rhs: '3 / 6 = 1/2', note: 'Favorable outcomes ÷ Total outcomes' },
            ],
            answer: '1/2',
          },
        },
      ];
    }

    default: {
      const extra = generateExtraTopicPractice(topicId, topicTitle, uid);
      if (extra) return extra;
      // 'calculus'
      const c1 = randInt(2, 6), n1 = randInt(2, 4);
      const ans1 = n1 - 1 === 1 ? `${c1 * n1}x` : `${c1 * n1}x^${n1 - 1}`;
      const m2 = randInt(2, 5);
      const ans2 = m2 * 2;
      const k3 = randInt(2, 5);
      const ans3 = k3 * 9;
      return [
        {
          id: `calc-gen-${uid}-1`,
          difficulty: 'Foundation',
          prompt: `Differentiate f(x) = ${c1}x^${n1} with respect to x.`,
          placeholder: `e.g. ${ans1}`,
          acceptedAnswers: [ans1, `${c1 * n1}x^${n1 - 1}`],
          hint: 'Apply power rule: d/dx(a·x^n) = a·n·x^(n-1).',
          solution: {
            topic: topicTitle,
            question: `d/dx (${c1}x^${n1})`,
            steps: [
              { lhs: "f'(x)", op: '=', rhs: `${c1} × ${n1}x^(${n1}-1) = ${ans1}`, note: 'Apply Power Rule' },
            ],
            answer: ans1,
          },
        },
        {
          id: `calc-gen-${uid}-2`,
          difficulty: 'Intermediate',
          prompt: `Find the derivative value f'(1) for f(x) = ${m2}x² + 5.`,
          placeholder: `e.g. ${ans2}`,
          acceptedAnswers: [String(ans2)],
          hint: `First find f'(x) = ${m2 * 2}x, then plug in x = 1.`,
          solution: {
            topic: topicTitle,
            question: `f(x) = ${m2}x² + 5, find f'(1)`,
            steps: [
              { lhs: "f'(x)", op: '=', rhs: `${m2 * 2}x`, note: 'Derivative of constant 5 is 0' },
              { lhs: "f'(1)", op: '=', rhs: `${m2 * 2}(1) = ${ans2}`, note: 'Substitute x = 1' },
            ],
            answer: String(ans2),
          },
        },
        {
          id: `calc-gen-${uid}-3`,
          difficulty: 'Challenge',
          prompt: `Evaluate the definite integral: ∫₀³ ${k3 * 2}x dx`,
          placeholder: `e.g. ${ans3}`,
          acceptedAnswers: [String(ans3)],
          hint: `Antiderivative is ${k3}x². Evaluate from 0 to 3.`,
          solution: {
            topic: topicTitle,
            question: `∫₀³ ${k3 * 2}x dx`,
            steps: [
              { lhs: '', op: '=', rhs: `[${k3}x²] from 0 to 3`, note: 'Integrate using reverse power rule' },
              { lhs: '', op: '=', rhs: `${k3}(3²) - ${k3}(0²) = ${ans3}`, note: 'Evaluate upper minus lower bound' },
            ],
            answer: String(ans3),
          },
        },
      ];
    }
  }
}
