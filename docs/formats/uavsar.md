# UAVSAR PolSAR: annotation plus binary layers

## What is stored

A UAVSAR PolSAR package contains a text `.ann` annotation and separately stored
binary rasters. The annotation supplies filenames, dimensions, encodings, units,
and coordinate origins/increments. Binary rasters carry no self-describing image
header in the supported layout, so the same bytes cannot be decoded correctly
without the matching annotation.

```text
collection.ann
├── slcHH / slcHV / slcVH / slcVV → complex .slc files
├── mlcHHHH / mlcHVHV / mlcVVVV → real .mlc power terms
├── mlcHHHV / mlcHHVV / mlcHVVV → complex .mlc cross-products
└── corresponding grd* entries → .grd layers and EQA grid annotations
```

| Layer family           | Meaning                              | Accepted source storage                         |
| ---------------------- | ------------------------------------ | ----------------------------------------------- |
| SLC HH/HV/VH/VV        | Complex scattering channels          | little-endian complex64 (`<c8`), 8 bytes/sample |
| MLC/GRD HHHH/HVHV/VVVV | Real diagonal covariance/power terms | little-endian float32 (`<f4`), 4 bytes/sample   |
| MLC/GRD HHHV/HHVV/HVVV | Complex cross-products               | little-endian complex64 (`<c8`)                 |

An already detected power term is not an I/Q amplitude. A cross-product is
complex covariance information, not another scattering channel or normalized
coherence. This distinction determines which shared numerical scaling path runs.

## Parsing from a selected file

[`provider.py`](../../backend/provider.py), `matches()`, claims `.ann`, `.slc`,
`.mlc`, and `.grd`; `open_reader()` creates
[`UavsarReader`](../../backend/readers/uavsar.py). Its constructor performs the
following steps before mapping samples:

1. `annotation()` bounds the file to 5 MiB, reads UTF-8 with optional BOM, strips
   semicolon comments, splits at the first `=`, and separates optional `(units)`
   from each key. Keys/units are normalized to lowercase; duplicate keys and
   malformed key syntax fail rather than silently overriding an earlier value.
2. `products()` walks SLC, then MLC, then GRD, with a fixed term order. Referenced
   files must be local relative paths of the matching extension, resolved inside
   the annotation directory. Missing downloads are omitted from available layers.
3. Opening an `.ann` exposes its available layers. Opening a binary searches at
   most 256 local `*.ann` candidates and requires **exactly one** annotation that
   references that exact resolved file; similarity of names is not enough.
4. The one-based layer selection chooses a concrete `(kind, term, file)` entry.
   SLC/complex cross-products use `*_mag` dimension fields; diagonals use `*_pwr`.
   SLC may fall back to `slc_amp` when `slc_mag` dimensions are absent.
5. Required `set_rows/set_cols` must be integral and positive. The configured
   source-pixel limit is checked when nonzero. Sample-size/format fields must
   match the supported dtype, byte order must be LITTLE ENDIAN, and header/trailer
   byte counts must be zero.
6. The file must contain exactly `rows * columns * dtype.itemsize` bytes. Only
   then is it mapped with `np.memmap(..., mode="r", shape=(rows, columns))`.

The complex format-name whitelist also accepts `COMPLEX*8`,
`COMPLEX_MAGNITUDE`, and `COMPLEX_PHASE` (or an absent value); the actual byte
reader still maps complex64 components, not an amplitude/phase lookup encoding.
Real aliases are `REAL*4`, `FLOAT32`, or absent. The file-size and dtype checks
remain the decisive storage constraints.

A window read copies the requested positive-stride slices, promotes complex data
to complex128 or real data to float64, and makes nonfinite samples unavailable.
`close()` explicitly closes the map. The annotation's shape is never replaced
with the downsampled preview dimensions.

## Coordinates and source selection

`axes()` supports SCX and EQA annotations with explicit compatible units:

```text
row_coordinate(i) = row_addr + i * row_mult
column_coordinate(j) = col_addr + j * col_mult
```

SCX uses Along-track/Cross-track in meters; EQA uses Latitude/Longitude in degrees.
Origins must have `m`/`deg` units and increments `m/pixel`/`deg/pixel`; increments
must be finite and nonzero. The supplied origin is used without a half-pixel
shift. Unsupported or incomplete coordinates remain pixel indices. SCX values
are annotation-relative source distances, not an independently geocoded map.

`output_info()` publishes layer names and one-based selection through Nova's
shared band contract. Saved selections depend on deterministic ordering; adding
or removing downloaded files changes that inventory. The plugin does not assume
all 16 supported layer types are always present.

[`src/references.ts`](../../src/references.ts), `referencedFiles()`, separately
collects safe annotation-owned companion paths for Nova's import/ZIP handling.
It is not a replacement binary validator; Python verifies the selected source.

## Numerical meaning and metadata

No extra calibration, normalization, gain/offset, thermal-noise subtraction, or
polarimetric decomposition is applied. Diagonal values are used directly. Power
scaling on a complex cross-product computes its squared magnitude, not the
original channel's backscatter power. Annotation calibration flags are retained
as metadata rather than treated as instructions to modify samples.

The summary reports the selected file/term, encoding, interpretation, and useful
annotation fields. Raw metadata returns the annotation text, not the binary data.
Native UAVSAR cropping/writing is unavailable: exporting a display raster does
not create a new annotation/binary acquisition package.

## Tests and unsupported layouts

- [Source tests](../../tests/python/uavsar-reader.test.py): all 16 layer types,
  exact values, coordinates, reference validation, dimensions, and encodings.
- [Raw metadata](../../tests/python/raw-metadata.test.py),
  [worker integration](../../tests/python/worker.test.py), and
  [synthetic inventory](../../examples/data/README.md).
- [User-facing scope](../uavsar.md).
- [NASA/JPL PolSAR format](https://uavsar.jpl.nasa.gov/science/documents/polsar-format.html)
  and [annotation example](https://uavsar.jpl.nasa.gov/science/documents/example_polsar.ann.txt).

Compressed Stokes `.dat`, segmented products, other NASA instruments, InSAR
packages, height/incidence/slope layers, and arbitrary RGB composites are not
implemented by this parser. Test examples are synthetic, not certified NASA
acquisitions.
