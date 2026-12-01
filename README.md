# @nera-static/plugin-navigation

[![Test](https://github.com/seebaermichi/nera-plugin-navigation/actions/workflows/test.yml/badge.svg)](https://github.com/seebaermichi/nera-plugin-navigation/actions/workflows/test.yml)
[![npm version](https://img.shields.io/npm/v/@nera-static/plugin-navigation)](https://www.npmjs.com/package/@nera-static/plugin-navigation)

A plugin for the [Nera](https://github.com/seebaermichi/nera) static site generator that builds navigations from a config file. It ships Pug templates and mixins that render them and mark the current page and its section.

📖 **Documentation:** [nera.js.org](https://nera.js.org)

## ✨ Features

-   One navigation or several named ones (main, footer, one per language) in `config/navigation.yaml`
-   The data in every template as `app.nav`
-   Ready-made Pug templates and mixins: a link list, plain links, pipe-separated links
-   The current page and the section it sits in are marked with a class
-   Configurable BEM class names
-   A typo in the config costs one menu entry and prints a warning; the build goes on
-   Static output, no script in the browser

## 🚀 Installation

```bash
nera add navigation
```

`nera add` installs the package, copies `config/navigation.yaml` into your site when it has none, and publishes the templates (see [Template Publishing](#️-template-publishing)). By hand:

```bash
npm install @nera-static/plugin-navigation
cp node_modules/@nera-static/plugin-navigation/config/navigation.yaml config/
npx nera-navigation
```

Nera detects the plugin and applies it during `nera build`. The config is read from **your** site only; the copy in the package is a starting point, not a fallback.

## 🧩 Usage

List your pages in `config/navigation.yaml`:

```yaml
elements:
    - href: /index.html
      name: Home
    - href: /about/index.html
      name: About
    - href: /contact.html
      name: Contact
```

and include one of the published templates in your layout:

```pug
header
    include /vendor/plugin-navigation/link-list-navigation
```

Every page now carries the list, with the link to the current page and the link to its section marked (see [Generated Output](#-generated-output)). For several navigations, or to pass a class name, a root path or a label, call a mixin instead: see [Several navigations](#several-navigations) and [Mixins](#mixins).

## ⚙️ Configuration

`config/navigation.yaml` in your site. Every key is optional.

| Key | Default | Meaning |
|---|---|---|
| `elements` | `[]` | The navigation: a list of entries, or a mapping of names to lists for [several navigations](#several-navigations). |
| `nav_class` | `nav` | The BEM block name. The other class names derive from it (see [Class names](#class-names)). |
| `active_class` | `<nav_class>__link--active` | The class on the link to the current page. |
| `active_path_class` | `<nav_class>__link--active-path` | The class on the link to the section the current page sits in. |

An entry of `elements` has:

-   `href`, **required**: the page's path as Nera writes it, such as `/about/index.html`. An entry without a string `href` is skipped with a [warning](#️-warnings) that names its position, so a YAML typo costs one menu entry, not the build.
-   `name`: the link text. It is not checked; an entry without one renders an empty link.
-   any other key you add: kept as written and available in your templates (`item.icon`).

The plugin adds `path` to each entry, the directory its `href` lives in.

A key the plugin does not know, a class name that is no text (also an empty string) and `elements` that are neither a list nor a mapping are ignored with a warning, and the default applies. To leave a key unset without a warning, remove it or leave its value empty (`active_class:`). The file is looked up in the config folder as Nera passes it to the plugin (`app.folders.config`), `config/` by default, and only there: when a build uses another config folder, a `navigation.yaml` in `config/` is not read.

A key of your own at the top level is not copied into `app.nav` (up to 3.1.1 it was). Keep such a value in `config/app.yaml` and read it as `app.<key>`, or put it on the entries.

The file the package ships, and `nera add` copies:

```yaml
# Default configuration for @nera-static/plugin-navigation.
#
# This file is documentation and a starting point. The plugin reads
# config/navigation.yaml from YOUR project root, not from this package —
# copy this file there and edit it.

# BEM block name for the navigation. The element and modifier classes are
# derived from it, so changing it renames the whole family: `nav` gives
# `nav`, `nav--list`, `nav__item`, `nav__link`, `nav__link--active`.
# Leave commented out to keep the defaults.
# nav_class: nav

# CSS class applied to the link matching the current page.
# Defaults to "<nav_class>__link--active", i.e. nav__link--active.
# active_class: nav__link--active

# CSS class applied to a link whose path is an ancestor of the current page.
# Defaults to "<nav_class>__link--active-path".
# active_path_class: nav__link--active-path

# A single navigation: a flat list, available as app.nav.elements
elements:
    - href: /index.html
      name: Home

# For several navigations, nest them under names instead. Each becomes
# app.nav.<name>.elements:
#
# elements:
#   main:
#     - href: /index.html
#       name: Home
#   footer:
#     - href: /imprint.html
#       name: Imprint
```

## Several navigations

Nest the lists under names of your choice:

```yaml
elements:
    main:
        - href: /index.html
          name: Home
        - href: /service/service.html
          name: Service
    footer:
        - href: /imprint.html
          name: Imprint
```

Each becomes `app.nav.<name>`, with its entries in `app.nav.<name>.elements` and a ready class name in `app.nav.<name>.className` (`main-nav`, `footer-nav`: the name, a hyphen, `nav_class`).

With named navigations there is no single default, so `app.nav.elements` is an empty list. The entry templates render `app.nav.elements`, so **a grouped config must call a mixin with explicit elements** (see [Mixins](#mixins)), otherwise you get an empty navigation.

A name whose value is no list gives an empty navigation and a warning. A navigation cannot be named like a key `app.nav` already carries (`elements`, `navClass`, `activeClass`, `activePathClass`, `nav_class`, `active_class`, `active_path_class`): it is skipped with a warning.

## Class names

`nav_class` is the BEM block name, and the rest of the family derives from it:

```yaml
nav_class: nav            # -> .nav, .nav--list, .nav__item, .nav__link
active_class: nav__link--active
active_path_class: nav__link--active-path
```

Omit all three and you get the names above. Set `nav_class: mainmenu` and the whole family becomes `.mainmenu`, `.mainmenu--list`, `.mainmenu__item`, `.mainmenu__link`, `.mainmenu__link--active`, `.mainmenu__link--active-path`. `active_class` and `active_path_class` replace just those two, independently of `nav_class`.

## Mixins

Publishing copies eight files. Three are **entry templates** you can include
directly — they render `app.nav.elements` with no arguments, so they only suit
a single flat navigation:

| Entry template | Renders |
|---|---|
| `simple-navigation.pug` | `<nav>` with plain links |
| `link-list-navigation.pug` | `<ul class="nav nav--list">` |
| `pipe-separated-navigation.pug` | `<nav>` with `|`-separated links |

Three more under `partials/` define the **mixins**, each taking
`(elements, className, rootPath)` — `simpleNav` and `pipeSeparatedNav` take a
fourth, `label`, described below. Include the partial, not the entry template,
whenever you need to pass elements explicitly — which is always, for a grouped
config:

| Partial | Mixin |
|---|---|
| `partials/simple-navigation.pug` | `+simpleNav` |
| `partials/link-list-navigation.pug` | `+linkListNav` |
| `partials/pipe-separated-navigation.pug` | `+pipeSeparatedNav` |

The two files under `helper/` (`mixins.pug`, `setup.pug`) are shared internals
included by the partials; you never include them yourself.

```pug
include /vendor/plugin-navigation/partials/link-list-navigation

+linkListNav(app.nav.main.elements, 'nav--main')
```

The leading `/` makes the path resolve from your views folder — `theme/views/`
on a site scaffolded with `nera new` — regardless of where the including file
sits; there is no `theme/` or `views/` segment in the path. It requires
**Nera v4.3.0+**, which is when the renderer began setting Pug's `basedir`. On
older generators use a path relative to the including file instead, e.g.
`../vendor/plugin-navigation/partials/…` from `theme/views/layouts/layout.pug`.

`rootPath` (default `/`) is the directory that counts as the site root. It
decides when a link is marked with the active-path class: a page sitting
directly in the root has no parent section, so nothing is marked as its
ancestor.

Set it whenever your pages live under a shared prefix — a language prefix, or
a deployment into a subdirectory — otherwise a page directly inside that
prefix looks nested, and since every nav href shares the prefix, **the whole
menu** gets the active-path class:

```pug
//- Pages live at /de/…, so /de is this language's root
+linkListNav(app.nav.main_de.elements, 'nav--main', '/de')
```

`label` names the `<nav>` that `simpleNav` and `pipeSeparatedNav` render
(`aria-label`), so screen readers can tell your menus apart and `nera check`
reports no `a11y-nav-name`. It defaults to the translation key `Navigation`
(`t('Navigation')`, which falls back to the English word); give each menu on a
page its own label:

```pug
+simpleNav(app.nav.footer.elements, 'nav--footer', '/', t('Footer'))
```

`linkListNav` renders a `<ul>`, not a `<nav>`: wrap it in your own labelled
`nav(aria-label=…)`.

## 🛠️ Template Publishing

```bash
npx nera-navigation
```

copies eight files:

```
theme/views/vendor/plugin-navigation/
├── link-list-navigation.pug            # entry templates
├── pipe-separated-navigation.pug
├── simple-navigation.pug
├── partials/                           # the mixins
│   ├── link-list-navigation.pug
│   ├── pipe-separated-navigation.pug
│   └── simple-navigation.pug
└── helper/                             # shared by the partials
    ├── mixins.pug
    └── setup.pug
```

The destination is **theme-aware**: with a `theme/` folder (what `nera new` scaffolds) it is under `theme/views/`, and on an older site without one it is the root `views/vendor/plugin-navigation/`.

Publishing **skips** when `…/vendor/plugin-navigation/` already exists, so your edits are never overwritten, and so **upgrading the plugin never updates your published templates**. To pull in the current ones, discarding your changes to them:

```bash
npx nera-navigation --force
```

> **Upgrading from 2.x?** The class names live in these Pug files, so a site that published under 2.x keeps the old templates and `nav_class` will appear to do nothing. Run `--force` once to pick up the configurable class names.

## 🎨 Styling

The plugin uses BEM CSS methodology. These are the classes the templates
actually emit, with the default `nav_class: nav`:

```css
.nav { }                      /* link-list template only */
.nav--list { }                /* link-list template only */
.nav__item { }                /* link-list template only */
.nav__link { }                /* every template */
.nav__link--active { }        /* link matching the current page */
.nav__link--active-path { }   /* section link the page sits in */
```

Rename the whole family with `nav_class`, or override the two state classes
individually — see [Class names](#class-names).

Two things worth knowing:

- `simple-navigation` and `pipe-separated-navigation` emit a bare `<nav>`
  carrying only the `className` you pass to the mixin. The block, list and item
  classes come from the link-list template alone.
- The separator in `pipe-separated-navigation` is a literal `&nbsp;|&nbsp;`
  text node with no element around it, so it **cannot be styled**. Use the
  link-list template with CSS separators if you need to style it.

## 📊 Generated Output

The plugin itself writes data, not HTML. For this config

```yaml
elements:
    - href: /index.html
      name: Home
    - href: /about/index.html
      name: About
    - href: /about/me.html
      name: Me
```

it adds this to `app`:

```js
app.nav = {
    navClass: 'nav',
    activeClass: 'nav__link--active',
    activePathClass: 'nav__link--active-path',
    elements: [
        { href: '/index.html', name: 'Home', path: '/' },
        { href: '/about/index.html', name: 'About', path: '/about' },
        { href: '/about/me.html', name: 'Me', path: '/about' },
    ],
}
```

With [several navigations](#several-navigations), `elements` is `[]` and each one sits beside it:

```js
app.nav.main = {
    className: 'main-nav',
    elements: [{ href: '/index.html', name: 'Home', path: '/' }],
}
```

`navClass`, `activeClass` and `activePathClass` are always set, to your values or the defaults. A class key you set to a class name in the config is also there under its config name (`app.nav.nav_class`), as earlier versions wrote it; one left empty is not; templates read the camelCase ones. A site without `config/navigation.yaml` gets the default class names and `elements: []`, so the templates render an empty navigation.

The markup comes from whichever template or mixin you include.

For the same config, on the page `/about/me.html`, the shipped entry templates render the following (produced by running them and formatting the result the way `nera build` does):

```html
<!-- link-list-navigation.pug -->
<ul class="nav nav--list">
  <li class="nav__item"><a class="nav__link" href="/index.html">Home</a></li>
  <li class="nav__item"><a class="nav__link nav__link--active-path" href="/about/index.html">About</a></li>
  <li class="nav__item"><a class="nav__link nav__link--active" href="/about/me.html">Me</a></li>
</ul>
<!-- simple-navigation.pug -->
<nav aria-label="Navigation"><a class="nav__link" href="/index.html">Home</a><a class="nav__link nav__link--active-path" href="/about/index.html">About</a><a class="nav__link nav__link--active" href="/about/me.html">Me</a></nav>
<!-- pipe-separated-navigation.pug -->
<nav aria-label="Navigation"><a class="nav__link" href="/index.html">Home</a>&nbsp;|&nbsp;<a class="nav__link nav__link--active-path" href="/about/index.html">About</a>&nbsp;|&nbsp;<a class="nav__link nav__link--active" href="/about/me.html">Me</a></nav>
```

`Me` is the current page and gets `nav__link--active`. `About` points at the
index of `/about`, the section containing the current page, so it gets
`nav__link--active-path`. `Home` lives in the site root, which is never marked
as an ancestor. Only a link to a directory's index (`/about/index.html` or
`/about/`) stands for a section: on `/about/index.html`, `Me` gets no class.
The mixins produce the same markup, with any `className` you pass added to the
outer element.

## ⚠️ Warnings

Each problem prints one line and the build goes on:

```text
⚠️ plugin-navigation: config/navigation.yaml: skipping elements[1] — it has no "href".
⚠️ plugin-navigation: config/navigation.yaml: skipping main[0] — it has no "href".
⚠️ plugin-navigation: config/navigation.yaml: expected a list of elements under "footer", got string. Skipping.
⚠️ plugin-navigation: config/navigation.yaml: skipping the navigation "elements" — app.nav.elements is taken, give it another name.
⚠️ plugin-navigation: config/navigation.yaml: invalid elements "abc", using []
⚠️ plugin-navigation: config/navigation.yaml: invalid nav_class 5, ignoring it
⚠️ plugin-navigation: config/navigation.yaml: invalid active_class "", ignoring it
⚠️ plugin-navigation: config/navigation.yaml: ignoring unknown key "nav_clas"
⚠️ plugin-navigation: config/navigation.yaml: expected a mapping at the top level, using defaults
```

The position counts from 0: `elements[1]` is the second entry of the single navigation, `main[0]` the first of the navigation `main`.

## 🧩 Compatibility

-   **Nera**: v4.1.0 or later (the engine is `@nera-static/core` since 4.9; before that it was the cloned generator). The templates read `meta.fullPath`, which the generator began providing in 4.1.0. The root-absolute include shown above (`include /vendor/…`) needs v4.3.0 or later; on an older generator use a path relative to the including file. The `theme/` folder layout of the examples, what `nera new` scaffolds, needs v4.6.0 or later.
-   **Node.js**: 22.12.0 or later, whichever Nera version runs the plugin. `@nera-static/core` declares the same floor since 4.17.0; an older core also accepts an older Node, this plugin does not.
-   **`@nera-static/plugin-utils`**: `^1.10.0`, which brings the shared config reader and logger.
-   **Plugin API**: `getAppData()` writes `app.nav`. The plugin needs no place in `config/plugin-order.yaml`: it reads no page data and nothing another plugin writes.

## 🧪 Development

```bash
npm install
npm test
npm run lint
```

`npm test` runs the suite once, `npm run test:watch` in watch mode. `npm run lint` runs [`nera-stan`](https://www.npmjs.com/package/@nera-static/stan), the Nera style check. The tests cover the config, the entry checks, `app.nav`, the hook, the templates and mixins (rendered with Pug), the publish command and a throwaway site built with the real `@nera-static/core` in a temp directory.

## 🤝 Contributing

See the [Nera contributing guide](https://github.com/seebaermichi/nera/blob/main/CONTRIBUTING.md) and the [style guide](https://nera.js.org/docs/style-guide/). For this repo: bump the version and update `CHANGELOG.md` in the same commit as the change, and treat the config keys, `app.nav`, the template markup and its BEM class names as public contract, so changing any of them is a major release. The default class names are what every site published before 3.0.0 styles against. Releases publish from CI on a pushed `v*` tag.

## 📦 License

MIT, see [LICENSE](LICENSE).
