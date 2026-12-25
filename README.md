# Watch Dogs 2 collectible map

A small Node.js ESM utility that draws Watch Dogs 2 collectible locations on a clean SVG map and prints a progress table from a copied PC save. Its catalog is built from game-world data; the selected save supplies collection state. The application never writes to a save.

> [!WARNING]
> Game-file research for this project was conducted with LLM assistance and may contain errors.

The app adds markers directly to the included [Bay SVG](assets/watch-dogs-2-map.svg), generated with [wd2-map-renderer](https://github.com/Vazgen005/wd2-map-renderer).

## Find and copy a save

The following examples are for the Steam release. Replace `<UbisoftAccountId>` and `<save-number>` with the values on your system; numbered files may include `1.save`, `2.save`, and others.

### Linux (Steam with Proton)

```text
~/.local/share/Steam/steamapps/compatdata/447040/pfx/drive_c/Program Files (x86)/Ubisoft/Ubisoft Game Launcher/savegames/<UbisoftAccountId>/3619/<save-number>.save
```

The `compatdata` [location may differ](https://github.com/ValveSoftware/Proton/wiki/Proton-FAQ#how-does-proton-manage-wine-prefixes) if the game is installed on another drive.

### Windows (Steam)

```text
C:\Program Files (x86)\Ubisoft\Ubisoft Game Launcher\savegames\<UbisoftAccountId>\3619\<save-number>.save
```

For a standalone Ubisoft Connect installation, the game directory is usually `2688` instead of `3619`; on Linux, find it under the prefix where Ubisoft Connect is installed. Other editions and launcher setups can use different directories. See [PCGamingWiki's save locations](https://www.pcgamingwiki.com/wiki/Watch_Dogs_2#Save_game_data_location) for other installations.

You can copy the active `.save` file into this project's `saves/` directory, for example as `saves/my-copy.save`, and pass that path with `--save`.

## Run

Node.js 18 or newer is required for the CLI. There is one application entry point and no runtime dependencies. Run from the project directory:

```sh
node collectibles.mjs --mode map --save saves/my-copy.save
node collectibles.mjs --mode stats --save saves/my-copy.save
node collectibles.mjs --mode map --show all --out output/all.svg
node collectibles.mjs --mode map --show all --events --out output/all-with-events.svg
node collectibles.mjs --mode map --events --collected faded --save saves/my-copy.save
```

Each map run writes an SVG and a self-contained HTML file beside it. For example, open `output/all.html` directly in a browser after generating `output/all.svg`. The HTML works offline, even if you move it without the SVG.

Drag to pan, scroll or pinch to zoom, and hover or tap a marker for details. Open **Collectibles** to filter categories. Use the arrow keys to pan, `+` and `-` to zoom, and `Home` to fit the map.

The controls, filters, and tooltips follow your system’s light or dark theme. Use the moon or sun button to switch themes for the current page. Map and marker colors stay the same.

The default map shows missing items and provisional unresolved objects. Collected items are hidden unless `--collected faded` is used. Save-based maps and statistics require `--save FILE`; `--show all` draws the full catalog without opening a save. `--events` adds positioned local-story markers and their names.

| Option | Meaning |
| --- | --- |
| `--mode map\|stats` | Generate SVG and HTML maps or print a statistics table |
| `--show missing\|all\|collected` | Choose collectible records for the map |
| `--collected hide\|faded` | Hide collected markers or show them faded on a missing-items map |
| `--discovered hide\|faded` | Hide discovered markers or show them faded on a missing-items map; omit to keep them fully visible |
| `--events` | Add event markers to the map or a separate event table to stats |
| `--icon-size PIXELS` | Set marker size from 8 to 128; default 44 |
| `--save FILE` | Read a copied save; required except for `--mode map --show all` |
| `--catalog JSON` | Use another local catalog; default `data/collectibles.json` |
| `--map IMAGE` | Use a `wd2-map-renderer` SVG or supply a calibrated 4608 × 6016 JPEG/PNG |
| `--out FILE` | Choose either map path (`.svg` or `.html`); the other uses the same base name. In stats mode, save the table here. |

## What is mapped

The catalog contains research points, Key Data, weapon and equipment paint pickups, clothing, small and large money bags, unique vehicles, gnomes, special outfits, and unknown game-world objects. Unresolved objects appear provisionally with internal names. Paper and sport money bags use different symbols. Exact cash payouts are omitted because the per-location reward path has not been decoded. The catalog combines positioned game-world objects with documented map links where direct coordinates were unavailable; game builds and DLC may differ.

The default SVG uses native game map geometry. The optional raster background and standard icon art come from [Guides4Gamers](https://guides4gamers.com/watch-dogs-2/maps/world-map-san-francisco-bay/). See [map assets](docs/map-assets.md) for details.

SongSneak speaker sources and a co-located world placeholder are excluded from the collectible map; their game-world records remain available for auditing.

## Inspect or rebuild data

```sh
node tools/inspect-save.mjs saves/my-copy.save
node tools/inspect-save.mjs saves/my-copy.save --branch PlayerProgression
node tools/inspect-save.mjs saves/my-copy.save --tree > full-save-tree.json
node tools/extract-world-entities.mjs /path/to/extracted/wlu
node tools/build-catalog-overrides.mjs /path/to/complete.save /path/to/extracted/wlu /path/to/items.lib
node tools/build-catalog.mjs /path/to/extracted/wlu
```

The inspector prints named save fields and raw bytes; [save-format.md](docs/save-format.md) explains the binary layout and [save-contents.md](docs/save-contents.md) lists every top-level subsystem in the inspected copy. To rebuild the optional event layer, scan all WLU names with `--all`, extract `missionlist.lib` from `patch2.fat`, and run `tools/build-local-events.mjs` as described in [local-events.md](docs/local-events.md). To rebuild the external background and icons, run `node tools/prepare-map.mjs`; that tool needs ImageMagick and network access. Archive extraction requires a separate reader such as [disrupt-bigfile](https://github.com/hashadex/disrupt-bigfile).

For code style checks, install the development dependencies with `pnpm install` and run `pnpm lint`.

## Layout

| Path | Purpose |
| --- | --- |
| `collectibles.mjs` | Single application CLI entry point |
| `helpers/` | Save parsing, progression, status, coordinates, SVG, and table logic |
| `tools/` | Separate extraction, inspection, map-preparation, and research utilities |
| `data/` | Game-derived catalog, local event anchors, source records, and recovered save names |
| `assets/` | SVG background and standard marker art |
| `docs/` | Technical evidence and decoding notes |
| `saves/` | Copied saves (in .gitignore) |
| `output/` | Generated SVGs, offline HTML viewers and optional tables (in .gitignore) |

Technical notes: [game archives](docs/game-archives.md), [collectibles and coordinates](docs/collectibles.md), [local events](docs/local-events.md), [save format](docs/save-format.md), [save contents](docs/save-contents.md), [money rewards](docs/rewards.md), and [map assets](docs/map-assets.md).
