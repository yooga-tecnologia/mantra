import { Component, Event, EventEmitter, Host, Prop, h } from '@stencil/core';

import { isExternalUrl, isInternalPath, isRenderableBlock } from '../../communications/contract';
import type { CommunicationBlock } from '../../communications/contract';
import { setComponentClass } from '../../utils/utils';
import { linkUrl, renderHtml } from './render-html';
import type { CommunicationPopupActionDetail, CommunicationPopupProps } from './communication-popup.types';

const popupClass = (element?: string) => setComponentClass('communication-popup', element);

@Component({
  tag: 'mnt-communication-popup',
  styleUrl: 'communication-popup.scss',
  shadow: false,
})
export class CommunicationPopup {
  /** Template da comunicação. O MVP tem um layout só: o nome vira `data-template` e um template desconhecido usa o mesmo layout. */
  @Prop() template: CommunicationPopupProps['template'] = '';
  /** Blocos JSON. Bloco desconhecido ou malformado é ignorado. */
  @Prop() blocks: CommunicationPopupProps['blocks'] = [];

  /** O pop-up foi exibido. */
  @Event() popupView: EventEmitter<void>;
  /** O usuário fechou sem clicar em um botão do conteúdo. */
  @Event() popupDismiss: EventEmitter<void>;
  /** O usuário clicou em um bloco de botão ou em um link do HTML. */
  @Event() popupAction: EventEmitter<CommunicationPopupActionDetail>;

  private dialog?: HTMLDialogElement;
  private closed = false;

  componentDidLoad() {
    // Removido antes de carregar: `showModal` falharia e o `view` contaria algo que ninguém viu.
    if (!this.dialog?.isConnected) return;

    // WebView sem suporte a <dialog> cai no atributo `open`, com o posicionamento do CSS e o Esc tratado aqui.
    if (this.dialog.showModal) this.dialog.showModal();
    else {
      this.dialog.setAttribute('open', '');
      document.addEventListener('keydown', this.handleEscape);
    }

    this.popupView.emit();
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this.handleEscape);
  }

  /** `close()` dispara o evento nativo `close`, então a trava garante um único desfecho: clique ou dispensa. */
  private finish(emit: () => void) {
    if (this.closed) return;
    this.closed = true;

    if (this.dialog?.close) this.dialog.close();
    else this.dialog?.removeAttribute('open');

    emit();
  }

  private handleDismiss = () => this.finish(() => this.popupDismiss.emit());

  private handleEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') this.handleDismiss();
  };

  /** O link do HTML segue o caminho do botão: conta o clique, fecha o pop-up e quem navega é o app. */
  private handleHtmlLink = (event: Event) => {
    const url = linkUrl(event);
    if (isExternalUrl(url) || isInternalPath(url)) this.finish(() => this.popupAction.emit({ url }));
  };

  private handleHtmlKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter') this.handleHtmlLink(event);
  };

  private renderBlock(block: CommunicationBlock) {
    switch (block.type) {
      case 'text':
        return block.variant === 'title' ? <h2 class={popupClass('title')}>{block.text}</h2> : <p class={popupClass('text')}>{block.text}</p>;
      case 'list':
        return (
          <ul class={popupClass('list')}>
            {block.items.map((item) => (
              <li>{item}</li>
            ))}
          </ul>
        );
      case 'quote':
        return (
          <blockquote class={popupClass('quote')}>
            <p>{block.text}</p>
            {block.author && <footer>{block.author}</footer>}
          </blockquote>
        );
      case 'image':
        return (
          <img
            class={popupClass('image')}
            src={block.url}
            alt={block.alt ?? ''}
          />
        );
      case 'button':
        return (
          <mnt-button
            class={popupClass('button')}
            label={block.label}
            variant="emphasis"
            color="primary"
            fullWidth={true}
            onButtonClick={() => this.finish(() => this.popupAction.emit({ url: block.url ?? undefined }))}
          ></mnt-button>
        );
      case 'html':
        return (
          <div class={popupClass('html')}>
            <div
              ref={(element) => element && renderHtml(element, block.html)}
              onClick={this.handleHtmlLink}
              onKeyDown={this.handleHtmlKey}
            ></div>
          </div>
        );
    }
  }

  render() {
    return (
      <Host>
        <dialog
          class={popupClass()}
          aria-label="Comunicação da Yooga"
          data-template={this.template}
          ref={(element) => (this.dialog = element as HTMLDialogElement)}
          onClose={this.handleDismiss}
        >
          <button
            type="button"
            class={popupClass('close')}
            aria-label="Fechar"
            onClick={this.handleDismiss}
          >
            <mnt-icon
              icon="close"
              size={20}
            ></mnt-icon>
          </button>
          <div class={popupClass('content')}>{(this.blocks ?? []).filter(isRenderableBlock).map((block) => this.renderBlock(block))}</div>
        </dialog>
      </Host>
    );
  }
}
