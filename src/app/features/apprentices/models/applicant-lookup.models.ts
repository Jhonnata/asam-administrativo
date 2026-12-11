export interface Found { id: number; name: string; cpf: string; email: string }

export interface LookupState {
  searching: boolean;
  saving: boolean;
  message: string;
  updateMessage: string;
  updated: boolean;
  found: Found | null;
}
