import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { CatalogService } from '../../../core/services/catalog.service';
import { LibraryFilterService } from '../../../core/services/library-filter.service';
import { UploadService } from '../../../core/services/upload.service';
import { ErrorBanner } from '../../../shared/error-banner/error-banner';

@Component({
  selector: 'app-upload-page',
  imports: [RouterLink, ErrorBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './upload-page.html',
  styleUrl: './upload-page.css',
})
export class UploadPage {
  private readonly uploads = inject(UploadService);
  private readonly catalog = inject(CatalogService);
  private readonly filters = inject(LibraryFilterService);
  private readonly router = inject(Router);

  protected readonly title = signal('');
  protected readonly description = signal('');
  protected readonly tagsInput = signal(''); // raw comma-separated input, split on submit
  protected readonly contentFileName = signal('');
  protected readonly uploading = signal(false);
  protected readonly error = signal<string | null>(null);

  // Plain fields, not signals — File objects aren't meant to be reactive
  // state (the filename is mirrored into contentFileName for display).
  private contentFile: File | null = null;
  private thumbnailFile: File | null = null;

  protected onContentFile(event: Event): void {
    this.contentFile = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.contentFileName.set(this.contentFile?.name ?? '');
  }

  protected onThumbnailFile(event: Event): void {
    this.thumbnailFile = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  protected submit(): void {
    const title = this.title().trim();
    if (!title) {
      this.error.set('Title is required.');
      return;
    }
    if (!this.contentFile) {
      this.error.set('A video/audio file is required.');
      return;
    }

    this.uploading.set(true);
    this.error.set(null);
    this.uploads
      .upload({
        title,
        description: this.description().trim(),
        tags: this.tagsInput()
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t.length > 0),
        contentFile: this.contentFile,
        thumbnailFile: this.thumbnailFile,
      })
      .subscribe({
        next: () => {
          this.uploading.set(false);
          this.filters.clear();
          // New entry arrives via catalog-service's own upload.created
          // consumer — usually near-instant but async (SNS/SQS), so it may
          // not be there on this exact reload; Refresh again if not.
          this.catalog.load();
          this.router.navigate(['/']);
        },
        error: (err: HttpErrorResponse) => {
          this.uploading.set(false);
          this.error.set(UploadService.describeError(err));
        },
      });
  }
}
