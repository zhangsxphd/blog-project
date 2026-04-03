export class TaxonomyService {
  constructor(taxonomyRepository) {
    this.taxonomyRepository = taxonomyRepository;
  }

  listCategories() {
    return this.taxonomyRepository.listCategories();
  }

  listTags() {
    return this.taxonomyRepository.listTags();
  }
}
