import { Component, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { initials } from '../../../../core/format';
import { tag, ui } from '../../../../shared/ui/tw';
import { ApiUser } from '../../../auth/models/auth.models';
import { PermissionMatrixComponent } from '../../components/permission-matrix/permission-matrix.component';
import { UserPickerComponent } from '../../components/user-picker/user-picker.component';
import { USER_TYPE_LABELS } from '../../configs/access.configs';
import { PermissionsStore } from '../../states/permissions.store';

/**
 * Permissões por usuário (módulo `access-control`): para cada módulo, um switcher liga o acesso ("view")
 * e as demais ações aparecem como etiquetas que se ligam e desligam.
 * Regras da API refletidas na tela: só se dá ou tira o que se tem, ninguém mexe nas próprias
 * permissões e todo módulo com alguma ação precisa de "view" (marcada sozinha).
 */
@Component({
  selector: 'app-permissions-page',
  standalone: true,
  imports: [UserPickerComponent, PermissionMatrixComponent],
  providers: [PermissionsStore],
  templateUrl: './permissions-page.component.html',
})
export class PermissionsPageComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly initials = initials;
  readonly store = inject(PermissionsStore);

  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  constructor() {
    void this.store.loadCatalog();
    void this.store.loadUsers();
    // ?usuario=ID vindo da tela de usuários
    effect(() => {
      const id = this.query().get('usuario');
      if (id) untracked(() => void this.store.openUser(id));
    });
  }

  typeLabel(type: ApiUser['type']): string { return USER_TYPE_LABELS[type] ?? type; }

  select(user: ApiUser): void {
    void this.router.navigate([], { queryParams: { usuario: user.id }, replaceUrl: true });
  }
}
