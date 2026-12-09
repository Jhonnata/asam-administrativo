import { ConfirmService } from '../../../../shared/services/confirm.service';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { camelData } from '../../../../core/case';
import { ui } from '../../../../shared/ui/tw';
import { ApprenticeResume, emptyResumeData, ResumeData } from '../../models/apprentice-resume.models';
import { ResumeEditorComponent } from '../../components/resume-editor/resume-editor.component';
import { ResumePreviewComponent } from '../../components/resume-preview/resume-preview.component';

/** Currículo como a v2 devolve (o conteúdo em data é guardado como está, em camelCase). */
interface ApiResume { id: number; apprentice_id: number; apprentice_name?: string | null; selected_theme: string; selected_template: string; data: ResumeData }

function fromApi(item: ApiResume): ApprenticeResume {
  return { id: item.id, apprenticeId: item.apprentice_id, apprenticeName: item.apprentice_name ?? '', selectedTheme: item.selected_theme, selectedTemplate: item.selected_template, data: { ...emptyResumeData(), ...(item.data ?? {}) }, exists: true };
}

function toApi(resume: ApprenticeResume): Record<string, unknown> {
  return { apprentice_id: resume.apprenticeId, selected_theme: resume.selectedTheme, selected_template: resume.selectedTemplate, data: resume.data };
}

@Component({
  selector: 'app-apprentice-resume-page',
  standalone: true,
  imports: [RouterLink, ResumeEditorComponent, ResumePreviewComponent],
  templateUrl: './apprentice-resume-page.component.html',
  styleUrl: './apprentice-resume-page.component.css',
})
export class ApprenticeResumePageComponent implements OnInit {
  private readonly confirm = inject(ConfirmService);
  readonly ui = ui;
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly resumes = signal<ApprenticeResume[]>([]);
  apprenticeId = 0;
  resume: ApprenticeResume = { apprenticeId: 0, apprenticeName: '', selectedTheme: 'theme1', selectedTemplate: 'template1', data: emptyResumeData() };

  async ngOnInit(): Promise<void> {
    this.apprenticeId = Number(this.route.snapshot.paramMap.get('id'));
    this.resume.apprenticeId = this.apprenticeId;
    try {
      const [profile, stored] = await Promise.all([
        firstValueFrom(this.http.get<{ data: unknown }>(apiUrl(`apprentices/${this.apprenticeId}`))),
        firstValueFrom(this.http.get<{ data: ApiResume[] }>(apiUrl(`apprentices/${this.apprenticeId}/resumes`))).catch(() => null),
      ]);
      this.prefill(camelData(profile));
      const list = (stored?.data ?? []).map(fromApi);
      this.resumes.set(list);
      if (list.length) this.resume = structuredClone(list[0]);
    } catch { this.message.set('Não foi possível carregar todos os dados do currículo.'); }
  }

  prefill(response: Record<string, unknown>): void {
    const data = response;
    this.resume.apprenticeName = String(data['name'] ?? '');
    Object.assign(this.resume.data.personal, {
      fullName: data['name'] ?? '', email: data['email'] ?? '', phone: data['cellPhone'] ?? data['phone'] ?? '',
      address: [data['address'], data['addressNumber'], data['addressCity']].filter(Boolean).join(', '),
    });
  }

  selectResume(id: number): void {
    const item = this.resumes().find(value => value.id === Number(id));
    if (item) this.resume = structuredClone(item);
  }

  newResume(): void {
    this.resume = { apprenticeId: this.apprenticeId, apprenticeName: this.resume.apprenticeName, selectedTheme: 'theme1', selectedTemplate: 'template1', data: structuredClone(this.resume.data), exists: false };
    this.message.set('Novo currículo iniciado. Salve para adicioná-lo.');
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      const saved = this.resume.id
        ? await firstValueFrom(this.http.patch<{ data: ApiResume }>(apiUrl(`resumes/${this.resume.id}`), toApi(this.resume)))
        : await firstValueFrom(this.http.post<{ data: ApiResume }>(apiUrl('resumes'), toApi(this.resume)));
      this.resume = { ...this.resume, ...fromApi(saved.data), exists: true };
      this.resumes.update(list => [...list.filter(item => item.id !== this.resume.id), structuredClone(this.resume)]);
      this.message.set('Currículo salvo com sucesso.');
    } catch (error) { this.message.set(apiErrorMessage(error, 'Não foi possível salvar o currículo.')); }
    finally { this.saving.set(false); }
  }

  async deleteResume(): Promise<void> {
    if (!this.resume.id || !await this.confirm.ask({ title: 'Excluir currículo', message: 'Excluir este currículo?', confirmLabel: 'Excluir', danger: true })) return;
    try {
      await firstValueFrom(this.http.delete(apiUrl(`resumes/${this.resume.id}`)));
      this.resumes.update(list => list.filter(item => item.id !== this.resume.id));
      if (this.resumes().length) this.resume = structuredClone(this.resumes()[0]); else this.newResume();
      this.message.set('Currículo excluído.');
    } catch (error) { this.message.set(apiErrorMessage(error, 'Não foi possível excluir o currículo.')); }
  }

  print(): void { window.print(); }
}
