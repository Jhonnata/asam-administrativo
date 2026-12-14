import { Component, effect, input, output, Signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { FloatingTextareaComponent } from '@shared/components/floating-textarea/floating-textarea.component';
import { ui } from '@shared/ui/tw';
import { ReportEditorState, ReportValue } from '../../models/reports.models';

/** "Cadastrar/Editar Relatório": nome, permissão (vazio = todos), JSON da definição e descrição. */
@Component({
  selector: 'app-report-editor',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, FloatingTextareaComponent],
  templateUrl: './report-editor.component.html',
})
export class ReportEditorComponent {
  readonly state = input.required<Signal<ReportEditorState>>();
  readonly profiles = input.required<Signal<{ id: string; text: string }[]>>();
  readonly submitted = output<ReportValue>();
  readonly checked = output<string>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  value: ReportValue = { name: '', description: '', profiles: [], definition: '' };
  private filled = false;

  constructor() {
    effect(() => {
      const state = this.state()();
      if (!state.loading && !this.filled) {
        this.filled = true;
        untracked(() => { this.value = { ...state.value, profiles: [...state.value.profiles] }; });
      }
    });
  }
}
