import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { SitePage, SitePageBody } from '../../models/site-page.models';

/** Cadastro e edição (página). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-site-page-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, ToggleSwitchComponent],
  templateUrl: './site-page-form.component.html',
})
export class SitePageFormComponent implements OnInit {
  readonly record = input<SitePage | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<SitePageBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());

  value = {
    title: '' as string,
    slug: '' as string,
    breadcrumbs: true as boolean,
    body: '' as string,
    links: '' as string,
    scripts: '' as string,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      title: String(record.title ?? ''),
      slug: String(record.slug ?? ''),
      breadcrumbs: Boolean(record.breadcrumbs ?? true),
      body: String(record.body ?? ''),
      links: String(record.links ?? ''),
      scripts: String(record.scripts ?? ''),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.title.trim());
  }

  save(): void {
    this.submitted.emit({
      title: this.value.title.trim(),
      slug: this.value.slug.trim() || null,
      breadcrumbs: this.value.breadcrumbs,
      body: this.value.body.trim() || null,
      links: this.value.links.trim() || null,
      scripts: this.value.scripts.trim() || null,
      activated: this.value.activated,
    });
  }
}
