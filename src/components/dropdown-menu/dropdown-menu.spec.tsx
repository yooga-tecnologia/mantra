import { newSpecPage } from '@stencil/core/testing';

import { Button } from '../button/button';
import { DropdownMenu } from './dropdown-menu';

const ITEMS = JSON.stringify([
  { value: 'edit', label: 'Editar' },
  { value: 'archive', label: 'Arquivar', disabled: true },
]);

async function openMenu() {
  const page = await newSpecPage({
    components: [DropdownMenu],
    html: `<mnt-dropdown-menu items='${ITEMS}'><button slot="trigger">Ações</button></mnt-dropdown-menu>`,
  });
  (page.root.querySelector('.mnt-dropdown-menu-trigger-anchor') as HTMLElement).click();
  await page.waitForChanges();

  const getItem = (value: string) => {
    const index = JSON.parse(ITEMS).findIndex((item: { value: string }) => item.value === value);
    return page.body.querySelector(`.mnt-dropdown-menu-item[data-index="${index}"]`) as HTMLElement;
  };
  const isOpen = () => !!page.body.querySelector('.mnt-dropdown-menu-list');

  return { page, getItem, isOpen };
}

describe('mnt-dropdown-menu', () => {
  describe('Keyboard navigation', () => {
    const NAV_ITEMS = JSON.stringify([
      { value: 'edit', label: 'Editar' },
      { value: 'archive', label: 'Arquivar', disabled: true },
      { value: 'delete', label: 'Excluir' },
    ]);

    async function setup() {
      const page = await newSpecPage({
        components: [DropdownMenu],
        html: `<mnt-dropdown-menu items='${NAV_ITEMS}'><span slot="trigger">Ações</span></mnt-dropdown-menu>`,
      });
      const anchor = page.root.querySelector('.mnt-dropdown-menu-trigger-anchor') as HTMLElement;
      const focusedTargets: EventTarget[] = [];
      page.body.addEventListener('focus', (e) => focusedTargets.push(e.target));
      const lastFocused = () => focusedTargets[focusedTargets.length - 1] as HTMLElement | undefined;
      const press = async (target: HTMLElement, key: string) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        target.dispatchEvent(event);
        await page.waitForChanges();
        return event;
      };
      const isOpen = () => !!page.body.querySelector('.mnt-dropdown-menu-list');
      return { page, anchor, lastFocused, press, isOpen };
    }

    const labelOf = (el?: HTMLElement) => el?.querySelector('.mnt-dropdown-menu-item-label')?.textContent;

    it('SHOULD make items focusable programmatically but not tabbable', async () => {
      const { page, anchor, press } = await setup();
      await press(anchor, 'ArrowDown');

      const items = Array.from(page.body.querySelectorAll('.mnt-dropdown-menu-item'));
      expect(items.every((item) => item.getAttribute('tabindex') === '-1')).toBe(true);
    });

    it('SHOULD open and focus the first enabled item with ArrowDown on the trigger', async () => {
      const { anchor, press, isOpen, lastFocused } = await setup();

      await press(anchor, 'ArrowDown');

      expect(isOpen()).toBe(true);
      expect(labelOf(lastFocused())).toBe('Editar');
    });

    it('SHOULD keep the same item elements while navigating with the arrows', async () => {
      const { page, anchor, press, lastFocused } = await setup();
      await press(anchor, 'ArrowDown');
      const firstItem = page.body.querySelector('.mnt-dropdown-menu-item[data-index="0"]');

      await press(lastFocused()!, 'ArrowDown');

      expect(page.body.querySelector('.mnt-dropdown-menu-item[data-index="0"]')).toBe(firstItem);
      expect(labelOf(lastFocused())).toBe('Excluir');
    });

    it('SHOULD open and focus the last enabled item with ArrowUp on the trigger', async () => {
      const { anchor, press, lastFocused } = await setup();

      await press(anchor, 'ArrowUp');

      expect(labelOf(lastFocused())).toBe('Excluir');
    });

    it('SHOULD move focus between items skipping disabled ones', async () => {
      const { anchor, press, lastFocused } = await setup();
      await press(anchor, 'ArrowDown');

      await press(lastFocused(), 'ArrowDown');
      expect(labelOf(lastFocused())).toBe('Excluir');

      await press(lastFocused(), 'ArrowUp');
      expect(labelOf(lastFocused())).toBe('Editar');
    });

    it('SHOULD move focus into the menu with ArrowDown after opening with a click', async () => {
      const { page, anchor, press, lastFocused } = await setup();
      anchor.click();
      await page.waitForChanges();

      await press(anchor, 'ArrowDown');

      expect(labelOf(lastFocused())).toBe('Editar');
    });

    it('SHOULD close and return focus to the trigger with Escape', async () => {
      const { anchor, press, isOpen, lastFocused } = await setup();
      await press(anchor, 'ArrowDown');

      await press(lastFocused(), 'Escape');

      expect(isOpen()).toBe(false);
      expect(lastFocused()).toBe(anchor);
    });

    it('SHOULD select the focused item with Enter and return focus to the trigger', async () => {
      const { page, anchor, press, isOpen, lastFocused } = await setup();
      const spy = jest.fn();
      page.root.addEventListener('menuSelect', spy);
      await press(anchor, 'ArrowDown');
      await press(lastFocused(), 'ArrowDown');

      await press(lastFocused(), 'Enter');

      expect(spy.mock.calls[0][0].detail).toEqual({ value: 'delete', label: 'Excluir' });
      expect(isOpen()).toBe(false);
      expect(lastFocused()).toBe(anchor);
    });

    it('SHOULD close and hand focus back to the trigger on Tab without blocking the default action', async () => {
      const { anchor, press, isOpen, lastFocused } = await setup();
      await press(anchor, 'ArrowDown');

      const event = await press(lastFocused(), 'Tab');

      expect(isOpen()).toBe(false);
      expect(lastFocused()).toBe(anchor);
      expect(event.defaultPrevented).toBe(false);
    });

    it('SHOULD NOT set aria-activedescendant on the trigger', async () => {
      const { anchor, press } = await setup();
      await press(anchor, 'ArrowDown');

      expect(anchor.hasAttribute('aria-activedescendant')).toBe(false);
    });
  });

  describe('Trigger focus target', () => {
    async function setup(trigger: string, components: unknown[] = [DropdownMenu]) {
      const page = await newSpecPage({
        components,
        html: `<mnt-dropdown-menu label="Ações" items='${ITEMS}'>${trigger}</mnt-dropdown-menu>`,
      });
      const anchor = page.root.querySelector('.mnt-dropdown-menu-trigger-anchor') as HTMLElement;
      const focusedTargets: EventTarget[] = [];
      page.body.addEventListener('focus', (e) => focusedTargets.push(e.target));
      const press = async (target: HTMLElement, key: string) => {
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        await page.waitForChanges();
      };
      const lastFocused = () => focusedTargets[focusedTargets.length - 1] as HTMLElement | undefined;
      return { page, anchor, press, lastFocused };
    }

    it('SHOULD make the wrapper the focusable trigger when the slotted content is not focusable', async () => {
      const { anchor } = await setup('<span slot="trigger">Ações</span>');

      expect(anchor.getAttribute('tabindex')).toBe('0');
      expect(anchor.getAttribute('role')).toBe('button');
      expect(anchor.getAttribute('aria-haspopup')).toBe('menu');
    });

    it('SHOULD NOT make the wrapper focusable when the slotted trigger is already focusable', async () => {
      const { anchor } = await setup('<button slot="trigger">Ações</button>');

      expect(anchor.hasAttribute('tabindex')).toBe(false);
      expect(anchor.hasAttribute('role')).toBe(false);
      expect(anchor.hasAttribute('aria-haspopup')).toBe(false);
    });

    it('SHOULD expose the menu state on the slotted focusable trigger', async () => {
      const { page, anchor } = await setup('<button slot="trigger">Ações</button>');
      const button = page.root.querySelector('button[slot="trigger"]') as HTMLElement;

      expect(button.getAttribute('aria-haspopup')).toBe('menu');
      expect(button.getAttribute('aria-expanded')).toBe('false');

      anchor.click();
      await page.waitForChanges();

      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(button.getAttribute('aria-controls')).toBe(page.body.querySelector('.mnt-dropdown-menu-list')!.id);
    });

    it('SHOULD return focus to the slotted focusable trigger on Escape', async () => {
      const { page, press, lastFocused } = await setup('<button slot="trigger">Ações</button>');
      const button = page.root.querySelector('button[slot="trigger"]') as HTMLElement;

      await press(button, 'ArrowDown');
      await press(lastFocused()!, 'Escape');

      expect(lastFocused()).toBe(button);
    });

    it('SHOULD expose the menu state on the inner button of the default mnt-button trigger', async () => {
      const { page, anchor } = await setup('', [DropdownMenu, Button]);
      const button = page.root.querySelector('mnt-button button') as HTMLElement;

      expect(button.getAttribute('aria-haspopup')).toBe('menu');
      expect(anchor.hasAttribute('aria-haspopup')).toBe(false);
    });
  });

  describe('Disabled items', () => {
    it('SHOULD NOT emit menuSelect nor close the menu when a disabled item is clicked', async () => {
      const { page, getItem, isOpen } = await openMenu();
      const spy = jest.fn();
      page.root.addEventListener('menuSelect', spy);

      getItem('archive').click();
      await page.waitForChanges();

      expect(spy).not.toHaveBeenCalled();
      expect(isOpen()).toBe(true);
    });

    it('SHOULD prevent the default action and stop the click from propagating', async () => {
      const { page, getItem } = await openMenu();
      const documentSpy = jest.fn();
      page.doc.addEventListener('click', documentSpy);

      const event = new MouseEvent('click', { bubbles: true, cancelable: true });
      getItem('archive').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
      expect(documentSpy).not.toHaveBeenCalled();
    });

    it('SHOULD block clicks on elements inside a disabled item (e.g. the label)', async () => {
      const { page, getItem } = await openMenu();
      const documentSpy = jest.fn();
      page.doc.addEventListener('click', documentSpy);

      (getItem('archive').querySelector('.mnt-dropdown-menu-item-label') as HTMLElement).click();

      expect(documentSpy).not.toHaveBeenCalled();
    });

    it('SHOULD still emit menuSelect and close the menu when an enabled item is clicked', async () => {
      const { page, getItem, isOpen } = await openMenu();
      const spy = jest.fn();
      page.root.addEventListener('menuSelect', spy);

      getItem('edit').click();
      await page.waitForChanges();

      expect(spy.mock.calls[0][0].detail).toEqual({ value: 'edit', label: 'Editar' });
      expect(isOpen()).toBe(false);
    });
  });
});
