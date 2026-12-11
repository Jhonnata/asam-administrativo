/**
 * Crachá do funcionário (frente e verso), como o do legado (`employee.badges.js`): os mesmos SVGs com curingas
 * (`{firstName}`, `{designation1}`…) e as mesmas regras de quebra e tamanho de fonte. O legado gerava com pdfmake e
 * sempre punha uma imagem genérica no lugar da foto; aqui entra a foto do funcionário (ou uma silhueta) e o PDF sai
 * pela impressão do navegador, em A4, com cada lado em 140,27 pt de largura como no original.
 */

export interface BadgeEmployee {
  name: string;
  department_name: string | null;
  designation_name: string | null;
  photo_url: string | null;
}
