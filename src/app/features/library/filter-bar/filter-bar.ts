import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LibraryFilterService, SORT_OPTIONS, STATUS_OPTIONS } from '../../../core/services/library-filter.service';
import { ChipGroup } from '../../../shared/chip-group/chip-group';

@Component({
  selector: 'app-filter-bar',
  imports: [ChipGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.css',
})
export class FilterBar {
  protected readonly filters = inject(LibraryFilterService);
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly sortOptions = SORT_OPTIONS;
}
