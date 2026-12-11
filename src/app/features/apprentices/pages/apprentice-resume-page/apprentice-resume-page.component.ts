import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PublicId } from '../../../../core/public-id';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { ResumeEditorComponent } from '../../components/resume-editor/resume-editor.component';
import { ResumePreviewComponent } from '../../components/resume-preview/resume-preview.component';
import { ApprenticeResume, emptyResumeData } from '../../models/apprentice-resume.models';
import { ResumeStore } from '../../states/resume.store';

@Component({
  selector: 'app-apprentice-resume-page',
  standalone: true,
  imports: [RouterLink, ResumeEditorComponent, ResumePreviewComponent],
  providers: [ResumeStore],
  templateUrl: './apprentice-resume-page.component.html',
  styleUrl: './apprentice-resume-page.component.css',
})
export class ApprenticeResumePageComponent implements OnInit {
  readonly ui = ui;
  readonly store = inject(ResumeStore);
  private readonly route = inject(ActivatedRoute);
  private readonly confirm = inject(ConfirmService);

  apprenticeId: PublicId = '';
  resume: ApprenticeResume = { apprenticeId: '', apprenticeName: '', selectedTheme: 'theme1', selectedTemplate: 'template1', data: emptyResumeData() };

  async ngOnInit(): Promise<void> {
    this.apprenticeId = this.route.snapshot.paramMap.get('id') ?? '';
    this.resume.apprenticeId = this.apprenticeId;
    const profile = await this.store.load(this.apprenticeId);
    if (!profile) return;
    this.prefill(profile);
    const first = this.store.resumes()[0];
    if (first) this.resume = structuredClone(first);
  }

  prefill(data: Record<string, unknown>): void {
    this.resume.apprenticeName = String(data['name'] ?? '');
    Object.assign(this.resume.data.personal, {
      fullName: data['name'] ?? '', email: data['email'] ?? '', phone: data['cellPhone'] ?? data['phone'] ?? '',
      address: [data['address'], data['addressNumber'], data['addressCity']].filter(Boolean).join(', '),
    });
  }

  selectResume(id: PublicId): void {
    const item = this.store.resumes().find(value => value.id === id);
    if (item) this.resume = structuredClone(item);
  }

  newResume(): void {
    this.resume = { apprenticeId: this.apprenticeId, apprenticeName: this.resume.apprenticeName, selectedTheme: 'theme1', selectedTemplate: 'template1', data: structuredClone(this.resume.data), exists: false };
    this.store.setMessage('Novo currículo iniciado. Salve para adicioná-lo.');
  }

  async save(): Promise<void> {
    const saved = await this.store.save(this.resume);
    if (saved) this.resume = saved;
  }

  async deleteResume(): Promise<void> {
    const id = this.resume.id;
    if (!id || !await this.confirm.ask({ title: 'Excluir currículo', message: 'Excluir este currículo?', confirmLabel: 'Excluir', danger: true })) return;
    if (!(await this.store.remove(id))) return;
    const next = this.store.resumes()[0];
    if (next) this.resume = structuredClone(next); else this.newResume();
    this.store.setMessage('Currículo excluído.');
  }

  print(): void { window.print(); }
}
