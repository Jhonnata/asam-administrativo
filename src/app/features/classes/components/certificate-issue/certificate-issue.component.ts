import { ChangeDetectorRef, Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, InputComponent, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { escapeHtml } from '../../class.utils';
import { CERTIFICATE_PRINT_POSITIONS } from '../../configs/certificate-issue.configs';
import { CertificateForm } from '../../models/certificate-issue.models';
import { CertificateIssueStore } from '../../states/certificate-issue.store';

const brDate = (iso: string) => (iso ? iso.split('-').reverse().join('/') : '');

/**
 * Emissão do certificado de um aprendiz numa turma (o "Certificado" da visão geral do legado):
 * confere os dados, permite ajustar só para esta emissão, abre o certificado para imprimir/salvar
 * em PDF e registra a emissão na API.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-certificate-issue',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, InputComponent, SelectBox],
  providers: [CertificateIssueStore],
  templateUrl: './certificate-issue.component.html',
})
export class CertificateIssueComponent implements OnInit {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  readonly brDate = brDate;
  readonly classId = input.required<PublicId>();
  readonly apprenticeId = input.required<PublicId>();
  readonly issued = output<void>();
  private readonly store = inject(CertificateIssueStore);
  private readonly changes = inject(ChangeDetectorRef);
  readonly loading = this.store.loading;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly data = this.store.data;
  readonly positions = CERTIFICATE_PRINT_POSITIONS;
  form: CertificateForm = { name: '', course: '', startedAt: '', endedAt: '', duration: '', workload: '', percent: '', text: '', position: 'center' };

  async ngOnInit(): Promise<void> {
    const d = await this.store.load(this.classId(), this.apprenticeId());
    if (!d) return;
    this.form = {
      name: d.apprentice.social_name || d.apprentice.name, course: d.course.name ?? '',
      startedAt: d.period.started_at ?? '', endedAt: d.period.ended_at ?? '',
      duration: d.workload.planned_hours === null ? '' : String(d.workload.planned_hours), workload: String(d.workload.done_hours ?? ''),
      percent: d.workload.percent === null ? '' : String(d.workload.percent), text: d.template?.text ?? '',
      position: (['left', 'right'].includes(d.template?.position ?? '') ? d.template!.position : 'center') as CertificateForm['position'],
    };
    this.changes.markForCheck();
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
    this.store.clearMessages();
    if (!d) return;
    if (!f.name.trim() || !f.course.trim() || !f.startedAt || !f.endedAt) { this.store.setError('Preencha nome, curso e período.'); return; }
    if (!d.template?.image_url || !f.text.trim()) { this.store.setError('O curso não possui modelo de certificado completo (imagem e texto).'); return; }
    const percent = f.percent || (Number(f.duration) > 0 ? ((Number(f.workload) * 100) / Number(f.duration)).toFixed(0) : '0');
    // abre antes do await para o navegador não bloquear a janela
    const popup = window.open('', '_blank');
    this.print(popup, d.template.image_url, percent);
    const ok = await this.store.register({
      name: f.name.trim(), ra: d.apprentice.ra, course: f.course.trim(), started_at: f.startedAt, ended_at: f.endedAt,
      duration: f.duration === '' ? null : Number(f.duration), workload: f.workload === '' ? null : Number(f.workload),
      workload_percent: Number(percent), text: this.text(percent), subjects: d.subjects.map(subject => ({ name: subject.name, planned_hours: subject.planned_hours, done_hours: subject.done_hours, percent: subject.percent })),
    });
    if (ok) this.issued.emit();
  }

  /** A4 paisagem com a imagem do modelo e os três blocos de texto nas posições do legado. */
  private print(popup: Window | null, image: string, percent: string): void {
    if (!popup) { this.store.setError('Permita janelas pop-up para ver o certificado.'); return; }
    const f = this.form;
    const left = f.position === 'right' ? 260 : f.position === 'left' ? 30 : 146;
    const today = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    const block = (top: number, size: number, html: string, extra = '') => `<div style="position:absolute;left:${left}pt;top:${top}pt;width:550pt;text-align:${f.position};font-size:${size}pt;${extra}">${html}</div>`;
    popup.document.write(`<!doctype html><title>Certificado - ${escapeHtml(f.name)}</title><style>@page{size:A4 landscape;margin:0}html,body{margin:0}body{font-family:Roboto,Arial,sans-serif;color:#222}.page{position:relative;width:842pt;height:595pt;overflow:hidden}.page img{position:absolute;inset:0;width:842pt;height:595pt}</style>
      <div class="page"><img src="${escapeHtml(image)}" alt="">
      ${block(150, 20, 'A ASAM - Centro de Apoio ao Jovem confere o presente certificado ao (à)')}
      ${block(230, 35, escapeHtml(f.name.toUpperCase()), 'color:#25476a;font-weight:700')}
      ${block(330, 17, escapeHtml(this.text(percent)).replace(/\n/g, '<br>') + `<br><br>São Paulo, ${today}.`)}
      </div><script>const i=document.querySelector('img');const go=()=>setTimeout(()=>window.print(),150);i.complete?go():(i.onload=go,i.onerror=go);<\/script>`);
    popup.document.close();
  }
}
