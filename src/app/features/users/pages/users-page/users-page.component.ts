import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AsideService, EAsideCustomSize, SafeHtmlPipe } from '@algures/components';
import { v2Table } from '../../../../core/v2-table';
import { ROW_ICONS } from '../../../../shared/components/row-icons';
import { StatusFilterComponent, statusParams } from '../../../../shared/components/status-filter/status-filter.component';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { ApiUser } from '../../../auth/models/auth.models';
import { UserFormComponent } from '../../components/user-form/user-form.component';
import { UserTableComponent } from '../../components/user-table/user-table.component';
import { USER_SORT_FIELDS } from '../../configs/users.configs';
import { UserFormValue } from '../../models/users.models';
import { UsersStore } from '../../states/users.store';

/** Usuários (módulo `users`): lista, cadastro, edição, exclusão e restauração; atalho para as permissões. */
@Component({
  selector: 'app-users-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [UserTableComponent, StatusFilterComponent, SafeHtmlPipe],
  providers: [UsersStore],
  templateUrl: './users-page.component.html',
})
export class UsersPageComponent {
  readonly ui = ui;
  readonly icons = ROW_ICONS;
  readonly store = inject(UsersStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly table = viewChild(UserTableComponent);

  readonly remote = v2Table('users', () => statusParams(this.store.status()), USER_SORT_FIELDS);

  constructor() {
    void this.store.loadEmployeeNames();
    effect(() => {
      this.store.status();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: ApiUser | null): void {
    void this.store.openForm();
    this.aside.open(UserFormComponent, {
      inputs: { record, self: record !== null && record.id === this.store.selfId(), state: this.store.form },
      outputs: {
        submitted: (value: UserFormValue) => void this.save(record, value),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? `Editar usuário · ${record.name ?? record.email}` : 'Novo usuário',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `user-${record?.id ?? 'new'}`,
    });
  }

  access(record: ApiUser): void {
    void this.router.navigate(['/permissoes'], { queryParams: { usuario: record.id } });
  }

  async remove(record: ApiUser): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir usuário',
      message: `Excluir ${record.name ?? record.email}? A conta é desativada e as sessões encerradas; dá para restaurar depois.`,
      confirmLabel: 'Excluir', danger: true,
    });
    if (ok) await this.store.remove(record);
  }

  private async save(record: ApiUser | null, value: UserFormValue): Promise<void> {
    if (await this.store.save(record, value)) this.aside.close('custom');
  }
}
