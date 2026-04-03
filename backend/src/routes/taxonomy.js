import { database } from '../lib/database.js';
import { TaxonomyRepository } from '../repositories/taxonomyRepository.js';
import { TaxonomyService } from '../services/taxonomyService.js';

const taxonomyRepository = new TaxonomyRepository(database);
const taxonomyService = new TaxonomyService(taxonomyRepository);

export default async function taxonomyRoutes(app) {
  app.get('/categories', async () => ({
    items: taxonomyService.listCategories(),
  }));

  app.get('/tags', async () => ({
    items: taxonomyService.listTags(),
  }));
}
