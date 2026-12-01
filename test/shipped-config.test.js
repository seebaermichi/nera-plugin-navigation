import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadYaml } from '@nera-static/test-utils'
import { defaults, normalizeConfig } from '../src/config.js'
import { buildNav } from '../src/nav.js'
import { ROOT } from './helpers.js'

// `nera add navigation` copies this file into a site that has none. It
// carries one sample entry, so the navigation shows up at once; every other
// key is commented out and so at its default.
const shipped = path.join(ROOT, 'config/navigation.yaml')

/** The shipped file read as a build reads it, plus the warnings it gave. */
function read() {
    const warnings = []
    return { config: normalizeConfig(loadYaml(shipped), { warn: (message) => warnings.push(message) }), warnings }
}

describe('config/navigation.yaml', () => {
    it('reads without a warning', () => {
        expect(read().warnings).toEqual([])
    })

    it('sets every key but the sample entry to its default', () => {
        expect({ ...read().config, elements: [] }).toEqual(defaults())
    })

    it('ships one sample entry, the home page, as the single navigation', () => {
        expect(read().config.elements).toEqual([{ href: '/index.html', name: 'Home' }])
    })

    it('names the default class names in its comments as the build derives them', () => {
        const text = fs.readFileSync(shipped, 'utf-8')
        const nav = buildNav(defaults())

        expect(text).toContain(`# nav_class: ${nav.navClass}`)
        expect(text).toContain(`# active_class: ${nav.activeClass}`)
        expect(text).toContain(`# active_path_class: ${nav.activePathClass}`)
    })
})

describe('package.json files', () => {
    // index.js imports src/, so a tarball without it fails on import.
    it('ships the config, the entry point, src/ and the views with their bin', () => {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))

        expect(pkg.files).toEqual(expect.arrayContaining(['bin', 'config', 'index.js', 'src', 'views']))
    })
})
