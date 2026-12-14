import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { SiteFaq, SiteFaqBody } from '../../models/site-faq.models';

/** Cadastro e edição (pergunta frequente). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-site-faq-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, ToggleSwitchComponent],
  templateUrl: './site-faq-form.component.html',
})
export class SiteFaqFormComponent implements OnInit {
  readonly record = input<SiteFaq | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<SiteFaqBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    category: '' as string,
    order: null as number | string | null,
    question: '' as string,
    answer: '' as string,
    show_home: false as boolean,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      category: String(record.category ?? ''),
      order: record.order ?? null,
      question: String(record.question ?? ''),
      answer: String(record.answer ?? ''),
      show_home: Boolean(record.show_home),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.category.trim()) && Boolean(this.value.question.trim()) && Boolean(this.value.answer.trim());
  }

  save(): void {
    this.submitted.emit({
      category: this.value.category.trim(),
      order: this.value.order === '' || this.value.order === null ? null : Number(this.value.order),
      question: this.value.question.trim(),
      answer: this.value.answer.trim(),
      show_home: this.value.show_home,
      activated: this.value.activated,
    });
  }
}
