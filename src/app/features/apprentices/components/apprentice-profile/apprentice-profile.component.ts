import { Component, computed, effect, inject, input, OnInit, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { Observable } from 'rxjs';
import { snakeKeys } from '@core/utils/case';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { GridTableComponent, IGridCellPersistRequest, IGridRow, NGridColumn } from '@shared/components/grid-table';
import { ConfirmService } from '@shared/services/confirm.service';
import { tag, ui } from '@shared/ui/tw';
import { profileTables } from '../../configs/profile-tables.configs';
import { DOCUMENT_TYPE_LABELS, DOCUMENT_TYPES, EDITABLE_TABS, FINISHED_CONTRACT, PROFILE_TABS, RELATION_LABELS, RELATION_TABS } from '../../configs/profile.configs';
import { contractStatus, ApprenticeRow, initials, isActive } from '../../models/apprentice.models';
import { formatCpf } from '@shared/utils/person-format';
import { DocItem, Person, ProfileTables, RelationTab, TabId } from '../../models/apprentice-profile.models';
import { aboutSections, classNames, date, isOn } from '../../profile.utils';
import { ApprenticeProfileStore } from '../../states/apprentice-profile.store';
import { ApprenticeCoursesComponent } from '../apprentice-courses/apprentice-courses.component';
import { ApprenticeRelationFormComponent } from '@shared/components/apprentice-relation-form/apprentice-relation-form.component';

/**
 * Perfil do aprendiz em página (o "Visualizar" do admin antigo): cabeçalho com RA, CPF, e-mail, celular e situação,
 * e abas que carregam cada parte só quando abertas. Contratos, escolas e contatos têm o resumo em cartões e a
 * tabela de gestão com edição na célula; escolas, atividades e ocorrências também editam pelo formulário.
 */
@Component({
  selector: 'app-apprentice-profile',
  standalone: true,
  imports: [FormsModule, SelectBox, GridTableComponent, NGridColumn, ApprenticeCoursesComponent],
  providers: [ApprenticeProfileStore],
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

  private readonly store = inject(ApprenticeProfileStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);

  readonly profile = this.store.profile;
  readonly loading = this.store.loading;
  readonly error = this.store.error;
  readonly summary = this.store.summary;
  readonly relationError = this.store.relationError;
  readonly documents = this.store.documents;
  readonly docsLoading = this.store.docsLoading;
  readonly docsUploading = this.store.docsUploading;
  readonly docsError = this.store.docsError;
  readonly documentSearch = this.store.documentSearch;
  readonly documentTypeFilter = this.store.documentTypeFilter;
  readonly filteredDocuments = this.store.filteredDocuments;
  readonly setDocumentSearch = this.store.setDocumentSearch;
  readonly setDocumentType = this.store.setDocumentType;

  readonly tabs = PROFILE_TABS;
  readonly tab = signal<TabId>('about');
  readonly documentTypes = DOCUMENT_TYPES;
  readonly person = computed<Person>(() => ({ id: this.apprenticeId(), name: '', ...(this.seed() ?? {}), ...(this.profile() ?? {}) }) as Person);
  readonly active = computed(() => isActive(this.person()));
  readonly about = computed(() => aboutSections(this.person()));
  readonly initials = initials;
  readonly formatCpf = formatCpf;
  readonly date = date;
  readonly contractStatus = contractStatus;
  readonly classNames = classNames;

  /** Tabelas das abas, criadas uma vez por aprendiz. */
  tables!: ProfileTables['relations'];
  contractNotes!: ProfileTables['contractNotes'];
  private persist!: Record<RelationTab, (request: IGridCellPersistRequest) => Observable<unknown>>;

  constructor() {
    effect(() => { const requested = this.initialTab() as TabId; if (PROFILE_TABS.some(item => item.id === requested)) this.tab.set(requested); });
    // documentos só são buscados na primeira vez que a aba abre
    effect(() => { if (this.tab() === 'documents' && !this.store.docsLoaded()) untracked(() => void this.store.loadDocuments()); });
  }

  ngOnInit(): void {
    const id = this.apprenticeId();
    const { relations, contractNotes } = profileTables(id);
    this.tables = relations;
    this.contractNotes = contractNotes;
    void this.store.load(id);
    this.persist = Object.fromEntries(RELATION_TABS.map(tab => [tab, this.store.persistCell(tab)])) as typeof this.persist;
  }

  tableFor(tab: TabId) { return this.tables[tab as RelationTab]; }
  isRelation(tab: TabId): boolean { return (RELATION_TABS as string[]).includes(tab); }
  canEdit(tab: TabId): boolean { return (EDITABLE_TABS as string[]).includes(tab); }
  finished(status: unknown): boolean { return FINISHED_CONTRACT.includes(String(status ?? '')); }
  payroll(value: unknown): string { return isOn(value) ? 'Sim' : 'Não'; }
  persistFor(tab: TabId): ((request: IGridCellPersistRequest) => Observable<unknown>) | null { return this.persist[tab as RelationTab] ?? null; }
  /** Muda a chave da tabela da aba para ela buscar de novo. */
  tableVersion(): number { return this.store.reloads(); }

  reloadDocuments(): void { void this.store.loadDocuments(); }

  uploadDocuments(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    void this.store.upload(files);
  }

  /** O link de download é assinado e vale 30 min: abre direto, sem token. */
  previewDocument(doc: DocItem): void {
    if (!doc.url) { this.store.unavailable(); return; }
    window.open(doc.url, '_blank', 'noopener');
  }

  downloadDocument(doc: DocItem): void {
    if (!doc.url) { this.store.unavailable(); return; }
    const anchor = document.createElement('a'); anchor.href = doc.url; anchor.download = doc.name; anchor.rel = 'noopener'; anchor.click();
  }

  async deleteDocument(doc: DocItem): Promise<void> {
    if (await this.confirm.ask({ title: 'Excluir documento', message: `Excluir "${doc.name}"?`, confirmLabel: 'Excluir', danger: true })) await this.store.deleteDocument(doc);
  }

  fileExtension(doc: DocItem): string { return doc.kind === 'folder' ? 'Pasta' : (doc.name.split('.').pop() || 'Arquivo').toUpperCase(); }
  documentTypeLabel(type?: string): string { return DOCUMENT_TYPE_LABELS[type || 'default'] ?? type ?? 'Documento geral'; }
  documentTone(doc: DocItem): string { const ext = this.fileExtension(doc); if (doc.kind === 'folder') return 'bg-unip-light text-unip'; if (ext === 'PDF') return 'bg-red-50 text-red-600'; if (/XLS/.test(ext)) return 'bg-emerald-50 text-emerald-700'; if (/PNG|JPG|JPEG|WEBP/.test(ext)) return 'bg-amber-50 text-amber-700'; return 'bg-soft text-ink-2'; }

  /** Formulário do vínculo no aside: novo (sem linha) ou edição da linha da tabela. */
  openRelationEditor(tab: TabId, row?: IGridRow): void {
    if (!this.isRelation(tab)) return;
    const kind = tab as RelationTab;
    this.aside.open(ApprenticeRelationFormComponent, {
      inputs: { kind, apprenticeId: this.apprenticeId(), record: row ? snakeKeys<Record<string, unknown>>(row) : null },
      outputs: { saved: () => { this.aside.close('custom'); this.store.afterChange(); } },
      title: ApprenticeRelationFormComponent.title(kind, Boolean(row)),
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `apprentice-${kind}-${row?.['id'] ?? row?.['schoolId'] ?? 'new'}`,
    });
  }

  async deleteRelation(tab: TabId, row: IGridRow): Promise<void> {
    const ok = await this.confirm.ask({ title: 'Remover registro', message: `Remover ${RELATION_LABELS[tab as RelationTab] ?? 'este registro'} do aprendiz?`, confirmLabel: 'Remover', danger: true });
    if (ok) await this.store.deleteRelation(tab as RelationTab, row);
  }
}
