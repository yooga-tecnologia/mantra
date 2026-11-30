import { newE2EPage } from '@stencil/core/testing';

const MANY_TABS = JSON.stringify(
  ['Pedidos', 'Finalizados', 'Cancelados', 'Agendados', 'Em preparo', 'Entregues'].map((label, index) => ({
    id: `tab-${index}`,
    label,
  })),
);

const FEW_TABS = JSON.stringify([
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'finalizados', label: 'Finalizados' },
  { id: 'cancelados', label: 'Cancelados' },
]);

const MOBILE_VIEWPORT = { width: 320, height: 640 };
const DESKTOP_VIEWPORT = { width: 1024, height: 640 };
const SCROLLABLE_OFFSET = 52;

async function renderInViewport(content: string, viewport = MOBILE_VIEWPORT) {
  const page = await newE2EPage();
  await page.setViewport(viewport);
  await page.setContent(`<style>body { margin: 0; }</style>${content}`);
  await page.waitForChanges();
  return page;
}

function getFirstTabOffset() {
  const host = document.querySelector('mnt-tab-item-group');
  const firstTab = host.querySelector('.mnt-tab-item');
  return firstTab.getBoundingClientRect().left - host.getBoundingClientRect().left;
}

describe('<mnt-tab-item-group> responsive behavior', () => {
  it.each([
    ['as a direct child of body', `<mnt-tab-item-group tabs='${MANY_TABS}'></mnt-tab-item-group>`],
    ['inside a flex row', `<div style="display: flex"><mnt-tab-item-group tabs='${MANY_TABS}'></mnt-tab-item-group></div>`],
    ['with full-width', `<mnt-tab-item-group full-width tabs='${MANY_TABS}'></mnt-tab-item-group>`],
  ])('SHOULD NOT widen the page beyond the viewport WHEN rendered %s', async (_, content) => {
    const page = await renderInViewport(content);

    const pageScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

    expect(pageScrollWidth).toBeLessThanOrEqual(MOBILE_VIEWPORT.width);
  });

  it('SHOULD scroll the tabs horizontally inside the component WHEN they do not fit', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group tabs='${MANY_TABS}'></mnt-tab-item-group>`);

    const host = await page.evaluate(() => {
      const element = document.querySelector('mnt-tab-item-group');
      return {
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
        overflowX: getComputedStyle(element).overflowX,
      };
    });

    expect(host.overflowX).toBe('auto');
    expect(host.clientWidth).toBe(MOBILE_VIEWPORT.width);
    expect(host.scrollWidth).toBeGreaterThan(host.clientWidth);
  });

  it('SHOULD extend the divider along all tabs WHEN scrolling', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group tabs='${MANY_TABS}'></mnt-tab-item-group>`);

    const widths = await page.evaluate(() => ({
      host: document.querySelector('mnt-tab-item-group').scrollWidth,
      container: document.querySelector('.mnt-tab-item-group-horizontal').getBoundingClientRect().width,
    }));

    expect(widths.container).toBe(widths.host);
  });

  it('SHOULD NOT overflow vertically WHEN a tab is selected', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group tabs='${MANY_TABS}'></mnt-tab-item-group>`);

    const host = await page.evaluate(() => {
      const element = document.querySelector('mnt-tab-item-group');
      return { clientHeight: element.clientHeight, scrollHeight: element.scrollHeight };
    });

    expect(host.scrollHeight).toBe(host.clientHeight);
  });
});

describe('<mnt-tab-item-group> scrollable offset', () => {
  it('SHOULD offset the first tab by 52px WHEN tabs do not fit', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group tabs='${MANY_TABS}'></mnt-tab-item-group>`);

    expect(await page.evaluate(getFirstTabOffset)).toBe(SCROLLABLE_OFFSET);
  });

  it('SHOULD NOT offset the first tab WHEN tabs fit', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group tabs='${FEW_TABS}'></mnt-tab-item-group>`, DESKTOP_VIEWPORT);

    expect(await page.evaluate(getFirstTabOffset)).toBe(0);
  });

  it('SHOULD remove the offset WHEN the viewport grows enough to fit the tabs', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group tabs='${MANY_TABS}'></mnt-tab-item-group>`);

    await page.setViewport(DESKTOP_VIEWPORT);
    await page.waitForFunction(() => document.querySelector('.mnt-tab-item').getBoundingClientRect().left === 0);

    expect(await page.evaluate(getFirstTabOffset)).toBe(0);
  });
});

describe('<mnt-tab-item-group full-width>', () => {
  it('SHOULD divide the container into equal sections WHEN tabs fit', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group full-width tabs='${FEW_TABS}'></mnt-tab-item-group>`, DESKTOP_VIEWPORT);

    const layout = await page.evaluate(() => {
      const container = document.querySelector('.mnt-tab-item-group-horizontal');
      const tabs = Array.from(container.querySelectorAll('.mnt-tab-item'));
      return {
        containerRight: container.getBoundingClientRect().right,
        lastTabRight: tabs[tabs.length - 1].getBoundingClientRect().right,
        tabWidths: tabs.map((tab) => Math.round(tab.getBoundingClientRect().width)),
      };
    });

    expect(new Set(layout.tabWidths).size).toBe(1);
    expect(layout.lastTabRight).toBeCloseTo(layout.containerRight, 0);
  });

  it('SHOULD keep tabs sized by their labels WHEN full-width is not set', async () => {
    const page = await renderInViewport(`<mnt-tab-item-group tabs='${FEW_TABS}'></mnt-tab-item-group>`, DESKTOP_VIEWPORT);

    const tabWidths = await page.evaluate(() => Array.from(document.querySelectorAll('.mnt-tab-item')).map((tab) => Math.round(tab.getBoundingClientRect().width)));

    expect(new Set(tabWidths).size).toBeGreaterThan(1);
  });
});
