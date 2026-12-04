import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('built client registers the Diet workspace through the dsh loader', async () => {
  const bytes = await readFile(new URL('../lib/client.js', import.meta.url));
  assert.ok(bytes.length < 85_000, `Expected a client bundle under 85 KB, got ${bytes.length} bytes`);

  const modules = [];
  const loader = { load: entry => modules.push(entry) };
  runInNewContext(bytes.toString(), { window: { __ModuleLoader__: loader } });
  assert.deepEqual(modules.map(entry => entry.id), ['dsh-diet']);

  const element = (type, props) => ({ type, props });
  const required = new Set();
  const plugin = modules[0].factory(id => {
    required.add(id);
    if (id === 'react') return { createElement: element };
    if (id === 'react/jsx-runtime') return { jsx: element, jsxs: element };
    assert.fail(`Unexpected client dependency ${id}`);
  });
  assert.deepEqual(required, new Set(['react', 'react/jsx-runtime']));
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale']);

  const panels = [];
  const injectedSlots = [];
  const translations = new Map();
  plugin.apply({
    effect: register => register(),
    locale: {
      register: (key, messages) => translations.set(key, messages),
      bind: key => message => translations.get(key).zh[message],
    },
    slots: {
      inject: (name, register) => { injectedSlots.push(name); register(); },
      register: (panel, component) => panels.push({ panel, component }),
    },
  });

  const [main, sidebar] = panels;
  assert.deepEqual(injectedSlots, ['main', 'sidebar.panellist']);
  assert.equal(main.panel.key, 'dsh-diet');
  assert.equal(main.panel.locale, 'dsh-diet');
  assert.equal(typeof main.component, 'function');
  assert.equal(sidebar.panel.id, 'dsh-diet');
  assert.equal(sidebar.panel.label(), '健怡');
  assert.equal(sidebar.component({}).props.children, '◒');
  assert.equal(translations.get('dsh-diet').en.title, 'Diet');
});
