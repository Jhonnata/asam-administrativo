import { Component, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize, SelectBox } from '@algures/components';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { ApplicantLookupComponent } from '../../components/applicant-lookup/applicant-lookup.component';
import { ApprenticeImportComponent } from '../../components/apprentice-import/apprentice-import.component';
import { ApprenticesGridComponent } from '../../components/apprentices-grid/apprentices-grid.component';
import { APPRENTICE_STATUS_OPTIONS } from '../../configs/apprentices.configs';
import { ApprenticeRow } from '../../models/apprentice.models';
import { ApprenticesStore } from '../../states/apprentices.store';

@Component({
  selector: 'app-apprentices-page',
  standalone: true,
  imports: [FormsModule, SelectBox, RouterLink, ApprenticesGridComponent, ApprenticeImportComponent],
  providers: [ApprenticesStore],
  templateUrl: './apprentices-page.component.html',
  styleUrl: './apprentices-page.component.css',
})
export class ApprenticesPageComponent {
  readonly ui = ui;
  readonly statusOptions = APPRENTICE_STATUS_OPTIONS;
  readonly store = inject(ApprenticesStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly grid = viewChild(ApprenticesGridComponent);

  constructor() { void this.store.loadClasses(); }

  /** Pesquisar Dados do legado: acha o candidato por e-mail/CPF e troca e-mail e senha. */
  openLookup(): void {
    this.aside.open(ApplicantLookupComponent, { title: 'Pesquisar Dados', target: 'custom', size: EAsideCustomSize.w30, id: 'applicant-lookup' });
  }

  async printRecord(row: ApprenticeRow): Promise<void> {
    const failure = await this.store.printRecord(row);
    if (failure) await this.confirm.notify('Ficha do aprendiz', failure);
  }

  importFinished(): void { this.grid()?.reload(); }
}
