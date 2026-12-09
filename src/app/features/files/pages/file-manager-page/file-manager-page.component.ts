import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';

interface FileManagerAccess { configured: boolean; url: string | null }

/**
 * Gerenciar arquivos: o gerenciador de arquivos do site (ResponsiveFileManager), como o legado, embutido na página e
 * com o botão para abrir numa janela à parte. A API entrega o endereço já com a chave de acesso (`GET file-manager`),
 * só para contas internas com a permissão "files"; a chave não fica no código do admin.
 */
@Component({
  selector: 'app-file-manager-page',
  standalone: true,
  template: `
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <section [class]="ui.card" data-testid="file-manager">
      <div [class]="ui.toolbar + ' pb-3'">
        <p class="m-0 text-[12px] text-ink-3">Arquivos do site (imagens, PDFs e documentos usados nas páginas e notícias). As alterações valem direto no site.</p>
        <div class="flex gap-2">
          <button type="button" [class]="ui.btnOutline" (click)="reload()" [disabled]="!url()" data-testid="file-manager-reload">Recarregar</button>
          <button type="button" [class]="ui.btnPrimary" (click)="openWindow()" [disabled]="!url()" data-testid="file-manager-open">Abrir em nova janela</button>
        </div>
      </div>
      @if (loading()) {
        <div class="flex justify-center py-16"><span [class]="ui.spinner"></span></div>
      } @else if (safeUrl(); as src) {
        <iframe [src]="src" title="Gerenciador de arquivos do site" class="block h-[calc(100dvh-210px)] min-h-[520px] w-full border-0 border-t border-line bg-white" data-testid="file-manager-frame"></iframe>
      } @else if (!error()) {
        <p class="px-[18px] py-10 text-center text-ink-3" data-testid="file-manager-missing">O gerenciador de arquivos não está configurado na API (FILE_MANAGER_URL e FILE_MANAGER_KEY).</p>
      }
    </section>
  `,
})
export class FileManagerPageComponent implements OnInit {
  readonly ui = ui;
  private readonly api = inject(ApiResource);
  private readonly sanitizer = inject(DomSanitizer);

  readonly url = signal<string | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  /** Trocar a chave recria o iframe (o "Recarregar" volta para a pasta inicial, como abrir de novo no legado). */
  private readonly version = signal(0);
  readonly safeUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.url();
    if (!url) return null;
    const version = this.version();
    return this.sanitizer.bypassSecurityTrustResourceUrl(version ? `${url}&v=${version}` : url);
  });

  async ngOnInit(): Promise<void> {
    try {
      const access = await this.api.get<FileManagerAccess>('file-manager');
      this.url.set(access.configured ? access.url : null);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível abrir o gerenciador de arquivos.'));
    } finally {
      this.loading.set(false);
    }
  }

  reload(): void {
    this.version.update(value => value + 1);
  }

  /** Janela à parte centralizada, como o botão do legado; avisa se o bloqueador de pop-up impedir. */
  openWindow(): void {
    const url = this.url();
    if (!url) return;
    const width = Math.min(1200, screen.availWidth - 80);
    const height = Math.min(800, screen.availHeight - 80);
    const left = Math.max(0, (screen.availWidth - width) / 2);
    const top = Math.max(0, (screen.availHeight - height) / 2);
    const opened = window.open(url, 'asam-file-manager', `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`);
    if (opened) {
      opened.opener = null;
    } else {
      this.error.set('O bloqueador de pop-up impediu a janela. Libere pop-ups para este endereço e tente de novo.');
    }
  }
}
