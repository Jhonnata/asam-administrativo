/** O que o crachá do aprendiz usa da linha do contrato. */
export interface BadgeContract {
  apprentice?: { name?: string | null; social_name?: string | null; ra?: string | null; rg?: string | null; photo_url?: string | null } | null;
  partner?: { name?: string | null } | null;
}
