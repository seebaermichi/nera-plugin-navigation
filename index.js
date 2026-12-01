// @nera-static/plugin-navigation — navigations from a config file.
//
// `getAppData` reads config/navigation.yaml from the site and writes
// `app.nav`: the resolved class names, the flat navigation in
// `app.nav.elements` and each named one in `app.nav.<name>.elements`. The
// shipped views and mixins render it. The hook is synchronous; the work lives
// in src/.
import { createLogger } from '@nera-static/plugin-utils/log'
import { loadConfig } from './src/config.js'
import { buildNav } from './src/nav.js'

const log = createLogger('plugin-navigation')

/**
 * Adds `app.nav` from the site's `config/navigation.yaml`, keeping every
 * other `app` key. A site without the file gets the default class names and
 * an empty navigation, so the views render without throwing.
 *
 * @param {{ app?: object }} [data]
 * @returns {object}
 */
export function getAppData({ app = {} } = {}) {
    const config = loadConfig({ app, warn: log.warn })
    return { ...app, nav: buildNav(config) }
}
