import { COMMUNICATIONS_PATH, isExternalUrl, parseNextResponse } from './contract';
import type { Communication, CommunicationContext, CommunicationEvent, CommunicationPlatform, InteractionRequest, InteractionType, NextRequest } from './contract';

type TokenValue = string | null | undefined;

export interface CommunicationsClientOptions {
  /** URL da node-api do ambiente. Único host que o widget chama. */
  baseUrl: string;
  /** JWT do produto, sem o prefixo "Bearer". Prefira a função: ela é lida a cada chamada e acompanha a renovação do token. */
  token: TokenValue | (() => TokenValue | Promise<TokenValue>);
  /** Onde o app roda: "android", "ios", "electron" ou "web". */
  platform: CommunicationPlatform;
  /** Versão do produto, enviada no header `version`, que a node-api usa para validar a sessão. */
  version?: string;
}

const REQUEST_TIMEOUT_MS = 10_000;

interface PostOptions {
  signal?: AbortSignal;
  /** Chamado assim que a requisição sai, antes da resposta. */
  onSent?: () => void;
  /** Mantém o envio se a página descarregar. WebView antiga recusa em chamada com preflight, então só peça quando for o caso. */
  keepalive?: boolean;
}

const cancelled = () => new Error('chamada cancelada antes do envio');

const isPromise = (value: unknown): value is Promise<TokenValue> => typeof (value as Promise<TokenValue> | null)?.then === 'function';

export class CommunicationsClient {
  constructor(private readonly options: CommunicationsClientOptions) {}

  /** `signal` cancela a busca do token e a chamada. */
  async next(event: CommunicationEvent, context: CommunicationContext, signal?: AbortSignal): Promise<Communication | null> {
    const body: NextRequest = { event, platform: this.options.platform, context };
    const text = await this.post('/next', body, { signal });
    return parseNextResponse(text?.trim() ? JSON.parse(text) : null);
  }

  /** `signal` só impede o envio: a interação que já saiu termina mesmo depois do logout. */
  async interact(id: Communication['id'], type: InteractionType, options: PostOptions = {}): Promise<void> {
    const body: InteractionRequest = { type, platform: this.options.platform };
    const text = await this.post(`/${encodeURIComponent(id)}/interaction`, body, options);
    if (text === null) throw new Error(`interação "${type}" não enviada: sem token`);
  }

  /** Corpo da resposta, ou `null` se não há token. Com token síncrono, o `fetch` sai antes de esta função devolver o controle. */
  private async post(path: string, body: NextRequest | InteractionRequest, { signal, onSent, keepalive }: PostOptions): Promise<string | null> {
    const { baseUrl, version } = this.options;
    if (!isExternalUrl(baseUrl)) throw new Error('baseUrl precisa ser a URL http(s) da node-api');

    const controller = new AbortController();
    const abort = () => controller.abort();
    // Conta também a busca do token: uma função que nunca responde não pode travar a fila.
    const timeout = setTimeout(abort, REQUEST_TIMEOUT_MS);
    if (signal?.aborted) abort();
    signal?.addEventListener('abort', abort);

    try {
      const token = this.readToken(controller.signal);
      const jwt = (isPromise(token) ? await token : token)?.trim();
      if (controller.signal.aborted) throw cancelled();
      if (!jwt) return null;

      if ('type' in body) signal?.removeEventListener('abort', abort);

      const request = fetch(`${baseUrl.replace(/\/+$/, '')}${COMMUNICATIONS_PATH}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${jwt}`,
          ...(version ? { version } : {}),
        },
        body: JSON.stringify(body),
        ...(keepalive ? { keepalive } : {}),
        // O JWT nunca segue um redirecionamento para outro host.
        redirect: 'error',
        signal: controller.signal,
      });
      onSent?.();

      const response = await request;
      if (!response.ok) throw new Error(`node-api respondeu ${response.status} em ${COMMUNICATIONS_PATH}${path}`);

      return await response.text();
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
  }

  private readToken(signal: AbortSignal): TokenValue | Promise<TokenValue> {
    if (signal.aborted) throw cancelled();

    const token = typeof this.options.token === 'function' ? this.options.token() : this.options.token;
    if (!isPromise(token)) return token;

    return new Promise((resolve, reject) => {
      // O próprio callback pode ter feito o logout: o evento já passou.
      if (signal.aborted) reject(cancelled());
      signal.addEventListener('abort', () => reject(cancelled()));
      token.then(resolve, reject);
    });
  }
}
