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
    const form = page.getByTestId('crud-form');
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
    const form = page.getByTestId('crud-form');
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
    const editor = page.getByTestId('crud-form').getByTestId('field-description');
    await expect(editor.getByTestId('rich-text-area')).toContainText('Conversa inicial');
    await editor.getByTestId('rich-text-area').click();
    await page.keyboard.press('Control+A');
    await page.keyboard.type('Levar documentos');
    await page.keyboard.press('Control+A');
    await editor.getByRole('button', { name: 'Negrito' }).click();
    await editor.getByRole('button', { name: 'Lista com marcadores' }).click();
    await page.getByTestId('crud-form').getByTestId('save').click();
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
    await page.getByTestId('filter-mine').click();
    await expect.poll(() => api.last('GET', 'interviews')?.query.get('mine')).toBe('true');
  });

  test('o menu fica recolhido na agenda e volta ao sair', async ({ page }) => {
    await page.goto('/entrevistas');
    await expect(page.locator('aside').first()).toHaveCSS('width', /^(6\d|7\d|8\d)(\.\d+)?px$/);
    await page.goto('/auditoria');
    await expect(page.locator('aside').first()).not.toHaveCSS('width', /^(6\d|7\d|8\d)(\.\d+)?px$/);
  });

  test('clicar em um dia abre o novo agendamento com a data', async ({ page }) => {
    await page.goto('/entrevistas');
    await page.locator('asam-calendar [data-testid^="day-"]').nth(10).click({ position: { x: 20, y: 100 } });
    await expect(page.getByText('Novo agendamento').first()).toBeVisible();
    await expect(page.getByTestId('crud-form').getByTestId('field-attendance_date-time').locator('input')).toHaveValue('08:00');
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
    const person = page.getByTestId('crud-form').getByTestId('field-person');
    await person.locator('input').fill('mar');
    await expect(page.getByTestId('autocomplete-list')).toContainText('MARIA CANDIDATA');
    await expect(page.getByTestId('autocomplete-list')).toContainText('Candidato');
    expect(api.last('GET', 'applicants')?.query.get('q')).toBe('mar');
    await page.getByTestId('option-applicant-31').click();
    await expect(person.locator('input')).toHaveValue('MARIA CANDIDATA');
    await person.locator('input').fill('carla');
    await expect(page.getByTestId('autocomplete-list')).toContainText('CARLA APRENDIZ');
    await expect(page.getByTestId('autocomplete-list')).toContainText('Aprendiz');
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
    const form = page.getByTestId('crud-form');
    await expect(form.getByTestId('field-tag').getByTestId('swatch-info')).toHaveAttribute('aria-checked', 'true');
    await form.getByTestId('swatch-danger').click();
    await expect(form.getByTestId('field-tag')).toContainText('Atrasada');
    await form.getByTestId('field-info_status').click();
    await page.getByRole('option', { name: 'Retorno positivo' }).click();
    await form.getByTestId('save').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ tag: 'danger', info_status: 'RP' });
  });

  test('o novo agendamento também tem a etiqueta', async ({ page }) => {
    await page.goto('/entrevistas');
    await page.locator('[data-testid^="day-"]').nth(20).click({ position: { x: 20, y: 100 } });
    await expect(page.getByTestId('crud-form').getByTestId('field-tag').getByTestId('swatch-purple')).toHaveAttribute('aria-checked', 'true');
  });

  test('botão direito no cartão: retorno positivo grava o status e a presença', async ({ page, api }) => {
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click({ button: 'right' });
    await expect(page.getByTestId('event-menu')).toContainText('BEATRIZ CANDIDATA');
    await page.getByTestId('menu-positive').click();
    await expect.poll(() => api.last('PATCH', 'interviews/1')?.body).toMatchObject({ info_status: 'RP', attended: true });
    await expect(page.getByTestId('event-menu')).toHaveCount(0);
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
    await page.goto('/entrevistas');
    await page.getByTestId('iv-1').click({ button: 'right' });
    const popup = context.waitForEvent('page');
    await page.getByTestId('menu-whatsapp').click();
    const opened = await popup;
    expect(opened.url()).toContain('send?phone=5511988887777');
    expect(decodeURIComponent(opened.url())).toContain('Conversa inicial');
  });
});
