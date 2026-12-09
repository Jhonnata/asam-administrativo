import { Component, input, output } from '@angular/core';
import { ApprenticeResume } from '../../models/apprentice-resume.models';
import { ui } from '../../../../shared/ui/tw';

@Component({
  selector: 'app-resume-preview', standalone: true,
  templateUrl: './resume-preview.component.html', styleUrl: './resume-preview.component.css',
})
export class ResumePreviewComponent {
  readonly resume = input.required<ApprenticeResume>();
  readonly printRequested = output<void>();
  readonly ui = ui;
}
