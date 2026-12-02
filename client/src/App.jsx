import { useEffect, useState } from 'react';
import { listCourses, saveCourse, deleteCourse } from './api/courses.js';
import { listTasks, saveTask, deleteTask } from './api/tasks.js';
import { filterTasks } from './lib/tasks.js';
import { useLocalDay } from './lib/useLocalDay.js';
import Navigation from './components/Navigation.jsx';
import Dashboard from './components/Dashboard.jsx';
import CourseForm from './components/CourseForm.jsx';
import CourseList from './components/CourseList.jsx';
import TaskForm from './components/TaskForm.jsx';
import TaskList from './components/TaskList.jsx';
import FilterBar from './components/FilterBar.jsx';
import './styles.css';
function currentView() {
  const name = window.location.hash.slice(1).toLowerCase();
  return name === 'courses' ? 'Courses' : name === 'tasks' ? 'Tasks' : 'Dashboard';
}
export default function App() {
  const [view, setView] = useState(currentView);
  const [courses, setCourses] = useState([]), [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true), [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0), [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(''), [notice, setNotice] = useState('');
  const [courseErrors, setCourseErrors] = useState({}), [taskErrors, setTaskErrors] = useState({});
  const [editingCourse, setEditingCourse] = useState(null), [courseKey, setCourseKey] = useState(0);
  const [taskForm, setTaskForm] = useState(null);
  const [filters, setFilters] = useState({ q: '', courseId: '', state: 'All' });
  const today = useLocalDay();
  useEffect(() => { const change = () => setView(currentView()); window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change); }, []);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([listCourses(controller.signal), listTasks(controller.signal)])
      .then(([newCourses, newTasks]) => { if (!controller.signal.aborted) { setCourses(newCourses); setTasks(newTasks); } })
      .catch((error) => { if (!controller.signal.aborted) setLoadError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);
  function refresh() { setLoading(true); setLoadError(''); setRevision((n) => n + 1); }
  function resetMessages() { setActionError(''); setNotice(''); }
  async function mutate(work, message, success, fieldErrors) {
    setBusy(true); resetMessages(); if (fieldErrors) fieldErrors({});
    try { await work(); success?.(); refresh(); setNotice(message); }
    catch (error) { setActionError(error.message); fieldErrors?.(error.details || {}); }
    finally { setBusy(false); }
  }
  function editTask(task) { resetMessages(); setTaskErrors({}); setTaskForm(task); }
  function removeTask(task) {
    if (!window.confirm(`Delete task “${task.title}”?`)) return;
    mutate(() => deleteTask(task.id), 'Task deleted.', () => { if (taskForm?.id === task.id) setTaskForm(null); });
  }
  function removeCourse(course) {
    if (!window.confirm(`Delete course “${course.code}”?`)) return;
    mutate(() => deleteCourse(course.id), 'Course deleted.', () => {
      if (editingCourse?.id === course.id) { setEditingCourse(null); setCourseKey((n) => n + 1); }
      setFilters((f) => f.courseId === String(course.id) ? { ...f, courseId: '' } : f);
    });
  }
  const disabled = busy || loading || Boolean(loadError);
  const actions = { busy: disabled, onEdit: editTask, onDelete: removeTask,
    onToggle: (task) => mutate(() => saveTask({ ...task, completed: !task.completed }, task.id), task.completed ? 'Task reopened.' : 'Task completed.', () => { if (taskForm?.id === task.id) setTaskForm(null); }) };
  return <><a className="skip-link" href="#content" onClick={(event) => { event.preventDefault(); document.getElementById('content').focus(); }}>Skip to content</a><header className="app-header"><div className="header-inner"><a href="#dashboard" className="brand" aria-label="StudyTrack dashboard"><span className="brand-mark" aria-hidden="true">✓</span>StudyTrack</a><Navigation view={view} /><span className="student-name">Özcan Öztürk</span></div></header>
    <main id="content" tabIndex={-1}><div className="page-heading"><div><p className="eyebrow">Your semester, a little clearer</p><h1>{view}</h1><p className="page-subtitle">{view === 'Dashboard' ? 'See what is next and keep your progress in sight.' : view === 'Courses' ? 'Keep your courses and their tasks together.' : 'Plan the work. Take it one task at a time.'}</p></div>
      <button className="primary" disabled={disabled} onClick={() => editTask({})}>Add task</button></div>
      {actionError && <p role="alert" className="message error">{actionError}</p>}{notice && <p role="status" className="message success">{notice}</p>}
      {taskForm && <TaskForm key={taskForm.id || 'new'} task={taskForm.id ? taskForm : null} courses={courses} busy={disabled} errors={taskErrors}
        onCancel={() => { setTaskForm(null); setTaskErrors({}); resetMessages(); }} onSave={(values) => mutate(() => saveTask(values, taskForm.id), 'Task saved.', () => setTaskForm(null), setTaskErrors)} />}
      {loading ? <p className="message" role="status">Loading your courses and tasks…</p> : loadError ? <section role="alert" className="message error"><p>{loadError}</p><button onClick={refresh}>Retry</button></section> : <>
        {view === 'Dashboard' && <Dashboard tasks={tasks} today={today} {...actions} />}
        {view === 'Courses' && <div className="courses-layout"><CourseForm key={`${editingCourse?.id || 'new'}-${courseKey}`} course={editingCourse} busy={disabled} errors={courseErrors}
          onCancel={() => { setEditingCourse(null); setCourseErrors({}); resetMessages(); }} onSave={(values) => mutate(() => saveCourse(values, editingCourse?.id), 'Course saved.', () => { setEditingCourse(null); setCourseKey((n) => n + 1); }, setCourseErrors)} />
          <section className="panel"><h2>Your courses</h2><CourseList courses={courses} tasks={tasks} busy={disabled} onDelete={removeCourse} onEdit={(course) => { setEditingCourse(course); setCourseErrors({}); resetMessages(); }} /></section></div>}
        {view === 'Tasks' && <section className="panel"><FilterBar filters={filters} courses={courses} onChange={setFilters} /><p className="hint">{filterTasks(tasks, filters, today).length} of {tasks.length} tasks · Pending includes overdue tasks.</p><TaskList tasks={filterTasks(tasks, filters, today)} today={today} {...actions} /></section>}
      </>}
    </main><footer>StudyTrack · Course and Task Tracker · 230408011</footer></>;
}
