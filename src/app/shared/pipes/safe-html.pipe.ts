import {Pipe, PipeTransform} from '@angular/core';
import {DomSanitizer} from "@angular/platform-browser";

@Pipe({
  name: 'safeHtml',
  standalone: true
})
export class SafeHtmlPipe implements PipeTransform {

  constructor(private sanitized: DomSanitizer) {
  }

  transform(value: unknown, htmlSpecialChar?: any): unknown {
    if (value == undefined) {
      return value;
    }
    if (htmlSpecialChar) {
      value = this.htmlSpecialChars(<string>value);
    }
    return this.sanitized.bypassSecurityTrustHtml(<string>value);
  }

  htmlSpecialChars(html: string) {
    const map: any = {
      '&amp;': '&',
      '&nbsp;': ' ',
      '&#038;': "&",
      '&lt;': '<',
      '&gt;': '>',
      '&quot;': '"',
      '&#039;': "'",
      '&#8217;': "’",
      '&#8216;': "‘",
      '&#8211;': "–",
      '&#8212;': "—",
      '&#8230;': "…",
      '&#8221;': '”'
    };
    return html.replace(/\&[\w\d\#]{2,5}\;/g, (m) => map[m]);
  };
}
