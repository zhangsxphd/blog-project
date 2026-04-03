import client from './client.js';

export const commentApi = {
  getComments(articleId) {
    return client.get(`/articles/${articleId}/comments`);
  },

  createComment(articleId, payload) {
    return client.post(`/articles/${articleId}/comments`, payload);
  },

  deleteComment(id) {
    return client.delete(`/comments/${id}`);
  },
};
