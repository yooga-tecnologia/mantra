import type { StoryFn, StoryObj } from '@storybook/html-vite';

import { ICON_OPTIONS } from '../icon/icon.utils';
import {
  toastElevationArray,
  toastPositionArray,
  toastStructureArray,
  toastVariantArray,
  type ToastPosition,
  type ToastVariant,
} from './toast.types';
import { toast } from './toast.service';
import { HTMLString } from 'src/utils/utils';

type Story = StoryObj;

const stackStyle = 'display:flex;flex-direction:column;gap:12px;align-items:flex-start;';
const rowStyle = 'display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;';
const actionsStyle = 'display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 12px;';

const disabledControls = {
  controls: { disable: true },
  actions: { disable: true },
  interactions: { disable: true },
};

export default {
  title: 'Feedback/Toast',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      codePanel: true,
      description: {
        component: `
O componente **mnt-toast** exibe notificações temporárias.

Use \`<mnt-toast>\` de forma declarativa ou a API \`toast()\` junto de \`<mnt-toast-container>\`.

### Uso correto:
1. Registre os custom elements da biblioteca antes de exibir um toast. No Angular, chame \`defineCustomElements(window)\` a partir de \`@yooga-tecnologia/mantra/loader\`.
2. Inclua o CSS do pacote para aplicar o estilo do componente.
3. Importe a API programática por \`import { toast } from '@yooga-tecnologia/mantra'\` ou por \`import { toast } from '@yooga-tecnologia/mantra/toast'\`.
4. Não importe \`toast\` por caminho interno de \`node_modules\`, como \`dist/esm/index.js\`.
5. No uso programático, \`toast()\` reutiliza o primeiro \`mnt-toast-container\` da página. Se não houver container, a API cria um no \`body\`. Um container declarado pela aplicação permanece no DOM depois que os toasts fecham.
6. \`actions\` é propriedade do elemento, não atributo HTML. No uso declarativo, atribua o array depois que o elemento estiver pronto, ou use o slot \`actions\`.
7. Em Angular, declare \`CUSTOM_ELEMENTS_SCHEMA\` no módulo ou no componente standalone que usa as tags \`mnt-*\`.

### Recomendações:
- **Duração:** o padrão é \`5000\` ms. Use \`duration="0"\` para manter o toast visível até o dismiss.
- **Progresso:** a barra só aparece quando \`progress\` está ativo e a duração é maior que zero. O hover e o foco pausam o fechamento automático.
- **Ícone:** omitido, usa o ícone padrão da variante. \`icon=""\` oculta o ícone. Um nome válido substitui o padrão.
- **Dismiss:** o botão de fechar aparece por padrão. Com \`dismiss="false"\`, o toast ainda fecha sozinho quando a duração é maior que zero.
- **Texto longo:** mantenha o título curto no formato \`default\`. Se o título quebrar linha, use \`structure="expanded"\`, com um título curto e o texto complementar em \`description\`, para evitar quebra de layout.
- **Ações:** use a propriedade \`actions\` ou botões no slot \`actions\`. Qualquer ação fecha o toast.
- **Uso programático:** \`toast()\` cria o container quando ele ainda não existe. O limite padrão é 5 toasts empilhados.
- **Opções:** passe as propriedades no objeto ou no segundo argumento. Exemplo: \`toast.success('Salvo', { duration: 8000, progress: true })\`. O mesmo vale para \`toast()\`, \`toast.error()\`, \`toast.warning()\`, \`toast.info()\`, \`toast.neutral()\` e \`toast.critical()\`.
- **Promise retornada:** \`toast()\`, \`toast.success()\` e os demais atalhos devolvem \`Promise<string>\` com o id do toast. O toast aparece sem \`void\` e sem \`await\`. Use \`await\` quando precisar do id, por exemplo para chamar \`toast.dismiss(id)\`. O \`void\` só marca uma Promise disparada sem espera e não trata rejeição.

### Diferenças de variantes:
- **neutral:** informação neutra, sem destaque de status.
- **primary:** informação geral. É a variante padrão e também o destino de \`toast.info()\`.
- **success:** confirmação de uma ação concluída.
- **warning:** atenção. Usa \`role="alert"\`.
- **critical:** erro ou falha. Usa \`role="alert"\` e também é o destino de \`toast.error()\`.
- **default:** mensagem curta, com ícone, título, link opcional e dismiss.
- **expanded:** inclui descrição e/ou ações. Também é ativado quando há \`description\`, \`actions\` ou conteúdo no slot \`actions\`.
- **elevation:** \`none\`, \`low\`, \`medium\` e \`high\`. O padrão é \`medium\`.

### Ações / Eventos:
- **toastShow:** emitido quando o toast é exibido.
- **toastHide:** emitido ao fechar, com \`reason\` igual a \`dismiss\`, \`timeout\`, \`action\` ou \`programmatic\`.
- **toastLinkClick:** emitido ao clicar no link.
- **toastAction:** emitido ao clicar em uma ação definida em \`actions\`.

O fechamento anima a saída em \`450ms\`: o conteúdo reduz opacidade e escala e, em seguida, a altura é recolhida. Com \`prefers-reduced-motion: reduce\`, o toast fecha sem essa animação.
        `,
      },
    },
  },
  argTypes: {
    label: {
      control: 'text',
      description: 'Título exibido no toast. Sem label, o conteúdo vem do slot padrão.',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    description: {
      control: 'text',
      description: 'Texto complementar exibido no formato expanded.',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    structure: {
      control: 'select',
      options: toastStructureArray,
      description: 'Estrutura visual do toast.',
      table: { type: { summary: toastStructureArray.join(' | ') }, defaultValue: { summary: 'default' } },
    },
    variant: {
      control: 'select',
      options: toastVariantArray,
      description: 'Variante de cor e status do toast.',
      table: { type: { summary: toastVariantArray.join(' | ') }, defaultValue: { summary: 'primary' } },
    },
    elevation: {
      control: 'select',
      options: toastElevationArray,
      description: 'Nível de sombra do toast.',
      table: { type: { summary: toastElevationArray.join(' | ') }, defaultValue: { summary: 'medium' } },
    },
    icon: {
      control: 'select',
      options: ['', ...ICON_OPTIONS],
      description: 'Ícone exibido à esquerda do título. Vazio oculta o ícone.',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    dismiss: {
      control: 'boolean',
      description: 'Exibe o botão de fechar.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'true' } },
    },
    duration: {
      control: 'number',
      description: 'Tempo em milissegundos até o fechamento automático. Zero mantém o toast visível.',
      table: { type: { summary: 'number' }, defaultValue: { summary: '5000' } },
    },
    progress: {
      control: 'boolean',
      description: 'Exibe a barra de progresso enquanto o fechamento automático está ativo.',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    linkText: {
      control: 'text',
      description: 'Texto do link ou botão de ação complementar.',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    linkHref: {
      control: 'text',
      description: 'Destino do link. Sem href, o link é renderizado como botão.',
      table: { type: { summary: 'string' }, defaultValue: { summary: 'undefined' } },
    },
    position: {
      control: 'select',
      options: toastPositionArray,
      description: 'Posição usada pelo container no uso programático.',
      table: { type: { summary: toastPositionArray.join(' | ') }, defaultValue: { summary: 'top-center' } },
    },
  },
};

const baseArgs = {
  label: 'Title',
  linkText: 'Link',
  variant: 'primary',
  elevation: 'medium',
  dismiss: true,
  duration: 0,
  progress: false,
  structure: 'default',
};

const ToastTemplate = (args: Record<string, unknown>) => `
  <mnt-toast
    label="${args.label ?? ''}"
    variant="${args.variant ?? 'primary'}"
    elevation="${args.elevation ?? 'medium'}"
    dismiss="${args.dismiss ?? true}"
    duration="${args.duration ?? 0}"
    progress="${args.progress ?? false}"
    structure="${args.structure ?? 'default'}"
    ${args.linkText ? `link-text="${args.linkText}"` : ''}
    ${args.linkHref ? `link-href="${args.linkHref}"` : ''}
    ${args.icon !== undefined && args.icon !== null ? `icon="${args.icon}"` : ''}
    ${args.description ? `description="${args.description}"` : ''}
  ></mnt-toast>
`;

/**
 * Exemplo de toast padrão, sem descrição, links ou ações
 */
export const Default: Story = {
  args: baseArgs,
  render: () => ToastTemplate({ ...baseArgs, linkText: '', linkHref: '' }),
};

/**
 * Exemplo de toast com mensagem extensa.
 *
 * Permite o uso de descrição, ações no slot e ações definidas pela propriedade `actions`.
 */
export const Expanded: Story = {
  parameters: {
    ...disabledControls,
  },
  render: () => {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = stackStyle;
    wrapper.innerHTML = `
      <mnt-toast label="Title" link-text="Link" structure="expanded" description="Lorem Ipsum." duration="0"></mnt-toast>
      <mnt-toast label="Title" link-text="Link" structure="expanded" description="Lorem Ipsum." duration="0">
        <mnt-button slot="actions" label="Label" variant="regular" color="neutral"></mnt-button>
        <mnt-button slot="actions" label="Label" variant="regular" color="neutral"></mnt-button>
      </mnt-toast>
      <mnt-toast label="Title" link-text="Link" structure="expanded" duration="0">
        <mnt-button slot="actions" label="Label" variant="regular" color="neutral"></mnt-button>
        <mnt-button slot="actions" label="Label" variant="regular" color="neutral"></mnt-button>
      </mnt-toast>
      <mnt-toast class="toast-story-actions" label="Ações via propriedade" structure="expanded" description="Botões definidos em actions." duration="0"></mnt-toast>
      <mnt-toast label="Success expanded" variant="success" structure="expanded" description="A alteração foi aplicada." duration="0">
        <mnt-button slot="actions" label="Desfazer" variant="regular" color="neutral"></mnt-button>
        <mnt-button slot="actions" label="Fechar" variant="regular" color="neutral"></mnt-button>
      </mnt-toast>
      <mnt-toast label="Critical expanded" variant="critical" structure="expanded" description="Não foi possível salvar o cupom." duration="0"></mnt-toast>
    `;

    void customElements.whenDefined('mnt-toast').then(async () => {
      const actionsToast = wrapper.querySelector('.toast-story-actions') as (HTMLElement & { actions?: { label: string }[]; componentOnReady?: () => Promise<unknown> }) | null;
      await actionsToast?.componentOnReady?.();
      if (actionsToast) {
        actionsToast.actions = [{ label: 'Desfazer' }, { label: 'Fechar' }];
      }
    });

    return wrapper;
  },
};

const getColorVariants = (variant: ToastVariant) => {
  const variants: HTMLString[] = [];

  variants.push(`<span>${variant}</span>`);
  variants.push(ToastTemplate({ label: variant, variant, structure: 'default', duration: 0 }));
  variants.push(ToastTemplate({ label: variant, variant, structure: 'default', duration: 0, linkText: 'Link' }));
  variants.push(
    ToastTemplate({
      label: variant,
      variant,
      structure: 'expanded',
      description: 'Descrição complementar.',
      duration: 0,
    }),
  );

  return variants.join('');
};

/**
 * Todas as variantes de cores e estruturas.
 */
export const AllVariants: StoryFn = () => {
  const rows: HTMLString[] = ['<span></span>', '<span>default</span>', '<span>default + link</span>', '<span>expanded</span>'];

  toastVariantArray.forEach((variant) => {
    rows.push(getColorVariants(variant));
  });

  return `
<div class="sb-section-box" style="align-items:stretch;overflow-x:auto;width:100%;box-sizing:border-box;">
  <div class="sb-grid-4 sb-grid-row-divider sb-grid-row-title" style="max-width:none;width:max-content;min-width:100%;justify-content:start;">
    ${rows.join('')}
  </div>
</div>
`;
};

AllVariants.parameters = disabledControls;

export const VariantsWithLink: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story: 'Variantes com link em formato de botão, usado quando `linkHref` não é informado.',
      },
    },
  },
  render: () => `
    <div style="${stackStyle}">
      <mnt-toast label="Neutral" link-text="Link" variant="neutral" duration="0"></mnt-toast>
      <mnt-toast label="Primary" link-text="Link" variant="primary" duration="0"></mnt-toast>
      <mnt-toast label="Critical" link-text="Link" variant="critical" duration="0"></mnt-toast>
      <mnt-toast label="Success" link-text="Link" variant="success" duration="0"></mnt-toast>
      <mnt-toast label="Warning" link-text="Link" variant="warning" duration="0"></mnt-toast>
    </div>
  `,
};

export const LinkHref: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story: 'Quando `linkHref` é informado, o link é renderizado como âncora.',
      },
    },
  },
  render: () => `
    <mnt-toast label="Documentação" link-text="Abrir" link-href="#toast-docs" variant="primary" duration="0"></mnt-toast>
  `,
};

export const IconDismissAndSlot: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story: 'Ícone customizado, ícone oculto, dismiss desligado e título pelo slot padrão.',
      },
    },
  },
  render: () => `
    <div style="${stackStyle}">
      <mnt-toast label="Ícone customizado" icon="check" variant="primary" duration="0"></mnt-toast>
      <mnt-toast label="Sem ícone" icon="" variant="primary" duration="0"></mnt-toast>
      <mnt-toast label="Sem dismiss" dismiss="false" variant="success" duration="0"></mnt-toast>
      <mnt-toast label="Sem ícone e sem dismiss" icon="" dismiss="false" variant="neutral" duration="0"></mnt-toast>
      <mnt-toast duration="0">Label via slot</mnt-toast>
    </div>
  `,
};

export const Elevations: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story: 'Os quatro níveis de elevação.',
      },
    },
  },
  render: () => `
    <div style="${rowStyle}">
      <mnt-toast label="Elevation none" elevation="none" duration="0"></mnt-toast>
      <mnt-toast label="Elevation low" elevation="low" duration="0"></mnt-toast>
      <mnt-toast label="Elevation medium" elevation="medium" duration="0"></mnt-toast>
      <mnt-toast label="Elevation high" elevation="high" duration="0"></mnt-toast>
    </div>
  `,
};

export const Progress: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story: 'A barra de progresso acompanha a duração e usa a cor de texto de cada variante.',
      },
    },
  },
  render: () => `
    <div style="${stackStyle}">
      <mnt-toast label="Progress primary" link-text="Link" progress="true" duration="60000"></mnt-toast>
      <mnt-toast label="Progress neutral" variant="neutral" progress="true" duration="60000"></mnt-toast>
      <mnt-toast label="Progress success" variant="success" progress="true" duration="60000"></mnt-toast>
      <mnt-toast label="Progress warning" variant="warning" progress="true" duration="60000"></mnt-toast>
      <mnt-toast label="Progress critical" variant="critical" progress="true" duration="60000"></mnt-toast>
    </div>
  `,
};

export const LongText: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story:
          'Não fazer: título longo no formato default, porque a quebra de linha altera o layout. Quando o título quebrar linha, use `structure="expanded"` com título curto e o texto longo em `description`.',
      },
    },
  },
  render: () => `
    <div style="${stackStyle}">
      <p style="margin:0;font-size:13px;">Não fazer: título longo no formato default.</p>
      <mnt-toast
        label="Texto longo para validar quebra de linha no label do toast quando o conteúdo ultrapassa a largura disponível"
        link-text="Detalhes"
        variant="primary"
        duration="0"
      ></mnt-toast>
      <p style="margin:0;font-size:13px;">Recomendado: título curto e texto longo na descrição, com structure="expanded".</p>
      <mnt-toast
        label="Texto longo"
        structure="expanded"
        description="Descrição longa para validar o espaçamento interno, a tipografia e a quebra de linha do corpo do toast em diferentes larguras de viewport."
        duration="0"
      ></mnt-toast>
    </div>
  `,
};

export const Methods: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story: 'Os métodos `hide()` e `show()` controlam um toast declarativo. `hide()` usa o fechamento programático.',
      },
    },
  },
  render: () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div style="${stackStyle}">
        <mnt-toast class="toast-story-methods" label="Toast com métodos" duration="0"></mnt-toast>
      </div>
      <div style="${actionsStyle}">
        <mnt-button class="toast-story-hide" label="hide()" variant="stroke" color="neutral"></mnt-button>
        <mnt-button class="toast-story-show" label="show()" variant="regular" color="primary"></mnt-button>
        <mnt-button class="toast-story-reopen" label="Reabrir estáticos" variant="regular" color="neutral"></mnt-button>
      </div>
    `;

    const methodsToast = () =>
      wrapper.querySelector('.toast-story-methods') as (HTMLElement & { hide: () => Promise<void>; show: () => Promise<void> }) | null;

    wrapper.querySelector('.toast-story-hide')?.addEventListener('buttonClick', () => {
      void methodsToast()?.hide();
    });
    wrapper.querySelector('.toast-story-show')?.addEventListener('buttonClick', () => {
      void methodsToast()?.show();
    });
    wrapper.querySelector('.toast-story-reopen')?.addEventListener('buttonClick', () => {
      void methodsToast()?.show();
    });

    return wrapper;
  },
};

const bindToastButton = (wrapper: HTMLElement, selector: string, handler: () => void) => {
  wrapper.querySelector(selector)?.addEventListener('buttonClick', handler);
};

export const Programmatic: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story:
          'A API `toast()` cobre variantes, estrutura, progresso, persistência, empilhamento, limite, substituição por id e dismiss. A chamada devolve o id em uma Promise, e o toast aparece sem `void` e sem `await`.',
      },
    },
  },
  render: () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <mnt-toast-container class="toast-story-container" position="top-center"></mnt-toast-container>
      <div style="${actionsStyle}">
        <mnt-button class="toast-api-default" label="toast()" variant="regular" color="primary"></mnt-button>
        <mnt-button class="toast-api-string" label="toast(string)" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-info" label="toast.info()" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-success" label="toast.success()" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-error" label="toast.error()" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-critical" label="toast.critical()" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-warning" label="toast.warning()" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-neutral" label="toast.neutral()" variant="regular" color="neutral"></mnt-button>
      </div>
      <div style="${actionsStyle}">
        <mnt-button class="toast-api-link" label="Com link" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-expanded" label="Expanded + ações" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-progress" label="Com progresso" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-no-dismiss" label="Sem dismiss" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-no-icon" label="Sem ícone" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-persistent" label="Persistente (duration 0)" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-timeout" label="Timeout 2s" variant="regular" color="neutral"></mnt-button>
      </div>
      <div style="${actionsStyle}">
        <mnt-button class="toast-api-stack" label="Empilhar" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-limit" label="Limite (6 toasts)" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-replace" label="Mesmo id" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-unstacked" label="stacked=false" variant="regular" color="neutral"></mnt-button>
        <mnt-button class="toast-api-dismiss-id" label="dismiss(id)" variant="stroke" color="neutral"></mnt-button>
        <mnt-button class="toast-api-dismiss-all" label="dismissAll()" variant="stroke" color="neutral"></mnt-button>
      </div>
    `;

    let lastToastId: string | undefined;

    bindToastButton(wrapper, '.toast-api-default', () => {
      void toast({ label: 'Title', linkText: 'Link', duration: 5000, progress: true }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-string', () => {
      void toast('Mensagem em string').then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-info', () => {
      void toast.info('Informação').then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-success', () => {
      void toast
        .success({
          label: 'Salvo',
          structure: 'expanded',
          description: 'A alteração foi aplicada.',
          actions: [{ label: 'Desfazer' }, { label: 'Fechar' }],
        })
        .then((id) => {
          lastToastId = id;
        });
    });
    bindToastButton(wrapper, '.toast-api-error', () => {
      void toast.error({ label: 'Falhou', description: 'Tente novamente.' }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-critical', () => {
      void toast.critical('Erro crítico').then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-warning', () => {
      void toast.warning('Atenção').then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-neutral', () => {
      void toast.neutral('Neutro').then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-link', () => {
      void toast({ label: 'Com link', linkText: 'Abrir', linkHref: '#toast-docs', duration: 0 }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-expanded', () => {
      void toast({
        label: 'Pedido atualizado',
        structure: 'expanded',
        description: 'Os itens foram sincronizados.',
        duration: 0,
        actions: [{ label: 'Ver' }, { label: 'Fechar' }],
      }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-progress', () => {
      void toast({ label: 'Processando', progress: true, duration: 8000 }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-no-dismiss', () => {
      void toast({ label: 'Fecha sozinho', dismiss: false, duration: 3000 }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-no-icon', () => {
      void toast({ label: 'Sem ícone', icon: '', duration: 0 }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-persistent', () => {
      void toast({ label: 'Fica até dismiss', duration: 0 }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-timeout', () => {
      void toast({ label: 'Some em 2s', duration: 2000, progress: true }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-stack', () => {
      void toast({ label: `Aviso ${Date.now()}`, variant: 'warning', progress: true, duration: 8000 }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-limit', () => {
      void (async () => {
        const container = wrapper.querySelector('.toast-story-container') as HTMLElement & {
          stacked: boolean;
          dismissAll: () => Promise<void>;
        };
        container.stacked = true;
        await toast.dismissAll();
        for (let index = 1; index <= 6; index += 1) {
          lastToastId = await toast({ label: `Limite ${index}`, duration: 0 });
        }
      })();
    });
    bindToastButton(wrapper, '.toast-api-replace', () => {
      void toast({ id: 'toast-fixed', label: `Mesmo id ${Date.now()}`, duration: 0 }).then((id) => {
        lastToastId = id;
      });
    });
    bindToastButton(wrapper, '.toast-api-unstacked', () => {
      void (async () => {
        const container = wrapper.querySelector('.toast-story-container') as HTMLElement & { stacked: boolean };
        container.stacked = false;
        lastToastId = await toast({ label: `Único ${Date.now()}`, duration: 0 });
        container.stacked = true;
      })();
    });
    bindToastButton(wrapper, '.toast-api-dismiss-id', () => {
      if (lastToastId) {
        void toast.dismiss(lastToastId);
      }
    });
    bindToastButton(wrapper, '.toast-api-dismiss-all', () => {
      void toast.dismissAll();
    });

    return wrapper;
  },
};

export const Positions: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story: 'O container aceita `top-center`, `top-left`, `top-right`, `bottom-center`, `bottom-left` e `bottom-right`.',
      },
    },
  },
  render: () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <mnt-toast-container position="top-center"></mnt-toast-container>
      <div style="${actionsStyle}">
        ${toastPositionArray
          .map((position) => `<mnt-button class="toast-api-position" data-position="${position}" label="${position}" variant="stroke" color="neutral"></mnt-button>`)
          .join('')}
        <mnt-button class="toast-api-position-clear" label="dismissAll()" variant="stroke" color="neutral"></mnt-button>
      </div>
    `;

    wrapper.querySelectorAll<HTMLElement>('.toast-api-position').forEach((button) => {
      button.addEventListener('buttonClick', () => {
        const position = button.dataset.position as ToastPosition;
        void toast({ label: position, position, duration: 0 });
      });
    });
    bindToastButton(wrapper, '.toast-api-position-clear', () => {
      void toast.dismissAll();
    });

    return wrapper;
  },
};

const angularUsageExample = `import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { toast } from '@yooga-tecnologia/mantra';

@Component({
  selector: 'app-toast-demo',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <mnt-button label="Salvar" (buttonClick)="save()"></mnt-button>
    <mnt-toast-container position="top-center"></mnt-toast-container>
  \`,
})
export class ToastDemoComponent {
  async save(): Promise<void> {
    await toast.success('Salvo', {
      description: 'A alteração foi aplicada.',
      duration: 8000,
      progress: true,
      actions: [{ label: 'Desfazer' }, { label: 'Fechar' }],
    });
  }
}`;

/**
 * Exemplo de uso em aplicação Angular.
 */
export const Angular: Story = {
  parameters: {
    ...disabledControls,
    docs: {
      description: {
        story:
          'Registre os custom elements uma vez, importe `toast` de `@yooga-tecnologia/mantra` e use `CUSTOM_ELEMENTS_SCHEMA` no componente Angular. `toast.success()` pode ser chamado sem `void`. Use `await` apenas quando precisar do id retornado.',
      },
      source: {
        code: angularUsageExample,
      },
    },
  },
  render: () => {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = stackStyle;
    const code = document.createElement('pre');
    code.style.cssText = 'margin:0;padding:12px;overflow:auto;background:#282a36;color:#f8f8f2;border-radius:8px;font-size:12px;line-height:1.5;';
    code.textContent = angularUsageExample;
    wrapper.appendChild(code);
    return wrapper;
  },
};
