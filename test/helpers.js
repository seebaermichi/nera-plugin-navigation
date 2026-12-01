import path from 'node:path'
import pug from 'pug'
import { $, useSiteCwd } from '@nera-static/test-utils'
import { getAppData } from '../index.js'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const VIEWS = path.join(ROOT, 'views')

/** Every file the plugin ships under views/, relative to it. */
export const TEMPLATES = [
    'helper/mixins.pug',
    'helper/setup.pug',
    'link-list-navigation.pug',
    'partials/link-list-navigation.pug',
    'partials/pipe-separated-navigation.pug',
    'partials/simple-navigation.pug',
    'pipe-separated-navigation.pug',
    'simple-navigation.pug',
]

/**
 * `app` as the hook returns it for a site whose config/navigation.yaml is
 * `yaml` (`null`: the site has no such file). Stubs `process.cwd()` for the
 * running test.
 *
 * @param {string | null} yaml
 * @param {object} [app]
 * @returns {object}
 */
export function appFor(yaml, app = {}) {
    useSiteCwd(yaml === null ? {} : { 'config/navigation.yaml': yaml })
    return getAppData({ app })
}

/**
 * Pug source rendered as if it were a file in views/, so `include partials/…`
 * resolves to the shipped templates.
 *
 * @param {string} source
 * @param {object} locals `app`, `meta` and whatever the source reads
 * @returns {string}
 */
export function renderSource(source, locals) {
    return pug.render(source, { filename: path.join(VIEWS, 'inline.pug'), ...locals })
}

/**
 * One of the three entry templates, rendered as shipped.
 *
 * @param {string} name the file name without `.pug`
 * @param {object} locals
 * @returns {string}
 */
export function renderEntry(name, locals) {
    return pug.renderFile(path.join(VIEWS, `${name}.pug`), locals)
}

/**
 * The hrefs of the links in `html` whose class list contains `className`.
 *
 * @param {string} html
 * @param {string} className
 * @returns {string[]}
 */
export function hrefsWithClass(html, className) {
    const page = $(html)
    return page('a')
        .filter((_, el) => (page(el).attr('class') || '').split(/\s+/).includes(className))
        .map((_, el) => page(el).attr('href'))
        .get()
}
