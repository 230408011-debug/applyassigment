# StudyTrack implementation checklist

Source: the submitted CMP309 final project proposal by Özcan Öztürk, 230408011.

- Local single-user application; React/Vite, plain CSS, Express 5, SQLite through sqlite3.
- Courses: code/title, add/list/edit/delete, reject deletion if a course has tasks.
- Tasks: title, existing course, date-only due date, Low/Normal/High priority, optional description.
- Complete/reopen/edit/delete with confirmation for deletion and no changes on cancel.
- Combine case-insensitive title search, course and All/Pending/Completed/Overdue filters.
- Dashboard: total, pending, completed, overdue, and five earliest unfinished tasks.
- Overdue means unfinished with a due date before the browser's local calendar day; today is not overdue.
- Persist in SQLite; preserve inputs on failed saves, show loading/empty/error states.
- Dashboard/Courses/Tasks navigation, labelled fields, field errors, mobile layout, textual statuses.
- Express serves the React build and JSON API in the local finished version; Vite proxies API in development.
- No login, sharing, notifications, uploads or BirDeHa integration in this scope.
- Record real development changes in meaningful commits. Never backdate commits or add empty ones.

Planned verification: course/task CRUD, foreign-key restrictions, invalid dates, combined filters,
local-date boundaries, persistence after restart, failure/retry, keyboard labels and mobile width.
