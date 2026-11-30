import type { Meta, StoryObj } from '@storybook/html-vite';

import type { TabItemGroupProps } from './tab-item-group.types';

type Story = StoryObj;

// ── Sample datasets ──────────────────────────────────────────────────────────

const BASIC_TABS = JSON.stringify([
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'finalizados', label: 'Finalizados' },
  { id: 'cancelados', label: 'Cancelados' },
  { id: 'agendados', label: 'Agendados' },
]);

const WITH_DISABLED_TAB = JSON.stringify([
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'finalizados', label: 'Finalizados' },
  { id: 'cancelados', label: 'Cancelados', disabled: true },
  { id: 'agendados', label: 'Agendados' },
]);

const WITH_ICONS_TABS = JSON.stringify([
  { id: 'pedidos', label: 'Pedidos', icon: 'starOutline' },
  { id: 'finalizados', label: 'Finalizados', icon: 'doubleCheck' },
  { id: 'cancelados', label: 'Cancelados', icon: 'closeCircle' },
]);

const VERTICAL_TABS = JSON.stringify([
  { id: 'resumo', label: 'Resumo' },
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'clientes', label: 'Clientes' },
  { id: 'relatorios', label: 'Relatórios', disabled: true },
]);

// ── Template ─────────────────────────────────────────────────────────────────

const GroupTemplate = (props: Partial<TabItemGroupProps> & { tabs: string; selectedId?: string }) =>
  `<mnt-tab-item-group
    tabs='${props.tabs}'
    ${props.selectedId ? `selected-id="${props.selectedId}"` : ''}
    ${props.orientation ? `orientation="${props.orientation}"` : ''}
    ${props.fullWidth ? 'full-width' : ''}
  ></mnt-tab-item-group>`;

// ── Meta ─────────────────────────────────────────────────────────────────────

const meta: Meta = {
  title: 'Navigation/Tabs/TabItemGroup',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      codePanel: true,
      description: {
        component: `
O \`mnt-tab-item-group\` agrupa e gerencia a navegação entre abas, controlando o estado de seleção internamente.
É o componente recomendado para uso em vez de instanciar \`mnt-tab-item\` manualmente.

**Props:**
- \`tabs\` *(obrigatório)*: array de abas (JSON string ou array direto). Cada item aceita \`id\`, \`label\`, \`icon?\`, \`disabled?\`
- \`selected-id\`: aba pré-selecionada. Se omitido, seleciona a primeira aba não desabilitada
- \`orientation\`: \`horizontal\` (padrão) ou \`vertical\`
- \`full-width\`: divide o container em seções iguais, uma por aba

**Responsividade:** quando as abas não cabem na largura disponível, o grupo rola horizontalmente sem alargar a página.

**Evento:**
- \`tabChange\`: emite o \`id\` da aba clicada sempre que a seleção muda
        `,
      },
    },
  },
  argTypes: {
    tabs: { control: 'text', description: 'JSON com as abas. Cada item: `{ id, label, icon?, disabled? }`.' },
    selectedId: { control: 'text', description: 'ID da aba pré-selecionada.' },
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'Orientação do grupo de abas.',
    },
    fullWidth: { control: 'boolean', description: 'Divide o container em seções iguais, uma por aba.' },
  },
};

export default meta;

/** Grupo básico com 4 abas horizontais. A primeira aba é selecionada por padrão. */
export const Default: Story = {
  args: { tabs: BASIC_TABS },
  render: (props) => GroupTemplate(props as Partial<TabItemGroupProps> & { tabs: string; selectedId?: string }),
};

/** Aba pré-selecionada via `selected-id`. */
export const WithPreselectedTab: Story = {
  args: { tabs: BASIC_TABS, selectedId: 'finalizados' },
  render: (props) => GroupTemplate(props as Partial<TabItemGroupProps> & { tabs: string; selectedId?: string }),
};

/** Uma das abas está desabilitada — não pode ser selecionada. */
export const WithDisabledTab: Story = {
  args: { tabs: WITH_DISABLED_TAB },
  render: (props) => GroupTemplate(props as Partial<TabItemGroupProps> & { tabs: string; selectedId?: string }),
};

/**
 * Abas com ícone — o layout interno de cada aba muda para coluna (ícone acima do label).
 */
export const WithIcons: Story = {
  args: { tabs: WITH_ICONS_TABS },
  render: (props) => GroupTemplate(props as Partial<TabItemGroupProps> & { tabs: string; selectedId?: string }),
};

/** Com `full-width`, as abas dividem a largura do container em seções iguais. */
export const FullWidth: Story = {
  args: { tabs: BASIC_TABS, fullWidth: true },
  render: (props) => GroupTemplate(props as Partial<TabItemGroupProps> & { tabs: string; selectedId?: string }),
};

/**
 * Com mais abas do que cabem na largura, o grupo rola horizontalmente e a primeira aba ganha recuo de 52px.
 * Reduza a largura do canvas para ver o comportamento.
 */
export const Scrollable: Story = {
  args: {
    tabs: JSON.stringify(
      ['Pedidos', 'Finalizados', 'Cancelados', 'Agendados', 'Em preparo', 'Entregues', 'Devolvidos', 'Arquivados'].map((label) => ({
        id: label.toLowerCase().replace(/\s/g, '-'),
        label,
      })),
    ),
  },
  render: (props) => GroupTemplate(props as Partial<TabItemGroupProps> & { tabs: string; selectedId?: string }),
  decorators: [(story) => `<div style="max-width: 360px; border: 1px dashed #E5E7E8;">${story()}</div>`],
};

/**
 * Orientação vertical — ideal para menus laterais.
 * As abas são empilhadas em coluna.
 */
export const Vertical: Story = {
  args: { tabs: VERTICAL_TABS, orientation: 'vertical' },
  render: (props) => `
    <div style="display: flex; gap: 24px;">
      <mnt-tab-item-group
        tabs='${props.tabs}'
        orientation="vertical"
      ></mnt-tab-item-group>
      <div style="flex: 1; padding: 16px; border: 1px solid #E5E7E8; border-radius: 6px; font-size: 14px; color: #818A8F;">
        Conteúdo da aba selecionada
      </div>
    </div>
  `,
};

/**
 * Demonstra o evento `tabChange` via JavaScript.
 * Abra o Console do navegador e clique nas abas para ver o evento.
 */
export const WithEventListener: Story = {
  // Scripts inserted via innerHTML never run, so the listener must be attached here.
  render: () => {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'display: flex; flex-direction: column; gap: 16px;';
    wrapper.innerHTML = `
      <mnt-tab-item-group tabs='${BASIC_TABS}'></mnt-tab-item-group>
      <p style="font-size: 14px; color: #4B5053; margin: 0;">
        Aba ativa: <strong>pedidos</strong>
      </p>
    `;

    const activeTabLabel = wrapper.querySelector('strong');
    wrapper.querySelector('mnt-tab-item-group')?.addEventListener('tabChange', (event: Event) => {
      const tabId = (event as CustomEvent<string>).detail;
      console.log('tabChange:', tabId);
      if (activeTabLabel) activeTabLabel.textContent = tabId;
    });

    return wrapper;
  },
  parameters: {
    controls: { disable: true },
    docs: {
      source: {
        code: `<mnt-tab-item-group id="my-tabs" tabs='${BASIC_TABS}'></mnt-tab-item-group>

<script>
  const tabs = document.querySelector('#my-tabs');

  tabs.addEventListener('tabChange', (event) => {
    console.log('Aba ativa:', event.detail);
  });
</script>`,
      },
    },
  },
};
