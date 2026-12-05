# What the inspected save contains

The copied PC save has a `WD2SaveGame` root with 25 named top-level branches. The names below were recovered by CRC32 matching against the installed game DLL; they are not labels inferred from a finished save. The table lists direct child nodes found in this save. An empty branch can be a valid saved subsystem with no current data. Use `node tools/inspect-save.mjs saves/my-copy.save --branch NAME` to inspect any branch's raw fields and children.

| Top-level branch | Direct contents observed |
| --- | --- |
| `CampaignGameData` | `PlayerCollectiblesCampaign`, `PlayerProgression`, `PlayerAccessIds`, `FreeRoamingObjectivesSaveData`, `GameTimeSave`, `InteractiveObjects`, `CGalleryDefaultSaveData`, `PlayerInventory`, `PlayerLastSavedPosition`, `SavedMissionState`, `PlayerCollectibles`, `MissionActivationService` |
| `MusicGameData` | `MusicDBSaveState` → `DBSongs` |
| `RadioGameData` | `RadioStationSave` |
| `NewnessGameData` | `NewnessSaveData`: story, mission, vehicle, ScoutX, tutorial, research, song, clothing, printer, and leaderboard newness lists |
| `CarOnDemandGameData` | `CarsOnDemand` → `Cars`, `RecentOrders`; equipped paint-job field |
| `SmartphoneGameData` | `SmartphoneAppManagerSaveGameState` |
| `GraffitiGameData` | `GraffitiObjects` |
| `RacingGameData` | `RacingSaveData`, `TimeTrialsSaveData` |
| `TaxiGameData` | `TaxiSaveData` → history and started mission; average-rating and unlock fields |
| `DiscoveryGameData` | `DiscoveredIcons`; game IDs, positions, and icon groups |
| `UIDiscoveryGameData` | `IconsDiscovered` |
| `ActionTrackingGameData` | `ActionTrackingManagerSaveData` |
| `NPCIdentityGameData` | `MissionIdentity` |
| `EnvironmentGameData` | `EnvironmentManagerSaveGameState` |
| `EnvironmentWeatherGameData` | `EnvironmentWeatherManagerSaveGameState` |
| `PlayerLastPositionGameData` | No child or field in the inspected copy |
| `ScoutXTargetDataGameData` | `ScoutXSaveData` → `ScoutXTargetsSaveData` |
| `BountyHunterGameData` | `BountyHunter` |
| `GalleryGameData` | No child or field in the inspected copy |
| `EvolvingWorldNarravite` | `NarrativeSaveData`; spelling is the game's own symbol |
| `HackingGameData` | `OnlineHackingCampaign` |
| `FAASaveStateGameData` | `FAAManager` |
| `DynamicEventsGameData` | `DynamicEventSavedData` → `PlayedMissions`, `EventsSavedData`; hack/hunt/persecution/virus/convoy/loot-truck counters |
| `MissionGameData` | `MainMissionSaveState`, `MissionIdentityState`, `PlayerProgressionMission`, `PlayerMissionAccessIds` |
| `SaveGamePCDescription` | `MissionNameLocId` plus `PlayTime`, `Progression`, `WorldStoryId`, and `Date` fields |

Within `PlayerProgression`, the save holds current and lifetime currencies, followers, taxi stars, bought perks, unlocked guides, bought items, unique rewards, acquired research components, narrative intel, free-roam progression tags, conversation history, and unlocked content rewards. `PlayerInventory` is a separate branch. `PlayerCollectibles` contains `CollectibleEntities` and `EntityPersistenRewards`; `PlayerCollectiblesCampaign` contains seven `CollectibleList` branches. These similarly named branches are different structures and should not be collapsed into one count.

`CampaignGameData/SavedMissionState/FinishedMisions` contains one `Mission` ID per finished mission. The target copy has 158 such IDs. `data/local-events.json` links 18 positioned event anchors to mission IDs from the installed `missionlist.lib`; 16 occur in the target's finished list. The separate `MissionActivationService/Activation` branch tracks activation, not completion. See [local-events.md](local-events.md) for the two unresolved event IDs and the game-file matching evidence.

The inspector can output every node and field with its name hash, recovered name, raw hex, byte length, and candidate byte decodings. That is a complete *structural* read of this copy. Exact semantics for every mission bitfield, timestamp, opaque object ID, and activity payload have not been independently established. The map uses only status signals that have a game-file ID match and defensible collection meaning. See [save-format.md](save-format.md) for the binary encoding and status rules.
