import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { CatalogEntry } from '../../../core/models/catalog.model';
import { bestResolution } from '../../../core/models/catalog.utils';

@Component({
  selector: 'app-up-next',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './up-next.html',
  styleUrl: './up-next.css',
})
export class UpNext {
  readonly entries = input.required<readonly CatalogEntry[]>();
  readonly selected = output<CatalogEntry>();

  protected readonly best = bestResolution;
}
