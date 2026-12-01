import fs from 'node:fs'
import path from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { $, buildSite, makeSite, readPublic } from '@nera-static/test-utils'
import { ROOT, TEMPLATES, VIEWS } from './helpers.js'

// End to end through core's real pipeline: a throwaway site loads this
// repo's index.js as a local plugin, carries the shipped views under
// views/vendor/plugin-navigation/ as `npx nera-navigation` puts them there,
// includes them in its layout, and `run()` builds it.

const ENTRY = path.join(ROOT, 'index.js')

const VENDOR = Object.fromEntries(
    TEMPLATES.map((file) => [`views/vendor/plugin-navigation/${file}`, fs.readFileSync(path.join(VIEWS, file), 'utf-8')]),
)

const markdown = (body, lang) => `---\nlayout: layout.pug\n${lang ? `lang: ${lang}\n` : ''}---\n${body}\n`

const PAGES = {
    'pages/index.md': markdown('Home'),
    'pages/about/index.md': markdown('About'),
    'pages/about/me.md': markdown('Me'),
    'pages/de/index.md': markdown('Start', 'de'),
    'pages/de/doku/index.md': markdown('Doku', 'de'),
}

const APP = [
    'name: Demo',
    'lang: en',
    'origin: https://example.com/',
    'translations:',
    '    de: { Navigation: Hauptmenü, Footer: Fußzeile }',
].join('\n')

/** The links of the element `selector` matches, as `[href, class]` pairs. */
function links(html, selector) {
    const doc = $(html)
    return doc(`${selector} a`)
        .map((_, el) => [[doc(el).attr('href'), doc(el).attr('class')]])
        .get()
}

describe('a site with a single navigation', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = makeSite({
            plugins: { navigation: ENTRY },
            files: {
                ...VENDOR,
                ...PAGES,
                'config/app.yaml': APP,
                'config/navigation.yaml': [
                    'elements:',
                    '    - { href: /index.html, name: Home }',
                    '    - { href: /about/index.html, name: About }',
                    '    - { href: /about/me.html, name: Me }',
                ].join('\n'),
                'views/layout.pug': [
                    'doctype html',
                    'html',
                    '    body',
                    '        header',
                    '            include /vendor/plugin-navigation/link-list-navigation',
                    '        footer',
                    '            include /vendor/plugin-navigation/simple-navigation',
                    '        main!= content',
                ].join('\n'),
            },
        })
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('builds without warnings', () => {
        expect(warnings).toEqual([])
    })

    it('renders the list on every page, marking the current page and its section', () => {
        expect(links(readPublic(root, 'about/me.html'), 'header ul.nav.nav--list > li.nav__item')).toEqual([
            ['/index.html', 'nav__link'],
            ['/about/index.html', 'nav__link nav__link--active-path'],
            ['/about/me.html', 'nav__link nav__link--active'],
        ])
        expect(links(readPublic(root, 'index.html'), 'header ul.nav')).toEqual([
            ['/index.html', 'nav__link nav__link--active'],
            ['/about/index.html', 'nav__link'],
            ['/about/me.html', 'nav__link'],
        ])
    })

    it('names the <nav> through the page language', () => {
        expect($(readPublic(root, 'index.html'))('footer nav').attr('aria-label')).toBe('Navigation')
        expect($(readPublic(root, 'de/index.html'))('footer nav').attr('aria-label')).toBe('Hauptmenü')
    })
})

describe('a site with named navigations and its own class names', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = makeSite({
            plugins: { navigation: ENTRY },
            files: {
                ...VENDOR,
                ...PAGES,
                'config/app.yaml': APP,
                'config/navigation.yaml': [
                    'nav_class: menu',
                    'active_class: is-current',
                    'elements:',
                    '    main:',
                    '        - { href: /index.html, name: Home }',
                    '        - { href: /about/index.html, name: About }',
                    '    main_de:',
                    '        - { href: /de/index.html, name: Start }',
                    '        - { href: /de/doku/index.html, name: Doku }',
                    '    footer:',
                    '        - { href: /about/me.html, name: Me }',
                    '        - { name: no href }',
                ].join('\n'),
                'views/layout.pug': [
                    'include /vendor/plugin-navigation/partials/link-list-navigation',
                    'include /vendor/plugin-navigation/partials/pipe-separated-navigation',
                    'doctype html',
                    'html',
                    '    body',
                    '        header',
                    '            if meta.lang === \'de\'',
                    '                +linkListNav(app.nav.main_de.elements, app.nav.main_de.className, \'/de\')',
                    '            else',
                    '                +linkListNav(app.nav.main.elements, app.nav.main.className)',
                    '        footer',
                    '            +pipeSeparatedNav(app.nav.footer.elements, app.nav.footer.className, \'/\', t(\'Footer\'))',
                    '        main!= content',
                ].join('\n'),
            },
        })
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('warns about the entry without an href and builds on', () => {
        expect(warnings).toEqual([
            '⚠️ plugin-navigation: config/navigation.yaml: skipping footer[1] — it has no "href".',
        ])
    })

    it('renders each navigation with the configured block and state classes', () => {
        const html = readPublic(root, 'about/me.html')

        expect(links(html, 'header ul.menu.menu--list.main-menu > li.menu__item')).toEqual([
            ['/index.html', 'menu__link'],
            ['/about/index.html', 'menu__link menu__link--active-path'],
        ])
        expect(links(html, 'footer nav.footer-menu')).toEqual([['/about/me.html', 'menu__link is-current']])
        expect($(html)('footer nav').attr('aria-label')).toBe('Footer')
    })

    it('takes the language prefix for the root when rootPath says so', () => {
        expect(links(readPublic(root, 'de/index.html'), 'header ul.main_de-menu')).toEqual([
            ['/de/index.html', 'menu__link is-current'],
            ['/de/doku/index.html', 'menu__link'],
        ])
        expect(links(readPublic(root, 'de/doku/index.html'), 'header ul.main_de-menu')).toEqual([
            ['/de/index.html', 'menu__link'],
            ['/de/doku/index.html', 'menu__link is-current'],
        ])
        expect($(readPublic(root, 'de/index.html'))('footer nav').attr('aria-label')).toBe('Fußzeile')
    })
})
