/**
 * Contrato da Central de Comunicações entre o widget e a node-api.
 * Rotas, nomes de campos e formatos existem só neste arquivo: se a node-api mudar, muda aqui.
 */
export const COMMUNICATIONS_PATH = '/communications';

export type CommunicationEvent = 'login' | 'route_view';
export type InteractionType = 'view' | 'click' | 'dismiss';
/** Onde o app roda. São os mesmos nomes que o editor usa no público da comunicação. */
export type CommunicationPlatform = 'android' | 'ios' | 'electron' | 'web';
export type CommunicationContext = Record<string, unknown>;

export interface TextBlock {
  type: 'text';
  text: string;
  variant?: 'title' | 'body';
}

export interface ListBlock {
  type: 'list';
  items: string[];
}

export interface QuoteBlock {
  type: 'quote';
  text: string;
  author?: string;
}

export interface ImageBlock {
  type: 'image';
  url: string;
  alt?: string;
}

export interface ButtonBlock {
  type: 'button';
  label: string;
  /** http(s) ou caminho interno começando com "/". Sem url, o botão só fecha o pop-up. */
  url?: string;
}

/** HTML livre. O pop-up o limpa antes de exibir: script, formulário e iframe saem. */
export interface HtmlBlock {
  type: 'html';
  html: string;
}

export type CommunicationBlock = TextBlock | ListBlock | QuoteBlock | ImageBlock | ButtonBlock | HtmlBlock;

export interface Communication {
  id: string | number;
  template: string;
  blocks: CommunicationBlock[];
}

export interface NextRequest {
  event: CommunicationEvent;
  platform: CommunicationPlatform;
  context: CommunicationContext;
}

export interface NextResponse {
  communication: Communication | null;
}

export interface InteractionRequest {
  type: InteractionType;
  platform: CommunicationPlatform;
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isOptionalText = (value: unknown): boolean => value === undefined || value === null || typeof value === 'string';

/** Origem que o valor teria para o navegador, que remove tab e quebra de linha: `/\t/host` vira outro domínio. */
const resolveOrigin = (value: string, base?: string): string | null => {
  try {
    return new URL(value, base).origin;
  } catch {
    return null;
  }
};

const LOCAL_ORIGIN = 'https://interno.invalid';

export const isExternalUrl = (value: unknown): value is string => typeof value === 'string' && /^https?:\/\//i.test(value) && resolveOrigin(value) !== null;
export const isInternalPath = (value: unknown): value is string => typeof value === 'string' && value.startsWith('/') && resolveOrigin(value, LOCAL_ORIGIN) === LOCAL_ORIGIN;

/** Só passa bloco conhecido e bem formado. O resto (tipo novo, objeto no lugar de texto, `javascript:`) é ignorado. */
export function isRenderableBlock(value: unknown): value is CommunicationBlock {
  const block = value as Record<string, unknown> | null;

  switch (block?.type) {
    case 'text':
      return isText(block.text);
    case 'list':
      return Array.isArray(block.items) && block.items.length > 0 && block.items.every(isText);
    case 'quote':
      return isText(block.text) && isOptionalText(block.author);
    case 'image':
      return isExternalUrl(block.url) && isOptionalText(block.alt);
    case 'button':
      return isText(block.label) && (block.url === undefined || block.url === null || isExternalUrl(block.url) || isInternalPath(block.url));
    case 'html':
      return isText(block.html);
    default:
      return false;
  }
}

/** Resposta de `next` → comunicação exibível, ou `null` quando não há nada para mostrar. */
export function parseNextResponse(body: unknown): Communication | null {
  const communication = (body as Partial<NextResponse> | null)?.communication;
  const hasId = isText(communication?.id) || typeof communication?.id === 'number';

  if (!hasId || !Array.isArray(communication.blocks)) return null;

  const blocks = communication.blocks.filter(isRenderableBlock);
  return blocks.length > 0 ? { id: communication.id, template: String(communication.template ?? ''), blocks } : null;
}
