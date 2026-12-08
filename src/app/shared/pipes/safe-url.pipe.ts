import {Pipe, PipeTransform} from '@angular/core';
import {DomSanitizer} from "@angular/platform-browser";

@Pipe({
    name: 'safeUrl',
})
export class SafeUrlPipe implements PipeTransform {
  constructor(private sanitized: DomSanitizer) {
  }

  transform(value: unknown, options?: any): unknown {
    if (value == undefined) {
      return value;
    }
    return this.sanitized.bypassSecurityTrustResourceUrl(<string>value);
  }
}
