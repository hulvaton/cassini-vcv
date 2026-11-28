# How we use space data

For the submission form ("how you use space data", "APIs used"). Written 28 Nov 2026 by the tech lead's side. Every row says whether it is **real** (ran on real data this weekend) or **simulated**. Numbers and method: [`analysis/README.md`](../analysis/README.md).

## Short version, for the form

Copernicus picks where to fly, Galileo flies it, and Copernicus is also the map the drone navigates by when Galileo is jammed.

- **Copernicus Sentinel-2** finds where forest or ground cover has disappeared within 100 m of a power line. Real: all 705 km of 400 kV line in the console, summer 2025 against summer 2026, 157 changes.
- **Copernicus Sentinel-1** radar gives a second opinion on each change and a date range for it. Real: every pass since June 2025 over all 157.
- **ESA WorldCover** (made from Sentinel-1 and Sentinel-2) is the forest mask of the scan and the reference map of the drone's camera navigation.
- **Galileo** High Accuracy Service and OSNMA authentication position the drone on patrol. Simulated in the mission replay.

## Copernicus

| Data | Used for | Status | Where |
|---|---|---|---|
| Sentinel-2 L2A, 10 m (bands B04, B08, B12, scene classification) | Finding changes near lines: day-of-year paired scenes of two summers, NBR and NDVI drop | **Real**, 705 km | `analysis/scan_s2.py` |
| Sentinel-1 RTC, VH backscatter | Confirming each change and dating it: the patch against the forest around it, every pass | **Real**, 157 changes; 71 confirmed, 61 dated (median range 90 days) | `analysis/radar.py` |
| ESA WorldCover 2021, 10 m | Forest mask for the scan | **Real** | `analysis/scan_s2.py` |
| Sentinel-2 and WorldCover as the drone's reference map | ALAN matches the downward camera against it when Galileo is jammed or distrusted | Measured on Copernicus data in `alan-vcv`; **simulated** in the mission replay. *Product lead to confirm the wording and numbers.* | `alan-vcv` |

What the satellite step proves and does not:

- Checked against 60 patches of unchanged forest: radar confirmed 0 of 60, and 46 of 55 clear fellings.
- It sees felling, clearing and earthworks of 0.1 ha or more. It does not see one machine or one fallen tree.
- Optical detection works June to September at this latitude. A change in October is found the following June. Radar alone did not find fresh fellings reliably in our test.
- Which changes are real was judged from the pictures by an AI model. No human has checked them yet.

## Galileo

| Service | Used for | Status |
|---|---|---|
| High Accuracy Service (HAS) | The drone's position on patrol, target about 20 cm | **Simulated** in the mission replay |
| OSNMA authentication | Detecting spoofing: when it fails, or Galileo and the camera disagree, the drone distrusts GNSS | **Simulated** |
| Open service | Fallback when HAS has not settled | **Simulated** |

No Galileo signal was received or processed this weekend. What we measured instead is how exact a repeat pass has to be (Draft; one real pass at 100 m compared with itself at known offsets, `analysis/README.md`): the picture comparison gives no false alarms while two passes are within 3.4 m of each other, and many once they are 7 to 14 m apart. A tighter setting, the kind that could pick out low-contrast objects, holds only within about 1.4 m. The team's own hand-flown repeat was 5 to 16 m off. Ordinary GNSS (2 to 5 m) is at the edge of the first limit and outside the second; HAS's 20 cm target is well inside both.

## Not space data

| Data | Used for |
|---|---|
| OpenStreetMap | Line routes, roads, towns, the console's map |
| Finnish Forest Centre felling declarations (CC BY 4.0) | An independent check of the satellite findings, and telling announced work from unannounced. **Checking only; the team decides whether it goes in the pitch.** |

## APIs and services

| API or service | What we get from it | Account |
|---|---|---|
| Earth Search STAC, Element 84, on AWS (`earth-search.aws.element84.com/v1`) | Sentinel-2 L2A scenes, read in place as cloud-optimised GeoTIFF | No |
| Microsoft Planetary Computer STAC and its token service | Sentinel-1 RTC | No |
| ESA WorldCover public bucket on AWS | WorldCover 2021 tiles | No |
| Finnish Forest Centre open data (`avoin.metsakeskus.fi`) | Felling declarations per region | No |
| OpenStreetMap, through the Overpass API | Lines, roads, towns | No |
| Claude Opus 5.5 on Amazon Bedrock, EU region | Optional: naming what a drone picture comparison found | AWS |

## Libraries

- **Analysis (Python):** rasterio (GDAL), numpy, shapely, pyproj, requests, Pillow, OpenCV, pymavlink, anthropic.
- **Console (TypeScript):** React, Vite, MapLibre GL, Turf.
- **Navigation (`alan-vcv`):** see its `requirements.txt`. *Product lead to list.*
- **Mission files:** QGroundControl plan format, for PX4.

## Credit lines

Contains modified Copernicus Sentinel data 2025–2026. ESA WorldCover 2021, CC BY 4.0. Map data © OpenStreetMap contributors. Felling declarations: Finnish Forest Centre, CC BY 4.0.
