import { build } from 'esbuild';

await Promise.all([
  build({
    entryPoints: ['src/host/index.js'], outfile: 'lib/index.js', bundle: true,
    platform: 'node', format: 'esm', target: 'node22', external: ['@deepseek-ai/*', 'node:*'],
  }),
  build({
    entryPoints: ['src/client/index.jsx'], outfile: 'lib/client.js', bundle: true,
    platform: 'browser', format: 'cjs', target: 'chrome120', jsx: 'automatic', loader: { '.css': 'text', '.png': 'dataurl' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/*'],
    minify: true,
    banner: { js: 'window.__ModuleLoader__.load({id:"dsh-diet",factory(require){const module={exports:{}};' },
    footer: { js: 'return module.exports.default;}});' },
  }),
]);
