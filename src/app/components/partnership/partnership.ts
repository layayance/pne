import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-partnership',
  imports: [RouterLink],
  templateUrl: './partnership.html',
  styleUrl: './partnership.scss',
})
export class Partnership {
  readonly detailed = input(false);
}
