import { h } from '@stencil/core';
import { newSpecPage } from '@stencil/core/testing';
import DOMPurify from 'dompurify';

import { CommunicationPopup } from './communication-popup';
import { renderHtml } from './render-html';

// O DOM simulado do Stencil não roda o DOMPurify. A limpeza de verdade é conferida no navegador.
const purify = Object.assign(DOMPurify as unknown as { isSupported: boolean; sanitize: jest.Mock }, {
  sanitize: jest.fn((html: string) => `limpo:${html}`),
});

const render = async (html: string) => {
  const popupAction = jest.fn();
  const popupDismiss = jest.fn();
  const page = await newSpecPage({
    components: [CommunicationPopup],
    template: () => (
      <mnt-communication-popup
        blocks={[{ type: 'html', html }]}
        onPopupAction={popupAction}
        onPopupDismiss={popupDismiss}
      ></mnt-communication-popup>
    ),
  });
  const element = page.root.querySelector<HTMLElement>('.mnt-communication-popup-html > div');

  /** O DOM simulado não cruza a shadow root: o caminho do clique é montado à mão. */
  const click = (...path: unknown[]) => element.dispatchEvent(Object.assign(new Event('click'), { composedPath: () => [...path, element] }));
  const press = (key: string, ...path: unknown[]) => element.dispatchEvent(Object.assign(new Event('keydown'), { key, composedPath: () => [...path, element] }));
  const link = (url: string) => ({ tagName: 'A', getAttribute: (name: string) => (name === 'data-href' ? url : null) });

  return { popupAction, popupDismiss, element, click, press, link, dialog: page.root.querySelector('dialog') };
};

describe('bloco html', () => {
  beforeEach(() => (purify.isSupported = true));

  // A shadow root simulada não interpreta `innerHTML`, então o teste olha o texto atribuído.
  const fakeHost = () => ({ shadowRoot: { innerHTML: 'anterior', querySelectorAll: () => [] } }) as unknown as HTMLElement;

  it('exibe só o que o DOMPurify devolve, dentro da shadow root', () => {
    const host = fakeHost();
    renderHtml(host, '<b>oi</b>');

    expect(host.shadowRoot.innerHTML).toMatch(/<\/style>limpo:<b>oi<\/b>$/);
    expect(purify.sanitize).toHaveBeenCalledWith('<b>oi</b>', expect.objectContaining({ FORBID_TAGS: expect.arrayContaining(['form', 'input']) }));
  });

  it('não exibe nada quando o navegador não suporta a limpeza', () => {
    purify.isSupported = false;
    const host = fakeHost();
    renderHtml(host, '<b>oi</b>');

    expect(host.shadowRoot.innerHTML).toBe('');
  });

  it('cria a shadow root no pop-up', async () => {
    const { element } = await render('<b>oi</b>');

    expect(element.shadowRoot).toBeTruthy();
    expect(element.innerHTML).toBe('');
  });

  it.each([['https://yooga.com.br/a'], ['/pedidos']])('link %s emite popupAction uma vez e fecha', async (url) => {
    const { click, link, popupAction, popupDismiss, dialog } = await render('x');
    click({ tagName: 'IMG' }, link(url));
    click(link(url));

    expect(popupAction).toHaveBeenCalledTimes(1);
    expect(popupAction.mock.calls[0][0].detail).toEqual({ url });
    expect(popupDismiss).not.toHaveBeenCalled();
    expect(dialog).not.toHaveAttribute('open');
  });

  it.each([['mailto:a@b.com'], ['#topo'], ['//evil.com'], ['javascript:alert(1)'], ['']])('link %s não navega nem fecha', async (url) => {
    const { click, link, popupAction, dialog } = await render('x');

    click(link(url));
    expect(popupAction).not.toHaveBeenCalled();
    expect(dialog).toHaveAttribute('open');
  });

  it('clique fora de link não faz nada', async () => {
    const { click, popupAction } = await render('x');

    click({ tagName: 'P' });
    expect(popupAction).not.toHaveBeenCalled();
  });

  it('Enter aciona o link, e outra tecla não', async () => {
    const { press, link, popupAction } = await render('x');

    press('a', link('/pedidos'));
    expect(popupAction).not.toHaveBeenCalled();
    press('Enter', link('/pedidos'));
    expect(popupAction).toHaveBeenCalledTimes(1);
  });

  it.each(['href', 'xlink:href'])('troca %s por data-href, sem espaços sobrando', (name) => {
    const attributes = new Map([[name, ' /vendas ']]);
    const link = {
      getAttribute: (key: string) => attributes.get(key) ?? null,
      setAttribute: (key: string, value: string) => attributes.set(key, value),
      removeAttribute: (key: string) => attributes.delete(key),
    };
    renderHtml({ shadowRoot: { querySelectorAll: () => [link] } } as unknown as HTMLElement, 'x');

    expect(attributes.has(name)).toBe(false);
    expect(attributes.get('data-href')).toBe('/vendas');
  });
});
