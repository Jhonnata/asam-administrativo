import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, Router } from '@angular/router';

const SHOW_DELAY_MS = 120;

function pathname(url: string): string {
  return url.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
}

@Injectable({ providedIn: 'root' })
export class NavigationLoadingService {
  readonly active = signal(false);

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private navigationId: number | null = null;

  constructor() {
    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      if (event instanceof NavigationStart) {
        this.onNavigationStart(event);
      } else if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError || event instanceof NavigationSkipped) {
        this.onNavigationFinish(event.id);
      }
    });
  }

  private onNavigationStart(event: NavigationStart): void {
    this.clearTimer();
    this.navigationId = event.id;
    this.active.set(false);

    if (pathname(event.url) === pathname(this.router.url)) return;

    this.timer = setTimeout(() => {
      if (this.navigationId === event.id) this.active.set(true);
      this.timer = undefined;
    }, SHOW_DELAY_MS);
  }

  private onNavigationFinish(id: number): void {
    if (this.navigationId !== id) return;
    this.clearTimer();
    this.navigationId = null;
    this.active.set(false);
  }

  private clearTimer(): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }
}