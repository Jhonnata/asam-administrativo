import { expect, test } from './support/fixtures';

function today(hour: number): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(hour)}:00:00`;
}

test.describe('agenda de entrevistas em calendário', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    api.resources['interviews'][0]['attendance_date'] = today(14);
  });

  test('pede o período à vista e mostra o compromisso no calendário', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await expect(page.locator('h1')).toHaveText('Agenda de entrevistas');
    await expect(page.locator('asam-calendar').getByText('BEATRIZ CANDIDATA').first()).toBeVisible();
    const request = api.last('GET', 'interviews');
    expect(request?.query.get('from')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(request?.query.get('to')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('trocar para a visão de semana e filtrar por situação refaz a busca', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await expect(page.locator('asam-calendar').getByText('BEATRIZ CANDIDATA').first()).toBeVisible();
    await page.getByTestId('view-week').click();
    await expect(page.locator('asam-calendar').getByText('BEATRIZ CANDIDATA').first()).toBeVisible();

    await page.getByTestId('filter-status').click();
    await page.getByRole('option', { name: 'Atrasadas' }).click();
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('status')).toBe('overdue');
  });

  test('clicar no compromisso abre a edição e salva pela API', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.locator('asam-calendar').getByText('BEATRIZ CANDIDATA').first().click();
    const form = page.getByTestId('interview-form');
    await form.getByTestId('field-subject').locator('input').fill('Entrevista remarcada');
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ subject: 'Entrevista remarcada' });
  });

  test('a edição mostra o histórico de alterações da entrevista', async ({ page, api }) => {
    api.gridEntries.push({ id: 'audit-1', kind: 'activity', table_key: 'admin-interviews', row_id: '1', parent_row_id: '', author: 'Sara', created_at: '2026-12-01 10:00:00', text: 'Alterou attendanceDate', old_value: '2026-12-01 09:00:00', new_value: '2026-12-02 09:00:00' });
    await page.goto('/entrevistas');
    await page.locator('asam-calendar').getByText('BEATRIZ CANDIDATA').first().click();
    await expect(page.getByTestId('history')).toContainText('Sara');
    await expect(page.getByTestId('history')).toContainText('2026-12-02 09:00:00');
    expect(api.last('GET', 'grid/activities')?.query.get('table_key')).toBe('admin-interviews');
  });
});

test.describe('formulário: seletor de datas e editor de texto', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    api.resources['interviews'][0]['attendance_date'] = today(14);
    api.resources['interviews'][0]['description'] = '<p>Conversa inicial</p>';
  });

  test('a data vem do seletor e a hora do campo ao lado', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.locator('asam-calendar').getByText('BEATRIZ CANDIDATA').first().click();
    const form = page.getByTestId('interview-form');
    await expect(form.getByTestId('field-attendance_date-time').locator('input')).toHaveValue('14:00');
    await form.getByTestId('field-attendance_date-date').locator('input').click();
    await page.locator('.cdk-overlay-popover .datepicker-layout').getByText('28', { exact: true }).first().click();
    await form.getByTestId('field-attendance_date-time').locator('input').fill('16:30');
    await form.getByTestId('save').click();
    await expect.poll(() => String((api.last('PATCH', 'interviews/1')?.body as Record<string, unknown> | undefined)?.['attendance_date'])).toMatch(/-28 16:30:00$/);
  });

  test('o editor de texto aplica negrito e lista e grava HTML', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.locator('asam-calendar').getByText('BEATRIZ CANDIDATA').first().click();
    await page.getByTestId('message-edit').click();
    const editor = page.getByTestId('interview-form').getByTestId('field-description');
    await expect(editor.getByTestId('rich-text-area')).toContainText('Conversa inicial');
    await editor.getByTestId('rich-text-area').click();
    await page.keyboard.press('Control+A');
    await page.keyboard.type('Levar documentos');
    await page.keyboard.press('Control+A');
    await editor.getByRole('button', { name: 'Negrito' }).click();
    await editor.getByRole('button', { name: 'Lista com marcadores' }).click();
    await page.getByTestId('interview-form').getByTestId('save').click();
    await expect.poll(() => String((api.last('PATCH', 'interviews/1')?.body as Record<string, unknown> | undefined)?.['description'])).toMatch(/<ul>.*<(b|strong)>Levar documentos<\/(b|strong)>.*<\/ul>|<(b|strong)>.*<\/(b|strong)>/s);
  });
});

test.describe('agenda: painel lateral e cartões', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    api.resources['interviews'][0]['attendance_date'] = today(7);
  });

  test('o cartão já mostra nome, CPF, horário, quem criou e quem editou', async ({ page }) => {
    await page.goto('/entrevistas');
    const card = page.getByTestId('iv-1');
    await expect(card).toContainText('BEATRIZ CANDIDATA');
    await expect(card).toContainText('111.222.333-44');
    await expect(card).toContainText('07:00');
    await expect(card).toContainText('Liliane');
    await expect(card).toContainText('Sara');
  });

  test('etiqueta, busca e "criado por mim" refazem a busca', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('tag-danger').click();
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('tag')).toBe('danger');
    await page.getByTestId('filter-search').locator('input').fill('beatriz');
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('q')).toBe('beatriz');
    /* "Criado por mim" já começa ligado; desligar tira o filtro. */
    expect(api.last('GET', 'interviews')?.query.get('mine')).toBe('true');
    await page.getByTestId('filter-mine').click();
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('mine')).toBeNull();
  });

  test('o menu fica recolhido na agenda e volta ao sair', async ({ page }) => {
    await page.goto('/entrevistas');
    await expect(page.locator('aside').first()).toHaveCSS('width', /^(6\d|7\d|8\d)(\.\d+)?px$/);
    await page.goto('/auditoria');
    await expect(page.locator('aside').first()).not.toHaveCSS('width', /^(6\d|7\d|8\d)(\.\d+)?px$/);
  });

  test('clicar em um dia abre o novo agendamento com a data', async ({ page }) => {
    await page.goto('/entrevistas');
    await page.getByTestId(`day-${today(0).slice(0, 10)}`).click({ position: { x: 20, y: 100 } });
    await expect(page.getByText('Novo agendamento').first()).toBeVisible();
    await expect(page.getByTestId('interview-form').getByTestId('field-attendance_date-time').locator('input')).toHaveValue('08:00');
  });
});

test.describe('asam-calendar: visões, arrastar e "mais +N"', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    api.resources['interviews'][0]['attendance_date'] = today(14);
  });

  const key = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  };

  test('começa no mês e troca para semana, dia e ano', async ({ page }) => {
    await page.goto('/entrevistas');
    await expect(page.getByTestId('calendar-month')).toBeVisible();
    await page.getByTestId('view-week').click();
    await expect(page.getByTestId('calendar-week')).toBeVisible();
    await expect(page.getByTestId('iv-1')).toBeVisible();
    await page.getByTestId('view-day').click();
    await expect(page.getByTestId('calendar-day')).toBeVisible();
    await expect(page.getByTestId('iv-1')).toBeVisible();
    await page.getByTestId('view-year').click();
    await expect(page.getByTestId('calendar-year')).toBeVisible();
    await expect(page.getByTestId(`year-day-${key(0)}`)).toHaveAttribute('title', '1 compromisso(s)');
    await expect(page.getByTestId(`year-dot-${key(0)}`)).toBeVisible();
  });

  test('arrastar o cartão para outro dia grava a nova data e marca como reagendado', async ({ page, api }) => {
    await page.goto('/entrevistas');
    const target = (await page.getByTestId(`day-${key(1)}`).count()) ? key(1) : key(-1);
    await page.getByTestId('iv-1').dragTo(page.getByTestId(`day-${target}`));
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ attendance_date: `${target} 14:00:00`, rescheduled: true });
  });

  test('arrastar na semana muda o horário de 30 em 30 minutos', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('view-week').click();
    const column = page.getByTestId(`col-${key(0)}`);
    const box = (await column.boundingBox())!;
    await page.getByTestId('iv-1').dragTo(column, { targetPosition: { x: box.width / 2, y: 44 * 5 + 10 } });
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ attendance_date: `${key(0)} 09:30:00`, rescheduled: true });
  });

  test('o cartão "clique e arraste" solto num dia abre o novo agendamento', async ({ page }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('drag-new').dragTo(page.getByTestId(`day-${key(0)}`));
    await expect(page.getByText('Novo agendamento').first()).toBeVisible();
  });

  test('o novo agendamento pesquisa candidato ou aprendiz ao digitar', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId(`day-${key(0)}`).click({ position: { x: 30, y: 100 } });
    const person = page.getByTestId('interview-form').getByTestId('field-person');
    await person.locator('input').fill('mar');
    await expect(page.getByTestId('autocomplete-list')).toContainText('MARIA CANDIDATA');
    await expect(page.getByTestId('autocomplete-list')).toContainText('Candidato');
    expect(api.last('GET', 'applicants')?.query.get('q')).toBe('mar');
    await page.getByTestId('option-applicant-31').click();
    await expect(page.getByTestId('chosen-people')).toContainText('MARIA CANDIDATA');
    await expect(person.locator('input')).toHaveValue('');
    /* Com um candidato escolhido, a lista só oferece candidatos. */
    await person.locator('input').fill('carla');
    await expect(page.getByTestId('autocomplete-list')).not.toContainText('CARLA APRENDIZ');
  });

  test('grava o novo agendamento com a pessoa, a cópia e os avisos marcados', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId(`day-${key(0)}`).click({ position: { x: 30, y: 100 } });
    const form = page.getByTestId('interview-form');
    await form.getByTestId('field-person').locator('input').fill('mar');
    await page.getByTestId('option-applicant-31').click();
    await form.getByTestId('field-cc').locator('input').fill('chefe@exemplo.test; rh@exemplo.test');
    await form.getByTestId('field-subject').locator('input').fill('Conversa');
    await form.getByTestId('field-description').getByTestId('rich-text-area').click();
    await page.keyboard.type('Levar documentos');
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('POST', 'interviews')?.body).toMatchObject({
      applicant_ids: ['31'], cc: ['chefe@exemplo.test', 'rh@exemplo.test'], show_to_apprentice: true, show_in_record: true, send_email: true,
    });
  });

  test('e-mail avulso: valida o endereço e envia a lista', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId(`day-${key(0)}`).click({ position: { x: 30, y: 100 } });
    const form = page.getByTestId('interview-form');
    await form.getByTestId('field-recipient-mode').getByTestId('segment-email').click();
    await form.getByTestId('field-emails').locator('input').fill('errado');
    await expect(form).toContainText('E-mail inválido: errado');
    await form.getByTestId('field-emails').locator('input').fill('um@exemplo.test;dois@exemplo.test');
    await form.getByTestId('field-subject').locator('input').fill('Conversa');
    await form.getByTestId('field-description').getByTestId('rich-text-area').click();
    await page.keyboard.type('Oi');
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('POST', 'interviews')?.body).toMatchObject({ emails: ['um@exemplo.test', 'dois@exemplo.test'] });
  });

  test('não agenda em dia anterior a hoje', async ({ page }) => {
    await page.goto('/entrevistas');
    await expect(page.getByTestId(`day-${key(0)}`)).toBeVisible();
    test.skip(!(await page.getByTestId(`day-${key(-1)}`).count()), 'ontem não está no mês à vista');
    await page.getByTestId(`day-${key(-1)}`).click({ position: { x: 30, y: 100 } });
    await expect(page.getByText('Você não pode criar uma agenda para um dia anterior a hoje.')).toBeVisible();
    await expect(page.getByTestId('interview-form')).toHaveCount(0);
  });

  test('excluir pede confirmação e apaga pela API', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    await page.getByTestId('interview-form').getByTestId('delete').click();
    await page.getByTestId('confirm-accept').click();
    await expect.poll(() => api.last('DELETE', 'interviews/1')).toBeTruthy();
  });

  test('mudar a data na edição marca como reagendada e respeita "Avisar por e-mail"', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    const form = page.getByTestId('interview-form');
    await form.getByTestId('field-attendance_date-time').locator('input').fill('16:30');
    await form.getByTestId('field-attendance_date-time').locator('input').press('Tab');
    await form.getByTestId('toggle-send_email').locator('label').first().click();
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ rescheduled: true });
    const body = api.last('PATCH', 'interviews/1')?.body as Record<string, unknown>;
    expect(body['notify']).toBe(body['send_email']);
  });

  test('muitos no mesmo horário: os cartões mantêm a largura e o dia rola na horizontal', async ({ page, api }) => {
    const base = api.resources['interviews'][0];
    api.resources['interviews'].push({ ...base, id: 2 }, { ...base, id: 3 }, { ...base, id: 4 });
    await page.goto('/entrevistas');
    await page.getByTestId('view-day').click();
    const card = page.getByTestId('iv-1');
    await expect(card).toBeVisible();
    expect((await card.boundingBox())!.width).toBeGreaterThan(150);
    const scroller = page.locator('asam-calendar [data-testid="calendar-day"] > div');
    expect(await scroller.evaluate(element => element.scrollWidth > element.clientWidth || element.clientWidth >= 4 * 190)).toBe(true);
  });

  test('"mais +N" abre a lista do dia no painel lateral', async ({ page, api }) => {
    const base = api.resources['interviews'][0];
    api.resources['interviews'].push({ ...base, id: 2 }, { ...base, id: 3 }, { ...base, id: 4 });
    await page.goto('/entrevistas');
    await page.getByTestId(`more-${key(0)}`).click();
    await expect(page.getByTestId('day-list')).toContainText('4 entrevista(s) neste dia.');
    await expect(page.getByTestId('list-3')).toBeVisible();
  });

  test('na lista do dia o botão direito abre o mesmo menu do calendário', async ({ page, api }) => {
    const base = api.resources['interviews'][0];
    api.resources['interviews'].push({ ...base, id: 2 }, { ...base, id: 3 }, { ...base, id: 4 });
    await page.goto('/entrevistas');
    await page.getByTestId(`more-${key(0)}`).click();
    await page.getByTestId('list-3').click({ button: 'right' });
    await page.getByTestId('event-menu').getByTestId('menu-positive').click();
    await expect.poll(() => api.last('PATCH', 'interviews/3')?.body).toMatchObject({ info_status: 'RP' });
    await expect(page.getByTestId('day-list')).toBeVisible();
  });

  test('a lista do dia filtra por nome, CPF e e-mail', async ({ page, api }) => {
    const base = api.resources['interviews'][0];
    const person = (name: string, cpf: string, email: string) => ({ kind: 'applicant', name, cpf, email });
    base['person'] = person('BEATRIZ CANDIDATA', '111.222.333-44', 'bia@exemplo.test');
    api.resources['interviews'].push(
      { ...base, id: 2, person: person('JOÃO PEDRO', '555.666.777-88', 'jp@exemplo.test') },
      { ...base, id: 3 }, { ...base, id: 4 },
    );
    await page.goto('/entrevistas');
    await page.getByTestId(`more-${key(0)}`).click();
    const list = page.getByTestId('day-list');
    const filter = page.getByTestId('day-filter').locator('input');
    for (const term of ['joao', '55566677788', '555.666', 'jp@']) {
      await filter.fill(term);
      await expect(list).toContainText('1 de 4 entrevista(s)');
      await expect(page.getByTestId('list-2')).toBeVisible();
    }
    await filter.fill('ninguém');
    await expect(page.getByTestId('day-empty')).toBeVisible();
  });
});

test.describe('agenda da triagem (Triagem › Agenda)', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    api.resources['interviews'][0]['attendance_date'] = new Date().toISOString().slice(0, 10) + ' 14:00:00';
  });

  test('pede para escolher o processo e filtra as entrevistas por processo e etapa', async ({ page, api }) => {
    await page.goto('/processos-seletivos/agenda');
    await expect(page.locator('h1')).toHaveText('Agenda da triagem');
    await expect(page.getByTestId('choose-process')).toBeVisible();
    expect(api.last('GET', 'interviews')).toBeUndefined();

    await page.getByTestId('filter-process').click();
    await page.getByRole('option', { name: 'Triagem 2026' }).click();
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('selection_process_id')).toBe('1');
    await expect(page.getByTestId('choose-process')).toHaveCount(0);

    await page.getByTestId('filter-step').click();
    await page.getByRole('option', { name: '2. Entrevista' }).click();
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('step_id')).toBe('10');
  });

  test('abre direto no processo quando a rota traz o número dele', async ({ page, api }) => {
    await page.goto('/processos-seletivos/1/agenda?etapa=10');
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('step_id')).toBe('10');
    expect(api.last('GET', 'interviews')?.query.get('selection_process_id')).toBe('1');
    await expect(page.getByTestId('iv-1')).toBeVisible();
  });

  test('não cria pela agenda, esconde os reprovados e volta ao processo', async ({ page, api }) => {
    await page.goto('/processos-seletivos/1/agenda');
    await expect(page.getByTestId('iv-1')).toBeVisible();
    await expect(page.getByTestId('drag-new')).toHaveCount(0);
    expect(api.last('GET', 'interviews')?.query.get('disapproved')).toBe('false');
    expect(api.last('GET', 'interviews')?.query.get('mine')).toBeNull();
    await page.getByTestId('filter-disapproved').click();
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('disapproved')).toBeNull();
    await page.getByTestId('back-to-process').click();
    await expect(page).toHaveURL(/processos-seletivos\/1$/);
    await page.getByTestId('open-agenda').click();
    await expect(page).toHaveURL(/processos-seletivos\/1\/agenda$/);
  });

  test('a edição de uma entrevista da triagem mostra a inscrição e envia para a próxima etapa', async ({ page, api }) => {
    Object.assign(api.resources['interviews'][0], { enrollment_number: '2026-0001', step_id: 10, next_step_id: 11, step_approved: false });
    await page.goto('/processos-seletivos/1/agenda');
    await page.getByTestId('iv-1').click();
    const form = page.getByTestId('interview-form');
    await expect(form.getByTestId('interview-enrollment')).toContainText('2026-0001');
    await form.getByTestId('toggle-next-step').locator('label').first().click();
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('POST', 'interviews/1/next-step')?.body).toMatchObject({ step_id: 10, next_step_id: 11 });
  });

  test('a agenda geral continua sem escolher processo', async ({ page }) => {
    await page.goto('/entrevistas');
    await expect(page.getByTestId('filter-process')).toHaveCount(0);
    await expect(page.getByTestId('choose-process')).toHaveCount(0);
  });
});

test.describe('etiquetas e menu do cartão (como no admin antigo)', () => {
  test.beforeEach(async ({ loggedIn, api }) => {
    void loggedIn;
    api.resources['interviews'][0]['attendance_date'] = new Date().toISOString().slice(0, 10) + ' 14:00:00';
    api.resources['interviews'][0]['person'] = { kind: 'applicant', name: 'BEATRIZ CANDIDATA', cpf: '111.222.333-44', cell_phone: '(11) 98888-7777' };
  });

  test('a edição deixa escolher a cor da etiqueta e o status do retorno', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    const form = page.getByTestId('interview-form');
    await expect(form.getByTestId('field-tag').getByTestId('swatch-info')).toHaveAttribute('aria-checked', 'true');
    await form.getByTestId('swatch-danger').click();
    await expect(form.getByTestId('field-tag')).toContainText('Atrasada');
    await form.getByTestId('field-info_status').getByTestId('segment-RP').click();
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ tag: 'danger', info_status: 'RP' });
  });

  test('"Participou" abre as observações, antes das ações automáticas', async ({ page }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    const form = page.getByTestId('interview-form');
    await expect(form.getByTestId('section-send_email')).toContainText('Ações automáticas');
    await expect(form.getByTestId('field-note')).toHaveCount(0);
    await form.getByTestId('field-attended').getByRole('button', { name: 'Sim' }).click();
    await expect(form.getByTestId('field-note')).toBeVisible();
    await form.getByTestId('field-attended').getByRole('button', { name: 'Não' }).click();
    await expect(form.getByTestId('field-note')).toHaveCount(0);
  });

  test('o retorno marcado por engano pode ser limpo', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    const form = page.getByTestId('interview-form');
    await form.getByTestId('segment-RP').click();
    await form.getByTestId('pill-clear').click();
    await expect(form.getByTestId('segment-RP')).toHaveAttribute('aria-pressed', 'false');
    await expect(form.getByTestId('pill-clear')).toHaveCount(0);
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ info_status: null });
  });

  test('a mensagem fica recolhida, abre ao lado do painel e pode ser editada', async ({ page, api }) => {
    api.resources['interviews'][0]['description'] = '<p>Compareça com o responsável.</p>';
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    const form = page.getByTestId('interview-form');
    await expect(form.getByTestId('message-snippet')).toHaveText('Compareça com o responsável.');
    await expect(form.getByTestId('field-description')).toHaveCount(0);
    await form.getByTestId('message-view').click();
    const preview = page.getByTestId('message-preview');
    await expect(preview.frameLocator('iframe').getByText('Compareça com o responsável.')).toBeVisible();
    await form.getByTestId('segment-RN').click();
    await expect(form.getByTestId('segment-RN')).toHaveAttribute('aria-pressed', 'true');
    await expect(preview).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(preview).toBeHidden();
    await expect(form).toBeVisible();
    await form.getByTestId('message-edit').click();
    await expect(form.getByTestId('field-description')).toBeVisible();
  });

  test('o link é pedido dentro do editor, sem prompt do navegador', async ({ page, api }) => {
    api.resources['interviews'][0]['description'] = '<p>Veja o endereço.</p>';
    const natives: string[] = [];
    page.on('dialog', dialog => { natives.push(dialog.type()); void dialog.dismiss(); });
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    await page.getByTestId('message-edit').click();
    const area = page.getByTestId('field-description').getByTestId('rich-text-area');
    await area.click();
    await page.keyboard.press('Control+A');
    await page.getByTestId('field-description').getByRole('button', { name: 'Link' }).click();
    await page.getByTestId('rich-text-link').getByRole('textbox').fill('https://exemplo.test');
    await page.getByTestId('rich-text-link-insert').click();
    await expect(area.locator('a[href="https://exemplo.test"]')).toHaveCount(1);
    expect(natives).toEqual([]);
  });

  test('o link da reunião só aparece no tipo online', async ({ page, api }) => {
    Object.assign(api.resources['interviews'][0], { type: 'online', url: 'https://reuniao.exemplo.test' });
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click();
    const form = page.getByTestId('interview-form');
    await expect(form.getByTestId('field-url')).toBeVisible();
    await form.getByTestId('field-type').click();
    await page.getByRole('option', { name: 'Presencial' }).click();
    await expect(form.getByTestId('field-url')).toHaveCount(0);
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ type: 'presencial', url: null });
  });

  test('o novo agendamento também tem a etiqueta', async ({ page }) => {
    await page.goto('/entrevistas');
    await page.locator('[data-testid^="day-"]').nth(20).click({ position: { x: 20, y: 100 } });
    await expect(page.getByTestId('interview-form').getByTestId('field-tag').getByTestId('swatch-purple')).toHaveAttribute('aria-checked', 'true');
  });

  test('botão direito no cartão: retorno positivo grava o status e a presença', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click({ button: 'right' });
    await expect(page.getByTestId('event-menu')).toContainText('BEATRIZ CANDIDATA');
    await page.getByTestId('menu-positive').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ info_status: 'RP', attended: true });
    await expect(page.getByTestId('event-menu')).toHaveCount(0);
  });

  test('botão direito no cartão: retorno negativo pede a observação antes de gravar', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click({ button: 'right' });
    await page.getByTestId('menu-negative').click();
    const panel = page.getByTestId('interview-return');
    await panel.getByTestId('field-return-note').locator('[contenteditable="true"]').fill('Sem disponibilidade de horário');
    expect(api.last('PATCH', 'interviews/1')).toBeFalsy();
    await panel.getByTestId('save-return').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ info_status: 'RN', attended: true });
    expect(String(api.last('PATCH', 'interviews/1')?.body?.['note'])).toContain('Sem disponibilidade');
  });

  test('botão direito numa entrevista da triagem: marcar presença aprovando a etapa', async ({ page, api }) => {
    Object.assign(api.resources['interviews'][0], { enrollment_number: '2026-0001', step_id: 10, next_step_id: 11, attended: false, step_approved: false });
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click({ button: 'right' });
    await expect(page.getByTestId('menu-deactivate')).toBeVisible();
    await page.getByTestId('menu-attended-next').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ attended: true });
    await expect.poll(() => api.last('POST', 'interviews/1/next-step')?.body).toMatchObject({ step_id: 10, next_step_id: 11 });
  });

  test('botão direito: o WhatsApp abre com o telefone e a mensagem', async ({ page, context }) => {
    /* O teste não sai para a internet: só interessa o endereço aberto. */
    await context.route('https://web.whatsapp.com/**', route => route.fulfill({ body: '' }));
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click({ button: 'right' });
    const popup = context.waitForEvent('page');
    await page.getByTestId('menu-whatsapp').click();
    const opened = await popup;
    expect(opened.url()).toContain('send?phone=5511988887777');
    expect(decodeURIComponent(opened.url())).toContain('Conversa inicial');
  });
});

test.describe('agendamento pela triagem', () => {
  test.beforeEach(async ({ loggedIn }) => { void loggedIn; });

  test('agenda a mesma entrevista para as inscrições escolhidas na etapa', async ({ page, api }) => {
    await page.goto('/processos-seletivos/1/inscricoes');
    await page.getByTestId('view-step-2').getByTestId('view-waiting').click();
    await page.getByTestId('check-all').check();
    await page.getByTestId('bulk-schedule').click();
    const form = page.getByTestId('interview-form');
    await expect(form.getByTestId('field-person')).toHaveCount(0);
    await expect(form.getByTestId('field-subject').locator('input')).toHaveValue('Entrevista - Entrevista');
    await form.getByTestId('field-attendance_date-date').locator('input').click();
    await page.locator('.cdk-overlay-popover .datepicker-layout').getByText('28', { exact: true }).first().click();
    await form.getByTestId('field-description').getByTestId('rich-text-area').fill('Traga os documentos.');
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('POST', 'selection-processes/1/interviews')?.body).toMatchObject({ enrollments: ['2026-0001'], step_id: 10, type: 'presencial', send_email: true });
  });
});
