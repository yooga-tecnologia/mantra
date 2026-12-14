import type { ToastInput, ToastOptions, ToastOptionsInput, ToastVariant } from './toast.types';

interface ToastContainerElement extends HTMLElement {
  show(options: ToastOptions): Promise<string>;
  dismiss(id?: string): Promise<void>;
  dismissAll(): Promise<void>;
  componentOnReady?: () => Promise<unknown>;
}

function normalizeInput(input: ToastInput, variant?: ToastVariant, options?: ToastOptionsInput): ToastOptions {
  const base: ToastOptions = typeof input === 'string' ? { label: input } : input;
  const merged = options ? { ...base, ...options, label: base.label } : base;

  return variant ? { ...merged, variant: merged.variant ?? variant } : merged;
}

async function getContainer(): Promise<ToastContainerElement> {
  if (typeof document === 'undefined') {
    throw new Error('[MANTRA][toast]: document is not available.');
  }

  let container = document.querySelector('mnt-toast-container') as ToastContainerElement | null;

  if (!container) {
    container = document.createElement('mnt-toast-container') as ToastContainerElement;
    document.body.appendChild(container);
  }

  if (typeof container.show !== 'function') {
    await customElements.whenDefined('mnt-toast-container');
    await container.componentOnReady?.();
  }

  return container;
}

async function showToast(input: ToastInput, variant?: ToastVariant, options?: ToastOptionsInput): Promise<string> {
  const container = await getContainer();
  return container.show(normalizeInput(input, variant, options));
}

async function dismissToast(id?: string): Promise<void> {
  const container = document.querySelector('mnt-toast-container') as ToastContainerElement | null;
  if (!container) {
    return;
  }

  if (typeof container.dismiss !== 'function') {
    await customElements.whenDefined('mnt-toast-container');
    await container.componentOnReady?.();
  }

  await container.dismiss(id);
}

async function dismissAllToasts(): Promise<void> {
  const container = document.querySelector('mnt-toast-container') as ToastContainerElement | null;
  if (!container) {
    return;
  }

  if (typeof container.dismissAll !== 'function') {
    await customElements.whenDefined('mnt-toast-container');
    await container.componentOnReady?.();
  }

  await container.dismissAll();
}

export const toast = Object.assign((input: ToastInput, options?: ToastOptionsInput) => showToast(input, undefined, options), {
  success: (input: ToastInput, options?: ToastOptionsInput) => showToast(input, 'success', options),
  error: (input: ToastInput, options?: ToastOptionsInput) => showToast(input, 'critical', options),
  critical: (input: ToastInput, options?: ToastOptionsInput) => showToast(input, 'critical', options),
  warning: (input: ToastInput, options?: ToastOptionsInput) => showToast(input, 'warning', options),
  info: (input: ToastInput, options?: ToastOptionsInput) => showToast(input, 'primary', options),
  neutral: (input: ToastInput, options?: ToastOptionsInput) => showToast(input, 'neutral', options),
  dismiss: dismissToast,
  dismissAll: dismissAllToasts,
});
