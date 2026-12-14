import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RichTextComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { ApiSelectComponent } from '@shared/components/api-select/api-select.component';

import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { Occurrence, OccurrenceBody } from '../../models/occurrence.models';

/** Cadastro e edição (ocorrência). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-occurrence-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, RichTextComponent, ApiSelectComponent],
  templateUrl: './occurrence-form.component.html',
})
export class OccurrenceFormComponent implements OnInit {
  readonly record = input<Occurrence | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<OccurrenceBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());
  readonly apprenticeText = (row: Record<string, unknown>): string => `${row['name']}${row['ra'] ? ' · ' + row['ra'] : ''}`;

  value = {
    apprentice_id: null as string | number | null,
    pendencies: '' as string,
    note: '' as string,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      apprentice_id: record.apprentice_id ?? null,
      pendencies: (record.pendencies ?? []).join('\n'),
      note: String(record.note ?? ''),
    };
  }

  valid(): boolean {
    return this.value.apprentice_id !== null && this.value.apprentice_id !== '';
  }

  save(): void {
    this.submitted.emit({
      ...(this.record() ? {} : { apprentice_id: this.value.apprentice_id === '' ? null : this.value.apprentice_id }),
      pendencies: this.value.pendencies.split('\n').map(line => line.trim()).filter(Boolean),
      note: this.value.note.trim() || null,
    } as OccurrenceBody);
  }
}
