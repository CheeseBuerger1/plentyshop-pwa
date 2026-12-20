/**
 * Upstream contract of the components the module replaces (COMPONENT_OVERRIDES) and of the shop's plugins that keep
 * the address bar as requested.
 *
 * Part of the upstream contract of the glas-jena module, see upstreamContract.spec.ts; in its own file because that
 * one has reached the maximum length of a file (ESLint `max-lines`).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { COMPONENT_OVERRIDES } from '../../index';

/* Vitest runs in apps/web (the Nuxt test environment gives no file URL for this module) */
const APP_DIR = join(process.cwd(), 'app');

/**
 * The file of an original component by its Nuxt name: `UiHeaderBlocks` → components/ui/HeaderBlocks…, `Cookiebar` →
 * components/Cookiebar…, or with its folder as prefix: `PreferredDeliveryPackstationFinder` →
 * components/PreferredDelivery/PackstationFinder.vue.
 */
const componentFile = (name: string) => {
  const path = name.startsWith('Ui') ? name.replace(/^Ui/, 'components/ui/') : `components/${name}`;
  const fileName = path.split('/').pop();
  const words = name.match(/[A-Z][a-z0-9]*/g) ?? [];
  const prefixed = words
    .slice(1)
    .map((_, index) => `components/${words.slice(0, index + 1).join('')}/${words.slice(index + 1).join('')}.vue`);
  return [`${path}.vue`, `${path}/${fileName}.vue`, ...prefixed].find((file) => existsSync(join(APP_DIR, file)));
};

describe('upstream contract of the glas-jena module: replaced components', () => {
  it('should find every original component the module replaces', () => {
    const missing = Object.keys(COMPONENT_OVERRIDES).filter((name) => !componentFile(name));

    expect(missing).toEqual([]);
  });

  it('should find no plugin of the shop that strips query params from the address bar', () => {
    /*
     * v2.52.0 brought `06.clean-url.client.ts`, which removed every query param missing from the PlentyONE setting
     * `cacheKeyQueryParams` (search term, sorting, login redirect, utm_*, gclid); the module removed it until v2.54.1
     * dropped it for `06.restore-url.client.ts`, which keeps the URL as requested. If a plugin cleans the URL again,
     * the module has to switch it off again (see the history of index.ts).
     */
    const pluginsDir = join(APP_DIR, 'plugins');
    const cleaning = readdirSync(pluginsDir).filter((file) =>
      /useCleanQuery|cleanFullPath/.test(readFileSync(join(pluginsDir, file), 'utf8')),
    );

    expect(cleaning).toEqual([]);
    expect(existsSync(join(pluginsDir, '06.restore-url.client.ts'))).toBe(true);
  });
});
