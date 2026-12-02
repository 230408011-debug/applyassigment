export default function CourseList({ courses, tasks, busy, onEdit, onDelete }) {
  if (!courses.length) return <div className="empty"><h3>No courses yet</h3><p>Add your first course to start planning its tasks.</p></div>;
  return <ul className="course-list">{courses.map((course) => {
    const count = tasks.filter((task) => task.courseId === course.id).length;
    return <li key={course.id}><div><span className="course-code">{course.code}</span><h3>{course.title}</h3><p>{count} {count === 1 ? 'task' : 'tasks'}</p></div>
      <div className="actions"><button disabled={busy} onClick={() => onEdit(course)} aria-label={`Edit course ${course.code}`}>Edit</button>
        <button className="danger" disabled={busy} onClick={() => onDelete(course)} aria-label={`Delete course ${course.code}`}>Delete</button></div></li>;
  })}</ul>;
}
