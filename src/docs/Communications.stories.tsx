import { marked } from 'marked';
import guide from '../../docs/central-de-comunicacoes.md?raw';

export default {
  title: 'Docs/Central de Comunicações',
  tags: ['autodocs'],
};

export const Integracao = () => {
  const container = document.createElement('div');
  container.className = 'sb-docs-container';
  container.innerHTML = marked(guide) as string;

  return container;
};
