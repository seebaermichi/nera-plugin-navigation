import { describe, expect, it } from 'vitest'
import { defaults } from '../src/config.js'
import { buildNav, DEFAULT_NAV_CLASS } from '../src/nav.js'

const config = (overrides = {}) => ({ ...defaults(), ...overrides })

describe('buildNav', () => {
    it('gives the default class names and an empty navigation for the default config', () => {
        expect(DEFAULT_NAV_CLASS).toBe('nav')
        expect(buildNav(defaults())).toEqual({
            navClass: 'nav',
            activeClass: 'nav__link--active',
            activePathClass: 'nav__link--active-path',
            elements: [],
        })
    })

    it('derives the two state classes from nav_class', () => {
        expect(buildNav(config({ nav_class: 'mainmenu' }))).toEqual({
            nav_class: 'mainmenu',
            navClass: 'mainmenu',
            activeClass: 'mainmenu__link--active',
            activePathClass: 'mainmenu__link--active-path',
            elements: [],
        })
    })

    it('takes each state class on its own, independently of nav_class', () => {
        expect(buildNav(config({ active_class: 'is-current' }))).toMatchObject({
            navClass: 'nav',
            activeClass: 'is-current',
            activePathClass: 'nav__link--active-path',
        })
        expect(buildNav(config({ nav_class: 'menu', active_path_class: 'is-open' }))).toMatchObject({
            navClass: 'menu',
            activeClass: 'menu__link--active',
            activePathClass: 'is-open',
        })
    })

    // Every version before wrote the config's own keys into app.nav as well.
    it('keeps the class keys the site set under their config names, and only those', () => {
        const nav = buildNav(config({ nav_class: 'navigation', active_class: 'current', active_path_class: 'trail' }))

        expect(nav).toMatchObject({ nav_class: 'navigation', active_class: 'current', active_path_class: 'trail' })
        expect(buildNav(config({ active_class: 'current' }))).not.toHaveProperty('nav_class')
        expect(buildNav(config({ active_class: 'current' }))).not.toHaveProperty('active_path_class')
    })

    it('adds the directory of its href to each entry as path', () => {
        const nav = buildNav(
            config({
                elements: [
                    { href: '/index.html', name: 'Home' },
                    { href: '/blog/post-1.html', name: 'Post 1' },
                    { href: '/services/web-development/index.html', name: 'Web Development' },
                    { href: '/docs/', name: 'Docs' },
                    { href: 'about.html', name: 'Relative' },
                ],
            }),
        )

        expect(nav.elements.map((element) => element.path)).toEqual(['/', '/blog', '/services/web-development', '/', '.'])
    })

    it('keeps every other key of an entry and leaves the config untouched', () => {
        const elements = [{ href: '/about/me.html', name: 'Me', icon: 'user' }]
        const nav = buildNav(config({ elements }))

        expect(nav.elements).toEqual([{ href: '/about/me.html', name: 'Me', icon: 'user', path: '/about' }])
        expect(elements).toEqual([{ href: '/about/me.html', name: 'Me', icon: 'user' }])
    })

    it('writes each named navigation to its own key, with a class name from the block', () => {
        const nav = buildNav(
            config({
                nav_class: 'menu',
                elements: {
                    main: [{ href: '/index.html', name: 'Home' }],
                    footer: [{ href: '/legal/imprint.html', name: 'Imprint' }],
                    empty: [],
                },
            }),
        )

        expect(nav.main).toEqual({ className: 'main-menu', elements: [{ href: '/index.html', name: 'Home', path: '/' }] })
        expect(nav.footer).toEqual({
            className: 'footer-menu',
            elements: [{ href: '/legal/imprint.html', name: 'Imprint', path: '/legal' }],
        })
        expect(nav.empty).toEqual({ className: 'empty-menu', elements: [] })
    })

    // The entry templates and a mixin called without arguments read
    // app.nav.elements, so it must be a list even when the config is grouped.
    it('leaves elements an empty list when the navigations are named', () => {
        expect(buildNav(config({ elements: { main: [{ href: '/index.html' }] } })).elements).toEqual([])
        expect(buildNav(config({ elements: {} })).elements).toEqual([])
    })
})
