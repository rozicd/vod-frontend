import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Notification } from '../../../core/models/notification.model';
import { CatalogService } from '../../../core/services/catalog.service';
import { NotificationService, notificationKey } from '../../../core/services/notification.service';
import { ErrorBanner } from '../../../shared/error-banner/error-banner';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

@Component({
  selector: 'app-notification-bell',
  imports: [StatusBadge, ErrorBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.css',
})
export class NotificationBell {
  protected readonly notifications = inject(NotificationService);
  protected readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  protected readonly open = signal(false);
  protected readonly keyOf = notificationKey;

  toggle(): void {
    this.open.update((v) => !v);
  }

  close(): void {
    this.open.set(false);
  }

  protected select(notification: Notification): void {
    this.notifications.markRead(notification);
    this.close();
    const entry = this.catalog.findById(notification.upload_id);
    if (entry?.availability_status === 'ready') {
      this.router.navigate(['/watch', entry.upload_id]);
    } else if (!entry) {
      // Entry not in the loaded list yet (or catalog was down) — refresh so it shows up.
      this.catalog.load();
    }
  }
}
