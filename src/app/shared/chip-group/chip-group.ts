import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** A labelled row of mutually exclusive filter chips. */
@Component({
  selector: 'app-chip-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chip-group.html',
  styleUrl: './chip-group.css',
})
export class ChipGroup {
  readonly label = input.required<string>();
  readonly options = input.required<readonly string[]>();
  readonly selected = input.required<string>();
  readonly selectedChange = output<string>();
}
