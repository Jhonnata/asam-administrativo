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
  templateUrl: './autocomplete.component.html',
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

  /** Limpa o campo para escolher o próximo, quando quem usa junta vários. */
  reset(): void {
    this.requests++;
    this.value.set(null);
    this.text.set('');
    this.term.set('');
    this.options.set([]);
    this.loading.set(false);
    this.open.set(false);
  }

  reopen(): void {
    if (!this.value()) this.open.set(true);
  }

  choose(option: AutocompleteOption): void {
    this.text.set(option.text);
    this.open.set(false);
    /* Por último: quem junta vários limpa o campo assim que recebe a escolha. */
    this.value.set(option);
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
