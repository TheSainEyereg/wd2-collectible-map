# Collectible catalog and coordinates

## Catalog construction

`tools/extract-world-entities.mjs` scans extracted `san_francisco` WLU files for named objects and world positions. `tools/build-catalog.mjs` classifies the recognized objects and writes `data/collectibles.json`. This catalog is local and does not depend on a completed save. The target save is consulted only when a requested view needs collection state.

| Catalog kind | Evidence used for type | Status signal currently used |
| --- | --- | --- |
| Research points and Key Data | WLU names including `BlackSuitcase`, `WiFiSniffer`, `EncryptedDrive`, and `ctOSSecurityBreach`; external map category resolves ambiguous names. | Discovery object ID with acquired group `c656177302000080` and state `04`. |
| Paint unlocks | Placed `SprayCanSet` objects, matched to paint-pickup map points. | Pickup object ID. |
| Clothing | Placed `ClothesBox` objects. | Pickup object ID. |
| Small and large money bags | `BrownPaperBag` and `SportBag` instance names, respectively. | Pickup object ID. |
| Gnomes and special outfits | `garden_gnome` and special `ClothesBox.E_Egg` instances. | Pickup object ID. |
| Unique vehicles | Game-file ID plus researched map point; `items.lib` supplies the associated progression tag. | Progression tag in the save. |
| Unknown physical pickup | A WLU object and matching save pickup ID whose reward type is not established. | Pickup object ID. |
| Unknown world object | A placed object in the game's `Collectibles.` namespace whose collection rule is not established. | Unresolved; shown provisionally. |
| Song-source objects | `Shazam_Speakers` WLU objects. | Unresolved; no collected/missing claim. |

The source map points and some names came from [Guides4Gamers](https://guides4gamers.com/watch-dogs-2/maps/world-map-san-francisco-bay/). World IDs, most positions, and the paper/sport bag distinction came from game files. A paint pickup is an unlockable object in the world; billboard-painting activities are not part of this category.

The ten gnomes and two special outfits were first identified as pickup IDs absent from ordinary discovery icons in a reference save. A one-off Node command then read their positions from extracted WLU files into `world-pickup-locations.json`. The full WLU extractor now recovers all twelve directly, so that intermediate list was removed. The catalog builder derives their display names from `garden_gnome` identifiers, the Gnome Outfit map point, and `wlu_data_shuffler_reward.wlu`; the reference save is not needed to rebuild them.

## Position conversion

The game stores a 3D position in world units. The project converts horizontal game coordinates `(x, y)` to pixels on the current 4608 × 6016 background using the fitted affine transform in `helpers/coordinates.mjs`:

```text
mapX = 2160.774011962463 - 0.7484970220844744*x + 0.00025844336474571954*y
mapY = 3012.4351845857145 - 0.000018751425389762488*x + 0.7484665344343896*y
```

This is a calibration to the current external map image, **not** a projection formula taken from the game engine. Against independent save discovery positions, 341 matched points had a median and 95th-percentile difference of zero pixels and a maximum difference of 6.9 pixels. The calibration must be redone if the map background, crop, or dimensions change.

## Save comparison and uncertainty

The friend's copied `saves/vaz/2.save` confirms that the ID-presence bug also affects Key Data. Of the 24 catalog entries, 13 have acquired state `04` and group `c656177302000080`, one (Lombard Street, ID `86d90dfe02000080`) has unacquired state `03` and group `56c88b4603000080`, and ten have no discovery-icon record. The latter ten cannot be assigned a finer discovery stage from this branch alone. An ID-only resolver would incorrectly report 14 collected; the current state/group resolver reports 13 collected and 11 missing, matching the 13 positive non-generic entries in `ResearchComponentsAcquired`. The missing SVG contains Lombard Street and 11 Key Data markers; the collected SVG excludes it and contains 13. Both SVGs passed XML validation. Reproduce the counts with `node collectibles.mjs --mode stats --save saves/vaz/2.save`, and inspect the raw records with `node tools/inspect-save.mjs saves/vaz/2.save --branch DiscoveredIcons`. The source save was not modified; SHA-256: `43aed2a65194470ac1b3bef8ddd33ddcf7215240fcde22464ee18977faf17e4d`.

`helpers/status.mjs` joins the catalog to the selected save by stable 8-byte IDs or progression tags. A 100% reference save supplied the original ID-to-map-point links for the 15 records in `data/catalog-overrides.json`; `tools/build-catalog-overrides.mjs` now reproduces those links from an extracted `.save`, game WLU files, and `items.lib`. That save is not a runtime dependency. `--show all` in map mode draws every catalog record without opening any save. `--show missing` hides collected records by default; `--collected faded` also draws acquired records at reduced opacity.

A discovered research icon is not necessarily an acquired point. In the inspected current save, six known research IDs have discovery state `03` and group `16568e4603000080`; they remain missing on the map. Acquired research and Key Data records use state `04` and group `c656177302000080`. Across the previous copy, current copy, and complete reference save, the acquired research-icon counts are 93, 102, and 112, while the saved research-component totals are 96, 105, and 115. The consistent three-point offset supports this interpretation but does not establish what grants those three additional points.

An unrecognized save icon with a usable position is added to that save's analysis as a provisional item. Eleven song-source records, including two DLC objects, and the `Collectibles.PlaceHolderY_75` world object are retained with unresolved status because their collection rules are not decoded. They are shown on the missing-items map with a question-mark marker and their internal WLU names. Unknown objects that are proven collected remain hidden from that default map. Statistics print a row for each unknown internal name. If the save has only an object ID and no game name, that ID is used as the internal designation. The full named-WLU scan found six `SVSM_*` objects: five are classified by their explicit suitcase, spray-can, or money-bag names; only `SVSM_R_11` remains an unknown pickup. A raw-string audit of all WLU files found 333 `Collectibles.` occurrences; every occurrence aligns with a catalog record within 4.1 map pixels, including ten that the strict entity extractor did not recover independently. Other mission-specific objects with words such as `Pickup` or `Reward` were inspected separately and are not automatically treated as free-roam collectibles.

The extractor now includes every `SVSM_*` name and every `Collectibles.*` name it finds. The catalog builder preserves an unfamiliar `SVSM_*` object as an unknown pickup and an unfamiliar `Collectibles.*` object as an unresolved world object, rather than silently dropping it.

Reproduce the raw-name coverage audit against an extracted world archive with `node tools/audit-collectibles.mjs /path/to/extracted/wlu`. The audit reads every `Collectibles.` occurrence with the observed WLU position pattern and requires a catalog point within five pixels; it exits with an error and lists any unmatched occurrence.

| Internal `SVSM_*` object | Catalog type | Map pixel |
| --- | --- | --- |
| `SVSM_R_01_SprayCanSet_Easy` | Paint pickup | (1660, 4927) |
| `SVSM_R_10_SprayCanSet` | Paint pickup | (1535, 4903) |
| `SVSM_R_03_BlackSuitcase_Easy` | Research point | (1203, 4907) |
| `SVSM_R_02_BlackSuitcase_Hard` | Research point | (1719, 4979) |
| `SVSM_FZ_01_BrownPaperBag_Easy` | Small money bag | (1386, 5097) |
| `SVSM_R_11` | Unknown pickup | (1624, 4879) |

The unknown pickup is marked collected by the inspected target save, so it appears in the all/collected views but not on the default missing view. The catalog retains its internal name and position without guessing its reward.
