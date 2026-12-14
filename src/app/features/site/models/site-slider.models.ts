import { PublicId } from '@core/utils/public-id';

export interface SiteSlider {
  id: PublicId;
  name: string;
  title: string | null;
  caption: string | null;
  template: string;
  order: number | null;
  image_slider: string | null;
  image_layer: string | null;
  layer_position: string | null;
  read_more_button: string | null;
  read_more_button_link: string | null;
  activated?: boolean;
  deleted_at?: string | null;
  created_at?: string | null;
}

/** Corpo do POST/PATCH de `site/sliders`. */
export interface SiteSliderBody {
  name: string;
  title: string | null;
  caption: string | null;
  template: string | number | null;
  order: number | null;
  image_slider: string | null;
  image_layer: string | null;
  layer_position: string | number | null;
  read_more_button: string | null;
  read_more_button_link: string | null;
  activated: boolean;
}

export interface SiteSliderPermissions {
  create: boolean;
  update: boolean;
  delete: boolean;
}
