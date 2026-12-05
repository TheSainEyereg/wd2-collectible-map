# Save format and how to read it

## File structure

The PC save format has a Ubisoft Connect wrapper followed by a Disrupt `nbCF` tree. The first little-endian `u32` is `0x224` (548); the launcher wrapper occupies `0x228` bytes including that length field. The `nbCF` magic begins at byte `0x268` (616). Its 16-byte header contains the magic, version `3`, and two counts. The relationship between the second count and repeated/shared field payloads is not fully established. The 64 bytes between the launcher wrapper and `nbCF` have not been decoded.

Each node has a child count, a 32-bit CRC32 name hash, a field count, fields, and child nodes. A field has its own CRC32 name hash, a length, and byte payload. Counts below `0xFE` occupy one byte; `0xFF` introduces a 32-bit count; `0xFE` is a backward reference to previously written data. Integers used for player progression are little-endian and may occupy zero, one, two, or four bytes. An empty payload in an existing numeric field means zero. `helpers/save.mjs` reads the tree and checks that it ends at the file boundary. It never writes a save. The upstream [Gibbed.Disrupt binary-object parser](https://github.com/gibbed/Gibbed.Disrupt/blob/main/projects/Gibbed.Disrupt.FileFormats/BinaryObject.cs) describes the encoding; the independent [Universal Save Editor WD2 implementation](https://github.com/Lucasifium/universal-save-editor/blob/main/src/fmt/wd2.rs) identifies the player fields and wrapper.

## Recovering names

The game stores CRC32 hashes instead of field names. `tools/recover-save-hashes.mjs` extracts printable strings from the installed `bin/Disrupt_64.dll`, hashes them, and matches them against the hashes in a supplied save. The shipped `data/save-hash-names.json` resolves 363 of 364 distinct hashes; `ffffffff` is a sentinel. The names come from the game binary. A different game build or save may introduce hashes absent from this dictionary.

```sh
node tools/recover-save-hashes.mjs saves/my-copy.save /path/to/Watch_Dogs2/bin/Disrupt_64.dll > data/save-hash-names.json
```

Do not overwrite the shipped dictionary with output from an incomplete or unrelated game build. The tool prints the number of resolved hashes so coverage can be checked.

## Read a copy

```sh
node tools/inspect-save.mjs saves/my-copy.save
node tools/inspect-save.mjs saves/my-copy.save --branch PlayerProgression
node tools/inspect-save.mjs saves/my-copy.save --branch 7f9499bb
node tools/inspect-save.mjs saves/my-copy.save --tree > full-save-tree.json
node collectibles.mjs --mode stats --save saves/my-copy.save
```

The inspector's default output lists header values, `PlayerProgression` fields as raw hex, decoded headline progression, and top-level branches. `--branch` shows a named subtree; `--tree` shows every node and field. Both include the recovered names, raw payloads, and candidate unsigned-integer, float, three-float-vector, or ASCII decodings where the byte length allows them. These are candidate representations, not automatic claims about each field's meaning. Numeric payloads are little-endian; positions are three consecutive 32-bit floats, IDs are eight-byte values, and other fields may be floats, bitfields, strings, or opaque records.

### Player progression

The `PlayerProgression` node is hash `4163991b`. The game DLL resolves its fields as `Money` (`761e3ce0`), `SkillPoint` (`235d3359`), `Followers` (`06f97f04`), `OfficePlexCredential`, `TaxiStars`, `TotalMoney` (`1a7edcd6`), `TotalSkillPoint`, `TotalFollowers` (`5ba24e0d`), `TotalOfficePlexCredentials`, `TotalTaxiStars`, `bDefaultCurrencyAlreadyGiven`, `NumCompletedHackingDefenses`, `NumSuccessfulHackingDefenses`, `SaveGameRandomNumber`, and `fLastLootTruckEventPlayed`. The table shows money, followers, unspent skill/research points, and lifetime totals. It does not conflate current money with total earned.

The game does not store a separate follower level in this node. `helpers/progression.mjs` derives the base-game level from the 24 thresholds in `common.fat/generated/databases/generic/playerprogressionsystem_232d1c9e.obj` (0 through 5,774,000 followers). The same resource stores research-point awards per milestone. A mod that changes the thresholds can make this displayed base-game level differ from the game's actual level.

### Other top-level data

The root `WD2SaveGame` contains 25 named branches. Their names describe the stored subsystem; field names alone do not prove every payload's exact game behavior.

| Subsystem | Top-level branches found |
| --- | --- |
| Campaign and missions | `CampaignGameData`, `MissionGameData`, `SaveGamePCDescription`, `EvolvingWorldNarravite`, `ActionTrackingGameData` |
| Collectibles and discovery | `DiscoveryGameData`, `UIDiscoveryGameData`, `ScoutXTargetDataGameData`, `GraffitiGameData` |
| Vehicles and activities | `CarOnDemandGameData`, `RacingGameData`, `TaxiGameData`, `BountyHunterGameData`, `DynamicEventsGameData` |
| Media and interface | `MusicGameData`, `RadioGameData`, `NewnessGameData`, `SmartphoneGameData`, `GalleryGameData` |
| World and player state | `PlayerLastPositionGameData`, `EnvironmentGameData`, `EnvironmentWeatherGameData`, `NPCIdentityGameData`, `HackingGameData`, `FAASaveStateGameData` |

Within `CampaignGameData`, `PlayerCollectiblesCampaign` contains seven `CollectibleList` branches; `PlayerProgression` contains bought perks, unlocked survival guides, inventory, clothing, and other progression records. Mission state has separate `MainMissionSaveState` and identity/progression branches. The inspector exposes their complete tree without asserting that all opaque payloads have been semantically decoded.

## Collectible status signals

Statistics separate `Discovered` (state `03` in a recognized pending collectible group, still uncollected) from `Missing` (uncollected without confirmed discovery); both appear on the default missing-items map. `--discovered hide|faded` hides or dims discovered markers.

The eight-byte `possyselementPosSysElement` value (`c766e17e`) references `generated/databases/generic/possysdbelement.lib`. [discovery-definitions.json](../data/discovery-definitions.json) contains 449 game-derived element IDs/names and 81 discovery definitions from `common`, `patch`, and `patch2`, with source hashes. `discoverysettingsdb.lib` links `possyselementIconRevealed` (`86fd6d98`) to `possyselementIconAcquired` (`b9f06fc5`). The resolver derives its ID sets from these definitions. Revealed groups include `Components_Generic.Followers Component` (`16568e4603000080`) for research, `Components_Unique.UniqueComponents.LombardStreet` (`56c88b4603000080`) for Lombard Street Key Data, and `Collectibles.WD2_Collectibles.BrownPaperBag` (`68d1943203000080`), `ClothesBox` (`69d1943203000080`), `SportBag` (`6ad1943203000080`), and `SprayCanSet` (`6bd1943203000080`) for physical pickups.

Rebuild the game dictionary with `node tools/build-discovery-definitions.mjs /scratch/common /scratch/patch /scratch/patch2 > /tmp/discovery-definitions.json`, where the inputs are extracted archive directories. The builder expands shared node references and rejects conflicting definitions instead of guessing archive precedence.

| Save record | Meaning used here |
| --- | --- |
| `DiscoveredIcons` / hash `47236df3` | Children carry `EntityId` (`b78bec5b`), three-float position (`b894a04c`), discovery state (`39770f29`), and group ID (`c766e17e`). Acquired Research and Key Data use state `04` with group `c656177302000080`; revealed records use state `03` and a category-specific group. An icon ID alone is not collection proof. |
| `PickupEntities` / hash `7f9499bb` | Children carry `PickupEntity` ID (`384f3bf6`), matched to placed WLU objects for physical pickups. |
| `ProgressionTag` / hash `3fc3d093` | Saved progression tags used for unique vehicles. |
| `ResearchComponentsAcquired` / hash `0d87887b` | Component IDs and counts; cross-checks Key Data and research totals. |

The application joins these save IDs to `data/collectibles.json`; catalog membership and positions come from the game world, not a 100% save. The event layer also reads `CampaignGameData/SavedMissionState/FinishedMisions` (node hash `3890c4a5`), whose children hold four-byte `Mission` IDs (field hash `5fdacba0`). Those IDs are linked to event anchors through the installed game's `missionlist.lib`. Presence proves finished status for the linked mission; absence is unresolved, especially for repeatable or alternate activity flows. Song-source completion rules remain undecoded. The parser is scoped to the inspected PC version-3 tree and does not claim support for every platform or encrypted save wrapper.

For all 25 top-level subsystems and their observed child nodes, see [save-contents.md](save-contents.md).
