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
//   DECLARED (registered, not yet auto-applied — see FEAT_MECHANICS_NOTES):
//     damageReduce, saveBonus, saveNoDamage, damageDiceReroll,
//     attackAdv, abilityBonus, hpMaxBonus, saveProficiency, skillProficiency,
//     damageTypeIgnore, attackMod, rerollD20, tempHpGrant, ignoreCover, oa*.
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
      { type: 'damageDiceReroll', mode: 'reroll-once-per-turn', when: 'melee' }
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
      { type: 'bonusActionAttackOrShove', when: 'moved-10-plus', damage: '1d4' }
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
  'dual-wielder': 'Needs a dual-wielding flag (cb.dualWielding) before the +1 AC can be applied.',
  'heavy-armor-master': 'Needs an armor flag plus a damage-type hook in applyDamageTypeModifiers.',
  'elemental-adept': 'Needs the chosen damage type stored per combatant (cb.meta.elementalAdeptType).',
  'war-caster': 'Wired: advantage on Constitution saves to maintain concentration. Applied at all three concentration roll sites (player popup, player-window NPC auto-roll, DM NPC auto-roll) via featConSaveAdvFor; the roll log and popup label it.',
  'shield-master': 'Needs a shield flag; the bonus-action shove and reaction no-damage need economy hooks.',
  'great-weapon-fighting': 'Damage rolls do not know the weapon in hand yet; the 1s/2s→3s remap needs weapon context at the damage site.',
  'savage-attacker': 'Needs a per-die damage UI (reroll-one-die affordance); faces are rolled in bulk today.',
  'grappler': 'Needs grapple-source tracking (who grappled whom) before advantage can be granted.',
  'grappler-2024': 'Verify the 2024 revision against the official text once srd-5.2.1-feats-data.js lands.',
  'sentinel': 'Opportunity-attack hooks (grantOpportunityAttack) need speed-zero / disengage / reaction-attack effects.',
  'polearm-master': 'Bonus-action attack needs weapon context and an economy hook.',
  'crossbow-expert': 'Loading property is not tracked per weapon; needs weapon context.',
  'tavern-brawler': 'Unarmed-strike damage and bonus-action grapple need weapon/action context.',
  'charger': 'Bonus-action attack-or-shove needs movement tracking and weapon context.',
  'lucky': 'Needs a luck-point resource on combatants plus a reroll affordance on every d20 roll.',
  'inspiring-leader': 'Needs a multi-target temp-HP grant action (10-minute activity).',
  'tough': 'Sheet-level: HP maximum math happens on level-up, not in combat.',
  'resilient': 'Sheet-level: combat saves already include the proficiency bonus.',
  'skilled': 'Sheet-level: skill proficiencies are descriptive in this tracker.',
  'great-weapon-master': 'Already live via the #cr-gwm checkbox (weapon-dependent, so not feat-driven).',
  'sharpshooter': 'The −5/+10 toggle is already live via #cr-gwm; cover/long-range ignores need weapon context.'
};