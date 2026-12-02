import { request } from './request.js';
export const listCourses = (signal) => request('/courses', { signal });
export const saveCourse = (course, id) => request('/courses' + (id ? `/${id}` : ''), { method: id ? 'PUT' : 'POST', body: course });
export const deleteCourse = (id) => request(`/courses/${id}`, { method: 'DELETE' });
