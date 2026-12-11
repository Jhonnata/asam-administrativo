import { TemplatePortal } from '@angular/cdk/portal';
import { DestroyRef, inject, Injectable, TemplateRef, ViewContainerRef } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';

/**
 * Abre num aside um trecho (`ng-template`) da própria tela, com o estado dela. Formulários nunca abrem no meio da
 * página. Devolve a função que fecha.
 */
@Injectable({ providedIn: 'root' })
export class TemplateAside {
  private readonly aside = inject(AsideService);

  open(template: TemplateRef<unknown>, view: ViewContainerRef, title: string, size: EAsideCustomSize = EAsideCustomSize.w40, onClose?: () => void): () => void {
    let open = true;
    const id = this.aside.setPortal(new TemplatePortal(template, view), { title, target: 'custom', size, id: title, onAfterClose: () => { open = false; onClose?.(); } });
    const close = (): void => { if (open) this.aside.closeById(id, 'custom'); };
    view.injector.get(DestroyRef).onDestroy(close);
    return close;
  }
}
