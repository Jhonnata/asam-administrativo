import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { PublicId } from '../../../../core/public-id';
import { CourseFormStore } from '../../states/course-form.store';

/**
 * Cadastro do curso como no legado: nome, modalidade, duração em horas, modelo de certificado e, na criação,
 * as atividades socioeducativas (obrigatórias). A v2 ainda guarda carga teórica/prática e o curso seguinte.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-course-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  providers: [CourseFormStore],
  templateUrl: './course-form.component.html',
})
export class CourseFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(CourseFormStore);
  private readonly aside = inject(AsideService);

  name = '';
  modalityId: number | null = null;
  duration: number | string | null = null;
  certificateId: number | null = null;
  evolvesToId: PublicId | null = null;
  theoretical: number | string | null = null;
  practical: number | string | null = null;
  activated = true;
  subjectIds: PublicId[] = [];
  readonly modalities = this.store.modalities;
  readonly certificates = this.store.certificates;
  readonly subjects = this.store.subjects;
  readonly nextCourses = this.store.nextCourses;
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);
  readonly clearError = this.store.clearError;

  ngOnInit(): void {
    const record = this.record();
    if (record) {
      this.name = String(record['name'] ?? '');
      this.modalityId = (record['modality_id'] ?? record['modality']?.id ?? null) as number | null;
      this.duration = (record['duration'] ?? null) as number | null;
      this.certificateId = (record['certificate_id'] ?? null) as number | null;
      this.evolvesToId = (record['evolves_to_id'] ?? null) as PublicId | null;
      this.theoretical = (record['duration_theoretical'] ?? null) as number | null;
      this.practical = (record['duration_practical'] ?? null) as number | null;
      this.activated = record['activated'] !== false;
    }
    void this.store.loadOptions(record?.['id'] ?? null);
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar o nome do curso.';
    if (!this.modalityId) problems['modality_id'] = 'Você deve informar a modalidade do curso.';
    if (this.duration === null || this.duration === '' || Number(this.duration) < 1) problems['duration'] = 'Você deve informar a duração do curso.';
    if (!record && !this.subjectIds.length) problems['subjects'] = 'Você deve informar as disciplinas.';
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const number = (value: number | string | null) => (value === null || value === '' ? null : Number(value));
    const body: Record<string, unknown> = {
      name: this.name.trim(), modality_id: this.modalityId, duration: number(this.duration), certificate_id: this.certificateId ?? null,
      evolves_to_id: this.evolvesToId ?? null, duration_theoretical: number(this.theoretical), duration_practical: number(this.practical),
    };
    const result = await this.store.save(record?.['id'] ?? null, record ? { ...body, activated: this.activated } : body, this.subjectIds);
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}
