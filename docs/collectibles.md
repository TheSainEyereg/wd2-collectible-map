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

The source map points and some names came from [Guides4Gamers](https://guides4gamers.com/watch-dogs-2/maps/world-map-san-francisco-bay/). World IDs, most positions, and the paper/sport bag distinction came from game files. A paint pickup is an unlockable object in the world; billboard-painting activities are not part of this category.

The WLU extractor recovers the ten gnomes and two special outfits directly. The catalog builder derives their display names from `garden_gnome` identifiers, the Gnome Outfit map point, and `wlu_data_shuffler_reward.wlu`.

Special outfits are separate from the 16 ordinary clothing pickups and use clothing icons with their names below. The Gnome Outfit object (`c193123808000080`) is only about three map pixels from a small money bag (`beb37f2e05000080`); the bag's collected mark does not establish that the outfit was collected. The Shuffler Outfit object (`70d0179609000080`) is a reward in `wlu_data_shuffler_reward.wlu`, not one of the ordinary clothing map points.

## Position conversion

The Bay SVG uses `(-x, y)` from the game's horizontal coordinates. Its `viewBox` handles the crop. For events and other records with only `mapPosition`, `helpers/coordinates.mjs` inverts the following calibration before reflecting X. Raster backgrounds use the stored 4608 × 6016 pixel positions directly:

```text
mapX = 2160.774011962463 - 0.7484970220844744*x + 0.00025844336474571954*y
mapY = 3012.4351845857145 - 0.000018751425389762488*x + 0.7484665344343896*y
```

This fit is specific to `map-clean.jpg`. Recheck alignment against landmarks such as Alcatraz and the Lombard Street switchbacks if the background, crop, or dimensions change.

## Status and uncertainty

`helpers/status.mjs` joins the catalog to the selected save by stable 8-byte IDs or progression tags. The 15 links in `data/catalog-overrides.json` derive from a 100% reference save and are reproducible with `tools/build-catalog-overrides.mjs`, game WLU files, and `items.lib`. The reference save is not a runtime dependency. `--show all` draws every catalog record without opening a save; `--show missing` hides collected records by default, while `--collected faded` displays them at reduced opacity.

Research and Key Data have separate revealed and acquired states. A revealed record has state `03` and a group defined in `discoverysettingsdb.lib`; an acquired record has state `04` and group `c656177302000080`. Only the acquired state counts as collected. A missing discovery record does not establish whether the location was revealed through another game system.

An unrecognized save icon with a usable position is added to that save's analysis as a provisional item. Unknown objects that are proven collected remain hidden from the default missing-items map. Statistics print a row for each unknown internal name. If the save has only an object ID and no game name, that ID is used as the internal designation. The full named-WLU scan found six `SVSM_*` objects: five are classified by their explicit suitcase, spray-can, or money-bag names; only `SVSM_R_11` remains an unknown pickup. Its ID occurs in `PickupEntities` and in an acquired discovery record, so it remains in the catalog despite its undecoded reward.

The eleven `Shazam_Speakers` instances are audio sources, not physical pickups. The save records songs separately in `MusicGameData/DBSongs` by `SongID`; the speaker instance IDs have no pickup records in the inspected saves. `Collectibles.PlaceHolderY_75` is about 0.02 map pixels from the Cable Car Mask pickup but has no pickup or discovery record of its own. These twelve objects remain in `data/world-entities.json` and the catalog's `excludedWorldObjects` audit list, but are absent from `items`, maps, and statistics. A raw-string audit of all WLU files found 333 `Collectibles.` occurrences; every occurrence aligns with a catalog item or an explicit exclusion within 4.1 map pixels, including ten that the strict entity extractor did not recover independently. Other mission-specific objects with words such as `Pickup` or `Reward` were inspected separately and are not automatically treated as free-roam collectibles.

The extractor includes every `SVSM_*` name and every `Collectibles.*` name it finds. The catalog builder preserves an unfamiliar `SVSM_*` object as an unknown pickup and an unfamiliar `Collectibles.*` object as an unresolved world object.

Reproduce the raw-name coverage audit against an extracted world archive with `node tools/audit-collectibles.mjs /path/to/extracted/wlu`. The audit reads every `Collectibles.` occurrence with the observed WLU position pattern and requires a catalog item or explicit exclusion within five pixels; it exits with an error and lists any unmatched occurrence.

| Internal `SVSM_*` object | Catalog type | Map pixel |
| --- | --- | --- |
| `SVSM_R_01_SprayCanSet_Easy` | Paint pickup | (1660, 4927) |
| `SVSM_R_10_SprayCanSet` | Paint pickup | (1535, 4903) |
| `SVSM_R_03_BlackSuitcase_Easy` | Research point | (1203, 4907) |
| `SVSM_R_02_BlackSuitcase_Hard` | Research point | (1719, 4979) |
| `SVSM_FZ_01_BrownPaperBag_Easy` | Small money bag | (1386, 5097) |
| `SVSM_R_11` | Unknown pickup | (1624, 4879) |

`SVSM_R_11` is an entity in `wlu_data_near2683.wlu` at byte offset `4880`, with world position `(718.121, 2493.950, 68.201)` and ID `698ca77905000080`. A targeted version-5 parse using the [FCB format description](https://github.com/wrenchcore/disrupt/blob/main/fcb/fcb.go) shows that its `hidFakeArchetypeId` (`c5732ea8250029a3`) resolves to the `DiscoverablePickupObject` archetype in `patch2`'s `entitylibrary.fcb`. The instance has graphic and event components but no instance-level `CRewardComponent`. The shared archetype has a reward component with an empty `RewardLists` node. By comparison, the nearby `SVSM_R_01_SprayCanSet_Easy` instance has a reward component referencing item `6325084005000080`, named `RCSkins.Rewards.FlyingDrone.RCPaint_Reward_SFCulture_06` in `items.lib`. No corresponding item reference is present in the decoded `SVSM_R_11` instance. This identifies its pickup archetype but does not establish whether other game logic grants a reward. The catalog retains its internal name and position without guessing a reward.
