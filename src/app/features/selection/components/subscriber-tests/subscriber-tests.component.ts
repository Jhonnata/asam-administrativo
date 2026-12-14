import { Component, inject, input, OnInit } from '@angular/core';
import { AsideService } from '@algures/components';
import { shortDate } from '@core/utils/format';
import { PublicId } from '@core/utils/public-id';
import { tag, ui } from '@shared/ui/tw';
import { Subscriber } from '../../models/subscriber-profile.models';
import { SubscriberProfileStore } from '../../states/subscriber-profile.store';
import { KnowledgeAnswersComponent } from '../knowledge-answers/knowledge-answers.component';

/** Painel do selo "Teste" da lista de inscritos: só os testes de conhecimento feitos, já com as respostas. */
@Component({
  selector: 'app-subscriber-tests',
  standalone: true,
  imports: [KnowledgeAnswersComponent],
  providers: [SubscriberProfileStore],
  templateUrl: './subscriber-tests.component.html',
})
export class SubscriberTestsComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;

  readonly processId = input.required<PublicId>();
  readonly subscriber = input.required<Subscriber>();

  private readonly store = inject(SubscriberProfileStore);
  private readonly aside = inject(AsideService);

  readonly error = this.store.error;
  readonly answers = this.store.answers;

  ngOnInit(): void {
    this.store.setContext(this.processId());
    for (const test of this.subscriber().knowledge_tests) void this.store.loadAnswers(test);
  }

  date(value: string | null): string { return value ? shortDate(value, true) : '—'; }
  close(): void { this.aside.close('custom'); }
}
