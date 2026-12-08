import { Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Área de texto com rótulo flutuante, no mesmo desenho do `alg-input` (que não oferece o modo flutuante para várias linhas).
 * Funciona com `ngModel` e com `formControlName`.
 */
@Component({
  selector: 'app-floating-textarea',
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FloatingTextareaComponent), multi: true }],
  template: `
    <div class="relative">
      <textarea class="peer block min-h-24 w-full resize-y rounded-[7px] border border-line bg-card px-3 pb-2 pt-6 text-[12px] text-ink outline-none transition focus:border-unip disabled:opacity-60"
                placeholder=" " [rows]="rows()" [disabled]="disabled()" [value]="value()"
                (input)="change($any($event.target).value)" (blur)="touched()"></textarea>
      <label class="pointer-events-none absolute left-3 top-1.5 text-[10px] text-ink-3 transition-all peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-[12px] peer-focus:top-1.5 peer-focus:text-[10px]">{{ label() }}</label>
    </div>
  `,
})
export class FloatingTextareaComponent implements ControlValueAccessor {
  readonly label = input('');
  readonly rows = input(3);
  protected readonly value = signal('');
  protected readonly disabled = signal(false);
  private onChange: (value: string) => void = () => {};
  protected touched: () => void = () => {};

  protected change(next: string): void {
    this.value.set(next);
    this.onChange(next);
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.touched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
