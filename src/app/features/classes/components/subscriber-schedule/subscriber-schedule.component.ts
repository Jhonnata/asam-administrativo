import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';
import { CONTRACT_WORKLOADS } from '../../configs/class-form.configs';
import { SubscriberScheduleStore } from '../../states/subscriber-schedule.store';

/**
 * Edita o selo do matriculado: horário (turma de ambientação) e carga do contrato (turma de empresa).
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-subscriber-schedule',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox],
  providers: [SubscriberScheduleStore],
  templateUrl: './subscriber-schedule.component.html',
})
export class SubscriberScheduleComponent implements OnInit {
  readonly ui = ui;
  readonly workloads = CONTRACT_WORKLOADS;
  readonly classId = input.required<PublicId>();
  readonly apprenticeId = input.required<PublicId>();
  readonly field = input.required<'class_time' | 'contract_workload'>();
  readonly current = input<string | null>(null);
  readonly saved = output<void>();
  private readonly store = inject(SubscriberScheduleStore);

  value: string | null = null;
  readonly saving = this.store.saving;
  readonly error = this.store.error;

  ngOnInit(): void { this.value = this.current(); }

  async save(): Promise<void> {
    if (await this.store.save(this.classId(), this.apprenticeId(), { [this.field()]: String(this.value ?? '').trim() || null })) this.saved.emit();
  }
}
