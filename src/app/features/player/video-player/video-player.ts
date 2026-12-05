import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

import { RenditionRef } from '../../../core/models/catalog.model';

/** Presentational video element with a quality selector overlay. */
@Component({
  selector: 'app-video-player',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './video-player.html',
  styleUrl: './video-player.css',
})
export class VideoPlayer {
  readonly url = input<string | null>(null);
  readonly renditions = input<readonly RenditionRef[]>([]);
  readonly resolution = input<string | null>(null);
  readonly qualityChange = output<string>();

  protected readonly menuOpen = signal(false);

  protected choose(resolution: string): void {
    this.menuOpen.set(false);
    this.qualityChange.emit(resolution);
  }
}
