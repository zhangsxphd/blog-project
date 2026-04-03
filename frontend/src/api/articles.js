import client from './client.js';

export const articleApi = {
  getArticles(params) {
    return client.get('/articles', { params });
  },

  getMyArticles(params) {
    return client.get('/articles/mine', { params });
  },

  getArticle(id) {
    return client.get(`/articles/${id}`);
  },

  createArticle(payload) {
    return client.post('/articles', payload);
  },

  updateArticle(id, payload) {
    return client.put(`/articles/${id}`, payload);
  },

  deleteArticle(id) {
    return client.delete(`/articles/${id}`);
  },
};
