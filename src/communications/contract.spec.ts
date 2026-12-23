import { isRenderableBlock, parseNextResponse } from './contract';

describe('contrato da Central de Comunicações', () => {
  it.each([
    [{ type: 'text', text: 'Oi' }],
    [{ type: 'list', items: ['a', 'b'] }],
    [{ type: 'quote', text: 'Oi', author: 'Ana' }],
    [{ type: 'image', url: 'https://cdn.yooga.com.br/a.png', alt: 'Foto' }],
    [{ type: 'button', label: 'Entendi' }],
    [{ type: 'button', label: 'Ver', url: 'https://yooga.com.br' }],
    [{ type: 'button', label: 'Ver', url: '/pedidos' }],
    [{ type: 'html', html: '<b>oi</b>' }],
  ])('aceita %j', (block) => {
    expect(isRenderableBlock(block)).toBe(true);
  });

  it.each([
    [null],
    ['<b>oi</b>'],
    [{ type: 'html', html: ' ' }],
    [{ type: 'html', html: { $tag$: 'iframe' } }],
    [{ type: 'text', text: { $tag$: 'iframe' } }],
    [{ type: 'text', text: ' ' }],
    [{ type: 'list', items: [] }],
    [{ type: 'list', items: ['a', { $tag$: 'iframe' }] }],
    [{ type: 'quote', text: 'Oi', author: { $tag$: 'iframe' } }],
    [{ type: 'image', url: 'data:image/svg+xml,<svg/>' }],
    [{ type: 'button', label: 'Ver', url: 'javascript:alert(1)' }],
    [{ type: 'button', label: 'Ver', url: '//evil.com' }],
    [{ type: 'button', label: 'Ver', url: '/\\evil.com' }],
    [{ type: 'button', label: 'Ver', url: '/\t/evil.com' }],
    [{ type: 'button', label: 'Ver', url: '/\n/evil.com' }],
    [{ type: 'button', label: 'Ver', url: 'https://' }],
  ])('ignora %j', (block) => {
    expect(isRenderableBlock(block)).toBe(false);
  });

  it('mantém só os blocos exibíveis da comunicação', () => {
    const text = { type: 'text', text: 'Oi' };
    expect(parseNextResponse({ communication: { id: 7, template: 'popup', blocks: [text, { type: 'video' }] } })).toEqual({ id: 7, template: 'popup', blocks: [text] });
  });

  it.each([
    [null],
    [{}],
    [{ communication: null }],
    [{ communication: { template: 'popup', blocks: [{ type: 'text', text: 'sem id' }] } }],
    [{ communication: { id: 1, blocks: 'x' } }],
    [{ communication: { id: 1, blocks: [{ type: 'video' }] } }],
  ])('não há nada para exibir em %j', (body) => {
    expect(parseNextResponse(body)).toBeNull();
  });
});
