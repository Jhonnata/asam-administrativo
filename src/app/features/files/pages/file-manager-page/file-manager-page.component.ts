import { Component, computed, inject, OnInit } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ui } from '../../../../shared/ui/tw';
import { FileManagerStore } from '../../states/file-manager.store';

/**
 * Gerenciar arquivos: o gerenciador de arquivos do site (ResponsiveFileManager), como o legado, embutido na página e
 * com o botão para abrir numa janela à parte. A API entrega o endereço já com a chave de acesso (`GET file-manager`),
 * só para contas internas com a permissão "files"; a chave não fica no código do admin.
 */
@Component({
  selector: 'app-file-manager-page',
  standalone: true,
  providers: [FileManagerStore],
  templateUrl: './file-manager-page.component.html',
})
export class FileManagerPageComponent implements OnInit {
  readonly ui = ui;
  readonly store = inject(FileManagerStore);
  private readonly sanitizer = inject(DomSanitizer);

  readonly safeUrl = computed<SafeResourceUrl | null>(() => {
    const url = this.store.url();
    if (!url) return null;
    const version = this.store.version();
    return this.sanitizer.bypassSecurityTrustResourceUrl(version ? `${url}&v=${version}` : url);
  });

  ngOnInit(): void {
    void this.store.load();
  }

  /** Janela à parte centralizada, como o botão do legado; avisa se o bloqueador de pop-up impedir. */
  openWindow(): void {
    const url = this.store.url();
    if (!url) return;
    const width = Math.min(1200, screen.availWidth - 80);
    const height = Math.min(800, screen.availHeight - 80);
    const left = Math.max(0, (screen.availWidth - width) / 2);
    const top = Math.max(0, (screen.availHeight - height) / 2);
    const opened = window.open(url, 'asam-file-manager', `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`);
    if (opened) {
      opened.opener = null;
    } else {
      this.store.popupBlocked();
    }
  }
}
