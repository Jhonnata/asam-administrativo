import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, RichTextComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { AsideFormComponent } from '@shared/components/aside-form/aside-form.component';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';
import { News, NewsBody } from '../../models/news.models';
import { IMAGE_POSITIONS } from '../../configs/news.configs';
/** Cadastro e edição (notícia). Só preenche e devolve os campos; quem grava é a página. */
@Component({
  selector: 'app-news-form',
  standalone: true,
  imports: [AsideFormComponent, FormsModule, InputComponent, RichTextComponent, SelectBox, ToggleSwitchComponent],
  templateUrl: './news-form.component.html',
})
export class NewsFormComponent implements OnInit {
  readonly record = input<News | null>(null);
  /** Andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<FormState>>();

  readonly submitted = output<NewsBody>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly caption = 'block mb-1.5 text-ink-3 text-[10px] font-semibold tracking-[.045em] uppercase';
  readonly view = computed(() => this.state()());
  readonly positions = IMAGE_POSITIONS;

  value = {
    title: '' as string,
    slug: '' as string,
    caption: '' as string,
    content: '' as string,
    tags: '' as string,
    image: '' as string,
    image_type: 'top' as string | number | null,
    video: '' as string,
    read_more_button: '' as string,
    activated: true as boolean,
  };

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.value = {
      title: String(record.title ?? ''),
      slug: String(record.slug ?? ''),
      caption: String(record.caption ?? ''),
      content: String(record.content ?? ''),
      tags: String(record.tags ?? ''),
      image: String(record.image ?? ''),
      image_type: record.image_type ?? null,
      video: String(record.video ?? ''),
      read_more_button: String(record.read_more_button ?? ''),
      activated: Boolean(record.activated ?? true),
    };
  }

  valid(): boolean {
    return Boolean(this.value.title.trim()) && Boolean(this.value.content.trim());
  }

  save(): void {
    this.submitted.emit({
      title: this.value.title.trim(),
      slug: this.value.slug.trim() || null,
      caption: this.value.caption.trim() || null,
      content: this.value.content.trim(),
      tags: this.value.tags.trim() || null,
      image: this.value.image.trim() || null,
      image_type: this.value.image_type === '' ? null : this.value.image_type,
      video: this.value.video.trim() || null,
      read_more_button: this.value.read_more_button.trim() || null,
      activated: this.value.activated,
    });
  }
}
