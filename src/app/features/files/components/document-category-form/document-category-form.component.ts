import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';

import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { DocumentCategory, DocumentCategoryBody } from '../../models/document-category.models';

/** Cadastro e edição (categoria de documento). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-document-category-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, ToggleSwitchComponent],
  templateUrl: './document-category-form.component.html',
})
export class DocumentCategoryFormComponent implements OnInit {
  readonly record = input<DocumentCategory | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<DocumentCategoryBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    name: '' as string,
    visible_to_apprentice: false as boolean,
    visible_to_partner: false as boolean,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      visible_to_apprentice: Boolean(record.visible_to_apprentice),
      visible_to_partner: Boolean(record.visible_to_partner),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.name.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      visible_to_apprentice: this.value.visible_to_apprentice,
      visible_to_partner: this.value.visible_to_partner,
      activated: this.value.activated,
    } as DocumentCategoryBody);
  }
}
