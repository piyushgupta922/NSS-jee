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
  const review = []
  for (const { item, response } of items) {
    if (response === undefined || String(response).trim() === '') continue
    if (item.type === 'mcq') {
      const isCorrect = item.acceptedOptionIndexes.includes(response)
      if (isCorrect) correct += 1
      else incorrect += 1
      const responseIndex = Number.isInteger(response) ? response : Number(response)
      review.push({ id: item.id, subject: item.subject, questionText: item.questionText, status: isCorrect ? 'Correct' : 'Incorrect', yourAnswer: Number.isInteger(responseIndex) && item.options[responseIndex] !== undefined ? String.fromCharCode(65 + responseIndex) + '. ' + item.options[responseIndex] : String(response), correctAnswer: item.acceptedOptionIndexes.map((optionIndex) => String.fromCharCode(65 + optionIndex) + '. ' + item.options[optionIndex]).join(' / ') })
    } else {
      const accepted = [item.correctValue, ...item.correctValues].filter((value) => value !== undefined && value !== null)
      const numericResponse = Number(String(response).trim().replace(/−/g, '-'))
      const matches = Number.isFinite(numericResponse) && accepted.some((value) => {
        const numericValue = Number(String(value).trim().replace(/−/g, '-'))
        return Number.isFinite(numericValue) && Math.abs(numericResponse - numericValue) < 1e-9
      })
      if (matches) correct += 1
      else incorrect += 1
      review.push({ id: item.id, subject: item.subject, questionText: item.questionText, status: matches ? 'Correct' : 'Incorrect', yourAnswer: String(response), correctAnswer: accepted.join(' / ') })
    }
  }
  const unattempted = questionCount - answered
  for (const { item, response } of items) {
    if (response === undefined || String(response).trim() === '') review.push({ id: item.id, subject: item.subject, questionText: item.questionText, status: 'Unattempted', yourAnswer: 'Not attempted', correctAnswer: item.type === 'mcq' ? item.acceptedOptionIndexes.map((optionIndex) => String.fromCharCode(65 + optionIndex) + '. ' + item.options[optionIndex]).join(' / ') : [item.correctValue, ...item.correctValues].filter((value) => value !== undefined).join(' / ') })
  }
  review.sort((a, b) => a.id - b.id)
  return { answered, unattempted, scoringAvailable: true, correct, incorrect, score: correct * 4 - incorrect, review }
}
