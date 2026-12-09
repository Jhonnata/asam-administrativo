import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';

/** Dados de `classes/{id}/subscribers/{apprentice}/certificate`. */
interface CertificateData {
  apprentice: { id: number; name: string; social_name: string | null; ra: string | null };
  class: { id: number; name: string };
  course: { id: number | null; name: string | null; duration: number | null };
  template: { id: number; name: string; text: string | null; position: string | null; image_url: string | null } | null;
  period: { started_at: string | null; ended_at: string | null };
  workload: { planned_hours: number | null; done_hours: number; percent: number | null };
  subjects: { name: string; planned_hours: number | null; done_hours: number | null; percent: number | null }[];
  enrollment: { issued_certificate: boolean; issued_certificate_at: string | null };
  issued_count: number;
  warnings: { code: string; message: string }[];
}

interface CertificateForm {
  name: string; course: string; startedAt: string; endedAt: string;
  duration: string; workload: string; percent: string; text: string; position: 'left' | 'center' | 'right';
}

const brDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '');
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/**
 * Emissão do certificado de um aprendiz numa turma (o "Certificado" da visão geral do legado):
 * confere os dados, permite ajustar só para esta emissão, abre o certificado para imprimir/salvar
 * em PDF e registra a emissão na API.
 */
@Component({
  selector: 'app-certificate-issue',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox],
  template: `
    <div class="flex flex-col gap-4 p-5 text-[12px] text-ink" data-testid="certificate-issue">
      @if (loading()) { <div [class]="ui.state"><span [class]="ui.spinner"></span> Carregando os dados do certificado…</div> }
      @else if (data(); as d) {
        @if (d.enrollment.issued_certificate) {
          <p class="m-0 rounded-lg bg-ok-bg p-3 text-[11.5px] text-ok">Certificado já emitido{{ d.enrollment.issued_certificate_at ? ' em ' + brDate(d.enrollment.issued_certificate_at.slice(0, 10)) : '' }} ({{ d.issued_count }} {{ d.issued_count === 1 ? 'emissão' : 'emissões' }}). Uma nova emissão fica registrada também.</p>
        }
        @for (warning of d.warnings; track warning.code) { <p class="m-0 rounded-lg bg-warn-bg p-3 text-[11.5px] text-warn">{{ warning.message }}</p> }
        <div class="grid grid-cols-2 gap-3 max-md:grid-cols-1">
          <alg-input mode="floating-label" label="Nome *" [(ngModel)]="form.name" data-testid="certificate-name" />
          <alg-input mode="floating-label" label="Curso *" [(ngModel)]="form.course" />
          <alg-input mode="floating-label" label="Início *" type="date" [(ngModel)]="form.startedAt" />
          <alg-input mode="floating-label" label="Término *" type="date" [(ngModel)]="form.endedAt" />
          <alg-input mode="floating-label" label="Carga do curso (h)" type="number" [(ngModel)]="form.duration" />
          <alg-input mode="floating-label" label="Carga cumprida (h)" type="number" [(ngModel)]="form.workload" />
          <alg-input mode="floating-label" label="Percentual" type="number" [(ngModel)]="form.percent" />
          <alg-select-box mode="floating-label" label="Alinhamento" dropdown-parent="body" [allow-clear]="false" field-value="id" field-text="text" [data]="positions" [(ngModel)]="form.position" />
        </div>
        <label class="block">
          <span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.05em] text-ink-3">Texto do certificado</span>
          <textarea class="min-h-28 w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip" [(ngModel)]="form.text"></textarea>
          <small class="mt-1 block text-[10.5px] text-ink-3">Marcadores: {{ '{' }}course{{ '}' }}, {{ '{' }}startedAt{{ '}' }}, {{ '{' }}endedAt{{ '}' }}, {{ '{' }}duration{{ '}' }}, {{ '{' }}workload{{ '}' }} e {{ '{' }}workloadPercent{{ '}' }}. As alterações valem somente para esta emissão.</small>
        </label>
        @if (d.subjects.length) {
          <div class="overflow-hidden rounded-lg border border-line">
            <table class="w-full border-collapse text-[11px]"><thead><tr class="bg-soft text-left text-[9.5px] uppercase tracking-[.05em] text-ink-3"><th class="px-3 py-2">Disciplina</th><th class="px-3 py-2 text-center">Prevista</th><th class="px-3 py-2 text-center">Cumprida</th><th class="px-3 py-2 text-center">%</th></tr></thead>
              <tbody>@for (subject of d.subjects; track subject.name) { <tr class="border-t border-line"><td class="px-3 py-1.5">{{ subject.name }}</td><td class="px-3 py-1.5 text-center">{{ subject.planned_hours ?? '—' }}</td><td class="px-3 py-1.5 text-center">{{ subject.done_hours ?? '—' }}</td><td class="px-3 py-1.5 text-center">{{ subject.percent ?? '—' }}</td></tr> }</tbody>
            </table>
          </div>
        }
        @if (error()) { <p class="m-0 rounded-lg bg-bad-bg p-3 text-[11.5px] text-bad" role="alert">{{ error() }}</p> }
        @if (notice()) { <p class="m-0 rounded-lg bg-ok-bg p-3 text-[11.5px] text-ok" role="status">{{ notice() }}</p> }
        <div class="flex justify-end gap-2">
          <button type="button" [class]="ui.btnPrimary" [disabled]="saving()" (click)="issue()" data-testid="certificate-issue-save">{{ saving() ? 'Registrando…' : 'Visualizar e salvar emissão' }}</button>
        </div>
      } @else if (error()) { <p class="m-0 rounded-lg bg-bad-bg p-3 text-[11.5px] text-bad" role="alert">{{ error() }}</p> }
    </div>
  `,
})
export class CertificateIssueComponent implements OnInit {
  readonly ui = ui;
  readonly brDate = brDate;
  readonly classId = input.required<PublicId>();
  readonly apprenticeId = input.required<number>();
  readonly issued = output<void>();
  private readonly api = inject(ApiResource);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly data = signal<CertificateData | null>(null);
  readonly positions = [{ id: 'left', text: 'Esquerda' }, { id: 'center', text: 'Centro' }, { id: 'right', text: 'Direita' }];
  form: CertificateForm = { name: '', course: '', startedAt: '', endedAt: '', duration: '', workload: '', percent: '', text: '', position: 'center' };

  async ngOnInit(): Promise<void> {
    try {
      const d = await this.api.get<CertificateData>(`classes/${this.classId()}/subscribers/${this.apprenticeId()}/certificate`);
      this.data.set(d);
      this.form = {
        name: d.apprentice.social_name || d.apprentice.name, course: d.course.name ?? '',
        startedAt: d.period.started_at ?? '', endedAt: d.period.ended_at ?? '',
        duration: d.workload.planned_hours === null ? '' : String(d.workload.planned_hours), workload: String(d.workload.done_hours ?? ''),
        percent: d.workload.percent === null ? '' : String(d.workload.percent), text: d.template?.text ?? '',
        position: (['left', 'right'].includes(d.template?.position ?? '') ? d.template!.position : 'center') as CertificateForm['position'],
      };
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'Não foi possível carregar os dados do certificado.'));
    } finally { this.loading.set(false); }
  }

  /** Texto com os marcadores trocados (os mesmos do legado). */
  private text(percent: string): string {
    const f = this.form;
    return f.text.replaceAll('{course}', f.course).replaceAll('{startedAt}', brDate(f.startedAt)).replaceAll('{endedAt}', brDate(f.endedAt))
      .replaceAll('{duration}', f.duration).replaceAll('{workload}', f.workload).replaceAll('{workloadPercent}', `${percent}%`);
  }

  async issue(): Promise<void> {
    const f = this.form;
    const d = this.data();
    this.error.set(''); this.notice.set('');
    if (!d) return;
    if (!f.name.trim() || !f.course.trim() || !f.startedAt || !f.endedAt) { this.error.set('Preencha nome, curso e período.'); return; }
    if (!d.template?.image_url || !f.text.trim()) { this.error.set('O curso não possui modelo de certificado completo (imagem e texto).'); return; }
    const percent = f.percent || (Number(f.duration) > 0 ? ((Number(f.workload) * 100) / Number(f.duration)).toFixed(0) : '0');
    // abre antes do await para o navegador não bloquear a janela
    const popup = window.open('', '_blank');
    this.print(popup, d.template.image_url, percent);
    this.saving.set(true);
    try {
      await this.api.create(`classes/${this.classId()}/subscribers/${this.apprenticeId()}/certificate`, {
        data: {
          name: f.name.trim(), ra: d.apprentice.ra, course: f.course.trim(), started_at: f.startedAt, ended_at: f.endedAt,
          duration: f.duration === '' ? null : Number(f.duration), workload: f.workload === '' ? null : Number(f.workload),
          workload_percent: Number(percent), text: this.text(percent), subjects: d.subjects.map(subject => ({ name: subject.name, planned_hours: subject.planned_hours, done_hours: subject.done_hours, percent: subject.percent })),
        },
      });
      this.notice.set('Certificado emitido e registrado.');
      this.issued.emit();
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'O certificado foi aberto, mas a emissão não foi registrada.'));
    } finally { this.saving.set(false); }
  }

  /** A4 paisagem com a imagem do modelo e os três blocos de texto nas posições do legado. */
  private print(popup: Window | null, image: string, percent: string): void {
    if (!popup) { this.error.set('Permita janelas pop-up para ver o certificado.'); return; }
    const f = this.form;
    const left = f.position === 'right' ? 260 : f.position === 'left' ? 30 : 146;
    const today = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    const block = (top: number, size: number, html: string, extra = '') => `<div style="position:absolute;left:${left}pt;top:${top}pt;width:550pt;text-align:${f.position};font-size:${size}pt;${extra}">${html}</div>`;
    popup.document.write(`<!doctype html><title>Certificado - ${escape(f.name)}</title><style>@page{size:A4 landscape;margin:0}html,body{margin:0}body{font-family:Roboto,Arial,sans-serif;color:#222}.page{position:relative;width:842pt;height:595pt;overflow:hidden}.page img{position:absolute;inset:0;width:842pt;height:595pt}</style>
      <div class="page"><img src="${escape(image)}" alt="">
      ${block(150, 20, 'A ASAM - Centro de Apoio ao Jovem confere o presente certificado ao (à)')}
      ${block(230, 35, escape(f.name.toUpperCase()), 'color:#25476a;font-weight:700')}
      ${block(330, 17, escape(this.text(percent)).replace(/\n/g, '<br>') + `<br><br>São Paulo, ${today}.`)}
      </div><script>const i=document.querySelector('img');const go=()=>setTimeout(()=>window.print(),150);i.complete?go():(i.onload=go,i.onerror=go);<\/script>`);
    popup.document.close();
  }
}
