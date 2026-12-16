import { useEffect, useMemo, useState } from 'react'
import './Exam.css'
import { jeeMainPaper } from './jeeMain2025Paper'

const sectionNames = jeeMainPaper.sections.map((section) => section.name)
const sectionShort = sectionNames.map((name) => name.replace(/ \((MCQ|Numerical)\)$/, ''))
const sectionSizes = jeeMainPaper.sections.map((section) => section.questions.length)

function getQuestion(section, question) {
  return jeeMainPaper.sections[section]?.questions[question]
}

function Exam({ onExit }) {
  const [stage, setStage] = useState('instructions')
  const [instructionAccepted, setInstructionAccepted] = useState(false)
  const [section, setSection] = useState(0)
  const [question, setQuestion] = useState(0)
  const [answers, setAnswers] = useState({})
  const [reviews, setReviews] = useState(new Set())
  const [visited, setVisited] = useState(new Set(['0-0']))
  const [secondsLeft, setSecondsLeft] = useState(jeeMainPaper.durationSeconds)
  const [deadlineAt, setDeadlineAt] = useState(null)
  const [showSubmit, setShowSubmit] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (stage !== 'exam' || submitted || deadlineAt === null) return undefined

    const updateRemainingTime = () => {
      const remaining = Math.max(0, Math.ceil((deadlineAt - Date.now()) / 1000))
      setSecondsLeft(remaining)
    }

    updateRemainingTime()
    const timer = window.setInterval(updateRemainingTime, 1000)
    return () => window.clearInterval(timer)
  }, [stage, deadlineAt, submitted])

  useEffect(() => {
    if (stage === 'exam' && secondsLeft === 0 && !submitted) {
      setShowSubmit(false)
      setSubmitted(true)
    }
  }, [stage, secondsLeft, submitted])

  const key = `${section}-${question}`
  const current = getQuestion(section, question)
  const answeredCount = Object.keys(answers).filter((answerKey) => answers[answerKey] !== '').length
  const answeredReviewCount = Array.from(reviews).filter((reviewKey) => answers[reviewKey] !== undefined && answers[reviewKey] !== '').length
  const reviewCount = reviews.size - answeredReviewCount
  const unansweredCount = Array.from(visited).filter((visitedKey) => answers[visitedKey] === undefined || answers[visitedKey] === '').length
  const notVisitedCount = sectionSizes.reduce((sum, size, sectionIndex) => sum + Array.from({ length: size }, (_, index) => !visited.has(`${sectionIndex}-${index}`)).filter(Boolean).length, 0)
  const timeLabel = `${String(Math.floor(secondsLeft / 3600)).padStart(2, '0')}:${String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`

  const resultStats = useMemo(() => {
    const items = jeeMainPaper.sections.flatMap((section, sectionIndex) => section.questions.map((item, questionIndex) => ({
      item,
      response: answers[String(sectionIndex) + '-' + String(questionIndex)],
    })))
    const answered = items.filter(({ response }) => response !== undefined && String(response).trim() !== '').length
    const scoringAvailable = items.length === jeeMainPaper.questionCount && items.every(({ item }) =>
      Boolean(item.questionText) && (item.type === 'mcq'
        ? item.acceptedOptionIndexes.length > 0
        : item.correctValue !== undefined || item.correctValues.length > 0)
    )
    if (!scoringAvailable) return { answered, unattempted: jeeMainPaper.questionCount - answered, scoringAvailable: false, correct: 0, incorrect: 0, score: 0 }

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
    const unattempted = jeeMainPaper.questionCount - answered
    return { answered, unattempted, scoringAvailable: true, correct, incorrect, score: correct * 4 - incorrect }
  }, [answers])

  const goTo = (nextSection, nextQuestion) => {
    setSection(nextSection)
    setQuestion(nextQuestion)
    setVisited((previous) => new Set(previous).add(`${nextSection}-${nextQuestion}`))
  }

  const updateAnswer = (value) => setAnswers((previous) => ({ ...previous, [key]: value }))
  const addNumericCharacter = (character) => {
    const currentValue = String(answers[key] ?? '')
    if (character === '.' && currentValue.includes('.')) return
    updateAnswer(currentValue + character)
  }
  const removeNumericCharacter = () => updateAnswer(String(answers[key] ?? '').slice(0, -1))
  const clearAnswer = () => setAnswers((previous) => {
    const next = { ...previous }
    delete next[key]
    return next
  })

  const toggleReview = () => setReviews((previous) => {
    const next = new Set(previous)
    next.has(key) ? next.delete(key) : next.add(key)
    return next
  })

  const nextQuestion = () => {
    if (question + 1 < sectionSizes[section]) goTo(section, question + 1)
    else if (section + 1 < sectionSizes.length) goTo(section + 1, 0)
  }
  const statusOf = (sectionIndex, questionIndex) => {
    const statusKey = `${sectionIndex}-${questionIndex}`
    if (reviews.has(statusKey) && answers[statusKey] !== undefined && answers[statusKey] !== '') return 'answered-review'
    if (reviews.has(statusKey)) return 'review'
    if (answers[statusKey] !== undefined && answers[statusKey] !== '') return 'answered'
    if (visited.has(statusKey)) return 'unanswered'
    return 'not-visited'
  }

  const submit = () => {
    setShowSubmit(false)
    setSubmitted(true)
  }
  const startExam = async () => {
    try {
      if (document.fullscreenEnabled && !document.fullscreenElement) await document.documentElement.requestFullscreen()
    } catch {
      // Continue in the app viewport if the browser blocks fullscreen.
    }
    setDeadlineAt(Date.now() + jeeMainPaper.durationSeconds * 1000)
    setStage('exam')
  }
  const leaveExam = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    onExit()
  }

  if (stage === 'instructions' || stage === 'confirm') {
    return <div className="exam-instructions-page">
      <header className="instructions-header"><div className="exam-title-block"><div className="exam-logo">N</div><div><strong>NSS JEE CELL</strong><span>IIT ROORKEE · MOCK EXAM</span></div></div><button className="exit-button" onClick={leaveExam}>Exit test</button></header>
      <main className="instructions-card">
        <span className="instructions-eyebrow">PLEASE READ BEFORE YOU BEGIN</span>
        <h1>Test day instructions</h1>
        <p className="instructions-lead">Take a moment to understand the test format and controls before starting your JEE Main practice test.</p>
        <div className="instruction-summary"><div><b>03:00 hours</b><span>Test duration</span></div><div><b>75 questions</b><span>Full pattern · 25 per subject</span></div><div><b>300 marks</b><span>Maximum score</span></div></div>
        <ol className="instruction-list">
          <li><b>Question pattern</b><span>Physics, Chemistry and Mathematics each have Section A (20 MCQs) and Section B (5 numerical value questions). All questions are compulsory.</span></li>
          <li><b>Marking scheme</b><span>Each correct answer gets +4 marks. Each incorrect answer gets −1 mark. An unanswered question gets 0 marks. Negative marking applies in both sections.</span></li>
          <li><b>Answering questions</b><span>Choose an option by clicking it with your mouse. For numerical questions, use only the on-screen keypad. Use the question palette to move between questions.</span></li>
          <li><b>Review and submission</b><span>Use “Mark for Review &amp; Next” to revisit a question later. Submit the test when you are ready; you will be asked to confirm once more.</span></li>
        </ol>
        <label className="instruction-check"><input type="checkbox" checked={instructionAccepted} onChange={(event) => setInstructionAccepted(event.target.checked)} /><span>I have read the instructions and will abide by them.</span></label>
        <div className="instruction-actions"><button className="instruction-cancel" onClick={leaveExam}>Go back</button><button className="instruction-continue" disabled={!instructionAccepted} onClick={() => setStage('confirm')}>Continue to test <span>→</span></button></div>
      </main>
      {stage === 'confirm' && <div className="submit-overlay"><div className="submit-dialog start-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="start-confirm-title"><span className="dialog-icon">?</span><h2 id="start-confirm-title">Are you sure you’re ready?</h2><p>Once you start, the 3-hour timer will begin. You can’t pause the timer during the test.</p><div className="dialog-actions"><button onClick={() => setStage('instructions')}>Review instructions</button><button onClick={startExam}>Yes, start test</button></div></div></div>}
    </div>
  }

  return (
    <div className="exam-page">
      <header className="exam-header">
        <div className="exam-header-tools"><button type="button">♿ <span>Accessibility</span></button><button type="button">⊕ <span>Screen Magnifier</span></button></div>
      </header>

      <main className="exam-workspace">
        <section className="exam-main-column">
          <div className="exam-paper-badge-row"><span className="exam-paper-badge">JEE MAIN 2025 · 3 APR · SHIFT 2</span><span className="pattern-note">NTA CBT pattern · 75 questions · 300 marks</span></div>
          <div className="exam-sections-row"><strong>Sections</strong><span className="exam-clock">Time Left : <b>{timeLabel}</b></span></div>
          <div className="exam-subject-tabs" role="tablist" aria-label="Question sections" onKeyDown={(event) => { if (event.key.startsWith('Arrow')) event.preventDefault() }}>
            {sectionNames.map((name, index) => <button key={name} role="tab" aria-selected={section === index} className={section === index ? 'exam-tab active' : 'exam-tab'} onClick={() => goTo(index, 0)}><span>{name}</span><small>{sectionSizes[index]} Q</small></button>)}
          </div>
          <div className="exam-question-toolbar"><span>Question Type: <b>{current.type === 'mcq' ? 'Multiple Choice' : 'Numerical Value'}</b></span><span>Marks for correct answer: <b className="positive-marks">+4</b> &nbsp;|&nbsp; Negative Marks: <b className="negative-marks">1</b></span></div>

          <div className="exam-question-card">
            <div className="exam-question-heading"><span>Question No. {question + 1}</span><span className="question-down-icon">↓</span></div>
            <div className="exam-question-content">
              <div className="question-subject-select">{sectionShort[section]} ({section % 2 === 0 ? 'MCQ' : 'Numerical'}) (Maximum Marks: {current.type === 'mcq' ? '80' : '20'})<span>⌄</span></div>
              <div className="paper-source-meta">NTA source question <span>·</span> {jeeMainPaper.title}</div>
              {current.questionText ? <div className="question-prompt">{current.questionText}</div> : <div className="paper-missing-note">This question has not been transcribed yet. Its content is intentionally not replaced with a broken image or invented options.</div>}
              {current.type === 'mcq' ? (current.options.length > 0 ? <div className="answer-list paper-answer-list" role="radiogroup" aria-label="Choose your answer">{current.options.map((option, index) => <button key={index} className={`answer-choice ${answers[key] === index ? 'answer-selected' : ''}`} role="radio" aria-checked={answers[key] === index} onClick={() => updateAnswer(index)}><span className="choice-number">{index + 1}.</span><span>{option}</span><span className="choice-radio" /></button>)}</div> : null) : <div className="numeric-answer"><label htmlFor="numeric-response">Enter your answer</label><input id="numeric-response" type="text" inputMode="none" readOnly value={answers[key] ?? ''} placeholder="Use the keypad below" /><div className="numeric-keypad" aria-label="Numerical answer keypad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((digit) => <button type="button" key={digit} onClick={() => addNumericCharacter(digit)}>{digit === '.' ? 'Point ·' : digit}</button>)}<button type="button" className="keypad-backspace" onClick={removeNumericCharacter} aria-label="Backspace">⌫</button><button type="button" className="keypad-clear" onClick={clearAnswer}>Clear</button></div></div>}
            </div>
          </div>

          <div className="exam-action-bar"><button className={`review-button ${reviews.has(key) ? 'review-on' : ''}`} onClick={() => { toggleReview(); nextQuestion() }}><span>◉</span>{reviews.has(key) ? 'Remove review mark' : 'Mark for Review & Next'}</button><button className="clear-button" onClick={clearAnswer}>Clear Response</button><div className="action-spacer" /><button className="save-next-button" onClick={nextQuestion}>Save & Next</button></div>
        </section>

        <aside className="exam-sidebar">
          <div className="sidebar-candidate"><div className="large-avatar">A</div><div><b>JEE Aspirant</b><span>Candidate ID: DEMO-001</span></div><button className="exit-test-small" onClick={leaveExam}>Exit</button></div>
          <div className="status-legend"><h2>Question status</h2><div className="legend-grid"><span><i className="legend-icon answered-icon">{answeredCount}</i> Answered <b>{answeredCount}</b></span><span><i className="legend-icon unanswered-icon">{unansweredCount}</i> Not Answered <b>{unansweredCount}</b></span><span><i className="legend-icon notvisited-icon">{notVisitedCount}</i> Not Visited <b>{notVisitedCount}</b></span><span><i className="legend-icon review-icon">{reviewCount}</i> Marked for Review <b>{reviewCount}</b></span></div><div className="legend-foot"><i className="legend-icon answered-review-icon">{answeredReviewCount}</i> Answered &amp; Marked for Review (will be evaluated)</div></div>
          <div className="palette-header"><span>{sectionShort[section]} ({section % 2 === 0 ? 'MCQ' : 'Numerical'})</span><small>Choose a Question</small></div>
          <div className="question-palette" onKeyDown={(event) => { if (event.key.startsWith('Arrow')) event.preventDefault() }}>{Array.from({ length: sectionSizes[section] }, (_, index) => <button key={index} className={`palette-question ${statusOf(section, index)} ${question === index ? 'current-question' : ''}`} onClick={() => goTo(section, index)} aria-label={`Question ${index + 1}, ${statusOf(section, index)}`}>{index + 1}</button>)}</div>
          <div className="sidebar-progress"><span>Overall progress</span><b>{answeredCount} / 75 answered</b><div className="progress-track"><i style={{ width: `${Math.min(100, (answeredCount / 75) * 100)}%` }} /></div></div>
          <button className="submit-test-button" onClick={() => setShowSubmit(true)}>Submit Test <span>→</span></button>
        </aside>
      </main>

      {showSubmit && <div className="submit-overlay" role="presentation"><div className="submit-dialog" role="dialog" aria-modal="true" aria-labelledby="submit-title"><button className="dialog-close" onClick={() => setShowSubmit(false)} aria-label="Close">×</button><span className="dialog-icon">?</span><h2 id="submit-title">Submit your test?</h2><p>You have answered {answeredCount} questions. You can still return to the paper before submitting.</p><div className="dialog-stats"><span><b>{answeredCount}</b> Answered</span><span><b>{75 - answeredCount}</b> Remaining</span></div><div className="dialog-actions"><button onClick={() => setShowSubmit(false)}>Review test</button><button onClick={submit}>Submit test</button></div></div></div>}
      {submitted && <div className="submit-overlay"><div className="submit-dialog result-dialog" role="dialog" aria-modal="true"><span className="result-check">✓</span><span className="result-eyebrow">PRACTICE SESSION COMPLETE</span><h2>Test submitted</h2>{resultStats.scoringAvailable ? <><p>Your responses have been evaluated against the NTA final answer key for this paper.</p><div className="score-card"><span>Final score</span><b>{resultStats.score} <small>/ 300</small></b><span>{resultStats.correct} correct · {resultStats.incorrect} incorrect · {resultStats.unattempted} unattempted</span><span>{resultStats.answered} / 75 attempted · +4 / −1 marking pattern</span></div></> : <><p>Your responses have been recorded, but scoring is disabled because one or more questions or verified answer-key mappings are incomplete.</p><div className="score-card"><span>Responses recorded</span><b>{resultStats.answered} <small>/ 75</small></b><span>{resultStats.unattempted} unattempted · +4 / −1 marking pattern</span></div></>}<button className="result-home-button" onClick={leaveExam}>Back to home</button></div></div>}
    </div>
  )
}

export default Exam
