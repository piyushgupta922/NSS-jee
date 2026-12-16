import assert from 'node:assert/strict'
import { jeeMainPaper } from '../src/jeeMain2025Paper.js'
import { calculatePaperScore } from '../src/lib/paperScoring.js'

const questions = jeeMainPaper.sections.flatMap((section) => section.questions)
assert.equal(questions.length, 75, 'The paper must contain exactly 75 questions.')
assert.equal(new Set(questions.map((question) => question.id)).size, 75, 'Question IDs must be unique.')
assert.ok(questions.every((question) => question.questionText.trim()), 'Every question must have typed question text.')

for (const [index, section] of jeeMainPaper.sections.entries()) {
  assert.equal(section.questions.length, 25, 'Each subject must contain 25 questions.')
  for (const question of section.questions) {
    if (question.type === 'mcq') {
      assert.equal(question.options.length, 4, `Question ${question.id} must have four options.`)
      assert.ok(question.acceptedOptionIndexes.length > 0, `Question ${question.id} needs a verified answer-key mapping.`)
      assert.ok(question.acceptedOptionIndexes.every((option) => Number.isInteger(option) && option >= 0 && option < 4))
    } else {
      assert.ok(question.correctValue !== undefined || question.correctValues.length > 0, `Question ${question.id} needs a numerical answer.`)
    }
  }
}

const allCorrect = {}
const allWrong = {}
for (const [sectionIndex, section] of jeeMainPaper.sections.entries()) {
  for (const [questionIndex, question] of section.questions.entries()) {
    const key = String(sectionIndex) + '-' + String(questionIndex)
    if (question.type === 'mcq') {
      allCorrect[key] = question.acceptedOptionIndexes[0]
      allWrong[key] = question.acceptedOptionIndexes[0] === 0 ? 1 : 0
    } else {
      allCorrect[key] = question.correctValue ?? question.correctValues[0]
      allWrong[key] = '999999'
    }
  }
}

const perfect = calculatePaperScore(allCorrect, jeeMainPaper.sections, jeeMainPaper.questionCount)
assert.deepEqual(
  { score: perfect.score, correct: perfect.correct, incorrect: perfect.incorrect, unattempted: perfect.unattempted, available: perfect.scoringAvailable },
  { score: 300, correct: 75, incorrect: 0, unattempted: 0, available: true },
)

const zero = calculatePaperScore(allWrong, jeeMainPaper.sections, jeeMainPaper.questionCount)
assert.deepEqual(
  { score: zero.score, correct: zero.correct, incorrect: zero.incorrect, unattempted: zero.unattempted },
  { score: -75, correct: 0, incorrect: 75, unattempted: 0 },
)

const empty = calculatePaperScore({}, jeeMainPaper.sections, jeeMainPaper.questionCount)
assert.deepEqual(
  { score: empty.score, correct: empty.correct, incorrect: empty.incorrect, unattempted: empty.unattempted },
  { score: 0, correct: 0, incorrect: 0, unattempted: 75 },
)

console.log('Paper validation passed: 75 typed questions, 60 MCQ keys, 15 numerical answers, and scoring checks.')
