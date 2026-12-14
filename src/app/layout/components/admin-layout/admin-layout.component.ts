import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AlgCustomAsideComponent, AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthStore } from '@core/services/auth.store';
import { NavigationLoadingService } from '@core/services/navigation-loading.service';
import { DashboardStore } from '@shared/states/dashboard.store';
import { DASHBOARD_PROFILES, ProfileStore } from '@shared/states/profile.store';
import { AsideRefreshDirective } from '../aside-refresh.directive';
import { SidebarComponent } from '../sidebar.component';
import { NavCategory, NavNode, PageData } from '../../layout.types';
import { LayoutStore } from '../../states/layout.store';
import { LayoutPreferencesStore } from '../../states/layout-preferences.store';
import { LayoutSettingsComponent } from '../layout-settings.component';
import { apiNavigation } from '../../navigation';
import { tag, ui } from '@shared/ui/tw';
import { ThemeMenuComponent } from '@layout/components/theme-menu/theme-menu.component';

const leaf = (node: Omit<NavNode, 'children'>): NavNode => ({ ...node, children: [] });

/** Shell da aplicação: menu lateral, topo com o perfil do painel e as páginas roteadas. */
@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [RouterOutlet, FormsModule, SelectBox, ThemeMenuComponent, SidebarComponent, AlgCustomAsideComponent, AsideRefreshDirective],
  templateUrl: './admin-layout.component.html',
  host: { class: 'block min-h-screen' },
})
export class AdminLayoutComponent {
  readonly layout = inject(LayoutStore);
  readonly profile = inject(ProfileStore);
  readonly dashboard = inject(DashboardStore);
  readonly auth = inject(AuthStore);
  readonly navigationLoading = inject(NavigationLoadingService);
  readonly prefs = inject(LayoutPreferencesStore);
  private readonly aside = inject(AsideService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly profiles = DASHBOARD_PROFILES;
  readonly ui = ui;
  readonly tag = tag;
  readonly page = signal<PageData>({ title: 'Visão geral', subtitle: '' });
  /** Indicadores (e o botão de atualizá-los) são só do painel; as outras telas buscam apenas o que mostram. */
  readonly onDashboard = signal(false);

  readonly navigation = computed<NavCategory[]>(() => {
    const can = this.profile.can();
    const classes = this.dashboard.classes();
    const process = this.dashboard.process();
    const follow: NavNode[] = [];
    if (can.selection) {
      follow.push(leaf({ id: 'selection', title: 'Processos de triagem', icon: 'pli-student-hat', route: '/processos-seletivos', badge: process?.totalOpenedProcess ?? null }));
    }
    if (can.activeClasses) {
      follow.push(leaf({ id: 'active-classes', title: 'Turmas em andamento', icon: 'pli-blackboard', route: '/turmas', badge: classes?.totalClassesInProgress ?? null }));
    }
    if (can.teacherClasses) {
      follow.push({
        id: 'teacher-classes', title: 'Minhas turmas', icon: 'pli-blackboard', route: null, badge: classes?.totalClasses ?? null,
        children: [
          leaf({ id: 'teacher-initial', title: 'Iniciação ao Mundo do Trabalho', icon: null, route: '/minhas-turmas', queryParams: { tab: 'initial' } }),
          leaf({ id: 'teacher-continuing', title: 'Formação Continuada', icon: null, route: '/minhas-turmas', queryParams: { tab: 'continuing' } }),
          leaf({ id: 'teacher-professional', title: 'Aprendizagem Profissional', icon: null, route: '/minhas-turmas', queryParams: { tab: 'professional' } }),
        ],
      });
    }
    if (this.auth.can()('reports', 'view')) {
      follow.push(leaf({ id: 'teaching-indicators', title: 'Indicadores de ensino', icon: 'pli-bar-chart', route: '/indicadores' }));
    }
    if (can.apprentices) {
      follow.push(leaf({ id: 'apprentices', title: 'Aprendizes', icon: 'pli-students', route: '/aprendizes', badge: this.dashboard.apprentice()?.totalApprentices ?? null }));
    }
    return [
      { id: 'main', category: 'Menu principal', items: [leaf({ id: 'dashboard', title: 'Visão geral', icon: 'pli-home', route: '/dashboard' })] },
      ...(follow.length ? [{ id: 'follow', category: 'Acompanhamento', items: follow }] : []),
      // menu do usuário vindo da API (tabela nav + permissões)
      ...apiNavigation(this.auth.navigation()),
    ];
  });

  readonly updatedAt = computed(() => {
    const date = this.dashboard.updatedAt();
    return date ? new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '—';
  });

  constructor() {
    // menu aberto por cima do conteúdo (celular/tablet): a página atrás não rola
    effect(() => {
      if (typeof document !== 'undefined') document.body.style.overflow = this.layout.overlay() ? 'hidden' : '';
    });
    inject(DestroyRef).onDestroy(() => { if (typeof document !== 'undefined') document.body.style.overflow = ''; });
    void this.auth.loadAccess();
    void this.prefs.load();
    // o layout é criado durante a navegação; o NavigationEnd dela chega depois e preenche o título
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.updatePage());
  }

  changeProfile(code: string | null): void {
    // o select emite o valor atual ao iniciar; só troca quando o perfil muda de fato
    if (!code || code === this.profile.role()) return;
    this.profile.setPreview(code === this.auth.dashboardRole() ? null : code);
    void this.router.navigateByUrl('/dashboard');
  }

  resetProfile(): void { this.changeProfile(this.auth.dashboardRole()); }

  refresh(): void { void this.dashboard.reload(); }

  openSettings(): void {
    this.aside.open(LayoutSettingsComponent, { title: 'Layout e preferências', target: 'custom', size: EAsideCustomSize.w30, id: 'layout-settings' });
  }

  logout(): void {
    this.profile.setPreview(null);
    void this.auth.logout();
    this.dashboard.reset();
    void this.router.navigateByUrl('/login');
  }

  private updatePage(): void {
    this.onDashboard.set(this.router.url.split('?')[0] === '/dashboard');
    let route = this.route;
    while (route.firstChild) route = route.firstChild;
    const data = (route.snapshot?.data ?? {}) as Partial<PageData>;
    if (data.title) this.page.set({ title: data.title, subtitle: data.subtitle ?? '' });
  }
}
