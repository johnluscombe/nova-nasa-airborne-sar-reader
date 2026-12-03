<img src="public/icons/nova-nasa.png" alt="Nova NASA icon" width="96" height="96" />

# NASA Airborne SAR Reader

[![CI](https://github.com/johnluscombe/nova-nasa-airborne-sar-reader/actions/workflows/ci.yml/badge.svg)](https://github.com/johnluscombe/nova-nasa-airborne-sar-reader/actions/workflows/ci.yml)
[![Coverage](/../coverage/coverage.svg)](/../coverage/coverage-summary.json)

A separately installed Nova plugin for NASA/JPL UAVSAR PolSAR products.
The plugin ID is `nova.nasa-airborne-sar-reader`. The initial release supports
UAVSAR SLC, MLC, and GRD layers described by local `.ann` annotations; it does
not claim support for other NASA airborne SAR instruments.

The plugin owns annotation pairing, layer decoding, metadata, and coordinates.
Nova supplies generic previews, statistics, histograms, pixels, slices, regions,
color scales, and exports through its injected scientific toolkit. Native
UAVSAR crop writing remains unsupported; display exports remain available.

## Build and install

Use Node 24 or newer:

```sh
npm ci
npm test
```

Copy or symlink the entire `dist` directory into
`<userData>/plugins/nasa-airborne-sar-reader`, then restart Nova. For macOS
**development mode**, that directory is normally
`~/Library/Application Support/Nova-development/plugins/`. Installed Nova uses
`~/Library/Application Support/Nova/plugins/`. `NOVA_DEV_PROFILE` can override
the development profile location.

Alternatively, from Nova's app repository:

```sh
NOVA_DEV_PLUGINS_DIRECTORY=../nova-nasa-airborne-sar-reader/dist npm run dev
```

Symlink each plugin into the development profile to use multiple plugins at once.
Rebuild a plugin and restart Nova after changes.

The default `parameters.python: "auto"` uses Nova's Python service to prepare
this plugin's `requirements.txt`. You can configure an existing virtual
environment's Python executable in the installed `plugin.json`. Set
`managedDependencies: false` only if that interpreter already has the required
NumPy and Pillow packages. No SarPy, SARkit, or rasterio dependency is required.

## Tests and examples

```sh
npm test
NOVA_SCIENTIFIC_TOOLKIT=/path/to/nova/src-electron/electron-assets/scientific/backend \
  /path/to/venv/bin/python scripts/test-python.py
```

Python integration tests require the matching Nova scientific toolkit; no Nova
source imports are compiled into the TypeScript plugin. The toolkit protocol
currently follows the Nova prerelease rather than an independently versioned
Python SDK. The TypeScript SDK remains pinned to its local 0.1.0 archive.
Nova's `npm run sdk:refresh` refreshes all adjacent SDK consumers.

[Supported products and limitations](docs/uavsar.md) describe the current scope.
[Examples](examples/data/README.md) contain synthetic products for all 16 tested
layers. These are not real acquisitions or evidence of full-format compliance.
Old unreleased workspaces using `nova.uavsar` should have their images added again.

This is a local repository with no remote or publication configured.

## GUI tests

Product-specific Playwright tests live in `tests/e2e`. Download the Nova GUI
host with `npm run test:host`, then run `npm run test:e2e`. Set
`NOVA_TEST_PYTHON` to an interpreter with this plugin's requirements installed.
The download uses authenticated `gh` access to `johnluscombe/nova` Actions
artifacts; CI uses `NOVA_GUI_TOKEN` when cross-repository access is private.
Pin a build with `NOVA_GUI_RUN_ID`.

For local development, run `npm run test:host:pack` in Nova, then
`NOVA_TEST_HOST=../nova npm run test:host` here. See Nova's
[plugin testing guide](https://github.com/johnluscombe/nova/blob/main/docs/plugin-testing.md)
for setup, dependencies, and host version details.

## Coverage

Run `npm run test:coverage` for HTML, JSON, and LCOV reports under `coverage/`.
Open `coverage/index.html` for the report links and repository line percentage.
CI uploads a `repository-coverage` artifact and publishes the README badge from
successful `main` builds. Pull requests report coverage without publishing badges.
The first successful CI run creates the `coverage` branch. The badge is a repository-hosted SVG with a relative branch link, so it works
with private repositories and forks without a public badge service.

Install `requirements-dev.txt` into the same Python interpreter used by the
tests, then set `NOVA_TEST_PYTHON` to that interpreter when needed. The command
runs the existing Node tests and Python integration suites, collecting Python
subprocesses through an opt-in startup hook. It does not modify your interpreter
or the normal test commands. Plugin requirements must also be installed.

The badge combines covered/total TypeScript and Python lines, not an average of
percentages. TypeScript uses c8/Istanbul with compiler source maps; Python uses
coverage.py with source and packaged backend paths merged. Untested source files
are included. Dependencies, the Nova toolkit, tests, and generated copies are
excluded. `coverage/repository-summary.json` records each language's counts.

For readers, download the GUI toolkit with `npm run test:host` first or set
`NOVA_SCIENTIFIC_TOOLKIT` to a local Nova scientific/backend directory. Playwright
still runs separately; its GUI execution is not included in this coverage number.
