import { h } from '@stencil/core';
import { newSpecPage } from '@stencil/core/testing';

import type { CommunicationBlock } from '../../communications/contract';
import { CommunicationPopup } from './communication-popup';

const blocks: CommunicationBlock[] = [
  { type: 'text', text: 'Novidade', variant: 'title' },
  { type: 'text', text: '<b>sem HTML</b>' },
  { type: 'list', items: ['Um', 'Dois'] },
  { type: 'quote', text: 'Ficou ótimo', author: 'Ana' },
  { type: 'image', url: 'https://cdn.yooga.com.br/a.png', alt: 'Tela nova' },
  { type: 'button', label: 'Ver', url: 'https://yooga.com.br' },
];

const render = async (value: unknown = blocks) => {
  const spies = { popupView: jest.fn(), popupDismiss: jest.fn(), popupAction: jest.fn() };
  const page = await newSpecPage({
    components: [CommunicationPopup],
    template: () => (
      <mnt-communication-popup
        template="popup"
        blocks={value as CommunicationBlock[]}
        onPopupView={spies.popupView}
        onPopupDismiss={spies.popupDismiss}
        onPopupAction={spies.popupAction}
      ></mnt-communication-popup>
    ),
  });

  return { ...spies, content: page.root.querySelector('.mnt-communication-popup-content'), root: page.root };
};

describe('mnt-communication-popup', () => {
  it('renderiza os 5 blocos na ordem do JSON', async () => {
    const { content } = await render();

    expect(content).toEqualHtml(`
      <div class="mnt-communication-popup-content">
        <h2 class="mnt-communication-popup-title">Novidade</h2>
        <p class="mnt-communication-popup-text">&lt;b&gt;sem HTML&lt;/b&gt;</p>
        <ul class="mnt-communication-popup-list"><li>Um</li><li>Dois</li></ul>
        <blockquote class="mnt-communication-popup-quote"><p>Ficou ótimo</p><footer>Ana</footer></blockquote>
        <img alt="Tela nova" class="mnt-communication-popup-image" src="https://cdn.yooga.com.br/a.png">
        <mnt-button class="mnt-communication-popup-button" color="primary" fullwidth="" label="Ver" variant="emphasis"></mnt-button>
      </div>
    `);
  });

  it('ignora bloco desconhecido ou malformado', async () => {
    const { content } = await render([{ type: 'video', html: '<script></script>' }, { type: 'text', text: { $tag$: 'iframe' } }, null, { type: 'text', text: 'Oi' }]);

    expect(content.children).toHaveLength(1);
    expect(content.textContent).toBe('Oi');
  });

  it('abre o dialog e emite popupView', async () => {
    const { root, popupView } = await render();

    expect(root.querySelector('dialog')).toHaveAttribute('open');
    expect(popupView).toHaveBeenCalledTimes(1);
  });

  it('emite popupDismiss uma vez, mesmo com o close nativo em seguida', async () => {
    const { root, popupDismiss, popupAction } = await render();
    root.querySelector<HTMLButtonElement>('.mnt-communication-popup-close').click();
    root.querySelector('dialog').dispatchEvent(new Event('close'));

    expect(popupDismiss).toHaveBeenCalledTimes(1);
    expect(popupAction).not.toHaveBeenCalled();
    expect(root.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('Esc no dialog nativo (evento close) emite popupDismiss', async () => {
    const { root, popupDismiss } = await render();
    root.querySelector('dialog').dispatchEvent(new Event('close'));

    expect(popupDismiss).toHaveBeenCalledTimes(1);
  });

  it('com suporte a dialog, abre como modal', async () => {
    const { doc } = await newSpecPage({ components: [CommunicationPopup], html: '' });
    // O DOM de teste não tem `showModal`, então os outros casos passam pelo caminho sem suporte.
    const prototype = Object.getPrototypeOf(doc.createElement('dialog'));
    prototype.showModal = jest.fn();

    try {
      const { root, popupView } = await render();
      expect(prototype.showModal).toHaveBeenCalledTimes(1);
      expect(root.querySelector('dialog')).not.toHaveAttribute('open');
      expect(popupView).toHaveBeenCalledTimes(1);
    } finally {
      delete prototype.showModal;
    }
  });

  it('sem suporte a dialog, Esc também fecha', async () => {
    const { root, popupDismiss } = await render();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(popupDismiss).not.toHaveBeenCalled();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(popupDismiss).toHaveBeenCalledTimes(1);
    expect(root.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('emite só popupAction no clique do botão', async () => {
    const { root, popupDismiss, popupAction } = await render();
    root.querySelector('mnt-button').dispatchEvent(new CustomEvent('buttonClick'));
    root.querySelector('dialog').dispatchEvent(new Event('close'));

    expect(popupAction.mock.calls[0][0].detail).toEqual({ url: 'https://yooga.com.br' });
    expect(popupDismiss).not.toHaveBeenCalled();
  });
});
