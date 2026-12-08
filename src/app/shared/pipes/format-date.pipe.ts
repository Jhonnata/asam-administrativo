import {Pipe, PipeTransform} from '@angular/core';
import moment from "moment";
@Pipe({
  standalone: true,
  name: 'formatDate'
})
export class FormatDatePipe implements PipeTransform {

  transform(value: Date | moment.Moment, dateFormat: string, locale: string = 'pt-br'): unknown {
    moment().locale(locale);
    return moment(value).format(dateFormat);
  }

}
