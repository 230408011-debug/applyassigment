import { useState } from 'react';
import Field from './Field.jsx';
import { localDay } from '../lib/tasks.js';
export default function TaskForm({ task, courses, busy, errors, onSave, onCancel }) {
  const [values, setValues] = useState(task || { title: '', courseId: '', dueDate: localDay(), priority: 'Normal', description: '', completed: false });
  const change = (key, value) => setValues((current) => ({ ...current, [key]: value }));
  const access = (key) => ({ 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `task-${key}-error` : undefined });
  return <section className="panel task-form" aria-labelledby="task-form-title"><h2 id="task-form-title">{task ? 'Edit task' : 'Add a task'}</h2>
    {!courses.length && <p>Add a course from <a href="#courses">Courses</a> before saving a task.</p>}
    <form aria-label="Task form" onSubmit={(e) => { e.preventDefault(); onSave({ ...values, courseId: Number(values.courseId) }); }}><fieldset disabled={busy}>
      <Field name="task-title" label="Task title" error={errors.title}><input id="task-title" value={values.title} onChange={(e) => change('title', e.target.value)} required maxLength={120} {...access('title')} /></Field>
      <div className="form-grid">
        <Field name="task-courseId" label="Course" error={errors.courseId}><select id="task-courseId" value={values.courseId} onChange={(e) => change('courseId', e.target.value)} required {...access('courseId')}><option value="">Choose a course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.code} · {course.title}</option>)}</select></Field>
        <Field name="task-dueDate" label="Due date" error={errors.dueDate}><input id="task-dueDate" type="date" min="1000-01-01" max="9999-12-31" required value={values.dueDate} onChange={(e) => change('dueDate', e.target.value)} {...access('dueDate')} /></Field>
        <Field name="task-priority" label="Priority" error={errors.priority}><select id="task-priority" value={values.priority} onChange={(e) => change('priority', e.target.value)} {...access('priority')}>{['Low', 'Normal', 'High'].map((v) => <option key={v}>{v}</option>)}</select></Field>
      </div>
      <Field name="task-description" label="Description (optional)" error={errors.description}><textarea id="task-description" rows={3} value={values.description} maxLength={2000} onChange={(e) => change('description', e.target.value)} {...access('description')} /></Field>
      <p className="hint">Title, course, due date and priority are required.</p>
      <div className="actions"><button type="submit" className="primary" disabled={!courses.length}>{busy ? 'Saving…' : 'Save task'}</button><button type="button" onClick={onCancel}>Cancel</button></div>
    </fieldset></form></section>;
}
