import { ChangeDetectorRef, Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AsideService, SelectBox } from '@algures/components';
import { tag, ui } from '../../../../shared/ui/tw';
import { percent, performanceTone, score } from '../../models/class-card.models';
import { PublicId } from '../../../../core/public-id';
import { SubscriberClassroomsStore } from '../../states/subscriber-classrooms.store';

/**
 * Detalhe do matriculado por atividade socioeducativa (o `detailView` da tabela do legado): média, desempenho e
 * presença em cada uma, atalho para o boletim, e "Adicionar Aprendiz na disciplina" com as salas da turma em que ele
 * ainda não está.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-subscriber-classrooms',
  standalone: true,
  imports: [FormsModule, SelectBox],
  providers: [SubscriberClassroomsStore],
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
  readonly apprenticeId = input.required<PublicId>();
  readonly canUpdate = input(false);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(SubscriberClassroomsStore);
  private readonly router = inject(Router);
  private readonly changes = inject(ChangeDetectorRef);

  room: number | null = null;
  readonly rooms = this.store.rooms;
  readonly loading = this.store.loading;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly missing = this.store.missing;

  ngOnInit(): void { void this.store.init(this.classId(), this.apprenticeId()); }

  async add(): Promise<void> {
    if (!this.room || !await this.store.add(this.room)) return;
    this.room = null;
    this.changed.emit();
    this.changes.markForCheck();
  }

  reportCard(): void {
    this.aside.close('custom');
    void this.router.navigate(['/turmas', this.classId(), 'aprendizes', this.apprenticeId(), 'boletim']);
  }
}
