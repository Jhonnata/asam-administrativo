import { IGridColumn } from '@shared/components/grid-table';
import { actionsColumn, activeColumn, column } from '@shared/records/records.utils';

export const SITE_TESTIMONIAL_TABLE_KEY = 'admin-site-testimonials-v1';

export function siteTestimonialColumns(editable: boolean): IGridColumn[] {
  return [
    column('order', 'Ordem', { width: '90px', align: 'center' }),
    column('name', 'Autor', { minWidth: 200 }),
    column('text', 'Depoimento', { minWidth: 380 }),
    column('rate', 'Nota', { width: '90px', align: 'center' }),
    column('show_site', 'No site', { width: '100px', align: 'center' }),
    activeColumn(editable),
    actionsColumn(2),
  ];
}
