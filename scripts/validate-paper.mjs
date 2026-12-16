import assert from 'node:assert/strict'
import { jeeMainPaper } from '../src/jeeMain2025Paper.js'
import { calculatePaperScore } from '../src/lib/paperScoring.js'

const questions = jeeMainPaper.sections.flatMap((section) => section.questions)
const expectedMcqAnswers = {
  1: 1, 2: 3, 3: 1, 4: 2, 5: 1, 6: 1, 7: 2, 8: 3, 9: 0, 10: 0,
  11: 3, 12: 0, 13: 0, 14: 2, 15: 1, 16: 2, 17: 0, 18: 2, 19: 1, 20: 3,
  26: 0, 27: 3, 28: 3, 29: 3, 30: 2, 31: 1, 32: 1, 33: 0, 34: 3, 35: 0,
  36: 1, 37: 2, 38: 1, 39: 3, 40: 2, 41: 0, 42: 0, 43: 1, 44: 0, 45: 0,
  51: 1, 52: 0, 53: 0, 54: 0, 55: 1, 56: 2, 57: 1, 58: 2, 59: 1, 60: 1,
  61: 2, 62: 1, 63: 0, 64: 1, 65: 0, 66: 3, 67: 3, 68: 1, 69: 2, 70: 2,
}
const expectedNumericalAnswers = {
  21: ['239'], 22: ['38', '-38'], 23: ['141'], 24: ['128'], 25: ['32'],
  46: ['15'], 47: ['8'], 48: ['4'], 49: ['4'], 50: ['2'],
  71: ['304'], 72: ['2500'], 73: ['4'], 74: ['3'], 75: ['8'],
}
assert.equal(questions.length, 75, 'The paper must contain exactly 75 questions.')
assert.equal(new Set(questions.map((question) => question.id)).size, 75, 'Question IDs must be unique.')
assert.ok(questions.every((question) => question.questionText.trim()), 'Every question must have typed question text.')

for (const question of questions) {
  if (expectedMcqAnswers[question.id] !== undefined) {
    assert.deepEqual(question.acceptedOptionIndexes, [expectedMcqAnswers[question.id]], `NTA MCQ key mismatch for question ${question.id}.`)
  }
  if (expectedNumericalAnswers[question.id] !== undefined) {
    const actual = [question.correctValue, ...question.correctValues].filter((value) => value !== undefined).map((value) => String(value).replace(/−/g, '-')).sort()
    assert.deepEqual(actual, expectedNumericalAnswers[question.id].slice().sort(), `NTA numerical key mismatch for question ${question.id}.`)
  }
}

for (let subjectIndex = 0; subjectIndex < jeeMainPaper.sections.length; subjectIndex += 2) {
  assert.equal(jeeMainPaper.sections[subjectIndex].questions.length + jeeMainPaper.sections[subjectIndex + 1].questions.length, 25, 'Each subject must contain 20 MCQs and 5 numerical questions.')
}

for (const section of jeeMainPaper.sections) {
  assert.ok([5, 20].includes(section.questions.length), 'Each exam section must contain either 20 MCQs or 5 numerical questions.')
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
assert.equal(perfect.review.length, 75, 'Every question must appear in answer review.')
assert.ok(perfect.review.every((item) => item.status === 'Correct'))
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
