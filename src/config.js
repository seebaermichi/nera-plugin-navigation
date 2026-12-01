// The plugin's config: config/navigation.yaml in the site. The readers of
// @nera-static/plugin-utils/config merge the file over defaults() key by key
// and warn about an unknown key or a bad value, which then keeps its default
// rather than failing the build.
import { createConfigReader, loadPluginConfig } from '@nera-static/plugin-utils/config'
import { isPlainObject, isText } from '@nera-static/plugin-utils/values'
import { normalizeElements, normalizeGroups } from './elements.js'

/** The config file's name in the site's config folder, without `.yaml`. */
export const CONFIG_NAME = 'navigation'

/** The config file as the site owner knows it, the prefix of every config warning. */
export const CONFIG_FILE = `config/${CONFIG_NAME}.yaml`

// The three class keys default to `null`, "not set": the class names a build
// uses are derived in src/nav.js (`nav`, and the two state classes from the
// block name), so setting `nav_class` alone renames the whole family.
const DEFAULTS = Object.freeze({
    nav_class: null,
    active_class: null,
    active_path_class: null,
    elements: [],
})

// A class name: trimmed text. A bad value warns and counts as not set.
const readClass = (key) => (value, current, reader) =>
    isText(value) ? value.trim() : reader.bad(key, value, current)

// One list is the site's single navigation, a mapping holds named ones.
const readElements = (value, current, reader) => {
    if (Array.isArray(value)) return normalizeElements(value, { warn: reader.warn })
    if (isPlainObject(value)) return normalizeGroups(value, { warn: reader.warn })
    return reader.bad('elements', value, current)
}

const READERS = {
    nav_class: readClass('nav_class'),
    active_class: readClass('active_class'),
    active_path_class: readClass('active_path_class'),
    elements: readElements,
}

/** The full default config, a fresh copy on every call. */
export function defaults() {
    return structuredClone(DEFAULTS)
}

/**
 * The config from a parsed config/navigation.yaml: defaults() with every
 * valid key of `raw` over it. Pure apart from warnings; `normalizeConfig({})`
 * is the full default config.
 *
 * @param {unknown} raw the parsed file (`{}` when it is missing)
 * @param {{ warn?: (message: string) => void }} [options] where warnings go
 * @returns {object} the complete, validated config: `elements` is a list
 *   (one navigation) or a mapping of name → list (several)
 */
export function normalizeConfig(raw, { warn } = {}) {
    return createConfigReader({ file: CONFIG_FILE, defaults: DEFAULTS, readers: READERS, warn }).normalize(raw)
}

/**
 * The site's config: config/navigation.yaml below `cwd`, in
 * `app.folders.config` when the site moved its config folder. Called inside
 * the hook, not at module scope, so each build (and each test) sees the
 * current file.
 *
 * @param {{ cwd?: string, app?: object, warn?: (message: string) => void }} [options]
 * @returns {ReturnType<typeof normalizeConfig>}
 */
export function loadConfig({ cwd = process.cwd(), app, warn } = {}) {
    return normalizeConfig(loadPluginConfig(CONFIG_NAME, { cwd, app }), { warn })
}
