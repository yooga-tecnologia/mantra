import { CommunicationsClient } from './client';
import type { CommunicationsClientOptions } from './client';
import type { Communication, CommunicationContext, CommunicationEvent, InteractionType } from './contract';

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
  let destroyed = false;
  let lastRouteView = 0;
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
  };

  const show = ({ id, template, blocks }: Communication): void => {
    const interact = (type: InteractionType) => void client.interact(id, type).catch(reportError);
    const element = Object.assign(document.createElement(POPUP_TAG), { template, blocks });

    element.addEventListener('popupView', () => interact('view'));
    element.addEventListener('popupDismiss', () => {
      closePopup();
      interact('dismiss');
    });
    element.addEventListener('popupAction', (event) => {
      const { url } = (event as CustomEvent<{ url?: string }>).detail;
      closePopup();
      interact('click');

      if (!url) return;
      try {
        onAction(url);
      } catch (error) {
        reportError(error);
      }
    });

    popup = element;
    document.body.appendChild(element);
  };

  const track = (event: CommunicationEvent, context: CommunicationContext = {}): Promise<void> => {
    const routeView = event === 'route_view' ? ++lastRouteView : null;
    // Com pop-up aberto não há onde exibir outro, e a resposta de uma rota que o usuário já deixou não serve mais.
    const shouldSkip = () => destroyed || popup !== null || (routeView !== null && routeView !== lastRouteView);

    // Um evento por vez: `login` seguido de `route_view` não pode abrir dois pop-ups.
    queue = queue
      .then(async () => {
        if (shouldSkip()) return;
        const communication = await client.next(event, { ...options.context, ...context });
        if (communication && !shouldSkip()) show(communication);
      })
      .catch(reportError);

    return queue;
  };

  return {
    track,
    destroy: () => {
      destroyed = true;
      closePopup();
    },
  };
}
