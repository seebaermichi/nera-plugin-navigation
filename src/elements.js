// The entries of config/navigation.yaml's `elements`: either one list (the
// site's single navigation) or a mapping of named lists (several). A bad
// entry is an ordinary YAML typo, so it is skipped with a warning that names
// its position, and the build goes on.
import { isPlainObject } from '@nera-static/plugin-utils/values'

/**
 * The names a navigation cannot take: a named navigation is written to
 * `app.nav.<name>`, next to the keys the plugin itself writes there.
 * `__proto__` is no name either, since assigning it would not add a key.
 */
export const RESERVED_NAMES = Object.freeze([
    'elements',
    'navClass',
    'activeClass',
    'activePathClass',
    'nav_class',
    'active_class',
    'active_path_class',
    '__proto__',
])

/**
 * The valid entries of one navigation, in order: mappings with a string
 * `href`. Every other key of an entry (`name`, and whatever the site adds)
 * is kept as written.
 *
 * @param {unknown} elements the list as parsed from the config
 * @param {{ group?: string, warn?: (message: string) => void }} [options]
 *   `group` is the navigation's name, absent for the single flat one
 * @returns {object[]}
 */
export function normalizeElements(elements, { group, warn = () => {} } = {}) {
    if (!Array.isArray(elements)) {
        warn(`expected a list of elements${group ? ` under "${group}"` : ''}, got ${typeof elements}. Skipping.`)
        return []
    }

    return elements.filter((element, index) => {
        if (isPlainObject(element) && typeof element.href === 'string') return true

        warn(`skipping ${group ?? 'elements'}[${index}] — it has no "href".`)
        return false
    })
}

/**
 * The named navigations of a grouped config: each name with its valid
 * entries. A navigation whose value is no list is kept, empty, so a template
 * that reads `app.nav.<name>.elements` still renders.
 *
 * @param {object} groups the mapping as parsed from the config
 * @param {{ warn?: (message: string) => void }} [options]
 * @returns {Record<string, object[]>}
 */
export function normalizeGroups(groups, { warn = () => {} } = {}) {
    const result = {}
    for (const [name, elements] of Object.entries(groups)) {
        if (RESERVED_NAMES.includes(name)) {
            warn(`skipping the navigation "${name}" — app.nav.${name} is taken, give it another name.`)
            continue
        }
        result[name] = normalizeElements(elements, { group: name, warn })
    }
    return result
}
