import { newSpecPage, SpecPage } from '@stencil/core/testing';

import { CommunicationPopup } from '../components/communication-popup/communication-popup';
import { createCommunicationsWidget } from './widget';
import type { CommunicationsWidgetOptions } from './widget';

const BASE_URL = 'https://node-api.test';
const POPUP = 'mnt-communication-popup';

const communication = {
  id: 42,
  template: 'popup',
  blocks: [
    { type: 'text', text: 'Novidade' },
    { type: 'button', label: 'Ver', url: '/novidades' },
  ],
};

describe('createCommunicationsWidget', () => {
  const originalFetch = global.fetch;
  let page: SpecPage;
  let fetchMock: jest.Mock;
  let nextBody: unknown;

  const createWidget = (options: Partial<CommunicationsWidgetOptions> = {}) => createCommunicationsWidget({ baseUrl: BASE_URL, token: 'jwt', platform: 'android', ...options });
  const popups = () => page.body.querySelectorAll(POPUP);
  const calls = () => fetchMock.mock.calls.map(([url, init]) => ({ path: url.replace(BASE_URL, ''), body: JSON.parse(init.body) }));
  const interactions = () =>
    calls()
      .filter(({ path }) => path === '/communications/42/interaction')
      .map(({ body }) => body.type);
  const events = () =>
    calls()
      .filter(({ path }) => path === '/communications/next')
      .map(({ body }) => body.event);

  beforeEach(async () => {
    page = await newSpecPage({ components: [CommunicationPopup], html: '' });
    nextBody = { communication };
    fetchMock = jest.fn(async (url: string) => ({ ok: true, status: 200, text: async () => (url.endsWith('/next') ? JSON.stringify(nextBody) : '') }));
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('login: chama next, exibe o pop-up e emite view', async () => {
    await createWidget({ context: { appVersion: '1' } }).track('login');
    await page.waitForChanges();

    expect(calls()[0]).toEqual({ path: '/communications/next', body: { event: 'login', platform: 'android', context: { appVersion: '1' } } });
    expect(popups()).toHaveLength(1);
    expect(interactions()).toEqual(['view']);
  });

  it('route_view: envia a rota junto do contexto', async () => {
    nextBody = { communication: null };
    await createWidget({ context: { appVersion: '1' } }).track('route_view', { route: '/pedidos' });

    expect(calls()).toEqual([{ path: '/communications/next', body: { event: 'route_view', platform: 'android', context: { appVersion: '1', route: '/pedidos' } } }]);
    expect(popups()).toHaveLength(0);
  });

  it('clique no CTA: emite click, sem dismiss, fecha e entrega a url ao host', async () => {
    const onAction = jest.fn();
    await createWidget({ onAction }).track('login');
    await page.waitForChanges();
    page.body.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));

    expect(onAction).toHaveBeenCalledWith('/novidades');
    expect(interactions()).toEqual(['view', 'click']);
    expect(popups()).toHaveLength(0);
  });

  it('sem onAction: abre link externo em nova aba, sem acesso à página de origem', async () => {
    const open = jest.fn();
    window.open = open;
    nextBody = { communication: { ...communication, blocks: [{ type: 'button', label: 'Ver', url: 'https://yooga.com.br' }] } };
    await createWidget().track('login');
    await page.waitForChanges();
    page.body.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));

    expect(open).toHaveBeenCalledWith('https://yooga.com.br', '_blank', 'noopener,noreferrer');
  });

  it('fechar: emite dismiss e libera o próximo evento', async () => {
    const widget = createWidget();
    await widget.track('login');
    await page.waitForChanges();
    page.body.querySelector<HTMLButtonElement>('.mnt-communication-popup-close').click();
    await widget.track('route_view', { route: '/pedidos' });
    await page.waitForChanges();

    expect(interactions()).toEqual(['view', 'dismiss', 'view']);
    expect(popups()).toHaveLength(1);
  });

  it('login seguido de route_view não abre dois pop-ups', async () => {
    const widget = createWidget();
    await Promise.all([widget.track('login'), widget.track('route_view', { route: '/' })]);

    expect(events()).toEqual(['login']);
    expect(popups()).toHaveLength(1);
  });

  it('ignora a rota que o usuário já deixou', async () => {
    const widget = createWidget();
    const first = widget.track('route_view', { route: '/a' });
    await Promise.resolve();
    await Promise.all([first, widget.track('route_view', { route: '/b' })]);

    expect(calls()[calls().length - 1].body.context).toEqual({ route: '/b' });
    expect(popups()).toHaveLength(1);
  });

  const deferred = <T,>() => {
    let resolve: (value: T) => void;
    const promise = new Promise<T>((done) => (resolve = done));
    return { promise, resolve };
  };
  const response = (body: unknown) => ({ ok: true, status: 200, text: async () => JSON.stringify(body) });
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('descarta a resposta de uma rota que chegou depois da troca, sem view', async () => {
    const slow = deferred<unknown>();
    fetchMock.mockImplementationOnce(() => slow.promise);
    const widget = createWidget();
    const first = widget.track('route_view', { route: '/a' });
    await flush();
    const second = widget.track('route_view', { route: '/b' });
    slow.resolve(response({ communication: { ...communication, id: 'a' } }));
    await Promise.all([first, second]);
    await page.waitForChanges();

    const paths = calls().map(({ path }) => path);
    expect(paths).toEqual(['/communications/next', '/communications/next', '/communications/42/interaction']);
    expect(popups()).toHaveLength(1);
  });

  it('destroy com next em andamento: cancela, não exibe e não avisa erro', async () => {
    const slow = deferred<unknown>();
    const onError = jest.fn();
    fetchMock.mockImplementationOnce(() => slow.promise);
    const widget = createWidget({ onError });
    const pending = widget.track('login');
    await flush();
    widget.destroy();
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
    slow.resolve(response({ communication }));
    await pending;

    expect(popups()).toHaveLength(0);
    expect(onError).not.toHaveBeenCalled();
  });

  it('destroy durante a busca do token: nenhuma chamada sai', async () => {
    const token = deferred<string>();
    const widget = createWidget({ token: () => token.promise });
    const pending = widget.track('login');
    await flush();
    widget.destroy();
    token.resolve('jwt');
    await pending;
    await flush();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('pop-up removido antes de carregar não conta view', async () => {
    const widget = createWidget();
    await widget.track('login');
    widget.destroy();
    await page.waitForChanges();
    await flush();

    expect(interactions()).toEqual([]);
  });

  it('o next da navegação do CTA espera o click terminar', async () => {
    const click = deferred<unknown>();
    const widget = createWidget({ onAction: () => void widget.track('route_view', { route: '/novidades' }) });
    await widget.track('login');
    await page.waitForChanges();
    fetchMock.mockImplementationOnce(() => click.promise);
    nextBody = { communication: null };
    page.body.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));
    await flush();
    expect(events()).toEqual(['login']);

    click.resolve(response(null));
    await flush();
    expect(events()).toEqual(['login', 'route_view']);
  });

  it('com token assíncrono, navega só depois que o click sai', async () => {
    const token = deferred<string>();
    const tokens = jest.fn().mockResolvedValueOnce('jwt').mockResolvedValueOnce('jwt').mockReturnValueOnce(token.promise);
    const onAction = jest.fn(() => expect(interactions()).toContain('click'));
    await createWidget({ token: tokens, onAction }).track('login');
    await page.waitForChanges();
    await flush();
    page.body.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));
    await flush();
    expect(onAction).not.toHaveBeenCalled();

    token.resolve('jwt');
    await flush();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('trocar de rota enquanto o pop-up carrega: ele some sem view e a rota nova é consultada', async () => {
    const widget = createWidget();
    await widget.track('route_view', { route: '/a' });
    nextBody = { communication: null };
    const second = widget.track('route_view', { route: '/b' });
    await second;
    await page.waitForChanges();

    expect(events()).toEqual(['route_view', 'route_view']);
    expect(interactions()).toEqual([]);
    expect(popups()).toHaveLength(0);
  });

  it('evento com pop-up aberto é ignorado, mesmo que ele feche logo depois', async () => {
    const widget = createWidget();
    await widget.track('login');
    await page.waitForChanges();
    const ignored = widget.track('route_view', { route: '/pedidos' });
    page.body.querySelector<HTMLButtonElement>('.mnt-communication-popup-close').click();
    await ignored;
    await flush();

    expect(events()).toEqual(['login']);
    expect(interactions()).toEqual(['view', 'dismiss']);
  });

  it.each([
    ['com onAction, sem keepalive', { onAction: jest.fn() }, undefined],
    ['sem onAction, com keepalive', {}, true],
  ])('click em link interno %s', async (_caso, options, keepalive) => {
    const assign = jest.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { assign } });
    await createWidget(options).track('login');
    await page.waitForChanges();
    page.body.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));

    const click = fetchMock.mock.calls.find(([, init]) => JSON.parse(init.body).type === 'click');
    expect(click[1].keepalive).toBe(keepalive);
    expect(assign).toHaveBeenCalledTimes(keepalive ? 1 : 0);
  });

  it('entrega falhas ao onError sem rejeitar e segue funcionando', async () => {
    const onError = jest.fn();
    const widget = createWidget({ onError });
    fetchMock.mockRejectedValueOnce(new Error('sem rede'));
    await widget.track('login');
    expect(onError).toHaveBeenCalledWith(new Error('sem rede'));

    await widget.track('login');
    expect(popups()).toHaveLength(1);
  });

  it('não quebra quando os callbacks do host lançam erro', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation();
    const fail = () => {
      throw new Error('host');
    };
    const widget = createWidget({ onAction: fail, onError: fail });
    await widget.track('login');
    await page.waitForChanges();
    page.body.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));

    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('destroy: fecha o pop-up e ignora eventos e respostas pendentes', async () => {
    const widget = createWidget();
    await widget.track('login');
    widget.destroy();
    expect(popups()).toHaveLength(0);

    const other = createWidget();
    const pending = other.track('login');
    other.destroy();
    await pending;
    await widget.track('login');
    expect(popups()).toHaveLength(0);
  });

  it('só chama a node-api', async () => {
    const widget = createWidget({ onAction: jest.fn() });
    await widget.track('login');
    await page.waitForChanges();
    page.body.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));

    expect(fetchMock).toHaveBeenCalledTimes(3);
    fetchMock.mock.calls.forEach(([url, init]) => {
      expect(url.startsWith(`${BASE_URL}/communications/`)).toBe(true);
      expect(init.headers.Authorization).toBe('Bearer jwt');
    });
  });
});
