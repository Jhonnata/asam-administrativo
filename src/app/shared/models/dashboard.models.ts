export interface DashboardStats {
  apprentice: { totalApprentices?: number; totalApprenticesFemale?: number; totalApprenticesMale?: number; totalApprenticesLgbt?: number; totalConcluded?: number } | null;
  partner: { totalPartners?: number; totalContracts?: number; activatedContracts?: number } | null;
  classes: { totalClasses?: number; totalClassesInProgress?: number } | null;
  interview: { totalInterviews?: number; totalWaiting?: number } | null;
  process: { totalProcess?: number; totalOpenedProcess?: number; totalInProgressProcess?: number; totalFinishedProcess?: number } | null;
}

export type Totals = Record<string, number>;
