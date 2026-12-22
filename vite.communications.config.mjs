import { defineConfig } from 'vite';

/**
 * Build do widget da Central de Comunicações (ESM + UMD), a partir do dist/components do Stencil.
 *
 * O prefixo `mnt-` vira `mntc-` no arquivo final. O host pode ter outra versão do Mantra na página
 * (o Ionic usa a 2.x), e tag de custom element é global: sem a troca, o widget registraria o
 * `mnt-button` dele no lugar do botão do app, ou o contrário.
 *
 * Os `@font-face` saem: eles apontam para `/fonts/`, que o host não serve, e trocariam a Poppins da página inteira.
 */
const isolateFromHostMantra = {
  name: 'isolate-from-host-mantra',
  renderChunk: (code) => ({ code: code.replaceAll('mnt-', 'mntc-').replace(/@font-face\s*\{[^}]*\}/g, ''), map: null }),
};

/** Os tipos já saem do Stencil. Este arquivo só dá a eles o caminho `@yooga-tecnologia/mantra/communications`. */
const emitTypes = {
  name: 'emit-types',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'index.d.ts', source: "export * from '../dist/types/communications/widget';\n" });
  },
};

export default defineConfig({
  plugins: [isolateFromHostMantra, emitTypes],
  publicDir: false,
  build: {
    outDir: 'communications',
    target: 'es2017',
    lib: {
      entry: 'src/communications/index.ts',
      name: 'MantraCommunications',
      formats: ['es', 'umd'],
      fileName: (format) => (format === 'es' ? 'index.mjs' : 'index.umd.js'),
    },
  },
});
