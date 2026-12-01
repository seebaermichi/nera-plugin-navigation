import { describe, expect, it } from 'vitest'
import { normalizeElements, normalizeGroups, RESERVED_NAMES } from '../src/elements.js'

/** A `warn` that collects, and the list it collects into. */
function collect() {
    const warnings = []
    return { warnings, warn: (message) => warnings.push(message) }
}

describe('normalizeElements', () => {
    it('keeps every entry with a string href, in order and as written', () => {
        const { warnings, warn } = collect()
        const elements = [
            { href: '/index.html', name: 'Home' },
            { href: '/contact.html' },
            { href: '/about/me.html', name: 'Me', icon: 'user', children: [{ href: '/x.html' }] },
        ]

        expect(normalizeElements(elements, { warn })).toEqual(elements)
        expect(warnings).toEqual([])
    })

    it('keeps an entry whose href is empty or relative, since both are strings', () => {
        const { warnings, warn } = collect()
        const elements = [{ href: '', name: 'Empty' }, { href: 'about.html', name: 'Relative' }]

        expect(normalizeElements(elements, { warn })).toEqual(elements)
        expect(warnings).toEqual([])
    })

    it('skips an entry without a string href and names its position', () => {
        const { warnings, warn } = collect()
        const elements = [
            { href: '/index.html', name: 'Home' },
            { name: 'Typo' },
            'just a string',
            3,
            null,
            { href: 5, name: 'Number' },
            ['/list.html'],
            { href: '/contact.html', name: 'Contact' },
        ]

        expect(normalizeElements(elements, { warn }).map((element) => element.href)).toEqual([
            '/index.html',
            '/contact.html',
        ])
        expect(warnings).toEqual([
            'skipping elements[1] — it has no "href".',
            'skipping elements[2] — it has no "href".',
            'skipping elements[3] — it has no "href".',
            'skipping elements[4] — it has no "href".',
            'skipping elements[5] — it has no "href".',
            'skipping elements[6] — it has no "href".',
        ])
    })

    it('names the navigation in the position of a named one', () => {
        const { warnings, warn } = collect()

        expect(normalizeElements([{ name: 'Broken' }, { href: '/index.html' }], { group: 'main', warn })).toEqual([
            { href: '/index.html' },
        ])
        expect(warnings).toEqual(['skipping main[0] — it has no "href".'])
    })

    it('returns an empty list, with a warning, for a value that is no list', () => {
        const { warnings, warn } = collect()

        expect(normalizeElements('nope', { group: 'footer', warn })).toEqual([])
        expect(normalizeElements(null, { group: 'side', warn })).toEqual([])
        expect(normalizeElements(3, { warn })).toEqual([])
        expect(warnings).toEqual([
            'expected a list of elements under "footer", got string. Skipping.',
            'expected a list of elements under "side", got object. Skipping.',
            'expected a list of elements, got number. Skipping.',
        ])
    })

    it('works without a warn function', () => {
        expect(normalizeElements([{ name: 'Typo' }])).toEqual([])
        expect(normalizeElements('nope')).toEqual([])
    })
})

describe('normalizeGroups', () => {
    it('returns each named navigation with its valid entries', () => {
        const { warnings, warn } = collect()
        const groups = {
            main: [{ href: '/index.html', name: 'Home' }, { name: 'Broken' }],
            footer: [{ href: '/imprint.html', name: 'Imprint' }],
        }

        expect(normalizeGroups(groups, { warn })).toEqual({
            main: [{ href: '/index.html', name: 'Home' }],
            footer: [{ href: '/imprint.html', name: 'Imprint' }],
        })
        expect(warnings).toEqual(['skipping main[1] — it has no "href".'])
    })

    it('keeps a navigation whose value is no list, empty', () => {
        const { warnings, warn } = collect()

        expect(normalizeGroups({ footer: 'nope', side: null }, { warn })).toEqual({ footer: [], side: [] })
        expect(warnings).toEqual([
            'expected a list of elements under "footer", got string. Skipping.',
            'expected a list of elements under "side", got object. Skipping.',
        ])
    })

    it('returns an empty mapping for an empty one', () => {
        expect(normalizeGroups({})).toEqual({})
    })

    // A navigation is written to app.nav.<name>. Before 3.2.0 one named
    // `navClass` replaced the class name the views read, and one named
    // `elements` cost the navigation listed after it its entries.
    it('skips a navigation named like a key app.nav already has', () => {
        const { warnings, warn } = collect()
        const entries = [{ href: '/a.html', name: 'A' }]
        const groups = Object.fromEntries([...RESERVED_NAMES.map((name) => [name, entries]), ['main', entries]])

        expect(RESERVED_NAMES).toEqual([
            'elements',
            'navClass',
            'activeClass',
            'activePathClass',
            'nav_class',
            'active_class',
            'active_path_class',
            '__proto__',
        ])

        const result = normalizeGroups(groups, { warn })

        expect(Object.keys(result)).toEqual(['main'])
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
        expect(warnings).toEqual(
            RESERVED_NAMES.map(
                (name) => `skipping the navigation "${name}" — app.nav.${name} is taken, give it another name.`,
            ),
        )
    })
})
