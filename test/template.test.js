import { describe, expect, it } from 'vitest'
import { $ } from '@nera-static/test-utils'
import { appFor, hrefsWithClass, renderEntry, renderSource } from './helpers.js'

// The shipped views, rendered from what the hook returns for a config: the
// chain a build runs, YAML → getAppData → template. Markup and class names
// are the public contract a site styles against.

const FLAT = `
elements:
    - href: /index.html
      name: Home
    - href: /about/index.html
      name: About
    - href: /about/me.html
      name: Me
`

const GROUPED = `
elements:
    main:
        - href: /index.html
          name: Home
    footer:
        - href: /imprint.html
          name: Imprint
`

const ON_ME = { dirname: '/about', fullPath: '/about/me.html', filename: 'me.html' }

/** The link-list mixin called with explicit elements, as a grouped config needs it. */
function renderList({ elements, meta, rootPath }) {
    const call = rootPath === undefined ? '+linkListNav(elements, "nav--main")' : '+linkListNav(elements, "nav--main", rootPath)'
    return renderSource(`include partials/link-list-navigation\n${call}`, {
        app: { nav: { elements } },
        elements,
        rootPath,
        meta,
    })
}

describe('the entry templates', () => {
    // The README's "Generated Output" section shows exactly this markup.
    it('render the single navigation as a link list, plain links or pipe-separated links', () => {
        const app = appFor(FLAT)
        const links =
            '<a class="nav__link" href="/index.html">Home</a>' +
            '<a class="nav__link nav__link--active-path" href="/about/index.html">About</a>' +
            '<a class="nav__link nav__link--active" href="/about/me.html">Me</a>'

        expect(renderEntry('link-list-navigation', { app, meta: ON_ME })).toBe(
            '<ul class="nav nav--list">' +
                '<li class="nav__item"><a class="nav__link" href="/index.html">Home</a></li>' +
                '<li class="nav__item"><a class="nav__link nav__link--active-path" href="/about/index.html">About</a></li>' +
                '<li class="nav__item"><a class="nav__link nav__link--active" href="/about/me.html">Me</a></li>' +
                '</ul>',
        )
        expect(renderEntry('simple-navigation', { app, meta: ON_ME })).toBe(`<nav aria-label="Navigation">${links}</nav>`)
        expect(renderEntry('pipe-separated-navigation', { app, meta: ON_ME })).toBe(
            `<nav aria-label="Navigation">${links.replaceAll('</a><a', '</a>&nbsp;|&nbsp;<a')}</nav>`,
        )
    })

    it('escape the link text and the href', () => {
        const app = appFor('elements:\n    - href: /a.html?x=1&y="2"\n      name: <b>Docs & more</b>\n')
        const html = renderEntry('simple-navigation', { app, meta: ON_ME })

        expect(html).toContain('href="/a.html?x=1&amp;y=&quot;2&quot;"')
        expect(html).toContain('&lt;b&gt;Docs &amp; more&lt;/b&gt;')
    })

    // Regression: a grouped config once left `elements` the raw mapping, so
    // the zero-argument entry templates hit `item.href.replace` on a list.
    it('render an empty navigation for a grouped config', () => {
        const app = appFor(GROUPED)

        expect(renderEntry('link-list-navigation', { app, meta: ON_ME })).toBe('<ul class="nav nav--list"></ul>')
        expect(renderEntry('simple-navigation', { app, meta: ON_ME })).toBe('<nav aria-label="Navigation"></nav>')
        expect(renderEntry('pipe-separated-navigation', { app, meta: ON_ME })).toBe('<nav aria-label="Navigation"></nav>')
    })

    it('render an empty navigation when the site has no config/navigation.yaml', () => {
        expect(renderEntry('link-list-navigation', { app: appFor(null), meta: ON_ME })).toBe(
            '<ul class="nav nav--list"></ul>',
        )
    })
})

describe('the mixins', () => {
    it('render a named navigation passed to them, with the class name on the outer element', () => {
        const app = appFor(GROUPED)
        const meta = { dirname: '/', fullPath: '/imprint.html' }
        const render = (partial, call) => renderSource(`include partials/${partial}\n${call}`, { app, meta })

        expect(render('link-list-navigation', '+linkListNav(app.nav.footer.elements, app.nav.footer.className)')).toBe(
            '<ul class="nav nav--list footer-nav">' +
                '<li class="nav__item"><a class="nav__link nav__link--active" href="/imprint.html">Imprint</a></li></ul>',
        )
        expect(render('simple-navigation', '+simpleNav(app.nav.main.elements, "nav--main")')).toBe(
            '<nav class="nav--main" aria-label="Navigation"><a class="nav__link" href="/index.html">Home</a></nav>',
        )
        expect(render('pipe-separated-navigation', '+pipeSeparatedNav(app.nav.main.elements, "nav--main")')).toBe(
            '<nav class="nav--main" aria-label="Navigation"><a class="nav__link" href="/index.html">Home</a></nav>',
        )
    })

    for (const [partial, mixin] of [
        ['simple-navigation', 'simpleNav'],
        ['pipe-separated-navigation', 'pipeSeparatedNav'],
    ]) {
        it(`${mixin} names its <nav>, through t(), and takes an explicit label`, () => {
            const locals = { app: appFor(FLAT), meta: ON_ME }
            const include = `include partials/${partial}\n`
            const label = (source, extra = {}) => $(renderSource(source, { ...locals, ...extra }))('nav').attr('aria-label')
            const t = (key) => ({ Navigation: 'Navigation (de)' })[key] || key

            expect(label(`${include}+${mixin}`)).toBe('Navigation')
            expect(label(`${include}+${mixin}`, { t })).toBe('Navigation (de)')
            expect(label(`${include}+${mixin}(app.nav.elements, '', '/', 'Footer')`)).toBe('Footer')
        })
    }
})

describe('configurable class names', () => {
    const render = (yaml) => renderEntry('link-list-navigation', { app: appFor(yaml), meta: ON_ME })

    it('renames the whole BEM family from nav_class', () => {
        const html = render(`nav_class: mainmenu\n${FLAT}`)

        expect(html).toContain('class="mainmenu mainmenu--list"')
        expect(html).toContain('class="mainmenu__item"')
        expect(html).toContain('class="mainmenu__link"')
        expect(hrefsWithClass(html, 'mainmenu__link--active')).toEqual(['/about/me.html'])
        expect(hrefsWithClass(html, 'mainmenu__link--active-path')).toEqual(['/about/index.html'])
        expect(html).not.toContain('nav__')
    })

    it('applies active_class to the link matching the current page', () => {
        const html = render(`active_class: is-current\n${FLAT}`)

        expect(hrefsWithClass(html, 'is-current')).toEqual(['/about/me.html'])
        expect(hrefsWithClass(html, 'nav__link--active')).toEqual([])
        expect(hrefsWithClass(html, 'nav__link--active-path')).toEqual(['/about/index.html'])
    })

    it('applies active_path_class to the link of the section the page sits in', () => {
        const html = render(`active_path_class: is-open\n${FLAT}`)

        expect(hrefsWithClass(html, 'is-open')).toEqual(['/about/index.html'])
        expect(hrefsWithClass(html, 'nav__link--active-path')).toEqual([])
        expect(hrefsWithClass(html, 'nav__link--active')).toEqual(['/about/me.html'])
    })

    it('falls back to the default class names when app.nav carries none', () => {
        const elements = [{ href: '/about/index.html', name: 'About' }, { href: '/about/me.html', name: 'Me' }]
        const html = renderEntry('link-list-navigation', { app: { nav: { elements } }, meta: ON_ME })

        expect(html).toContain('class="nav nav--list"')
        expect(hrefsWithClass(html, 'nav__link--active')).toEqual(['/about/me.html'])
        expect(hrefsWithClass(html, 'nav__link--active-path')).toEqual(['/about/index.html'])
    })
})

describe('the active and active-path classes', () => {
    const LANG_NAV = [
        { href: '/es/index.html', name: 'Inicio' },
        { href: '/es/docs/index.html', name: 'Docs' },
        { href: '/es/plugins/index.html', name: 'Plugins' },
        { href: '/es/about.html', name: 'Acerca de' },
    ]
    const marked = (html) => [hrefsWithClass(html, 'nav__link--active'), hrefsWithClass(html, 'nav__link--active-path')]

    it('mark only the current page on a page in the root', () => {
        const html = renderList({
            elements: [{ href: '/index.html', name: 'Home' }, { href: '/about.html', name: 'About' }],
            meta: { dirname: '/', fullPath: '/about.html' },
        })

        expect(marked(html)).toEqual([['/about.html'], []])
    })

    // /es/about.html lives directly in /es. With rootPath left at '/', /es
    // looks like a nested section and its index would be marked.
    it('do not mark the prefixed root as a section when rootPath names it', () => {
        const meta = { dirname: '/es', fullPath: '/es/about.html' }

        expect(marked(renderList({ elements: LANG_NAV, meta, rootPath: '/es' }))).toEqual([['/es/about.html'], []])
        expect(marked(renderList({ elements: LANG_NAV, meta }))).toEqual([['/es/about.html'], ['/es/index.html']])
    })

    it('mark the section index from a nested page under a prefixed root', () => {
        const html = renderList({
            elements: LANG_NAV,
            meta: { dirname: '/es/docs', fullPath: '/es/docs/cli.html' },
            rootPath: '/es',
        })

        expect(marked(html)).toEqual([[], ['/es/docs/index.html']])
    })

    it('do not take a sibling directory sharing a name prefix for the section', () => {
        const html = renderList({
            elements: [{ href: '/docs/index.html', name: 'Docs' }, { href: '/docs-archive/index.html', name: 'Archive' }],
            meta: { dirname: '/docs', fullPath: '/docs/cli.html' },
        })

        expect(marked(html)).toEqual([[], ['/docs/index.html']])
    })

    // e.g. tag overview pages generated under /tutorials/tags/: the
    // Tutorials entry is still their section, two levels up.
    it('mark the section from a page nested more than one level deep', () => {
        const html = renderList({
            elements: [
                { href: '/index.html', name: 'Home' },
                { href: '/tutorials/index.html', name: 'Tutorials' },
                { href: '/docs/index.html', name: 'Docs' },
            ],
            meta: { dirname: '/tutorials/tags', fullPath: '/tutorials/tags/links.html' },
        })

        expect(marked(html)).toEqual([[], ['/tutorials/index.html']])
    })

    it('do not mark a link to a single page as the section of its siblings', () => {
        const elements = [
            { href: '/about/index.html', name: 'About' },
            { href: '/about/me.html', name: 'Me' },
            { href: '/docs/', name: 'Docs' },
        ]
        const on = (dirname, fullPath) => marked(renderList({ elements, meta: { dirname, fullPath } }))

        expect(on('/about', '/about/index.html')).toEqual([['/about/index.html'], []])
        expect(on('/about', '/about/team.html')).toEqual([[], ['/about/index.html']])
        // A trailing slash stands for the directory's index too.
        expect(on('/docs', '/docs/cli.html')).toEqual([[], ['/docs/']])
    })
})
