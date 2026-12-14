import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { SiteSlider, SiteSliderBody } from '../../models/site-slider.models';
import { LAYER_POSITIONS, SLIDER_TEMPLATES } from '../../configs/site-slider.configs';
/** Cadastro e edição (slide). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-site-slider-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  templateUrl: './site-slider-form.component.html',
})
export class SiteSliderFormComponent implements OnInit {
  readonly record = input<SiteSlider | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<SiteSliderBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());
  readonly templates = SLIDER_TEMPLATES;
  readonly positions = LAYER_POSITIONS;

  value = {
    name: '' as string,
    title: '' as string,
    caption: '' as string,
    template: 'full-image' as string | number | null,
    order: null as number | string | null,
    image_slider: '' as string,
    image_layer: '' as string,
    layer_position: null as string | number | null,
    read_more_button: '' as string,
    read_more_button_link: '' as string,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      name: String(record.name ?? ''),
      title: String(record.title ?? ''),
      caption: String(record.caption ?? ''),
      template: record.template ?? null,
      order: record.order ?? null,
      image_slider: String(record.image_slider ?? ''),
      image_layer: String(record.image_layer ?? ''),
      layer_position: record.layer_position ?? null,
      read_more_button: String(record.read_more_button ?? ''),
      read_more_button_link: String(record.read_more_button_link ?? ''),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.name.trim());
  }

  save(): void {
    this.submitted.emit({
      name: this.value.name.trim(),
      title: this.value.title.trim() || null,
      caption: this.value.caption.trim() || null,
      template: this.value.template === '' ? null : this.value.template,
      order: this.value.order === '' || this.value.order === null ? null : Number(this.value.order),
      image_slider: this.value.image_slider.trim() || null,
      image_layer: this.value.image_layer.trim() || null,
      layer_position: this.value.layer_position === '' ? null : this.value.layer_position,
      read_more_button: this.value.read_more_button.trim() || null,
      read_more_button_link: this.value.read_more_button_link.trim() || null,
      activated: this.value.activated,
    });
  }
}
