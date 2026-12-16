import { useEffect, useState } from 'react'
import './App.css'
import Exam from './Exam'
import StudentExam from './StudentExam'
import Admin from './Admin'
import Auth from './Auth'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const tests = [
  { id: 'main-2025-apr-03-s2', category: 'JEE Main', title: '3 April 2025 · Shift 2', detail: 'Previous-year paper · B.E./B.Tech', duration: '3 hours', questions: '75 questions', status: 'Transcribed · scored preview', kind: 'real', source: 'local' },
  { id: 'main-pyq-2025', category: 'JEE Main', title: 'JEE Main 2025 · All shifts', detail: 'Previous-year papers and shift-wise practice', duration: '3 hours each', questions: 'Shift-wise papers', status: 'Source collection', kind: 'real', source: 'main' },
  { id: 'main-pyq-2024', category: 'JEE Main', title: 'JEE Main 2024 · All shifts', detail: 'Previous-year papers and shift-wise practice', duration: '3 hours each', questions: 'Shift-wise papers', status: 'Source collection', kind: 'real', source: 'main' },
  { id: 'adv-2025-p1', category: 'JEE Advanced', title: 'JEE Advanced 2025 · Paper 1', detail: 'Official previous-year question paper', duration: '3 hours', questions: 'Paper 1', status: 'Official paper archive', kind: 'real', source: 'advanced' },
  { id: 'adv-2025-p2', category: 'JEE Advanced', title: 'JEE Advanced 2025 · Paper 2', detail: 'Official previous-year question paper', duration: '3 hours', questions: 'Paper 2', status: 'Official paper archive', kind: 'real', source: 'advanced' },
  { id: 'adv-2024-p1', category: 'JEE Advanced', title: 'JEE Advanced 2024 · Paper 1', detail: 'Official previous-year question paper', duration: '3 hours', questions: 'Paper 1', status: 'Official paper archive', kind: 'real', source: 'advanced' },
  { id: 'adv-2024-p2', category: 'JEE Advanced', title: 'JEE Advanced 2024 · Paper 2', detail: 'Official previous-year question paper', duration: '3 hours', questions: 'Paper 2', status: 'Official paper archive', kind: 'real', source: 'advanced' },
  { id: 'main-mock-01', category: 'JEE Main', title: 'NSS JEE Main Mock Test 01', detail: 'Original full-syllabus mock test', duration: '3 hours', questions: '75 questions', status: 'In preparation', kind: 'mock', source: 'mock' },
  { id: 'adv-mock-01', category: 'JEE Advanced', title: 'NSS JEE Advanced Mock Test 01', detail: 'Original two-paper mock test', duration: '6 hours', questions: 'Paper 1 + Paper 2', status: 'In preparation', kind: 'mock', source: 'mock' },
]

const currentYear = new Date().getFullYear()

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [examOpen, setExamOpen] = useState(false)
  const [activeAttempt, setActiveAttempt] = useState(null)
  const [publishedTests, setPublishedTests] = useState([])
  const [attemptHistory, setAttemptHistory] = useState([])
  const [studyResources, setStudyResources] = useState([])
  const [resourcesError, setResourcesError] = useState('')
  const [historyError, setHistoryError] = useState('')
  const [reviewAttempt, setReviewAttempt] = useState(null)
  const [reviewData, setReviewData] = useState([])
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [testsLoading, setTestsLoading] = useState(false)
  const [testsError, setTestsError] = useState('')
  const [launchingTestId, setLaunchingTestId] = useState(null)
  const [pendingTest, setPendingTest] = useState(null)
  const [showStartInstructions, setShowStartInstructions] = useState(false)
  const [startInstructionsAccepted, setStartInstructionsAccepted] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [authMode, setAuthMode] = useState(null)
  const [session, setSession] = useState(null)
  const [mentorshipForm, setMentorshipForm] = useState({ full_name: '', email: '', phone: '', class_level: 'Class 11', message: '' })
  const [mentorshipSaving, setMentorshipSaving] = useState(false)
  const [mentorshipNotice, setMentorshipNotice] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (event === 'PASSWORD_RECOVERY') setAuthMode('update-password')
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let active = true
    const loadPublishedTests = async () => {
      if (!session || !supabase) {
        setPublishedTests([])
        setAttemptHistory([])
        setStudyResources([])
        setActiveAttempt(null)
        return
      }
      setTestsLoading(true)
      setTestsError('')
      const { data, error } = await supabase.rpc('student_list_published_tests')
      if (!active) return
      if (error) setTestsError(error.message.includes('function') ? 'The test-delivery database migration is not available yet. Ask the project administrator to apply migration 0003.' : error.message)
      else setPublishedTests(data || [])
      const { data: historyData, error: historyLoadError } = await supabase.rpc('student_list_attempt_history')
      if (active && historyLoadError) setHistoryError(historyLoadError.message)
      else if (active) { setAttemptHistory(historyData || []); setHistoryError('') }
      const { data: resourceData, error: resourceLoadError } = await supabase.rpc('student_list_published_resources')
      if (active && resourceLoadError) setResourcesError(resourceLoadError.message)
      else if (active) { setStudyResources(resourceData || []); setResourcesError('') }
      const { data: activeData, error: activeError } = await supabase.rpc('student_get_active_attempt')
      if (active && !activeError && activeData?.length) {
        const activeRow = activeData[0]
        setActiveAttempt({
          id: activeRow.attempt_id,
          started_at: activeRow.started_at,
          test: { id: activeRow.test_id, name: activeRow.test_name, exam_type: activeRow.exam_type, duration_minutes: activeRow.duration_minutes, total_marks: activeRow.total_marks }
        })
      } else if (active && activeError) {
        setTestsError((current) => current || 'Could not check for an unfinished attempt. Apply migration 0005_resume_student_attempts.sql so an in-progress test can be resumed safely.')
      }
      setTestsLoading(false)
    }
    loadPublishedTests()
    return () => { active = false }
  }, [session])

  const submitMentorship = async (event) => {
    event.preventDefault()
    if (!supabase) { setMentorshipNotice('The application service is not configured yet.'); return }
    setMentorshipSaving(true)
    setMentorshipNotice('')
    const { error } = await supabase.from('mentorship_registrations').insert([{
      ...mentorshipForm,
      full_name: mentorshipForm.full_name.trim(),
      email: mentorshipForm.email.trim(),
      phone: mentorshipForm.phone.trim() || null,
      message: mentorshipForm.message.trim() || null,
    }])
    if (error) setMentorshipNotice(error.message)
    else {
      setMentorshipForm({ full_name: '', email: '', phone: '', class_level: 'Class 11', message: '' })
      setMentorshipNotice('Your mentorship enquiry has been submitted. The NSS JEE Cell team can now review it.')
    }
    setMentorshipSaving(false)
  }

  const startPublishedTest = async (test) => {
    if (!session) {
      setAuthMode('login')
      return
    }
    setLaunchingTestId(test.id)
    setTestsError('')
    const { data: attemptId, error } = await supabase.rpc('student_start_test', { p_test_id: test.id })
    if (error) {
      setLaunchingTestId(null)
      setTestsError(error.message || 'Could not start this test. Please try again.')
      return
    }
    const { data: activeData, error: activeError } = await supabase.rpc('student_get_active_attempt')
    let activeRow = activeData?.find((row) => row.attempt_id === attemptId) || activeData?.[0]
    if (!activeRow) {
      const { data: attemptRow, error: attemptLoadError } = await supabase
        .from('attempts').select('id,test_id,started_at')
        .eq('id', attemptId).eq('student_id', session.user.id).maybeSingle()
      if (!attemptLoadError && attemptRow?.started_at) {
        activeRow = {
          attempt_id: attemptRow.id,
          test_id: attemptRow.test_id,
          started_at: attemptRow.started_at,
          test_name: test.name,
          exam_type: test.exam_type,
          duration_minutes: test.duration_minutes,
          total_marks: test.total_marks,
        }
      }
    }
    setLaunchingTestId(null)
    if (!activeRow?.started_at) {
      setTestsError(activeError?.message || 'The attempt was created, but its server start time could not be loaded. Refresh the page to resume it; do not start another attempt.')
      return
    }
    setActiveAttempt({
      id: activeRow.attempt_id,
      started_at: activeRow.started_at,
      test: { id: activeRow.test_id, name: activeRow.test_name, exam_type: activeRow.exam_type, duration_minutes: activeRow.duration_minutes, total_marks: activeRow.total_marks }
    })
  }

  const launchPublishedTest = (test) => {
    if (!session) {
      setAuthMode('login')
      return
    }
    setPendingTest(test)
    setStartInstructionsAccepted(false)
    setShowStartInstructions(true)
  }

  const confirmStartPublishedTest = async () => {
    if (!pendingTest || !startInstructionsAccepted) return
    const test = pendingTest
    setShowStartInstructions(false)
    setPendingTest(null)
    await startPublishedTest(test)
  }

  const openAttemptReview = async (attemptId) => {
    setReviewAttempt(attemptId)
    setReviewData([])
    setReviewError('')
    setReviewLoading(true)
    const { data, error } = await supabase.rpc('student_get_attempt_review', { p_attempt_id: attemptId })
    if (error) setReviewError(error.message)
    else setReviewData(data || [])
    setReviewLoading(false)
  }

  const exitStudentExam = async () => {
    setActiveAttempt(null)
    if (!session || !supabase) return
    const { data, error } = await supabase.rpc('student_list_attempt_history')
    if (!error) setAttemptHistory(data || [])
    else setHistoryError(error.message)
  }

  const closeMenu = () => setMenuOpen(false)

  if (activeAttempt) return <StudentExam attempt={activeAttempt} onExit={exitStudentExam} />
  if (examOpen) return <Exam onExit={() => setExamOpen(false)} />
  if (adminOpen) return <Admin onExit={() => setAdminOpen(false)} />

  return (
    <div className="site-shell">
      <div className="announcement"><span className="announcement-dot" /> Free JEE practice tests, built by students at IIT Roorkee <a href="#tests">Explore test series <Arrow /></a></div>

      <header className="header">
        <a className="brand" href="#home" aria-label="NSS JEE Cell home" onClick={closeMenu}>
          <span className="brand-mark"><span>N</span></span>
          <span className="brand-copy"><strong>NSS JEE CELL</strong><small>IIT ROORKEE</small></span>
        </a>
        <button className="menu-toggle" type="button" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
        <nav className={menuOpen ? 'nav nav-open' : 'nav'} aria-label="Main navigation">
          <a href="#tests" onClick={closeMenu}>Test Series</a>
          <a href="#how-it-works" onClick={closeMenu}>How it works</a>
          <a href="#mentorship" onClick={closeMenu}>Mentorship</a>
          <a href="#about" onClick={closeMenu}>About us</a>
          <button className="nav-admin" type="button" onClick={() => { closeMenu(); setAdminOpen(true) }}>Admin workspace</button>
          {session ? <button className="nav-admin" type="button" onClick={async () => { await supabase.auth.signOut(); setSession(null) }}>Sign out</button> : <button className="nav-admin" type="button" onClick={() => { closeMenu(); setAuthMode('login') }}>Log in</button>}
          <a className="nav-cta" href="#tests" onClick={closeMenu}>Explore tests <Arrow diagonal /></a>
        </nav>
      </header>

      <main>
        <section className="hero section-wrap" id="home">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEXT CHAPTER STARTS HERE</div>
            <h1>Practice with purpose.<br /><em>Arrive prepared.</em></h1>
            <p className="hero-description">JEE Main and Advanced style mock tests, made by the NSS JEE Cell at IIT Roorkee to help you prepare with confidence.</p>
            <div className="hero-actions"><a className="button button-primary" href="#tests">Explore test series <Arrow /></a><a className="text-link" href="#how-it-works">See how it works <Arrow /></a></div>
            <div className="hero-proof"><div className="avatar-stack"><span>J</span><span>A</span><span>R</span><span>+</span></div><p><strong>Made for aspirants, by aspirants</strong><br />A student-led initiative from IIT Roorkee</p></div>
          </div>

          <div className="hero-art" aria-label="Preview of an online JEE mock test" role="img">
            <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
            <div className="art-spark spark-one">✳</div><div className="art-spark spark-two">✦</div>
            <div className="exam-card">
              <div className="exam-top"><div className="mini-brand"><span>N</span><b>NSS JEE CELL</b></div><span className="exam-tag">MOCK TEST 01</span></div>
              <div className="exam-rule" />
              <div className="exam-meta"><span>PHYSICS</span><span>QUESTION 07 / 30</span></div>
              <h3>A particle moves along a straight line with constant acceleration...</h3>
              <div className="formula">x(t) = 4t + 2t<sup>2</sup></div>
              <div className="answer-option selected"><span className="radio" /> 4 m/s<sup>2</sup><span className="option-check">✓</span></div>
              <div className="answer-option"><span className="radio" /> 2 m/s<sup>2</sup></div>
              <div className="exam-footer"><span><i className="timer-dot" /> 02:41:18</span><span className="mini-next">Next question&nbsp; →</span></div>
            </div>
            <div className="floating-score"><span className="score-icon">↗</span><span><b>Keep getting better</b><small>One question at a time</small></span></div>
            <div className="art-caption"><span className="caption-line" /> BUILT FOR THE BIG DAY</div>
          </div>
          <div className="hero-bottom"><span>01 / 03</span><span className="bottom-line" /><span>PREPARE WITH CONFIDENCE</span><span className="scroll-cue">SCROLL TO EXPLORE&nbsp; ↓</span></div>
        </section>

        <section className="trust-strip" aria-label="Platform highlights"><div><strong>JEE Main + Advanced</strong><span>Exam-style practice</span></div><i /><div><strong>Built at IIT Roorkee</strong><span>By NSS JEE Cell</span></div><i /><div><strong>Practice on your time</strong><span>Learn at your own pace</span></div><i /><div><strong>Every attempt counts</strong><span>Review and improve</span></div></section>

        <section className="tests-section section-wrap" id="tests">
          <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR PREPARATION, YOUR PACE</div><h2>Make every practice<br /><em>session count.</em></h2></div><p>Get comfortable with the exam format, challenge your concepts, and find out where to focus next.</p></div>
          {session && <div className="published-tests-block">
            <div className="published-tests-heading"><div><h3>Published tests</h3><p>Tests released by the NSS JEE Cell are available here.</p></div><span>{publishedTests.length} available</span></div>
            {testsLoading && <p className="published-tests-message">Loading published tests…</p>}
            {testsError && <p className="published-tests-error" role="alert">{testsError}</p>}
            {!testsLoading && !testsError && publishedTests.length === 0 && <p className="published-tests-message">No tests are published yet. Check back after the administrator releases a test.</p>}
            <div className="published-tests-grid">{publishedTests.map((test) => <article className="published-test-card" key={test.id}>
              <span className="test-tag">{test.exam_type}</span><span className="published-test-status">PUBLISHED</span>
              <h3>{test.name}</h3><p>{test.question_count} questions · {test.total_marks} marks</p>
              <div className="test-card-meta"><span>◷ &nbsp;{test.duration_minutes} minutes</span></div>
              <button type="button" className="test-link test-launch-link" disabled={launchingTestId === test.id} onClick={() => launchPublishedTest(test)}>{launchingTestId === test.id ? 'Starting…' : 'Start test'} <Arrow /></button>
            </article>)}</div>
          </div>}
          {session && <section className="student-history-block">
            <div className="published-tests-heading"><div><h3>Your attempt history</h3><p>Your latest completed tests and performance.</p></div><span>{attemptHistory.length} recent attempts</span></div>
            {historyError && <p className="published-tests-error" role="alert">{historyError}</p>}
            {!historyError && attemptHistory.length === 0 && <p className="published-tests-message">Your completed tests will appear here.</p>}
            {attemptHistory.length > 0 && <div className="student-history-list">{attemptHistory.map((attempt) => <article key={attempt.attempt_id}>
              <div><b>{attempt.test_name}</b><span>{attempt.exam_type} · {new Date(attempt.submitted_at || attempt.started_at).toLocaleString()}</span></div>
              <div className="student-history-score"><strong>{attempt.score ?? '—'} / {attempt.total_marks}</strong><small>{attempt.correct_count ?? 0} correct · {attempt.incorrect_count ?? 0} incorrect · {attempt.unattempted_count ?? 0} unattempted</small><button type="button" onClick={() => openAttemptReview(attempt.attempt_id)}>Review answers</button></div>
            </article>)}</div>}
          </section>}
          {reviewAttempt && <div className="history-review-overlay"><section role="dialog" aria-modal="true" aria-labelledby="history-review-title"><header><div><h3 id="history-review-title">Attempt answer review</h3><p>Correct answers and explanations for this completed attempt.</p></div><button type="button" onClick={() => setReviewAttempt(null)} aria-label="Close review">×</button></header>{reviewLoading && <p>Loading review…</p>}{reviewError && <p className="published-tests-error" role="alert">{reviewError}</p>}{!reviewLoading && reviewData.map((question,i) => <article key={question.question_id}><b>Question {i+1} · {question.subject} · {question.is_correct ? 'Correct' : question.student_answer === null ? 'Unattempted' : 'Incorrect'}</b><p>{question.statement}</p><div>Your answer: {question.student_answer ?? 'Not attempted'} · Correct answer: {question.correct_answer}</div>{question.solution && <p>{question.solution}</p>}</article>)}</section></div>}
          {session && <section className="student-resources-block">
            <div className="published-tests-heading"><div><h3>Chapter-wise study resources</h3><p>Resources shared by the NSS JEE Cell.</p></div><span>{studyResources.length} resources</span></div>
            {resourcesError && <p className="published-tests-error" role="alert">{resourcesError}</p>}
            {!resourcesError && studyResources.length === 0 && <p className="published-tests-message">No study resources have been published yet.</p>}
            {studyResources.length > 0 && <div className="student-resource-grid">{studyResources.map((resource) => <article key={resource.id}>
              <span>{resource.subject}</span><b>{resource.chapter}</b><a href={resource.url} target="_blank" rel="noreferrer">{resource.title} ↗</a>
            </article>)}</div>}
          </section>}
          {!session && <p className="published-tests-message sign-in-tests-message">Sign in to see tests published by the NSS JEE Cell. <button type="button" onClick={() => setAuthMode('login')}>Log in</button> or <button type="button" onClick={() => setAuthMode('signup')}>create an account</button>.</p>}
          <div className="test-library-grid">{tests.map((test, index) => <article className="test-card" key={test.id}>
            <div className="test-card-top"><span className="test-tag">{test.category}</span><span className={test.kind === 'mock' ? 'status' : 'status status-live'}><i />{test.kind === 'mock' ? 'NSS mock' : 'Previous year'}</span></div>
            <div className="test-number">{String(index + 1).padStart(2, '0')}</div><h3>{test.title}</h3><p>{test.detail}</p>
            <div className="test-card-meta"><span>◷ &nbsp;{test.duration}</span><span>▤ &nbsp;{test.questions}</span></div>
            {test.source === 'advanced' ? <a className="test-link" href="https://jeeadv.ac.in/archive.html" target="_blank" rel="noreferrer">Open official paper archive <Arrow diagonal /></a>
              : test.source === 'main' ? <a className="test-link" href="https://www.nta.gov.in/exams/jee/" target="_blank" rel="noreferrer">Open NTA JEE resources <Arrow diagonal /></a>
              : test.source === 'local' ? <button type="button" className="test-link test-launch-link" onClick={() => setExamOpen(true)}>Preview available questions <Arrow /></button>
              : <span className="test-link test-link-muted">{test.status}</span>}
          </article>)}</div>
          <p className="test-note"><span>✳</span> Real papers link to their exam authority's archive. NSS-created mocks will be clearly labelled and published only after question and answer verification.</p>
        </section>

        <section className="how-section" id="how-it-works"><div className="section-wrap how-inner">
          <div className="how-intro"><div className="eyebrow eyebrow-light"><span className="eyebrow-line" /> A BETTER WAY TO PRACTICE</div><h2>Know the format.<br /><em>Trust your prep.</em></h2><p>Our test experience is designed to feel familiar, so you can spend less time figuring out the interface and more time solving.</p><a className="button button-light" href="#tests">Find your first test <Arrow /></a></div>
          <div className="steps-list"><article><span className="step-index">01</span><div><h3>Choose a test</h3><p>Pick a JEE Main or Advanced style paper that fits your preparation.</p></div><span className="step-symbol">⌕</span></article><article><span className="step-index">02</span><div><h3>Attempt at your pace</h3><p>Navigate questions, mark for review, and track your time as you go.</p></div><span className="step-symbol">◷</span></article><article><span className="step-index">03</span><div><h3>Review and improve</h3><p>See your result and use every attempt to guide what you study next.</p></div><span className="step-symbol">↗</span></article></div>
        </div></section>

        <section className="mentorship-section section-wrap" id="mentorship">
          <div className="mentor-icon">✳</div>
          <div><div className="eyebrow"><span className="eyebrow-line" /> YOU DON'T HAVE TO FIGURE IT OUT ALONE</div><h2>Guidance from someone<br />who's <em>been there.</em></h2><p>Send an enquiry to the NSS JEE Cell team. Share a few details and the team can follow up with you.</p></div>
          <form className="mentorship-form" onSubmit={submitMentorship}>
            <label>Full name<input required maxLength="120" value={mentorshipForm.full_name} onChange={(e)=>setMentorshipForm({...mentorshipForm,full_name:e.target.value})} /></label>
            <label>Email address<input required type="email" maxLength="254" value={mentorshipForm.email} onChange={(e)=>setMentorshipForm({...mentorshipForm,email:e.target.value})} /></label>
            <label>Phone (optional)<input type="tel" maxLength="24" value={mentorshipForm.phone} onChange={(e)=>setMentorshipForm({...mentorshipForm,phone:e.target.value})} /></label>
            <label>Current class<select value={mentorshipForm.class_level} onChange={(e)=>setMentorshipForm({...mentorshipForm,class_level:e.target.value})}><option>Class 11</option><option>Class 12</option><option>Dropper</option><option>Other</option></select></label>
            <label className="mentorship-message-field">What guidance do you need? (optional)<textarea rows="3" maxLength="1200" value={mentorshipForm.message} onChange={(e)=>setMentorshipForm({...mentorshipForm,message:e.target.value})} /></label>
            <div className="mentorship-form-footer"><button className="button button-outline" type="submit" disabled={mentorshipSaving}>{mentorshipSaving?'Submitting…':'Submit enquiry'}</button>{mentorshipNotice && <p role="status">{mentorshipNotice}</p>}</div>
          </form>
        </section>

        <section className="about-section" id="about"><div className="section-wrap about-inner"><div><div className="eyebrow"><span className="eyebrow-line" /> ABOUT NSS JEE CELL</div><h2>Students helping<br /><em>students move forward.</em></h2></div><div className="about-copy"><p>NSS JEE Cell, IIT Roorkee works to make quality JEE preparation more accessible. This platform is a student-led effort to bring structured practice and useful guidance to aspirants.</p><a className="text-link" href="mailto:nssjeecell@iitr.ac.in">Get in touch <Arrow /></a></div></div></section>
      </main>

      {showStartInstructions && pendingTest && <div className="start-test-overlay"><section className="start-test-dialog" role="dialog" aria-modal="true" aria-labelledby="start-test-title">
        <button type="button" className="start-test-close" onClick={() => { setShowStartInstructions(false); setPendingTest(null) }} aria-label="Close instructions">×</button>
        <span className="start-test-kicker">BEFORE YOU BEGIN</span><h2 id="start-test-title">{pendingTest.name}</h2>
        <p className="start-test-description">{pendingTest.exam_type} · {pendingTest.duration_minutes} minutes · {pendingTest.question_count} questions · {pendingTest.total_marks} marks</p>
        <ul><li>The timer starts only after you press <b>Begin test</b>.</li><li>The timer cannot be paused. If you leave or refresh, your attempt can be resumed with the remaining time.</li><li>Your responses are saved as you answer. Use <b>Save &amp; Next</b> to move forward.</li><li>Use <b>Mark for Review</b> to revisit a question before submitting.</li><li>After submission, your score and answer review will be available in your attempt history.</li></ul>
        <label className="start-test-ack"><input type="checkbox" checked={startInstructionsAccepted} onChange={(event) => setStartInstructionsAccepted(event.target.checked)}/> I have read the instructions and am ready to begin.</label>
        <div className="start-test-actions"><button type="button" onClick={() => { setShowStartInstructions(false); setPendingTest(null) }}>Not now</button><button type="button" disabled={!startInstructionsAccepted || launchingTestId !== null} onClick={confirmStartPublishedTest}>{launchingTestId ? 'Starting…' : 'Begin test'}</button></div>
      </section></div>}
      {authMode && <Auth initialMode={authMode} onClose={() => setAuthMode(null)} />}
      <footer className="footer"><div className="section-wrap footer-inner"><a className="brand brand-footer" href="#home"><span className="brand-mark"><span>N</span></span><span className="brand-copy"><strong>NSS JEE CELL</strong><small>IIT ROORKEE</small></span></a><span className="footer-note">A student-led initiative for JEE aspirants.</span><div className="footer-links"><a href="#tests">Test series</a><a href="#mentorship">Mentorship</a><a href="#about">About</a></div><span className="copyright">© {currentYear} NSS JEE Cell</span></div></footer>
    </div>
  )
}

export default App
