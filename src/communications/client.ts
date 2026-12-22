import { COMMUNICATIONS_PATH, isExternalUrl, parseNextResponse } from './contract';
import type { Communication, CommunicationContext, CommunicationEvent, InteractionRequest, InteractionType, NextRequest } from './contract';

type TokenValue = string | null | undefined;

export interface CommunicationsClientOptions {
  /** URL da node-api do ambiente. Único host que o widget chama. */
  baseUrl: string;
  /** JWT do produto, sem o prefixo "Bearer". Prefira a função: ela é lida a cada chamada e acompanha a renovação do token. */
  token: TokenValue | (() => TokenValue | Promise<TokenValue>);
  /** Produto que hospeda o widget. Ex.: "ionic". */
  platform: string;
  /** Versão do produto, enviada no header `version`, que a node-api usa para validar a sessão. */
  version?: string;
}

const REQUEST_TIMEOUT_MS = 10_000;

export class CommunicationsClient {
  constructor(private readonly options: CommunicationsClientOptions) {}

  async next(event: CommunicationEvent, context: CommunicationContext): Promise<Communication | null> {
    const body: NextRequest = { event, platform: this.options.platform, context };
    return parseNextResponse(await this.post('/next', body));
  }

  async interact(id: Communication['id'], type: InteractionType): Promise<void> {
    const body: InteractionRequest = { type, platform: this.options.platform };
    await this.post(`/${encodeURIComponent(id)}/interaction`, body);
  }

  private async post(path: string, body: NextRequest | InteractionRequest): Promise<unknown> {
    const { baseUrl, token, version } = this.options;
    if (!isExternalUrl(baseUrl)) throw new Error('baseUrl precisa ser a URL http(s) da node-api');

    const jwt = typeof token === 'function' ? await token() : token;
    if (!jwt) return null;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${COMMUNICATIONS_PATH}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${jwt}`,
          ...(version ? { version } : {}),
        },
        body: JSON.stringify(body),
        // Mantém o envio do clique mesmo se o CTA navegar para outra página.
        keepalive: true,
        // O JWT nunca segue um redirecionamento para outro host.
        redirect: 'error',
        signal: controller.signal,
      });

      if (!response.ok) throw new Error(`node-api respondeu ${response.status} em ${COMMUNICATIONS_PATH}${path}`);

      const text = await response.text();
      return path === '/next' && text ? JSON.parse(text) : null;
    } finally {
      clearTimeout(timeout);
    }
  }
}
