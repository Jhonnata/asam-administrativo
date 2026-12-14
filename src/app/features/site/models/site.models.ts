import { PublicId } from '@core/utils/public-id';

export interface OrderItem {
  id: PublicId;
  title: string;
  activated: boolean;
  children: OrderItem[];
}

export type OrderResource = 'sliders' | 'faqs' | 'testimonials' | 'menu' | 'icon-blocks';

export interface SiteOrderState {
  resource: OrderResource | null;
  items: OrderItem[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}

export interface IconBlock {
  id: PublicId;
  title: string;
  caption: string | null;
  color: string | null;
  icon: string | null;
  btn: string | null;
  btn_link: string | null;
  order: number | null;
  activated: boolean;
  [key: string]: unknown;
}

export interface IconBlockValue { title: string; caption: string; color: string; icon: string; btn: string; btnLink: string; activated: boolean }

export interface IconBlocksState {
  saving: boolean;
  formError: string | null;
  notice: string | null;
  error: string | null;
  version: number;
}
