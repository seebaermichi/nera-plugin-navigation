import { beforeEach, describe, expect, it } from 'vitest'
import { createLogger } from '@nera-static/plugin-utils/log'
import { captureConsole, tempDir, writeFiles } from '@nera-static/test-utils'
import { CONFIG_FILE, defaults, loadConfig, normalizeConfig } from '../src/config.js'

// The plugin's own logger, so the warnings read exactly as a build prints them.
const { warn } = createLogger('plugin-navigation')
const normalize = (raw) => normalizeConfig(raw, { warn })
const prefix = `⚠️ plugin-navigation: ${CONFIG_FILE}: `

let warnings

beforeEach(() => {
    warnings = captureConsole('warn')
})

describe('normalizeConfig', () => {
    it('returns the defaults for an empty or missing config', () => {
        expect(normalize({})).toEqual(defaults())
        expect(normalize(null)).toEqual(defaults())
        expect(normalize(undefined)).toEqual(defaults())
        expect(warnings()).toEqual([])
    })

    it('has the documented defaults: no class set, no entries', () => {
        expect(CONFIG_FILE).toBe('config/navigation.yaml')
        expect(defaults()).toEqual({ nav_class: null, active_class: null, active_path_class: null, elements: [] })
    })

    it('reads the three class names, trimmed', () => {
        const config = normalize({ nav_class: ' mainmenu ', active_class: 'is-current', active_path_class: 'is-open ' })

        expect(config).toMatchObject({ nav_class: 'mainmenu', active_class: 'is-current', active_path_class: 'is-open' })
        expect(warnings()).toEqual([])
    })

    it('treats a key present but empty (null) like an absent key', () => {
        expect(normalize({ nav_class: null, active_class: null, active_path_class: null, elements: null })).toEqual(
            defaults(),
        )
        expect(warnings()).toEqual([])
    })

    it('warns about a class name that is no text and counts it as not set', () => {
        expect(normalize({ nav_class: 5, active_class: ['a'], active_path_class: true })).toEqual(defaults())
        expect(warnings()).toEqual([
            `${prefix}invalid nav_class 5, ignoring it`,
            `${prefix}invalid active_class ["a"], ignoring it`,
            `${prefix}invalid active_path_class true, ignoring it`,
        ])
    })

    // Before 3.2.0 an empty string fell back to the default silently. The
    // outcome is the same, but the shared reader says so.
    it('warns about an empty or blank class name and counts it as not set', () => {
        expect(normalize({ nav_class: '', active_class: '  ', active_path_class: '' })).toEqual(defaults())
        expect(warnings()).toEqual([
            `${prefix}invalid nav_class "", ignoring it`,
            `${prefix}invalid active_class "  ", ignoring it`,
            `${prefix}invalid active_path_class "", ignoring it`,
        ])
    })

    it('reads a list as the single navigation', () => {
        const elements = [{ href: '/index.html', name: 'Home' }, { href: '/about.html', name: 'About', icon: 'user' }]

        expect(normalize({ elements }).elements).toEqual(elements)
        expect(warnings()).toEqual([])
    })

    it('reads a mapping as named navigations', () => {
        const elements = {
            main: [{ href: '/index.html', name: 'Home' }],
            footer: [{ href: '/imprint.html', name: 'Imprint' }],
        }

        expect(normalize({ elements }).elements).toEqual(elements)
        expect(warnings()).toEqual([])
    })

    it('skips a bad entry with a warning that carries the file and the position', () => {
        const config = normalize({ elements: [{ href: '/index.html' }, { name: 'Typo' }] })

        expect(config.elements).toEqual([{ href: '/index.html' }])
        expect(warnings()).toEqual([`${prefix}skipping elements[1] — it has no "href".`])
    })

    it('warns the same way inside a named navigation, and about one that is no list', () => {
        const config = normalize({ elements: { main: [{ name: 'Broken' }, { href: '/index.html' }], footer: 'nope' } })

        expect(config.elements).toEqual({ main: [{ href: '/index.html' }], footer: [] })
        expect(warnings()).toEqual([
            `${prefix}skipping main[0] — it has no "href".`,
            `${prefix}expected a list of elements under "footer", got string. Skipping.`,
        ])
    })

    it('skips a navigation whose name app.nav already uses', () => {
        const config = normalize({ elements: { elements: [{ href: '/a.html' }], main: [{ href: '/b.html' }] } })

        expect(config.elements).toEqual({ main: [{ href: '/b.html' }] })
        expect(warnings()).toEqual([
            `${prefix}skipping the navigation "elements" — app.nav.elements is taken, give it another name.`,
        ])
    })

    it('warns about elements that are neither a list nor a mapping and keeps none', () => {
        expect(normalize({ elements: 'abc' }).elements).toEqual([])
        expect(normalize({ elements: 3 }).elements).toEqual([])
        expect(normalize({ elements: true }).elements).toEqual([])
        expect(warnings()).toEqual([
            `${prefix}invalid elements "abc", using []`,
            `${prefix}invalid elements 3, using []`,
            `${prefix}invalid elements true, using []`,
        ])
    })

    it('warns about an unknown key and ignores it', () => {
        const config = normalize({ nav_clas: 'menu', brand: 'Demo', elements: [{ href: '/index.html' }] })

        expect(config).toEqual({ ...defaults(), elements: [{ href: '/index.html' }] })
        expect(warnings()).toEqual([
            `${prefix}ignoring unknown key "nav_clas"`,
            `${prefix}ignoring unknown key "brand"`,
        ])
    })

    it('takes a key inherited from Object.prototype for an unknown key', () => {
        expect(normalize({ constructor: 'x', toString: 'y' })).toEqual(defaults())
        expect(warnings()).toEqual([
            `${prefix}ignoring unknown key "constructor"`,
            `${prefix}ignoring unknown key "toString"`,
        ])
    })

    it('warns about a top level that is no mapping and uses the defaults', () => {
        expect(normalize(['a', 'b'])).toEqual(defaults())
        expect(normalize('elements')).toEqual(defaults())
        expect(warnings()).toEqual([
            `${prefix}expected a mapping at the top level, using defaults`,
            `${prefix}expected a mapping at the top level, using defaults`,
        ])
    })

    it('never hands out the same defaults object twice', () => {
        const first = normalize({})
        first.elements.push({ href: '/x.html' })

        expect(normalize({}).elements).toEqual([])
        expect(defaults().elements).toEqual([])
    })
})

describe('loadConfig', () => {
    const FILE = 'nav_class: menu\nelements:\n    - href: /index.html\n      name: Home\n'

    it('reads config/navigation.yaml below cwd', () => {
        const cwd = writeFiles(tempDir(), { 'config/navigation.yaml': FILE })

        expect(loadConfig({ cwd, warn })).toEqual({
            nav_class: 'menu',
            active_class: null,
            active_path_class: null,
            elements: [{ href: '/index.html', name: 'Home' }],
        })
        expect(warnings()).toEqual([])
    })

    it('returns the defaults, silently, for a site without the file or with an empty one', () => {
        expect(loadConfig({ cwd: tempDir(), warn })).toEqual(defaults())
        expect(loadConfig({ cwd: writeFiles(tempDir(), { 'config/navigation.yaml': '' }), warn })).toEqual(defaults())
        expect(
            loadConfig({ cwd: writeFiles(tempDir(), { 'config/navigation.yaml': '# nothing yet\n' }), warn }),
        ).toEqual(defaults())
        expect(warnings()).toEqual([])
    })

    it('reads the file from app.folders.config when the site moved its config folder', () => {
        const cwd = writeFiles(tempDir(), {
            'config/navigation.yaml': 'nav_class: wrong\n',
            'settings/navigation.yaml': FILE,
        })

        expect(loadConfig({ cwd, app: { folders: { config: 'settings' } }, warn }).nav_class).toBe('menu')
        expect(loadConfig({ cwd, app: { folders: { config: `${cwd}/settings` } }, warn }).nav_class).toBe('menu')
        expect(loadConfig({ cwd, app: { folders: {} }, warn }).nav_class).toBe('wrong')
    })
})
