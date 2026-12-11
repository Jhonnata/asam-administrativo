import { Component, inject } from '@angular/core';
import { TeachingIndicatorsComponent } from '../../components/teaching-indicators/teaching-indicators.component';
import { TeachingIndicatorsStore } from '../../states/teaching-indicators.store';

/** Página "Indicadores de ensino" (item do menu; exige a permissão de consultar relatórios). */
@Component({
  selector: 'app-teaching-indicators-page',
  standalone: true,
  imports: [TeachingIndicatorsComponent],
  providers: [TeachingIndicatorsStore],
  templateUrl: './teaching-indicators-page.component.html',
})
export class TeachingIndicatorsPageComponent {
  readonly store = inject(TeachingIndicatorsStore);

  constructor() { void this.store.load(); }
}
