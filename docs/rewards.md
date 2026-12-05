# Money-bag rewards

## Direct observations from game files

The following records were read from the installed game's `common.fat` / `common.dat`, using the generic `nbCF` tree parser in `helpers/save.mjs`. Hashes below are raw field or object hashes; an unknown hash is not assigned an invented name.

| Resource | Observed record |
| --- | --- |
| `generated/databases/generic/rewarditemlists.lib` | `FoundBags.CashBag`, ID `142dc2c602000080`, has one item reference `d44ac2c602000080` with a 32-bit float `1.0`. |
| Same resource | `FoundBags.ValuablesBag`, ID `152dc2c602000080`, has ten item references (`de4cc2c602000080` through `e74cc2c602000080`), each with a float `1.0`. |
| `generated/databases/generic/items.lib` | Those ten references resolve to named valuable items including antique coins, bracelets, pendants, rings, and watches. |
| `generated/databases/generic/items.lib` | Item ID `d44ac2c602000080` is named `Cash.CashPile3` and has descriptor text `ItemDescriptorCashPile`. A nested record contains one byte `01` and floats `0.5` and `2.0` under field hashes `6d13b544` and `511e8a1d`. |
| Same resource | Other cash-pile definitions exist. For example, `Cash.CashPile1` has corresponding floats approximately `0.1` and `0.25`; `Cash.CashPile0` has approximately `0.15` and `0.3`. |
| `generated/databases/generic/rewardintervalamountlists.lib` | Defines `RewardInterval.Hacking` and `RewardInterval.Looting`; the latter contains byte values `01`, `02`, and `03`. Their role in a bag payout is not established. |

The installed `entitylibrary.fcb` also names shared `BrownPaperBag` and `SportBag` archetypes. The placed world objects are in WLU files. A byte search found neither `FoundBags` list ID nor its observed 32-bit hash value in any of the 5,581 extracted WLU files. The list IDs were also absent from the scanned `entitylibrary.fcb` bytes and other extracted `.lib`/`.fcb`/`.obj` files, apart from the reward-list definition itself. The references may use another representation or reside in a different configuration layer.

## What this establishes

The game has distinct reward-list definitions for cash and valuables, and a cash reward item with two numeric parameters. This supports a data-driven reward path. It does **not** establish the exact dollar amount for any particular placed bag, the meaning of the two floats, whether the amount is randomized, or which list every paper/sport bag uses. A guide's reports of different bag amounts do not substitute for the missing object-to-reward mapping. The project's `cashAmount` field therefore remains unset until an exact, reproducible amount is established. The renderer can display that field once it is reliable.

To finish the mapping, decode the version-5 collectible archetype and instance fields, identify the reward-list reference for each placed object, then determine how `ItemDescriptorCashPile` turns its parameters into currency. Controlled before/after pickup saves could validate the result but should not replace game-file evidence.

The [Prima collectible guide](https://primagames.com/eguides/watch-dogs-2-eguide/training/part-4-mission-and-progression/collectibles-rewards) independently notes that some money-bag pickups contain valuables that must be sold at a pawnshop.
