import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlguresDatepickerComponent, InputComponent, SelectBox } from '@algures/components';
import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { ui } from '../../../../shared/ui/tw';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { toApprenticePayload } from '../../apprentice-form.utils';
import { BIRTH_GENDERS, BOOLEAN_FIELDS, FAMILY_INCOMES, FORWARDINGS, GENDERS, HOUSINGS, LIST_FIELDS, LIST_OPTIONS, RACES, YES_NO, ZONES } from '../../configs/apprentice-form.configs';
import { ApiRecord, FlagField, ListField } from '../../models/apprentice-form-page.models';
import { ApprenticeFormStore } from '../../states/apprentice-form.store';

@Component({
  selector: 'app-apprentice-form-page',
  standalone: true,
  imports: [AlguresDatepickerComponent, NgTemplateOutlet, ReactiveFormsModule, FormsModule, SelectBox, InputComponent, FloatingTextareaComponent, RouterLink],
  providers: [ApprenticeFormStore],
  templateUrl: './apprentice-form-page.component.html',
  styleUrl: './apprentice-form-page.component.css',
})
export class ApprenticeFormPageComponent implements OnInit {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(ApprenticeFormStore);

  readonly saving = this.store.saving;
  readonly saved = this.store.saved;
  readonly message = this.store.message;
  readonly cepMessage = this.store.cepMessage;
  readonly educations = this.store.educations;
  readonly maritalStatuses = this.store.maritalStatuses;
  readonly states = this.store.states;
  readonly cities = this.store.cities;

  readonly genders = GENDERS;
  readonly birthGenders = BIRTH_GENDERS;
  readonly races = RACES;
  readonly yesNo = YES_NO;
  readonly familyIncomes = FAMILY_INCOMES;
  readonly housings = HOUSINGS;
  readonly zones = ZONES;
  readonly forwardings = FORWARDINGS;
  /** Opções de cada lista; as que aceitam valor livre (tags) ganham o que já estiver gravado e o que for digitado. */
  readonly listOptions = signal(LIST_OPTIONS);
  readonly tagFields: ListField[] = ['interestArea', 'studyArea'];
  readonly tagDraft = signal<Record<string, string>>({});
  /** Marcadores dos campos "Possui …?" do legado. */
  readonly flags = signal<Record<FlagField, boolean>>({ lgbt: false, disability: false, healthProblems: false, easyAccess: false });
  readonly editing = signal(false);
  readonly photo = signal<File | null>(null);
  private apprenticeId = '';
  /** Enquanto carrega o registro ou o CEP, a troca de UF não limpa a cidade. */
  private patching = false;

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]], socialName: [''], ra: [''], cpf: ['', Validators.required], email: ['', [Validators.required, Validators.email]], birthdate: ['', Validators.required], gender: ['', Validators.required], activated: [true],
    birthGender: [''], race: [''], phone: [''], cellPhone: [''], birthPlace: [''], nationality: [''], maritalStatus: ['solteiro'], education: [null as number | null], lgbt: [''], disability: [''],
    rg: [''], rgIssuer: [''], rgState: [''], rgIssueDate: [''], ctps: [''], nis: [''], voterTitle: [''], reservist: [''],
    zip: [''], address: [''], addressNumber: [''], addressComplement: [''], addressDistrict: [''], addressCity: [''], addressState: [''], addressObs: [''],
    motherName: [''], motherPhone: [''], motherWork: [''], motherMaritalStatus: [''], fatherName: [''], fatherPhone: [''], fatherWork: [''], fatherMaritalStatus: [''],
    headFamily: [''], educationHeadFamily: [null as number | null], numberOfPeople: [null as number | null], familyIncome: [''], typeHousing: [''], zona: [''], cras: [''], forwardingType: [''],
    medicalInsurance: [''], garbageCollection: [''], sewerageSystem: [''], easyAccess: [''], healthProblems: [''],
    interestArea: [[] as string[]], studyArea: [[] as string[]], weekendAvailability: [[] as string[]], benefit: [[] as string[]], socialImpact: [[] as string[]],
  });

  async ngOnInit(): Promise<void> {
    this.apprenticeId = this.route.snapshot.paramMap.get('id') ?? '';
    this.editing.set(Boolean(this.apprenticeId));
    this.store.loadLookups();
    this.form.controls.addressState.valueChanges.subscribe(state => { if (!this.patching) this.stateChanged(state); });
    // no legado a escolaridade do aprendiz não muda depois do cadastro
    if (this.apprenticeId) this.form.controls.education.disable();
    if (!this.apprenticeId) return;
    const row = await this.store.load(this.apprenticeId);
    if (row) this.fill(row);
  }

  private fill(row: ApiRecord): void {
    for (const key of LIST_FIELDS) {
      const values = Array.isArray(row[key]) ? (row[key] as unknown[]).map(String) : String(row[key] ?? '').split(';').map(item => item.trim()).filter(Boolean);
      row[key] = values;
      this.addOptions(key, values);
    }
    for (const key of BOOLEAN_FIELDS) if (typeof row[key] === 'boolean') row[key] = String(row[key]);
    this.flags.set({ lgbt: Boolean(row['lgbt']), disability: Boolean(row['disability']), healthProblems: Boolean(row['healthProblems']), easyAccess: Boolean(row['easyAccess']) });
    this.patching = true;
    this.form.patchValue({ ...row, education: (row['educationId'] as number | null) ?? null } as never);
    this.patching = false;
    if (row['addressState']) void this.loadCities(String(row['addressState']));
  }

  /** A cidade gravada (ou vinda do CEP) só aparece no seletor depois que a lista chega. */
  async loadCities(state: string | null): Promise<void> {
    const city = this.form.controls.addressCity;
    const name = await this.store.loadCities(state, () => String(city.value ?? ''));
    if (name !== null) city.setValue(name, { emitEvent: false });
  }

  stateChanged(state: string | null): void {
    this.form.controls.addressCity.setValue('');
    void this.loadCities(state);
  }

  /** CEP completo: preenche endereço, bairro, complemento, UF e cidade. */
  async lookupZip(): Promise<void> {
    const data = await this.store.lookupZip(String(this.form.controls.zip.value ?? ''));
    if (!data) return;
    this.patching = true;
    this.form.patchValue({ address: data.logradouro ?? '', addressDistrict: data.bairro ?? '', addressComplement: data.complemento ?? '', addressState: data.uf ?? '' });
    this.patching = false;
    this.form.controls.addressCity.setValue((data.localidade ?? '').toLocaleUpperCase('pt-BR'));
    await this.loadCities(data.uf ?? null);
  }

  isFlagged(field: string): boolean { return this.flags()[field as FlagField] ?? false; }

  setFlag(field: FlagField, checked: boolean): void {
    this.flags.update(flags => ({ ...flags, [field]: checked }));
    if (!checked) this.form.get(field)?.setValue('');
  }

  private addOptions(field: ListField, values: string[]): void {
    this.listOptions.update(all => {
      const known = new Set(all[field].map(option => option.id));
      const extra = values.filter(value => value && !known.has(value)).map(value => ({ id: value, text: value }));
      return extra.length ? { ...all, [field]: [...all[field], ...extra] } : all;
    });
  }

  setTagDraft(field: string, value: string): void { this.tagDraft.update(drafts => ({ ...drafts, [field]: value })); }

  /** Valor livre (tags do select2 do legado): entra nas opções e já fica marcado. */
  addTag(field: ListField, event?: Event): void {
    event?.preventDefault();
    const value = (this.tagDraft()[field] ?? '').trim().toLocaleUpperCase('pt-BR');
    if (!value) return;
    this.addOptions(field, [value]);
    const control = this.form.get(field);
    const current = (control?.value as string[] | null) ?? [];
    if (!current.includes(value)) control?.setValue([...current, value]);
    this.setTagDraft(field, '');
  }

  async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) { this.store.setMessage('Revise os campos obrigatórios antes de salvar.'); return; }
    const values = this.form.getRawValue() as ApiRecord;
    if (this.editing()) delete values['education'];
    const id = await this.store.save(this.editing() ? this.apprenticeId : '', toApprenticePayload(values, this.flags()));
    if (id === null) return;
    this.apprenticeId = id;
    if (!this.editing() && id) await this.router.navigate(['/aprendizes', id, 'editar'], { replaceUrl: true });
  }

  selectPhoto(event: Event): void { this.photo.set((event.target as HTMLInputElement).files?.[0] ?? null); }

  async uploadPhoto(): Promise<void> {
    const file = this.photo();
    if (!file || !this.apprenticeId) return;
    if (await this.store.uploadPhoto(this.apprenticeId, file)) this.photo.set(null);
  }
}
