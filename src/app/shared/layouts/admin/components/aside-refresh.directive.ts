import { ChangeDetectorRef, DestroyRef, Directive, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AsideService } from '@algures/components';
import { merge } from 'rxjs';

/**
 * O `alg-custom-aside` atualiza `entries`/`title` por subscription e conta com o zone.js para redesenhar
 * (o dashprocess usa zone). Este app é zoneless: a diretiva, no host do aside, recebe o ChangeDetectorRef
 * dele e marca para atualizar sempre que as entradas ou o título mudam.
 */
@Directive({ selector: 'alg-custom-aside[appAsideRefresh]', standalone: true })
export class AsideRefreshDirective {
  constructor() {
    const cdr = inject(ChangeDetectorRef);
    const aside = inject(AsideService);
    merge(aside.entries$('custom'), aside.customTitle, aside.title)
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      // a subscription do próprio aside roda antes ou depois desta; o microtask garante que o valor novo já está nele
      .subscribe(() => queueMicrotask(() => cdr.markForCheck()));
  }
}
