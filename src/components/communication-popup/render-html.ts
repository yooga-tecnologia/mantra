import DOMPurify from 'dompurify';

/** O editor (`react-customers`) usa a mesma configuração na prévia. Mudou aqui, muda lá. */
const SANITIZE_CONFIG = {
  // Sem MathML: nele, qualquer elemento aceita `href`.
  USE_PROFILES: { html: true, svg: true },
  // Sem isto, um `<style>` no começo do texto é descartado.
  FORCE_BODY: true,
  FORBID_TAGS: ['form', 'input', 'textarea', 'select', 'option', 'button'],
};

const BASE_STYLE = '<style>img,video{max-width:100%;height:auto}a{color:#06c;text-decoration:underline;cursor:pointer}</style>';

/**
 * Troca o `href` dos links por `data-href`. Sem o endereço nativo, clique do meio, "abrir em nova aba" e
 * toque longo não navegam por fora do `onAction`.
 */
function disarmLinks(root: ShadowRoot): void {
  root.querySelectorAll('a, area').forEach((link) => {
    // `xlink:href` é a forma antiga do link dentro de SVG.
    link.setAttribute('data-href', (link.getAttribute('href') ?? link.getAttribute('xlink:href') ?? '').trim());
    link.setAttribute('role', 'link');
    link.setAttribute('tabindex', '0');
    link.removeAttribute('href');
    link.removeAttribute('xlink:href');
  });
}

/** Exibe o HTML numa shadow root: o CSS dele não vaza para o app, nem o do app para ele. */
export function renderHtml(element: HTMLElement, html: string): void {
  const root = element.shadowRoot ?? element.attachShadow({ mode: 'open' });

  // Sem suporte do navegador, o DOMPurify devolve o texto original, sem limpar.
  root.innerHTML = DOMPurify.isSupported ? BASE_STYLE + DOMPurify.sanitize(html, SANITIZE_CONFIG) : '';
  disarmLinks(root);
}

/** Endereço do link acionado, ou `null` se o evento foi fora de um link. */
export function linkUrl(event: Event): string | null {
  // O listener fica fora da shadow root, onde `event.target` é sempre o elemento de fora.
  const link = event.composedPath().find((target) => /^(a|area)$/i.test((target as Element).tagName ?? '')) as Element | undefined;

  return link?.getAttribute('data-href') ?? null;
}
