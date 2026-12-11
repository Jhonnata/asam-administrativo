import { ChangeDetectorRef, Component, inject, input, OnInit } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { PublicId } from '../../../../core/public-id';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { CertificateIssueComponent } from '../../../classes/components/certificate-issue/certificate-issue.component';
import { COURSE_STATUS } from '../../configs/apprentices.configs';
import { Attempt, CourseCard } from '../../models/apprentice-courses.models';
import { ApprenticeCoursesStore } from '../../states/apprentice-courses.store';

const brDate = (value: string | null) => (value ? value.slice(0, 10).split('-').reverse().join('/') : '—');

/**
 * Visão geral do aprendiz (o "Informações do Aprendiz" do legado): cursos de cada turma com
 * desempenho, nota média e boletim, emissão do certificado e os testes de personalidade sem turma.
 */
@Component({
  selector: 'app-apprentice-courses',
  standalone: true,
  imports: [DecimalPipe, FormsModule, RouterLink, SelectBox],
  providers: [ApprenticeCoursesStore],
  templateUrl: './apprentice-courses.component.html',
})
export class ApprenticeCoursesComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly brDate = brDate;
  readonly apprenticeId = input.required<string>();
  readonly classes = input<{ id: PublicId; name: string }[]>([]);
  private readonly store = inject(ApprenticeCoursesStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  readonly cards = this.store.cards;
  readonly attempts = this.store.attempts;
  readonly attemptsLoading = this.store.attemptsLoading;
  readonly tests = this.store.tests;
  readonly applying = this.store.applying;
  readonly attemptError = this.store.attemptError;
  readonly attemptNotice = this.store.attemptNotice;
  readonly toggle = this.store.toggle;
  testId: number | null = null;

  status(value: string) { return COURSE_STATUS[value] ?? [value || '—', 'n']; }

  ngOnInit(): void { this.store.load(this.apprenticeId(), this.classes()); }

  certificate(card: CourseCard): void {
    this.aside.open(CertificateIssueComponent, {
      inputs: { classId: card.classId, apprenticeId: this.apprenticeId() },
      outputs: { issued: () => void this.store.loadCard(card.classId) },
      title: `Emitir certificado · ${card.className}`,
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `certificate-${card.classId}-${this.apprenticeId()}`,
    });
  }

  async apply(): Promise<void> {
    if (!(await this.store.apply(this.testId))) return;
    this.testId = null;
    this.changes.markForCheck();
  }

  async attemptAction(attempt: Attempt, action: 'reapply' | 'reset'): Promise<void> {
    const label = action === 'reset' ? 'resetar' : 'reaplicar';
    const ok = await this.confirm.ask({ title: `${action === 'reset' ? 'Resetar' : 'Reaplicar'} tentativa`, message: `Confirma ${label} esta tentativa? O histórico anterior será preservado.`, confirmLabel: action === 'reset' ? 'Resetar' : 'Reaplicar', danger: action === 'reset' });
    if (ok) await this.store.attemptAction(attempt, action);
  }
}
