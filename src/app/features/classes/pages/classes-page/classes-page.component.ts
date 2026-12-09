import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AsideService, EAsideCustomSize, InputComponent, SelectBox } from '@algures/components';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../../core/api-error';
import { apiUrl } from '../../../../core/api-url';
import { QueryValue } from '../../../../core/v2-table';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudOption } from '../../../crud/crud.models';
import { CLASSES_LIST } from '../../../crud/classes.configs';
import { ClassCloneComponent, classOptionText } from '../../components/class-clone/class-clone.component';
import { downloadPersonalityZip } from '../../class-exports';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;
type Tab = 'initiation' | 'formation' | 'fixed' | 'apprentices';

interface TabInfo { id: Tab; label: string; icon: string; title: string; text: string; params: Record<string, QueryValue> }

/** As abas do legado, na mesma ordem, com os filtros de cada uma (`ended` e `cEducation`). */
export const CLASS_TABS: TabInfo[] = [
  { id: 'initiation', label: 'Iniciação ao Mundo do trabalho', icon: 'pli-suitcase', title: 'Iniciação ao Mundo do Trabalho', text: 'Lista de todas as turmas de Iniciação ao Mundo do trabalho.', params: { ended: 1 } },
  { id: 'formation', label: 'Formação Continuada', icon: 'pli-blackboard', title: 'Formação Continuada', text: 'Lista de todas as turmas de formação continuada.', params: { ended: 0, continuing_education: 1 } },
  { id: 'fixed', label: 'Aprendizagem profissional', icon: 'pli-notepad', title: 'Aprendizagem Profissional', text: 'Lista de todas as turmas de Aprendizagem Profissional.', params: { ended: 0, continuing_education: 0 } },
  { id: 'apprentices', label: 'Aprendizes', icon: 'pli-students', title: 'Aprendiz', text: 'Lista de jovens próximos de evoluir.', params: {} },
];

/**
 * Tela de Turmas do legado (`Classes/Views/list.php`): "Extrair testes de personalidade"; as abas Iniciação ao Mundo
 * do Trabalho (com "Atualizar Situação Aprendizes" e "Evoluir Aprendizes"), Formação Continuada e Aprendizagem
 * Profissional, cada uma com "Cadastrar Turma" e "Duplicar Turmas"; e a aba Aprendizes, com os jovens próximos de
 * evoluir (porcentagem mínima, dias até o fim da Iniciação e turma). `?tb=formation|fixed` abre a aba, como no legado.
 * O legado rodava as duas rotinas sozinho ao abrir a tela; aqui elas só rodam pelos botões.
 */
@Component({
  selector: 'app-classes-page',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, CrudTableComponent],
  template: `
    <div class="grid gap-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="inline-flex max-w-full flex-wrap gap-1 rounded-[22px] bg-chip p-1" role="tablist" aria-label="Turmas">
          @for (item of tabs; track item.id) {
            <button type="button" role="tab" [attr.aria-selected]="tab() === item.id" [class]="tabClass(item.id)" [title]="item.label" (click)="select(item.id)" [attr.data-testid]="'classes-tab-' + item.id">
              <i [class]="item.icon" aria-hidden="true"></i> {{ item.label }}
            </button>
          }
        </div>
        <button type="button" [class]="ui.btnOutline" (click)="togglePersonality()" [attr.aria-expanded]="personalityOpen()" data-testid="classes-personality">
          <i class="pli-download" aria-hidden="true"></i> Extrair testes de personalidade
        </button>
      </div>

      @if (personalityOpen()) {
        <section class="grid gap-3 rounded-[10px] border border-line bg-card p-3 md:grid-cols-[minmax(0,1fr)_auto]" data-testid="classes-personality-panel">
          <div>
            <alg-select-box mode="floating-label" label="Turma" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="allClasses()" field-value="id" field-text="text"
                            [(ngModel)]="personalityClass" data-testid="classes-personality-class" />
            <p class="mt-1.5 text-[11px] text-ink-3">Serão considerados aprendizes ativos, matriculados em andamento e testes com respostas.</p>
          </div>
          <div class="flex items-start gap-2">
            <button type="button" [class]="ui.btnOutline" (click)="personalityOpen.set(false)">Cancelar</button>
            <button type="button" [class]="ui.btnPrimary" [disabled]="running() === 'personality' || !personalityClass" (click)="personalityZip()" data-testid="classes-personality-zip">
              {{ running() === 'personality' ? 'Gerando...' : 'Baixar ZIP' }}
            </button>
          </div>
        </section>
      }

      @if (notice()) {<div class="rounded-[7px] border border-teal/30 bg-teal-pale px-3.5 py-2.5 text-[12px] text-teal" role="status" data-testid="classes-notice">{{ notice() }}</div>}
      @if (error()) {<div [class]="ui.formError" role="alert" data-testid="classes-error">{{ error() }}</div>}

      @if (pending(); as rows) {
        <section class="grid gap-2 rounded-[10px] border border-warn/40 bg-warn-bg/40 p-3" data-testid="classes-status-pending" aria-labelledby="pending-title">
          <div class="flex items-center justify-between gap-2">
            <h3 id="pending-title" class="m-0 text-[13px] font-semibold text-ink">Atualização de Situação dos Aprendizes</h3>
            <button type="button" [class]="ui.btnOutline + ' min-h-7 px-2 text-[11px]'" (click)="pending.set(null)">Fechar</button>
          </div>
          <p class="m-0 text-[12px] text-warn"><strong>Atenção:</strong> Encontramos aprendizes sem atualização de situação, possivelmente sem contrato. Verifique os registros abaixo.</p>
          <div class="overflow-x-auto rounded-[8px] border border-line bg-card">
            <table class="w-full border-collapse text-[12px]">
              <thead class="bg-soft text-left text-[11px] text-ink-3"><tr><th class="px-2 py-1.5">#</th><th class="px-2 py-1.5">ID Turma</th><th class="px-2 py-1.5">Aprendiz</th><th class="px-2 py-1.5">ID Aprendiz</th><th class="px-2 py-1.5">Turma</th><th class="px-2 py-1.5">Folha</th><th class="px-2 py-1.5">Data da chamada</th></tr></thead>
              <tbody>
                @for (row of rows; track $index) {
                  <tr class="border-t border-line"><td class="px-2 py-1.5">{{ $index + 1 }}</td><td class="px-2 py-1.5">{{ row['classId'] ?? '-' }}</td><td class="px-2 py-1.5">{{ row['apprenticeName'] ?? '-' }}</td>
                    <td class="px-2 py-1.5">{{ row['apprenticeId'] ?? '-' }}</td><td class="px-2 py-1.5">{{ row['className'] ?? '-' }}</td><td class="px-2 py-1.5">{{ row['sheetId'] ?? '-' }}</td><td class="px-2 py-1.5">{{ brDate(row['attendanceDate']) }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <section [class]="ui.panel">
        <div [class]="ui.cardHead"><div><div [class]="ui.cardTitle">{{ current().title }}</div><div [class]="ui.cardSub">{{ current().text }}</div></div></div>
        <div [class]="ui.cardBody + ' grid gap-3'">
          @if (tab() === 'apprentices') {
            <div class="grid gap-3 md:grid-cols-[140px_140px_minmax(0,360px)_minmax(0,1fr)]" role="search" aria-label="Filtros dos aprendizes" data-testid="classes-evolute-filters">
              <alg-input mode="floating-label" type="number" label="Porcentagem" placeholder="Padrão: 80%" [ngModel]="average()" (ngModelChange)="average.set($event); loadUpcoming()" data-testid="classes-evolute-average" />
              <alg-input mode="floating-label" type="number" label="Dias" placeholder="Padrão: 2 dias" [ngModel]="days()" (ngModelChange)="days.set($event); loadUpcoming()" data-testid="classes-evolute-days" />
              <alg-select-box mode="floating-label" label="Turma" placeholder="Selecionar Turma..." dropdown-parent="body" [filter]="true" [data]="allClasses()" field-value="id" field-text="text"
                              [ngModel]="upcomingClass()" (ngModelChange)="upcomingClass.set($event); loadUpcoming()" data-testid="classes-evolute-class" />
              <input type="search" class="self-end rounded-[7px] border border-line bg-card px-3 py-2 text-[12px]" placeholder="Pesquisar" aria-label="Pesquisar aprendizes" [ngModel]="term()" (ngModelChange)="term.set($event)" data-testid="classes-evolute-search" />
            </div>
            <div class="overflow-x-auto rounded-[8px] border border-line">
              <table class="w-full border-collapse text-[12px]" data-testid="classes-evolute-table">
                <thead class="bg-soft text-left text-[11px] text-ink-3"><tr><th class="px-2.5 py-2">Aprendiz</th><th class="px-2.5 py-2">Turma Atual</th><th class="px-2.5 py-2">Evoluir para</th><th class="px-2.5 py-2 text-center">Porcentagem Aulas</th></tr></thead>
                <tbody>
                  @if (loadingUpcoming()) {
                    <tr><td colspan="4" class="px-2.5 py-4 text-center text-ink-3">Carregando…</td></tr>
                  } @else {
                    @for (row of upcomingRows(); track row['apprentice_id'] + '-' + row['class_id']) {
                      <tr class="border-t border-line">
                        <td class="px-2.5 py-2">
                          <div class="flex items-center gap-2">
                            <img src="assets/apprentice/picture-upload.png" alt="" class="size-8 rounded-full object-cover" />
                            <div class="grid min-w-0 gap-0.5">
                              <span class="truncate font-semibold capitalize text-ink" [title]="row['name']">{{ lower(row['name']) }}</span>
                              <span class="text-[11px] text-ink-3"><i class="pli-id-card" aria-hidden="true"></i> {{ row['cpf'] || '___.___.___-__' }}</span>
                              <span class="h-1.5 w-40 overflow-hidden rounded-full bg-chip" role="progressbar" [attr.aria-valuenow]="row['average']" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="'Aulas: ' + row['average'] + '%'"><span class="block h-full bg-teal" [style.width.%]="row['average']"></span></span>
                            </div>
                          </div>
                        </td>
                        <td class="px-2.5 py-2 font-semibold text-ink">{{ row['class_name'] }}{{ row['day_of_week'] ? ' - (' + row['day_of_week'] + ')' : '' }}</td>
                        <td class="px-2.5 py-2">{{ row['evolute_to'] || '—' }}</td>
                        <td class="px-2.5 py-2 text-center">{{ row['average'] }}</td>
                      </tr>
                    } @empty {
                      <tr><td colspan="4" class="px-2.5 py-4 text-center text-ink-3">Nenhum aprendiz próximo de evoluir.</td></tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <div class="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Ações das turmas">
              @if (canCreate()) {
                <button type="button" [class]="ui.btnOutline" (click)="openClone()" data-testid="classes-clone"><i class="pli-duplicate-layer" aria-hidden="true"></i> Duplicar Turmas</button>
              }
              @if (tab() === 'initiation' && canUpdate()) {
                <button type="button" [class]="ui.btnOutline" title="Atualizar Situação Aprendizes" [disabled]="running() === 'status'" (click)="updateStatus()" data-testid="classes-update-status">
                  <i class="pli-reload-3" [class.animate-spin]="running() === 'status'" aria-hidden="true"></i> Atualizar Situação Aprendizes
                </button>
                <button type="button" [class]="ui.btnOutline" title="Evoluir Aprendizes" [disabled]="running() === 'evolute'" (click)="evolute()" data-testid="classes-evolute">
                  <i [class]="running() === 'evolute' ? 'pli-reload-3 animate-spin' : 'pli-find-user'" aria-hidden="true"></i> Evoluir Aprendizes
                </button>
              }
            </div>
            @switch (tab()) {
              @case ('initiation') { <app-crud-table [config]="config" [extraParams]="tabs[0].params" /> }
              @case ('formation') { <app-crud-table [config]="config" [extraParams]="tabs[1].params" /> }
              @case ('fixed') { <app-crud-table [config]="config" [extraParams]="tabs[2].params" /> }
            }
          }
        </div>
      </section>
    </div>
  `,
})
export class ClassesPageComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly tabs = CLASS_TABS;
  readonly config = CLASSES_LIST;

  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly route = inject(ActivatedRoute);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly table = viewChild(CrudTableComponent);

  readonly tab = signal<Tab>('initiation');
  readonly current = computed(() => this.tabs.find(item => item.id === this.tab())!);
  readonly canCreate = computed(() => this.auth.can()('classes', 'create'));
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));
  readonly running = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly pending = signal<Row[] | null>(null);

  readonly allClasses = signal<CrudOption[]>([]);
  readonly personalityOpen = signal(false);
  personalityClass: PublicId | null = null;

  readonly average = signal<string | number | null>(null);
  readonly days = signal<string | number | null>(null);
  readonly upcomingClass = signal<number | null>(null);
  readonly term = signal('');
  readonly upcoming = signal<Row[]>([]);
  readonly loadingUpcoming = signal(false);
  readonly upcomingRows = computed(() => {
    const term = this.term().trim().toLowerCase();
    return term ? this.upcoming().filter(row => `${row['name']} ${row['cpf']} ${row['class_name']} ${row['evolute_to']}`.toLowerCase().includes(term)) : this.upcoming();
  });
  private classesLoaded = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    const tb = this.route.snapshot.queryParamMap.get('tb');
    if (tb === 'formation' || tb === 'fixed') this.tab.set(tb);
  }

  tabClass(tab: Tab): string {
    return `inline-flex items-center gap-1.5 rounded-full border-0 px-4 py-1.5 text-[12px] font-semibold cursor-pointer transition-colors ${this.tab() === tab ? 'bg-card text-unip shadow-sm' : 'bg-transparent text-ink-2 hover:text-ink'}`;
  }

  select(tab: Tab): void {
    this.tab.set(tab);
    this.notice.set(null);
    this.error.set(null);
    if (tab === 'apprentices') {
      void this.loadClasses();
      this.loadUpcoming();
    }
  }

  togglePersonality(): void {
    this.personalityOpen.set(!this.personalityOpen());
    if (this.personalityOpen()) void this.loadClasses();
  }

  /** As turmas dos selects (grande): só quando um deles aparece. */
  private async loadClasses(): Promise<void> {
    if (this.classesLoaded) return;
    this.classesLoaded = true;
    try {
      const rows = await this.api.all<Row>('classes', {});
      this.allClasses.set(rows.map(row => ({ id: row['id'], text: `[${row['id']}] ${classOptionText(row)}` })));
      this.changes.markForCheck();
    } catch (error: unknown) {
      this.classesLoaded = false;
      this.error.set(apiErrorMessage(error));
    }
  }

  /** Como o formulário do legado, que recarregava a tabela a cada mudança; aqui espera parar de digitar. */
  loadUpcoming(): void {
    clearTimeout(this.timer);
    this.loadingUpcoming.set(true);
    this.timer = setTimeout(async () => {
      const params: Record<string, string | number> = {};
      if (this.average() !== null && this.average() !== '') params['average'] = Number(this.average());
      if (this.days() !== null && this.days() !== '') params['days'] = Number(this.days());
      if (this.upcomingClass()) params['class_id'] = this.upcomingClass()!;
      try {
        this.upcoming.set(await this.api.get<Row[]>('classes/promotions/upcoming', params));
      } catch (error: unknown) {
        this.error.set(apiErrorMessage(error));
      } finally {
        this.loadingUpcoming.set(false);
        this.changes.markForCheck();
      }
    }, 300);
  }

  openClone(): void {
    this.aside.open(ClassCloneComponent, {
      outputs: { changed: () => { this.table()?.reload(); this.notice.set('Turma(s) duplicada(s).'); } },
      title: 'Duplicar Turma(s)', target: 'custom', size: EAsideCustomSize.w40, id: 'classes-clone',
    });
  }

  /** "Atualizar Situação Aprendizes": a rotina do banco; os aprendizes sem atualização aparecem numa tabela. */
  async updateStatus(): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Atualizar Situação Aprendizes', message: 'Executar a rotina que atualiza a situação das turmas e dos aprendizes?', confirmLabel: 'Atualizar' }))) return;
    await this.run('status', async () => {
      const result = await this.api.create<{ result_sets: Row[][] }>('classes/status-sync', {});
      const rows = (result.result_sets ?? []).find(set => set.length && 'apprenticeId' in set[0]) ?? [];
      this.pending.set(rows.length ? rows : null);
      this.table()?.reload();
      return rows.length ? `Atualização de status das turmas executada. ${rows.length} aprendiz(es) sem atualização.` : 'Atualização de status das turmas executada. Nenhum aprendiz pendente de verificação.';
    });
  }

  /** "Evoluir Aprendizes": conclui e promove para o grupo seguinte. */
  async evolute(): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Evoluir Aprendizes', message: 'Concluir as matrículas e evoluir os aprendizes para o grupo seguinte?', confirmLabel: 'Evoluir' }))) return;
    await this.run('evolute', async () => {
      const result = await this.api.create<{ concluded: number; apprentices: Row[] }>('classes/promotions', {});
      const promoted = (result.apprentices ?? []).filter(row => row['outcome'] === 'promoted').length;
      this.table()?.reload();
      return `Evolução executada: ${result.concluded ?? 0} matrícula(s) concluída(s) e ${promoted} aprendiz(es) evoluído(s).`;
    });
  }

  async personalityZip(): Promise<void> {
    const classId = String(this.personalityClass);
    await this.run('personality', () => downloadPersonalityZip(async () => {
      const response = await firstValueFrom(this.http.get<{ data: Row[]; meta?: { active_apprentices?: number } }>(apiUrl(`classes/${classId}/personality-attempts/export`)));
      return { items: response.data ?? [], active: Number(response.meta?.active_apprentices ?? 0) };
    }, classId));
  }

  private async run(name: string, action: () => Promise<string>): Promise<void> {
    this.running.set(name);
    this.notice.set(null);
    this.error.set(null);
    try {
      this.notice.set(await action());
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.running.set(null);
      this.changes.markForCheck();
    }
  }

  brDate(value: unknown): string {
    const text = value ? String(value).slice(0, 10) : '';
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text.split('-').reverse().join('/') : '-';
  }

  lower(value: unknown): string { return String(value ?? '').toLowerCase(); }
}
