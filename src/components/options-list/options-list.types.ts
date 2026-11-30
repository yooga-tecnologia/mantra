import { FormFieldBaseProps } from '../../shared/form-field/form-field.types';

export type OptionsListRawItem = string | { value: string; label: string } | Record<string, string>;

export interface OptionsListItem {
  value: string;
  label: string;
}

export interface OptionsListChangeDetail {
  value: string;
  label: string;
}

export type OptionsListSelectPayload = OptionsListChangeDetail | null;

export interface OptionsListProps extends FormFieldBaseProps {
  /** Accepts a JSON string OR a direct array (e.g. Angular property binding). */
  items?: string | OptionsListRawItem[];
  value?: string;
  /** Enables filtering the options by typing while the list is open. */
  searchable?: boolean;
  /** Message shown when the search term matches no option. */
  noResultsText?: string;
}

const normalizeSearchText = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function filterItems(items: OptionsListItem[], term: string): OptionsListItem[] {
  const normalizedTerm = normalizeSearchText(term.trim());
  if (!normalizedTerm) return items;
  return items.filter((item) => normalizeSearchText(item.label).includes(normalizedTerm));
}

export function normalizeItem(raw: OptionsListRawItem): OptionsListItem {
  if (typeof raw === 'string') {
    return { value: raw, label: raw };
  }

  if ('value' in raw && 'label' in raw) {
    return { value: raw.value, label: raw.label };
  }

  const entries = Object.entries(raw);
  if (entries.length === 0) return { value: '', label: '' };

  const [value, label] = entries[0];
  return { value, label };
}

export function parseItems(input: string | OptionsListRawItem[]): OptionsListItem[] {
  // Support direct array binding (e.g. Angular [items]="array")
  if (Array.isArray(input)) {
    return input.map(normalizeItem);
  }

  if (!input) return [];

  try {
    const raw: OptionsListRawItem[] = JSON.parse(input);
    return Array.isArray(raw) ? raw.map(normalizeItem) : [];
  } catch {
    return [];
  }
}
