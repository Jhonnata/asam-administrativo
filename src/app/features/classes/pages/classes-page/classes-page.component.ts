import { Component, computed, inject, OnInit, TemplateRef, viewChild, ViewContainerRef } from '@angular/core';
import { TemplateAside } from '../../../../shared/services/template-aside';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AsideService, EAsideCustomSize, InputComponent, SelectBox } from '@algures/components';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CLASSES_LIST } from '../../../crud/configs/classes.configs';
import { ClassCloneComponent } from '../../components/class-clone/class-clone.component';
import { PublicId } from '../../../../core/public-id';
import { CLASS_TABS } from '../../configs/classes-page.configs';
import { Tab } from '../../models/classes-page.models';
import { ClassesPageStore } from '../../states/classes-page.store';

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
  providers: [ClassesPageStore],
  templateUrl: './classes-page.component.html',
})
export class ClassesPageComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly tabs = CLASS_TABS;
  readonly config = CLASSES_LIST;

  private readonly store = inject(ClassesPageStore);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly route = inject(ActivatedRoute);
  private readonly table = viewChild(CrudTableComponent);

  readonly tab = this.store.tab;
  readonly current = this.store.current;
  readonly running = this.store.running;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly pending = this.store.pending;
  readonly allClasses = this.store.allClasses;
  readonly personalityOpen = this.store.personalityOpen;
  readonly average = this.store.average;
  readonly days = this.store.days;
  readonly upcomingClass = this.store.upcomingClass;
  readonly term = this.store.term;
  readonly loadingUpcoming = this.store.loadingUpcoming;
  readonly upcomingRows = this.store.upcomingRows;
  readonly select = this.store.select;
  readonly closePending = this.store.closePending;
  readonly setFilter = this.store.setFilter;
  readonly setTerm = this.store.setTerm;
  readonly canCreate = computed(() => this.auth.can()('classes', 'create'));
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));
  personalityClass: PublicId | null = null;
  private readonly panels = inject(TemplateAside);
  private readonly panelView = inject(ViewContainerRef);
  private closePanel: (() => void) | null = null;

  ngOnInit(): void {
    const tb = this.route.snapshot.queryParamMap.get('tb');
    if (tb === 'formation' || tb === 'fixed') this.store.open(tb);
  }

  tabClass(tab: Tab): string {
    return `inline-flex items-center gap-1.5 rounded-full border-0 px-4 py-1.5 text-[12px] font-semibold cursor-pointer transition-colors ${this.tab() === tab ? 'bg-card text-unip shadow-sm' : 'bg-transparent text-ink-2 hover:text-ink'}`;
  }

  openClone(): void {
    this.aside.open(ClassCloneComponent, {
      outputs: { changed: () => { this.table()?.reload(); this.store.setNotice('Turma(s) duplicada(s).'); } },
      title: 'Duplicar Turma(s)', target: 'custom', size: EAsideCustomSize.w40, id: 'classes-clone',
    });
  }

  async updateStatus(): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Atualizar Situação Aprendizes', message: 'Executar a rotina que atualiza a situação das turmas e dos aprendizes?', confirmLabel: 'Atualizar' }))) return;
    if (await this.store.updateStatus()) this.table()?.reload();
  }

  async evolute(): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Evoluir Aprendizes', message: 'Concluir as matrículas e evoluir os aprendizes para o grupo seguinte?', confirmLabel: 'Evoluir' }))) return;
    if (await this.store.evolute()) this.table()?.reload();
  }

  openPersonality(panel: TemplateRef<unknown>): void {
    if (!this.personalityOpen()) this.store.togglePersonality();
    this.closePanel = this.panels.open(panel, this.panelView, 'Extrair testes de personalidade', undefined, () => this.store.closePersonality());
  }

  closePersonality(): void { this.closePanel?.(); }

  personalityZip(): void { void this.store.personalityZip(String(this.personalityClass)); }

  brDate(value: unknown): string {
    const text = value ? String(value).slice(0, 10) : '';
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text.split('-').reverse().join('/') : '-';
  }

  lower(value: unknown): string { return String(value ?? '').toLowerCase(); }
}
