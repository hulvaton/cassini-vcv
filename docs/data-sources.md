# Data sources

> **Mostly out of date since the pivot on Fri 27 Nov.** These sources are for the earlier sea direction. Space data for the power-line product is listed in [tech-handover.md](tech-handover.md) and the `alan-vcv` README.

The live AIS feed and EMODnet were tested on 27 Nov 2026. Rows marked "not yet tested" still need checking.

| Source | What | Licence | Status |
|---|---|---|---|
| Fintraffic Digitraffic | Live AIS for the Baltic / Finnish waters (~1,000 vessels) | CC BY 4.0 | ✅ works, **no history API** |
| EMODnet Human Activities WFS | Pipelines (Balticconnector, Nord Stream 1/2) | Open | ✅ works, **no power or telecom cables in the Gulf of Finland** |
| Manual GeoJSON | Approximate routes for Estlink 1/2, C-Lion1, Helsinki–Tallinn telecom cables | We draw them | to do |
| OpenSanctions / EU list | ~673 EU-listed shadow-fleet vessels (IMO numbers) | CC BY-NC (fine for a non-commercial demo) | not yet tested |
| Copernicus Data Space Ecosystem | Sentinel-1 GRD (IW, VV+VH), ~daily revisit with S1C+S1D | Copernicus open | needs a CDSE account + OAuth client |
| Global Fishing Watch API | Historical tracks, AIS-off events, SAR detections (coverage of non-fishing vessels unclear) | Non-commercial only | not yet tested, optional |

## Commands to try

**Live vessel positions:**

```bash
curl -s --compressed -H "Digitraffic-User: cassini-espoo-team" "https://meri.digitraffic.fi/api/ais/v1/locations" | head -c 600
```

The response is GeoJSON, with `mmsi, sog, cog, heading, navStat, timestampExternal` on each feature. The `Accept-Encoding: gzip` header (that's what `--compressed` sends) is **required**.

**Vessel metadata (IMO, name, ship type, destination):**

```bash
curl -s --compressed -H "Digitraffic-User: cassini-espoo-team" "https://meri.digitraffic.fi/api/ais/v1/vessels" | head -c 600
```

**Pipelines in the Gulf of Finland:**

```bash
curl -s "https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:pipelines&outputFormat=application/json&bbox=59,22,60.8,30.5,urn:ogc:def:crs:EPSG::4326" | head -c 600
```

## Gotchas

- **Digitraffic has no AIS history.** We start recording to SQLite as soon as possible, so that we have about 40 hours of our own history by Sunday.
- **No free historical AIS exists for the Estlink 2 incident.** The replay is therefore a *reconstructed scenario*, and it has to be clearly labelled in the UI and the pitch.
- **GNSS jamming and spoofing are common in the Gulf of Finland,** so expect impossible jumps in AIS positions.
- **Sentinel-1 data arrives hours after each pass.** Precompute the SAR detections for the demo rather than computing them live.
- **Venue Wi-Fi may fail during the pitch.** The demo needs an offline mode that runs from cached data.
