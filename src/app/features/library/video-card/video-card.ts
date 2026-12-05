import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { CatalogEntry } from '../../../core/models/catalog.model';
import { bestResolution, entryMeta } from '../../../core/models/catalog.utils';

@Component({
  selector: 'app-video-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './video-card.html',
  styleUrl: './video-card.css',
})
export class VideoCard {
  readonly entry = input.required<CatalogEntry>();
  readonly selected = output<CatalogEntry>();

  protected readonly best = computed(() => bestResolution(this.entry()));
  protected readonly meta = computed(() => entryMeta(this.entry()));
}
