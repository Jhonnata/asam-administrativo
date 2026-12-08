import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '@algures/components';

/** Item achado na busca: `group` e `kind` distinguem de onde veio (candidato ou aprendiz, por exemplo). */
export interface AutocompleteOption {
  id: string | number;
  text: string;
  sub?: string;
  group?: string;
  kind?: string;
}

/**
 * Campo de busca ao digitar: o usuário começa a escrever e a lista aparece embaixo do campo; escolher um item fixa o valor.
 * Digitar de novo solta a escolha. Setas, Enter e Esc funcionam. A busca em si (`search`) é de quem usa.
 */
@Component({
  selector: 'app-autocomplete',
  standalone: true,
  imports: [FormsModule, InputComponent, CdkOverlayOrigin, CdkConnectedOverlay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div cdkOverlayOrigin #origin="cdkOverlayOrigin" (keydown)="key($event)">
      <alg-input mode="floating-label" [label]="label()" autocomplete="off" name="autocomplete" [ngModel]="text()" (ngModelChange)="typing($event)" (focusin)="reopen()" data-testid="autocomplete-input" />
    </div>
    <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="open()" [cdkConnectedOverlayWidth]="origin.elementRef.nativeElement.offsetWidth"
                 (overlayOutsideClick)="outside($event, origin.elementRef.nativeElement)" (detach)="open.set(false)">
      <div class="mt-1 max-h-72 overflow-y-auto rounded-[8px] border border-line bg-card py-1 shadow-lg" role="listbox" data-testid="autocomplete-list">
        @if (loading()) {
          <div class="px-3 py-2 text-[12px] text-ink-3">Buscando…</div>
        } @else {
          @for (option of options(); track option.kind + '-' + option.id; let index = $index) {
            <button type="button" role="option" class="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-[12.5px] text-ink hover:bg-chip"
                    [class.bg-chip]="active() === index" [attr.aria-selected]="active() === index" [attr.data-testid]="'option-' + option.kind + '-' + option.id" (mousedown)="$event.preventDefault()" (click)="choose(option)">
              <span class="min-w-0 flex-1 truncate">{{ option.text }}@if (option.sub) { <span class="ml-1.5 text-[11px] text-ink-3">{{ option.sub }}</span> }</span>
              @if (option.group) { <span class="shrink-0 rounded-[20px] bg-unip-light px-2 py-0.5 text-[10px] font-semibold text-unip">{{ option.group }}</span> }
            </button>
          } @empty {
            <div class="px-3 py-2 text-[12px] text-ink-3">{{ term().length < minLength() ? 'Digite ' + minLength() + ' letras ou mais para pesquisar.' : 'Nenhum resultado.' }}</div>
          }
        }
      </div>
    </ng-template>
  `,
})
export class AutocompleteComponent {
  readonly label = input('');
  readonly search = input.required<(term: string) => Promise<AutocompleteOption[]>>();
  readonly minLength = input(2);
  /** Item escolhido (ou `null`). */
  readonly value = model<AutocompleteOption | null>(null);

  readonly text = signal('');
  readonly term = signal('');
  readonly options = signal<AutocompleteOption[]>([]);
  readonly loading = signal(false);
  readonly open = signal(false);
  readonly active = signal(0);

  private timer: ReturnType<typeof setTimeout> | undefined;
  private requests = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    effect(() => {
      const value = this.value();
      if (value) this.text.set(value.text);
    });
  }

  typing(text: string): void {
    this.text.set(text);
    this.term.set(text.trim());
    if (this.value()) this.value.set(null);
    clearTimeout(this.timer);
    this.open.set(true);
    if (this.term().length < this.minLength()) {
      this.requests++;
      this.options.set([]);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.timer = setTimeout(() => void this.run(this.term()), 300);
  }

  reopen(): void {
    if (!this.value()) this.open.set(true);
  }

  choose(option: AutocompleteOption): void {
    this.value.set(option);
    this.text.set(option.text);
    this.open.set(false);
  }

  key(event: KeyboardEvent): void {
    const last = this.options().length - 1;
    if (event.key === 'Escape' && this.open()) { event.stopPropagation(); this.open.set(false); return; }
    if (!this.open() || last < 0) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); this.active.update(index => Math.min(index + 1, last)); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); this.active.update(index => Math.max(index - 1, 0)); }
    else if (event.key === 'Enter') { event.preventDefault(); this.choose(this.options()[this.active()]); }
  }

  outside(event: MouseEvent, origin: HTMLElement): void {
    if (!origin.contains(event.target as Node)) this.open.set(false);
  }

  private async run(term: string): Promise<void> {
    const request = ++this.requests;
    try {
      const found = await this.search()(term);
      if (request !== this.requests) return;
      this.options.set(found);
    } catch {
      if (request !== this.requests) return;
      this.options.set([]);
    }
    this.active.set(0);
    this.loading.set(false);
  }
}
