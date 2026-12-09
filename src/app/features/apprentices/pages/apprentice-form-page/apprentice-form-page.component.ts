import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { camelData, snakeKeys } from '../../../../core/case';
import { ui } from '../../../../shared/ui/tw';

type ApiRecord = Record<string, unknown>;
interface Option { id: string; text: string }

/** Campos que a v2 recebe como lista (no legado, select2 com vários valores). */
export const LIST_FIELDS = ['interestArea', 'studyArea', 'weekendAvailability', 'benefit', 'socialImpact'] as const;
type ListField = typeof LIST_FIELDS[number];
const INTEGER_FIELDS = ['numberOfPeople', 'educationHeadFamily'];
const BOOLEAN_FIELDS = ['medicalInsurance', 'garbageCollection', 'sewerageSystem'];
/** Campos com marcador + texto no legado ("Possui deficiência?" etc.): sem marcar, vão vazios. */
export const FLAG_FIELDS = ['lgbt', 'disability', 'healthProblems', 'easyAccess'] as const;
type FlagField = typeof FLAG_FIELDS[number];

const options = (...values: string[]): Option[] => values.map(value => ({ id: value, text: value }));

/** Formulário (camelCase) → corpo da v2 (snake_case, listas, números e sim/não). */
export function toApprenticePayload(values: ApiRecord, flags: Partial<Record<FlagField, boolean>> = {}): ApiRecord {
  const payload: ApiRecord = {};
  for (const [key, raw] of Object.entries(values)) {
    const value = typeof raw === 'string' ? raw.trim() : raw;
    if (key === 'education') { payload['educationId'] = value === '' || value === null || value === undefined ? null : Number(value); continue; }
    if ((LIST_FIELDS as readonly string[]).includes(key)) {
      payload[key] = (Array.isArray(value) ? value : String(value ?? '').split(/[;,]/)).map(item => String(item).trim()).filter(Boolean);
      continue;
    }
    if (INTEGER_FIELDS.includes(key)) { payload[key] = value === '' || value === null || value === undefined ? null : Number(value); continue; }
    if (BOOLEAN_FIELDS.includes(key)) { payload[key] = value === '' || value === null || value === undefined ? null : value === true || value === 'true' || value === '1'; continue; }
    if ((FLAG_FIELDS as readonly string[]).includes(key) && key in flags && !flags[key as FlagField]) { payload[key] = null; continue; }
    if (key === 'activated') { payload[key] = Boolean(value); continue; }
    payload[key] = value === '' || value === undefined ? null : value;
  }
  return snakeKeys(payload);
}

@Component({
  selector: 'app-apprentice-form-page',
  standalone: true,
  imports: [NgTemplateOutlet, ReactiveFormsModule, FormsModule, SelectBox, InputComponent, FloatingTextareaComponent, RouterLink],
  templateUrl: './apprentice-form-page.component.html',
  styleUrl: './apprentice-form-page.component.css',
})
export class ApprenticeFormPageComponent implements OnInit {
  readonly ui = ui;
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly message = signal('');
  readonly cepMessage = signal('');
  /** Escolaridades ativas (do aprendiz e do chefe da família). */
  readonly educations = signal<{ id: number; name: string }[]>([]);
  readonly maritalStatuses = signal<{ id: string; name: string }[]>([]);
  readonly states = signal<{ abbreviation: string; name: string }[]>([]);
  readonly cities = signal<{ name: string }[]>([]);

  // Listas do legado (apprentice.edit-aside.js)
  readonly genders = [{ id: 'F', text: 'Feminino' }, { id: 'M', text: 'Masculino' }, { id: 'O', text: 'Outros' }];
  readonly birthGenders = [{ id: 'F', text: 'Feminino' }, { id: 'M', text: 'Masculino' }];
  readonly races = options('Amarelo', 'Branco', 'Indígena', 'Pardo', 'Preto');
  readonly yesNo = [{ id: 'true', text: 'Sim' }, { id: 'false', text: 'Não' }];
  readonly familyIncomes = options('Abaixo de 1 Salário mínimo', '1 salário mínimo', '1 a 2 salários mínimos', '2 a 3 salários mínimos', '3 a 4 salários mínimos', '4 a 5 salários mínimos', 'Acima de 5 salários mínimos');
  readonly housings = options('Própria', 'Alugada', 'Financiada', 'Empréstimo');
  readonly zones = options('Zona Sul', 'Zona Lest', 'Zona Oeste', 'Zona Norte', 'Centro');
  readonly forwardings = options('SAICA', 'CRAS', 'CREAS', 'MSE', 'SERVIÇOS SOCIOASSISTENCIAL');
  /** Opções de cada lista; as que aceitam valor livre (tags) ganham o que já estiver gravado e o que for digitado. */
  readonly listOptions = signal<Record<ListField, Option[]>>({
    interestArea: options('ADMINISTRATIVO', 'ADMINISTRATIVO E OPERACIONAL', 'OPERACIONAL'),
    studyArea: [],
    weekendAvailability: options('SÁBADO', 'DOMINGO'),
    benefit: options('Bolsa família', 'Ação Jovem', 'Renda Cidadã', 'Renda Mínima', 'PETI'),
    socialImpact: options('Aprendiz', 'Efetivado', 'Formação na ASAM', 'Empregabilidade externa'),
  });
  readonly tagFields: ListField[] = ['interestArea', 'studyArea'];
  readonly tagDraft = signal<Record<string, string>>({});
  /** Marcadores dos campos "Possui …?" do legado. */
  readonly flags = signal<Record<FlagField, boolean>>({ lgbt: false, disability: false, healthProblems: false, easyAccess: false });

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
    this.lookup<{ id: number; name: string }>('schooling', { all: 1, active: 1 }, this.educations);
    this.lookup<{ id: string; name: string }>('marital-statuses', {}, this.maritalStatuses);
    this.lookup<{ abbreviation: string; name: string }>('states', {}, this.states);
    this.form.controls.addressState.valueChanges.subscribe(state => { if (!this.patching) this.stateChanged(state); });
    // no legado a escolaridade do aprendiz não muda depois do cadastro
    if (this.apprenticeId) this.form.controls.education.disable();
    if (!this.apprenticeId) return;
    try {
      const body = await firstValueFrom(this.http.get<{ data: unknown }>(apiUrl(`apprentices/${this.apprenticeId}`)));
      const row = camelData<ApiRecord>(body);
      for (const key of LIST_FIELDS) {
        const values = Array.isArray(row[key]) ? (row[key] as unknown[]).map(String) : String(row[key] ?? '').split(';').map(item => item.trim()).filter(Boolean);
        row[key] = values;
        this.addOptions(key, values);
      }
      for (const key of BOOLEAN_FIELDS) if (typeof row[key] === 'boolean') row[key] = String(row[key]);
      this.flags.set({ lgbt: Boolean(row['lgbt']), disability: Boolean(row['disability']), healthProblems: Boolean(row['healthProblems']), easyAccess: Boolean(row['easyAccess']) });
      if (row['addressState']) this.loadCities(String(row['addressState']));
      this.patching = true;
      this.form.patchValue({ ...row, education: (row['educationId'] as number | null) ?? null } as never);
    } catch { this.message.set('Não foi possível carregar os dados do aprendiz.'); }
    finally { this.patching = false; }
  }

  private lookup<T>(path: string, params: Record<string, number>, target: { set(value: T[]): void }): void {
    this.http.get<{ data: T[] }>(apiUrl(path), { params }).subscribe({ next: body => target.set(body.data ?? []), error: () => target.set([]) });
  }

  loadCities(state: string | null): void {
    this.cities.set([]);
    if (!state) return;
    // a cidade gravada (ou vinda do CEP) só aparece no seletor depois que a lista chega
    const city = this.form.controls.addressCity;
    this.lookup<{ name: string }>(`states/${state}/cities`, {}, { set: rows => {
      // a tabela de cidades não tem acento ("SAO PAULO") e cadastros antigos/ViaCEP têm ("SÃO PAULO")
      const plain = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleUpperCase('pt-BR').trim();
      const current = String(city.value ?? '');
      const match = current ? rows.find(row => plain(row.name) === plain(current)) : undefined;
      this.cities.set(current && !match ? [{ name: current }, ...rows] : rows);
      city.setValue(match?.name ?? current, { emitEvent: false });
    } });
  }

  stateChanged(state: string | null): void {
    this.form.controls.addressCity.setValue('');
    this.loadCities(state);
  }

  /** CEP completo: preenche endereço, bairro, complemento, UF e cidade pelo ViaCEP (como o legado). */
  async lookupZip(): Promise<void> {
    const zip = String(this.form.controls.zip.value ?? '').replace(/\D/g, '');
    this.cepMessage.set('');
    if (zip.length !== 8) return;
    try {
      const response = await fetch(`https://viacep.com.br/ws/${zip}/json/`);
      const data = await response.json() as { erro?: boolean; logradouro?: string; bairro?: string; complemento?: string; uf?: string; localidade?: string };
      if (data.erro) { this.cepMessage.set('CEP não encontrado.'); return; }
      this.patching = true;
      this.form.patchValue({ address: data.logradouro ?? '', addressDistrict: data.bairro ?? '', addressComplement: data.complemento ?? '', addressState: data.uf ?? '' });
      this.patching = false;
      this.loadCities(data.uf ?? null);
      this.form.controls.addressCity.setValue((data.localidade ?? '').toLocaleUpperCase('pt-BR'));
    } catch { this.cepMessage.set('Não foi possível consultar o CEP.'); }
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
    if (this.form.invalid || this.saving()) { this.message.set('Revise os campos obrigatórios antes de salvar.'); return; }
    this.saving.set(true);
    this.saved.set(false);
    this.message.set('');
    const values = this.form.getRawValue() as ApiRecord;
    if (this.editing()) delete values['education'];
    const payload = toApprenticePayload(values, this.flags());
    try {
      const result = this.editing()
        ? await firstValueFrom(this.http.patch<{ data: ApiRecord }>(apiUrl(`apprentices/${this.apprenticeId}`), payload))
        : await firstValueFrom(this.http.post<{ data: ApiRecord }>(apiUrl('apprentices'), payload));
      this.apprenticeId = String(result?.data?.['id'] ?? this.apprenticeId);
      this.saved.set(true);
      this.message.set('Aprendiz salvo com sucesso.');
      if (!this.editing() && this.apprenticeId) await this.router.navigate(['/aprendizes', this.apprenticeId, 'editar'], { replaceUrl: true });
    } catch (error) { this.message.set(apiErrorMessage(error, 'Não foi possível salvar o aprendiz. Verifique os dados e tente novamente.')); }
    finally { this.saving.set(false); }
  }

  selectPhoto(event: Event): void { this.photo.set((event.target as HTMLInputElement).files?.[0] ?? null); }
  async uploadPhoto(): Promise<void> {
    const file = this.photo();
    if (!file || !this.apprenticeId) return;
    const body = new FormData();
    body.append('photo', file);
    try {
      await firstValueFrom(this.http.post(apiUrl(`apprentices/${this.apprenticeId}/photo`), body));
      this.photo.set(null);
      this.saved.set(true);
      this.message.set('Foto atualizada com sucesso.');
    } catch (error) { this.saved.set(false); this.message.set(apiErrorMessage(error, 'Não foi possível enviar a foto.')); }
  }
}
