/** Resultado de uma ação em lote da API (`steps/{step}/approve|disapprove|add|previous`). */
export interface BatchResult { succeeded: number; failed: number; results: { number?: string; ok: boolean; message: string }[] }

/** Etapa do processo como a lista de inscritos e o perfil a usam. */
export interface ProcessStep { step_id: number; order: number; name: string }
