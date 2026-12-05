import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

import { DELIVERY_BASE_URL } from '../config';
import { PlaybackResponse } from '../models/playback.model';

/** Resolves a catalog entry into a presigned playback URL via delivery-service. */
@Injectable({ providedIn: 'root' })
export class PlaybackService {
  private readonly http = inject(HttpClient);

  private readonly _url = signal<string | null>(null);
  private readonly _resolution = signal<string | null>(null);
  private readonly _error = signal<string | null>(null);

  readonly url = this._url.asReadonly();
  readonly resolution = this._resolution.asReadonly();
  readonly error = this._error.asReadonly();

  /**
   * No resolution means "let delivery-service pick via RESOLUTION_PRIORITY".
   * `onFailure` lets the caller react (e.g. navigate back to the library).
   */
  play(uploadId: string, title: string, resolution?: string, onFailure?: () => void): void {
    this._error.set(null);
    if (!resolution) {
      this._url.set(null);
      this._resolution.set(null);
    }
    const params: Record<string, string> = {};
    if (resolution) {
      params['resolution'] = resolution;
    }
    this.http.get<PlaybackResponse>(`${DELIVERY_BASE_URL}/content/${uploadId}/playback`, { params }).subscribe({
      next: (response) => {
        this._url.set(response.url);
        this._resolution.set(response.resolution);
      },
      error: (err: HttpErrorResponse) => {
        this._error.set(`Could not start playback for "${title}" (${err.status}).`);
        onFailure?.();
      },
    });
  }

  clearError(): void {
    this._error.set(null);
  }
}
