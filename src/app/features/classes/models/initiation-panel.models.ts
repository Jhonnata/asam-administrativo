import { PublicId } from '../../../core/public-id';

export interface Activity { subject_id: PublicId; name: string; max_grade: number }

export interface Item { subject_id: PublicId; name: string; grade: number | null }

export interface Person { apprentice_id: PublicId; name: string; ra: string | null; activities: Item[]; psychosocial_observation: string | null; average: number; average_percent: number | null }

export interface InitiationState { classId: string; activities: Activity[]; people: Person[]; maxTotal: number; notice: string | null; error: string | null }
