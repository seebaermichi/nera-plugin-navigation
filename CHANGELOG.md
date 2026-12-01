# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.2.0] - 2026-12-01

For a `config/navigation.yaml` that holds only what the README documents, no action is needed on upgrade: `app.nav` and the markup every template and mixin renders are the same as in 3.1.1, and templates published before keep working unchanged. Three cases need a look, each described below:

-   a build whose config folder is not `config/` (under Added),
-   a key of your own at the top level of the file that a template reads from `app.nav` (under Changed),
-   a navigation named `nav_class`, `active_class` or `active_path_class` (under Changed).

### Added

-   `config/navigation.yaml` is read from the config folder as Nera passes it to the plugin (`app.folders.config`), `config/` by default. The plugin used to read `config/` only. In a build whose config folder is another one, a `navigation.yaml` left in `config/` is no longer found: the navigation is empty, without a warning, as for a site that has no such file. Move the file into the config folder the build uses.
-   Config checks: an unknown key (`nav_clas:`, also a name every JavaScript object inherits such as `constructor:`), a class name that is no text (`nav_class: 5`) or an empty or blank string (`active_class: ""`), `elements` that are neither a list nor a mapping (`elements: 3`) and a file whose top level is no mapping each print a warning naming `config/navigation.yaml`, and the default applies. Before, a number was written into the class attribute as it stood, and the rest was silent. To leave a key unset without a warning, remove it or leave its value empty (`active_class:`).

### Changed

-   Warnings go through the shared Nera logger and name the plugin and the file as the site owner knows it. The text after the prefix is unchanged:

    ```text
    before  ⚠️ navigation.yaml: skipping elements[1] — it has no "href".
    after   ⚠️ plugin-navigation: config/navigation.yaml: skipping elements[1] — it has no "href".
    ```

    A script that matches the old prefix in the build log needs the new one.
-   A key the plugin does not know is no longer copied into `app.nav`. Earlier versions wrote the whole file into `app.nav`, so a key of your own at the top level (`label: Main menu`) could be read in a template as `app.nav.label`; this was a side effect and never documented. Now that value is gone (`app.nav.label` is `undefined`), and the build prints `ignoring unknown key "label"`. If a template reads such a key, move the value to `config/app.yaml` and read it as `app.<key>`, or put it on the entries, whose own keys are kept as before (`item.icon`). The three class keys are still there under their config names when set to a class name (`app.nav.nav_class`), next to `navClass`, `activeClass` and `activePathClass`.
-   A class key that is present without a class name (`nav_class:`, `nav_class: ~`, `nav_class: ""`, `nav_class: false`) no longer leaves that empty value in `app.nav` under its config name (`app.nav.nav_class` was `null`, `""` or `false`). The key is absent, as when the file does not have it. `navClass`, `activeClass` and `activePathClass` hold the defaults in both versions.
-   A navigation can no longer be named `nav_class`, `active_class` or `active_path_class`. Up to 3.1.1 such a name worked as long as the class key of the same name was not set. Now the navigation is skipped with a warning that says to rename it, so a template that reads `app.nav.nav_class.elements` finds nothing there: give the navigation another name, in the config and in the template.
-   Class names are trimmed: `nav_class: " menu "` gives `menu`.
-   Requires Node.js 22.12.0 or later (`engines` was `>=20.0.0`). This documents the real floor: `@nera-static/core`, which the plugin runs in, requires it since 4.17.0. `@nera-static/plugin-utils` is `^1.10.0` (was `^1.2.0`).
-   `helper/mixins.pug` and `helper/setup.pug` are indented with 4 spaces like every other Nera template (were 2). What they render is byte for byte the same, so a site that published the templates before has nothing to pick up.
-   The package entry exports only the hook `getAppData`; the logic lives in `src/`. Called without `app` or without an argument, the hook returns `{ nav }` (it handed back the `undefined` or `null` it was given, and threw without an argument); Nera always passes `app`.
-   README follows the outline every Nera plugin README uses: installation with `nera add navigation`, a key table under Configuration, the exact shape of `app.nav` under Generated Output, a Warnings section, no Author and Links sections.
-   `package.json`: the generic keyword `plugin` is gone, `static-site-generator` and `menu` are new.
-   This file: the entries of 2.0.0 to 2.4.0 use the Keep a Changelog groups only (their wording is kept), and 2.0.0, 2.0.1 and 2.1.0 carry the dates npm published them on.
-   Internal: the tests use `@nera-static/test-utils` and build a site through `@nera-static/core`, and `npm run lint` runs `nera-stan`. `npm test` now runs the suite once; `npm run test:watch` watches.

### Fixed

-   A navigation named like a key `app.nav` already carries no longer breaks the others. Named `navClass`, `activeClass` or `activePathClass` it replaced the class name the templates read, and named `elements` it cost the navigation listed after it all its entries. Such a navigation is now skipped with a warning that says to rename it.
-   `elements` set to a text (`elements: abc`) no longer creates one empty navigation per character (`app.nav.0`, `app.nav.1`, …); it warns once and the navigation is empty.

## [3.1.1] - 2026-10-13

### Fixed

-   **A link to a single page no longer marks its siblings.** The active-path
    class went on every entry whose directory contained the current page, so
    with `/about/index.html` and `/about/me.html` in the menu, `Me` was marked
    on the About page (and on every other page in `/about`). Only an entry
    pointing at a directory's index (`/about/index.html` or `/about/`) stands
    for a section now. The fix is in the published `helper/setup.pug`: a site
    that published the templates before picks it up with
    `npx nera-navigation --force`, or by copying that file's `isSection` line.

## [3.1.0] - 2026-10-13

### Added

-   **`simpleNav` and `pipeSeparatedNav` name their `<nav>`.** Both mixins take
    an optional fourth argument, `label`, rendered as `aria-label` on the
    `<nav>`; it defaults to `t('Navigation')`. A page with more than one
    `<nav>` no longer has unnamed landmarks (`a11y-nav-name` in `nera check`).
    The entry templates `simple-navigation.pug` and
    `pipe-separated-navigation.pug` render `<nav aria-label="Navigation">`.
    Classes and structure are unchanged; `linkListNav` (a `<ul>`) is
    untouched. A site that published the templates before picks this up with
    `npx nera-navigation --force`, or by adding the attribute to its copy.

## [3.0.3] - 2026-10-08

### Fixed

-   README: the paths now describe the site layout `nera new` scaffolds —
    templates publish to `theme/views/vendor/plugin-navigation/` and the
    root-absolute include resolves from `theme/views/` — with a note for older
    sites that render from a root `views/` folder.

## [3.0.2] - 2026-10-08

### Fixed

-   README: the Generated Output section was a one-line stub. It now shows the
    HTML the three shipped entry templates render for a sample config, produced
    by running them and formatting the result as `nera build` does, and explains
    which entry gets which class.

## [3.0.1] - 2026-07-22

### Changed

-   documented that upgrading from 2.x requires `npx nera-navigation --force`
    to pick up the configurable class names. Publishing skips an existing
    `views/vendor/plugin-navigation/`, so a site that published under 2.x keeps
    the old templates with the class names hardcoded, and `nav_class` appears
    to do nothing. Added to the 3.0.0 migration notes and to the Template
    Publishing section of the README


## [3.0.0] - 2026-07-22

### Added

-   `nav_class`, `active_class` and `active_path_class` now actually work. The
    templates read them instead of hardcoding class names, so `nav_class` is a
    real BEM block name: setting `nav_class: mainmenu` renames the whole family
    to `.mainmenu`, `.mainmenu--list`, `.mainmenu__item`, `.mainmenu__link`,
    `.mainmenu__link--active`
-   integration tests covering configurable class names, and covering every
    entry template against a grouped and an absent config

### Fixed

-   **BREAKING**: a grouped (multi-navigation) config no longer crashes the
    ready-made templates. `app.nav.elements` was left as the raw config object,
    so a zero-argument mixin call reached `item.href.replace` on an array and
    threw. It is now always an array — empty when the config is grouped or
    absent, so those templates render an empty navigation instead of failing
    the build
-   the README's only include snippet pointed at
    `views/vendor/plugin-navigation/…`, which resolves from no directory at
    all: it lacked the leading `/` **and** carried a spurious `views/` segment
-   the documented BEM class list named three classes no template emits
    (`.nav__list`, `.nav__item--inline`, `.nav__separator`) and omitted
    `.nav--list`, which every list navigation carries

### Changed

-   **BREAKING**: `app.nav.activeClass` and `app.nav.activePathClass` now
    default to `nav__link--active` / `nav__link--active-path` — the values the
    templates have always emitted — instead of `active` / `active-path`, values
    that appeared nowhere in the markup
-   **BREAKING**: `app.nav.elements` is `[]` rather than the raw config object
    when the config is grouped
-   the packaged `config/navigation.yaml` ships the three class keys commented
    out, so copying it no longer changes your markup
-   documented that `href` is required and that entries lacking it are skipped
    with a warning, that `path` is derived, and that extra keys pass through
-   documented every entry template and mixin by name, and the role of
    `helper/`
-   Node requirement corrected to `>= 20.0.0`; added the `@nera-static/plugin-utils`
    `^1.2.0` range and the reason behind the Nera v4.1.0 floor
-   added a Contributing section

### Migration from v2.x

**If you never set `active_class`, `active_path_class` or `nav_class`,
nothing changes.** The rendered markup is byte-identical to 2.4.1.

**If you copied the packaged `config/navigation.yaml`** — which shipped with
`active_class: active`, `active_path_class: active-path`, `nav_class: nav` —
those values were previously ignored and are now applied. Your active links
would change from `nav__link--active` to `active`. To keep your existing CSS
working, comment the three keys out:

```yaml
# active_class: active
# active_path_class: active-path
# nav_class: nav
```

Or keep them and update your CSS to match. The base class `nav` produces the
same output either way.

**If you use a grouped config** with the ready-made entry templates, they
previously threw; they now render an empty navigation. Include the `partials/`
file and call the mixin with explicit elements instead:

```pug
include /vendor/plugin-navigation/partials/link-list-navigation

+linkListNav(app.nav.main.elements, 'nav--main')
```

**If you read `app.nav.elements` directly under a grouped config**, it is now
`[]` rather than the raw config object. Read `app.nav.<group>.elements`.

**To actually get the configurable class names, you must republish the
templates.** The class names live in the Pug files, and publishing skips any
`views/vendor/plugin-navigation/` that already exists — so an existing site
keeps its 2.x templates, with the class names still hardcoded, and
`nav_class` goes on doing nothing. Overwrite them:

```bash
npx nera-navigation --force
```

This discards any edits you made to the published templates, so diff them
first if you have customised them. Upgrading without this step is safe and
changes nothing; you simply do not get the new behaviour.


## [2.4.1] - 2026-07-21

### Fixed

-   the active-path class is now applied to a section entry when the current
    page sits anywhere beneath it, not only one level down. The check asked
    whether the navigation entry lived inside the current page's directory,
    which is the relationship inverted: it happens to hold when a page is a
    direct child of its section, and fails below that. A page at
    `/tutorials/tags/links.html` — for instance a tag overview generated with
    `tag_overview_path: /tutorials/tags` — left `/tutorials/index.html`
    unmarked. Entries whose href sits in the root are still never treated as
    ancestors, so Home is not marked on every page


## [2.4.0] - 2026-07-21

### Added

-   `rootPath` argument on the `linkListNav`, `simpleNav` and
    `pipeSeparatedNav` mixins, defaulting to `/`. It names the directory that
    counts as the site root, for sites whose pages live under a shared prefix
    such as `/de` or a subdirectory deployment

### Fixed

-   the active-path class is no longer applied to every navigation entry on a
    page that sits directly in a prefixed root. The check recognised only `/`
    as a root, so for a page such as `/es/about.html` the prefix `/es` looked
    like an ordinary section, and since every navigation href in that language
    starts with `/es`, all of them matched. Pass the prefix as `rootPath` to
    resolve it
-   the ancestor test is anchored at a path separator, so a page in `/docs` no
    longer claims `/docs-archive/index.html` as part of its own section
-   the templates are unchanged in markup and class names, and existing call
    sites keep working — `rootPath` defaults to `/`, which is exactly the
    previous behaviour. Sites that already published templates need
    `npx nera-navigation --force` to pick up the corrected `helper/setup.pug`


## [2.3.0] - 2026-07-21

### Changed

-   raised minimum Node from 18 to 20; Node 18 reached end-of-life on
    2025-04-30 and the dev toolchain requires Node 20+


## [2.2.0] - 2026-07-19

### Fixed

-   the `publish-template` command is now actually shipped. `bin/` was absent
    from the published package and no `bin` entry existed, so the command
    documented in the README could never resolve
-   published templates now include their `partials/` and `helper/` files, so
    they compile. Previously only the three top-level templates were copied and
    every one of them failed on its first `include` (requires
    `@nera-static/plugin-utils` ^1.2.0)
-   a `navigation.yaml` entry missing `href` no longer crashes the build with a
    `TypeError` from inside `node_modules`; the entry is skipped with a warning
    naming its position

### Added

-   a commented default `config/navigation.yaml` is now shipped
-   `npx nera-navigation --force` re-publishes over existing templates,
    discarding local edits

### Changed

-   `@nera-static/plugin-utils` range widened to `^1.2.0`
-   navigation config is resolved per call rather than at module load

## [2.1.0] - 2025-07-19

### Added

-   Professional CHANGELOG.md for release tracking
-   Enhanced README.md with comprehensive documentation
-   Support for Nera v4.1.0 static site generator
-   Template publishing system via `bin/publish-template.js`
-   BEM (Block Element Modifier) CSS methodology for all templates
-   Comprehensive test suite with 14 tests covering all functionality

### Changed

-   Updated development dependencies for security and performance
-   Improved package.json metadata and repository references
-   Enhanced code documentation and examples
-   Modernized CSS classes using BEM methodology:
    -   `.nav`, `.nav__list`, `.nav__item`, `.nav__link`
    -   `.nav__link--active`, `.nav__link--active-path`
    -   `.nav--list`, `.nav__list--pipe-separated`
-   Maintains stable API with `getAppData()` function
-   Full compatibility with Nera's plugin system
-   Zero breaking changes from previous version
-   All tests passing (14/14)
-   Template publishing to `views/vendor/plugin-navigation/`

## [2.0.1] - 2025-07-16

### Changed

-   This version was already published on npm before our enhancements

## [2.0.0] - 2025-07-14

### Added

-   Initial stable release for Nera static site generator
-   Navigation generation from YAML configuration
-   Support for multi-level navigations (main, footer, etc.)
-   Built-in Pug templates and mixins
-   Automatic active/path highlighting
-   Comprehensive test coverage
-   Single and multi-navigation support
-   Flexible CSS class configuration
-   Template inheritance and mixins
-   Integration with @nera-static/plugin-utils
-   Node.js >=18 support
-   ES modules architecture
-   Modern development tooling
