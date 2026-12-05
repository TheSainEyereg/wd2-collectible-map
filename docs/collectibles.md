# Collectible catalog and coordinates

## Catalog construction

`tools/extract-world-entities.mjs` scans extracted `san_francisco` WLU files for named objects and world positions. `tools/build-catalog.mjs` classifies the recognized objects and writes `data/collectibles.json`. The catalog comes from game-world data; a selected save supplies collection state at runtime.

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

The WLU extractor recovers the ten gnomes and two special outfits directly. The catalog builder derives their display names from `garden_gnome` identifiers, the Gnome Outfit map point, and `wlu_data_shuffler_reward.wlu`.

Special outfits are separate from the 16 ordinary clothing pickups and use clothing icons with their names below. The Gnome Outfit object (`c193123808000080`) is only about three map pixels from a small money bag (`beb37f2e05000080`); the bag's collected mark does not establish that the outfit was collected. The Shuffler Outfit object (`70d0179609000080`) is a reward in `wlu_data_shuffler_reward.wlu`, not one of the ordinary clothing map points.

## Position conversion

The game stores a 3D position in world units. The project converts horizontal game coordinates `(x, y)` to pixels on the current 4608 × 6016 background using the fitted affine transform in `helpers/coordinates.mjs`:

```text
mapX = 2160.774011962463 - 0.7484970220844744*x + 0.00025844336474571954*y
mapY = 3012.4351845857145 - 0.000018751425389762488*x + 0.7484665344343896*y
```

This is a calibration to the current external map image, **not** a projection formula taken from the game engine. Recheck alignment against independent map landmarks if the background, crop, or dimensions change.

## Status and uncertainty

`helpers/status.mjs` joins the catalog to the selected save by stable 8-byte IDs or progression tags. The 15 links in `data/catalog-overrides.json` derive from a 100% reference save and are reproducible with `tools/build-catalog-overrides.mjs`, game WLU files, and `items.lib`. The reference save is not a runtime dependency. `--show all` draws every catalog record without opening a save; `--show missing` hides collected records by default, while `--collected faded` displays them at reduced opacity.

Research and Key Data have separate revealed and acquired states. A revealed record has state `03` and a group defined in `discoverysettingsdb.lib`; an acquired record has state `04` and group `c656177302000080`. Only the acquired state counts as collected. A missing discovery record does not establish whether the location was revealed through another game system.

An unrecognized save icon with a usable position is added to that save's analysis as a provisional item. Eleven song-source records, including two DLC objects, and the `Collectibles.PlaceHolderY_75` world object are retained with unresolved status because their collection rules are not decoded. They are shown on the missing-items map with a question-mark marker and their internal WLU names. Unknown objects that are proven collected remain hidden from that default map. Statistics print a row for each unknown internal name. If the save has only an object ID and no game name, that ID is used as the internal designation. The full named-WLU scan found six `SVSM_*` objects: five are classified by their explicit suitcase, spray-can, or money-bag names; only `SVSM_R_11` remains an unknown pickup. A raw-string audit of all WLU files found 333 `Collectibles.` occurrences; every occurrence aligns with a catalog record within 4.1 map pixels, including ten that the strict entity extractor did not recover independently. Other mission-specific objects with words such as `Pickup` or `Reward` were inspected separately and are not automatically treated as free-roam collectibles.

The extractor includes every `SVSM_*` name and every `Collectibles.*` name it finds. The catalog builder preserves an unfamiliar `SVSM_*` object as an unknown pickup and an unfamiliar `Collectibles.*` object as an unresolved world object.

Reproduce the raw-name coverage audit against an extracted world archive with `node tools/audit-collectibles.mjs /path/to/extracted/wlu`. The audit reads every `Collectibles.` occurrence with the observed WLU position pattern and requires a catalog point within five pixels; it exits with an error and lists any unmatched occurrence.

| Internal `SVSM_*` object | Catalog type | Map pixel |
| --- | --- | --- |
| `SVSM_R_01_SprayCanSet_Easy` | Paint pickup | (1660, 4927) |
| `SVSM_R_10_SprayCanSet` | Paint pickup | (1535, 4903) |
| `SVSM_R_03_BlackSuitcase_Easy` | Research point | (1203, 4907) |
| `SVSM_R_02_BlackSuitcase_Hard` | Research point | (1719, 4979) |
| `SVSM_FZ_01_BrownPaperBag_Easy` | Small money bag | (1386, 5097) |
| `SVSM_R_11` | Unknown pickup | (1624, 4879) |

The catalog retains the unknown pickup's internal name and position without guessing its reward.
