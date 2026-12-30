import type { FormulaItem, MathTopic } from '../types/math.ts';

export interface TheoreticalQuestion {
  question: string;
  answer: string;
  formula?: string;
}

export interface TopicTheoryPack {
  questions: TheoreticalQuestion[];
  extraFormulas?: FormulaItem[];
}

export const TOPIC_THEORY: Record<string, TopicTheoryPack> = {
  // === PRIMARY (9) ===
  'counting-place-value': {
    questions: [
      {
        question: 'What is place value in a number?',
        answer: 'Place value tells us how much a digit is worth based on its position in the number, such as ones, tens, hundreds, or thousands.',
        formula: 'Number = (Thousands × 1000) + (Hundreds × 100) + (Tens × 10) + Ones',
      },
      {
        question: 'What is the difference between place value and face value?',
        answer: 'Face value is the digit itself, which never changes. Place value depends on where the digit sits (for example, in 542, the face value of 5 is 5, and its place value is 500).',
      },
      {
        question: 'How do you write a number in expanded form?',
        answer: 'Break the number apart by adding the place value of each digit together (for example, 347 = 300 + 40 + 7).',
        formula: '347 = 300 + 40 + 7',
      },
    ],
    extraFormulas: [
      {
        label: 'Place Value Rule',
        expression: 'Place Value = Digit × Position Value',
        whenToUse: 'Find the true value of any digit in a whole number.',
      },
    ],
  },
  'addition-subtraction': {
    questions: [
      {
        question: 'What does carrying (regrouping) mean in addition?',
        answer: 'When digits in a column add up to 10 or more, write the ones digit below and carry the tens digit to the next column on the left.',
      },
      {
        question: 'What does borrowing mean in subtraction?',
        answer: 'When the top digit is smaller than the bottom digit, borrow 1 from the next column on the left, which adds 10 to the current column.',
      },
      {
        question: 'How can you check a subtraction answer?',
        answer: 'Add the difference (your answer) to the number you subtracted. If you get the starting number back, the answer is correct.',
        formula: 'Difference + Subtrahend = Minuend',
      },
    ],
    extraFormulas: [
      {
        label: 'Inverse Check',
        expression: 'a − b = c  ⇒  c + b = a',
        whenToUse: 'Verify any subtraction problem quickly.',
      },
      {
        label: 'Identity Property of Zero',
        expression: 'a + 0 = a,   a − 0 = a',
        whenToUse: 'Adding or subtracting zero leaves a number unchanged.',
      },
    ],
  },
  'multiplication-tables': {
    questions: [
      {
        question: 'What is multiplication in simple words?',
        answer: 'Multiplication is a fast way to add the same number again and again (for example, 4 × 3 means adding 3 four times: 3 + 3 + 3 + 3 = 12).',
        formula: 'a × b = b + b + ... + b  (a times)',
      },
      {
        question: 'What is the commutative property of multiplication?',
        answer: 'Changing the order of two numbers does not change their product (for example, 6 × 7 = 7 × 6 = 42).',
        formula: 'a × b = b × a',
      },
      {
        question: 'What happens when you multiply any number by 0 or by 1?',
        answer: 'Any number multiplied by 0 equals 0. Any number multiplied by 1 stays the same.',
        formula: 'a × 0 = 0,   a × 1 = a',
      },
    ],
  },
  'division-basics': {
    questions: [
      {
        question: 'What are dividend, divisor, quotient, and remainder?',
        answer: 'The dividend is the number being split, the divisor is how many equal parts we make, the quotient is the size of each part, and the remainder is what is left over.',
        formula: 'Dividend = (Divisor × Quotient) + Remainder',
      },
      {
        question: 'Why can the remainder never be bigger than the divisor?',
        answer: 'If the remainder were equal to or larger than the divisor, you could make at least one more equal group.',
        formula: '0 ≤ Remainder < Divisor',
      },
      {
        question: 'Why can we not divide a number by zero?',
        answer: 'You cannot split a group into zero equal parts, and no number multiplied by 0 gives a non-zero number back, so division by 0 is undefined.',
      },
    ],
  },
  'time-calendar-money': {
    questions: [
      {
        question: 'How do you convert 12-hour clock time to 24-hour clock time?',
        answer: 'Keep AM times the same (except 12 AM becomes 00:00). For PM times after 12 PM, add 12 to the hour (for example, 3:00 PM = 15:00).',
      },
      {
        question: 'What is a leap year and how often does it occur?',
        answer: 'A leap year has 366 days instead of 365, with an extra day added to February (29 days). It occurs every 4 years (except century years not divisible by 400).',
      },
      {
        question: 'How do you find profit, loss, or change in money?',
        answer: 'Change equals amount paid minus total cost. Profit happens when selling price is higher than cost price; loss happens when it is lower.',
        formula: 'Change = Money Paid − Total Cost',
      },
    ],
  },
  'measurement-units': {
    questions: [
      {
        question: 'When do you multiply and when do you divide to convert units?',
        answer: 'To change from a bigger unit to a smaller unit (like m to cm), multiply. To change from a smaller unit to a bigger unit (like cm to m), divide.',
      },
      {
        question: 'What are the standard metric units for length, mass, and capacity?',
        answer: 'Metre (m) measures length, kilogram (kg) measures mass or weight, and litre (L) measures liquid capacity.',
        formula: '1 km = 1000 m,   1 m = 100 cm,   1 kg = 1000 g,   1 L = 1000 mL',
      },
      {
        question: 'What is the difference between mass and capacity?',
        answer: 'Mass tells how heavy an object is (g, kg). Capacity tells how much liquid or space a container can hold (mL, L).',
      },
    ],
  },
  'basic-shapes-patterns': {
    questions: [
      {
        question: 'What is a line of symmetry?',
        answer: 'A line of symmetry divides a shape into two exact halves that match perfectly when folded over each other.',
      },
      {
        question: 'What is the difference between a 2D shape and a 3D solid?',
        answer: 'A 2D shape is flat with only length and width (like a square or circle). A 3D solid has length, width, and height so it takes up space (like a cube or sphere).',
      },
      {
        question: 'How do you find the rule of a number pattern?',
        answer: 'Compare each term to the one before it to see if you are adding, subtracting, multiplying, or dividing by the same amount each time.',
      },
    ],
  },
  'factors-multiples-hcf-lcm': {
    questions: [
      {
        question: 'What is the difference between a factor and a multiple?',
        answer: 'A factor divides a number evenly with no remainder (factors of 6: 1, 2, 3, 6). A multiple is made by multiplying the number by 1, 2, 3, … (multiples of 6: 6, 12, 18, …).',
      },
      {
        question: 'What is the difference between a prime number and a composite number?',
        answer: 'A prime number has exactly 2 factors: 1 and itself (2, 3, 5, 7, 11). A composite number has more than 2 factors (4, 6, 8, 9). The number 1 is neither prime nor composite.',
      },
      {
        question: 'How are HCF and LCM related for any two numbers?',
        answer: 'For any two positive numbers a and b, the product of their HCF and LCM equals the product of the two numbers themselves.',
        formula: 'HCF(a, b) × LCM(a, b) = a × b',
      },
    ],
  },
  'roman-numerals-rounding': {
    questions: [
      {
        question: 'What are the seven basic Roman numeral symbols?',
        answer: 'I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, and M = 1000.',
        formula: 'I=1, V=5, X=10, L=50, C=100, D=500, M=1000',
      },
      {
        question: 'When do you add or subtract in Roman numerals?',
        answer: 'If a smaller symbol comes after a larger one, add them (VI = 5 + 1 = 6). If a smaller symbol comes before a larger one, subtract it (IV = 5 − 1 = 4).',
      },
      {
        question: 'What is the simple rule for rounding a number?',
        answer: 'Look at the digit to the right of your target place. If it is 0, 1, 2, 3, or 4, keep the target digit the same. If it is 5, 6, 7, 8, or 9, round up by 1.',
      },
    ],
  },

  // === CORE (14) ===
  bodmas: {
    questions: [
      {
        question: 'What does BODMAS stand for?',
        answer: 'Brackets, Orders (powers and roots), Division, Multiplication, Addition, and Subtraction — the exact order to solve a mixed math expression.',
        formula: 'B → O → D/M (left to right) → A/S (left to right)',
      },
      {
        question: 'When division and multiplication appear together, which one comes first?',
        answer: 'They have the same priority, so work strictly from left to right (same rule for addition and subtraction).',
      },
      {
        question: 'Why do we need the order of operations?',
        answer: 'Without BODMAS, different people solving the same expression would get different answers. Following one order gives the same exact answer every time.',
      },
    ],
  },
  fractions: {
    questions: [
      {
        question: 'What is the difference between a proper fraction, improper fraction, and mixed number?',
        answer: 'A proper fraction has numerator < denominator (3/4). An improper fraction has numerator ≥ denominator (7/4). A mixed number combines a whole number and a fraction (1 3/4).',
      },
      {
        question: 'Why must fractions have the same denominator before adding or subtracting?',
        answer: 'The denominator tells the size of each piece. You can only add or subtract pieces that are the same size, so convert to the LCM denominator first.',
        formula: 'a/b + c/d = (ad + bc) / bd',
      },
      {
        question: 'Why do we flip the second fraction when dividing fractions?',
        answer: 'Dividing by a number is the same as multiplying by its reciprocal ("Keep, Change, Flip").',
        formula: '(a/b) ÷ (c/d) = (a/b) × (d/c)',
      },
    ],
  },
  decimals: {
    questions: [
      {
        question: 'What does the decimal point represent?',
        answer: 'It separates the whole number part on the left from the fractional part (tenths, hundredths, thousandths) on the right.',
      },
      {
        question: 'How do you move the decimal point when multiplying or dividing by 10, 100, or 1000?',
        answer: 'Multiply → move decimal point RIGHT by the number of zeros. Divide → move decimal point LEFT by the number of zeros.',
        formula: 'x × 10ⁿ → shift right n;   x ÷ 10ⁿ → shift left n',
      },
      {
        question: 'Why must you line up decimal points when adding or subtracting decimals?',
        answer: 'Lining up the decimal points ensures ones add to ones, tenths add to tenths, and hundredths add to hundredths.',
      },
    ],
  },
  percentage: {
    questions: [
      {
        question: 'What does "per cent" mean?',
        answer: 'Percent means "out of 100" (symbol %). For example, 25% means 25 out of 100, which equals 25/100 = 0.25.',
        formula: 'Percentage = (Part / Whole) × 100%',
      },
      {
        question: 'When does profit occur and when does loss occur?',
        answer: 'Profit occurs when Selling Price > Cost Price (SP > CP). Loss occurs when Selling Price < Cost Price (SP < CP). Profit% and Loss% are always calculated on Cost Price.',
        formula: 'Profit% = (Profit / CP) × 100%,   Loss% = (Loss / CP) × 100%',
      },
      {
        question: 'What is discount in commercial math?',
        answer: 'Discount is the amount taken off the marked price (MP). Selling Price = Marked Price − Discount.',
        formula: 'SP = MP × (1 − Discount% / 100)',
      },
    ],
  },
  ratio: {
    questions: [
      {
        question: 'What is a ratio and how is it different from a proportion?',
        answer: 'A ratio compares two quantities of the same kind (a : b). A proportion says two ratios are equal (a : b = c : d).',
        formula: 'a/b = c/d  ⇒  a × d = b × c',
      },
      {
        question: 'What is the unitary method?',
        answer: 'First find the value of 1 unit by dividing, then multiply by the number of units you need.',
      },
      {
        question: 'Why must both numbers in a ratio have the same unit?',
        answer: 'A ratio compares sizes fairly only when both quantities share the same unit (for example, convert metres to centimetres before comparing).',
      },
    ],
  },
  exponents: {
    questions: [
      {
        question: 'What do base and exponent mean in aⁿ?',
        answer: 'The base (a) is the number being multiplied, and the exponent (n) tells how many times to multiply the base by itself.',
        formula: 'aⁿ = a × a × ... × a  (n times)',
      },
      {
        question: 'Why does any non-zero number raised to the power 0 equal 1?',
        answer: 'By the division law, aⁿ ÷ aⁿ = aⁿ⁻ⁿ = a⁰, and any non-zero number divided by itself equals 1.',
        formula: 'a⁰ = 1  (a ≠ 0)',
      },
      {
        question: 'What does a negative exponent mean?',
        answer: 'A negative exponent means take the reciprocal of the base with a positive exponent.',
        formula: 'a⁻ⁿ = 1 / aⁿ  (a ≠ 0)',
      },
    ],
  },
  linear: {
    questions: [
      {
        question: 'What is a linear equation in one variable?',
        answer: 'An equation where the unknown variable (like x) has the highest power 1, written in the form ax + b = c (a ≠ 0).',
        formula: 'ax + b = c  ⇒  x = (c − b) / a',
      },
      {
        question: 'What is the golden balance rule for solving equations?',
        answer: 'Whatever operation you do to one side of the equals sign, you must do the exact same operation to the other side to keep it balanced.',
      },
      {
        question: 'How do you check if your answer to an equation is right?',
        answer: 'Put your value of x back into the original equation. If the Left Side equals the Right Side (LHS = RHS), your answer is correct.',
      },
    ],
  },
  polynomials: {
    questions: [
      {
        question: 'What is a polynomial and what is its degree?',
        answer: 'A polynomial is an algebraic expression made of terms with whole-number exponents. Its degree is the highest power of the variable.',
      },
      {
        question: 'What are monomials, binomials, and trinomials?',
        answer: 'A monomial has 1 term (5x), a binomial has 2 terms (x + 3), and a trinomial has 3 terms (x² + 2x + 1).',
      },
      {
        question: 'What are the three most important algebraic identities?',
        answer: 'The square of a sum, square of a difference, and difference of two squares help expand and factor expressions quickly.',
        formula: '(a+b)² = a²+2ab+b²,  (a−b)² = a²−2ab+b²,  a²−b² = (a−b)(a+b)',
      },
    ],
  },
  quadratics: {
    questions: [
      {
        question: 'What is the standard form of a quadratic equation?',
        answer: 'A degree-2 equation written as ax² + bx + c = 0, where a, b, and c are real numbers and a ≠ 0.',
        formula: 'ax² + bx + c = 0  (a ≠ 0)',
      },
      {
        question: 'What does the discriminant (D = b² − 4ac) tell us about the roots?',
        answer: 'If D > 0, there are 2 distinct real roots. If D = 0, there is 1 repeated real root. If D < 0, there are no real roots (2 complex roots).',
        formula: 'D = b² − 4ac',
      },
      {
        question: 'What are the three main ways to solve a quadratic equation?',
        answer: 'Factorization (splitting the middle term), completing the square, and the quadratic formula.',
        formula: 'x = (−b ± √(b² − 4ac)) / (2a)',
      },
    ],
  },
  mensuration: {
    questions: [
      {
        question: 'What is the difference between perimeter, area, and volume?',
        answer: 'Perimeter is the boundary length around a 2D shape (units: cm, m). Area is the flat surface covered inside it (cm², m²). Volume is the 3D space inside a solid (cm³, m³).',
      },
      {
        question: 'Why is area measured in square units and volume in cubic units?',
        answer: 'Area multiplies 2 lengths together (length × width), giving unit². Volume multiplies 3 lengths together (length × width × height), giving unit³.',
      },
      {
        question: 'What is π (pi) in circle formulas?',
        answer: 'Pi (π ≈ 22/7 or 3.1416) is the constant ratio of a circle’s circumference to its diameter.',
        formula: 'C = 2πr,   A = πr²',
      },
    ],
  },
  trigonometry: {
    questions: [
      {
        question: 'What does Pythagoras’ theorem state?',
        answer: 'In any right-angled triangle, the square of the hypotenuse (longest side) equals the sum of the squares of the other two sides.',
        formula: 'c² = a² + b²',
      },
      {
        question: 'What are the definitions of sin θ, cos θ, and tan θ?',
        answer: 'Using SOH–CAH–TOA for a right triangle: sin θ = Opposite / Hypotenuse, cos θ = Adjacent / Hypotenuse, and tan θ = Opposite / Adjacent.',
        formula: 'sin θ = P/H,   cos θ = B/H,   tan θ = P/B',
      },
      {
        question: 'What are the three reciprocal trigonometric ratios?',
        answer: 'cosec θ = 1 / sin θ, sec θ = 1 / cos θ, and cot θ = 1 / tan θ.',
        formula: 'sin²θ + cos²θ = 1',
      },
    ],
  },
  coordinate: {
    questions: [
      {
        question: 'What is the Cartesian coordinate plane?',
        answer: 'A flat grid formed by a horizontal x-axis and a vertical y-axis meeting at the origin (0, 0). Every point is written as (x, y).',
      },
      {
        question: 'What does the slope (gradient) of a line tell us?',
        answer: 'Slope measures how steep a line is and which way it tilts: positive goes up left-to-right, negative goes down, 0 is flat, and vertical is undefined.',
        formula: 'm = (y₂ − y₁) / (x₂ − x₁)',
      },
      {
        question: 'How do you find the distance and midpoint between two points?',
        answer: 'Use the distance formula (from Pythagoras) for length and average the x and y coordinates for the midpoint.',
        formula: 'd = √((x₂−x₁)² + (y₂−y₁)²),   M = ((x₁+x₂)/2, (y₁+y₂)/2)',
      },
    ],
  },
  statistics: {
    questions: [
      {
        question: 'What is the difference between mean, median, and mode?',
        answer: 'Mean is the average (sum ÷ count). Median is the exact middle value when sorted in order. Mode is the value that appears most often.',
        formula: 'Mean = (∑x) / n',
      },
      {
        question: 'What is range in statistics?',
        answer: 'Range shows how spread out the data is by subtracting the smallest value from the largest value.',
        formula: 'Range = Maximum − Minimum',
      },
      {
        question: 'What are the minimum and maximum values of any probability?',
        answer: 'Probability always lies between 0 and 1 (0% to 100%). 0 means impossible, 1 means certain, and P(E) + P(not E) = 1.',
        formula: 'P(E) = Favourable Outcomes / Total Outcomes',
      },
    ],
  },
  calculus: {
    questions: [
      {
        question: 'What is a derivative in simple words?',
        answer: 'A derivative measures the instantaneous rate of change of a function — or the slope of the tangent line at any point on its graph.',
        formula: 'd/dx (xⁿ) = n·xⁿ⁻¹',
      },
      {
        question: 'What is an integral (antiderivative) in simple words?',
        answer: 'Integration is the reverse of differentiation. A definite integral finds the exact area under a curve between two limits a and b.',
        formula: '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C   (n ≠ −1)',
      },
      {
        question: 'Why do we add "+ C" to an indefinite integral?',
        answer: 'Because the derivative of any constant number is 0, many functions share the same derivative — "+ C" stands for all possible constant values.',
      },
    ],
  },

  // === MIDDLE (7) ===
  'lines-angles-polygons': {
    questions: [
      {
        question: 'What is the difference between complementary and supplementary angles?',
        answer: 'Complementary angles add up to 90°. Supplementary angles add up to 180° (forming a straight line).',
        formula: 'Complementary: a + b = 90°,   Supplementary: a + b = 180°',
      },
      {
        question: 'What is the sum of interior angles of a polygon with n sides?',
        answer: 'Split the polygon into (n − 2) triangles; each triangle has 180°, so the total is (n − 2) × 180°.',
        formula: 'Sum of interior angles = (n − 2) × 180°',
      },
      {
        question: 'Which angles are equal when a transversal cuts two parallel lines?',
        answer: 'Corresponding angles, alternate interior angles, alternate exterior angles, and vertically opposite angles are all equal.',
      },
    ],
  },
  'simple-compound-interest': {
    questions: [
      {
        question: 'What is the main difference between Simple Interest and Compound Interest?',
        answer: 'Simple interest is earned only on the original principal each year. Compound interest is earned on the principal PLUS the interest already added.',
        formula: 'SI = (P × R × T) / 100,   A = P(1 + R/100)ᵀ',
      },
      {
        question: 'What do P, R, T, and A stand for in interest formulas?',
        answer: 'P = Principal (starting money), R = Rate of interest per year (%), T = Time in years, and A = Total Amount (P + Interest).',
      },
      {
        question: 'What happens if interest is compounded half-yearly instead of annually?',
        answer: 'The annual rate is halved (R/2) and the number of periods is doubled (2T).',
        formula: 'A = P(1 + R/200)²ᵀ',
      },
    ],
  },
  'direct-inverse-proportion': {
    questions: [
      {
        question: 'What is direct proportion?',
        answer: 'Two quantities increase or decrease together at the same constant ratio (for example, more notebooks cost more money).',
        formula: 'y = k·x   or   x₁ / y₁ = x₂ / y₂',
      },
      {
        question: 'What is inverse proportion?',
        answer: 'When one quantity increases, the other decreases so their product stays constant (for example, more workers finish a job in fewer days).',
        formula: 'x × y = k   or   x₁y₁ = x₂y₂',
      },
      {
        question: 'How can you quickly tell direct from inverse proportion in a word problem?',
        answer: 'Ask: "If the first value doubles, does the second double or halve?" Double → direct. Halve → inverse.',
      },
    ],
  },
  'squares-cubes-roots': {
    questions: [
      {
        question: 'What is a perfect square number?',
        answer: 'A number formed by multiplying a whole number by itself (like 1, 4, 9, 16, 25, 36). A perfect square never ends in 2, 3, 7, or 8.',
        formula: 'n² = n × n,   √(n²) = n',
      },
      {
        question: 'What is the difference between a square root (√) and a cube root (∛)?',
        answer: 'Square root asks which number multiplied by itself twice gives x. Cube root asks which number multiplied by itself three times gives x.',
        formula: '∛(n³) = n',
      },
      {
        question: 'Can a negative number have a real cube root?',
        answer: 'Yes. For example, ∛(−8) = −2 because (−2) × (−2) × (−2) = −8. A negative number does not have a real square root.',
      },
    ],
  },
  'speed-distance-time': {
    questions: [
      {
        question: 'What is the formula linking speed, distance, and time?',
        answer: 'Speed equals distance divided by time. Distance = Speed × Time, and Time = Distance ÷ Speed.',
        formula: 'Speed = Distance / Time',
      },
      {
        question: 'How do you convert km/h to m/s and m/s to km/h?',
        answer: 'To convert km/h to m/s, multiply by 5/18. To convert m/s to km/h, multiply by 18/5.',
        formula: '1 km/h = 5/18 m/s,   1 m/s = 18/5 km/h',
      },
      {
        question: 'What is the rule for combined work rate?',
        answer: 'If person A finishes a job in a days and person B in b days, together they complete (1/a + 1/b) of the job in 1 day.',
        formula: 'Combined Rate = 1/a + 1/b',
      },
    ],
  },
  'data-handling-graphs': {
    questions: [
      {
        question: 'When is a bar graph better than a pie chart?',
        answer: 'Use a bar graph to compare separate amounts side by side. Use a pie chart to show how a whole (100%) is divided into parts.',
      },
      {
        question: 'How do you calculate the angle of a sector in a pie chart?',
        answer: 'Divide the part’s value by the total value and multiply by 360°.',
        formula: 'Sector Angle = (Value / Total) × 360°',
      },
      {
        question: 'What is a frequency table?',
        answer: 'A table that counts how many times each value or group appears in a data set, often using tally marks.',
      },
    ],
  },
  'linear-inequalities': {
    questions: [
      {
        question: 'What are the four main inequality symbols?',
        answer: '< means less than, > means greater than, ≤ means less than or equal to, and ≥ means greater than or equal to.',
      },
      {
        question: 'What happens to the inequality sign when you multiply or divide by a negative number?',
        answer: 'You must flip (reverse) the inequality sign! For example, −2x < 6 becomes x > −3.',
        formula: '−a·x < b  ⇒  x > −b / a  (a > 0)',
      },
      {
        question: 'How do you show < and ≤ on a number line?',
        answer: 'Use an open (hollow) circle for < or > (endpoint not included) and a filled (solid) circle for ≤ or ≥ (endpoint included).',
      },
    ],
  },

  // === SECONDARY (7) ===
  'real-numbers-surds': {
    questions: [
      {
        question: 'What is the difference between a rational and an irrational number?',
        answer: 'A rational number can be written as p/q where p, q are integers and q ≠ 0 (terminating or repeating decimals). An irrational number (like √2 or π) cannot be written as a fraction and its decimal never ends or repeats.',
      },
      {
        question: 'What is a surd?',
        answer: 'A surd is an irrational root of a rational number, such as √2, √3, or √5, kept in exact radical form.',
        formula: '√a × √b = √(ab),   √a / √b = √(a/b)',
      },
      {
        question: 'What does rationalizing the denominator mean?',
        answer: 'Removing a square root from the bottom of a fraction by multiplying top and bottom by the root (or its conjugate a − √b).',
        formula: '1 / √a = √a / a',
      },
    ],
  },
  'simultaneous-equations': {
    questions: [
      {
        question: 'What is a system of simultaneous linear equations?',
        answer: 'Two linear equations with the same two unknowns (x and y) solved together to find the pair (x, y) that makes both true at the same time.',
      },
      {
        question: 'When does a pair of lines have 1 solution, no solution, or infinitely many solutions?',
        answer: 'Intersecting lines (a₁/a₂ ≠ b₁/b₂) have 1 unique solution. Parallel lines (a₁/a₂ = b₁/b₂ ≠ c₁/c₂) have no solution. Coincident lines (all ratios equal) have infinitely many solutions.',
      },
      {
        question: 'What are the main methods to solve simultaneous equations?',
        answer: 'Substitution method, elimination method, cross-multiplication, graphing, and Cramer’s rule (matrices).',
      },
    ],
  },
  'arithmetic-geometric-progressions': {
    questions: [
      {
        question: 'What is the difference between an AP and a GP?',
        answer: 'In an Arithmetic Progression (AP), you add a fixed common difference (d) each step. In a Geometric Progression (GP), you multiply by a fixed common ratio (r) each step.',
      },
      {
        question: 'What are the nth-term formulas for AP and GP?',
        answer: 'For AP, aₙ = a + (n − 1)d. For GP, aₙ = a · rⁿ⁻¹.',
        formula: 'AP: aₙ = a + (n−1)d,   GP: aₙ = a·rⁿ⁻¹',
      },
      {
        question: 'When does an infinite GP have a finite sum?',
        answer: 'Only when the common ratio satisfies |r| < 1 (the terms shrink toward zero).',
        formula: 'S∞ = a / (1 − r)   (|r| < 1)',
      },
    ],
  },
  'circles-theorems': {
    questions: [
      {
        question: 'What is the difference between a chord, secant, and tangent of a circle?',
        answer: 'A chord connects two points on a circle. A secant is a line passing through two points. A tangent touches the circle at exactly one point and is perpendicular to the radius there.',
      },
      {
        question: 'What is the angle in a semicircle theorem?',
        answer: 'Any angle drawn at the circumference standing on a diameter is always a right angle (90°).',
      },
      {
        question: 'What is the formula for arc length and sector area?',
        answer: 'Multiply the circle’s circumference or area by the fraction θ / 360°.',
        formula: 'Arc = (θ/360°)×2πr,   Area = (θ/360°)×πr²',
      },
    ],
  },
  'surface-area-volume-3d': {
    questions: [
      {
        question: 'What is the difference between curved surface area (CSA) and total surface area (TSA)?',
        answer: 'CSA covers only the side walls of a solid. TSA includes the side walls PLUS the top and/or bottom flat base(s).',
      },
      {
        question: 'How is the volume of a cone related to a cylinder with the same base and height?',
        answer: 'A cone holds exactly one-third (1/3) the volume of a cylinder with the same radius and height.',
        formula: 'V_cone = (1/3)πr²h,   V_cyl = πr²h',
      },
      {
        question: 'What are the surface area and volume of a sphere?',
        answer: 'For radius r, surface area is 4πr² and volume is (4/3)πr³.',
        formula: 'SA = 4πr²,   V = (4/3)πr³',
      },
    ],
  },
  'heights-distances-trig': {
    questions: [
      {
        question: 'What is the difference between angle of elevation and angle of depression?',
        answer: 'Angle of elevation is measured UP from the horizontal line to a higher object. Angle of depression is measured DOWN from the horizontal line to a lower object.',
      },
      {
        question: 'What are the three Pythagorean trigonometric identities?',
        answer: 'sin²θ + cos²θ = 1, 1 + tan²θ = sec²θ, and 1 + cot²θ = cosec²θ.',
        formula: 'sin²θ + cos²θ = 1,  1 + tan²θ = sec²θ,  1 + cot²θ = cosec²θ',
      },
      {
        question: 'Which ratio is most useful for finding heights and shadows?',
        answer: 'Tangent (tan θ = Height / Distance) is most common because it links the vertical height directly to the horizontal base.',
      },
    ],
  },
  'constructions-similarity': {
    questions: [
      {
        question: 'What is the difference between congruent and similar triangles?',
        answer: 'Congruent triangles (≅) have the exact same shape AND size. Similar triangles (∼) have the exact same shape (equal angles) and proportional sides.',
      },
      {
        question: 'What are the main tests for triangle congruence?',
        answer: 'SSS (three sides), SAS (two sides and included angle), ASA (two angles and included side), AAS, and RHS (right angle, hypotenuse, side).',
      },
      {
        question: 'How are the areas of two similar triangles related to their sides?',
        answer: 'The ratio of their areas equals the square of the ratio of their corresponding sides.',
        formula: 'Area₁ / Area₂ = (side₁ / side₂)²',
      },
    ],
  },

  // === SENIOR (11) ===
  'sets-relations-functions': {
    questions: [
      {
        question: 'What is the difference between a relation and a function?',
        answer: 'A relation pairs inputs with outputs. A function is a special relation where every single input has exactly ONE output.',
      },
      {
        question: 'What are domain, codomain, and range of a function?',
        answer: 'Domain is all allowed inputs (x-values). Codomain is the target output set. Range is the actual set of outputs produced.',
      },
      {
        question: 'What are De Morgan’s laws for sets?',
        answer: 'The complement of a union is the intersection of complements, and the complement of an intersection is the union of complements.',
        formula: "(A ∪ B)' = A' ∩ B',   (A ∩ B)' = A' ∪ B'",
      },
    ],
  },
  'complex-numbers': {
    questions: [
      {
        question: 'What is the imaginary unit i?',
        answer: 'The imaginary unit i is defined so that i² = −1 (i = √(−1)). A complex number has the form z = a + bi.',
        formula: 'i² = −1,   z = a + bi',
      },
      {
        question: 'What are the conjugate and modulus of z = a + bi?',
        answer: 'The conjugate flips the imaginary sign (z̄ = a − bi). The modulus is the distance from the origin on the Argand plane.',
        formula: 'z̄ = a − bi,   |z| = √(a² + b²)',
      },
      {
        question: 'What is the product of a complex number and its conjugate?',
        answer: 'It always produces a non-negative real number equal to the square of its modulus.',
        formula: 'z · z̄ = a² + b² = |z|²',
      },
    ],
  },
  'permutations-combinations': {
    questions: [
      {
        question: 'What is the difference between a permutation and a combination?',
        answer: 'In a permutation (nPr), order MATTERS (like a PIN code or race ranking). In a combination (nCr), order does NOT matter (like picking a team).',
        formula: 'nPr = n! / (n−r)!,   nCr = n! / (r!(n−r)!)',
      },
      {
        question: 'What is 0! (zero factorial)?',
        answer: 'By definition, 0! = 1 because there is exactly one way to arrange zero objects.',
        formula: '0! = 1',
      },
      {
        question: 'What does the Binomial Theorem give us?',
        answer: 'It expands (a + b)ⁿ directly without multiplying brackets one by one, using combinations nCr as coefficients.',
        formula: '(a + b)ⁿ = ∑ nCr · aⁿ⁻ʳ · bʳ',
      },
    ],
  },
  'logarithms-exponentials': {
    questions: [
      {
        question: 'What is a logarithm in simple words?',
        answer: 'A logarithm answers the question: "To what power must we raise base a to get x?" It is the inverse of an exponential function.',
        formula: 'logₐ(x) = y  ⇔  aʸ = x',
      },
      {
        question: 'What are the three core laws of logarithms?',
        answer: 'Product becomes sum, quotient becomes difference, and an exponent moves in front as a multiplier.',
        formula: 'log(xy)=log x+log y,  log(x/y)=log x−log y,  log(xⁿ)=n·log x',
      },
      {
        question: 'What is the change-of-base formula?',
        answer: 'It lets you convert a logarithm of any base a into base 10 or natural log (ln) on a calculator.',
        formula: 'logₐ(x) = ln(x) / ln(a)',
      },
    ],
  },
  'conic-sections': {
    questions: [
      {
        question: 'What are the four main conic sections?',
        answer: 'Circle, parabola, ellipse, and hyperbola — each formed by slicing a double cone with a flat plane at different angles.',
      },
      {
        question: 'What is eccentricity (e) and how does it classify conics?',
        answer: 'e = 0 is a circle, 0 < e < 1 is an ellipse, e = 1 is a parabola, and e > 1 is a hyperbola.',
        formula: 'e = 0 (circle), 0<e<1 (ellipse), e=1 (parabola), e>1 (hyperbola)',
      },
      {
        question: 'What is the standard equation of a circle centered at (h, k) with radius r?',
        answer: 'Every point (x, y) on the circle stays exactly distance r from the center (h, k).',
        formula: '(x − h)² + (y − k)² = r²',
      },
    ],
  },
  'matrices-determinants': {
    questions: [
      {
        question: 'When can two matrices be multiplied?',
        answer: 'Only when the number of columns in the first matrix equals the number of rows in the second matrix (m×n times n×p gives m×p). Matrix multiplication is NOT commutative (AB ≠ BA).',
      },
      {
        question: 'When does a square matrix have an inverse (A⁻¹)?',
        answer: 'A matrix is invertible only when its determinant is non-zero (|A| ≠ 0). If |A| = 0, it is called singular and has no inverse.',
        formula: 'A⁻¹ = adj(A) / |A|   (|A| ≠ 0)',
      },
      {
        question: 'What is the determinant of a 2 × 2 matrix [[a, b], [c, d]]?',
        answer: 'Multiply the main diagonal (ad) and subtract the other diagonal (bc).',
        formula: '|A| = ad − bc',
      },
    ],
  },
  'vectors-3d-geometry': {
    questions: [
      {
        question: 'What is the difference between a scalar and a vector?',
        answer: 'A scalar has only size (magnitude), like mass or speed. A vector has both magnitude AND direction, like force or velocity.',
      },
      {
        question: 'What is the difference between dot product and cross product?',
        answer: 'Dot product (a · b) gives a scalar and is 0 when vectors are perpendicular. Cross product (a × b) gives a vector perpendicular to both and is 0 when vectors are parallel.',
        formula: 'a · b = |a||b|cos θ,   |a × b| = |a||b|sin θ',
      },
      {
        question: 'What is a unit vector?',
        answer: 'A vector with length exactly 1, found by dividing any non-zero vector by its magnitude.',
        formula: 'â = a / |a|',
      },
    ],
  },
  'limits-continuity': {
    questions: [
      {
        question: 'What does a limit lim(x→a) f(x) = L mean?',
        answer: 'As x gets closer and closer to a (from both left and right), f(x) gets closer and closer to the value L.',
      },
      {
        question: 'When is a function continuous at x = a?',
        answer: 'Three conditions must hold: f(a) is defined, the limit as x → a exists (LHL = RHL), and the limit equals f(a).',
        formula: 'lim(x→a⁻) f(x) = lim(x→a⁺) f(x) = f(a)',
      },
      {
        question: 'Is every continuous function differentiable?',
        answer: 'No. Every differentiable function is continuous, but a continuous function with a sharp corner (like |x| at x = 0) is NOT differentiable there.',
      },
    ],
  },
  'differential-equations': {
    questions: [
      {
        question: 'What is the difference between order and degree of a differential equation?',
        answer: 'Order is the highest derivative present (dy/dx → 1, d²y/dx² → 2). Degree is the power of that highest derivative (when written as a polynomial in derivatives).',
      },
      {
        question: 'What is the difference between a general solution and a particular solution?',
        answer: 'A general solution contains arbitrary constants (like C). A particular solution finds exact values for those constants using given initial conditions.',
      },
      {
        question: 'When is a first-order equation separable?',
        answer: 'When you can move all y-terms to the dy side and all x-terms to the dx side, then integrate both sides independently.',
        formula: '∫ g(y) dy = ∫ f(x) dx + C',
      },
    ],
  },
  'probability-distributions': {
    questions: [
      {
        question: 'What is conditional probability P(A | B)?',
        answer: 'The chance that event A happens given that we already know event B has happened.',
        formula: 'P(A | B) = P(A ∩ B) / P(B)   (P(B) > 0)',
      },
      {
        question: 'When are two events independent?',
        answer: 'When the occurrence of one does not change the probability of the other: P(A ∩ B) = P(A) × P(B).',
        formula: 'P(A ∩ B) = P(A) · P(B)',
      },
      {
        question: 'What are the mean and variance of a Binomial distribution B(n, p)?',
        answer: 'With n trials and success probability p, mean = np and variance = np(1 − p).',
        formula: 'μ = np,   σ² = npq  (q = 1 − p)',
      },
    ],
  },
  'linear-programming': {
    questions: [
      {
        question: 'What are the objective function and constraints in an LPP?',
        answer: 'The objective function Z = ax + by is the quantity to maximize (like profit) or minimize (like cost). Constraints are the linear inequalities that restrict x and y.',
        formula: 'Optimize Z = ax + by  subject to constraints & x, y ≥ 0',
      },
      {
        question: 'What is the feasible region?',
        answer: 'The shaded area on the graph where ALL constraints overlap and are satisfied at the same time.',
      },
      {
        question: 'Where does the optimal (maximum or minimum) value of Z always occur?',
        answer: 'By the Corner-Point Theorem, the optimal value of a bounded feasible region always occurs at one of its corner vertices.',
      },
    ],
  },
};

export interface MergedTopicTheory {
  questions: TheoreticalQuestion[];
  formulas: FormulaItem[];
}

export function getTopicTheory(topic: MathTopic): MergedTopicTheory {
  const pack = TOPIC_THEORY[topic.id];
  const seenLabels = new Set<string>();
  const formulas: FormulaItem[] = [];

  for (const item of [...(topic.formulas || []), ...(pack?.extraFormulas || [])]) {
    const key = `${item.label.trim().toLowerCase()}::${item.expression.trim().toLowerCase()}`;
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);
    formulas.push(item);
  }

  return {
    questions: pack?.questions || [],
    formulas,
  };
}
