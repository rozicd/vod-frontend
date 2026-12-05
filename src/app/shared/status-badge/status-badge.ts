import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Status pill — same semantics for catalog and notification statuses. */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="status" [class]="'status-' + status()">{{ status() }}</span>`,
  styleUrl: './status-badge.css',
})
export class StatusBadge {
  readonly status = input.required<string>();
}
