import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';

import { CATALOG_BASE_URL, DELIVERY_BASE_URL, NOTIFICATION_BASE_URL, UPLOAD_BASE_URL } from './config';

// Mirrors catalog-service's schemas.py, trimmed to the fields this view
// reads. Deliberately duplicated, not shared — separate repos/services,
// same reasoning delivery-service uses for its own copy of these shapes.
interface RenditionRef {
  resolution: string;
}

interface CatalogEntry {
  upload_id: string;
  title: string;
  description: string | null;
  tags: string[];
  availability_status: string;
  renditions: RenditionRef[];
}

interface CatalogListResponse {
  items: CatalogEntry[];
  next_cursor: string | null;
}

interface PlaybackResponse {
  upload_id: string;
  resolution: string;
  url: string;
}

// Mirrors notification-service's schemas.py — see its CLAUDE.md for why
// "notifying" means persisting a record here, not a real email/push/SMS
// send. This panel exists purely so the pipeline's last hop
// (transcoding-service -> notification-service) is visually checkable,
// same reasoning as the catalog list existing to check the earlier hops.
interface Notification {
  upload_id: string;
  status: string; // "completed" | "failed" — the transcoding outcome this is about
  message: string;
  created_at: string;
}

interface NotificationListResponse {
  items: Notification[];
}

// How often to re-poll notification-service without the user hitting
// Refresh. There's no push channel (SSE/WebSocket) on notification-service
// today — plain polling is the simplest thing that gets "shows up without
// a manual refresh" for a low-traffic local/thesis demo; revisit only if
// polling load or latency actually becomes a real problem.
const NOTIFICATIONS_POLL_INTERVAL_MS = 5000;

@Component({
  selector: 'app-root',
  imports: [],
  template: `
    <main>
      <header>
        <h1>VOD catalog</h1>
        <div class="header-actions">
          <button (click)="toggleUploadForm()">{{ showUploadForm() ? 'Cancel' : 'Upload' }}</button>
          <button (click)="loadEntries()" [disabled]="loading()">
            {{ loading() ? 'Loading…' : 'Refresh' }}
          </button>
        </div>
      </header>

      @if (showUploadForm()) {
        <section class="upload-form">
          <h2>Upload new content</h2>

          @if (uploadError()) {
            <p class="error">{{ uploadError() }}</p>
          }

          <label>
            Title
            <input type="text" [value]="uploadTitle()" (input)="uploadTitle.set($any($event.target).value)" />
          </label>
          <label>
            Description
            <input
              type="text"
              [value]="uploadDescription()"
              (input)="uploadDescription.set($any($event.target).value)"
            />
          </label>
          <label>
            Tags (comma-separated)
            <input
              type="text"
              [value]="uploadTagsInput()"
              (input)="uploadTagsInput.set($any($event.target).value)"
            />
          </label>
          <label>
            Video/audio file
            <input type="file" accept="video/*,audio/*" (change)="onContentFileChange($event)" />
          </label>
          <label>
            Thumbnail (optional)
            <input type="file" accept="image/*" (change)="onThumbnailFileChange($event)" />
          </label>

          <button (click)="submitUpload()" [disabled]="uploading()">
            {{ uploading() ? 'Uploading…' : 'Submit' }}
          </button>
        </section>
      }

      @if (error()) {
        <p class="error">{{ error() }}</p>
      }

      @if (playingUrl()) {
        <section class="player">
          <div class="player-header">
            <strong>{{ playingTitle() }} <span class="resolution-badge">{{ playingResolution() }}</span></strong>
            <button (click)="closePlayer()">Close</button>
          </div>
          <video [src]="playingUrl()" controls autoplay></video>
        </section>
      }

      @if (!loading() && entries().length === 0 && !error()) {
        <p>No uploads yet.</p>
      }

      <ul class="entries">
        @for (entry of entries(); track entry.upload_id) {
          <li class="entry">
            <div class="entry-main">
              <span class="title">{{ entry.title }}</span>
              <span class="status" [class]="'status-' + entry.availability_status">
                {{ entry.availability_status }}
              </span>
            </div>
            @if (entry.description) {
              <p class="description">{{ entry.description }}</p>
            }
            @if (entry.tags.length > 0) {
              <div class="tags">
                @for (tag of entry.tags; track tag) {
                  <span class="tag">{{ tag }}</span>
                }
              </div>
            }
            <div class="actions">
              @if (entry.availability_status === 'ready') {
                @if (entry.renditions.length > 1) {
                  <select
                    class="resolution-select"
                    (change)="onResolutionChange(entry.upload_id, $any($event.target).value)"
                  >
                    <option value="">Best available</option>
                    @for (rendition of entry.renditions; track rendition.resolution) {
                      <option [value]="rendition.resolution">{{ rendition.resolution }}</option>
                    }
                  </select>
                }
                <button (click)="play(entry)">Play</button>
              } @else {
                <span class="hint">
                  {{
                    entry.availability_status === 'processing'
                      ? 'Still transcoding…'
                      : 'Transcoding failed'
                  }}
                </span>
              }
            </div>
          </li>
        }
      </ul>

      <section class="notifications">
        <header>
          <h2>Notifications</h2>
          <button (click)="loadNotifications()" [disabled]="notificationsLoading()">
            {{ notificationsLoading() ? 'Loading…' : 'Refresh' }}
          </button>
        </header>

        @if (notificationsError()) {
          <p class="error">{{ notificationsError() }}</p>
        }

        @if (!notificationsLoading() && notifications().length === 0 && !notificationsError()) {
          <p>No notifications yet.</p>
        }

        <ul class="entries">
          @for (notification of notifications(); track notification.upload_id) {
            <li class="entry">
              <div class="entry-main">
                <span class="title">{{ notification.upload_id }}</span>
                <span class="status" [class]="'status-' + notification.status">
                  {{ notification.status }}
                </span>
              </div>
              <p class="description">{{ notification.message }}</p>
            </li>
          }
        </ul>
      </section>
    </main>
  `,
  styles: [
    `
      main {
        max-width: 640px;
        margin: 2rem auto;
        font-family: system-ui, sans-serif;
        padding: 0 1rem;
      }
      header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
      }
      .header-actions {
        display: flex;
        gap: 0.5rem;
      }
      .upload-form {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 0.75rem 1rem;
        margin-bottom: 1rem;
      }
      .upload-form h2 {
        margin: 0 0 0.25rem;
        font-size: 1rem;
      }
      .upload-form label {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        font-size: 0.85rem;
        color: #555;
      }
      .upload-form input[type='text'] {
        padding: 0.4rem 0.5rem;
        border: 1px solid #ccc;
        border-radius: 4px;
        font-size: 1rem;
      }
      .upload-form button {
        align-self: flex-start;
      }
      .error {
        color: #b00020;
        background: #fdecea;
        padding: 0.5rem 0.75rem;
        border-radius: 4px;
      }
      .player {
        margin-bottom: 1.5rem;
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 0.75rem;
      }
      .player-header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 0.5rem;
      }
      video {
        width: 100%;
        border-radius: 4px;
      }
      .entries {
        list-style: none;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }
      .entry {
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 0.75rem 1rem;
      }
      .entry-main {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
      }
      .title {
        font-weight: 600;
      }
      .status {
        font-size: 0.75rem;
        text-transform: uppercase;
        padding: 0.1rem 0.5rem;
        border-radius: 999px;
      }
      .status-ready {
        background: #e3f7e9;
        color: #1b7a3d;
      }
      .status-processing {
        background: #fff4e0;
        color: #915c00;
      }
      .status-failed {
        background: #fdecea;
        color: #b00020;
      }
      .status-completed {
        background: #e3f7e9;
        color: #1b7a3d;
      }
      .notifications {
        margin-top: 2rem;
      }
      .notifications header {
        margin-bottom: 1rem;
      }
      .description {
        color: #555;
        margin: 0.25rem 0;
      }
      .tags {
        display: flex;
        gap: 0.4rem;
        flex-wrap: wrap;
        margin-bottom: 0.5rem;
      }
      .tag {
        background: #f0f0f0;
        border-radius: 999px;
        padding: 0.1rem 0.6rem;
        font-size: 0.8rem;
      }
      .hint {
        color: #888;
        font-size: 0.85rem;
      }
      .resolution-select {
        margin-right: 0.5rem;
      }
      .resolution-badge {
        font-size: 0.75rem;
        font-weight: 400;
        color: #888;
      }
    `,
  ],
})
export class App {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly entries = signal<CatalogEntry[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly playingUrl = signal<string | null>(null);
  protected readonly playingTitle = signal<string | null>(null);
  protected readonly playingResolution = signal<string | null>(null);

  protected readonly notifications = signal<Notification[]>([]);
  protected readonly notificationsLoading = signal(true);
  protected readonly notificationsError = signal<string | null>(null);

  protected readonly showUploadForm = signal(false);
  protected readonly uploadTitle = signal('');
  protected readonly uploadDescription = signal('');
  protected readonly uploadTagsInput = signal(''); // raw comma-separated input, split on submit
  protected readonly uploading = signal(false);
  protected readonly uploadError = signal<string | null>(null);

  // Plain fields, not signals — the template never reads these directly
  // (only the filename, if that's ever added), and File objects aren't
  // meant to be treated as reactive state.
  private contentFile: File | null = null;
  private thumbnailFile: File | null = null;

  // Keyed by upload_id — a per-entry choice, not a global one, since
  // different entries can have different rendition ladders. Missing/""
  // means "let delivery-service pick via RESOLUTION_PRIORITY".
  private readonly selectedResolutions = signal<Record<string, string>>({});

  constructor() {
    this.loadEntries();
    this.loadNotifications();

    // Poll instead of requiring a manual Refresh — see
    // NOTIFICATIONS_POLL_INTERVAL_MS's comment. `silent: true` so a
    // background poll doesn't flicker the Refresh button into "Loading…"
    // every few seconds — only a manual click shows that. Cleared on
    // destroy so a stray timer doesn't keep firing (and keep calling a
    // possibly-torn-down HttpClient) past the component's lifetime.
    const pollId = setInterval(() => this.loadNotifications({ silent: true }), NOTIFICATIONS_POLL_INTERVAL_MS);
    this.destroyRef.onDestroy(() => clearInterval(pollId));
  }

  loadEntries(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<CatalogListResponse>(`${CATALOG_BASE_URL}/catalog`).subscribe({
      next: (response) => {
        this.entries.set(response.items);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load the catalog — is catalog-service running?');
        this.loading.set(false);
      },
    });
  }

  onResolutionChange(uploadId: string, resolution: string): void {
    this.selectedResolutions.update((map) => ({ ...map, [uploadId]: resolution }));
  }

  play(entry: CatalogEntry): void {
    this.error.set(null);
    const resolution = this.selectedResolutions()[entry.upload_id];
    const params: Record<string, string> = {};
    if (resolution) {
      params['resolution'] = resolution;
    }
    this.http
      .get<PlaybackResponse>(`${DELIVERY_BASE_URL}/content/${entry.upload_id}/playback`, { params })
      .subscribe({
        next: (response) => {
          this.playingUrl.set(response.url);
          this.playingTitle.set(entry.title);
          this.playingResolution.set(response.resolution);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(`Could not start playback for "${entry.title}" (${err.status}).`);
        },
      });
  }

  closePlayer(): void {
    this.playingUrl.set(null);
    this.playingTitle.set(null);
    this.playingResolution.set(null);
  }

  toggleUploadForm(): void {
    this.showUploadForm.update((visible) => !visible);
    this.uploadError.set(null);
  }

  onContentFileChange(event: Event): void {
    this.contentFile = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  onThumbnailFileChange(event: Event): void {
    this.thumbnailFile = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  submitUpload(): void {
    const title = this.uploadTitle().trim();
    if (!title) {
      this.uploadError.set('Title is required.');
      return;
    }
    if (!this.contentFile) {
      this.uploadError.set('A video/audio file is required.');
      return;
    }

    // Field names must match upload-service's POST /uploads exactly (see
    // its api/routes/uploads.py) — title/content_file required,
    // description/tags/thumbnail_file optional. Repeated `tags` form
    // fields, not a single comma-joined one — that's what FastAPI's
    // `Annotated[list[str] | None, Form()]` expects.
    const formData = new FormData();
    formData.append('title', title);
    const description = this.uploadDescription().trim();
    if (description) {
      formData.append('description', description);
    }
    for (const tag of this.uploadTagsInput()
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0)) {
      formData.append('tags', tag);
    }
    formData.append('content_file', this.contentFile);
    if (this.thumbnailFile) {
      formData.append('thumbnail_file', this.thumbnailFile);
    }

    this.uploading.set(true);
    this.uploadError.set(null);
    this.http.post(`${UPLOAD_BASE_URL}/uploads`, formData).subscribe({
      next: () => {
        this.uploading.set(false);
        this.resetUploadForm();
        this.showUploadForm.set(false);
        // New entry shows up via catalog-service's own upload.created
        // consumer — usually near-instant, but async (SNS/SQS), so it may
        // not be there on this exact reload yet; hit Refresh again if not.
        this.loadEntries();
      },
      error: (err: HttpErrorResponse) => {
        this.uploading.set(false);
        this.uploadError.set(`Upload failed (${err.status}): ${this.extractErrorDetail(err)}`);
      },
    });
  }

  private resetUploadForm(): void {
    this.uploadTitle.set('');
    this.uploadDescription.set('');
    this.uploadTagsInput.set('');
    this.contentFile = null;
    this.thumbnailFile = null;
  }

  private extractErrorDetail(err: HttpErrorResponse): string {
    const detail = (err.error as { detail?: string } | null)?.detail;
    return detail ?? err.message ?? 'unknown error';
  }

  loadNotifications(options: { silent?: boolean } = {}): void {
    const silent = options.silent ?? false;
    if (!silent) {
      this.notificationsLoading.set(true);
    }
    this.http.get<NotificationListResponse>(`${NOTIFICATION_BASE_URL}/notifications`).subscribe({
      next: (response) => {
        this.notifications.set(response.items);
        this.notificationsError.set(null);
        if (!silent) {
          this.notificationsLoading.set(false);
        }
      },
      error: () => {
        // Still surface the error on a silent background poll (a real
        // "notification-service is down" chaos scenario should be visible
        // without the user having to click Refresh) — just don't flip the
        // button into "Loading…" for it.
        this.notificationsError.set('Could not load notifications — is notification-service running?');
        if (!silent) {
          this.notificationsLoading.set(false);
        }
      },
    });
  }
}
