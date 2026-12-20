import api from './new-api';

export const questionBankService = {
  getAll: async (params = {}) => {
    const response = await api.get('/question-banks', { params });
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/question-banks/${id}`);
    return response.data;
  },

  getMyList: async () => {
    const response = await api.get('/question-banks/my/list');
    return response.data;
  },

  create: async (formData, onUploadProgress) => {
    const response = await api.post('/question-banks', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return response.data;
  },

  update: async (id, formData, onUploadProgress) => {
    const response = await api.put(`/question-banks/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
    return response.data;
  },

  remove: async (id) => {
    const response = await api.delete(`/question-banks/${id}`);
    return response.data;
  },
};

export default questionBankService;
