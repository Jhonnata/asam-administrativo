import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStore } from '@core/services/auth.store';
import { ButtonComponent, InputComponent } from '@algures/components';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink, InputComponent, ButtonComponent],
  templateUrl: './login-page.component.html',
  // ícone de mostrar/ocultar senha dentro do alg-input (elemento da biblioteca, por isso o seletor no host; `!` porque o CSS dela não tem camada)
  host: { class: '[&_.algures-input-icon.right]:right-3! [&_.algures-input-icon.right]:z-3! [&_.algures-input-icon.right]:grid! [&_.algures-input-icon.right]:size-4! [&_.algures-input-icon.right]:place-items-center! [&_.algures-input-icon.right]:pointer-events-auto! [&_.algures-input-icon.right]:cursor-pointer! [&_.algures-input-icon.right_svg]:block! [&_.algures-input-icon.right_svg]:size-full!' },
})
export class LoginPageComponent {
  readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  readonly sessionMessage = inject(ActivatedRoute).snapshot.queryParamMap.get('reason');
  email = '';
  password = '';
  passwordVisible = false;
  readonly eyeIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="2.5"/></svg>';
  readonly eyeOffIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.1-2.3 3.1M6.2 6.2C3.9 7.6 2.7 9.7 2.5 12c.6 1.5 3.9 7 9.5 7 1.3 0 2.5-.3 3.5-.8"/></svg>';

  onPasswordInputClick(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && target.closest('.algures-input-icon.right')) {
      event.stopPropagation();
      this.passwordVisible = !this.passwordVisible;
    }
  }

  async submit(): Promise<void> {
    if (await this.auth.login({ email: this.email.trim(), password: this.password })) {
      await this.router.navigateByUrl('/dashboard');
    }
  }
}
