import { Component, computed, input, OnInit, output, Signal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { FloatingTextareaComponent } from '@shared/components/floating-textarea/floating-textarea.component';
import { ui } from '@shared/ui/tw';
import { BLOCK_COLORS, EMPTY_BLOCK } from '../../configs/icon-blocks.configs';
import { SITE_ICON_GROUPS } from '../../configs/site-icons.configs';
import { IconBlockValue } from '../../models/site.models';

const LIMIT = 120;

/** "Cadastrar/Editar Bloco": título, cor, ícone da biblioteca do tema, botão e texto. */
@Component({
  selector: 'app-icon-block-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, FloatingTextareaComponent],
  templateUrl: './icon-block-form.component.html',
})
export class IconBlockFormComponent implements OnInit {
  readonly initial = input<IconBlockValue | null>(null);
  readonly saving = input.required<Signal<boolean>>();
  readonly error = input.required<Signal<string | null>>();
  readonly submitted = output<IconBlockValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly colors = BLOCK_COLORS;
  readonly groups = SITE_ICON_GROUPS.map((group, index) => ({ id: index, text: group.label }));
  value: IconBlockValue = { ...EMPTY_BLOCK };

  readonly group = signal(0);
  readonly search = signal('');
  /** Os ícones da categoria (ou de todas, quando há busca), limitados para a lista não pesar. */
  readonly icons = computed(() => {
    const term = this.search().trim().toLowerCase();
    const list = term ? SITE_ICON_GROUPS.flatMap(group => group.ids).filter(id => id.includes(term)) : SITE_ICON_GROUPS[this.group()].ids;
    return list.slice(0, LIMIT);
  });

  ngOnInit(): void {
    const initial = this.initial();
    if (initial) this.value = { ...initial };
    const current = SITE_ICON_GROUPS.findIndex(group => group.ids.includes(this.value.icon));
    if (current >= 0) this.group.set(current);
  }
}
