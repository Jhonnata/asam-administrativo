import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { initials } from '../../../../core/format';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { PhotoCropComponent } from '../../../../shared/components/photo-crop/photo-crop.component';
import { Employee, Option } from '../../employee.models';

/** Cadastro de funcionário; a foto só pode ser enviada depois de criado. */
@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, PhotoCropComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="employee-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        @if (record(); as employee) {
          <div class="flex items-center gap-3.5">
            @if (photo()) {<img [src]="photo()" alt="Foto de {{ employee.name }}" class="size-16 rounded-full object-cover border border-line" />}
            @else {<span [class]="ui.cellAvatar + ' size-16! text-[18px]!'">{{ initials(employee.name) }}</span>}
            <div class="flex flex-col gap-1.5">
              <label [class]="ui.btnOutline + ' w-fit'">
                {{ uploading() ? 'Enviando…' : 'Trocar foto' }}
                <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" (change)="choose($event)" [disabled]="uploading()" data-testid="photo-file" />
              </label>
              <span class="text-[11px] text-ink-3">JPG, PNG ou WebP. Você recorta antes de enviar.</span>
            </div>
          </div>
          @if (pending(); as file) {
            <app-photo-crop [file]="file" (cropped)="upload($event)" (cancelled)="pending.set(null)" />
          }
        }
        <div>
          <alg-input label="Nome" mode="floating-label" name="name" [(ngModel)]="name" maxlength="200" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div>
          <alg-select-box label="Departamento" mode="floating-label" name="department" [data]="departments()" field-value="id" field-text="name" [(ngModel)]="departmentId" [filter]="true" dropdown-parent="body" data-testid="field-department" />
          @if (errors()['department_id']) {<div [class]="ui.fieldError">{{ errors()['department_id'] }}</div>}
        </div>
        <div>
          <alg-select-box label="Profissão" mode="floating-label" name="designation" [data]="designations()" field-value="id" field-text="name" [(ngModel)]="designationId" [filter]="true" dropdown-parent="body" data-testid="field-designation" />
          @if (errors()['designation_id']) {<div [class]="ui.fieldError">{{ errors()['designation_id'] }}</div>}
        </div>
        <alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" />
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !name.trim() || !departmentId || !designationId" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class EmployeeFormComponent implements OnInit {
  readonly ui = ui;
  readonly initials = initials;
  readonly record = input<Employee | null>(null);
  readonly departments = input.required<Option[]>();
  readonly designations = input.required<Option[]>();
  readonly saved = output<Employee>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  name = '';
  departmentId: number | null = null;
  designationId: number | null = null;
  activated = true;
  readonly photo = signal<string | null>(null);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  /** Foto escolhida, aguardando o recorte. */
  readonly pending = signal<File | null>(null);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = record.name;
    this.departmentId = record.department_id;
    this.designationId = record.designation_id;
    this.activated = record.activated;
    this.photo.set(record.photo_url);
  }

  choose(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.pending.set(input.files?.[0] ?? null);
    input.value = '';
  }

  async upload(file: File): Promise<void> {
    const record = this.record();
    if (!record) return;
    this.pending.set(null);
    this.uploading.set(true);
    this.error.set(null);
    try {
      const result = await this.api.upload<{ photo_url?: string | null }>(`employees/${record.id}/photo`, 'photo', file);
      this.photo.set(result.photo_url ?? URL.createObjectURL(file));
      this.saved.emit(record);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível enviar a foto.'));
    } finally {
      this.uploading.set(false);
    }
  }

  async save(): Promise<void> {
    const body = { name: this.name.trim(), department_id: this.departmentId, designation_id: this.designationId, activated: this.activated };
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      const record = this.record();
      const result = record ? await this.api.update<Employee>('employees', record.id, body) : await this.api.create<Employee>('employees', body);
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}
