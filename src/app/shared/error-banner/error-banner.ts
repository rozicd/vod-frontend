import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-error-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (message(); as text) {
    <p class="error" role="alert">{{ text }}</p>
  }`,
  styleUrl: './error-banner.css',
})
export class ErrorBanner {
  readonly message = input<string | null>(null);
}
