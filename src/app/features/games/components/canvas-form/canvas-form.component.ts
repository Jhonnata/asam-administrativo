import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { ApiSelectComponent } from '@shared/components/api-select/api-select.component';
import { DatetimeFieldComponent } from '@shared/components/datetime-field/datetime-field.component';

import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { CanvasItem, CanvasItemBody } from '../../models/canvas.models';

/** Cadastro e edição (canvas). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-canvas-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, ToggleSwitchComponent, ApiSelectComponent, DatetimeFieldComponent],
  templateUrl: './canvas-form.component.html',
})
export class CanvasItemFormComponent implements OnInit {
  readonly record = input<CanvasItem | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<CanvasItemBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    name: '' as string,
    description: '' as string,
    help: '' as string,
    score: 0 as number | string | null,
    timeout: '' as string,
    class_id: null as string | number | null,
    lesson_id: null as string | number | null,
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
      help: String(record.help ?? ''),
      score: record.score ?? null,
      timeout: String(record.timeout ?? '').slice(0, 5),
      class_id: record.class_id ?? null,
      lesson_id: record.lesson_id ?? null,
      started_at: String(record.started_at ?? '').replace(' ', 'T').slice(0, 16),
      finish_at: String(record.finish_at ?? '').replace(' ', 'T').slice(0, 16),
      published: Boolean(record.published),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.name.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      description: this.value.description.trim() || null,
      help: this.value.help.trim() || null,
      score: this.value.score === '' || this.value.score === null ? null : Number(this.value.score),
      timeout: this.value.timeout || null,
      class_id: this.value.class_id === '' ? null : this.value.class_id,
      lesson_id: this.value.lesson_id === '' ? null : this.value.lesson_id,
      started_at: this.value.started_at ? this.value.started_at.replace('T', ' ') + ':00' : null,
      finish_at: this.value.finish_at ? this.value.finish_at.replace('T', ' ') + ':00' : null,
      published: this.value.published,
      activated: this.value.activated,
    } as CanvasItemBody);
  }
}
