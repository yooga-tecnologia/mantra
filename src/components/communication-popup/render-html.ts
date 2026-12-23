import DOMPurify from 'dompurify';

/** O editor (`react-customers`) usa a mesma configuração na prévia. Mudou aqui, muda lá. */
const SANITIZE_CONFIG = {
  // Sem isto, um `<style>` no começo do texto é descartado.
  FORCE_BODY: true,
  FORBID_TAGS: ['form', 'input', 'textarea', 'select', 'option', 'button'],
};

const BASE_STYLE = '<style>img,video{max-width:100%;height:auto}</style>';

/** Exibe o HTML numa shadow root: o CSS dele não vaza para o app, nem o do app para ele. */
export function renderHtml(element: HTMLElement, html: string): void {
  const root = element.shadowRoot ?? element.attachShadow({ mode: 'open' });

  // Sem suporte do navegador, o DOMPurify devolve o texto original, sem limpar.
  root.innerHTML = DOMPurify.isSupported ? BASE_STYLE + DOMPurify.sanitize(html, SANITIZE_CONFIG) : '';
}

/** `href` do link clicado, ou `null` se o clique foi fora de um link. */
export function clickedHref(event: Event): string | null {
  // O listener fica fora da shadow root, onde `event.target` é sempre o elemento de fora.
  const link = event.composedPath().find((target) => /^(a|area)$/i.test((target as Element).tagName ?? '')) as Element | undefined;

  return link ? (link.getAttribute('href') ?? '') : null;
}
