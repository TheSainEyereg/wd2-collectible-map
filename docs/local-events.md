# Invasion-of-privacy and local story anchors

## Game-file evidence

The installed `san_francisco.fat` archive contains WLU activation layers named `wlu_data_iop...activation.wlu` or `...activation_iop.wlu`. Eighteen of those layers contain a positioned `StoryIcon` entity. `tools/build-local-events.mjs` selects these entities from the full named-WLU scan and writes `data/local-events.json` with the game ID, position, internal name, WLU filename, and byte offset. It also links each anchor to a mission record in `patch2.fat/generated/databases/generic/missionlist.lib`. The optional `--events` map layer draws them with orange eye symbols.

The garage rescue is anchored by `WorldStories.IOP05_StoryIcon_0` at map pixel `(4178, 3489)` in `wlu_data_iop05_activation.wlu`. `wlu_data_iop05_main.wlu` has a nearby `BlackHole_Object_IOPGarageSuicideBlackHole` at approximately `(4171, 3492)`. The anchor is about 70 pixels from an independently mapped Elmhurst point on the same background. The game's animation filenames also use `iop_004_garage_suicide`; the differing numeric labels are retained as observed rather than normalized by guesswork. The [Elmhurst player account](https://gamefaqs.gamespot.com/boards/191233-watch-dogs-2/74578139) and [walkthrough](https://kontrollerkorner.blogspot.com/2016/11/watch-dogs-2-guide-and-levelmission.html) independently describe the garage event in southwest Elmhurst.

The other selected activation anchors cover `IOP01`, `IOP08`, seven `IOP09` ATM stages, `IOP12`, `IOP20`, and IOP-linked light-world-story stages. Labels below their markers use names found in nearby game WLU objects: `IOPDanceFailBlackHole`, `IOPExerciseFailBlackHole`, `IOP_ATMHack_40DG`, `IOPSwatTheSwatterBlackHole`, `IOPChildsPlayBlackHole`, `Whistleblower`, `ulc_zodiackiller`, `Security_IOP_Shadow_Cam`, and `HighPriceToPay`. Two anchors lack a verified descriptive name and retain their exact internal `StoryIcon` names. Some are parts of ordinary side operations rather than standalone hidden scenes.

## Save completion signal

`missionlist.lib` stores a mission record with a string name in field `9d8873f8` and a four-byte mission ID in field `b9295cc7`. Its activation child normally carries the WLU `StoryIcon` ID in field `691bc43f`. This links 17 anchors directly to mission IDs. `L36M020` uses `ffffffffffffffff` instead of the icon ID in that field; its unique activation name `L36M020_Activation_IOP` matches the WLU layer name, providing the eighteenth link. `IOP08` shares an anchor ID with `L21M010`; the exact `IOP08` mission name selects `80d5b2dc`, avoiding the unrelated finished `L21M010` record.

The target save's `CampaignGameData/SavedMissionState/FinishedMisions` branch (`3890c4a5`, preserving the game's spelling) contains `Mission` (`5fdacba0`) IDs. Sixteen of the 18 linked IDs occur there. `IOP08` (`80d5b2dc`) and `L13M030_Main` (`ee1b6f7f`) do not. Absence from this list is **not proof** that an event was never played; other activity flows may not write this finished-mission record. The map only hides events whose IDs are explicitly present in `FinishedMisions`; all other linked events remain visible as unresolved. If that save branch is absent, every event stays unassessed and visible.

With `--events`, the default missing view omits confirmed finished events. `--collected faded` adds them at reduced opacity and writes `output/missing-with-collected-and-events.svg` by default; `--show collected` displays only confirmed finished events. `--show all` remains catalog-only and shows all 18 events without reading a save. Other story completion signals have not been decoded.

## Rebuild and display

`--mode stats --events` adds a separate event table with names, codes, `Completed` / `Unresolved` statuses, and its own totals.

```sh
node tools/extract-world-entities.mjs /path/to/extracted/wlu /tmp/all-wlu-entities.json --all
node tools/build-local-events.mjs /tmp/all-wlu-entities.json /path/to/patch2/generated/databases/generic/missionlist.lib
node collectibles.mjs --mode map --show all --events --out output/all-with-events.svg
```

The extractor's `--all` output includes ordinary world props and should stay outside the project. The builder retains only activation `StoryIcon` entities. Extract `patch2.fat` into a scratch directory to supply the mission list; neither extracted archive nor reference save is required when running the normal map CLI.
