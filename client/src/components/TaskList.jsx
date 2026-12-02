import { taskState, formatDate } from '../lib/tasks.js';
export default function TaskList({ tasks, today, busy, onEdit, onToggle, onDelete, empty = 'No tasks match these filters.' }) {
  if (!tasks.length) return <div className="empty"><h3>{empty}</h3><p>Your saved tasks will appear here.</p></div>;
  return <ul className="task-list">{tasks.map((task) => {
    const state = taskState(task, today);
    return <li key={task.id}><div className="task-main"><div className="task-meta"><span className="course-code">{task.courseCode}</span><span className={`badge ${state.toLowerCase()}`}>{state}</span><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority} priority</span></div>
      <h3>{task.title}</h3>{task.description && <p className="description">{task.description}</p>}<p className="due">Due <time dateTime={task.dueDate}>{formatDate(task.dueDate)}</time></p></div>
      <div className="actions"><button disabled={busy} onClick={() => onToggle(task)}>{task.completed ? 'Reopen' : 'Complete'}</button><button disabled={busy} onClick={() => onEdit(task)}>Edit</button><button disabled={busy} className="danger" onClick={() => onDelete(task)}>Delete</button></div></li>;
  })}</ul>;
}
