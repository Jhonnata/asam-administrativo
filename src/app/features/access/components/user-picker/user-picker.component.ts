import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '@algures/components';
import { initials } from '../../../../core/format';
import { PublicId } from '../../../../core/public-id';
import { ui } from '../../../../shared/ui/tw';
import { ApiUser } from '../../../auth/models/auth.models';

/** Lista de usuários com busca, ao lado da matriz de permissões. */
@Component({
  selector: 'app-user-picker',
  standalone: true,
  host: { class: 'contents' },
  imports: [FormsModule, InputComponent],
  templateUrl: './user-picker.component.html',
})
export class UserPickerComponent {
  readonly users = input.required<ApiUser[]>();
  readonly search = input('');
  readonly loading = input(false);
  readonly selectedId = input<ApiUser['id'] | PublicId | null>(null);

  readonly searchChange = output<string>();
  readonly pick = output<ApiUser>();

  readonly ui = ui;
  readonly initials = initials;
}
