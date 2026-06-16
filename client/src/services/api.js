import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  withCredentials: true,
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aura_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('aura_token');
      localStorage.removeItem('aura_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  getMe: () => api.get('/api/auth/me'),
  updateProfile: (data) => api.patch('/api/auth/me', data),
  changePassword: (data) => api.patch('/api/auth/change-password', data),
};

// Tasks
export const taskAPI = {
  getAll: (params) => api.get('/api/tasks', { params }),
  getToday: () => api.get('/api/tasks/today'),
  create: (data) => api.post('/api/tasks', data),
  update: (id, data) => api.patch(`/api/tasks/${id}`, data),
  delete: (id) => api.delete(`/api/tasks/${id}`),
  reorder: (tasks) => api.patch('/api/tasks/reorder', { tasks }),
};

// Habits
export const habitAPI = {
  getAll: () => api.get('/api/habits'),
  create: (data) => api.post('/api/habits', data),
  update: (id, data) => api.patch(`/api/habits/${id}`, data),
  delete: (id) => api.delete(`/api/habits/${id}`),
  complete: (id, data) => api.post(`/api/habits/${id}/complete`, data),
  uncomplete: (id) => api.delete(`/api/habits/${id}/complete`),
};

// Goals
export const goalAPI = {
  getAll: (params) => api.get('/api/goals', { params }),
  create: (data) => api.post('/api/goals', data),
  update: (id, data) => api.patch(`/api/goals/${id}`, data),
  delete: (id) => api.delete(`/api/goals/${id}`),
  updateMilestone: (id, milestoneId, data) =>
    api.patch(`/api/goals/${id}/milestones/${milestoneId}`, data),
};

// AI
export const aiAPI = {
  chat: (message) => api.post('/api/ai/chat', { message }),
  getBriefing: () => api.get('/api/ai/briefing'),
  suggestTasks: () => api.get('/api/ai/suggest-tasks'),
  clearMemory: () => api.delete('/api/ai/memory'),
};

// Analytics
export const analyticsAPI = {
  getDashboard: () => api.get('/api/analytics/dashboard'),
  getHeatmap: () => api.get('/api/analytics/heatmap'),
  getWeekly: () => api.get('/api/analytics/weekly'),
};

// Upload
export const uploadAPI = {
  upload: (formData) => api.post('/api/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  delete: (publicId) => api.delete(`/api/upload/${publicId}`),
};

export default api;
