# Save subsystem layout

The PC `WD2SaveGame` tree has 25 named top-level branches in the 100% reference save. Their names come from CRC32 matches in the installed game DLL. The table lists direct child nodes in that tree. An empty branch can be a valid subsystem with no current data. Use `node tools/inspect-save.mjs saves/my-copy.save --branch NAME` to inspect any branch's raw fields and children.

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
| `PlayerLastPositionGameData` | Empty in the reference save |
| `ScoutXTargetDataGameData` | `ScoutXSaveData` → `ScoutXTargetsSaveData` |
| `BountyHunterGameData` | `BountyHunter` |
| `GalleryGameData` | Empty in the reference save |
| `EvolvingWorldNarravite` | `NarrativeSaveData`; spelling is the game's own symbol |
| `HackingGameData` | `OnlineHackingCampaign` |
| `FAASaveStateGameData` | `FAAManager` |
| `DynamicEventsGameData` | `DynamicEventSavedData` → `PlayedMissions`, `EventsSavedData`; hack/hunt/persecution/virus/convoy/loot-truck counters |
| `MissionGameData` | `MainMissionSaveState`, `MissionIdentityState`, `PlayerProgressionMission`, `PlayerMissionAccessIds` |
| `SaveGamePCDescription` | `MissionNameLocId` plus `PlayTime`, `Progression`, `WorldStoryId`, and `Date` fields |

Within `PlayerProgression`, the save holds current and lifetime currencies, followers, taxi stars, bought perks, unlocked guides, bought items, unique rewards, acquired research components, narrative intel, free-roam progression tags, conversation history, and unlocked content rewards. `PlayerInventory` is a separate branch. `PlayerCollectibles` contains `CollectibleEntities` and `EntityPersistenRewards`; `PlayerCollectiblesCampaign` contains seven `CollectibleList` branches. These similarly named branches are different structures and should not be collapsed into one count.

`CampaignGameData/SavedMissionState/FinishedMisions` contains `Mission` IDs for finished missions. `data/local-events.json` links 18 positioned event anchors to mission IDs from the installed `missionlist.lib`. The separate `MissionActivationService/Activation` branch tracks activation, not completion. See [local-events.md](local-events.md) for the game-file matching evidence.

The inspector outputs nodes and fields with name hashes, recovered names, raw hex, byte lengths, and candidate byte decodings. This is a structural read; exact semantics for every mission bitfield, timestamp, opaque object ID, and activity payload are not established. The map uses status signals with game-file ID matches and documented collection meaning. See [save-format.md](save-format.md) for binary encoding and status rules.
