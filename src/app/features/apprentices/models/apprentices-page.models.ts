import { PublicId } from '../../../core/public-id';

export interface SavedFilters { status?: string; registration?: string; classId?: PublicId | null }

export interface ApprenticesState {
  search: string;
  status: string;
  registration: string;
  classId: PublicId | null;
  classes: { id: number; name: string }[];
  exporting: 'xlsx' | 'pdf' | null;
  importOpen: boolean;
}
