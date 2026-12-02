import { request } from './request.js';
export const listTasks = (signal) => request('/tasks', { signal });
export const saveTask = (task, id) => request('/tasks' + (id ? `/${id}` : ''), { method: id ? 'PUT' : 'POST', body: task });
export const deleteTask = (id) => request(`/tasks/${id}`, { method: 'DELETE' });
