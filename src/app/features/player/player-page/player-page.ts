import { ChangeDetectionStrategy, Component, computed, effect, inject, input, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { CatalogEntry } from '../../../core/models/catalog.model';
import { entryMeta } from '../../../core/models/catalog.utils';
import { CatalogService } from '../../../core/services/catalog.service';
import { PlaybackService } from '../../../core/services/playback.service';
import { UpNext } from '../up-next/up-next';
import { VideoPlayer } from '../video-player/video-player';

@Component({
  selector: 'app-player-page',
  imports: [RouterLink, VideoPlayer, UpNext],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './player-page.html',
  styleUrl: './player-page.css',
})
export class PlayerPage {
  /** Bound from the `:id` route param (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly playback = inject(PlaybackService);
  private readonly catalog = inject(CatalogService);
  private readonly router = inject(Router);

  protected readonly entry = computed(() => this.catalog.findById(this.id()));
  protected readonly meta = computed(() => {
    const entry = this.entry();
    return entry ? entryMeta(entry) : '';
  });
  protected readonly upNext = computed(() =>
    this.catalog
      .entries()
      .filter((e) => e.availability_status === 'ready' && e.upload_id !== this.id())
      .slice(0, 5),
  );

  constructor() {
    // Start playback once per id, as soon as the catalog has the entry
    // (a direct visit to /watch/:id arrives before the list has loaded).
    let startedFor: string | null = null;
    effect(() => {
      const entry = this.entry();
      if (!entry || entry.upload_id === startedFor) {
        return;
      }
      if (entry.availability_status !== 'ready') {
        this.router.navigate(['/']);
        return;
      }
      startedFor = entry.upload_id;
      untracked(() =>
        this.playback.play(entry.upload_id, entry.title, undefined, () => this.router.navigate(['/'])),
      );
    });
  }

  protected open(entry: CatalogEntry): void {
    this.router.navigate(['/watch', entry.upload_id]);
  }

  protected changeQuality(entry: CatalogEntry, resolution: string): void {
    this.playback.play(entry.upload_id, entry.title, resolution);
  }
}
