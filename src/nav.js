// `app.nav`, built from the validated config: the class names the views
// render with, and the navigations themselves.
import path from 'node:path'

/** The BEM block name when the site sets no `nav_class`. */
export const DEFAULT_NAV_CLASS = 'nav'

const CLASS_KEYS = ['nav_class', 'active_class', 'active_path_class']

// `path` is the directory the entry's href lives in.
const withPath = (element) => ({ ...element, path: path.posix.dirname(element.href) })

/**
 * `app.nav` for a config as `normalizeConfig` returns it.
 *
 * `nav_class` is the BEM block name; the element and modifier classes derive
 * from it, so setting it renames the whole family. The two state classes may
 * still be set on their own. A single navigation lands in `elements`; named
 * ones land in `<name>.elements`, and `elements` is then an empty list, so a
 * template that calls a mixin without arguments renders an empty navigation
 * instead of throwing.
 *
 * @param {{ nav_class: string | null, active_class: string | null, active_path_class: string | null,
 *   elements: object[] | Record<string, object[]> }} config
 * @returns {object}
 */
export function buildNav(config) {
    const navClass = config.nav_class ?? DEFAULT_NAV_CLASS
    const nav = {
        navClass,
        activeClass: config.active_class ?? `${navClass}__link--active`,
        activePathClass: config.active_path_class ?? `${navClass}__link--active-path`,
        elements: [],
    }

    // The class keys the site set stay readable under their config names too,
    // as every version before wrote them.
    for (const key of CLASS_KEYS) {
        if (config[key] !== null) nav[key] = config[key]
    }

    if (Array.isArray(config.elements)) {
        nav.elements = config.elements.map(withPath)
        return nav
    }

    for (const [name, elements] of Object.entries(config.elements)) {
        nav[name] = { className: `${name}-${navClass}`, elements: elements.map(withPath) }
    }
    return nav
}
