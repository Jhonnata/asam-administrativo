import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { CardClassroom, ClassCard, percent, performanceTone, score } from '../../models/class-card.models';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;

/**
 * Detalhe do matriculado por atividade socioeducativa (o `detailView` da tabela do legado): média, desempenho e
 * presença em cada uma, atalho para o boletim, e "Adicionar Aprendiz na disciplina" com as salas da turma em que ele
 * ainda não está.
 */
@Component({
  selector: 'app-subscriber-classrooms',
  standalone: true,
  imports: [FormsModule, SelectBox],
  templateUrl: './subscriber-classrooms.component.html',
  styleUrl: './subscriber-classrooms.component.css',
})
export class SubscriberClassroomsComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly percent = percent;
  readonly score = score;
  readonly tone = performanceTone;
  readonly classId = input.required<PublicId>();
  readonly apprenticeId = input.required<number>();
  readonly canUpdate = input(false);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly router = inject(Router);
  private readonly changes = inject(ChangeDetectorRef);

  room: number | null = null;
  readonly rooms = signal<CardClassroom[]>([]);
  readonly all = signal<Row[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly missing = computed(() => {
    const inside = new Set(this.rooms().map(room => room.classroom_id));
    return this.all().filter(room => !inside.has(Number(room['id']))).map(room => ({ id: Number(room['id']), text: `${room['subject_name']}${room['employee_name'] ? ' · ' + room['employee_name'] : ''}` }));
  });

  async ngOnInit(): Promise<void> {
    await this.load();
    try { this.all.set(await this.api.get<Row[]>(`classes/${this.classId()}/classrooms`)); } catch { this.all.set([]); }
    this.changes.markForCheck();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const card = await this.api.get<ClassCard>(`classes/${this.classId()}/subscribers/${this.apprenticeId()}/report-card`);
      this.rooms.set(card.classrooms);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
      this.changes.markForCheck();
    }
  }

  async add(): Promise<void> {
    if (!this.room) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.api.create(`classes/${this.classId()}/subscribers/${this.apprenticeId()}/classrooms`, { classroom_id: this.room });
      this.room = null;
      this.notice.set('Aprendiz adicionado na disciplina.');
      this.changed.emit();
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível adicionar o aprendiz na disciplina.'));
    } finally {
      this.saving.set(false);
      this.changes.markForCheck();
    }
  }

  reportCard(): void {
    this.aside.close('custom');
    void this.router.navigate(['/turmas', this.classId(), 'aprendizes', this.apprenticeId(), 'boletim']);
  }
}
