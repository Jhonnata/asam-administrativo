import { Component } from '@angular/core';
import { TeachingIndicatorsComponent } from '../../components/teaching-indicators/teaching-indicators.component';

/** Página "Indicadores de ensino" (item do menu; exige a permissão de consultar relatórios). */
@Component({
  selector: 'app-teaching-indicators-page',
  standalone: true,
  imports: [TeachingIndicatorsComponent],
  template: `<app-teaching-indicators />`,
})
export class TeachingIndicatorsPageComponent {}
