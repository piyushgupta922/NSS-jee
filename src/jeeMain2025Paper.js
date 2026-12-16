const sectionDefinitions = [
  { name: 'Mathematics - Section A (MCQ)', subject: 'Mathematics', type: 'mcq', firstQuestion: 1, count: 20 },
  { name: 'Mathematics - Section B (Numerical)', subject: 'Mathematics', type: 'numeric', firstQuestion: 21, count: 5 },
  { name: 'Physics - Section A (MCQ)', subject: 'Physics', type: 'mcq', firstQuestion: 26, count: 20 },
  { name: 'Physics - Section B (Numerical)', subject: 'Physics', type: 'numeric', firstQuestion: 46, count: 5 },
  { name: 'Chemistry - Section A (MCQ)', subject: 'Chemistry', type: 'mcq', firstQuestion: 51, count: 20 },
  { name: 'Chemistry - Section B (Numerical)', subject: 'Chemistry', type: 'numeric', firstQuestion: 71, count: 5 },
]

// Transcribed from the English version of the supplied NTA paper.
// Keep question content as text/data; never render PDF crops as the question.
const typedQuestions = {
  1: {
    text: 'Let A = {−2, −1, 0, 1, 2, 3}. Let R be a relation on A defined by xRy if and only if y = max{x, 1}. Let l be the number of elements in R. Let m and n be the minimum numbers of elements required to be added to R to make it reflexive and symmetric, respectively. Then l + m + n is equal to',
    options: ['11', '12', '13', '14'], acceptedOptionIndexes: [1],
  },
  2: {
    text: 'If the domain of f(x) = log₇(1 − log₄(x² − 9x + 18)) is (α, β) ∪ (γ, δ), then α + β + γ + δ is equal to',
    options: ['15', '16', '17', '18'], acceptedOptionIndexes: [3],
  },
  3: {
    text: 'Let f be a function such that f(x) + 3f(24/x) = 4x, x ≠ 0. Then f(3) + f(8) is equal to',
    options: ['10', '11', '12', '13'], acceptedOptionIndexes: [1],
  },
  4: {
    text: 'Let the equation x(x + 2)(12 − k) = 2 have equal roots. Then the distance of the point (k, k/2) from the line 3x + 4y + 5 = 0 is',
    options: ['5√3', '12', '15', '15√5'], acceptedOptionIndexes: [2],
  },
  5: {
    text: 'If z₁, z₂, z₃ ∈ ℂ are the vertices of an equilateral triangle whose centroid is z₀, then Σₖ₌₁³ (zₖ − z₀)² is equal to',
    options: ['1', '0', 'i', '−i'], acceptedOptionIndexes: [1],
  },
  6: {
    text: 'The sum 1 + (1 + 3)/2! + (1 + 3 + 5)/3! + (1 + 3 + 5 + 7)/4! + … to infinitely many terms is equal to',
    options: ['4e', '2e', '6e', '3e'], acceptedOptionIndexes: [1],
  },
  7: {
    text: 'Line L₁ of slope 2 and line L₂ of slope 1/2 intersect at the origin O. In the first quadrant, P₁, P₂, …, P₁₂ are 12 points on L₁ and Q₁, Q₂, …, Q₉ are 9 points on L₂. The total number of triangles that can be formed having vertices at three of the 22 points O, P₁, …, P₁₂, Q₁, …, Q₉ is',
    options: ['1026', '1080', '1134', '1188'], acceptedOptionIndexes: [2],
  },
  8: {
    text: 'If the probability that the random variable X takes the value x is P(X = x) = k(x + 1)3⁻ˣ, x = 0, 1, 2, 3, …, where k is a constant, then P(X ≥ 3) is equal to',
    options: ['7/27', '8/27', '4/9', '1/9'], acceptedOptionIndexes: [3],
  },
  9: {
    text: 'The mean and variance of five observations x₁ = 1, x₂ = 3, x₃ = a, x₄ = 7 and x₅ = b, where a > b, are 5 and 10, respectively. The variance of the observations n + xₙ, n = 1, 2, …, 5, is',
    options: ['16', '16.4', '17', '17.4'], acceptedOptionIndexes: [0],
  },
  10: {
    text: 'Consider the lines x(3λ + 1) + y(7λ + 2) = 17λ + 5, where λ is a parameter, all passing through a point P. One of these lines L is farthest from the origin. If the distance of L from the point (3, 6) is d, then d² is',
    options: ['20', '10', '30', '15'], acceptedOptionIndexes: [0],
  },
  11: {
    text: 'If the four distinct points (4, 6), (−1, 5), (0, 0) and (k, 3k) lie on a circle of radius r, then 10k + r² is equal to',
    options: ['32', '33', '34', '35'], acceptedOptionIndexes: [3],
  },
  12: {
    text: 'Let C be the circle of minimum area enclosing the ellipse E: x²/a² + y²/b² = 1, with eccentricity 1/2 and foci (±2, 0). Let PQR be a variable triangle whose vertex P is on C and whose side QR, of length 2a, is parallel to the major axis of E and contains the point where E intersects the negative y-axis. The maximum area of triangle PQR is',
    options: ['8(2 + √3)', '8(3 + √2)', '6(2 + √3)', '6(3 + √2)'], acceptedOptionIndexes: [0],
  },
  13: {
    text: 'The number of solutions of (4 − √3) sin x − 2√3 cos²x = −4/(1 + √3), for x ∈ [−2π, 5π/2], is',
    options: ['5', '6', '3', '4'], acceptedOptionIndexes: [0],
  },
  14: {
    text: 'Each of the angles β and γ that a given line makes with the positive y- and z-axes, respectively, is half of the angle that this line makes with the positive x-axis. The sum of all possible values of β is',
    options: ['π', '3π/2', '3π/4', 'π/2'], acceptedOptionIndexes: [2],
  },
  15: {
    text: 'The distance of the point (7, 10, 11) from the line (x − 4)/1 = (y − 4)/0 = (z − 2)/3, along the line (x − 9)/2 = (y − 13)/3 = (z − 17)/6, is',
    options: ['12', '14', '16', '18'], acceptedOptionIndexes: [1],
  },
  16: {
    text: 'Let f: ℝ → ℝ be defined by f(x) = ||x + 2| − 2|x||. If m is the number of local minima and n is the number of local maxima of f, then m + n is',
    options: ['5', '2', '3', '4'], acceptedOptionIndexes: [2],
  },
  17: {
    text: 'The shortest distance between the curves y² = 8x and x² + y² + 12y + 35 = 0 is',
    options: ['2√2 − 1', '2√3 − 1', '3√2 − 1', '√2'], acceptedOptionIndexes: [0],
  },
  18: {
    text: 'The integral ∫₀^(π/2) [8x/(4 cos²x + sin²x)] dx is equal to',
    options: ['π²', '3π²/2', '2π²', '4π²'], acceptedOptionIndexes: [2],
  },
  19: {
    text: 'The area of the region {(x, y): |x − y| ≤ y ≤ 4√x} is',
    options: ['512/3', '1024/3', '2048/3', '512'], acceptedOptionIndexes: [1],
  },
  20: {
    text: 'Let y = y(x) be the solution of dy/dx + 3(tan²x)y + 3y = sec²x, with y(0) = 1/3 + e³. Then y(π/4) is',
    options: ['2/3 + e³', '4/3 + e³', '2/3', '4/3'], acceptedOptionIndexes: [3],
  },
  21: {
    text: 'Let (1 + x + x²)¹⁰ = a₀ + a₁x + a₂x² + … + a₂₀x²⁰. If (a₁ + a₃ + a₅ + … + a₁₉) − 11a₂ = 121k, find k.',
    correctValue: '239',
  },
  22: {
    text: 'Let I be the identity matrix of order 3 × 3 and A = [[λ, 2, 3], [4, 5, 6], [7, −1, 2]], with |A| = −1. Let B be the inverse of adj(A · adj(A²)). Find |λB + I|.',
    correctValues: ['38', '−38'],
  },
  23: {
    text: 'If the equation of the hyperbola with foci (4, 2) and (8, 2) is 3x² − y² − αx + βy + γ = 0, find α + β + γ.',
    correctValue: '141',
  },
  24: {
    text: 'Let a = i + 2j + k, b = 3i − 3j + 3k, c = 2i − j + 2k and d be a vector such that b × d = c × d and a · d = 4. Find |a × d|².',
    correctValue: '128',
  },
  25: {
    text: 'If limₓ→₀ (tan x / x)^(1/x²) = p, find 96 logₑ p.',
    correctValue: '32',
  },
}

export const jeeMainSections = sectionDefinitions.map((section, sectionIndex) => ({
  ...section,
  questions: Array.from({ length: section.count }, (_, index) => {
    const number = section.firstQuestion + index
    const typed = typedQuestions[number]
    return {
      id: number,
      number: index + 1,
      type: section.type,
      subject: section.subject,
      sectionIndex,
      questionText: typed?.text ?? '',
      options: typed?.options ?? [],
      // Official NTA final key located; per-question mappings are added only after transcription review.
      acceptedOptionIndexes: typed?.acceptedOptionIndexes ?? [],
      correctValue: typed?.correctValue,
      correctValues: typed?.correctValues ?? [],
    }
  }),
}))

export const jeeMainPaper = {
  title: 'JEE Main 2025 · 3 April · Shift 2',
  durationSeconds: 3 * 60 * 60,
  totalMarks: 300,
  questionCount: 75,
  answerKeySource: 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2025/04/2025041892.pdf',
  answerKeyDate: '2025-04-18',
  sections: jeeMainSections,
}
