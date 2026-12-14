import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { SiteMenuItem, SiteMenuItemBody } from '../../models/site-menu-item.models';

/** Cadastro e edição (item do menu). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-site-menu-item-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  templateUrl: './site-menu-item-form.component.html',
})
export class SiteMenuItemFormComponent implements OnInit {
  readonly record = input<SiteMenuItem | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<SiteMenuItemBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());
  readonly parents = input.required<{ id: string | number; text: string }[]>();

  value = {
    title: '' as string,
    router_link: '' as string,
    parent: null as string | number | null,
    icon: '' as string,
    tags: '' as string,
    order: null as number | string | null,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      title: String(record.title ?? ''),
      router_link: String(record.router_link ?? ''),
      parent: record.parent ?? null,
      icon: String(record.icon ?? ''),
      tags: String(record.tags ?? ''),
      order: record.order ?? null,
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.title.trim());
  }

  save(): void {
    this.submitted.emit({
      title: this.value.title.trim(),
      router_link: this.value.router_link.trim() || null,
      parent: this.value.parent === '' ? null : this.value.parent,
      icon: this.value.icon.trim() || null,
      tags: this.value.tags.trim() || null,
      order: this.value.order === '' || this.value.order === null ? null : Number(this.value.order),
      activated: this.value.activated,
    });
  }
}
