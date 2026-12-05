import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import { NOTIFICATION_BASE_URL } from '../config';
import { Notification, NotificationListResponse } from '../models/notification.model';
import { CatalogService } from './catalog.service';

// How often to re-poll notification-service without the user hitting
// Refresh. There's no push channel (SSE/WebSocket) on notification-service
// today — plain polling is the simplest thing that gets "shows up without
// a manual refresh" for a low-traffic local/thesis demo.
const POLL_INTERVAL_MS = 5000;

// notification-service has no stable id, so upload_id + created_at is the
// identity used for the client-side "read" state.
export const notificationKey = (n: Notification): string => `${n.upload_id}|${n.created_at}`;

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly catalog = inject(CatalogService);

  private readonly _notifications = signal<Notification[]>([]);
  private readonly _loading = signal(true);
  private readonly _error = signal<string | null>(null);

  // Client-side "read" state only — notification-service has no read flag.
  // The first successful load marks everything already there as read, so
  // only notifications that arrive afterwards (via polling) show as unread.
  private readonly readKeys = signal<Set<string>>(new Set());
  private seededReadKeys = false;

  readonly notifications = this._notifications.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly unreadCount = computed(
    () => this._notifications().filter((n) => !this.readKeys().has(notificationKey(n))).length,
  );

  constructor() {
    this.load();
    // Cleared on destroy so a stray timer doesn't outlive the injector.
    const pollId = setInterval(() => this.load({ silent: true }), POLL_INTERVAL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(pollId));
  }

  isRead(notification: Notification): boolean {
    return this.readKeys().has(notificationKey(notification));
  }

  markRead(notification: Notification): void {
    this.readKeys.update((keys) => new Set(keys).add(notificationKey(notification)));
  }

  markAllRead(): void {
    this.readKeys.set(new Set(this._notifications().map(notificationKey)));
  }

  /** `silent` background polls don't flip the UI into "Loading…"; errors still surface. */
  load(options: { silent?: boolean } = {}): void {
    const silent = options.silent ?? false;
    if (!silent) {
      this._loading.set(true);
    }
    this.http.get<NotificationListResponse>(`${NOTIFICATION_BASE_URL}/notifications`).subscribe({
      next: (response) => {
        this._notifications.set(response.items);
        if (!this.seededReadKeys) {
          this.seededReadKeys = true;
          this.markAllRead();
        } else if (response.items.some((n) => n.status === 'completed' || n.status === 'failed')) {
          // A transcode finished since last poll — keep the catalog's
          // "processing" cards in step without a manual Refresh.
          if (this.catalog.hasProcessing()) {
            this.catalog.refreshQuietly();
          }
        }
        this._error.set(null);
        if (!silent) {
          this._loading.set(false);
        }
      },
      error: () => {
        // Surface the error even on a silent poll (a "notification-service
        // is down" chaos scenario should be visible without a click).
        this._error.set('Could not load notifications — is notification-service running?');
        if (!silent) {
          this._loading.set(false);
        }
      },
    });
  }
}
