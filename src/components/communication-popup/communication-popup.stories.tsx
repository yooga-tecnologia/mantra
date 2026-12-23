import type { StoryObj } from '@storybook/html-vite';

import type { CommunicationPopupProps } from './communication-popup.types';

type Story = StoryObj<CommunicationPopupProps>;

export default {
  title: 'Feedback/CommunicationPopup',
  parameters: {
    docs: {
      description: {
        component: `
O componente \`mnt-communication-popup\` exibe uma comunicação da Central de Comunicações a partir de blocos JSON.

## Recomendações
- Nos produtos, use o widget \`@yooga-tecnologia/mantra/communications\`, que busca a comunicação e registra as interações
- Use o componente direto só para pré-visualizar os blocos
- Remova o elemento da página ao receber \`popupDismiss\` ou \`popupAction\`
        `,
      },
    },
  },
  argTypes: {
    template: {
      control: 'text',
      description: 'Template da comunicação. O MVP tem um layout só',
      table: { type: { summary: 'string' } },
    },
    blocks: {
      control: 'object',
      description: 'Blocos JSON: text, list, quote, image e button',
      table: { type: { summary: 'CommunicationBlock[]' } },
    },
  },
  render: (args: CommunicationPopupProps) => {
    const container = document.createElement('div');
    const button = document.createElement('mnt-button');

    button.setAttribute('label', 'Abrir comunicação');
    button.addEventListener('buttonClick', () => {
      const popup = Object.assign(document.createElement('mnt-communication-popup'), args);
      popup.addEventListener('popupDismiss', () => popup.remove());
      popup.addEventListener('popupAction', () => popup.remove());
      container.appendChild(popup);
    });
    container.appendChild(button);

    return container;
  },
};

export const Default: Story = {
  args: {
    template: 'popup',
    blocks: [
      { type: 'text', variant: 'title', text: 'Chegou o novo painel de pedidos' },
      { type: 'text', text: 'Agora você acompanha tudo em uma tela só.' },
      { type: 'list', items: ['Pedidos em tempo real', 'Filtro por canal'] },
      { type: 'quote', text: 'Economizo uma hora por dia.', author: 'Ana, Pizzaria Sol' },
      { type: 'image', url: new URL('../../../docs/assets/mantra-logo-default.png', import.meta.url).href, alt: 'Logo do Mantra' },
      { type: 'button', label: 'Conhecer agora', url: 'https://yooga.com.br' },
    ],
  },
};
