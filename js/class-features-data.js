/**
 * class-features-data.js — class-feature mechanics registry.
 *
 * Mirrors the feat registry in feats-data.js: each entry declares the
 * mechanical effects of a class feature, keyed by feature slug, with the
 * class and minimum level that grants it. The engine resolves effects
 * through classFeatureEffectFor(cb, type) in app.js, which matches the
 * combatant's class and level — per-class levels for multiclass
 * characters — against each entry.
 *
 * Source: SRD 5.2.1 (2024) class tables and feature text (CC-BY-4.0),
 * cross-checked against the 2014 rules where a feature is unchanged.
 * Features the engine already handles (rage resistances, Feral Instinct
 * initiative) are marked engineHandled so they are not double-resolved.
 */
(function () {
  'use strict';
  var R = window.CLASS_FEATURE_MECHANICS || {};

  // --- Barbarian ---

  // Rage (L1). Rage Damage ladder from the 2024 Barbarian Features table:
  // +2 (levels 1-8), +3 (levels 9-15), +4 (levels 16-20).
  R['rage'] = {
    name: 'Rage',
    classes: ['barbarian'],
    minLevel: 1,
    effects: [
      { type: 'rageDamage', ladder: [{ min: 1, val: 2 }, { min: 9, val: 3 }, { min: 16, val: 4 }] }
    ],
    notes: [
      'Damage Resistance to bludgeoning, piercing, and slashing is engine-handled through isCombatantRaging on the damage path.',
      'Official text: Rage Damage applies when the attack uses Strength (weapon or Unarmed Strike). The damage roll does not track weapon attribute, so the bonus applies to any damage roll while raging; the roll label shows it so the DM can adjust.',
      'Strength Advantage on checks and saves, no concentration or spells, and the duration/extension rules are descriptive for now.'
    ]
  };

  // Danger Sense (L2): Advantage on Dexterity saving throws. Wired through
  // classFeatureSaveAdvFor into autoNpcHalfSave and the player half-save
  // popup; advantage cancels with disadvantage per the standard rules.
  R['danger-sense'] = {
    name: 'Danger Sense',
    classes: ['barbarian'],
    minLevel: 2,
    effects: [{ type: 'saveAdv', ability: 'dex' }],
    notes: ['Wired into both half-save paths; the roll log and popup show "(danger sense: advantage)".']
  };

  // Reckless Attack (L2): advantage on the barbarian's attack rolls until the
  // start of their next turn, while attack rolls against them gain advantage
  // during that time. Wired via a "Reckless" checkbox in the combat roll panel
  // (the attack-time choice) plus a cross-combatant recklessActive flag that
  // getAttackModifiers reads for the target side and beginCombatantTurn clears
  // at the start of the barbarian's next turn.
  R['reckless-attack'] = {
    name: 'Reckless Attack',
    classes: ['barbarian'],
    minLevel: 2,
    effects: [{ type: 'attackAdv', ability: 'str', grantsTargetAdv: true }],
    notes: ['Wired: the panel checkbox gates the attacker side (barbarian 2+ only, via classFeatureHasEffect); the target side resolves through getAttackModifiers ("target reckless"). The Strength-only scope is player-managed since attack rolls do not track weapon attribute — the roll label shows "(reckless: advantage)".']
  };

  // Fast Movement (L5): +10 speed while not wearing Heavy armor. Wired
  // through classFeatureSpeedBonusFor into effectiveSpeedFor; the
  // Heavy-armor gate checks equipped inventory items (combatants without
  // inventory data count as unarmoured).
  R['fast-movement'] = {
    name: 'Fast Movement',
    classes: ['barbarian'],
    minLevel: 5,
    effects: [{ type: 'speedBonus', value: 10, requires: 'no-heavy-armor' }],
    notes: ['Wired into effectiveSpeedFor; wearingHeavyArmor gates it on equipped heavy armor in the combatant inventory.']
  };

  // Feral Instinct (L7): Advantage on initiative rolls. Engine-handled:
  // featInitiativeAdvFor grants it for barbarians at 7+ in both editions.
  R['feral-instinct'] = {
    name: 'Feral Instinct',
    classes: ['barbarian'],
    minLevel: 7,
    engineHandled: true,
    effects: [{ type: 'initAdv' }],
    notes: ['Resolved by featInitiativeAdvFor; listed so the registry covers every mechanical class feature.']
  };

  // Unarmored Defense (Barbarian L1 / Monk L1): base AC 10 + Dex + Con
  // (barbarian, shield allowed) or 10 + Dex + Wis (monk, no shield). Each
  // effect carries its own classes list so the resolver picks the right
  // formula per class. Wired through effectiveACFor at both attack-
  // resolution sites: the formula applies only when no armor is equipped
  // and the combatant has real ability scores, and it never goes below
  // the sheet AC (a DM-entered value always wins).
  R['unarmored-defense'] = {
    name: 'Unarmored Defense',
    classes: ['barbarian', 'monk'],
    minLevel: 1,
    effects: [
      { type: 'baseAc', formula: '10 + dex + con', classes: ['barbarian'] },
      { type: 'baseAc', formula: '10 + dex + wis', classes: ['monk'] }
    ],
    notes: ['Wired into both attack-resolution AC sites via effectiveACFor; the sheet AC wins when higher. Skipped while the combatant wears equipped armor or has default stats.']
  };

  // Weapon Mastery (L1, grows at 4/10/16): mastery properties on chosen
  // weapons (Sap, Vex, Cleave, Pusher, etc.). Needs per-weapon mastery
  // tracking and per-property effects; descriptive for now.
  R['weapon-mastery'] = {
    name: 'Weapon Mastery',
    classes: ['barbarian', 'monk', 'rogue', 'ranger', 'fighter'],
    minLevel: 1,
    effects: [{ type: 'weaponMastery', count: 2 }],
    notes: ['Mastery properties need weapon-level tracking; not wired yet.']
  };

  window.CLASS_FEATURE_MECHANICS = R;
})();