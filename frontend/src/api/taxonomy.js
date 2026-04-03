import client from './client.js';

export const taxonomyApi = {
  getCategories() {
    return client.get('/categories');
  },

  getTags() {
    return client.get('/tags');
  },
};
