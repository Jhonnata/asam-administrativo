import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';

/** Edita o selo do matriculado: horário (turma de ambientação) e carga do contrato (turma de empresa). */
@Component({
  selector: 'app-subscriber-schedule',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="subscriber-schedule">
      <div [class]="ui.asideBody">
        @if (field() === 'class_time') {
          <alg-input mode="floating-label" label="Informe o Horário" placeholder="ex.: 08:00" name="value" [(ngModel)]="value" data-testid="subscriber-schedule-input" />
        } @else {
          <alg-select-box mode="floating-label" label="Carga do contrato" dropdown-parent="body" [data]="workloads" field-value="id" field-text="text" name="value" [(ngModel)]="value" data-testid="subscriber-schedule-select" />
        }
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
      </div>
      <div [class]="ui.asideFooter"><button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="subscriber-schedule-save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button></div>
    </form>
  `,
})
export class SubscriberScheduleComponent implements OnInit {
  readonly ui = ui;
  readonly workloads = [{ id: '4H', text: '4H' }, { id: '6H', text: '6H' }];
  readonly classId = input.required<PublicId>();
  readonly apprenticeId = input.required<number>();
  readonly field = input.required<'class_time' | 'contract_workload'>();
  readonly current = input<string | null>(null);
  readonly saved = output<void>();
  private readonly api = inject(ApiResource);

  value: string | null = null;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void { this.value = this.current(); }

  async save(): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.api.update(`classes/${this.classId()}/subscribers`, String(this.apprenticeId()), { [this.field()]: String(this.value ?? '').trim() || null });
      this.saved.emit();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
