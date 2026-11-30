import type { StoryObj } from '@storybook/html-vite';

import { buttonColorVariantsArray, buttonSizeVariantsArray, buttonStateVariantsArray, buttonStyleArray } from '../button/button.types';
import { ICON_OPTIONS } from '../icon/icon.utils';
import type { DropdownMenuRawItem } from './dropdown-menu.types';

type Story = StoryObj;

interface DropdownMenuArgs {
  items?: DropdownMenuRawItem[];
  label?: string;
  iconLeft?: string;
  iconRight?: string;
  color?: string;
  variant?: string;
  size?: string;
  state?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  closeOnOutsideClick?: boolean;
  selectedValue?: string;
}

const BASIC_ITEMS: DropdownMenuRawItem[] = [
  { value: 'edit', label: 'Editar' },
  { value: 'duplicate', label: 'Duplicar' },
  { value: 'print', label: 'Imprimir' },
  { value: 'delete', label: 'Excluir' },
];

const ICON_ITEMS: DropdownMenuRawItem[] = [
  { value: 'edit', label: 'Editar', icon: 'pencil' },
  { value: 'duplicate', label: 'Duplicar', icon: 'copy' },
  { value: 'download', label: 'Baixar', icon: 'downloadSimple' },
  { value: 'print', label: 'Imprimir', icon: 'printer' },
];

const MENU_CUSTOMIZATION_ITEMS: DropdownMenuRawItem[] = [
  { value: 'edit', label: 'Editar', icon: 'pencil' },
  { value: 'duplicate', label: 'Duplicar', icon: 'copy', disabled: true },
  { value: 'print', label: 'Imprimir', icon: 'printer' },
  { value: 'delete', label: 'Excluir', icon: 'trash', color: 'critical', separator: true },
];

const STATUS_ITEMS: DropdownMenuRawItem[] = [
  { value: 'active', label: 'Ativo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'closed', label: 'Encerrado' },
];

const toKebabCase = (key: string) => key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);

const attributeOf = (key: string, value: unknown): string | null => {
  if (value === undefined || value === null || value === '' || value === false) return null;
  if (value === true) return toKebabCase(key);
  if (key === 'items') return `items='${JSON.stringify(value)}'`;
  return `${toKebabCase(key)}="${value}"`;
};

/** Writes only the attributes that were set, so the code panel shows a clean usage example. */
const DropdownMenuTemplate = (args: DropdownMenuArgs, extraAttributes: string[] = []): string => {
  const attributes = [...extraAttributes, ...Object.entries(args).map(([key, value]) => attributeOf(key, value))].filter(Boolean);
  return `<mnt-dropdown-menu\n  ${attributes.join('\n  ')}\n></mnt-dropdown-menu>`;
};

const STATIC_STORY_PARAMETERS = {
  controls: { disable: true },
  actions: { disable: true },
  interactions: { disable: true },
};

export default {
  title: 'Navigation/DropdownMenu',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      codePanel: true,
      description: {
        component: `
O componente \`mnt-dropdown-menu\` exibe um menu de ações aberto a partir de um botão.

Diferente do \`mnt-options-list\`, ele **não é um campo de formulário**: cada item dispara o evento \`menuSelect\` com \`{ value, label }\`.

### O que é renderizado
- **Trigger:**
  - Um \`mnt-button\` configurado pelas props do componente, ou qualquer conteúdo passado em \`slot="trigger"\`.
  - Fica dentro de \`mnt-dropdown-menu-trigger-anchor\`, que serve de referência para posicionar o menu.
- **Menu:**
  - inserido no fim do \`body\` com \`position: fixed\`, para não ser cortado por containers com \`overflow\`.
  - Abre abaixo do trigger, ou acima quando não há espaço suficiente no body.

### Funcionamento
- O menu fecha ao selecionar um item, ao rolar a página, ao redimensionar a janela e ao clicar fora (\`close-on-outside-click\`).
- Itens desabilitados não disparam \`menuSelect\` e não fecham o menu.
- \`selected-value\` marca um item com ✓. O consumidor atualiza a prop após o \`menuSelect\` para persistir a seleção.

### Formato de \`items\`
JSON (atributo) ou array (propriedade). Cada item aceita:
- \`value\` e \`label\` *(obrigatórios)*
- \`icon\`: ícone à esquerda do label
- \`color\`: \`default\` | \`critical\`
- \`disabled\`: bloqueia a seleção
- \`separator\`: exibe um divisor antes do item

Uma string simples vira \`{ value, label }\` com o mesmo texto.

### Acessibilidade
Segue o padrão WAI-ARIA *menu button*:
- Enter, Espaço e ArrowDown no trigger abrem o menu focando o primeiro item; ArrowUp abre focando o último.
- ArrowUp e ArrowDown movem o foco entre os itens, pulando os desabilitados.
- Enter seleciona o item focado; Esc e Tab fecham o menu e devolvem o foco ao trigger.
- Roles: \`menu\` na lista e \`menuitemradio\` com \`aria-checked\` nos itens.
`,
      },
    },
  },
  argTypes: {
    items: {
      control: 'object',
      description: 'Itens do menu. Aceita JSON (atributo) ou array (propriedade). Veja o formato na descrição acima.',
      table: {
        type: { summary: 'string | DropdownMenuRawItem[]' },
        defaultValue: { summary: '[]' },
      },
    },
    label: {
      control: 'text',
      description: 'Texto do botão trigger.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: 'undefined' },
      },
    },
    iconLeft: {
      control: 'select',
      options: ICON_OPTIONS,
      description: 'Ícone à esquerda do label do trigger. Veja todas as opções no [Icon Component](../icon).',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: 'undefined' },
      },
    },
    iconRight: {
      control: 'select',
      options: ICON_OPTIONS,
      description: 'Ícone à direita do label do trigger. Quando não definido, exibe o caret.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: 'caret-down' },
      },
    },
    color: {
      control: 'select',
      options: buttonColorVariantsArray,
      description: 'Variante de cor do trigger (repassada ao `mnt-button`).',
      table: {
        type: { summary: buttonColorVariantsArray.join(' | ') },
        defaultValue: { summary: 'neutral' },
      },
    },
    variant: {
      control: 'select',
      options: buttonStyleArray,
      description: 'Variante de estilo do trigger (repassada ao `mnt-button`).',
      table: {
        type: { summary: buttonStyleArray.join(' | ') },
        defaultValue: { summary: 'stroke' },
      },
    },
    size: {
      control: 'select',
      options: buttonSizeVariantsArray,
      description: 'Tamanho do trigger (repassado ao `mnt-button`).',
      table: {
        type: { summary: buttonSizeVariantsArray.join(' | ') },
        defaultValue: { summary: 'medium' },
      },
    },
    state: {
      control: 'select',
      options: buttonStateVariantsArray,
      description: 'Estado visual do trigger (repassado ao `mnt-button`).',
      table: {
        type: { summary: buttonStateVariantsArray.join(' | ') },
        defaultValue: { summary: 'default' },
      },
    },
    disabled: {
      control: 'boolean',
      description: 'Desabilita o trigger; o menu não abre.',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    fullWidth: {
      control: 'boolean',
      description: 'O trigger ocupa 100% da largura do container, e o menu acompanha essa largura.',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' },
      },
    },
    closeOnOutsideClick: {
      control: 'boolean',
      description: 'Fecha o menu ao clicar fora dele.',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'true' },
      },
    },
    selectedValue: {
      control: 'text',
      description: 'Valor do item selecionado, que é exibido com ✓ e destaque.',
      table: {
        type: { summary: 'string' },
        defaultValue: { summary: 'undefined' },
      },
    },
    menuSelect: {
      control: false,
      description: 'Emitido ao selecionar um item habilitado (clique ou Enter).',
      table: {
        category: 'events',
        type: { summary: 'CustomEvent<{ value: string; label: string }>' },
      },
    },
    trigger: {
      control: false,
      description: 'Substitui o `mnt-button` por um trigger customizado. O consumidor é responsável pelo visual.',
      table: {
        category: 'slots',
        type: { summary: 'HTMLElement' },
      },
    },
  },
};

/**
 * Uso básico: informe o `label` do trigger e os `items`, e escute o evento `menuSelect` para executar a ação escolhida.
 * Use os controles abaixo para testar as propriedades.
 */
export const Overview: Story = {
  args: {
    label: 'Ações',
    items: BASIC_ITEMS,
  },
  // Scripts inserted via innerHTML never run, so the listener must be attached here.
  render: (args) => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `${DropdownMenuTemplate(args)}
<p>Última ação: <strong data-last-action>nenhuma</strong></p>`;

    const lastAction = wrapper.querySelector('[data-last-action]');
    wrapper.querySelector('mnt-dropdown-menu')?.addEventListener('menuSelect', (event: Event) => {
      if (lastAction) lastAction.textContent = (event as CustomEvent<{ label: string }>).detail.label;
    });

    return wrapper;
  },
  parameters: {
    docs: {
      source: {
        transform: (_: string, { args }: { args: DropdownMenuArgs }) => `${DropdownMenuTemplate(args, ['id="actions-menu"'])}

<script>
  document.querySelector('#actions-menu').addEventListener('menuSelect', (event) => {
    console.log(event.detail.value, event.detail.label);
  });
</script>`,
      },
    },
  },
};

const DEFAULT_TRIGGER_USAGES = [
  DropdownMenuTemplate({ label: 'Ações', variant: 'emphasis', color: 'primary', size: 'small', items: BASIC_ITEMS }),
  DropdownMenuTemplate({ label: 'Desabilitado', disabled: true, items: BASIC_ITEMS }),
  DropdownMenuTemplate({ label: 'Largura total', fullWidth: true, items: BASIC_ITEMS }),
];

const CUSTOM_TRIGGER_USAGES = [
  `<mnt-dropdown-menu items='${JSON.stringify(BASIC_ITEMS)}'>
  <button slot="trigger" type="button">Ações</button>
</mnt-dropdown-menu>`,
  `<mnt-dropdown-menu items='${JSON.stringify(ICON_ITEMS)}'>
  <mnt-button-icon slot="trigger" icon="menu"></mnt-button-icon>
</mnt-dropdown-menu>`,
];

/**
 * O trigger padrão é um `mnt-button`, portanto as props `variant`, `color`, `size`, `state`, `icon-left`, `icon-right`, `disabled` e `full-width`
 * são repassadas a ele.
 *
 * Para todas as opções de estilo, cor e tamanho, veja a documentação do [Button](?path=/docs/components-button-button--docs).
 */
export const DefaultTrigger: Story = {
  render: () => `<div class="sb-grid-3">
  ${DEFAULT_TRIGGER_USAGES.slice(0, 2).join('')}
  <div style="width: 240px">${DEFAULT_TRIGGER_USAGES[2]}</div>
</div>`,
  parameters: {
    ...STATIC_STORY_PARAMETERS,
    docs: { source: { code: DEFAULT_TRIGGER_USAGES.join('\n\n') } },
  },
};

/**
 * Para usar outro elemento como trigger, passe-o em `slot="trigger"`.
 *
 * É possível usar qualquer elemento HTML, ou outro componente desta biblioteca.
 *
 * Quando o elemento do slot já é focável (`<button>`, `mnt-button-icon`...), ele recebe o foco e os atributos
 * `aria-haspopup`, `aria-expanded` e `aria-controls`. Quando não é (um `<span>`, por exemplo), o próprio wrapper do trigger
 * se torna focável (`role="button"`, `tabindex="0"`).
 */
export const TriggerCustomization: Story = {
  render: () => `<div class="sb-grid-3">${CUSTOM_TRIGGER_USAGES.join('')}</div>`,
  parameters: {
    ...STATIC_STORY_PARAMETERS,
    docs: { source: { code: CUSTOM_TRIGGER_USAGES.join('\n\n') } },
  },
};

/**
 * Cada item pode receber `color: 'critical'` para ações destrutivas, `separator` para criar um divisor antes dele e `disabled` para bloquear a seleção.
 *
 * Com `selected-value`, o item correspondente exibe ✓. Para persistir a seleção, atualize a prop no `menuSelect` (veja o exemplo "Item selecionado").
 */
export const MenuCustomization: Story = {
  render: () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `<div class="sb-grid-3">
  <div>
    <h4>Cores, separador e itens desabilitados</h4>
    ${DropdownMenuTemplate({ label: 'Ações', items: MENU_CUSTOMIZATION_ITEMS })}
  </div>
  <div>
    <h4>Item selecionado</h4>
    ${DropdownMenuTemplate({ label: 'Status', selectedValue: 'active', items: STATUS_ITEMS }, ['data-persist-selection'])}
  </div>
</div>`;

    const statusMenu = wrapper.querySelector('[data-persist-selection]');
    statusMenu?.addEventListener('menuSelect', (event: Event) => {
      statusMenu.setAttribute('selected-value', (event as CustomEvent<{ value: string }>).detail.value);
    });

    return wrapper;
  },
  parameters: {
    ...STATIC_STORY_PARAMETERS,
    docs: {
      source: {
        code: `${DropdownMenuTemplate({ label: 'Ações', items: MENU_CUSTOMIZATION_ITEMS })}

${DropdownMenuTemplate({ label: 'Status', selectedValue: 'active', items: STATUS_ITEMS }, ['id="status-menu"'])}

<script>
  const statusMenu = document.querySelector('#status-menu');

  statusMenu.addEventListener('menuSelect', (event) => {
    statusMenu.setAttribute('selected-value', event.detail.value);
  });
</script>`,
      },
    },
  },
};

const ICON_USAGES = [
  DropdownMenuTemplate({ label: 'Ícones nos itens', items: ICON_ITEMS }),
  DropdownMenuTemplate({ label: 'Configurações', iconLeft: 'gear', items: ICON_ITEMS }),
  DropdownMenuTemplate({ label: 'Filtrar', iconRight: 'filter', items: ICON_ITEMS }),
];

/**
 * Ícones podem ser usados nos itens (campo `icon`) e no trigger:
 * - `icon-left` adiciona um ícone antes do label e mantém o caret à direita;
 * - `icon-right` substitui o caret.
 *
 * Veja todas as opções no [Icon Component](../icon).
 */
export const Icons: Story = {
  render: () => `<div class="sb-grid-3">${ICON_USAGES.join('')}</div>`,
  parameters: {
    ...STATIC_STORY_PARAMETERS,
    docs: { source: { code: ICON_USAGES.join('\n\n') } },
  },
};
