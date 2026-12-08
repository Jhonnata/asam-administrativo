import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ApprenticeProfileComponent } from '../../components/apprentice-profile/apprentice-profile.component';
import { ApprenticeRow } from '../../models/apprentice.models';

@Component({
  selector: 'app-apprentice-profile-page',
  standalone: true,
  imports: [RouterLink, ApprenticeProfileComponent],
  templateUrl: './apprentice-profile-page.component.html',
  styleUrl: './apprentice-profile-page.component.css',
})
export class ApprenticeProfilePageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly id = toSignal(this.route.paramMap.pipe(map(params => params.get('id') ?? '')), { initialValue: this.route.snapshot.paramMap.get('id') ?? '' });
  readonly initialTab = toSignal(this.route.queryParamMap.pipe(map(params => params.get('aba') ?? 'about')), { initialValue: this.route.snapshot.queryParamMap.get('aba') ?? 'about' });
  readonly seed = (inject(Router).currentNavigation()?.extras.state?.['row'] as ApprenticeRow | undefined)
    ?? (history.state?.row as ApprenticeRow | undefined)
    ?? null;
}
