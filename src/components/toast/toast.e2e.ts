import { newE2EPage } from '@stencil/core/testing';

describe('mnt-toast e2e', () => {
  it('SHOULD dismiss the toast when the close button is clicked', async () => {
    const page = await newE2EPage();
    await page.setContent(`<mnt-toast label="Title" duration="0"></mnt-toast>`);

    const dismiss = await page.find('mnt-toast >>> .mnt-toast__dismiss, mnt-toast .mnt-toast__dismiss');
    await dismiss.click();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await page.waitForChanges();

    const toast = await page.find('mnt-toast');
    expect(await toast.getProperty('open')).toBe(false);
  });

  it('SHOULD show a toast from the container API', async () => {
    const page = await newE2EPage();
    await page.setContent(`<mnt-toast-container></mnt-toast-container>`);

    await page.$eval('mnt-toast-container', async (element: HTMLElement & { show: (options: { label: string; duration: number }) => Promise<string> }) => {
      await element.show({ label: 'Programatico', duration: 0 });
    });
    await page.waitForChanges();

    const label = await page.find('mnt-toast .mnt-toast__label');
    expect(label.textContent).toBe('Programatico');
  });
});
