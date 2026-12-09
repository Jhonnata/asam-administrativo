import { Component, DestroyRef, inject, input, model, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage } from '../../../core/api-error';
import { ui } from '../../../shared/ui/tw';
import { InterviewCardComponent } from '../interview-card/interview-card.component';
import { InterviewTagsComponent } from '../interview-tags/interview-tags.component';
import { INTERVIEW_SITUATIONS } from '../models/interview.constants';
import { InterviewFilters } from '../models/interview.models';
import { InterviewService, SelectOption } from '../services/interview.service';

/** Coluna ao lado do calendário: mini calendário, filtros, etiquetas e o cartão "clique e arraste". */
@Component({
  selector: 'app-interview-filters',
  standalone: true,
  imports: [FormsModule, SelectBox, ToggleSwitchComponent, AlguresDatepickerComponent, InputComponent, InterviewCardComponent, InterviewTagsComponent],
  templateUrl: './interview-filters.component.html',
  styleUrl: './interview-filters.component.css',
})
export class InterviewFiltersComponent implements OnInit {
  readonly filters = model.required<InterviewFilters>();
  readonly date = model.required<Date>();
  /** Agenda da triagem: mostra processo e etapa. */
  readonly byProcess = input(false);
  readonly canCreate = input(false);
  /** Processo e etapa que vieram no endereço da página. */
  readonly initialProcess = input<number | null>(null);
  readonly initialStep = input<number | null>(null);
  readonly failed = output<string>();

  readonly ui = ui;
  readonly situations = INTERVIEW_SITUATIONS;
  readonly processes = signal<SelectOption[]>([]);
  readonly steps = signal<SelectOption[]>([]);
  readonly search = signal('');

  private readonly service = inject(InterviewService);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  ngOnInit(): void {
    if (this.byProcess()) void this.loadProcesses();
  }

  private async loadProcesses(): Promise<void> {
    try {
      this.processes.set(await this.service.processes());
    } catch (error: unknown) {
      this.failed.emit(apiErrorMessage(error));
    }
    if (this.initialProcess()) await this.chooseProcess(this.initialProcess(), this.initialStep());
  }

  /** Escolheu o processo: carrega as etapas dele antes de buscar as entrevistas. */
  async chooseProcess(value: unknown, step: number | null = null): Promise<void> {
    const process = value ? Number(value) : null;
    this.steps.set([]);
    if (process) {
      try {
        this.steps.set(await this.service.processSteps(process));
      } catch (error: unknown) {
        this.failed.emit(apiErrorMessage(error));
      }
    }
    this.change({ process, step });
  }

  change(values: Partial<InterviewFilters>): void {
    this.filters.update(filters => ({ ...filters, ...values }));
  }

  /** A pesquisa espera o usuário parar de digitar. */
  typing(value: string): void {
    this.search.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.change({ search: value }), 600);
  }

  toggleTag(tag: string): void {
    const tags = this.filters().tags;
    this.change({ tags: tags.includes(tag) ? tags.filter(item => item !== tag) : [...tags, tag] });
  }

  goTo(date: Date | null): void {
    if (date) this.date.set(date);
  }

  /** O cartão "clique e arraste" leva um texto qualquer, que o calendário entende como "novo agendamento". */
  dragNew(event: DragEvent): void {
    event.dataTransfer?.setData('text/plain', 'asam-new');
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy';
  }
}
