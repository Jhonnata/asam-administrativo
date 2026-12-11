import { Component, computed, input, OnInit, output, Signal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { initials } from '../../../../core/format';
import { PublicId } from '../../../../core/public-id';
import { PhotoCropComponent } from '../../../../shared/components/photo-crop/photo-crop.component';
import { ui } from '../../../../shared/ui/tw';
import { Employee, EmployeeFormState, EmployeeFormValue, Option } from '../../models/employee.models';

/** Cadastro de funcionário; a foto só pode ser enviada depois de criado. Quem grava é a página. */
@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, PhotoCropComponent],
  templateUrl: './employee-form.component.html',
})
export class EmployeeFormComponent implements OnInit {
  readonly record = input<Employee | null>(null);
  readonly departments = input.required<Option[]>();
  readonly designations = input.required<Option[]>();
  readonly state = input.required<Signal<EmployeeFormState>>();

  readonly submitted = output<EmployeeFormValue>();
  readonly photoCropped = output<File>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly initials = initials;
  readonly view = computed(() => this.state()());
  /** Foto escolhida, aguardando o recorte. */
  readonly pending = signal<File | null>(null);

  name = '';
  departmentId: PublicId | null = null;
  designationId: PublicId | null = null;
  activated = true;

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = record.name;
    this.departmentId = record.department_id;
    this.designationId = record.designation_id;
    this.activated = record.activated;
  }

  choose(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.pending.set(input.files?.[0] ?? null);
    input.value = '';
  }

  upload(file: File): void {
    this.pending.set(null);
    this.photoCropped.emit(file);
  }

  save(): void {
    const { name, departmentId, designationId, activated } = this;
    this.submitted.emit({ name, departmentId, designationId, activated });
  }
}
