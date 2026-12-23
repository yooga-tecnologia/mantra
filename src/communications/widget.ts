import { CommunicationsClient } from './client';
import type { CommunicationsClientOptions } from './client';
import { isInternalPath } from './contract';
import type { Communication, CommunicationContext, CommunicationEvent, InteractionType } from './contract';

export type { CommunicationPlatform } from './contract';

export interface CommunicationsWidgetOptions extends CommunicationsClientOptions {
  /** Contexto enviado em todo evento. */
  context?: CommunicationContext;
  /** Abre o link do CTA. Sem ela, link http(s) abre em nova aba e caminho interno troca a página atual. */
  onAction?: (url: string) => void;
  /** Recebe falhas de rede, auth e configuração. Sem ela, viram `console.warn`. */
  onError?: (error: unknown) => void;
}

export interface CommunicationsWidget {
  /** Avisa a node-api do evento e exibe o pop-up devolvido, se houver. Nunca rejeita. */
  track(event: 'login', context?: CommunicationContext): Promise<void>;
  track(event: 'route_view', context: CommunicationContext & { route: string }): Promise<void>;
  /** Fecha o pop-up e desliga o widget. Chame no logout e crie outro no próximo login. */
  destroy(): void;
}

const POPUP_TAG = 'mnt-communication-popup';

/** Quanto a navegação espera o clique sair quando o token do host é assíncrono. */
const CLICK_SEND_LIMIT_MS = 1_000;

type SendOptions = { onSent?: () => void; keepalive?: boolean };

const openUrl = (url: string): void => {
  if (url.startsWith('/')) {
    window.location.assign(url);
    return;
  }

  window.open(url, '_blank', 'noopener,noreferrer');
};

export function createCommunicationsWidget(options: CommunicationsWidgetOptions): CommunicationsWidget {
  const client = new CommunicationsClient(options);
  const onAction = options.onAction ?? openUrl;

  let popup: HTMLElement | null = null;
  const lifetime = new AbortController();
  /** Pop-up de uma rota que ainda está carregando: some se o usuário trocar de rota antes de vê-lo. */
  let isMountingForRoute = false;
  let cancelRouteView: (() => void) | null = null;
  let queue: Promise<void> = Promise.resolve();

  const reportError = (error: unknown): void => {
    try {
      if (options.onError) options.onError(error);
      else console.warn('[MANTRA] Central de Comunicações:', error);
    } catch (hostError) {
      console.warn('[MANTRA] Central de Comunicações: onError falhou', hostError);
    }
  };

  const closePopup = (): void => {
    popup?.remove();
    popup = null;
    isMountingForRoute = false;
  };

  const show = ({ id, template, blocks }: Communication, event: CommunicationEvent): void => {
    const interact = (type: InteractionType, sendOptions: SendOptions = {}): Promise<void> =>
      client.interact(id, type, { ...sendOptions, signal: lifetime.signal }).catch((error) => {
        if (!lifetime.signal.aborted) reportError(error);
      });
    // O próximo `next` espera o desfecho chegar ao servidor. Senão, ele pode devolver a mesma comunicação.
    const finish = (type: InteractionType, sendOptions?: SendOptions): Promise<void> => {
      closePopup();
      let release: () => void;
      const settled = new Promise<void>((resolve) => (release = resolve));
      // Entra na fila antes do envio: `onSent` pode navegar e chamar `track` na mesma hora.
      queue = queue.then(() => settled);
      return interact(type, sendOptions).then(() => release());
    };
    const element = Object.assign(document.createElement(POPUP_TAG), { template, blocks });

    element.addEventListener('popupView', () => {
      if (popup !== element) return;
      isMountingForRoute = false;
      void interact('view');
    });
    element.addEventListener('popupDismiss', () => void finish('dismiss'));
    element.addEventListener('popupAction', (event) => {
      const { url } = (event as CustomEvent<{ url?: string }>).detail;
      let opened = false;
      let limit: ReturnType<typeof setTimeout> | undefined;
      const open = () => {
        if (!url || opened || lifetime.signal.aborted) return;
        opened = true;
        clearTimeout(limit);
        try {
          onAction(url);
        } catch (error) {
          reportError(error);
        }
      };

      // Caminho interno pode descarregar a página, então o clique sai antes. Link externo abre na hora, por causa do bloqueio de pop-up.
      if (isInternalPath(url)) {
        limit = setTimeout(open, CLICK_SEND_LIMIT_MS);
        // Sem `onAction`, quem navega é o widget, e a página atual descarrega.
        void finish('click', { onSent: open, keepalive: !options.onAction }).then(open);
      } else {
        void finish('click');
        open();
      }
    });

    document.body.appendChild(element);
    popup = element;
    isMountingForRoute = event === 'route_view';
  };

  const track = (event: CommunicationEvent, context: CommunicationContext = {}): Promise<void> => {
    const request = new AbortController();
    const cancel = () => request.abort();
    if (event === 'route_view') {
      cancelRouteView?.();
      cancelRouteView = cancel;
      if (isMountingForRoute) closePopup();
    }
    // Vale o momento da chamada: na fila, o pop-up já poderia ter fechado e o `next` passaria na frente do desfecho.
    if (popup?.isConnected) return queue;

    // Com pop-up aberto não há onde exibir outro, e a resposta de uma rota que o usuário já deixou não serve mais.
    const shouldSkip = () => request.signal.aborted || lifetime.signal.aborted || popup?.isConnected;

    // Um evento por vez: `login` seguido de `route_view` não pode abrir dois pop-ups.
    queue = queue
      .then(async () => {
        if (shouldSkip()) return;
        lifetime.signal.addEventListener('abort', cancel);
        try {
          const communication = await client.next(event, { ...options.context, ...context }, request.signal);
          if (communication && !shouldSkip()) show(communication, event);
        } finally {
          lifetime.signal.removeEventListener('abort', cancel);
        }
      })
      .catch((error) => {
        if (!request.signal.aborted && !lifetime.signal.aborted) reportError(error);
      });

    return queue;
  };

  return {
    track,
    destroy: () => {
      lifetime.abort();
      closePopup();
    },
  };
}
