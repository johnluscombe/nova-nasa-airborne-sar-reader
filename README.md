<img src="public/icons/nova-nasa.png" alt="Nova NASA icon" width="96" height="96" />

# NASA Airborne SAR Reader

[![CI](https://github.com/johnluscombe/nova-nasa-airborne-sar-reader/actions/workflows/ci.yml/badge.svg)](https://github.com/johnluscombe/nova-nasa-airborne-sar-reader/actions/workflows/ci.yml)
[![Coverage](/../coverage/coverage.svg)](/../coverage/coverage-summary.json)

**Explore UAVSAR polarimetry in Nova.**

Open **NASA/JPL UAVSAR PolSAR SLC, MLC, and GRD** products from their local
annotation and binary files. Switch layers without leaving the image window,
and use [Nova](https://github.com/johnluscombe/nova)'s shared scientific tools
to inspect complex channels and covariance terms.

![Product opened in Nova with scientific image tools](docs/images/reader.png)

Synthetic UAVSAR-layout data with layer selection, source-distance axes, and
percentile statistics. This is not a NASA acquisition.

## What you can do

- Choose among the 16 supported SLC, MLC, and GRD layers from Metadata.
- Inspect phase, amplitude, source samples, slices, histograms, and regional statistics.
- See along-track/cross-track or latitude/longitude axes when the annotation supports them.

| Product | What you can explore                                      |
| ------- | --------------------------------------------------------- |
| **SLC** | HH, HV, VH, and VV complex channels.                      |
| **MLC** | Real diagonal and complex cross-covariance terms.         |
| **GRD** | Ground-range terms with supported geographic coordinates. |

## Add it to Nova

1. Obtain the built plugin directory (`dist/` when building from source).
2. In Nova, open **Home → Settings → Plugins → Open Plugins Folder**.
3. Copy the **entire directory** into its own subdirectory there, then restart Nova.
4. Use **Add Image** or drag a supported product into the workspace.

Nova manages the Python interpreter and this plugin's dependencies. The first
use may require network access to prepare them; users do not need to configure
a Python virtual environment. Advanced interpreter overrides are described in
the [development guide](docs/development.md).

Keep the `.ann` annotation and its referenced binary layers together.

## Scope

The current scope is **UAVSAR PolSAR**, not every NASA airborne radar instrument.
Stored values are preserved; no extra calibration, noise correction, or
polarimetric decomposition is inferred. Native UAVSAR crop writing is unavailable;
display exports remain available. See [product scope](docs/uavsar.md) and the
[synthetic examples](examples/data/README.md).

## Build and try locally

Use Node.js 24 or newer:

```sh
npm ci
npm run build
```

Then, from a matching Nova checkout:

```sh
NOVA_DEV_PLUGINS_DIRECTORY=../nova-nasa-airborne-sar-reader/dist npm run dev
```

Restart Nova after rebuilding a plugin. The vendored SDK archive allows a
standalone build without an adjacent SDK checkout.

## Learn more

- [Developer format guides: file structures and reader parsing](docs/formats/README.md)
- [Development, testing, coverage, and screenshot regeneration](docs/development.md)
- [Synthetic example products](examples/data/README.md)
- [Nova plugin documentation](https://github.com/johnluscombe/nova/blob/main/docs/image-plugins.md)

The coverage badge reports this repository's TypeScript and Python test coverage;
it does not measure format completeness or include Playwright GUI execution.
