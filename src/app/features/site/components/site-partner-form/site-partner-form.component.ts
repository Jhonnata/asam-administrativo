import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { SitePartner, SitePartnerBody } from '../../models/site-partner.models';

/** Cadastro e edição (parceiro do site). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-site-partner-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, ToggleSwitchComponent],
  templateUrl: './site-partner-form.component.html',
})
export class SitePartnerFormComponent implements OnInit {
  readonly record = input<SitePartner | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<SitePartnerBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    name: '' as string,
    image: '' as string,
    description: '' as string,
    emphasis: false as boolean,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      image: String(record.image ?? ''),
      description: String(record.description ?? ''),
      emphasis: Boolean(record.emphasis),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.name.trim()) && Boolean(this.value.image.trim()) && Boolean(this.value.description.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      image: this.value.image.trim(),
      description: this.value.description.trim(),
      emphasis: this.value.emphasis,
      activated: this.value.activated,
    });
  }
}
