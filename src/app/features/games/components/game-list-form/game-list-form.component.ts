import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { DatetimeFieldComponent } from '@shared/components/datetime-field/datetime-field.component';

import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { GameItem, GameItemBody } from '../../models/game-list.models';
import { GAME_STYLES, GAME_VIEWS } from '../../configs/game-list.configs';
/** Cadastro e edição (jogo). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-game-list-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, SelectBox, ToggleSwitchComponent, DatetimeFieldComponent],
  templateUrl: './game-list-form.component.html',
})
export class GameItemFormComponent implements OnInit {
  readonly record = input<GameItem | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<GameItemBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());
  readonly styles = GAME_STYLES;
  readonly views = GAME_VIEWS;

  value = {
    name: '' as string,
    description: '' as string,
    style: 'quiz' as string | number | null,
    view: 'default' as string | number | null,
    score: 0 as number | string | null,
    image_url: '' as string,
    started_at: '' as string,
    finish_at: '' as string,
    published: false as boolean,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      description: String(record.description ?? ''),
      style: record.style ?? null,
      view: record.view ?? null,
      score: record.score ?? null,
      image_url: String(record.image_url ?? ''),
      started_at: String(record.started_at ?? '').replace(' ', 'T').slice(0, 16),
      finish_at: String(record.finish_at ?? '').replace(' ', 'T').slice(0, 16),
      published: Boolean(record.published),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.name.trim()) && this.value.style !== null && this.value.style !== '';
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      description: this.value.description.trim() || null,
      style: this.value.style === '' ? null : this.value.style,
      view: this.value.view === '' ? null : this.value.view,
      score: this.value.score === '' || this.value.score === null ? null : Number(this.value.score),
      image_url: this.value.image_url.trim() || null,
      started_at: this.value.started_at ? this.value.started_at.replace('T', ' ') + ':00' : null,
      finish_at: this.value.finish_at ? this.value.finish_at.replace('T', ' ') + ':00' : null,
      published: this.value.published,
      activated: this.value.activated,
    } as GameItemBody);
  }
}
