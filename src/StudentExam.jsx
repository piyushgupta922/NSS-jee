import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './StudentExam.css'
import { supabase } from './lib/supabase'

function StudentExam({ attempt, onExit }) {
  const { id: attemptId, test } = attempt
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [reviews, setReviews] = useState({})
  const [index, setIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(0, Math.ceil((Date.parse(attempt.started_at) + Number(test.duration_minutes) * 60000 - Date.now()) / 1000)))
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [result, setResult] = useState(null)
  const [reviewQuestions, setReviewQuestions] = useState([])
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const saveQueueRef = useRef(Promise.resolve())
  const saveFailuresRef = useRef(new Map())

  useEffect(() => {
    let active = true
    const load = async () => {
      const [questionResult, answerResult] = await Promise.all([
        supabase.rpc('student_get_attempt_questions', { p_attempt_id: attemptId }),
        supabase.rpc('student_get_attempt_answers', { p_attempt_id: attemptId }),
      ])
      if (!active) return
      if (questionResult.error) setError(questionResult.error.message)
      else if (!questionResult.data?.length) setError('This test has no available questions.')
      else {
        setQuestions(questionResult.data)
        if (answerResult.error) setError(answerResult.error.message)
        else {
          setAnswers(Object.fromEntries((answerResult.data || []).filter((row) => row.answer !== null).map((row) => [row.question_id, row.answer])))
          setReviews(Object.fromEntries((answerResult.data || []).filter((row) => row.marked_for_review).map((row) => [row.question_id, true])))
        }
      }
      setLoading(false)
    }
    load()
    return () => { active = false }
  }, [attemptId])

  useEffect(() => {
    if (result) return undefined
    const deadline = Date.parse(attempt.started_at) + Number(test.duration_minutes) * 60000
    const updateClock = () => setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
    updateClock()
    const timer = window.setInterval(updateClock, 500)
    return () => window.clearInterval(timer)
  }, [attempt.started_at, test.duration_minutes, result])

  const current = questions[index]
  const currentAnswer = current ? answers[current.question_id] ?? '' : ''
  const answeredCount = questions.filter((q) => String(answers[q.question_id] ?? '').trim() !== '').length
  const timeLabel = `${String(Math.floor(secondsLeft / 3600)).padStart(2, '0')}:${String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`
  const sectionGroups = useMemo(() => {
    const groups = new Map()
    questions.forEach((question, questionIndex) => {
      const typeLabel = question.question_type === 'MCQ' ? 'Section A · MCQ' : 'Section B · Numerical'
      const label = (question.subject || 'General') + ' · ' + typeLabel
      if (!groups.has(label)) groups.set(label, [])
      groups.get(label).push(questionIndex)
    })
    return [...groups.entries()].map(([label, indexes]) => ({ label, indexes }))
  }, [questions])
  const currentSectionLabel = current ? (current.subject || 'General') + ' · ' + (current.question_type === 'MCQ' ? 'Section A · MCQ' : 'Section B · Numerical') : ''
  const subjectResults = useMemo(() => {
    const totals = new Map()
    for (const question of reviewQuestions) {
      const subject = question.subject || 'General'
      const item = totals.get(subject) || { subject, correct: 0, incorrect: 0, unattempted: 0, score: 0, totalMarks: 0 }
      item.totalMarks += Number(question.marks || 0)
      if (question.student_answer === null || String(question.student_answer).trim() === '') item.unattempted += 1
      else if (question.is_correct) { item.correct += 1; item.score += Number(question.marks || 0) }
      else { item.incorrect += 1; item.score -= Number(question.negative_marks || 0) }
      totals.set(subject, item)
    }
    return [...totals.values()]
  }, [reviewQuestions])

  const persist = (question, answer, marked = Boolean(reviews[question.question_id])) => {
    setSaving(true)
    const questionId = question.question_id
    const operation = saveQueueRef.current.catch(() => {}).then(async () => {
      const { error: saveError } = await supabase.rpc('student_save_attempt_answer', {
        p_attempt_id: attemptId,
        p_question_id: questionId,
        p_answer: String(answer ?? ''),
        p_marked_for_review: marked,
      })
      if (saveError) {
        saveFailuresRef.current.set(questionId, saveError.message)
        throw saveError
      }
      saveFailuresRef.current.delete(questionId)
    })
    saveQueueRef.current = operation
    operation.then(() => {
      if (saveQueueRef.current === operation) {
        setSaving(false)
        if (saveFailuresRef.current.size === 0) setError('')
      }
    }).catch((saveError) => {
      if (saveQueueRef.current === operation) setSaving(false)
      setError(saveError.message || 'An answer could not be saved.')
    })
    return operation
  }

  const chooseAnswer = (answer) => {
    setAnswers((old) => ({ ...old, [current.question_id]: answer }))
    persist(current, answer)
  }

  const toggleReview = () => {
    const next = !reviews[current.question_id]
    setReviews((old) => ({ ...old, [current.question_id]: next }))
    persist(current, currentAnswer, next)
    if (index < questions.length - 1) setIndex(index + 1)
  }

  const submitAttempt = useCallback(async () => {
    if (submitting || result) return
    setSubmitting(true)
    setConfirmSubmit(false)
    let queueFailed = false
    try { await saveQueueRef.current } catch { queueFailed = true }
    const deadlinePassed = Date.now() >= Date.parse(attempt.started_at) + Number(test.duration_minutes) * 60000
    if ((queueFailed || saveFailuresRef.current.size > 0) && !deadlinePassed) {
      setSubmitting(false)
      setError('At least one answer could not be saved. Revisit the affected question, change or re-enter the answer, and submit again.')
      return
    }
    // After the server-side deadline, answer writes are correctly rejected.
    // Submit the answers already persisted instead of leaving the attempt stuck.
    const { data, error: submitError } = await supabase.rpc('student_submit_attempt', { p_attempt_id: attemptId })
    setSubmitting(false)
    let completedResult = submitError ? null : (Array.isArray(data) ? data[0] : data)
    if (submitError) {
      // A request can reach the server even if the browser loses its response.
      // Check persisted history before telling the student that submission failed.
      const { data: historyData, error: historyLoadError } = await supabase.rpc('student_list_attempt_history')
      const savedAttempt = !historyLoadError ? (historyData || []).find((row) => row.attempt_id === attemptId) : null
      if (savedAttempt) completedResult = {
        score: savedAttempt.score,
        correct_count: savedAttempt.correct_count,
        incorrect_count: savedAttempt.incorrect_count,
        unattempted_count: savedAttempt.unattempted_count,
        submitted_at: savedAttempt.submitted_at,
      }
      else setError(historyLoadError ? submitError.message + ' Could not verify the saved submission: ' + historyLoadError.message : submitError.message)
    }
    if (completedResult) {
      setError('')
      setResult(completedResult)
      setReviewLoading(true)
      const { data: reviewData, error: loadReviewError } = await supabase.rpc('student_get_attempt_review', { p_attempt_id: attemptId })
      if (loadReviewError) setReviewError(loadReviewError.message)
      else setReviewQuestions(reviewData || [])
      setReviewLoading(false)
    }
  }, [submitting, result, attemptId, attempt.started_at, test.duration_minutes])

  useEffect(() => {
    if (secondsLeft === 0 && questions.length && !result && !submitting) submitAttempt()
  }, [secondsLeft, questions.length, result, submitting, submitAttempt])

  const questionStatus = (q, i) => {
    const answered = String(answers[q.question_id] ?? '').trim() !== ''
    if (reviews[q.question_id] && answered) return 'review-answered'
    if (reviews[q.question_id]) return 'review'
    if (answered) return 'answered'
    return i === index ? 'current' : 'unanswered'
  }

  if (loading) return <main className="student-exam-loading">Loading your test…</main>
  if (error && !questions.length) return <main className="student-exam-loading"><h2>Unable to load test</h2><p>{error}</p><button onClick={onExit}>Back to tests</button></main>

  if (result) return <main className="student-result-page"><section className="student-result-card">
    <span className="student-result-kicker">TEST SUBMITTED</span><h1>{test.name}</h1>
    <div className="student-result-score">{Number(result.score ?? 0)} <small>/ {test.total_marks} marks</small></div>
    <div className="student-result-stats"><span><b>{result.correct_count ?? 0}</b>Correct</span><span><b>{result.incorrect_count ?? 0}</b>Incorrect</span><span><b>{result.unattempted_count ?? 0}</b>Unattempted</span></div>
    <p>Your responses have been submitted and evaluated using the answer keys configured for this test.</p>
    {subjectResults.length > 0 && <section className="student-subject-results"><h2>Subject-wise performance</h2><div>{subjectResults.map((item) => <article key={item.subject}><header><b>{item.subject}</b><strong>{item.score.toFixed(2)} / {item.totalMarks.toFixed(2)}</strong></header><div className="student-subject-bar"><i style={{ width: `${item.totalMarks > 0 ? Math.max(0, Math.min(100, item.score / item.totalMarks * 100)) : 0}%` }} /></div><small>{item.correct} correct · {item.incorrect} incorrect · {item.unattempted} unattempted</small></article>)}</div></section>}
    <button onClick={onExit}>Back to test catalogue</button>
  </section>
  <section className="student-result-review">
    <h2>Answer review</h2>
    {reviewLoading && <p>Loading explanations…</p>}
    {reviewError && <p className="student-exam-error" role="alert">The score was saved, but answer review could not be loaded: {reviewError}</p>}
    {!reviewLoading && reviewQuestions.map((question, i) => {
      const status = question.student_answer === null ? 'Unattempted' : question.is_correct ? 'Correct' : 'Incorrect'
      const answerText = (answer) => question.question_type === 'MCQ' && /^[0-3]$/.test(String(answer)) ? String.fromCharCode(65 + Number(answer)) : answer
      return <article className="student-review-question" key={question.question_id}>
        <div className="student-review-heading"><b>Question {i + 1} · {question.subject}</b><span className={question.is_correct ? 'is-correct' : question.student_answer === null ? 'is-unattempted' : 'is-incorrect'}>{status}</span></div>
        <div className="student-review-statement">{question.statement}</div>
        <div className="student-review-answers"><span>Your answer: <b>{question.student_answer === null ? 'Not attempted' : answerText(question.student_answer)}</b></span><span>Correct answer: <b>{answerText(question.correct_answer)}</b></span></div>
        {question.solution && <p className="student-review-solution"><b>Explanation:</b> {question.solution}</p>}
      </article>
    })}
  </section>
  </main>

  return <main className="student-exam-page">
    <header className="student-exam-header"><div><b>NSS JEE CELL</b><span>{test.exam_type} · {test.name}</span></div><div className="student-exam-clock">Time left <strong>{timeLabel}</strong></div></header>
    <div className="student-exam-layout">
      <section className="student-exam-main">
        <div className="student-exam-meta"><span>{current.subject || 'General'} {current.chapter ? `· ${current.chapter}` : ''}</span><span>Question {index + 1} of {questions.length}</span></div>
        <nav className="student-exam-section-tabs" role="tablist" aria-label="Exam sections">{sectionGroups.map((group) => <button type="button" key={group.label} role="tab" aria-selected={currentSectionLabel === group.label} className={currentSectionLabel === group.label ? 'active' : ''} onClick={() => setIndex(group.indexes[0])}><span>{group.label}</span><small>{group.indexes.length} questions</small></button>)}</nav>
        <div className="student-question-panel">
          <div className="student-question-title"><b>Question {index + 1}</b><span>{current.question_type === 'MCQ' ? 'Multiple choice' : 'Numerical answer'}</span></div>
          <div className="student-question-statement">{current.statement}</div>
          {current.question_type === 'MCQ' ? <div className="student-options">{(Array.isArray(current.options) ? current.options : []).map((option, optionIndex) => {
            const value = String.fromCharCode(65 + optionIndex)
            return <button type="button" key={value} className={String(currentAnswer).toUpperCase() === value ? 'selected' : ''} onClick={() => chooseAnswer(value)}><b>{value}.</b><span>{typeof option === 'string' ? option : option?.text ?? String(option)}</span><i /></button>
          })}</div> : <label className="student-numeric-input">Your answer<input value={currentAnswer} onChange={(event) => chooseAnswer(event.target.value)} inputMode="decimal" placeholder="Enter numerical value" /></label>}
        </div>
        <div className="student-exam-actions"><button className="student-review-action" onClick={toggleReview}>{reviews[current.question_id] ? 'Remove review & next' : 'Mark for review & next'}</button><button onClick={() => chooseAnswer('')}>Clear response</button><span>{saving ? 'Saving…' : error ? 'Save failed' : 'All changes saved'}</span><button className="student-next-action" onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}>Save & Next</button></div>
      </section>
      <aside className="student-exam-sidebar">
        <div className="student-progress-heading"><b>Question palette</b><span>{answeredCount}/{questions.length} answered</span></div>
        <div className="student-status-legend"><span><i className="answered" /> Answered</span><span><i className="unanswered" /> Unanswered</span><span><i className="review" /> Review</span></div>
        {sectionGroups.map((group) => <section className="student-palette-group" key={group.label}><h3>{group.label}</h3><div>{group.indexes.map((i) => { const q = questions[i]; return <button type="button" key={q.question_id} className={`student-palette-button ${questionStatus(q, i)} ${i === index ? 'active' : ''}`} onClick={() => setIndex(i)}>{i + 1}</button> })}</div></section>)}
        <div className="student-progress-track"><i style={{ width: `${questions.length ? answeredCount / questions.length * 100 : 0}%` }} /></div>
        <button className="student-submit-button" onClick={() => setConfirmSubmit(true)}>Submit test</button>
      </aside>
    </div>
    {error && <p className="student-exam-error" role="alert">{error}</p>}
    {confirmSubmit && <div className="student-submit-overlay"><section role="dialog" aria-modal="true"><h2>Submit this test?</h2><p>You have answered {answeredCount} of {questions.length} questions. Submission cannot be undone.</p><div><button onClick={() => setConfirmSubmit(false)}>Continue test</button><button onClick={submitAttempt} disabled={submitting}>{submitting ? 'Submitting…' : 'Confirm submission'}</button></div></section></div>}
  </main>
}

export default StudentExam
