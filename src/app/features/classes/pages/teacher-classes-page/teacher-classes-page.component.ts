import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ClassTableComponent } from '../../components/class-table/class-table.component';
import { remoteTable } from '../../../../core/remote-table';
import { tag, ui } from '../../../../shared/ui/tw';

type TeacherTab = 'initial' | 'continuing' | 'professional';

const TABS: { id: TeacherTab; label: string; empty: string }[] = [
  { id: 'initial', label: 'Iniciação ao Mundo do Trabalho', empty: 'Nenhuma turma de Iniciação ao Mundo do Trabalho encontrada.' },
  { id: 'continuing', label: 'Formação Continuada', empty: 'Nenhuma turma de Formação Continuada encontrada.' },
  { id: 'professional', label: 'Aprendizagem Profissional', empty: 'Nenhuma turma de Aprendizagem Profissional encontrada.' },
];

/** Turmas do instrutor por modalidade; a aba fica na URL (?tab=) para o menu lateral marcar o item. */
@Component({
  selector: 'app-teacher-classes-page',
  standalone: true,
  imports: [ClassTableComponent],
  template: `
    <section [class]="ui.card">
      <div [class]="ui.cardHead">
        <div><div [class]="ui.cardTitle">Turmas do instrutor</div><div [class]="ui.cardSub">Listas organizadas por modalidade e situação</div></div>
      </div>
      <nav [class]="ui.tabs" aria-label="Modalidades de turma">
        @for (item of tabs; track item.id) {
          <button type="button" [class]="ui.tab" [attr.aria-pressed]="tab() === item.id" (click)="select(item.id)">{{ item.label }}</button>
        }
      </nav>
      <div [class]="ui.cardBodyGrid">
        @for (current of [tab()]; track current) {
          <app-class-table [table-key]="'admin-teacher-' + current + '-v1'" [remote]="remotes[current]" [no-data-text]="emptyText(current)" />
        }
      </div>
    </section>
  `,
})
export class TeacherClassesPageComponent {
  readonly ui = ui;
  readonly tag = tag;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly tabs = TABS;
  readonly remotes = {
    initial: remoteTable('classes', { ended: 1 }),
    continuing: remoteTable('classes', { ended: 0, continuing_education: 1 }),
    professional: remoteTable('classes', { ended: 0, continuing_education: 0 }),
  };
  readonly tab = toSignal(
    this.route.queryParamMap.pipe(map(params => TABS.find(item => item.id === params.get('tab'))?.id ?? 'initial')),
    { initialValue: 'initial' as TeacherTab },
  );

  constructor() {
    if (!this.route.snapshot.queryParamMap.get('tab')) this.select('initial', true);
  }

  emptyText(tab: TeacherTab): string { return TABS.find(item => item.id === tab)?.empty ?? ''; }

  select(tab: TeacherTab, replaceUrl = false): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { tab }, replaceUrl });
  }
}
