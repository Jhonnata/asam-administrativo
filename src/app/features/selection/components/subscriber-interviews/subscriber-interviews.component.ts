import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { shortDate } from '../../../../core/format';
import { ui } from '../../../../shared/ui/tw';
import { SubscriberActivity, SubscriberInterview } from '../../models/subscriber-profile.models';

/** As entrevistas de um selo da agenda (abertas ou finalizadas) e o que foi feito nelas. */
@Component({
  selector: 'app-subscriber-interviews',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './subscriber-interviews.component.html',
})
export class SubscriberInterviewsComponent {
  readonly ui = ui;
  readonly interviews = input.required<SubscriberInterview[]>();
  readonly attended = input(false);
  /** null enquanto carrega. */
  readonly activities = input.required<SubscriberActivity[] | null>();

  date(value: string | null): string { return value ? shortDate(value, true) : '—'; }
}
