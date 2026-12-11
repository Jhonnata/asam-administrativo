export interface FileManagerAccess { configured: boolean; url: string | null }

export interface FileManagerState {
  url: string | null;
  loading: boolean;
  error: string | null;
  /** Trocar a chave recria o iframe (o "Recarregar" volta para a pasta inicial, como abrir de novo no legado). */
  version: number;
}
