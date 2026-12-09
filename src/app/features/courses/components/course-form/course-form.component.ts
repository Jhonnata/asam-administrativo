import { HttpClient } from '@angular/common/http';
import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';

interface Option { id: number; name: string }

/**
 * Cadastro do curso como no legado: nome, modalidade, duração em horas, modelo de certificado e, na criação,
 * as atividades socioeducativas (obrigatórias). A v2 ainda guarda carga teórica/prática e o curso seguinte.
 */
@Component({
  selector: 'app-course-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input mode="floating-label" label="Nome do Curso *" name="name" maxlength="255" autocomplete="off" placeholder="Curso  ex.: Desenvolvimento Web" [(ngModel)]="name" (ngModelChange)="clearError('name')" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <div>
            <alg-select-box mode="floating-label" label="Modalidade *" placeholder="Selecione" dropdown-parent="body" [data]="modalities()" field-value="id" field-text="name" name="modality" [(ngModel)]="modalityId" (ngModelChange)="clearError('modality_id')" data-testid="field-modality_id" />
            @if (errors()['modality_id']) {<div [class]="ui.fieldError">{{ errors()['modality_id'] }}</div>}
          </div>
          <div>
            <alg-input mode="floating-label" label="Duração do Curso (h) *" name="duration" type="number" min="1" placeholder="ex.: 200" [(ngModel)]="duration" (ngModelChange)="clearError('duration')" data-testid="field-duration" />
            @if (errors()['duration']) {<div [class]="ui.fieldError">{{ errors()['duration'] }}</div>}
          </div>
        </div>
        @if (!record()) {
          <div>
            <alg-select-box mode="floating-label" label="Atividades Socioeducativa *" placeholder="Pesquisar Atividade Socioeducativa na base de dados" dropdown-parent="body" [multiple]="true" [filter]="true" [data]="subjects()" field-value="id" field-text="name" name="subjects" [(ngModel)]="subjectIds" (ngModelChange)="clearError('subjects')" data-testid="field-subjects" />
            @if (errors()['subjects']) {<div [class]="ui.fieldError">{{ errors()['subjects'] }}</div>}
          </div>
        }
        <alg-select-box mode="floating-label" label="Modelo Certificado" placeholder="Selecione" dropdown-parent="body" [data]="certificates()" field-value="id" field-text="name" name="certificate" [(ngModel)]="certificateId" data-testid="field-certificate_id" />
        <alg-select-box mode="floating-label" label="Evolui para o curso" placeholder="Nenhum" dropdown-parent="body" [filter]="true" [data]="nextCourses()" field-value="id" field-text="name" name="evolves" [(ngModel)]="evolvesToId" data-testid="field-evolves_to_id" />
        <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <alg-input mode="floating-label" label="Carga teórica (h)" name="theoretical" type="number" min="0" [(ngModel)]="theoretical" data-testid="field-duration_theoretical" />
          <alg-input mode="floating-label" label="Carga prática (h)" name="practical" type="number" min="0" [(ngModel)]="practical" data-testid="field-duration_practical" />
        </div>
        @if (record()) {<alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />}
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class CourseFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);
  private readonly aside = inject(AsideService);

  name = '';
  modalityId: number | null = null;
  duration: number | string | null = null;
  certificateId: number | null = null;
  evolvesToId: number | null = null;
  theoretical: number | string | null = null;
  practical: number | string | null = null;
  activated = true;
  subjectIds: number[] = [];
  readonly modalities = signal<Option[]>([]);
  readonly certificates = signal<Option[]>([]);
  readonly subjects = signal<Option[]>([]);
  readonly nextCourses = signal<Option[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  async ngOnInit(): Promise<void> {
    const record = this.record();
    if (record) {
      this.name = String(record['name'] ?? '');
      this.modalityId = (record['modality_id'] ?? record['modality']?.id ?? null) as number | null;
      this.duration = (record['duration'] ?? null) as number | null;
      this.certificateId = (record['certificate_id'] ?? null) as number | null;
      this.evolvesToId = (record['evolves_to_id'] ?? null) as number | null;
      this.theoretical = (record['duration_theoretical'] ?? null) as number | null;
      this.practical = (record['duration_practical'] ?? null) as number | null;
      this.activated = record['activated'] !== false;
    }
    const [modalities, certificates, subjects, courses] = await Promise.all([
      this.api.all<Option>('modalities', { active: 1 }).catch(() => []),
      this.api.all<Option>('certificates', { active: 1 }).catch(() => []),
      record ? Promise.resolve([]) : this.api.all<Option>('subjects', { active: 1 }).catch(() => []),
      this.api.all<Option>('courses', { active: 1 }).catch(() => []),
    ]);
    this.modalities.set(modalities);
    this.certificates.set(certificates);
    this.subjects.set(subjects);
    this.nextCourses.set(courses.filter(course => course.id !== record?.['id']));
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar o nome do curso.';
    if (!this.modalityId) problems['modality_id'] = 'Você deve informar a modalidade do curso.';
    if (this.duration === null || this.duration === '' || Number(this.duration) < 1) problems['duration'] = 'Você deve informar a duração do curso.';
    if (!record && !this.subjectIds.length) problems['subjects'] = 'Você deve informar as disciplinas.';
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const number = (value: number | string | null) => (value === null || value === '' ? null : Number(value));
    const body: Record<string, unknown> = {
      name: this.name.trim(), modality_id: this.modalityId, duration: number(this.duration), certificate_id: this.certificateId ?? null,
      evolves_to_id: this.evolvesToId ?? null, duration_theoretical: number(this.theoretical), duration_practical: number(this.practical),
    };
    this.saving.set(true);
    this.error.set(null);
    try {
      let result: CrudRow;
      if (record) {
        result = await this.api.update<CrudRow>('courses', record['id'] as number, { ...body, activated: this.activated });
      } else {
        result = await this.api.create<CrudRow>('courses', body);
        // as atividades escolhidas entram no curso logo depois (a v2 liga uma a uma)
        for (const subject of this.subjectIds) {
          await firstValueFrom(this.http.put(apiUrl(`courses/${result['id']}/subjects/${subject}`), {}));
        }
      }
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  clearError(key: string): void {
    if (this.errors()[key]) this.errors.update(({ [key]: _, ...rest }) => rest);
  }

  close(): void { this.aside.close('custom'); }
}
