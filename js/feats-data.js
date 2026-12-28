// feats-data.js — Mechanical-resolution framework for feats.
//
// The tracker's feat library (js/app.js: SRD_FEATS + imported feats) is mostly
// descriptive text. This file declares the mechanical effects each feat grants,
// so app.js can apply them through featMechanicsFor(cb) and the feat*For()
// helpers instead of hard-coding feat names at every hook.
//
// Effect schema — { type, ...params }:
//   WIRED (applied by the engine today):
//     initBonus    { value: <number> | 'pb' }   bonus to initiative rolls
//     noSurprise   {}                           can't be surprised while conscious
//     attackBonus  { value, ranged?, melee? }   attack-roll bonus, context-gated
//     speedBonus   { value }                    flat speed bonus (exhaustion still halves it)
//     seeInvisible {}                           invisibility gives no advantage against you
//     acBonus      { value, when: 'wearing-armor' }     +1 AC while wearing armor (Defense, 2024)
//     saveAdv      { ability, when: 'concentration' }   CON-save advantage while concentrating (War Caster)
//     missToHit    { oncePerTurn: true }        a missed attack roll hits instead (Peerless Aim)
//     resistIgnore { types: [...] }             listed damage types ignore the target's Resistance (Overcome Defenses)
//     critDamageBonus { param: '<combatant field>' }    extra crit damage from a stored score (Overwhelming Strike)
//   DECLARED (registered, not yet auto-applied — see FEAT_MECHANICS_NOTES):
//     damageReduce, saveBonus, saveNoDamage, damageDiceReroll,
//     attackAdv, abilityBonus, hpMaxBonus, saveProficiency, skillProficiency,
//     damageTypeIgnore, attackMod, rerollD20, tempHpGrant, ignoreCover, oa*,
//     d20Adjust, conditionalResistance.
//
// feat ids follow the app's slug rules. The 2024 (SRD 5.2.1) feats that collide
// with 2014-era ids are suffixed '-2024' (alert-2024, grappler-2024, ...) and
// displayed as "Alert (2024)" — legacy character sheets keep resolving their
// original 2014 entries.
//
// This registry is original mechanical metadata authored for this tracker.
// Feat text itself comes from the SRD data files (see srd-5.2.1-feats-data.js
// for the official 2024 wording).

'use strict';

window.FEAT_MECHANICS = {
  // ── Wired: initiative ─────────────────────────────────────────────────────
  'alert': {
    edition: '2014',
    effects: [
      { type: 'initBonus', value: 5 },
      { type: 'noSurprise' }
    ]
  },
  'alert-2024': {
    edition: '2024',
    effects: [
      { type: 'initBonus', value: 'pb' },
      // Initiative Swap is a player choice when initiative is rolled; the DM
      // performs the swap. No automatic hook — noted here for the roll UI.
      { type: 'note', text: 'Initiative Swap: when you roll Initiative you may choose one ally within 60 ft. with lower Initiative and swap results.' }
    ]
  },

  // ── Wired: attack rolls ───────────────────────────────────────────────────
  'archery': {
    edition: '2024',
    effects: [
      { type: 'attackBonus', value: 2, ranged: true }
    ]
  },

  // ── Wired: movement ───────────────────────────────────────────────────────
  'mobile': {
    edition: '2014',
    effects: [
      // "Difficult terrain doesn't cost you extra movement" is not tracked
      // per-combatant yet (difficultTerrainOn() is global); the +10 is applied.
      { type: 'speedBonus', value: 10 }
    ]
  },

  // ── Wired: seeing through invisibility ────────────────────────────────────
  'boon-of-truesight': {
    edition: '2024',
    effects: [
      { type: 'seeInvisible' }
    ]
  },

  // ── Epic Boons (level 19+, SRD 5.2.1) ─────────────────────────────────────
  // Peerless Aim, Overcome Defenses, and Overwhelming Strike are wired in
  // app.js; Blink Steps, Improve Fate, Free Casting, Merge with Shadows, and
  // Shadowy Form are noted or declared — see FEAT_MECHANICS_NOTES for what
  // each still needs. The shared "Ability Score Increase" benefit is
  // sheet-level and needs no combat hook.
  'boon-of-combat-prowess': {
    edition: '2024',
    effects: [
      // Peerless Aim: when you miss with an attack roll you can hit instead,
      // once per turn. Wired at both attack-resolution sites; the used flag
      // (cb.peerlessAimUsed) clears at the holder's next turn start.
      { type: 'missToHit', oncePerTurn: true }
    ]
  },
  'boon-of-irresistible-offense': {
    edition: '2024',
    effects: [
      // Overcome Defenses: bludgeoning, piercing, and slashing damage you
      // deal always ignores Resistance. Wired in computeAppliedDamage via
      // opts.source on the weapon damage-roll paths; immunity and
      // vulnerability still apply.
      { type: 'resistIgnore', types: ['bludgeoning', 'piercing', 'slashing'] },
      // Overwhelming Strike: on a critical hit, extra damage equal to the
      // ability score this feat raised (same type as the attack). The score
      // is stored per combatant (cb.overwhelmingStrikeScore) because the
      // tracker cannot tell which of STR/DEX was raised; without it the crit
      // log prompts the DM instead of guessing.
      { type: 'critDamageBonus', param: 'overwhelmingStrikeScore' }
    ]
  },
  'boon-of-dimensional-travel': {
    edition: '2024',
    effects: [
      // Blink Steps: immediately after the Attack or Magic action, teleport
      // up to 30 ft. to an unoccupied space you can see. The tracker has no
      // position/spatial model — DM-adjudicated, noted at the roll.
      { type: 'note', text: 'Blink Steps: after the Attack or Magic action, you may teleport up to 30 ft. to an unoccupied space you can see.' }
    ]
  },
  'boon-of-fate': {
    edition: '2024',
    effects: [
      // Improve Fate: after a d20 Test succeeds or fails (you or a creature
      // within 60 ft.), roll 2d4 and apply it as a bonus or penalty; once
      // until Initiative or a Short/Long Rest. Needs a post-roll adjust
      // affordance on every d20 roll (same blocker as Lucky) — declared.
      { type: 'd20Adjust', dice: '2d4', scope: 'self-or-ally-60-ft', oncePer: 'initiative-or-short-or-long-rest' }
    ]
  },
  'boon-of-spell-recall': {
    edition: '2024',
    effects: [
      // Free Casting: when you cast a spell with a level 1–4 slot, roll 1d4;
      // on a match with the slot's level the slot isn't expended. This
      // tracker has no cast flow that consumes slots (they are tracked
      // manually), so there is nothing to refund automatically — noted.
      { type: 'note', text: 'Free Casting: when you cast with a level 1–4 slot, roll 1d4 — on a match, the slot is not expended.' }
    ]
  },
  'boon-of-the-night-spirit': {
    edition: '2024',
    effects: [
      // Merge with Shadows: as a Bonus Action in Dim Light or Darkness, give
      // yourself the Invisible condition; it ends after your next action,
      // Bonus Action, or Reaction. The engine already has an Invisible
      // condition — apply it by hand and clear it after the holder's next
      // action (no auto-hook yet).
      { type: 'note', text: 'Merge with Shadows: as a Bonus Action in Dim Light/Darkness, gain the Invisible condition; it ends after your next action, Bonus Action, or Reaction.' },
      // Shadowy Form: in Dim Light or Darkness, Resistance to all damage
      // except Psychic and Radiant. Needs a per-combatant lighting state
      // before it can apply automatically — declared.
      { type: 'conditionalResistance', except: ['psychic', 'radiant'], when: 'dim-light-or-darkness' }
    ]
  },

  // ── AC bonuses: Defense wired (wearing-armor state); Dual Wielder declared ──
  'defense': {
    edition: '2024',
    effects: [
      { type: 'acBonus', value: 1, when: 'wearing-armor' }
    ]
  },
  'dual-wielder': {
    edition: '2014',
    effects: [
      { type: 'acBonus', value: 1, when: 'dual-wielding' }
    ]
  },

  // ── Declared: damage reduction (needs armor state + damage pipeline hook) ─
  'heavy-armor-master': {
    edition: '2014',
    effects: [
      { type: 'damageReduce', value: 3, types: ['bludgeoning', 'piercing', 'slashing'], nonmagical: true, when: 'heavy-armor' }
    ]
  },
  'elemental-adept': {
    edition: '2014',
    effects: [
      // The chosen damage type must be stored per combatant (cb.meta).
      { type: 'damageTypeIgnore', param: 'damageType' }
    ]
  },

  // ── Saving throws: War Caster wired (concentration); others declared ───────
  'war-caster': {
    edition: '2014',
    effects: [
      // Wired: advantage on CON saves to maintain concentration, applied at
      // all three concentration roll sites (player popup + both NPC
      // auto-rolls in concentrationCheck).
      { type: 'saveAdv', ability: 'con', when: 'concentration' }
    ]
  },
  'shield-master': {
    edition: '2014',
    effects: [
      // Needs a shield flag on the combatant.
      { type: 'saveBonus', ability: 'dex', value: 'shield-ac' },
      { type: 'saveNoDamage', ability: 'dex', halfDamage: true },
      { type: 'bonusActionShove', when: 'attack-action' }
    ]
  },
  'resilient': {
    edition: '2014',
    effects: [
      // Sheet-level: saves in this tracker already use the proficiency bonus;
      // Resilient only adds an ability's save proficiency outside combat.
      { type: 'saveProficiency', param: 'ability' }
    ]
  },

  // ── Declared: damage dice (needs weapon context / dice UI) ────────────────
  'great-weapon-fighting': {
    edition: '2024',
    effects: [
      { type: 'damageDiceReroll', from: [1, 2], to: 3, when: 'two-handed-melee' }
    ]
  },
  'savage-attacker': {
    edition: '2014',
    effects: [
      // 2014 text: reroll one of the attack's damage dice and must use the
      // new result — once per damage roll, no per-turn cap (the cap belongs
      // to the 2024 revision below).
      { type: 'damageDiceReroll', mode: 'reroll-one-die', when: 'melee' }
    ]
  },
  'savage-attacker-2024': {
    edition: '2024',
    effects: [
      { type: 'damageDiceReroll', mode: 'reroll-once-per-turn', when: 'melee' }
    ]
  },

  // ── Declared: grappling (needs grapple-source tracking) ───────────────────
  'grappler': {
    edition: '2014',
    effects: [
      { type: 'attackAdv', when: 'target-grappled-by-you' }
    ]
  },
  'grappler-2024': {
    edition: '2024',
    effects: [
      // 2024 revision: +1 Str/Dex (sheet-level) and advantage against
      // creatures you have grappled. Verify against the official text.
      { type: 'abilityBonus', param: 'str-or-dex', value: 1 },
      { type: 'attackAdv', when: 'target-grappled-by-you' }
    ]
  },

  // ── Declared: action economy / reactions ──────────────────────────────────
  'sentinel': {
    edition: '2014',
    effects: [
      { type: 'oaSpeedZero', onHit: true },
      { type: 'oaOnDisengage' },
      { type: 'reactionAttackAgainstAttacker' }
    ]
  },
  'polearm-master': {
    edition: '2014',
    effects: [
      { type: 'bonusActionAttack', weapon: ['glaive', 'halberd', 'quarterstaff', 'spear'], damage: '1d4' },
      { type: 'oaOnEnterReach', weapon: ['glaive', 'halberd', 'quarterstaff', 'spear'] }
    ]
  },
  'crossbow-expert': {
    edition: '2014',
    effects: [
      { type: 'ignoreLoadingRanged' },
      { type: 'noDisengageDisadvantage', ranged: true },
      { type: 'bonusActionAttack', weapon: 'hand-crossbow-or-light' }
    ]
  },
  'tavern-brawler': {
    edition: '2014',
    effects: [
      { type: 'unarmedD4' },
      { type: 'bonusActionGrapple', onHit: true }
    ]
  },
  'charger': {
    edition: '2014',
    effects: [
      // Official text: bonus-action attack deals +5 damage, or the shove
      // pushes the target 10 extra feet (the old 1d4 was a Polearm Master
      // copy-paste).
      { type: 'bonusActionAttackOrShove', when: 'moved-10-plus', bonusDamage: 5, shoveBonusFt: 10 }
    ]
  },

  // ── Declared: resources / rolls ───────────────────────────────────────────
  'lucky': {
    edition: '2014',
    effects: [
      { type: 'rerollD20', points: 3 }
    ]
  },
  'inspiring-leader': {
    edition: '2014',
    effects: [
      { type: 'tempHpGrant', formula: 'level+cha-mod', targets: 'allies-30-ft', action: '10-min' }
    ]
  },

  // ── Declared: sheet-level (outside combat) ────────────────────────────────
  'tough': {
    edition: '2014',
    effects: [
      { type: 'hpMaxBonus', perLevel: 2 }
    ]
  },
  'skilled': {
    edition: '2014',
    effects: [
      { type: 'skillProficiency', count: 3 }
    ]
  },
  'skilled-2024': {
    edition: '2024',
    effects: [
      { type: 'skillProficiency', count: 3 }
    ]
  },

  // ── Declared: checkbox-driven (already live via #cr-gwm) ──────────────────
  'great-weapon-master': {
    edition: '2014',
    effects: [
      // The −5 to hit / +10 damage toggle lives in the combat roll panel
      // (#cr-gwm) because it depends on the weapon in hand, which combatants
      // don't carry. The registry entry documents the link.
      { type: 'attackMod', value: -5, damage: 10, when: 'heavy-two-handed-or-10-plus' }
    ]
  },
  'sharpshooter': {
    edition: '2014',
    effects: [
      { type: 'attackMod', value: -5, damage: 10, when: 'ranged-proficient' },
      { type: 'ignoreCover', ranged: true },
      { type: 'noLongRangeDisadvantage', ranged: true }
    ]
  }
};

// What each declared-but-unwired effect needs before the engine can apply it.
// featMechanicsFor() resolves these entries today; the hooks come in follow-ups.
window.FEAT_MECHANICS_NOTES = {
  'defense': 'Wired: +1 AC while wearing Light, Medium, or Heavy armor (official 2024 text; the 2014 rule was "not wearing heavy armor"). Applied in effectiveACFor via featDefenseBonusFor + wearingAnyArmor; combatants with no inventory data get nothing.',
  'dual-wielder': 'Wired: +1 AC while dual wielding. The stance is the #cr-dw roll-panel checkbox (weapon context is DM-adjudicated, same pattern as #cr-gwm); featDualWieldBonusFor folds it into effectiveACFor.',
  'heavy-armor-master': 'Wired: −3 bludgeoning/piercing/slashing damage while wearing heavy armor (wearingHeavyArmor inventory gate). Applied in computeAppliedDamage (weapon paths, after resistance/vulnerability) and applyDamageTypeModifiers (spell/AoE paths carrying damageType); the weapon half-save queue passes damageType \'\' after the cut, so it never double-applies. Magic is not tracked — DM adjudicates.',
  'elemental-adept': 'Needs the chosen damage type stored per combatant (cb.meta.elementalAdeptType).',
  'war-caster': 'Wired: advantage on Constitution saves to maintain concentration. Applied at all three concentration roll sites (player popup, player-window NPC auto-roll, DM NPC auto-roll) via featConSaveAdvFor; the roll log and popup label it.',
  'shield-master': 'Needs a shield flag; the bonus-action shove and reaction no-damage need economy hooks.',
  'great-weapon-fighting': 'Wired: damage dice showing 1 or 2 are treated as 3 at both damage-roll sites (featDamageDiceAdjustFor), gated on the #cr-gwm weapon-context checkbox — two-handed/versatile melee is DM-adjudicated because combatants don\'t model the weapon in hand.',
  'savage-attacker': 'Wired: the 2014 text rerolls the lowest damage die and must use the new result (per damage roll); the 2024 revision (savage-attacker-2024) rolls the weapon\'s damage dice twice and keeps the better roll, once per turn (cb.savageAttackUsed, reset at the holder\'s turn start). Melee context is DM-adjudicated; both editions auto-apply at the damage-roll sites and the DM can override.',
  'grappler': 'Needs grapple-source tracking (who grappled whom) before advantage can be granted.',
  'grappler-2024': 'Verify the 2024 revision against the official text once srd-5.2.1-feats-data.js lands.',
  'sentinel': 'Wired: a creature hit by the holder\'s opportunity attack gets Speed 0 until the start of its next turn (target.speedZero, swept in beginCombatantTurn; the OA grant tags window.__oaPendingHolderId, consumed on the hit and cleared on a miss). Disengage no longer suppresses the holder\'s OA prompt (oaOnDisengage in the map trigger). When a creature without Sentinel attacks a target within 5 ft of a holder, offerSentinelReactionPrompt offers the holders a reaction attack against the attacker (map proximity when tokens exist; DM adjudicates reach without).',
  'polearm-master': 'Wired: the #cr-pma button spends the Bonus action (spendBonusActionForCombatant) and rolls the opposite-end attack — 1d4 bludgeoning, attack and damage in one roll, applied on a hit. Entering the holder\'s reach also triggers an OA prompt (oaOnEnterReach in the map trigger). Glaive/halberd/quarterstaff/spear qualification is DM-adjudicated.',
  'crossbow-expert': 'Loading property is not tracked per weapon; needs weapon context.',
  'tavern-brawler': 'Unarmed-strike damage and bonus-action grapple need weapon/action context.',
  'charger': 'Wired: #cr-charger-atk spends the Bonus action for a +5-damage attack (weapon dice from #cr-dmg); #cr-charger-shove spends it for a +10 ft shove. Both via spendBonusActionForCombatant. The 10-ft-straight-move gate and weapon qualification are DM-adjudicated (registry: bonusDamage 5 / shoveBonusFt 10).',
  'lucky': 'Needs a luck-point resource on combatants plus a reroll affordance on every d20 roll.',
  'inspiring-leader': 'Needs a multi-target temp-HP grant action (10-minute activity).',
  'tough': 'Sheet-level: HP maximum math happens on level-up, not in combat.',
  'resilient': 'Sheet-level: combat saves already include the proficiency bonus.',
  'skilled': 'Sheet-level: skill proficiencies are descriptive in this tracker.',
  'great-weapon-master': 'Already live via the #cr-gwm checkbox (weapon-dependent, so not feat-driven).',
  'sharpshooter': 'The −5/+10 toggle is already live via #cr-gwm; cover/long-range ignores need weapon context.',
  'boon-of-combat-prowess': 'Wired: Peerless Aim converts a missed attack roll into a hit, once per turn. Applied at both attack-resolution sites (player and DM/target paths); cb.peerlessAimUsed resets at the holder\'s turn start in beginCombatantTurn. Fumble misses convert too, per the rules text.',
  'boon-of-irresistible-offense': 'Wired: Overcome Defenses skips the Resistance halving for bludgeoning/piercing/slashing damage dealt by the holder — computeAppliedDamage via opts.source on the weapon damage-roll paths (immunity and vulnerability still apply). Overwhelming Strike adds cb.overwhelmingStrikeScore as extra damage on critical hits when that field is set; otherwise the crit log prompts the DM. Spell/AoE damage paths (applyDamageToCombatant) carry no source yet.',
  'boon-of-dimensional-travel': 'Blink Steps is a teleport choice after the Attack or Magic action; the tracker has no position model, so it is noted for DM adjudication rather than applied.',
  'boon-of-fate': 'Needs a post-roll adjust affordance on every d20 roll (same blocker as Lucky), plus the 60-ft scope check and the Initiative/Short-Rest/Long-Rest reset. Declared as d20Adjust for when that UI lands.',
  'boon-of-spell-recall': 'Spell slots are tracked manually in this tracker — no cast flow consumes them, so there is nothing to refund automatically. When the DM spends a level 1–4 slot for this caster, roll 1d4; on a match, keep the slot.',
  'boon-of-the-night-spirit': 'Merge with Shadows: the engine already has an Invisible condition — apply it as a Bonus Action by hand in Dim Light/Darkness and clear it after the holder\'s next action. Shadowy Form needs a per-combatant lighting state (dim light/darkness) before Resistance can apply automatically; until then, the DM adds the resistances by hand.'
};