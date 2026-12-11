import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { ClassTableComponent } from '../../components/class-table/class-table.component';
import { remoteTable } from '../../../../core/remote-table';
import { tag, ui } from '../../../../shared/ui/tw';
import { TeacherTab } from '../../models/teacher-classes-page.models';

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
  templateUrl: './teacher-classes-page.component.html',
})
export class TeacherClassesPageComponent {
  readonly ui = ui;
  readonly tag = tag;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly tabs = TABS;
  readonly remotes = {
    initial: remoteTable('classes', { with_comments: 1, ended: 1 }),
    continuing: remoteTable('classes', { with_comments: 1, ended: 0, continuing_education: 1 }),
    professional: remoteTable('classes', { with_comments: 1, ended: 0, continuing_education: 0 }),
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
