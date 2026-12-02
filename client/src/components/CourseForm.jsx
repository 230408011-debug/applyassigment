import { useState } from 'react';
import Field from './Field.jsx';
export default function CourseForm({ course, busy, errors, onSave, onCancel }) {
  const [code, setCode] = useState(course?.code || '');
  const [title, setTitle] = useState(course?.title || '');
  return <section className="panel" aria-labelledby="course-form-title"><h2 id="course-form-title">{course ? 'Edit course' : 'Add a course'}</h2>
    <form aria-label="Course form" onSubmit={(e) => { e.preventDefault(); onSave({ code, title }); }}><fieldset disabled={busy}>
      <Field name="course-code" label="Course code" error={errors.code}><input id="course-code" value={code} onChange={(e) => setCode(e.target.value)} required maxLength={24} aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? 'course-code-error' : undefined} placeholder="CMP309" /></Field>
      <Field name="course-title" label="Course title" error={errors.title}><input id="course-title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={100} aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'course-title-error' : undefined} placeholder="Web Programming" /></Field>
      <div className="actions"><button type="submit" className="primary">{busy ? 'Saving…' : course ? 'Save course' : 'Add course'}</button>
        {course && <button type="button" onClick={onCancel}>Cancel</button>}</div>
    </fieldset></form></section>;
}
