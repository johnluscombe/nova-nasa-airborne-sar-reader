# UAVSAR example products

All files are synthetic and may be redistributed with Nova. They contain no
real acquisitions. Install NASA Airborne SAR Reader before opening them.

Open `uavsar/synthetic-polsar.ann` to explore 16 layers: four complex SLC
polarizations, six MLC covariance terms, and six geocoded GRD terms. In Metadata,
use **UAVSAR layer** to switch measurements. Keep the annotation and referenced
rasters together, or ZIP the complete set for import.

Regenerate from this repository's root with:

```sh
python examples/data/uavsar/generate-uavsar.py
```

The generator requires NumPy and runs locally without downloads.
See [supported products](../../docs/uavsar.md) for numerical meanings and limits.
