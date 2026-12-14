import type { ExtendedIconName } from '../icon/icon.types';

export const COMPONENT_PREFIX = 'mnt-toast';

export const toastVariantArray = ['neutral', 'primary', 'critical', 'success', 'warning'] as const;
export type ToastVariant = (typeof toastVariantArray)[number];

export const toastStructureArray = ['default', 'expanded'] as const;
export type ToastStructure = (typeof toastStructureArray)[number];

export const toastElevationArray = ['none', 'low', 'medium', 'high'] as const;
export type ToastElevation = (typeof toastElevationArray)[number];

export const toastPositionArray = ['top-center', 'top-left', 'top-right', 'bottom-center', 'bottom-left', 'bottom-right'] as const;
export type ToastPosition = (typeof toastPositionArray)[number];

export const TOAST_DEFAULT_DURATION = 5000;
export const TOAST_DEFAULT_LIMIT = 5;
export const TOAST_DEFAULT_POSITION: ToastPosition = 'top-center';
export const TOAST_HIDE_ANIMATION_DURATION_MS = 450;

export const toastDefaultIconMap: Record<ToastVariant, ExtendedIconName> = {
  neutral: 'signalingInfoCircle',
  primary: 'signalingInfoCircle',
  success: 'signalingCheckCircle',
  warning: 'signalingWarningTriangle',
  critical: 'signalingWarningCircle',
};

export interface ToastAction {
  label: string;
  onClick?: () => void;
}

export interface ToastOptions {
  id?: string;
  label: string;
  description?: string;
  structure?: ToastStructure;
  variant?: ToastVariant;
  elevation?: ToastElevation;
  icon?: ExtendedIconName | '';
  dismiss?: boolean;
  duration?: number;
  progress?: boolean;
  linkText?: string;
  linkHref?: string;
  actions?: ToastAction[];
  position?: ToastPosition;
}

export interface ToastItem extends ToastOptions {
  id: string;
}

export type ToastInput = string | ToastOptions;

export type ToastOptionsInput = Omit<ToastOptions, 'label'>;

export interface ToastHideDetail {
  id?: string;
  reason: 'dismiss' | 'timeout' | 'action' | 'programmatic';
}
