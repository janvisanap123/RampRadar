import { apiRequest } from './apiClient';

// Complete API service modules matching backend /api/v1 endpoints 1:1.

export const healthApi = {
  check: () => apiRequest('/health'),
};

export const authApi = {
  register: (body) => apiRequest('/auth/register', { method: 'POST', body }),
  login: (body) => apiRequest('/auth/login', { method: 'POST', body }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  forgotPassword: (email) =>
    apiRequest('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, newPassword) =>
    apiRequest('/auth/reset-password', { method: 'POST', body: { token, newPassword } }),
  me: () => apiRequest('/auth/me'),
};

export const usersApi = {
  profile: () => apiRequest('/users/profile'),
  updateProfile: (body) => apiRequest('/users/profile', { method: 'PATCH', body }),
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/users${qs ? `?${qs}` : ''}`);
  },
  create: (body) => apiRequest('/users', { method: 'POST', body }),
  updateStatus: (id, body) => apiRequest(`/users/${id}/status`, { method: 'PATCH', body }),
};

export const collegesApi = {
  listPublic: () => apiRequest('/colleges/public'),
  list: () => apiRequest('/colleges'),
  get: (id) => apiRequest(`/colleges/${id}`),
  create: (body) => apiRequest('/colleges', { method: 'POST', body }),
  update: (id, body) => apiRequest(`/colleges/${id}`, { method: 'PATCH', body }),
  updateApproval: (id, body) =>
    apiRequest(`/colleges/${id}/approval`, { method: 'PATCH', body }),
};

export const campusApi = {
  getBundle: (collegeId) => apiRequest(`/campus/${collegeId}`),
  createBuilding: (body) => apiRequest('/campus/buildings', { method: 'POST', body }),
  updateBuilding: (id, body) => apiRequest(`/campus/buildings/${id}`, { method: 'PATCH', body }),
  createLocation: (body) => apiRequest('/campus/locations', { method: 'POST', body }),
  createPathway: (body) => apiRequest('/campus/pathways', { method: 'POST', body }),
  updatePathway: (id, body) => apiRequest(`/campus/pathways/${id}`, { method: 'PATCH', body }),
};

export const reportsApi = {
  create: (formData) =>
    apiRequest('/reports', { method: 'POST', body: formData, isFormData: true }),
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/reports${qs ? `?${qs}` : ''}`);
  },
  get: (id) => apiRequest(`/reports/${id}`),
  update: (id, body) => apiRequest(`/reports/${id}`, { method: 'PATCH', body }),
  updateStatus: (id, body) =>
    apiRequest(`/reports/${id}/status`, { method: 'PATCH', body }),
};

// Routes strictly to centralised backend Gemma 4 service
export const aiApi = {
  analyzeReport: (reportId) =>
    apiRequest(`/ai/analyze/${reportId}`, { method: 'POST' }),
  getAnalysis: (reportId) => apiRequest(`/ai/analysis/${reportId}`),
};

export const navigationApi = {
  calculateRoute: (body) => apiRequest('/navigation/route', { method: 'POST', body }),
  listLocations: (collegeId) => apiRequest(`/navigation/locations/${collegeId}`),
  listObstacles: (collegeId) => apiRequest(`/navigation/obstacles/${collegeId}`),
};

export const maintenanceApi = {
  createTask: (body) => apiRequest('/maintenance/tasks', { method: 'POST', body }),
  listTasks: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/maintenance/tasks${qs ? `?${qs}` : ''}`);
  },
  getTask: (id) => apiRequest(`/maintenance/tasks/${id}`),
  updateTask: (id, body) =>
    apiRequest(`/maintenance/tasks/${id}`, { method: 'PATCH', body }),
  uploadEvidence: (id, formData) =>
    apiRequest(`/maintenance/tasks/${id}/evidence`, {
      method: 'POST',
      body: formData,
      isFormData: true,
    }),
};

export const notificationsApi = {
  list: () => apiRequest('/notifications'),
  markRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
};

export const analyticsApi = {
  platform: () => apiRequest('/analytics/platform'),
  college: (collegeId) =>
    apiRequest(`/analytics/college${collegeId ? `?collegeId=${collegeId}` : ''}`),
  reports: () => apiRequest('/analytics/reports'),
  maintenance: () => apiRequest('/analytics/maintenance'),
};

export const auditApi = {
  list: (collegeId) =>
    apiRequest(`/audit-logs${collegeId ? `?collegeId=${collegeId}` : ''}`),
};

export const settingsApi = {
  list: () => apiRequest('/settings'),
  save: (body) => apiRequest('/settings', { method: 'PUT', body }),
};
