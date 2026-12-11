import { ApiResource } from '../../../shared/services/api-resource';
import { CrudOption } from '../../crud/models/crud.models';

/** Questões ativas no select, pelo título (o id é um UUID, não serve de referência). */
export async function knowledgeQuestionOptions(api: ApiResource): Promise<CrudOption[]> {
  const rows = await api.all<Record<string, any>>('questions', { active: 1 });
  return rows.map(row => ({ id: row['id'] as number, text: String(row['name'] ?? '') }));
}
