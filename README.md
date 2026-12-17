# Vegetation and land surface temperature in Panimbang

**Pandeglang Regency, Banten, Indonesia · 2022 and 2026**

For my GIS research project at Universitas Winaya Mukti, I used Google Earth Engine and ArcGIS to compare vegetation and land surface temperature (LST) across Panimbang District, including the area around the Tanjung Lesung Special Economic Zone. In both observation periods, locations with higher vegetation index values tended to have cooler surfaces.

[Earth Engine script](scripts/panimbang.js) · [Step-by-step guide](Methods-Panimbang.txt) · [Run the analysis](#run-the-analysis)

## Reported results

| Indicator | 2022 | 2026 | Change |
|---|---:|---:|---:|
| Mean land surface temperature | 33.63 °C | 35.15 °C | +1.52 °C |
| Share of the study area above 35 °C | 33.9% | 50.3% | +16.4 percentage points |
| Pearson correlation between NDVI and LST | −0.605 | −0.695 | Stronger negative association |

The area without vegetation increased by **186.11 ha**. In the 2026 observation period, more than half the study area exceeded 35 °C. The periods cover different months, so seasonal effects may explain part of the difference. Satellite observations measure surface temperature. Air temperature can differ.

## Maps and scatterplots

Open an image for a closer look. In the original map legends, *sangat rendah*, *rendah*, *sedang*, *tinggi* and *sangat tinggi* mean very low, low, moderate, high and very high. On vegetation maps, greener areas indicate denser vegetation.

| 2022 | 2026 |
|---|---|
| **Land surface temperature** | **Land surface temperature** |
| [![Surface temperature in 2022](assets/lst-2022.png)](assets/lst-2022.png) | [![Surface temperature in 2026](assets/lst-2026.png)](assets/lst-2026.png) |
| **Vegetation index** | **Vegetation index** |
| [![NDVI in 2022](assets/ndvi-2022.png)](assets/ndvi-2022.png) | [![NDVI in 2026](assets/ndvi-2026.png)](assets/ndvi-2026.png) |
| **NDVI versus LST** | **NDVI versus LST** |
| [![Scatterplot for 2022](assets/scatterplot-2022.png)](assets/scatterplot-2022.png) | [![Scatterplot for 2026](assets/scatterplot-2026.png)](assets/scatterplot-2026.png) |

## Methods

1. I clipped Landsat 8 Collection 2 Level 2 composites to the district boundary after masking clouds, cirrus and cloud shadows.
2. I calculated the normalized difference vegetation index (NDVI) from near-infrared and red bands and estimated LST using the emissivity procedure in the report.
3. I mapped each variable in five classes and tested their association using Pearson correlation and a two-sided t-test. The correlation alone cannot establish causation.

## Run the analysis

1. Upload the 2024 Panimbang boundary to [Earth Engine](https://code.earthengine.google.com/) as a table asset. For a shapefile, package the .shp, .shx, .dbf and .prj files in one ZIP.
2. Import the asset as `panimbangBoundary`. Paste [panimbang.js](scripts/panimbang.js) into the editor and choose **Run**.
3. Inspect the map and check scene counts, statistics and charts in **Console**. Start exports under **Tasks**. The script writes rasters and CSV tables to the `LST` folder in Google Drive.

## Reproduction notes

The results above come from the final report. The script adapts Appendix 1, pages 51–70. The reported numbers have yet to be independently reproduced in Earth Engine.

- **Dates.** Table 3.1 lists two full years. The appendix uses January 1 through December 30, 2022, and January 1 through June 29, 2026. [Earth Engine excludes the end date](https://developers.google.com/earth-engine/apidocs/ee-imagecollection-filterdate).
- **Composites.** The appendix uses the median of all matching scenes after pixel masking. Set `useTwoScenes` to `true` to test the two least cloudy scenes described in Chapter III.
- **Band processing.** The appendix uses raw digital numbers for NDVI and treats ST_B10 as brightness temperature before applying an emissivity adjustment. The [Landsat 8 catalog](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC08_C02_T1_L2) identifies ST_B10 as surface temperature. The extra correction may shift estimates. The script preserves the appendix calculation for comparison. The guide explains how to process a new study.
- **Thresholds and samples.** The report says above 35 °C. The script includes exactly 35 °C in the highest class. It targets 5,000 pixels for correlation and 2,000 for each scatterplot, with seed 1. The large-sample critical value is 1.96.
