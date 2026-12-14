import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-modulo-indisponivel',
  standalone: true,
  templateUrl: './modulo-indisponivel.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModuloIndisponivelComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly returnTo = this.route.snapshot.queryParamMap.get('returnTo') ?? '/dashboard';

  retry(): void {
    void this.router.navigateByUrl(this.returnTo);
  }
}