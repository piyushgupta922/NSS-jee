export function calculatePaperScore(answers, sections, questionCount) {
  const items = sections.flatMap((section, sectionIndex) => section.questions.map((item, questionIndex) => ({
    item,
    response: answers[String(sectionIndex) + '-' + String(questionIndex)],
  })))
  const answered = items.filter(({ response }) => response !== undefined && String(response).trim() !== '').length
  const scoringAvailable = items.length === questionCount && items.every(({ item }) =>
    Boolean(item.questionText) && (item.type === 'mcq'
      ? item.acceptedOptionIndexes.length > 0
      : item.correctValue !== undefined || item.correctValues.length > 0)
  )
  if (!scoringAvailable) return { answered, unattempted: questionCount - answered, scoringAvailable: false, correct: 0, incorrect: 0, score: 0 }

  let correct = 0
  let incorrect = 0
  for (const { item, response } of items) {
    if (response === undefined || String(response).trim() === '') continue
    if (item.type === 'mcq') {
      if (item.acceptedOptionIndexes.includes(response)) correct += 1
      else incorrect += 1
    } else {
      const accepted = [item.correctValue, ...item.correctValues].filter((value) => value !== undefined && value !== null)
      const numericResponse = Number(String(response).trim().replace(/−/g, '-'))
      const matches = Number.isFinite(numericResponse) && accepted.some((value) => {
        const numericValue = Number(String(value).trim().replace(/−/g, '-'))
        return Number.isFinite(numericValue) && Math.abs(numericResponse - numericValue) < 1e-9
      })
      if (matches) correct += 1
      else incorrect += 1
    }
  }
  const unattempted = questionCount - answered
  return { answered, unattempted, scoringAvailable: true, correct, incorrect, score: correct * 4 - incorrect }
}
