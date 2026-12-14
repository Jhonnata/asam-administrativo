import { ApiResource } from '@shared/services/api-resource';
import { CrudOption } from '@shared/crud/models/crud.models';
import { questionSummary } from '@shared/configs/personality-traits.configs';
import { PersonalityAlternative } from '@shared/models/personality-traits.models';

/** Questões ativas de um modelo, no texto do select do legado: "{enunciado} - ({palavras/fator})". */
export async function personalityQuestionOptions(api: ApiResource, type: string): Promise<CrudOption[]> {
  const rows = await api.get<Record<string, any>[]>('personality-questions', { type, active: 1, include: 'alternatives', per_page: 100 });
  return rows.map(row => {
    const summary = questionSummary(type, row['alternatives'] as PersonalityAlternative[] | undefined);
    return { id: row['id'] as number, text: `${row['description']}${summary ? ` - (${summary})` : ''}` };
  });
}
