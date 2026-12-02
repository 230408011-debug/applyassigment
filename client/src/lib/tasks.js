export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function taskState(task, today) {
  return task.completed ? 'Completed' : task.dueDate < today ? 'Overdue' : 'Pending';
}
export function filterTasks(tasks, filters, today) {
  const query = filters.q.trim().toLocaleLowerCase();
  return tasks.filter((task) => task.title.toLocaleLowerCase().includes(query)
    && (!filters.courseId || task.courseId === Number(filters.courseId))
    && (filters.state === 'All' || (filters.state === 'Pending' ? !task.completed : taskState(task, today) === filters.state)));
}
export function summarize(tasks, today) {
  return { total: tasks.length, pending: tasks.filter((t) => !t.completed).length,
    completed: tasks.filter((t) => t.completed).length, overdue: tasks.filter((t) => taskState(t, today) === 'Overdue').length };
}
export function upcoming(tasks) {
  return tasks.filter((t) => !t.completed).toSorted((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id - b.id).slice(0, 5);
}
export function formatDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
