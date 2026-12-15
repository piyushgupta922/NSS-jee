const sectionDefinitions = [
  { name: 'Mathematics - Section A (MCQ)', subject: 'Mathematics', type: 'mcq', firstQuestion: 1, count: 20 },
  { name: 'Mathematics - Section B (Numerical)', subject: 'Mathematics', type: 'numeric', firstQuestion: 21, count: 5 },
  { name: 'Physics - Section A (MCQ)', subject: 'Physics', type: 'mcq', firstQuestion: 26, count: 20 },
  { name: 'Physics - Section B (Numerical)', subject: 'Physics', type: 'numeric', firstQuestion: 46, count: 5 },
  { name: 'Chemistry - Section A (MCQ)', subject: 'Chemistry', type: 'mcq', firstQuestion: 51, count: 20 },
  { name: 'Chemistry - Section B (Numerical)', subject: 'Chemistry', type: 'numeric', firstQuestion: 71, count: 5 },
]

export const jeeMainSections = sectionDefinitions.map((section, sectionIndex) => ({
  ...section,
  questions: Array.from({ length: section.count }, (_, index) => {
    const number = section.firstQuestion + index
    return {
      id: number,
      number: index + 1,
      type: section.type,
      subject: section.subject,
      sectionIndex,
      imageUrl: `/questions/q${String(number).padStart(2, '0')}.jpg`,
      // The uploaded question-paper PDF does not include the official final answer key.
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
  sections: jeeMainSections,
}
