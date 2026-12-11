import { PublicId } from '../../../core/public-id';

export interface Member { id: PublicId; name: string; corporate_name: string | null; cnpj: string | null; branch_type: string | null; address_city: string | null; address_state: string | null; activated: boolean; notes_count?: number }

export interface Family { base_cnpj: string | null; corporate_name: string | null; matrix: Member | null; branches: Member[] }

export interface PartnerBranchesState { family: Family | null; loading: boolean; error: string | null }
