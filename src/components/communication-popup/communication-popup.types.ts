import type { Communication } from '../../communications/contract';

export type CommunicationPopupProps = Pick<Communication, 'template' | 'blocks'>;

export interface CommunicationPopupActionDetail {
  url?: string;
}
