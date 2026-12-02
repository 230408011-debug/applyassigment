import { summarize, upcoming } from '../lib/tasks.js';
import SummaryCard from './SummaryCard.jsx';
import TaskList from './TaskList.jsx';
export default function Dashboard({ tasks, today, ...actions }) {
  const stats = summarize(tasks, today);
  return <><section className="summary-grid" aria-label="Task statistics">
    <SummaryCard label="Total tasks" value={stats.total}>Everything on your list</SummaryCard>
    <SummaryCard label="Pending" value={stats.pending}>Unfinished, including overdue</SummaryCard>
    <SummaryCard label="Completed" value={stats.completed}>Finished and saved</SummaryCard>
    <SummaryCard label="Overdue" value={stats.overdue}>Unfinished before today</SummaryCard>
  </section><section className="panel"><div className="section-heading"><div><p className="eyebrow">A little progress every day</p><h2>Next tasks</h2></div><a href="#tasks">View all tasks</a></div>
    <p className="hint">Your first five unfinished tasks by due date, including overdue work.</p>
    <TaskList tasks={upcoming(tasks)} today={today} empty="Nothing unfinished. Nice work!" {...actions} />
  </section></>;
}
