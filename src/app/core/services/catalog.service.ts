import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

import { CATALOG_BASE_URL } from '../config';
import { CatalogEntry, CatalogListResponse } from '../models/catalog.model';

/** Owns the catalog list state. Read-only against catalog-service. */
@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  private readonly _entries = signal<CatalogEntry[]>([]);
  private readonly _loading = signal(true);
  private readonly _error = signal<string | null>(null);

  readonly entries = this._entries.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  constructor() {
    this.load();
  }

  load(): void {
    this._loading.set(true);
    this._error.set(null);
    this.http.get<CatalogListResponse>(`${CATALOG_BASE_URL}/catalog`).subscribe({
      next: (response) => {
        this._entries.set(response.items);
        this._loading.set(false);
      },
      error: () => {
        this._error.set('Could not load the catalog — is catalog-service running?');
        this._loading.set(false);
      },
    });
  }

  /** Best-effort background refresh; the explicit `load()` path reports errors. */
  refreshQuietly(): void {
    this.http.get<CatalogListResponse>(`${CATALOG_BASE_URL}/catalog`).subscribe({
      next: (response) => this._entries.set(response.items),
      error: () => undefined,
    });
  }

  hasProcessing(): boolean {
    return this._entries().some((e) => e.availability_status === 'processing');
  }

  findById(uploadId: string): CatalogEntry | undefined {
    return this._entries().find((e) => e.upload_id === uploadId);
  }

  titleFor(uploadId: string): string {
    return this.findById(uploadId)?.title ?? uploadId;
  }
}
