import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { LessonFormComponent } from '../../components/lesson-form/lesson-form.component';
import { LessonTableComponent } from '../../components/lesson-table/lesson-table.component';
import { Lesson, LessonBody } from '../../models/lesson.models';
import { LessonStore } from '../../states/lesson.store';

/** Temas (módulo `courses`). */
@Component({
  selector: 'app-lesson-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, LessonTableComponent],
  providers: [LessonStore],
  templateUrl: './lesson-page.component.html',
})
export class LessonPageComponent {
  readonly ui = ui;
  readonly store = inject(LessonStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(LessonTableComponent);

  readonly remote = v2Table('lessons', () => this.store.query(), { name: 'name', description: 'description', created_at: 'created_at', updated_at: 'updated_at' });

  constructor() {
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: Lesson | null): void {
    this.store.resetForm();
    this.aside.open(LessonFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: LessonBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar tema' : 'Novo tema',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `lessons-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: Lesson): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'tema', feminine: false, name: record.name, note: 'Tema ligado a turmas, listas de presença, avaliações ou games não pode ser excluído: desative-o.' });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: Lesson | null, body: LessonBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }
}
