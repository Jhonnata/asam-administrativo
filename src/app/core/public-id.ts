/**
 * Id público (uuid v7) de um registro que a API expõe só por uuid — turmas e listas de presença por ora
 * (`config/public-ids.php` da API). É opaco: nunca converter para número nem montar a partir de outro id.
 */
export type PublicId = string;
