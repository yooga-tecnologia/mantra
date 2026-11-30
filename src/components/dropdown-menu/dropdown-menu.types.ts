import { ExtendedIconName } from '../icon/icon.types';

export interface DropdownMenuItem {
  value: string;
  label: string;
  icon?: ExtendedIconName;
  color?: 'default' | 'critical';
  disabled?: boolean;
  /** Renders a visual divider before this item */
  separator?: boolean;
}

export type DropdownMenuRawItem = string | DropdownMenuItem;

export interface DropdownMenuSelectPayload {
  value: string;
  label: string;
}

export function normalizeMenuItem(raw: DropdownMenuRawItem): DropdownMenuItem {
  if (typeof raw === 'string') {
    return { value: raw, label: raw };
  }
  return raw;
}

export function parseMenuItems(input: string | DropdownMenuRawItem[]): DropdownMenuItem[] {
  if (Array.isArray(input)) return input.map(normalizeMenuItem);
  if (!input) return [];

  try {
    const raw: DropdownMenuRawItem[] = JSON.parse(input);
    return Array.isArray(raw) ? raw.map(normalizeMenuItem) : [];
  } catch {
    return [];
  }
}
