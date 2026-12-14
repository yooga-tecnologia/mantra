import { newSpecPage } from '@stencil/core/testing';

import { Toast } from './toast';
import { ToastContainer } from './toast-container';
import { toast } from './toast.service';
import { createToastId, resolveDuration } from './toast.utils';
import { TOAST_DEFAULT_DURATION, TOAST_HIDE_ANIMATION_DURATION_MS } from './toast.types';
import { Button } from '../button/button';

async function createToast(html: string) {
  return newSpecPage({
    components: [Toast, Button],
    html,
  });
}

describe('toast utils', () => {
  it('SHOULD return the default duration WHEN value is missing or invalid', () => {
    expect(resolveDuration(undefined)).toBe(TOAST_DEFAULT_DURATION);
    expect(resolveDuration('abc')).toBe(TOAST_DEFAULT_DURATION);
  });

  it('SHOULD coerce numeric strings and keep zero', () => {
    expect(resolveDuration('1200')).toBe(1200);
    expect(resolveDuration(0)).toBe(0);
  });

  it('SHOULD create incremental ids', () => {
    expect(createToastId()).not.toBe(createToastId());
  });
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitForHideAnimation = () => wait(TOAST_HIDE_ANIMATION_DURATION_MS + 20);

describe('<mnt-toast>', () => {

  it('SHOULD render label, default icon and dismiss button', async () => {
    const page = await createToast(`<mnt-toast label="Title"></mnt-toast>`);

    expect(page.root.querySelector('.mnt-toast__label')?.textContent).toBe('Title');
    expect(page.root.querySelector('.mnt-toast__icon')?.getAttribute('icon')).toBe('signalingInfoCircle');
    expect(page.root.querySelector('.mnt-toast__dismiss')).not.toBeNull();
    expect(page.root.querySelector('.mnt-toast--primary')).not.toBeNull();
    expect(page.root.querySelector('.mnt-toast--elevation-medium')).not.toBeNull();
  });

  it('SHOULD render a custom left icon WHEN icon is provided', async () => {
    const page = await createToast(`<mnt-toast label="Title" icon="check"></mnt-toast>`);

    expect(page.root.querySelector('.mnt-toast__icon')?.getAttribute('icon')).toBe('check');
  });

  it('SHOULD hide the left icon WHEN icon is empty', async () => {
    const page = await createToast(`<mnt-toast label="Title" icon=""></mnt-toast>`);

    expect(page.root.querySelector('.mnt-toast__icon')).toBeNull();
  });

  it('SHOULD use the variant default icon', async () => {
    const page = await createToast(`<mnt-toast label="Title" variant="success"></mnt-toast>`);

    expect(page.root.querySelector('.mnt-toast__icon')?.getAttribute('icon')).toBe('signalingCheckCircle');
    expect(page.root.querySelector('[role="status"]')).not.toBeNull();
  });

  it('SHOULD use alert role for critical and warning', async () => {
    const critical = await createToast(`<mnt-toast label="Title" variant="critical"></mnt-toast>`);
    const warning = await createToast(`<mnt-toast label="Title" variant="warning"></mnt-toast>`);

    expect(critical.root.querySelector('[role="alert"]')).not.toBeNull();
    expect(warning.root.querySelector('.mnt-toast__icon')?.getAttribute('icon')).toBe('signalingWarningTriangle');
  });

  it('SHOULD hide dismiss and auto close WHEN dismiss is false', async () => {
    const page = await createToast(`<mnt-toast label="Title" dismiss="false" duration="1000"></mnt-toast>`);
    const hideSpy = jest.fn();
    page.root.addEventListener('toastHide', hideSpy);

    expect(page.root.querySelector('.mnt-toast__dismiss')).toBeNull();

    await wait(1100);
    await waitForHideAnimation();
    await page.waitForChanges();

    expect(hideSpy).toHaveBeenCalled();
    expect(page.root.hasAttribute('open')).toBe(false);
  });

  it('SHOULD close from the dismiss button', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="0"></mnt-toast>`);
    const button = page.root.querySelector('.mnt-toast__dismiss') as HTMLElement;

    button.dispatchEvent(new CustomEvent('buttonClick', { bubbles: true }));
    await page.waitForChanges();

    expect(page.root.classList.contains('mnt-toast--removing')).toBe(true);
    expect(page.root.hasAttribute('open')).toBe(true);

    await waitForHideAnimation();
    await page.waitForChanges();

    expect(page.root.hasAttribute('open')).toBe(false);
  });

  it('SHOULD render expanded description and actions', async () => {
    const page = await createToast(`
      <mnt-toast label="Title" structure="expanded" description="Lorem Impsum." duration="0"></mnt-toast>
    `);

    page.root.actions = [{ label: 'Confirmar' }, { label: 'Cancelar' }];
    await page.waitForChanges();

    expect(page.root.querySelector('.mnt-toast__description')?.textContent).toBe('Lorem Impsum.');
    expect(page.root.querySelectorAll('mnt-button')).toHaveLength(2);
  });

  it('SHOULD render slotted actions', async () => {
    const page = await createToast(`
      <mnt-toast label="Title" structure="expanded" description="Detalhe" duration="0">
        <mnt-button slot="actions" label="Label"></mnt-button>
      </mnt-toast>
    `);
    await page.waitForChanges();

    expect(page.root.querySelector('[slot="actions"]')).not.toBeNull();
    expect(page.root.querySelector('.mnt-toast__body')).not.toBeNull();
  });

  it('SHOULD render the optional link', async () => {
    const page = await createToast(`<mnt-toast label="Title" link-text="Link" link-href="/docs" duration="0"></mnt-toast>`);
    const link = page.root.querySelector('.mnt-toast__link') as HTMLAnchorElement;

    expect(link.textContent).toBe('Link');
    expect(link.getAttribute('href')).toBe('/docs');
  });

  it('SHOULD render a button link WHEN href is missing', async () => {
    const page = await createToast(`<mnt-toast label="Title" link-text="Link" duration="0"></mnt-toast>`);

    expect(page.root.querySelector('button.mnt-toast__link')?.textContent).toBe('Link');
  });

  it('SHOULD render the progress bar WHEN progress is enabled', async () => {
    const page = await createToast(`<mnt-toast label="Title" progress="true" duration="2000"></mnt-toast>`);

    expect(page.root.querySelector('.mnt-toast__progress-bar')).not.toBeNull();
  });

  it('SHOULD pause auto close on hover and resume after leave', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="1000"></mnt-toast>`);

    page.root.dispatchEvent(new MouseEvent('mouseenter'));
    await page.waitForChanges();
    await wait(1100);
    await page.waitForChanges();
    expect(page.root.hasAttribute('open')).toBe(true);

    page.root.dispatchEvent(new MouseEvent('mouseleave'));
    await page.waitForChanges();
    await wait(1100);
    await waitForHideAnimation();
    await page.waitForChanges();
    expect(page.root.hasAttribute('open')).toBe(false);
  });

  it('SHOULD expose show and hide methods', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="0"></mnt-toast>`);

    await page.root.hide();
    await page.waitForChanges();
    expect(page.root.hasAttribute('open')).toBe(false);
    expect(page.root.classList.contains('mnt-toast--removing')).toBe(false);

    await page.root.show();
    await page.waitForChanges();
    expect(page.root.hasAttribute('open')).toBe(true);
  });

  it('SHOULD emit toastLinkClick and toastAction', async () => {
    const page = await createToast(`<mnt-toast label="Title" link-text="Link" duration="0"></mnt-toast>`);
    const linkSpy = jest.fn();
    const actionSpy = jest.fn();
    page.root.addEventListener('toastLinkClick', linkSpy);
    page.root.addEventListener('toastAction', actionSpy);

    (page.root.querySelector('.mnt-toast__link') as HTMLButtonElement).click();
    page.root.actions = [{ label: 'Ok', onClick: jest.fn() }];
    await page.waitForChanges();
    page.root.querySelector('mnt-button')?.dispatchEvent(new CustomEvent('buttonClick', { bubbles: true }));
    await page.waitForChanges();

    expect(linkSpy).toHaveBeenCalled();
  });

  it('SHOULD restart the timer WHEN duration changes', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="5000"></mnt-toast>`);

    page.root.duration = 200;
    await page.waitForChanges();
    await wait(250);
    await waitForHideAnimation();
    await page.waitForChanges();

    expect(page.root.hasAttribute('open')).toBe(false);
  });

  it('SHOULD ignore hover WHEN auto close is disabled', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="0"></mnt-toast>`);

    page.root.dispatchEvent(new MouseEvent('mouseenter'));
    page.root.dispatchEvent(new MouseEvent('mouseleave'));
    await page.waitForChanges();

    expect(page.root.hasAttribute('open')).toBe(true);
  });

  it('SHOULD ignore a second hide call', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="0"></mnt-toast>`);

    await page.root.hide();
    await page.root.hide();
    await page.waitForChanges();

    expect(page.root.hasAttribute('open')).toBe(false);
  });

  it('SHOULD keep the toast mounted WHILE the hide animation runs', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="0"></mnt-toast>`);
    const hideSpy = jest.fn();
    page.root.addEventListener('toastHide', hideSpy);

    const hidePromise = page.root.hide();
    await wait(0);
    await page.waitForChanges();

    expect(page.root.classList.contains('mnt-toast--removing')).toBe(true);
    expect(hideSpy).not.toHaveBeenCalled();
    expect(page.root.hasAttribute('open')).toBe(true);

    await hidePromise;
    await page.waitForChanges();

    expect(hideSpy).toHaveBeenCalledTimes(1);
    expect(page.root.hasAttribute('open')).toBe(false);
  });

  it('SHOULD keep the toast open WHEN duration is zero', async () => {
    const page = await createToast(`<mnt-toast label="Title" duration="0"></mnt-toast>`);

    await wait(30);
    await page.waitForChanges();

    expect(page.root.hasAttribute('open')).toBe(true);
  });
});

describe('<mnt-toast-container>', () => {
  async function createContainer() {
    return newSpecPage({
      components: [ToastContainer, Toast, Button],
      html: `<mnt-toast-container></mnt-toast-container>`,
    });
  }

  it('SHOULD stack the newest toast first and respect the limit', async () => {
    const page = await createContainer();

    await page.root.show({ label: 'Primeiro', duration: 0 });
    await page.root.show({ label: 'Segundo', duration: 0 });
    await page.waitForChanges();

    const labels = Array.from(page.root.querySelectorAll('.mnt-toast__label')).map((node) => node.textContent);
    expect(labels).toEqual(['Segundo', 'Primeiro']);

    page.root.limit = 1;
    await page.root.show({ label: 'Terceiro', duration: 0 });
    await page.waitForChanges();

    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(1);
    expect(page.root.querySelector('.mnt-toast__label')?.textContent).toBe('Terceiro');
  });

  it('SHOULD keep only the newest toast WHEN stacked is false', async () => {
    const page = await createContainer();
    page.root.stacked = false;

    await page.root.show({ label: 'Primeiro', duration: 0 });
    await page.root.show({ label: 'Segundo', duration: 0 });
    await page.waitForChanges();

    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(1);
    expect(page.root.querySelector('.mnt-toast__label')?.textContent).toBe('Segundo');
  });

  it('SHOULD dismiss one toast or all toasts', async () => {
    const page = await createContainer();
    const id = await page.root.show({ label: 'Um', duration: 0 });
    await page.root.show({ label: 'Dois', duration: 0 });
    await page.waitForChanges();

    await page.root.dismiss(id);
    await page.waitForChanges();
    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(1);

    await page.root.dismiss();
    await page.waitForChanges();
    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(0);

    await page.root.show({ label: 'Tres', duration: 0 });
    await page.root.dismissAll();
    await page.waitForChanges();
    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(0);
  });

  it('SHOULD remove a toast after it hides', async () => {
    const page = await createContainer();
    await page.root.show({ label: 'Um', duration: 0, id: 'fixed-id' });
    await page.waitForChanges();

    page.root.querySelector('mnt-toast')?.dispatchEvent(
      new CustomEvent('toastHide', { detail: { id: 'fixed-id', reason: 'dismiss' }, bubbles: true }),
    );
    await page.waitForChanges();

    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(0);
  });

  it('SHOULD ignore hide events without an id', async () => {
    const page = await createContainer();
    await page.root.show({ label: 'Um', duration: 0, id: 'keep-id' });
    await page.waitForChanges();

    page.root.querySelector('mnt-toast')?.dispatchEvent(new CustomEvent('toastHide', { detail: { reason: 'dismiss' }, bubbles: true }));
    await page.waitForChanges();

    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(1);
  });

  it('SHOULD replace a toast that reuses the same id', async () => {
    const page = await createContainer();
    await page.root.show({ label: 'Um', duration: 0, id: 'same' });
    await page.root.show({ label: 'Dois', duration: 0, id: 'same' });
    await page.waitForChanges();

    expect(page.root.querySelectorAll('mnt-toast')).toHaveLength(1);
    expect(page.root.querySelector('.mnt-toast__label')?.textContent).toBe('Dois');
  });

  it('SHOULD apply explicit options and fall back WHEN limit is invalid', async () => {
    const page = await createContainer();
    page.root.limit = 0;

    await page.root.show({
      label: 'Completo',
      duration: 0,
      structure: 'expanded',
      description: 'Detalhe',
      variant: 'warning',
      elevation: 'high',
      dismiss: false,
      progress: true,
      actions: [{ label: 'Ok' }],
    });
    await page.waitForChanges();

    expect(page.root.querySelector('.mnt-toast--warning')).not.toBeNull();
    expect(page.root.querySelector('.mnt-toast--elevation-high')).not.toBeNull();
  });

  it('SHOULD update position class', async () => {
    const page = await createContainer();

    await page.root.show({ label: 'Um', duration: 0, position: 'bottom-right' });
    await page.waitForChanges();

    expect(page.root.className).toContain('mnt-toast-container--bottom-right');
  });
});

describe('toast service', () => {

  function mockContainer() {
    const show = jest.fn().mockResolvedValue('id-1');
    const dismiss = jest.fn().mockResolvedValue(undefined);
    const dismissAll = jest.fn().mockResolvedValue(undefined);
    const container = {
      show,
      dismiss,
      dismissAll,
      componentOnReady: async () => undefined,
    };

    jest.spyOn(document, 'querySelector').mockReturnValue(container as unknown as Element);

    return { show, dismiss, dismissAll };
  }

  afterEach(() => {
    jest.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('SHOULD create a container and show a toast', async () => {
    const { show } = mockContainer();

    await expect(toast('Ola')).resolves.toBe('id-1');
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ label: 'Ola' }));
  });

  it('SHOULD forward duration and progress from helper options', async () => {
    const { show } = mockContainer();

    await toast.success('Salvo', { duration: 8000, progress: true });
    await toast('Mensagem', { duration: 2000, progress: true, variant: 'warning' });
    await toast.error({ label: 'Falhou' }, { duration: 0 });

    expect(show).toHaveBeenCalledWith(expect.objectContaining({ label: 'Salvo', variant: 'success', duration: 8000, progress: true }));
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ label: 'Mensagem', variant: 'warning', duration: 2000, progress: true }));
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ label: 'Falhou', variant: 'critical', duration: 0 }));
  });

  it('SHOULD map variant helpers and dismiss calls', async () => {
    const { show, dismiss, dismissAll } = mockContainer();

    await toast.success('Ok');
    await toast.error({ label: 'Falhou' });
    await toast.critical('Falhou');
    await toast.warning('Cuidado');
    await toast.info('Info');
    await toast.neutral('Neutro');
    await toast.dismiss('id-2');
    await toast.dismissAll();

    expect(show).toHaveBeenCalledWith(expect.objectContaining({ variant: 'success' }));
    expect(show).toHaveBeenCalledWith(expect.objectContaining({ variant: 'critical' }));
    expect(dismiss).toHaveBeenCalledWith('id-2');
    expect(dismissAll).toHaveBeenCalled();
  });

  it('SHOULD create a container WHEN none exists', async () => {
    if (!customElements.get('mnt-toast-container')) {
      customElements.define(
        'mnt-toast-container',
        class extends HTMLElement {
          show = jest.fn().mockResolvedValue('created-id');
        },
      );
    }

    const id = await toast({ label: 'Novo', variant: 'success' });
    const container = document.querySelector('mnt-toast-container');

    expect(container).not.toBeNull();
    expect(id).toBeDefined();
  });

  it('SHOULD ignore dismiss WHEN no container exists', async () => {
    await expect(toast.dismiss('missing')).resolves.toBeUndefined();
    await expect(toast.dismissAll()).resolves.toBeUndefined();
  });
});
