import { useEffect, useMemo, useState } from 'react'
import './Admin.css'
import { isSupabaseConfigured, supabase } from './lib/supabase'

const QUESTION_KEY = 'nss-jee-questions-v1'
const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] } }
const blank = { subject: 'Physics', chapter: '', topic: '', difficulty: 'Medium', type: 'MCQ', statement: '', options: ['', '', '', ''], correctAnswer: 'A', marks: 4, negativeMarks: 1, solution: '', imageUrl: '' }

function parseCSV(text) {
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i], next = text[i + 1]
    if (ch === '"' && quoted && next === '"') { cell += '"'; i += 1 }
    else if (ch === '"') quoted = !quoted
    else if (ch === ',' && !quoted) { row.push(cell); cell = '' }
    else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && next === '\n') i += 1
      row.push(cell); if (row.some((v) => v.trim())) rows.push(row)
      row = []; cell = ''
    } else cell += ch
  }
  row.push(cell); if (row.some((v) => v.trim())) rows.push(row)
  return rows
}
const csvCell = (value) => '"' + String(value ?? '').replace(/"/g, '""') + '"'
const download = (name, content, type = 'text/csv;charset=utf-8') => {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click()
  URL.revokeObjectURL(url)
}
const headers = ['subject','chapter','topic','difficulty','type','statement','optionA','optionB','optionC','optionD','correctAnswer','marks','negativeMarks','solution','imageUrl']

function Admin({ onExit }) {
  const [access, setAccess] = useState('checking')
  const [accessMessage, setAccessMessage] = useState('')
  useEffect(() => {
    let active = true
    const verifyAdmin = async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (active) { setAccess('denied'); setAccessMessage('Supabase is not configured. Check .env.local and restart Vite.') }
        return
      }
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) {
        if (active) { setAccess('denied'); setAccessMessage('Please log in with your administrator account first.') }
        return
      }
      const { data: profile, error: profileError } = await supabase.from('profiles').select('role').eq('id', userData.user.id).maybeSingle()
      if (!active) return
      if (profileError) {
        setAccess('denied')
        setAccessMessage('Could not verify your role. Confirm the Supabase database migration has been applied.')
      } else if (profile?.role !== 'admin') {
        setAccess('denied')
        setAccessMessage('This account has the student role. A project owner must explicitly assign the admin role in Supabase.')
      } else setAccess('allowed')
    }
    verifyAdmin()
    return () => { active = false }
  }, [])
  const [tab, setTab] = useState('questions')
  const [questions, setQuestions] = useState(() => read(QUESTION_KEY))
  const [tests, setTests] = useState([])
  const [resources, setResources] = useState([])
  const [mentorshipRequests, setMentorshipRequests] = useState([])
  const [form, setForm] = useState(blank)
  const [testForm, setTestForm] = useState({ name: '', examType: 'JEE Main', duration: 180, questionCount: 75, marks: 300 })
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([])
  const selectedQuestionMarks = useMemo(() => questions.filter((question) => selectedQuestionIds.includes(question.id)).reduce((sum, question) => sum + Number(question.marks || 0), 0), [questions, selectedQuestionIds])
  const [testSaving, setTestSaving] = useState(false)
  const [resourceForm, setResourceForm] = useState({ subject: 'Physics', chapter: '', title: '', url: '', isPublished: true })
  const [editingTestId, setEditingTestId] = useState(null)
  const [resourceSaving, setResourceSaving] = useState(false)
  const [editingResourceId, setEditingResourceId] = useState(null)
  const [notice, setNotice] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [search, setSearch] = useState('')
  const [databaseLoading, setDatabaseLoading] = useState(false)
  const [databaseError, setDatabaseError] = useState('')

  useEffect(() => {
    if (access !== 'allowed') return
    let active = true
    const loadTests = async () => {
      const { data, error } = await supabase.rpc('admin_list_tests_with_attempts')
      if (!active) return
      if (error) setDatabaseError('Could not load shared tests: ' + error.message + '. Apply migrations 0003 and 0010 in Supabase SQL Editor.')
      else setTests(data || [])
    }
    loadTests()
    return () => { active = false }
  }, [access])

  useEffect(() => {
    if (access !== 'allowed') return
    let active = true
    const loadResources = async () => {
      const { data, error } = await supabase.rpc('admin_list_resources')
      if (!active) return
      if (error) setDatabaseError('Could not load shared resources: ' + error.message + '. Apply migration 0007_admin_lifecycle_and_shared_resources.sql.')
      else setResources(data || [])
    }
    loadResources()
    return () => { active = false }
  }, [access])
  useEffect(() => {
    if (access !== 'allowed' || tab !== 'mentorship') return
    let active = true
    const loadRequests = async () => {
      const { data, error } = await supabase.from('mentorship_registrations')
        .select('id,full_name,email,phone,class_level,message,created_at')
        .order('created_at', { ascending: false })
      if (!active) return
      if (error) setDatabaseError('Could not load mentorship enquiries: ' + error.message)
      else setMentorshipRequests(data || [])
    }
    loadRequests()
    return () => { active = false }
  }, [access, tab])
  useEffect(() => {
    if (access !== 'allowed') return
    let active = true
    const loadQuestionBank = async () => {
      setDatabaseLoading(true)
      setDatabaseError('')
      const { data, error } = await supabase.rpc('admin_list_questions')
      if (!active) return
      if (error) {
        setDatabaseError('Could not load the shared question bank: ' + error.message + '. Apply migration 0002_admin_question_functions.sql in Supabase SQL Editor.')
      } else {
        setQuestions((data || []).map((q) => ({ id: q.id, subject: q.subject, chapter: q.chapter, topic: q.topic || '', difficulty: q.difficulty, type: q.type, statement: q.statement, options: Array.isArray(q.options) ? q.options : [], correctAnswer: q.correct_answer || '', marks: Number(q.marks), negativeMarks: Number(q.negative_marks), solution: q.solution || '', imageUrl: q.image_url || '', createdAt: q.created_at })))
      }
      setDatabaseLoading(false)
    }
    loadQuestionBank()
    return () => { active = false }
  }, [access])
  const filtered = useMemo(() => questions.filter((q) => [q.statement, q.subject, q.chapter, q.topic].join(' ').toLowerCase().includes(search.toLowerCase())), [questions, search])
  const questionPayload = (q) => ({ subject: q.subject, chapter: q.chapter, topic: q.topic || '', difficulty: q.difficulty, type: q.type, statement: q.statement, options: q.options || [], correctAnswer: q.correctAnswer, marks: q.marks, negativeMarks: q.negativeMarks, solution: q.solution || '', imageUrl: q.imageUrl || '' })
  const persistQuestions = async (next) => {
    setDatabaseError('')
    const previousById = new Map(questions.map((q) => [q.id, q]))
    const nextIds = new Set(next.map((q) => q.id))
    for (const q of next) {
      const previous = previousById.get(q.id)
      if (previous && JSON.stringify(questionPayload(previous)) === JSON.stringify(questionPayload(q))) continue
      const { error } = await supabase.rpc('admin_save_question', { p_question_id: previous ? q.id : null, p_payload: questionPayload(q) })
      if (error) { setDatabaseError(error.message); return false }
    }
    for (const q of questions) {
      if (!nextIds.has(q.id)) {
        const { error } = await supabase.rpc('admin_delete_question', { p_question_id: q.id })
        if (error) { setDatabaseError(error.message); return false }
      }
    }
    const { data, error } = await supabase.rpc('admin_list_questions')
    if (error) { setDatabaseError(error.message); return false }
    setQuestions((data || []).map((q) => ({ id: q.id, subject: q.subject, chapter: q.chapter, topic: q.topic || '', difficulty: q.difficulty, type: q.type, statement: q.statement, options: Array.isArray(q.options) ? q.options : [], correctAnswer: q.correct_answer || '', marks: Number(q.marks), negativeMarks: Number(q.negative_marks), solution: q.solution || '', imageUrl: q.image_url || '', createdAt: q.created_at })))
    return true
  }
  const update = (field, value) => setForm((old) => ({ ...old, [field]: value }))
  const saveQuestion = async (event) => {
    event.preventDefault()
    if (!form.statement.trim() || !form.chapter.trim()) { setNotice('Question statement and chapter are required.'); return }
    if (!['MCQ', 'Numerical'].includes(form.type)) { setNotice('Choose a supported question type.'); return }
    if (form.type === 'MCQ' && (!form.options.every((v) => v.trim()) || !['A','B','C','D'].includes(form.correctAnswer))) { setNotice('Add all four options and select the correct option.'); return }
    if (form.type === 'Numerical' && !String(form.correctAnswer).trim()) { setNotice('Enter the verified numerical answer.'); return }
    if (!(Number(form.marks) > 0) || !(Number(form.negativeMarks) >= 0)) { setNotice('Marks must be positive and negative marks cannot be below zero.'); return }
    if (form.imageUrl.trim()) { try { const image = new URL(form.imageUrl); if (!['http:', 'https:'].includes(image.protocol)) throw new Error(); } catch { setNotice('Image URL must be a valid HTTP or HTTPS URL.'); return } }
    const nextQuestion = { ...form, id: editingId || (crypto.randomUUID?.() ?? String(Date.now())), createdAt: new Date().toISOString() }
    const saved = await persistQuestions(editingId ? questions.map((q) => q.id === editingId ? nextQuestion : q) : [...questions, nextQuestion])
    if (!saved) return
    setForm(blank); setEditingId(null); setNotice(editingId ? 'Question updated in the shared database.' : 'Question saved to the shared database.')
  }
  const editQuestion = (q) => { setForm({ ...blank, ...q }); setEditingId(q.id); setTab('questions'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const removeQuestion = async (id) => { if (window.confirm('Delete this question?')) { const saved = await persistQuestions(questions.filter((q) => q.id !== id)); if (saved) setNotice('Question deleted from the shared database.') } }
  const importCSV = async (event) => {
    const file = event.target.files?.[0]; if (!file) return
    const rows = parseCSV(await file.text())
    const names = rows.shift()?.map((v) => v.trim()) || []
    const index = Object.fromEntries(names.map((name, i) => [name, i]))
    const required = ['subject','chapter','type','statement','correctAnswer']
    if (!required.every((name) => index[name] !== undefined)) { setNotice('CSV headers are missing. Download the template and use its column names.'); event.target.value = ''; return }
    const imported = rows.map((r) => {
      const get = (name, fallback = '') => r[index[name]] ?? fallback
      return { ...blank, subject: get('subject','Physics'), chapter: get('chapter'), topic: get('topic'), difficulty: get('difficulty','Medium'), type: ['mcq','numerical'].includes(get('type','MCQ').trim().toLowerCase()) ? (get('type','MCQ').trim().toLowerCase() === 'numerical' ? 'Numerical' : 'MCQ') : 'Invalid', statement: get('statement'), options: ['A','B','C','D'].map((letter) => get('option'+letter)), correctAnswer: get('correctAnswer','A').toUpperCase(), marks: Number(get('marks',4)), negativeMarks: Number(get('negativeMarks',1)), solution: get('solution'), imageUrl: get('imageUrl'), id: crypto.randomUUID?.() ?? String(Date.now()+Math.random()) }
    }).filter((q) => q.statement.trim() && q.chapter.trim() && q.correctAnswer.trim() && Number.isFinite(q.marks) && q.marks > 0 && Number.isFinite(q.negativeMarks) && q.negativeMarks >= 0 && (q.type === 'Numerical' || (q.type === 'MCQ' && q.options.every((option) => option.trim()) && ['A','B','C','D'].includes(q.correctAnswer))))
    if (!imported.length) { setNotice('No valid questions were found. Check question text, chapter, type, options, answer and marks.'); event.target.value = ''; return }
    const saved = await persistQuestions([...questions, ...imported])
    if (saved) setNotice(`Imported ${imported.length} valid questions. Verify every answer before publishing.`)
    event.target.value = ''
  }
  const exportQuestions = () => download('nss-jee-question-bank.csv', [headers, ...questions.map((q) => [q.subject,q.chapter,q.topic,q.difficulty,q.type,q.statement,...q.options,q.correctAnswer,q.marks,q.negativeMarks,q.solution,q.imageUrl])].map((r) => r.map(csvCell).join(',')).join('\n'))
  const saveTest = async (event, status = 'draft') => {
    event.preventDefault()
    if (!testForm.name.trim()) { setNotice('Enter a test name.'); return }
    if (!selectedQuestionIds.length) { setNotice('Select at least one question.'); return }
    if (!(selectedQuestionMarks > 0) || !Number.isInteger(selectedQuestionMarks)) { setNotice('The selected questions must have a positive whole-number total for this test.'); return }
    setTestSaving(true)
    setNotice('')
    const { error } = await supabase.rpc('admin_save_test', {
      p_test_id: editingTestId,
      p_payload: { name: testForm.name.trim(), examType: testForm.examType, duration: testForm.duration, marks: selectedQuestionMarks, status },
      p_question_ids: selectedQuestionIds
    })
    if (error) {
      setDatabaseError(error.message + '. Apply migration 0003_test_delivery_functions.sql.')
      setTestSaving(false)
      return
    }
    const { data, error: listError } = await supabase.rpc('admin_list_tests_with_attempts')
    if (listError) setDatabaseError(listError.message)
    else setTests(data || [])
    setTestForm({ name: '', examType: 'JEE Main', duration: 180, questionCount: 75, marks: 300 })
    setSelectedQuestionIds([])
    setEditingTestId(null)
    setNotice(status === 'published' ? 'Test published. Signed-in students can now find it in the published test catalogue.' : 'Test draft saved to the shared database.')
    setTestSaving(false)
  }
  const addResource = async (event) => {
    event.preventDefault()
    try {
      const parsed = new URL(resourceForm.url)
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol')
    } catch { setNotice('Enter a valid HTTP or HTTPS resource URL.'); return }
    setResourceSaving(true)
    const { error } = await supabase.rpc('admin_save_resource', {
      p_resource_id: editingResourceId,
      p_payload: { ...resourceForm, isPublished: resourceForm.isPublished }
    })
    if (error) setDatabaseError(error.message)
    else {
      const { data, error: listError } = await supabase.rpc('admin_list_resources')
      if (listError) setDatabaseError(listError.message)
      else { setResources(data || []); setResourceForm({ subject: 'Physics', chapter: '', title: '', url: '', isPublished: true }); setEditingResourceId(null); setNotice('Resource saved to the shared database.') }
    }
    setResourceSaving(false)
  }
  const editResource = (resource) => { setEditingResourceId(resource.id); setResourceForm({ subject: resource.subject, chapter: resource.chapter, title: resource.title, url: resource.url, isPublished: resource.is_published }); setNotice('Editing shared resource. Save changes when ready.') }
  const setResourceVisibility = async (resource) => {
    const { error } = await supabase.rpc('admin_save_resource', { p_resource_id: resource.id, p_payload: { subject: resource.subject, chapter: resource.chapter, title: resource.title, url: resource.url, isPublished: !resource.is_published } })
    if (error) setDatabaseError(error.message)
    else setResources((old) => old.map((item) => item.id === resource.id ? { ...item, is_published: !resource.is_published } : item))
  }
  const removeResource = async (id) => {
    if (!window.confirm('Remove this shared resource?')) return
    const { error } = await supabase.rpc('admin_delete_resource', { p_resource_id: id })
    if (error) setDatabaseError(error.message)
    else setResources((old) => old.filter((resource) => resource.id !== id))
  }
  const editTest = async (id) => {
    setTestSaving(true)
    const { data, error } = await supabase.rpc('admin_get_test_for_edit', { p_test_id: id })
    const row = Array.isArray(data) ? data[0] : data
    if (error) setDatabaseError(error.message)
    else if (!row) setNotice('Test not found.')
    else if (Number(row.attempt_count) > 0) setNotice('This test already has student attempts. Its questions and settings are locked; close it instead.')
    else {
      setEditingTestId(row.id)
      setTestForm({ name: row.name, examType: row.exam_type, duration: row.duration_minutes, questionCount: row.question_ids.length, marks: row.total_marks })
      setSelectedQuestionIds(row.question_ids || [])
      setNotice('Editing test draft. Save changes or publish when ready.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    setTestSaving(false)
  }
  const changeTestStatus = async (id, status) => {
    const { error } = await supabase.rpc('admin_set_test_status', { p_test_id: id, p_status: status })
    if (error) setDatabaseError(error.message)
    else {
      const { data, error: listError } = await supabase.rpc('admin_list_tests_with_attempts')
      if (listError) setDatabaseError(listError.message)
      else { setTests(data || []); setNotice('Test status updated.') }
    }
  }
  const deleteTest = async (id) => {
    if (!window.confirm('Permanently delete this test? Tests with student attempts cannot be deleted.')) return
    const { error } = await supabase.rpc('admin_delete_test', { p_test_id: id })
    if (error) setDatabaseError(error.message)
    else { setTests((old) => old.filter((test) => test.id !== id)); setNotice('Test deleted.') }
  }
  const exportTemplate = () => download('nss-jee-question-template.csv', [headers].map((r) => r.map(csvCell).join(',')).join('\n'))
  if (access === 'checking') return <div className="admin-page"><section className="admin-panel"><h2>Verifying administrator access...</h2><p>Please wait while permissions are checked.</p></section></div>
  if (access !== 'allowed') return <div className="admin-page"><header className="admin-header"><div><span className="admin-kicker">NSS JEE CELL · MANAGEMENT</span><h1>Admin workspace</h1><p>Restricted to approved administrators.</p></div><button className="admin-back" onClick={onExit}>← Back to website</button></header><section className="admin-panel"><h2>Access not granted</h2><p>{accessMessage}</p><p>Signing in alone does not grant administrator privileges.</p></section></div>
  return <div className="admin-page">
    <header className="admin-header"><div><span className="admin-kicker">NSS JEE CELL · MANAGEMENT</span><h1>Admin workspace</h1><p>Manage the question bank, test drafts and chapter resources.</p></div><button className="admin-back" onClick={onExit}>← Back to website</button></header>
    <div className="admin-warning"><b>Database status:</b> the question bank and test records use Supabase shared storage. Chapter resources are shared through Supabase. Published tests are now available to signed-in students through the student catalogue.</div>{databaseLoading && <div className="admin-notice">Loading shared question bank…</div>}{databaseError && <div className="admin-notice" role="alert">{databaseError}</div>}
    <nav className="admin-tabs">{[['questions','Question bank'],['tests','Test builder'],['resources','Chapter resources'],['mentorship','Mentorship enquiries']].map(([id,label]) => <button key={id} className={tab===id?'active':''} onClick={() => { setTab(id); setNotice('') }}>{label}</button>)}</nav>
    {notice && <div className="admin-notice" role="status">{notice}</div>}
    {tab === 'questions' && <section className="admin-panel">
      <div className="admin-panel-heading"><div><h2>{editingId ? 'Edit question' : 'Create a question'}</h2><p>Add a question with its answer, marking scheme and optional image URL.</p></div><div className="admin-tools"><button onClick={exportTemplate}>Download CSV template</button><button onClick={exportQuestions}>Export questions CSV</button><label className="admin-upload">Import CSV<input type="file" accept=".csv,text/csv" onChange={importCSV} /></label></div></div>
      <form className="admin-form" onSubmit={saveQuestion}>
        <label>Subject<select value={form.subject} onChange={(e)=>update('subject',e.target.value)}><option>Physics</option><option>Chemistry</option><option>Mathematics</option></select></label>
        <label>Chapter<input value={form.chapter} onChange={(e)=>update('chapter',e.target.value)} placeholder="e.g. Kinematics" required /></label>
        <label>Topic<input value={form.topic} onChange={(e)=>update('topic',e.target.value)} placeholder="Optional topic" /></label>
        <label>Difficulty<select value={form.difficulty} onChange={(e)=>update('difficulty',e.target.value)}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
        <label>Question type<select value={form.type} onChange={(e)=>update('type',e.target.value)}><option>MCQ</option><option>Numerical</option></select></label>
        <label className="wide">Question statement<textarea value={form.statement} onChange={(e)=>update('statement',e.target.value)} required rows="4" placeholder="Enter the complete question..." /></label>
        {form.type === 'MCQ' && <div className="admin-options wide">{form.options.map((option,i)=><label key={i}>Option {String.fromCharCode(65+i)}<input value={option} onChange={(e)=>update('options',form.options.map((v,j)=>j===i?e.target.value:v))} required /></label>)}</div>}
        <label>Correct answer{form.type==='MCQ'?<select value={form.correctAnswer} onChange={(e)=>update('correctAnswer',e.target.value)}>{['A','B','C','D'].map((v)=><option key={v}>{v}</option>)}</select>:<input value={form.correctAnswer} onChange={(e)=>update('correctAnswer',e.target.value)} placeholder="Exact numerical value" />}</label>
        <label>Marks<input type="number" value={form.marks} onChange={(e)=>update('marks',Number(e.target.value))} /></label>
        <label>Negative marks<input type="number" step="0.25" value={form.negativeMarks} onChange={(e)=>update('negativeMarks',Number(e.target.value))} /></label>
        <label>Image URL (optional)<input value={form.imageUrl} onChange={(e)=>update('imageUrl',e.target.value)} placeholder="https://..." /></label>
        <label className="wide">Solution / explanation<textarea rows="3" value={form.solution} onChange={(e)=>update('solution',e.target.value)} /></label>
        <div className="admin-form-actions wide"><button className="admin-primary" type="submit">{editingId?'Update question':'Save question'}</button>{editingId&&<button type="button" onClick={()=>{setEditingId(null);setForm(blank)}}>Cancel edit</button>}</div>
      </form>
      <div className="admin-list-heading"><h3>Saved questions ({questions.length})</h3><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search questions..." /></div>
      <div className="admin-question-list">{filtered.map((q)=><article key={q.id}><div><span>{q.subject} · {q.chapter} · {q.difficulty}</span><b>{q.statement}</b><small>{q.type} · Answer: {q.correctAnswer} · +{q.marks} / −{q.negativeMarks}</small></div><div><button onClick={()=>editQuestion(q)}>Edit</button><button className="danger" onClick={()=>removeQuestion(q.id)}>Delete</button></div></article>)}</div>
    </section>}
    {tab === 'tests' && <section className="admin-panel"><div className="admin-panel-heading"><div><h2>{editingTestId ? 'Edit test' : 'Test builder'}</h2><p>Create, edit, publish, close or delete tests. Tests with student attempts are protected from content changes.</p></div><span className="admin-count">{questions.length} questions available</span></div>
      <form className="admin-form" onSubmit={(event)=>saveTest(event,'draft')}>
        <label className="wide">Test name<input required value={testForm.name} onChange={(e)=>setTestForm({...testForm,name:e.target.value})} placeholder="e.g. JEE Main Full Syllabus Test 01" /></label>
        <label>Exam type<select value={testForm.examType} onChange={(e)=>setTestForm({...testForm,examType:e.target.value})}><option>JEE Main</option><option>JEE Advanced</option></select></label>
        <label>Duration (minutes)<input type="number" min="1" value={testForm.duration} onChange={(e)=>setTestForm({...testForm,duration:Number(e.target.value)})}/></label>
        <label>Total marks (calculated)<input type="number" min="1" value={selectedQuestionMarks} readOnly aria-readonly="true"/></label>
        <div className="wide"><h3>Select questions ({selectedQuestionIds.length} selected)</h3><div className="admin-question-list">{questions.map((q)=><label key={q.id} className="admin-row"><input type="checkbox" checked={selectedQuestionIds.includes(q.id)} onChange={(e)=>setSelectedQuestionIds((old)=>e.target.checked?[...old,q.id]:old.filter((id)=>id!==q.id))}/><span><b>{q.subject} · {q.chapter}</b><small>{q.statement}</small><small>{q.marks} marks · −{q.negativeMarks} negative</small></span></label>)}</div></div>
        <div className="admin-form-actions wide"><button className="admin-primary" type="submit" disabled={testSaving}>{testSaving?'Saving…':editingTestId?'Update test draft':'Save test draft'}</button><button type="button" disabled={testSaving} onClick={(event)=>saveTest(event,'published')}>{editingTestId?'Update & publish':'Publish test'}</button>{editingTestId && <button type="button" disabled={testSaving} onClick={()=>{setEditingTestId(null);setTestForm({name:'',examType:'JEE Main',duration:180,questionCount:75,marks:300});setSelectedQuestionIds([])}}>Cancel edit</button>}</div>
      </form>
      <h3 className="admin-subheading">Saved tests ({tests.length})</h3>{tests.map((t)=><article className="admin-row admin-managed-row" key={t.id}><div><b>{t.name}</b><span>{t.exam_type} · {t.duration_minutes} min · {t.question_count} questions · {t.total_marks} marks · {t.attempt_count} attempts</span><span className="draft-pill">{t.status}</span></div><div className="admin-row-actions">{t.status !== 'published' && <button onClick={()=>changeTestStatus(t.id,'published')}>Publish</button>}{t.status === 'published' && <button onClick={()=>changeTestStatus(t.id,'closed')}>Close</button>}{t.status === 'closed' && <button onClick={()=>changeTestStatus(t.id,'draft')}>Reopen as draft</button>}<button onClick={()=>editTest(t.id)} disabled={Number(t.attempt_count)>0} title={Number(t.attempt_count)>0?'Tests with attempts are locked':'Edit test'}>Edit</button><button className="danger" onClick={()=>deleteTest(t.id)} disabled={Number(t.attempt_count)>0} title={Number(t.attempt_count)>0 ? "Tests with attempts cannot be deleted" : "Delete test"}>Delete</button></div></article>)}
      <p className="admin-footnote">Tests with student attempts cannot be deleted or have their content changed. Close them to stop new attempts while preserving results.</p>
    </section>}
    {tab === 'resources' && <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Chapter-wise resources</h2><p>Attach Drive, Docs, PDF or other study links to a subject and chapter.</p></div></div><form className="admin-form" onSubmit={addResource}><label>Subject<select value={resourceForm.subject} onChange={(e)=>setResourceForm({...resourceForm,subject:e.target.value})}><option>Physics</option><option>Chemistry</option><option>Mathematics</option></select></label><label>Chapter<input required value={resourceForm.chapter} onChange={(e)=>setResourceForm({...resourceForm,chapter:e.target.value})}/></label><label>Resource title<input required value={resourceForm.title} onChange={(e)=>setResourceForm({...resourceForm,title:e.target.value})}/></label><label>Resource URL<input type="url" required value={resourceForm.url} onChange={(e)=>setResourceForm({...resourceForm,url:e.target.value})}/></label><label className="admin-resource-publish"><input type="checkbox" checked={resourceForm.isPublished} onChange={(e)=>setResourceForm({...resourceForm,isPublished:e.target.checked})}/> Visible to students</label><div className="admin-form-actions wide"><button className="admin-primary" disabled={resourceSaving}>{resourceSaving?'Saving…':editingResourceId?'Update resource':'Add shared resource'}</button>{editingResourceId && <button type="button" onClick={()=>{setEditingResourceId(null);setResourceForm({subject:'Physics',chapter:'',title:'',url:'',isPublished:true})}}>Cancel edit</button>}</div></form><h3 className="admin-subheading">Shared resources ({resources.length})</h3>{resources.map((r)=><article className="admin-row" key={r.id}><div><b>{r.subject} · {r.chapter}</b><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a></div><div className="admin-row-actions"><button onClick={()=>editResource(r)}>Edit</button><button onClick={()=>setResourceVisibility(r)}>{r.is_published?'Unpublish':'Publish'}</button><button className="danger" onClick={()=>removeResource(r.id)}>Remove</button></div></article>)}</section>}
    {tab === 'mentorship' && <section className="admin-panel">
      <div className="admin-panel-heading"><div><h2>Mentorship enquiries</h2><p>Requests submitted through the public mentorship form.</p></div><span className="admin-count">{mentorshipRequests.length} enquiries</span></div>
      {mentorshipRequests.length === 0 && <p className="admin-footnote">No mentorship enquiries have been received yet.</p>}
      <div className="admin-mentorship-list">{mentorshipRequests.map((request)=><article className="admin-row" key={request.id}>
        <div><b>{request.full_name}</b><span>{request.email}{request.phone ? ' · '+request.phone : ''}</span><span>{request.class_level || 'Class not specified'} · {new Date(request.created_at).toLocaleString()}</span>{request.message && <p>{request.message}</p>}</div>
      </article>)}</div>
    </section>}
    <footer className="admin-footer">NSS JEE Cell · Question bank, tests and resources: Supabase shared database</footer>
  </div>
}
export default Admin
