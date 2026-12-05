import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { CatalogService } from './core/services/catalog.service';
import { PlaybackService } from './core/services/playback.service';
import { Header } from './layout/header/header';
import { ErrorBanner } from './shared/error-banner/error-banner';

/** Application shell: header, global error banners, routed page. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, ErrorBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly catalog = inject(CatalogService);
  protected readonly playback = inject(PlaybackService);
}
