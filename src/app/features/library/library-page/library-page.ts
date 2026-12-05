import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { CatalogEntry } from '../../../core/models/catalog.model';
import { CatalogService } from '../../../core/services/catalog.service';
import { LibraryFilterService } from '../../../core/services/library-filter.service';
import { FilterBar } from '../filter-bar/filter-bar';
import { VideoCard } from '../video-card/video-card';

@Component({
  selector: 'app-library-page',
  imports: [FilterBar, VideoCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './library-page.html',
  styleUrl: './library-page.css',
})
export class LibraryPage {
  protected readonly catalog = inject(CatalogService);
  protected readonly filters = inject(LibraryFilterService);
  private readonly router = inject(Router);

  protected open(entry: CatalogEntry): void {
    if (entry.availability_status === 'ready') {
      this.router.navigate(['/watch', entry.upload_id]);
    }
  }
}
