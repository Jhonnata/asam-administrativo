import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { SiteTestimonial, SiteTestimonialBody } from '../../models/site-testimonial.models';

/** Cadastro e edição (depoimento). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-site-testimonial-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, ToggleSwitchComponent],
  templateUrl: './site-testimonial-form.component.html',
})
export class SiteTestimonialFormComponent implements OnInit {
  readonly record = input<SiteTestimonial | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<SiteTestimonialBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    name: 'Anônimo' as string,
    rate: 5 as number | string | null,
    text: '' as string,
    image: '' as string,
    order: null as number | string | null,
    is_partner: false as boolean,
    show_site: false as boolean,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      rate: record.rate ?? null,
      text: String(record.text ?? ''),
      image: String(record.image ?? ''),
      order: record.order ?? null,
      is_partner: Boolean(record.is_partner),
      show_site: Boolean(record.show_site),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.text.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      rate: this.value.rate === '' || this.value.rate === null ? null : Number(this.value.rate),
      text: this.value.text.trim(),
      image: this.value.image.trim() || null,
      order: this.value.order === '' || this.value.order === null ? null : Number(this.value.order),
      is_partner: this.value.is_partner,
      show_site: this.value.show_site,
      activated: this.value.activated,
    });
  }
}
