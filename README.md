# Cybervlachos's Combat Tracker

Standalone 5e combat tracker and table map for the Dark Sun Chronicles table. It runs in the browser, keeps its own save, and can take characters from the DM Toolkit or the Player Companion.

Live site: [cybermorf.github.io/Cybervlachos-s-Combat-Tracker](https://cybermorf.github.io/Cybervlachos-s-Combat-Tracker/)

## What it does

### Combat

- Initiative list with HP, AC, initiative, and conditions.
- A turn is split into start of turn, movement, action, bonus action, and end of turn. Movement does not have to finish before the action.
- Action budget follows level and multiclass (Extra Attack, Action Surge, Haste). Casting a leveled spell spends that action. Weapon attacks and spells share it.
- Cover applies to attacks. Half cover gives the target +2 AC and three-quarters +5, per 5e. The hit and miss lines show the raised AC and the bonus, and damage checks use it.
- Bonus actions list what the creature can actually use (Rage, Second Wind, and the rest) and only one is allowed unless a feature grants another.
- Reactions stay available after the turn ends, including opportunity attacks. The Opportunity Attack button grants the extra attack.
- Legendary actions and legendary resistance are for NPCs and villains, not player characters. Legendary resistance is offered on a failed save when the creature has uses left.
- Spell slots, upcast, and class pools are tracked: Ki, Lunar Charges, Rage, Sorcery Points, Channel Divinity, and the other class pools. They are filled for every roster, not only the level-20 test file.
- Rage halves bludgeoning, piercing, and slashing while it is active.
- Concentration: a player presses the d20 on their window. An NPC rolls automatically. A failed save drops concentration. Legendary resistance can replace a failed NPC save.
- Half damage is a real save. Players press the die. NPCs roll a d20 and can fail. Success takes half.
- Area effects (circle, cone, line, square) roll one damage or heal total, then a save for each token inside, and write the result in the log.
- The combat log records turns, damage, heals, saves, and concentration. Player views do not show enemy hit points in that log.
- Hide HP hides enemy hit points on the map and in the player list. Creatures still in fog are hidden from the player list.
- A level-20 regression roster loads a full party and a set of villains for testing.

### Spell list

If a caster has spells on the sheet, that list is used. If the sheet is empty, the list is filled from the class:

| Creature | List |
|---|---|
| Wizard, Archlich, Eldritch Knight, Spellblade | Wizard |
| Sorcerer, Selene of the Pale Path | Sorcerer |
| Druid, Thornroot | Druid |
| Cleric, Priest, Brother Aldric | Cleric |
| Moon Guardian | Druid |
| Warlock, Bard, Paladin, Ranger | That class |

Slots for that class are filled at the same time. Attack counts are not changed.

### Map

- Import a still image, a looping mp4, or a Universal VTT file (`.uvtt` / `.dd2vtt`), including Dungeon Alchemist exports.
- Grid size and grid offset. The offset tool is a toggle in the tool menu. Tokens sit on the cell, not between lines.
- Token size from Tiny to Gargantuan, plus a custom token image.
- Fog of war, Fog all, Reveal all, brush reveal, reveal around a token, and reveal around the party. Fog starts on for the shared map and the player view.
- Wall sight from the file's `line_of_sight` walls. It can be turned off. Open doors are not walls. Closed doors block sight. On the player view, only cells the party can see are clear. The DM map can show the wall lines under the fog.
- Difficult terrain toggle on the map toolbar. When on, movement costs double: steps move 10 ft instead of 5, still capped at speed. The flag is part of the map state and syncs to other open map windows.
- Ruler, ping, and area-effect shapes.
- The DM can pop the map out. The player opens a room code, lands on the map, and gets a combat panel for their own character only.
- Token movement syncs both ways between the main map, the DM popout, and the player popout.
- Dice on the popouts show the die that was rolled, including advantage and disadvantage.

### Import

- Roster JSON from the Toolkit or the Player Companion. A character that already exists is updated by its id.
- Open5e v2 for spells, equipment, and creatures.
- CritterDB import, plus `tools/critterdb-bulk-crawl.mjs` for a local bulk pull. The script skips duplicates.
- The DSC bestiary ships with the app and can be added straight into the fight.

### Look

The app uses a dark emerald palette. Danger and damage stay red. Printed character sheets from the other apps are unchanged. This app does not print a character sheet.

## How to run a fight

1. Open the site, or open `index.html`.
2. Import a roster, or press **Load L20 regression suite**.
3. Import a map. For walls, use the `.uvtt` or `.dd2vtt` file, not only the picture.
4. Turn **Wall sight** on if the file has walls. Place tokens.
5. Press **Player view**, share the room code, and pop the map out if the table should see only the map.
6. Press **Next turn**. On each creature, use movement, the action, a bonus action, and spells or attacks.
7. For an area spell, draw the shape, set the dice, the save, and the DC, then press **Apply AoE**.

Hard-refresh (Ctrl+F5) after a deploy so the browser does not keep the old script.

## Save data

Combat is stored in `localStorage` under `cybervlachos_combat_v1`. Map pictures and video are stored in IndexedDB. This save does not overwrite a Toolkit campaign.

A refresh used to drop the roster. The current build keeps the workspace, the map, and the fog. If a browser still clears it, import the roster again. The file is not changed by a refresh.

## Deploy

Static site. GitHub Pages serves the `main` branch.

## Related apps

- [DSCToolkt](https://github.com/Cybermorf/DSCToolkt) — campaign, party, and the rest of the DM tools
- [DSCPlayer-Companion](https://github.com/Cybermorf/DSCPlayer-Companion) — player character sheets

## Roadmap

### Done

- **Finish casting.** Each creature keeps its real cantrips, prepared spells, and a record of spells already cast this combat (shown in the spell panel). A second leveled spell in the same turn is refused. Casting an area spell auto-fills the map AoE shape, size, save, damage type, and dice from the spell text, and the combat log records the spell, the slot used, the save, and the result.
- **Doors.** With the token tool, click a door on the map to open or close it (DM only). An open door does not block sight and drops out of the wall overlay; closed doors draw in orange. Toggling a door updates visibility at once, logs it, and notifies other open map windows.
- **Faster rounds.** The *Spend All & End* button spends movement, action, bonus action, and attacks for the active creature, then ends the turn. Conditions show on the token and tick down at the start of the creature's turn.
- **Lights.** UVTT lights are parsed from the map file (grid or pixel positions, tolerant of several shapes), drawn as a warm glow under fog of war, and synced to other open map windows. A light brightens its room only when a player can see its source: the token's sight plus the lights in view, not one radius for the whole map. Wall sight stays optional.
- **Cover and difficult terrain.** The cover dropdown (none, half, three-quarters) now raises the target's AC in attack resolution: +2 and +5 per the 5e SRD. The hit and miss lines show the bonus, and the damage flow checks the raised AC. Difficult terrain is a map toggle that doubles movement cost (10 ft steps); the flag syncs to other open map windows like the other map controls.
- **One regression button.** The *Run regression round* button in the roster tools builds a throwaway sandbox squad and runs one scripted combat through it: attack budget and action economy, spell-slot spending, concentration saves and half damage, rage and resistances, legendary resistance charges and routing, opportunity attacks, cover on Dex saves, and the exhaustion ladder with surprise advantage. Every check reports PASS or FAIL beside the button and in the combat log. Your live encounter is never touched, so the round can be run at any time, with or without combatants loaded.
- **Condition effects.** The condition flags are applied, not just stored. Blinded, frightened, poisoned, prone, and restrained give the attacker disadvantage; invisible gives advantage; attacks against a blinded, paralyzed, restrained, stunned, or unconscious target get advantage; and dodging or hiding give disadvantage against them — with advantage and disadvantage cancelling, per 5e. Speed is enforced (grappled, restrained, paralyzed, petrified, stunned, and unconscious to 0; blinded halved) across the movement steppers, Dash, and Spend All. Paralyzed, stunned, and unconscious auto-fail Strength and Dexterity saves for NPCs and players alike with no roll; Blessed adds a rolled 1d4 to attacks and saves; melee attacks against paralyzed or unconscious targets auto-crit; and creatures that cannot take actions are blocked from spending the turn's Action. Haste already grants its extra action, so its extra-attack flag stays a note rather than a silent budget change.
- **Critical hits.** A natural 20 already auto-hit and doubled the damage dice end to end; the earlier audit overstated this as a total gap. The one real edge case is fixed — a flat bonus typed into the damage expression is no longer doubled on a critical hit, since only the dice double and the bonus is added once.
- **Cover on saving throws.** Cover now aids Dexterity saving throws, not just AC: half cover adds +2 and three-quarters +5 to the target's Dex save, per the 5e rules. This applies on both the NPC auto-save path and the player half-save popup (the cover value is carried across the sync message so player clients see it too), and the save log names the cover bonus. A regression check confirms cover only touches Dex saves.
- **Exhaustion ladder.** Each combatant has an Exhaustion selector (0–6) beside the cover dropdown. Penalties stack per the PHB ladder and apply automatically: level 2 halves speed, level 3 gives disadvantage on attack rolls and saving throws (both the NPC auto-save path and the player half-save popup, with the level synced across clients), level 4 halves the HP maximum (restored when the level drops below 4), level 5 sets speed to 0, and level 6 marks the creature dead. Level 1's ability-check disadvantage applies to the Hide check; other ability checks are adjudicated by the DM outside the tracker.
- **Hide rolls Stealth.** The Hide action now rolls a Stealth (Dexterity) check — with exhaustion disadvantage at level 1+ — against the highest Passive Wisdom (Perception) among enemies, logs the outcome, and only applies the hidden condition on a success. Making an attack reveals your position and ends the hidden condition.
- **GWM/Sharpshooter, nonlethal, and surprise.** A "GWM/SS −5/+10" checkbox in the combat roll panel subtracts 5 from attack rolls and adds 10 to damage when checked. A "Nonlethal" checkbox drops a target reduced to 0 HP to 1 HP and unconscious instead of starting death saves. Surprise is handled end to end: mark a combatant Surprised in its detail panel, and it rolls initiative with disadvantage, grants attackers advantage against it, and skips its first turn once (clearing the flag so later turns are normal). The corrupted "Acid SplASh" spell entry is repaired.

### Next

A rules audit on 2026-12-15 confirmed the tracker already enforces initiative, action economy, concentration, spell slots, half damage on saves, temp HP, death saves, legendary resistance and legendary actions, opportunity attacks, rests with resource recovery, damage resistances and immunities, cover on AC and Dex saves, and difficult terrain. Condition effects, critical hits, cover-on-saves, and the smaller rules gaps (exhaustion ladder, Hide check, GWM/Sharpshooter, nonlethal damage, surprise, and the corrupted spell name) have since been implemented — see Done. Nothing small is left; the next work is the larger projects under Later.

### Later

Larger projects; none of these is next. The feats and class-features
project runs in the steps below; the multiclass project follows it, and
the Dungeon Alchemist / Foundry / Roll20 sync stays last.

**Mechanical resolution for feats and class features** — steps:

1. **Framework — done.** `js/feats-data.js` declares each feat's mechanical
   effects and the engine resolves them: initiative bonus and surprise
   immunity, ranged attack bonus, speed bonus, see-invisible, +1 AC while
   wearing armor (Defense, 2024), and advantage on Constitution saves to
   maintain concentration (War Caster) all apply automatically.
2. **Official data — done.** The 17 SRD 5.2.1 (2024) feats are merged into
   the library with 2024/2014 collision handling, and
   `data/srd-5.2.1-classes.json` records all 12 classes with level-gated
   feature text.
3. **Class features — started.** `js/class-features-data.js` mirrors the
   feat registry for class features, resolved from each combatant's class
   and level — per-class levels when a character is multiclass, so Rage
   Damage scales with Barbarian levels, not the total. Wired so far: Rage
   Damage (+2/+3/+4 ladder on both damage rolls), Fast Movement (+10 speed
   unless wearing Heavy armor), Danger Sense (advantage on Dex saves on
   both the NPC auto-save and the player save popup), Unarmored
   Defense (10 + Dex + Con for barbarians, 10 + Dex + Wis for monks —
   raised at both attack-resolution AC sites when the character wears no
   armor, never below the sheet AC), and Reckless Attack (a "Reckless"
   checkbox in the combat roll panel grants the barbarian advantage on
   attack rolls and gives attackers advantage against them until the
   start of their next turn). Feral Instinct now correctly requires
   Barbarian 7 (it fired at 5). Remaining: Weapon Mastery — it waits on
   per-weapon tracking noted in the registry.
4. **Feat hooks — partial.** Defense (+1 AC while wearing Light, Medium, or
   Heavy armor) and War Caster (advantage on Constitution saves to maintain
   concentration, on all three concentration roll sites) now apply. Still
   deferred: damage-dice feats (Great Weapon Fighting, Savage Attacker),
   the remaining armor-conditional hooks (Dual Wielder, Heavy Armor
   Master), and reaction/economy feats (Sentinel, Polearm Master, Charger)
   — each needs the engine hook listed in the registry notes.
5. **Regression coverage.** Each batch extends the in-page regression
   harness with sandbox combatants and asserted outcomes.

- Multiclass characters up to level 60 — a character combining three
  level-20 classes. Per-class levels already exist (`normalizeClassLevels`,
  used for spell slots and now for class-feature gating, so Rage Damage
  and other features read the level in the right class). What remains is
  the level-60 range itself — class levels and the proficiency bonus
  table clamp at 40 today — plus hit-point scaling past the epic table
  and UI for editing per-class levels.

- Live Dungeon Alchemist sync, and two-way import with Foundry VTT or Roll20.
