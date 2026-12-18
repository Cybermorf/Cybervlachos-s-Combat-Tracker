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

  // Weapon Mastery (L1, grows at 4/10/16): pick weapon kinds whose mastery
  // property grants a rider on a hit or miss. Fighter picks 3 kinds at L1
  // (4 at 10, 6 at 16); Barbarian picks 2 melee kinds (3 at 4, 4 at 10);
  // Paladin, Ranger, and Rogue pick 2 throughout. Re-pick after a Long Rest
  // (Barbarian/Fighter may swap one pick). The property rules live in
  // window.WEAPON_MASTERY_PROPERTIES; the engine applies Sap/Vex/Slow as
  // combatant flags, Topple as a Constitution save DC, and logs
  // Push/Cleave/Graze/Nick for DM adjudication.
  R['weapon-mastery'] = {
    name: 'Weapon Mastery',
    classes: ['barbarian', 'fighter', 'paladin', 'ranger', 'rogue'],
    minLevel: 1,
    effects: [{ type: 'weaponMastery', count: 2, fighterCount: 3 }],
    notes: ['Sap/Vex/Slow set flags the combat engine reads (getAttackModifiers advantage/disadvantage, effectiveSpeedFor Speed) and expire on their own timing; Topple computes the CON save DC and auto-resolves Prone for NPC targets; Push/Cleave/Graze/Nick are logged for the DM. Weapon-level mastery selection is DM-managed — the tracker has no per-weapon inventory tracking, so the DM picks the property per attack in the roll panel.']
  };

  // Weapon Mastery properties (SRD 5.2.1, 2024). Each property lists the
  // weapons that gain it (mastery is tied to a weapon, but the tracker has no
  // per-weapon state, so the DM picks the property per attack) and how it
  // resolves. trigger: 'hit' (rider on a hit), 'miss' (rider on a miss), or
  // 'action' (action-economy change). The engine reads these in
  // applyWeaponMasteryRider (js/app.js).
  window.WEAPON_MASTERY_PROPERTIES = {
    cleave: {
      name: 'Cleave', trigger: 'hit', weapons: ['Greataxe', 'Halberd'],
      text: 'On a melee hit, you can attack a second creature within 5 feet of the first and within your reach; that attack\'s damage roll adds no ability modifier unless it would be negative.'
    },
    graze: {
      name: 'Graze', trigger: 'miss', weapons: ['Glaive', 'Greatsword'],
      text: 'If your attack roll with this weapon misses a creature, you deal damage to it equal to the ability modifier you used for the attack roll (of the weapon\'s damage type).'
    },
    nick: {
      name: 'Nick', trigger: 'action', weapons: ['Dagger', 'Light hammer', 'Sickle', 'Scimitar'],
      text: 'When you take the Attack action and make the extra attack granted by this weapon, you can make that extra attack as part of the Attack action instead of as a Bonus Action — but only once per action, and only against a different target than the first attack.'
    },
    push: {
      name: 'Push', trigger: 'hit', weapons: ['Greatclub', 'Pike', 'Warhammer', 'Heavy crossbow'],
      text: 'On a hit, you can push the creature up to 10 feet straight away from you if it is Large or smaller.'
    },
    sap: {
      name: 'Sap', trigger: 'hit', weapons: ['Mace', 'Spear', 'Flail', 'Longsword', 'Morningstar', 'War pick'],
      text: 'On a hit, the target has Disadvantage on its next attack roll before the start of your next turn.'
    },
    slow: {
      name: 'Slow', trigger: 'hit', weapons: ['Club', 'Javelin', 'Light crossbow', 'Sling', 'Whip', 'Longbow', 'Musket'],
      text: 'On a hit that deals damage, you can reduce the target\'s Speed by 10 feet until the start of your next turn. The reduction never drops Speed to less than 0, and it doesn\'t stack with itself.'
    },
    topple: {
      name: 'Topple', trigger: 'hit', weapons: ['Quarterstaff', 'Battleaxe', 'Lance', 'Maul', 'Trident'],
      text: 'On a hit, the target must make a Constitution saving throw (DC 8 + the ability modifier used for the attack roll + your proficiency bonus) or fall Prone.'
    },
    vex: {
      name: 'Vex', trigger: 'hit', weapons: ['Handaxe', 'Dart', 'Shortbow', 'Rapier', 'Shortsword', 'Blowgun', 'Hand crossbow', 'Pistol'],
      text: 'On a hit that deals damage, you have Advantage on your next attack roll against that creature before the end of your next turn.'
    }
  };

  window.CLASS_FEATURE_MECHANICS = R;
})();