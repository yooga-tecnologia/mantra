import { TOAST_DEFAULT_DURATION } from './toast.types';

let toastSequence = 0;

export function createToastId(): string {
  toastSequence += 1;
  return `mnt-toast-${toastSequence}`;
}

export function resolveDuration(duration: number | string | undefined): number {
  if (duration === undefined || duration === null || duration === '') {
    return TOAST_DEFAULT_DURATION;
  }

  const value = Number(duration);
  return Number.isFinite(value) ? value : TOAST_DEFAULT_DURATION;
}
