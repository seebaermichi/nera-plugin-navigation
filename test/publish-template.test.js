import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { listFiles, publishTemplateSuite } from '@nera-static/test-utils'
import { ROOT, TEMPLATES, VIEWS } from './helpers.js'

// `npx nera-navigation` (bin/publish-template.js): the fleet's standard
// cases, run against the real bin in a temporary Nera project. The entry
// templates are useless without partials/ and helper/, which they include,
// so every file under views/ is on the list.

publishTemplateSuite({
    root: ROOT,
    pluginName: 'plugin-navigation',
    templates: TEMPLATES,
})

describe('publish-template command', () => {
    it('publishes every file under views/', () => {
        expect(listFiles(VIEWS)).toEqual(TEMPLATES)
    })

    it('is the package bin and npm script', () => {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))

        expect(pkg.bin).toEqual({ 'nera-navigation': 'bin/publish-template.js' })
        expect(pkg.scripts['publish-template']).toBe('node ./bin/publish-template.js')
    })
})
