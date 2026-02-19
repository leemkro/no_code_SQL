import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export default {
  // Query
  askQuestion(question, connectionId) {
    return api.post('/query', { question, connectionId });
  },

  // Database
  getConnections() {
    return api.get('/database/connections');
  },
  connectDB(config) {
    return api.post('/database/connect', config);
  },
  getSchema(connectionId) {
    return api.get(`/database/${connectionId}/schema`);
  },
  disconnectDB(connectionId) {
    return api.delete(`/database/${connectionId}`);
  },

  // History
  getHistory() {
    return api.get('/history');
  },
  deleteHistory(id) {
    return api.delete(`/history/${id}`);
  },

  // Report
  saveReport(report) {
    return api.post('/report/save', report);
  },
  getReports() {
    return api.get('/report');
  },
  getReport(id) {
    return api.get(`/report/${id}`);
  },
};
