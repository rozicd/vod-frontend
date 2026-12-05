import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { UPLOAD_BASE_URL } from '../config';

export interface UploadRequest {
  title: string;
  description: string;
  tags: string[];
  contentFile: File;
  thumbnailFile: File | null;
}

@Injectable({ providedIn: 'root' })
export class UploadService {
  private readonly http = inject(HttpClient);

  upload(req: UploadRequest): Observable<unknown> {
    // Field names must match upload-service's POST /uploads exactly (see
    // its api/routes/uploads.py) — title/content_file required,
    // description/tags/thumbnail_file optional. Repeated `tags` form
    // fields, not one comma-joined one — that's what FastAPI's
    // `Annotated[list[str] | None, Form()]` expects.
    const formData = new FormData();
    formData.append('title', req.title);
    if (req.description) {
      formData.append('description', req.description);
    }
    for (const tag of req.tags) {
      formData.append('tags', tag);
    }
    formData.append('content_file', req.contentFile);
    if (req.thumbnailFile) {
      formData.append('thumbnail_file', req.thumbnailFile);
    }
    return this.http.post(`${UPLOAD_BASE_URL}/uploads`, formData);
  }

  static describeError(err: HttpErrorResponse): string {
    const detail = (err.error as { detail?: string } | null)?.detail;
    return `Upload failed (${err.status}): ${detail ?? err.message ?? 'unknown error'}`;
  }
}
