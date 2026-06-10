import axios from 'axios';

// 🎯 This is where React connects to Spring Boot!
// Changed from 3000 to 8080 (Spring Boot port)
const API_BASE_URL = 'http://localhost:8080';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ============================================
// AUTHENTICATION APIs
// ============================================
export const authAPI = {
  // Register new user
  register: (data) => api.post('/auth/register', data),
  
  // Login user
  login: (data) => api.post('/auth/login', data),
  
  // Get user statistics
  getStats: (userId) => api.get(`/auth/stats/${userId}`),
};

// ============================================
// CHAT APIs
// ============================================
export const chatAPI = {
  // Send message to AI chatbot
  sendMessage: (data) => api.post('/chat/ask', data),
  
  // Get chat history
  getHistory: (userId) => api.get(`/chat/history/${userId}`),
};

// ============================================
// DOCUMENT APIs
// ============================================
export const documentAPI = {
  // Upload document
  upload: (formData) => api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  
  // Get all documents for user
  getAll: (userId) => api.get(`/documents/user/${userId}`),
  
  // Get single document
  get: (documentId) => api.get(`/documents/${documentId}`),
  
  // Delete document
  delete: (documentId, userId) => api.delete(`/documents/${documentId}?userId=${userId}`),
  
  // Search documents
  search: (userId, keyword) => api.get(`/documents/search?userId=${userId}&keyword=${keyword}`),
};

// ============================================
// QUIZ APIs
// ============================================
export const quizAPI = {
  // Generate new quiz
  generate: (data) => api.post('/quiz/generate', data),
  
  // Submit quiz answers
  submit: (data) => api.post('/quiz/submit', data),
  
  // Get all user quizzes
  getAll: (userId) => api.get(`/quiz/user/${userId}`),
  
  // Get specific quiz
  get: (quizId) => api.get(`/quiz/${quizId}`),
};

export default api;