# Game archives and binary objects

## Archive layout

The installed Windows game stores most resources in matching `.fat` and `.dat` files under `data_win64/`. The `.fat` file is the index; the `.dat` file contains the resource bytes. The local `common.fat`, `patch2.fat`, and `worlds/san_francisco/san_francisco.fat` all identify as FAT5, table V11, Win64, compression V6, and name hash V70 when inspected with [disrupt-bigfile](https://github.com/hashadex/disrupt-bigfile). Archive paths below are paths *inside* those archives, not loose files in the installed game directory. A file in a later patch archive may supersede one in an earlier archive; this project has not fully reconstructed game load precedence.

| Archive | Relevant content found locally |
| --- | --- |
| `common.fat` / `common.dat` | General item and reward databases, UI textures, map geometry and model references. |
| `patch2.fat` / `patch2.dat` | `worlds/san_francisco/generated/entitylibrary.fcb` and `entitylibrary_rt.fcb`, including collectible archetype names. |
| `worlds/san_francisco/san_francisco.fat` / `.dat` | Thousands of generated world-unit files under `worlds/san_francisco/generated/wlu/`. |

`common.fat/generated/databases/generic/playerprogressionsystem_232d1c9e.obj` is a version-3 `nbCF` object. Its repeated milestone records contain a follower threshold under field hash `597f4ab6` and a research-point award under `5bd62df5`. The observed thresholds run from 0 to 5,774,000 followers and define the base-game level calculation used by the table. `playerprogressionnode.lib` contains research/perk definitions, not the current player's save values.

The catalog was built from world-unit files, with `data/world-entities.json` retaining the source WLU filename and byte offset for each extracted object. `data/catalog-overrides.json` links a small set of game IDs to externally researched map points where the extractor did not recover a usable coordinate. The runtime catalog is `data/collectibles.json`. A complete `--all` scan of the installed archive produced 11,844 positioned named objects, including 325 with `Collectibles.*` in their extracted names. A separate raw-string audit found 333 occurrences of the `Collectibles.` prefix in WLU files. Ten occurrences were not recovered as their own strict-pattern entity record because of ID references or longer prefixed names. All ten align with catalog records within 4.1 map pixels, including the manually linked objects. This verifies coverage of the observed namespace occurrences, not every possible marker class in every game build. The scan also found two additional `DLC_Shazam_Speakers` sources, now retained provisionally.

To reproduce the scan, extract the world archive to a scratch directory with `disrupt-bigfile unpack --fat /path/to/data_win64/worlds/san_francisco/san_francisco.fat --output /scratch/wd2-world`, then pass `/scratch/wd2-world/worlds/san_francisco/generated/wlu` to the project tools. The extracted archive is large; it is not needed at runtime or stored in this project.

## The `nbCF` object tree

The `.lib` and `.fcb` resources inspected here use the `nbCF` magic followed by a version, flags, and object/value counts. Nodes have a child count, a 32-bit name hash, a value count, hashed field names, byte payloads, and child nodes. Counts use one byte when below `0xFE`; `0xFF` introduces a 32-bit count, while `0xFE` introduces a reference. Values can be shared through backward references. [Gibbed.Disrupt's BinaryObject implementation](https://github.com/gibbed/Gibbed.Disrupt/blob/main/projects/Gibbed.Disrupt.FileFormats/BinaryObject.cs) documents the count and reference scheme.

Locally observed examples:

- `generated/databases/generic/items.lib` and `rewarditemlists.lib` start with `nbCF` version 3.
- `worlds/san_francisco/generated/entitylibrary.fcb` in `patch2` contains `nbCF` version 5 after an 8-byte wrapper.
- A sampled WLU starts with a 16-byte wrapper followed by `nbCF` version 5, flags `0x40`.

`helpers/save.mjs` handles the version-3-style tree needed for the inspected save and `.lib` files. It is **not** a general version-5 WLU/entity-library decoder. `tools/extract-world-entities.mjs` instead recognizes the observed WLU entity record pattern: an 8-byte object ID, length-prefixed ASCII name, `00 01 ?? 0c`, and three little-endian 32-bit position floats. This pattern was checked against save/map positions, but it does not decode every field of a WLU object. The first two WLU coordinates are horizontal world coordinates; the third is height.

## Override WLU inspection

The 15 override links were initially derived by matching icon IDs and positions from a [Nexus 100% reference save](https://www.nexusmods.com/watchdogs2/mods/220) to external map points. Each ID was subsequently found in its specified game WLU file. The reference save is a catalog-regeneration input, not a runtime input or proof that every discovered research icon awards its research point. Rebuild the links from an extracted `.save` file, the extracted San Francisco WLU directory, and `common.fat/generated/databases/generic/items.lib` with:

```sh
node tools/build-catalog-overrides.mjs /path/to/complete.save /path/to/extracted/wlu /path/to/items.lib
```

The tool selects unique nearby save icons for the eight research and seven vehicle map points, confirms every ID occurs in one WLU file, and reads vehicle progression tags from `items.lib`. Its vehicle-category-to-internal-type mapping is explicit in the tool; this association is not independently encoded beside the world IDs in the inspected game resources. It rejects missing or ambiguous matches before writing `data/catalog-overrides.json`.

All 15 files named by `data/catalog-overrides.json` were found in the installed `san_francisco.fat` archive and extracted with `disrupt-bigfile`. Each specified 8-byte ID occurs in its WLU file exactly once. For all seven unique-vehicle IDs, three little-endian float32 values starting 24 bytes before the ID give plausible world positions. After the project's affine conversion, they fall 1.6–6.9 pixels from their corresponding external map points. This is strong evidence that the vehicle positions can be obtained from the game files; the current catalog builder still uses the external points and has not been changed to parse that record layout.

The eight research IDs are not one uniform record type. `7fad022c80a01ac2` is beside the named `Collectibles.EncryptedDrive_Hackable_134` record and a world position. Other IDs occur beside closed-circuit boxes, firewall-deactivation boxes, junction boxes, or a VR access node and interaction events. A blind search for nearby float triples gives ambiguous positions; one research ID has no plausible triple within 512 bytes of its occurrence. These files do contain useful links and neighboring positions, but the inspected bytes do not yet establish a general rule for choosing the actual research marker position or classifying every ID from WLU alone. A version-5 WLU structure decoder, or corroborating game resource that defines research map markers, is needed before removing those eight external point links.

A follow-up checked the extracted `common.fat` and `patch2.fat` resources for a complete replacement for the override file. None of the 15 world IDs appears in their scanned `.lib`, `.obj`, `.fcb`, `.wlu`, or `.pkgres` files; the world IDs occur in the San Francisco WLU files instead. The seven vehicle progression tags occur in `progressiontag.lib`, `items.lib`, and `availabilityrules.lib`; `items.lib` names their vehicle types. The tags do not occur in the corresponding extracted WLU files. Thus the inspected game resources independently expose vehicle locations and tag definitions, but do not yet expose the instance-to-tag association currently recorded by the overrides. Moving that association into source code or the generated catalog would only conceal the same manual mapping. The override file remains necessary for a reproducible build until a native link or a verified inference rule is found.

## Where collectible definitions live

World-unit files contain placed instances such as `Collectibles.Discoverable_PickupObject_Interactive.BrownPaperBag_86`, `...SportBag_84`, `...SprayCanSet`, `...ClothesBox`, research objects, and Key Data objects. Their IDs and positions are instance data. `entitylibrary.fcb` contains archetype names including `GamePlay.Collectibles.Discoverable_PickupObject_Interactive.BrownPaperBag` and `...SportBag`; it is a candidate source for shared behavior and reward configuration, but its version-5 fields have not yet been decoded here. `items.lib` describes item definitions, while `rewarditemlists.lib` contains reward-list definitions. A placed object, its archetype, its reward list, and its awarded item are different layers; matching names alone does not establish a complete reward chain.

See [collectibles.md](collectibles.md) for catalog construction and [rewards.md](rewards.md) for observed money-reward records.

## Save symbols and activity anchors

`bin/Disrupt_64.dll` contains plaintext names for the game's save nodes and fields. Matching their CRC32 hashes to the copied save resolved 363 of 364 distinct hashes; `ffffffff` is the remaining sentinel. The derived dictionary and repeatable tool are described in [save-format.md](save-format.md).

The world archive also contains `domino/user/san_francisco/missions/` Lua bytecode, invasion-of-privacy animation assets, and WLU activation layers. The garage rescue example has a `WorldStories.IOP05_StoryIcon_0` anchor in `wlu_data_iop05_activation.wlu` and a `BlackHole_Object_IOPGarageSuicideBlackHole` in `wlu_data_iop05_main.wlu`. The activation position is used on the optional event map. See [local-events.md](local-events.md) for the other anchors and their limits.
