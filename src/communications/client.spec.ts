import { CommunicationsClient } from './client';
import type { CommunicationsClientOptions } from './client';

const BASE_URL = 'https://node-api.test';
const communication = { id: 'a/b', template: 'popup', blocks: [{ type: 'text', text: 'Oi' }] };

const respond = (status: number, body = '') => ({ ok: status < 400, status, text: async () => body });

describe('CommunicationsClient', () => {
  const originalFetch = global.fetch;
  let fetchMock: jest.Mock;

  const createClient = (options: Partial<CommunicationsClientOptions> = {}) => new CommunicationsClient({ baseUrl: BASE_URL, token: 'jwt', platform: 'android', ...options });

  beforeEach(() => {
    fetchMock = jest.fn().mockResolvedValue(respond(200, JSON.stringify({ communication })));
    global.fetch = fetchMock;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('envia evento, plataforma e contexto para next com o Bearer do produto', async () => {
    const result = await createClient({ baseUrl: `${BASE_URL}/`, version: '9.1.0' }).next('route_view', { route: '/pedidos' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE_URL}/communications/next`);
    expect(init.method).toBe('POST');
    expect(init.redirect).toBe('error');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json', 'Authorization': 'Bearer jwt', 'version': '9.1.0' });
    expect(JSON.parse(init.body)).toEqual({ event: 'route_view', platform: 'android', context: { route: '/pedidos' } });
    expect(result).toEqual(communication);
  });

  it('envia a interação e aceita resposta que não é JSON', async () => {
    fetchMock.mockResolvedValue(respond(201, 'OK'));
    await createClient().interact('a/b', 'click');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE_URL}/communications/a%2Fb/interaction`);
    expect(JSON.parse(init.body)).toEqual({ type: 'click', platform: 'android' });
  });

  it('usa keepalive só quando pedido', async () => {
    const client = createClient();
    await client.interact(1, 'click', { keepalive: true });
    await client.interact(1, 'click');
    await client.next('login', {});

    expect(fetchMock.mock.calls.map(([, init]) => init.keepalive)).toEqual([true, undefined, undefined]);
  });

  it('com token síncrono, envia a interação antes de devolver o controle', () => {
    void createClient({ token: () => 'jwt' }).interact(1, 'click');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('avisa quando a interação não sai por falta de token', async () => {
    await expect(createClient({ token: () => null }).interact(1, 'click')).rejects.toThrow('sem token');
  });

  it('cancelar durante a busca do token impede a chamada', async () => {
    const controller = new AbortController();
    let resolveToken: (token: string) => void;
    const result = createClient({ token: () => new Promise<string>((resolve) => (resolveToken = resolve)) }).next('login', {}, controller.signal);
    controller.abort();
    resolveToken('jwt');

    await expect(result).rejects.toThrow('cancelada');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lê o token a cada chamada', async () => {
    const token = jest.fn().mockResolvedValueOnce('um').mockReturnValueOnce('dois');
    const client = createClient({ token });
    await client.next('login', {});
    await client.next('login', {});

    expect(fetchMock.mock.calls.map(([, init]) => init.headers.Authorization)).toEqual(['Bearer um', 'Bearer dois']);
  });

  it('não chama a node-api sem token', async () => {
    expect(await createClient({ token: () => null }).next('login', {})).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('logout dentro do callback do token não deixa a chamada pendente', async () => {
    const controller = new AbortController();
    const token = () => {
      controller.abort();
      return new Promise<string>(() => undefined);
    };

    await expect(createClient({ token }).next('login', {}, controller.signal)).rejects.toThrow('cancelada');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('trata 204 como nada para exibir', async () => {
    fetchMock.mockResolvedValue(respond(204));
    expect(await createClient().next('login', {})).toBeNull();
  });

  it.each([401, 500])('rejeita quando a node-api responde %i', async (status) => {
    fetchMock.mockResolvedValue(respond(status));
    await expect(createClient().next('login', {})).rejects.toThrow(String(status));
  });

  it.each([undefined, '', '/api'])('não envia o token com baseUrl inválido (%p)', async (baseUrl) => {
    await expect(createClient({ baseUrl }).next('login', {})).rejects.toThrow('baseUrl');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('aborta a chamada que passa do tempo limite', async () => {
    jest.useFakeTimers();
    try {
      fetchMock.mockImplementation((_url, { signal }) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('abortada')))));
      const slowFetch = expect(createClient().next('login', {})).rejects.toThrow('abortada');
      const slowToken = expect(createClient({ token: () => new Promise<string>(() => undefined) }).next('login', {})).rejects.toThrow('cancelada');
      await jest.advanceTimersByTimeAsync(10_000);
      await Promise.all([slowFetch, slowToken]);
    } finally {
      jest.useRealTimers();
    }
  });
});
