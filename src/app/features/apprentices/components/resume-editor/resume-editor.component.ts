import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { ApprenticeResume } from '../../models/apprentice-resume.models';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';

@Component({
  selector: 'app-resume-editor', standalone: true, imports: [FormsModule, SelectBox, InputComponent, FloatingTextareaComponent],
  templateUrl: './resume-editor.component.html', styleUrl: './resume-editor.component.css',
})
export class ResumeEditorComponent {
  readonly resume = input.required<ApprenticeResume>();
  readonly resumes = input.required<ApprenticeResume[]>();
  readonly selected = output<PublicId>();
  readonly deleteRequested = output<void>();
  readonly ui = ui;
  readonly resumeOptions = computed(() => this.resumes().map(item => ({ id: item.id, text: item.data.personal.jobTitle || `Currículo #${item.id}` })));
  readonly templates = [{ id: 'template1', text: 'Clássico' }, { id: 'template2', text: 'Moderno' }, { id: 'template3', text: 'Compacto' }];
  readonly themes = [{ id: 'theme1', text: 'Azul ASAM' }, { id: 'theme2', text: 'Verde' }, { id: 'theme3', text: 'Violeta' }];
  skill = '';
  addExperience(): void { this.resume().data.experiences.push({ position: '', company: '', period: '', description: '' }); }
  addAcademic(): void { this.resume().data.education.academic.push({ level: '', course: '', institution: '', year: '', description: '' }); }
  addCourse(): void { this.resume().data.education.courses.push({ name: '', institution: '', year: '', hours: '' }); }
  addSkill(): void { const value = this.skill.trim(); if (value && !this.resume().data.skills.includes(value)) this.resume().data.skills.push(value); this.skill = ''; }
}
