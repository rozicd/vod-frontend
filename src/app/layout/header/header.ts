import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { LibraryFilterService } from '../../core/services/library-filter.service';
import { NotificationBell } from '../../features/notifications/notification-bell/notification-bell';

@Component({
  selector: 'app-header',
  imports: [RouterLink, NotificationBell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  protected readonly filters = inject(LibraryFilterService);
  private readonly router = inject(Router);

  protected onQuery(value: string): void {
    this.filters.query.set(value);
    this.router.navigate(['/']);
  }
}
