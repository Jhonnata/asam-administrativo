import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '@core/models/api-error';
import { ApiResource } from '@shared/services/api-resource';
import { ui } from '@shared/ui/tw';
import { FIELD_TYPES } from '../../configs/forms.configs';
import { FieldType, FormQuestion, FormTemplate } from '../../models/form.models';

let sequence = 0;

function question(values: Partial<FormQuestion> = {}): FormQuestion {
  return { id: ++sequence, key: '', label: '', type: 'text', required: false, options: '', source: null, help: '', max: 5, ...values };
}

/** Chave da pergunta a partir do título, sem repetir (a API exige letras minúsculas, números e _). */
function keyFor(label: string, used: Set<string>): string {
  const slug = label.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  const base = (/^[a-z]/.test(slug) ? slug : `q_${slug}`).slice(0, 45);
  let key = base;
  for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
  return key;
}

const lines = (text: string) => text.split('\n').map(line => line.trim()).filter(Boolean);

/** Construtor do formulário: dados gerais e as perguntas, na ordem em que o aprendiz responde. */
@Component({
  selector: 'app-form-builder',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  templateUrl: './form-builder.component.html',
})
export class FormBuilderComponent implements OnInit {
  readonly record = input<{ id: string | number } | null>(null);
  readonly saved = output<FormTemplate>();

  readonly ui = ui;
  readonly types = FIELD_TYPES;
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  readonly name = signal('');
  readonly description = signal('');
  readonly requiresApproval = signal(false);
  readonly allowCorrection = signal(true);
  readonly questions = signal<FormQuestion[]>([question()]);
  readonly sources = signal<{ id: string; text: string }[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly valid = computed(() => Boolean(this.name().trim()) && this.questions().length > 0 && this.questions().every(item =>
    item.label.trim() && (!this.hasOptions(item.type) || lines(item.options).length > 0) && (item.type !== 'auto' || item.source)));

  hasOptions(type: FieldType): boolean {
    return type === 'select' || type === 'multiselect';
  }

  async ngOnInit(): Promise<void> {
    this.loading.set(true);
    try {
      const catalog = await this.api.get<{ auto_fields: { key: string; label: string }[] }>('forms/field-catalog');
      this.sources.set(catalog.auto_fields.map(field => ({ id: field.key, text: field.label })));
      const record = this.record();
      if (record) this.fill(await this.api.get<FormTemplate>(`forms/${record.id}`));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  change(id: number, values: Partial<FormQuestion>): void {
    this.questions.update(list => list.map(item => item.id === id ? { ...item, ...values } : item));
  }

  add(): void {
    this.questions.update(list => [...list, question()]);
  }

  drop(id: number): void {
    this.questions.update(list => list.filter(item => item.id !== id));
  }

  move(index: number, step: -1 | 1): void {
    this.questions.update(list => {
      const next = [...list];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  }

  async save(): Promise<void> {
    if (!this.valid() || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      const body = {
        name: this.name().trim(), description: this.description().trim() || null,
        requires_approval: this.requiresApproval(), allow_correction: this.allowCorrection(), fields: this.payload(),
      };
      const record = this.record();
      this.saved.emit(record ? await this.api.update<FormTemplate>('forms', record.id, body) : await this.api.create<FormTemplate>('forms', body));
      this.close();
    } catch (error) {
      this.error.set(Object.values(fieldErrors(error))[0] || apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void {
    this.aside.close('custom');
  }

  private fill(form: FormTemplate): void {
    this.name.set(form.name);
    this.description.set(form.description ?? '');
    this.requiresApproval.set(form.requires_approval);
    this.allowCorrection.set(form.allow_correction);
    this.questions.set(form.fields.map(field => question({
      key: field.key, label: field.label, type: field.type, required: field.required,
      options: field.options.join('\n'), source: field.source, help: field.help ?? '', max: field.max ?? 5,
    })));
  }

  private payload() {
    const used = new Set(this.questions().map(item => item.key).filter(Boolean));
    return this.questions().map(item => {
      const key = item.key || keyFor(item.label, used);
      used.add(key);
      return {
        key, label: item.label.trim(), type: item.type, required: item.required, help: item.help.trim() || null,
        ...(this.hasOptions(item.type) ? { options: lines(item.options) } : {}),
        ...(item.type === 'auto' ? { source: item.source } : {}),
        ...(item.type === 'scale' ? { max: Number(item.max) } : {}),
      };
    });
  }
}
