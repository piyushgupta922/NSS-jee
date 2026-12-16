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
    text: 'Let A = {−2, −1, 0, 1, 2, 3}. Let R be a relation on A defined by xRy if and only if y = max{x, 1}. Let l be the number of elements in R. Let m and n be the minimum numbers of elements required to be added to R to make it reflexive and symmetric relations, respectively. Then l + m + n is equal to',
    options: ['11', '12', '13', '14'],
  },
  2: {
    text: 'If the domain of the function f(x) = log₇(1 − log₄(x² − 9x + 18)) is (α, β) ∪ (γ, δ), then α + β + γ + δ is equal to',
    options: ['15', '16', '17', '18'],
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
      acceptedOptionIndexes: [],
      correctValue: undefined,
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
