import { Partnership } from '../../components/partnership/partnership';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  imports: [Partnership, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {}
