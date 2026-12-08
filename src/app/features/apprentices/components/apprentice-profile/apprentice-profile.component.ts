import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, inject, input, OnInit, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { firstValueFrom, Observable, tap } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { camelData, camelKeys, snakeKeys } from '../../../../core/case';
import { remoteTable } from '../../../../core/remote-table';
import { ConfirmService } from '../../../../shared/components/confirm-dialog/confirm.service';
import { GridRemoteConfig, GridTableComponent, IGridCellPersistRequest, IGridColumn, IGridRow, NGridColumn } from '../../../../shared/components/grid-table';
import { tag, ui } from '../../../../shared/ui/tw';
import { ApprenticeProfile, ApprenticeRow, contractStatus, formatCpf, formatDate, initials, isActive } from '../../models/apprentice.models';
import { gridPreferencesUrl } from '../../../../core/grid-comments';
import { ApprenticeCoursesComponent } from '../apprentice-courses/apprentice-courses.component';
import { ACTIVITY_CATEGORIES, ApprenticeRelationFormComponent, CONTRACT_STATUS, DEPARTMENTS, RelationKind } from '../apprentice-relation-form/apprentice-relation-form.component';

type Person = ApprenticeProfile & Record<string, unknown>;
type TabId = 'about' | 'courses' | 'contracts' | 'schools' | 'contacts' | 'classes' | 'documents' | 'activities' | 'occurrences';
interface InfoItem { label: string; value: string }
type RelationTab = RelationKind;
interface DocItem {
  id?: string | number;
  name: string;
  kind: string;
  size: string;
  date: string;
  path?: string;
  url?: string;
  documentType?: string;
  contentType?: string;
}
/** Resumo das abas (os cartões do "Visualizar" do legado), de `apprentices/{id}/overview`. */
interface Summary { contracts: Record<string, unknown>[]; schools: Record<string, unknown>[]; contacts: Record<string, unknown>[] }

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'about', label: 'Sobre', icon: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5' },
  { id: 'courses', label: 'Cursos e desempenho', icon: 'M4 19V9M10 19V5M16 19v-7M22 19H2' },
  { id: 'contracts', label: 'Contratos', icon: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16' },
  { id: 'schools', label: 'Escolas', icon: 'M3 9l9-5 9 5-9 5zM6 11v5c3 2 9 2 12 0v-5' },
  { id: 'contacts', label: 'Contatos', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' },
  { id: 'classes', label: 'Turmas', icon: 'M3 4h18v12H3zM8 20h8M12 16v4' },
  { id: 'documents', label: 'Documentos', icon: 'M4 6h6l2 2h8v11H4zM8 13h8' },
  { id: 'activities', label: 'Atividades Complementares', icon: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z' },
  { id: 'occurrences', label: 'Ocorrências', icon: 'M12 7v5l3 2M5 4L2 7M19 4l3 3M12 21a8 8 0 100-16 8 8 0 000 16z' },
];
const RELATION_TABS: RelationTab[] = ['contracts', 'schools', 'contacts', 'activities', 'occurrences'];
/** No legado, escola, atividade e ocorrência têm "Editar"; contrato e contato só removem (o resto é na célula). */
const EDITABLE_TABS: RelationTab[] = ['schools', 'activities', 'occurrences'];
const FINISHED = ['DI', 'DC', 'PI', 'PIC', 'TC'];

const GENDER: Record<string, string> = { F: 'Feminino', M: 'Masculino', O: 'Outro' };
const text = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (value === true || value === 1 || value === '1') return 'Sim';
  if (value === false || value === 0 || value === '0') return 'Não';
  if (Array.isArray(value)) return value.length ? value.map(item => typeof item === 'object' && item ? (item as { name?: string }).name ?? '' : String(item)).filter(Boolean).join(', ') : '—';
  if (typeof value === 'object') return (value as { name?: string }).name ?? '—';
  return String(value);
};
const date = (value: unknown) => formatDate(typeof value === 'string' ? value : null);
const pick = (row: IGridRow, ...keys: string[]) => { for (const key of keys) { const value = row[key]; if (value !== null && value !== undefined && value !== '') return text(value); } return '—'; };
const isOn = (value: unknown) => value === true || value === 1 || value === '1' || String(value).toLowerCase() === 'true';

/**
 * Perfil do aprendiz em página (o "Visualizar" do admin antigo): cabeçalho com RA, CPF, e-mail, celular e situação,
 * e abas que carregam cada parte só quando abertas. Contratos, escolas e contatos têm o resumo em cartões e a
 * tabela de gestão com edição na célula; escolas, atividades e ocorrências também editam pelo formulário.
 */
@Component({
  selector: 'app-apprentice-profile',
  standalone: true,
  imports: [FormsModule, SelectBox, GridTableComponent, NGridColumn, ApprenticeCoursesComponent],
  host: { class: 'block' },
  templateUrl: './apprentice-profile.component.html',
  styleUrl: './apprentice-profile.component.css',
})
export class ApprenticeProfileComponent implements OnInit {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  /** Cartões do perfil (mesmo desenho do perfil do admin antigo). */
  readonly pf = {
    card: 'bg-card border border-line rounded-[10px] shadow-[0_1px_2px_rgba(15,23,42,.035)] min-w-0',
    pad: 'p-5 max-md:p-4',
    title: 'mt-0 mb-4 text-[13px] font-bold text-ink',
  };
  readonly apprenticeId = input.required<string>();
  readonly seed = input<ApprenticeRow | null>(null);
  readonly initialTab = input<string>('about');

  private readonly http = inject(HttpClient);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  readonly profile = signal<Person | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly tabs = TABS;
  readonly tab = signal<TabId>('about');
  readonly summary = signal<Summary | null>(null);
  readonly relationError = signal('');

  readonly documents = signal<DocItem[]>([]);
  readonly docsLoading = signal(false);
  readonly docsUploading = signal(false);
  readonly docsError = signal('');
  readonly documentSearch = signal('');
  readonly documentTypeFilter = signal('');
  readonly documentTypes = [
    { id: 'all', text: 'Todos os tipos' }, { id: 'default', text: 'Documento geral' }, { id: 'identity', text: 'Identificação' },
    { id: 'school', text: 'Escolar' }, { id: 'contract', text: 'Contrato' }, { id: 'medical', text: 'Médico' },
  ];
  private docsLoaded = false;

  readonly filteredDocuments = computed(() => {
    const term = this.documentSearch().trim().toLocaleLowerCase('pt-BR');
    const type = this.documentTypeFilter();
    return this.documents().filter(doc => (!term || doc.name.toLocaleLowerCase('pt-BR').includes(term)) && (!type || (doc.documentType || 'default') === type));
  });

  readonly person = computed<Person>(() => ({ id: this.apprenticeId(), name: '', ...(this.seed() ?? {}), ...(this.profile() ?? {}) }) as Person);
  readonly active = computed(() => isActive(this.person()));
  readonly initials = initials;
  readonly formatCpf = formatCpf;
  readonly date = date;
  readonly contractStatus = contractStatus;

  /** Tabelas das abas, criadas uma vez por aprendiz (cada uma consulta a API só quando a aba abre). */
  tables!: Record<RelationTab, { title: string; empty: string; remote: GridRemoteConfig<IGridRow>; columns: IGridColumn[] }>;
  /** Ocorrências registradas nos contratos (segunda tabela da aba Ocorrências). */
  contractNotes!: { remote: GridRemoteConfig<IGridRow>; columns: IGridColumn[] };

  tableFor(tab: TabId) { return this.tables[tab as keyof typeof this.tables]; }
  isRelation(tab: TabId): boolean { return (RELATION_TABS as string[]).includes(tab); }
  canEdit(tab: TabId): boolean { return (EDITABLE_TABS as string[]).includes(tab); }
  finished(status: unknown): boolean { return FINISHED.includes(String(status ?? '')); }
  payroll(value: unknown): string { return isOn(value) ? 'Sim' : 'Não'; }
  classNames(value: unknown): string { return Array.isArray(value) ? value.map(item => (item as { name?: string }).name).filter(Boolean).join(', ') : ''; }

  readonly about = computed(() => {
    const p = this.person();
    const g = (items: [string, unknown][]): InfoItem[] => items.map(([label, value]) => ({ label, value: text(value) }));
    const address = [p['address'] && `${p['address']}${p['addressNumber'] ? ', ' + p['addressNumber'] : ''}`, p['addressComplement'], p['addressDistrict']].filter(Boolean).join(' · ');
    const city = [p['addressCity'], p['addressState']].filter(value => value && typeof value !== 'object').join(' / ');
    return [
      { title: 'Dados Pessoais', items: g([
        ['Data de nascimento', date(p.birthdate)], ['Sexo', GENDER[String(p.gender)] ?? p.gender], ['LGBT+', p['lgbt']], ['Naturalidade', p.birthPlace],
        ['Estado civil', p['maritalStatus']], ['Escolaridade', p['educationName'] ?? p['education']], ['Telefone', p.phone], ['Doenças limitadoras', p['healthProblems'] ?? 'Não possui'],
      ]) },
      { title: 'Perfil Socioeconômico', items: g([
        ['Chefe de família', p['headFamily']], ['Escolaridade do chefe', p['educationHeadFamily']], ['Pessoas na casa', p['numberOfPeople']], ['Renda familiar', p['familyIncome']],
        ['Moradia', p['typeHousing']], ['Zona', p['zona']], ['Convênio médico', p['medicalInsurance']], ['Benefício', p['benefit']],
        ['NIS', p['nis']], ['CRAS', p['cras']], ['Encaminhamento', p['forwardingType']], ['Coleta de lixo', p['garbageCollection']],
      ]) },
      { title: 'Áreas de Interesse e Estudo', items: g([['Área de interesse', p['interestArea']], ['Área de estudo', p['studyArea']], ['Disponível aos fins de semana', p['weekendAvailability']]]) },
      { title: 'Documentação', items: g([
        ['RG', p['rg']], ['Órgão emissor', [p['rgIssuer'], p['rgState']].filter(Boolean).join(' / ')], ['Emissão do RG', date(p['rgIssueDate'])], ['CTPS', p['ctps']],
        ['Título de eleitor', p['voterTitle']], ['Reservista', p['reservist']],
      ]) },
      { title: 'Endereço Residencial', items: g([['CEP', p['zip']], ['Logradouro', address], ['Cidade / UF', city]]) },
      { title: 'Filiação', items: g([
        ['Pai', p['fatherName']], ['Profissão do pai', p['fatherWork']], ['Telefone do pai', p['fatherPhone']], ['Estado civil do pai', p['fatherMaritalStatus']],
        ['Mãe', p['motherName']], ['Profissão da mãe', p['motherWork']], ['Telefone da mãe', p['motherPhone']], ['Estado civil da mãe', p['motherMaritalStatus']],
      ]) },
      { title: 'Informações do Sistema', items: g([['Cadastrado em', date(p['createdAt'])], ['Atualizado em', date(p['updatedAt'])]]) },
    ];
  });

  constructor() {
    effect(() => { const requested = this.initialTab() as TabId; if (TABS.some(item => item.id === requested)) this.tab.set(requested); });
    // documentos só são buscados na primeira vez que a aba abre
    effect(() => { if (this.tab() === 'documents' && !this.docsLoaded) untracked(() => void this.loadDocuments()); });
  }

  private async loadDocuments(): Promise<void> {
    this.docsLoaded = true;
    this.docsLoading.set(true);
    this.docsError.set('');
    try {
      const body = await firstValueFrom(this.http.get<{ data: unknown[] }>(apiUrl(`apprentices/${this.apprenticeId()}/documents`), { params: { per_page: 100 } }));
      this.documents.set(camelKeys<Record<string, unknown>[]>(body.data ?? []).map(doc => ({
        id: doc['id'] as number,
        name: String(doc['name'] ?? doc['originalName'] ?? 'Sem nome'),
        kind: 'file',
        size: typeof doc['size'] === 'number' ? `${Math.max(1, Math.round(Number(doc['size']) / 1024))} KB` : '',
        date: date(doc['createdAt']),
        url: String(doc['downloadUrl'] ?? ''),
        documentType: String((doc['category'] as { name?: string } | null)?.name ?? 'default'),
        contentType: String(doc['mimeType'] ?? ''),
      })));
    } catch (error) {
      this.docsError.set(apiErrorMessage(error, 'Não foi possível carregar os documentos.'));
    } finally {
      this.docsLoading.set(false);
    }
  }

  async reloadDocuments(): Promise<void> { this.docsLoaded = false; await this.loadDocuments(); }

  async uploadDocuments(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (!files.length || this.docsUploading()) return;
    const valid = files.filter(file => file.size <= 20 * 1024 * 1024 && /\.(pdf|png|jpe?g|gif|webp|bmp|xlsx?)$/i.test(file.name));
    if (!valid.length) { this.docsError.set('Selecione arquivos permitidos com até 20 MB.'); return; }
    this.docsUploading.set(true); this.docsError.set('');
    try {
      for (const file of valid) {
        const body = new FormData(); body.append('file', file); body.append('name', file.name);
        await firstValueFrom(this.http.post(apiUrl(`apprentices/${this.apprenticeId()}/documents`), body));
      }
      await this.reloadDocuments();
    } catch (error) { this.docsError.set(apiErrorMessage(error, 'Não foi possível enviar um ou mais documentos.')); }
    finally { this.docsUploading.set(false); }
  }

  /** O link de download é assinado e vale 30 min: abre direto, sem token. */
  previewDocument(doc: DocItem): void {
    if (!doc.url) { this.docsError.set('Arquivo indisponível: ainda não foi importado para a nova API.'); return; }
    window.open(doc.url, '_blank', 'noopener');
  }

  downloadDocument(doc: DocItem): void {
    if (!doc.url) { this.docsError.set('Arquivo indisponível: ainda não foi importado para a nova API.'); return; }
    const anchor = document.createElement('a'); anchor.href = doc.url; anchor.download = doc.name; anchor.rel = 'noopener'; anchor.click();
  }

  async deleteDocument(doc: DocItem): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Excluir documento', message: `Excluir "${doc.name}"?`, confirmLabel: 'Excluir', danger: true }))) return;
    try { await firstValueFrom(this.http.delete(apiUrl(`documents/${doc.id}`))); this.documents.update(items => items.filter(item => item !== doc)); }
    catch (error) { this.docsError.set(apiErrorMessage(error, 'Não foi possível excluir o documento.')); }
  }

  fileExtension(doc: DocItem): string { return doc.kind === 'folder' ? 'Pasta' : (doc.name.split('.').pop() || 'Arquivo').toUpperCase(); }
  documentTypeLabel(type?: string): string { return ({ default: 'Documento geral', identity: 'Identificação', school: 'Escolar', contract: 'Contrato', medical: 'Médico' } as Record<string, string>)[type || 'default'] ?? type ?? 'Documento geral'; }
  documentTone(doc: DocItem): string { const ext = this.fileExtension(doc); if (doc.kind === 'folder') return 'bg-unip-light text-unip'; if (ext === 'PDF') return 'bg-red-50 text-red-600'; if (/XLS/.test(ext)) return 'bg-emerald-50 text-emerald-700'; if (/PNG|JPG|JPEG|WEBP/.test(ext)) return 'bg-amber-50 text-amber-700'; return 'bg-soft text-ink-2'; }

  /** Formulário do vínculo no aside: novo (sem linha) ou edição da linha da tabela. */
  openRelationEditor(tab: TabId, row?: IGridRow): void {
    if (!this.isRelation(tab)) return;
    const kind = tab as RelationTab;
    this.aside.open(ApprenticeRelationFormComponent, {
      inputs: { kind, apprenticeId: this.apprenticeId(), record: row ? snakeKeys<Record<string, unknown>>(row) : null },
      outputs: { saved: () => { this.aside.close('custom'); this.afterChange(); } },
      title: ApprenticeRelationFormComponent.title(kind, Boolean(row)),
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `apprentice-${kind}-${row?.['id'] ?? row?.['schoolId'] ?? 'new'}`,
    });
  }

  async deleteRelation(tab: TabId, row: IGridRow): Promise<void> {
    const labels: Record<RelationTab, string> = { contracts: 'o contrato', schools: 'a escola', contacts: 'o contato', activities: 'a atividade', occurrences: 'a ocorrência' };
    const ok = await this.confirm.ask({ title: 'Remover registro', message: `Remover ${labels[tab as RelationTab] ?? 'este registro'} do aprendiz?`, confirmLabel: 'Remover', danger: true });
    if (!ok) return;
    this.relationError.set('');
    try { await firstValueFrom(this.http.delete(apiUrl(this.rowEndpoint(tab as RelationTab, row, this.apprenticeId())))); this.afterChange(); }
    catch (error) { this.relationError.set(apiErrorMessage(error, 'Não foi possível remover o registro.')); }
  }

  private afterChange(): void { this.reloadTable(); void this.loadSummary(); }

  /** Endereço de um registro da aba na v2 (editar e remover). */
  private rowEndpoint(tab: RelationTab, row: IGridRow, apprentice: string): string {
    switch (tab) {
      case 'schools': return `apprentices/${apprentice}/schools/${row['schoolId']}`;
      case 'contacts': return `apprentices/${apprentice}/contacts/${row['id']}`;
      case 'contracts': return `contracts/${row['id']}`;
      case 'activities': return `complementary-activities/${row['id']}`;
      default: return `occurrences/${row['id']}`;
    }
  }

  /** Edição na célula: PATCH com o campo em snake_case (escola usa o endereço do vínculo). */
  private persistCell(tab: RelationTab): (request: IGridCellPersistRequest) => Observable<unknown> {
    return request => {
      const id = this.apprenticeId();
      const endpoint = tab === 'schools' ? `schools/${request.row['schoolId']}/apprentices/${id}` : this.rowEndpoint(tab, request.row, id);
      const value = request.field === 'payroll' ? isOn(request.value) : request.value;
      return this.http.patch(apiUrl(endpoint), snakeKeys({ [request.field]: value })).pipe(tap(() => void this.loadSummary()));
    };
  }

  readonly persist: Record<RelationTab, (request: IGridCellPersistRequest) => Observable<unknown>> = {
    contracts: this.persistCell('contracts'), schools: this.persistCell('schools'), contacts: this.persistCell('contacts'),
    activities: this.persistCell('activities'), occurrences: this.persistCell('occurrences'),
  };

  persistFor(tab: TabId): ((request: IGridCellPersistRequest) => Observable<unknown>) | null {
    return this.persist[tab as RelationTab] ?? null;
  }

  private readonly reloads = signal(0);
  /** Muda a chave da tabela da aba para ela buscar de novo. */
  tableVersion(): number { return this.reloads(); }
  private reloadTable(): void { this.reloads.update(value => value + 1); }

  private async loadSummary(): Promise<void> {
    try {
      const body = await firstValueFrom(this.http.get<{ data: Summary }>(apiUrl(`apprentices/${this.apprenticeId()}/overview`)));
      const data = camelKeys<Summary>(body.data);
      this.summary.set({ contracts: data.contracts ?? [], schools: data.schools ?? [], contacts: data.contacts ?? [] });
    } catch { this.summary.set({ contracts: [], schools: [], contacts: [] }); }
  }

  async ngOnInit(): Promise<void> {
    const id = this.apprenticeId();
    const editableRemote = (endpoint: string, params: Record<string, number | string> = {}, idField = 'id'): GridRemoteConfig<IGridRow> => ({ ...remoteTable(endpoint, params, {}), idField });
    const dateColumn = (field: string, label: string): IGridColumn => ({ columnDef: field, field, text: label, type: 'date', editable: true, options: { storageFormat: 'YYYY-MM-DD', displayFormat: 'DD/MM/YYYY' }, width: '110px', align: 'center' });
    const actions: IGridColumn = { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '96px', align: 'center' };
    const select = (field: string, label: string, list: { id: string; text: string }[], width: string): IGridColumn => ({ columnDef: field, field, text: label, type: 'select', editable: true, list, options: { valueField: 'id', labelField: 'text', inline: true }, width });
    this.tables = {
      contracts: {
        title: 'Gerenciar contratos', empty: 'Nenhum contrato registrado.', remote: editableRemote(`apprentices/${id}/contracts`),
        columns: [
          { columnDef: 'partner', field: 'partner', text: 'Empresa', type: 'text', minWidth: 240, valueGetter: row => [pick(row, 'partner'), row['partnerUuid'] ? `cód.: ${row['partnerUuid']}` : '', row['cnpj'] ? `CNPJ: ${row['cnpj']}` : ''].filter(Boolean).join(' · ') },
          select('department', 'Departamento', DEPARTMENTS as { id: string; text: string }[], '190px'),
          { columnDef: 'classes', field: 'classes', text: 'Turma(s)', type: 'text', width: '170px', valueGetter: row => this.classNames(row['classes']) || '—' },
          dateColumn('startedAt', 'Início'),
          dateColumn('endedAt', 'Término'),
          select('status', 'Status', CONTRACT_STATUS as { id: string; text: string }[], '190px'),
          { columnDef: 'payroll', field: 'payroll', text: 'Folha?', type: 'switcher', editable: true, width: '80px', align: 'center' },
          actions,
        ],
      },
      schools: {
        title: 'Gerenciar escolas', empty: 'Nenhuma escola registrada.', remote: editableRemote(`apprentices/${id}/schools`, {}, 'schoolId'),
        columns: [
          { columnDef: 'name', field: 'name', text: 'Escola', type: 'text', minWidth: 240 },
          { columnDef: 'class', field: 'class', text: 'Turma', type: 'text', editable: true, options: { inline: true }, width: '110px' },
          { columnDef: 'grade', field: 'grade', text: 'Série', type: 'text', editable: true, options: { inline: true }, width: '110px' },
          { columnDef: 'year', field: 'year', text: 'Ano', type: 'text', editable: true, options: { inline: true }, width: '80px', align: 'center' },
          dateColumn('startedAt', 'Início'),
          dateColumn('endedAt', 'Término'),
          actions,
        ],
      },
      contacts: {
        title: 'Gerenciar contatos', empty: 'Nenhum contato registrado.', remote: editableRemote(`apprentices/${id}/contacts`),
        columns: [
          { columnDef: 'name', field: 'name', text: 'Contato', type: 'text', editable: true, options: { inline: true }, minWidth: 200 },
          { columnDef: 'kinship', field: 'kinship', text: 'Parentesco', type: 'text', editable: true, options: { inline: true }, width: '130px' },
          { columnDef: 'email', field: 'email', text: 'E-mail', type: 'text', editable: true, options: { inline: true }, width: '220px' },
          { columnDef: 'phone', field: 'phone', text: 'Telefone', type: 'text', editable: true, options: { inline: true }, width: '130px' },
          { columnDef: 'cellPhone', field: 'cellPhone', text: 'Celular', type: 'text', editable: true, options: { inline: true }, width: '130px' },
          actions,
        ],
      },
      activities: {
        title: 'Lista de atividades complementares', empty: 'Nenhuma atividade complementar registrada.', remote: editableRemote('complementary-activities', { apprentice_id: Number(id) }),
        columns: [
          { columnDef: 'name', field: 'name', text: 'Atividade', type: 'text', editable: true, options: { inline: true }, minWidth: 220 },
          { columnDef: 'issuer', field: 'issuer', text: 'Realizado em', type: 'text', editable: true, options: { inline: true }, width: '200px' },
          select('category', 'Categoria', ACTIVITY_CATEGORIES as { id: string; text: string }[], '190px'),
          dateColumn('startedAt', 'Início'),
          dateColumn('endedAt', 'Término'),
          actions,
        ],
      },
      occurrences: {
        title: 'Ocorrências', empty: 'Nenhuma ocorrência registrada.', remote: editableRemote('occurrences', { apprentice_id: Number(id) }),
        columns: [
          { columnDef: 'classroom', field: 'className', text: 'Turma | Disciplina', type: 'text', minWidth: 220, valueGetter: row => [[pick(row, 'className'), pick(row, 'subjectName')].filter(value => value !== '—').join(' | ') || '—', row['createdBy'] ? `Criado por: ${row['createdBy']}` : ''].filter(Boolean).join(' · ') },
          { columnDef: 'lesson', field: 'sheetName', text: 'Aula', type: 'text', width: '180px', valueGetter: row => pick(row, 'sheetName') },
          { columnDef: 'pendencies', field: 'pendencies', text: 'Pendência(s)', type: 'text', width: '180px', valueGetter: row => pick(row, 'pendencies') },
          { columnDef: 'note', field: 'note', text: 'Observações', type: 'textbox', editable: true, minWidth: 220 },
          { columnDef: 'createdAt', field: 'createdAt', text: 'Data', type: 'text', width: '100px', align: 'center', valueGetter: row => date(row['createdAt']) },
          actions,
        ],
      },
    };
    this.contractNotes = {
      remote: remoteTable(`apprentices/${id}/contract-notes`, {}, {}),
      columns: [
        { columnDef: 'partner', field: 'partner', text: 'Empresa', type: 'text', minWidth: 240, valueGetter: row => [pick(row, 'partner'), row['partnerUuid'] ? `cód.: ${row['partnerUuid']}` : '', row['cnpj'] ? `CNPJ: ${row['cnpj']}` : ''].filter(Boolean).join(' · ') },
        { columnDef: 'period', field: 'startedAt', text: 'Período', type: 'text', width: '190px', valueGetter: row => `${date(row['startedAt'])} até ${date(row['endedAt'])}` },
        { columnDef: 'note', field: 'note', text: 'Obs.', type: 'text', minWidth: 280 },
      ],
    };

    this.loading.set(true);
    void this.loadSummary();
    try {
      // o detalhe não traz as turmas: vêm de apprentices/{id}/classes
      const [body, classes] = await Promise.all([
        firstValueFrom(this.http.get<{ data: unknown }>(apiUrl(`apprentices/${id}`))),
        firstValueFrom(this.http.get<{ data: unknown[] }>(apiUrl(`apprentices/${id}/classes`))).catch(() => ({ data: [] })),
      ]);
      this.profile.set({ ...camelData<Person>(body), classes: camelKeys(classes.data ?? []) } as Person);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'Não foi possível carregar o perfil completo.') + ' Exibindo os dados da listagem.');
    } finally {
      this.loading.set(false);
    }
  }
}
