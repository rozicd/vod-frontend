import { Injectable, computed, inject, signal } from '@angular/core';

import { CatalogService } from './catalog.service';

export const STATUS_OPTIONS = ['All', 'Ready', 'Processing', 'Failed'];
export const SORT_OPTIONS = ['Default', 'A–Z'];

/**
 * Search/filter/sort state for the library. Shared (not owned by the library
 * page) because the header's search box feeds it from outside that page.
 * The catalog schema has no category/duration/uploader/age, so filters are
 * limited to what it really carries: status, rendition resolutions, tags.
 */
@Injectable({ providedIn: 'root' })
export class LibraryFilterService {
  private readonly catalog = inject(CatalogService);

  readonly query = signal('');
  readonly status = signal('All');
  readonly quality = signal('Any');
  readonly tag = signal('All');
  readonly sort = signal('Default');

  readonly qualityOptions = computed(() => {
    const resolutions = new Set<string>();
    for (const entry of this.catalog.entries()) {
      for (const rendition of entry.renditions) {
        resolutions.add(rendition.resolution);
      }
    }
    return ['Any', ...[...resolutions].sort((a, b) => parseInt(a) - parseInt(b))];
  });

  readonly tagOptions = computed(() => {
    const tags = new Set<string>();
    for (const entry of this.catalog.entries()) {
      for (const tag of entry.tags) {
        tags.add(tag);
      }
    }
    return ['All', ...[...tags].sort()];
  });

  readonly filteredEntries = computed(() => {
    const q = this.query().trim().toLowerCase();
    const status = this.status().toLowerCase();
    const quality = this.quality();
    const tag = this.tag();
    const list = this.catalog
      .entries()
      .filter(
        (e) =>
          (status === 'all' || e.availability_status === status) &&
          (quality === 'Any' || e.renditions.some((r) => r.resolution === quality)) &&
          (tag === 'All' || e.tags.includes(tag)) &&
          (!q || `${e.title} ${e.description ?? ''} ${e.tags.join(' ')}`.toLowerCase().includes(q)),
      );
    return this.sort() === 'A–Z' ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
  });

  readonly hasActiveFilters = computed(
    () => this.status() !== 'All' || this.quality() !== 'Any' || this.tag() !== 'All',
  );

  readonly heading = computed(() => {
    const q = this.query().trim();
    if (q) {
      return `Results for “${q}”`;
    }
    return this.hasActiveFilters() ? 'Filtered videos' : 'Library';
  });

  clear(): void {
    this.query.set('');
    this.status.set('All');
    this.quality.set('Any');
    this.tag.set('All');
  }
}
