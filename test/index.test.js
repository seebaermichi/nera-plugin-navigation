import { beforeEach, describe, expect, it } from 'vitest'
import { captureConsole, useSiteCwd } from '@nera-static/test-utils'
import * as plugin from '../index.js'
import { appFor } from './helpers.js'

const FLAT = `
active_class: current
active_path_class: current-path
nav_class: navigation
elements:
    - href: /index.html
      name: Home
    - href: /about.html
      name: About
    - href: /contact.html
      name: Contact
`

const GROUPED = `
elements:
    main:
        - href: /index.html
          name: Home
        - href: /services/index.html
          name: Services
    footer:
        - href: /imprint.html
          name: Imprint
`

let warnings

beforeEach(() => {
    warnings = captureConsole('warn')
})

describe('plugin hooks', () => {
    it('exports the hook and nothing else', () => {
        expect(Object.keys(plugin)).toEqual(['getAppData'])
    })

    it('exports a synchronous hook, as core expects', () => {
        expect(plugin.getAppData.constructor.name).toBe('Function')
    })

    it('returns app.nav when called without app data', () => {
        useSiteCwd()
        const nav = {
            navClass: 'nav',
            activeClass: 'nav__link--active',
            activePathClass: 'nav__link--active-path',
            elements: [],
        }

        expect(plugin.getAppData()).toEqual({ nav })
        expect(plugin.getAppData({})).toEqual({ nav })
    })
})

describe('getAppData', () => {
    it('writes the single navigation and the class names to app.nav', () => {
        expect(appFor(FLAT).nav).toEqual({
            nav_class: 'navigation',
            active_class: 'current',
            active_path_class: 'current-path',
            navClass: 'navigation',
            activeClass: 'current',
            activePathClass: 'current-path',
            elements: [
                { href: '/index.html', name: 'Home', path: '/' },
                { href: '/about.html', name: 'About', path: '/' },
                { href: '/contact.html', name: 'Contact', path: '/' },
            ],
        })
        expect(warnings()).toEqual([])
    })

    it('writes each named navigation to app.nav.<name> and leaves app.nav.elements empty', () => {
        expect(appFor(GROUPED).nav).toEqual({
            navClass: 'nav',
            activeClass: 'nav__link--active',
            activePathClass: 'nav__link--active-path',
            elements: [],
            main: {
                className: 'main-nav',
                elements: [
                    { href: '/index.html', name: 'Home', path: '/' },
                    { href: '/services/index.html', name: 'Services', path: '/services' },
                ],
            },
            footer: { className: 'footer-nav', elements: [{ href: '/imprint.html', name: 'Imprint', path: '/' }] },
        })
        expect(warnings()).toEqual([])
    })

    it('keeps every other app key and does not change the app it was given', () => {
        const app = { title: 'Test Site', meta: { description: 'A test site' }, nav: 'replaced' }
        const result = appFor(FLAT, app)

        expect(result).toMatchObject({ title: 'Test Site', meta: { description: 'A test site' } })
        expect(result.nav.navClass).toBe('navigation')
        expect(app).toEqual({ title: 'Test Site', meta: { description: 'A test site' }, nav: 'replaced' })
    })

    it('gives the defaults and an empty navigation, silently, without config/navigation.yaml', () => {
        expect(appFor(null, { title: 'Test Site' })).toEqual({
            title: 'Test Site',
            nav: {
                navClass: 'nav',
                activeClass: 'nav__link--active',
                activePathClass: 'nav__link--active-path',
                elements: [],
            },
        })
        expect(warnings()).toEqual([])
    })

    it('reads the config on every call, not once per process', () => {
        expect(appFor('nav_class: one\n').nav.navClass).toBe('one')
        expect(appFor('nav_class: two\n').nav.navClass).toBe('two')
    })

    it('reads the file from app.folders.config', () => {
        useSiteCwd({ 'settings/navigation.yaml': 'nav_class: moved\n', 'config/navigation.yaml': 'nav_class: wrong\n' })

        expect(plugin.getAppData({ app: { folders: { config: 'settings' } } }).nav.navClass).toBe('moved')
    })

    it('warns through the plugin logger, with the file as the site owner knows it', () => {
        const app = appFor(`
nav_clas: menu
elements:
    main:
        - name: Broken
        - href: /index.html
          name: Home
    footer: nope
`)

        expect(app.nav.main.elements).toEqual([{ href: '/index.html', name: 'Home', path: '/' }])
        expect(app.nav.footer).toEqual({ className: 'footer-nav', elements: [] })
        expect(warnings()).toEqual([
            '⚠️ plugin-navigation: config/navigation.yaml: ignoring unknown key "nav_clas"',
            '⚠️ plugin-navigation: config/navigation.yaml: skipping main[0] — it has no "href".',
            '⚠️ plugin-navigation: config/navigation.yaml: expected a list of elements under "footer", got string. Skipping.',
        ])
    })
})
