/**
 * vtt-data.js — Foundry VTT (dnd5e) + Roll20 character interop.
 *
 * IMPORT: detect and normalize VTT character JSON into this tracker's
 * sheet shape (the shape consumed by normalizeCharacter / combatantFromChar).
 * Roll20 characters are flat attribute bags with sheet-specific names, so
 * that path is best-effort: candidate lists per field, first hit wins, and
 * missing fields fall through to tracker defaults (fail soft).
 *
 * EXPORT: build Foundry dnd5e actor documents (importable via Actor.create
 * / the Import Data dialog, which accepts a bare array of actor documents)
 * and Roll20 attribute maps. Roll20 has NO character-create API — the map
 * is meant to be set() onto characters that already exist on the right
 * sheet, via the Campaign API.
 *
 * Foundry field paths verified against foundryvtt/dnd5e 6.2.x source (the
 * system shipping with Foundry v13); Foundry v10 moved system data from
 * `data` to `system`, and readers accept both. Roll20 attribute names are
 * undocumented and vary per sheet — never treat them as canonical.
 */
(function (global) {
  'use strict';

  var ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

  function num(v, dflt) {
    var n = Number(v);
    return Number.isFinite(n) ? n : dflt;
  }
  function str(v) { return String(v == null ? '' : v); }
  function abilityMod(score) { return Math.floor((num(score, 10) - 10) / 2); }

  // Foundry v10 moved system data from `data` to `system`. Accept both.
  function sysOf(doc) { return (doc && (doc.system || doc.data)) || {}; }

  // ------------------------------------------------------------------
  // Detection
  // ------------------------------------------------------------------

  function isFoundryActor(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
    if (d.flags && d.flags.dnd5e && d.flags.dnd5e.vttFormat === 'foundry-dnd5e') return true;
    var t = str(d.type).toLowerCase();
    if (t !== 'character' && t !== 'npc') return false;
    var s = d.system || d.data;
    if (!s || typeof s !== 'object') return false;
    // dnd5e-shaped markers
    return !!(s.abilities || s.attributes || s.traits || s.details || s.spells ||
      (d.flags && d.flags.dnd5e));
  }

  function isFoundryList(arr) {
    return Array.isArray(arr) && arr.length > 0 && arr.every(isFoundryActor);
  }

  var ROLL20_META_KEYS = /^(id|_type|pageid|_grpid|portrait|archived|sheet_class|object_number|_vtt_npc|_vtt_format|_note)$/i;

  function roll20AttrBag(d) {
    if (d && d.attributes && typeof d.attributes === 'object') return d.attributes;
    // flat shape: everything except bookkeeping fields is an attribute
    var out = {};
    Object.keys(d).forEach(function (k) {
      if (ROLL20_META_KEYS.test(k)) return;
      out[k] = d[k];
    });
    return out;
  }

  function isRoll20(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
    if (str(d._vtt_format).toLowerCase() === 'roll20') return true;
    if (str(d._type).toLowerCase() === 'character') return true;
    var bag = roll20AttrBag(d);
    var keys = Object.keys(bag);
    var npcish = keys.filter(function (k) { return /^npc_/i.test(k); }).length;
    var sheetish = keys.filter(function (k) {
      return /^(character_name|char_name|npc_ac|npc_hp|strength|dexterity|constitution|intelligence|wisdom|charisma|armor_class|hit_points)$/i.test(k);
    }).length;
    return npcish >= 2 || sheetish >= 1 || !!(d.attributes && typeof d.attributes === 'object');
  }

  // ------------------------------------------------------------------
  // Foundry dnd5e → tracker sheet
  // ------------------------------------------------------------------

  // dnd5e traits store Sets; serialized exports may arrive as arrays or
  // {values: [...]} — normalize both.
  function setToArr(v) {
    if (v == null) return [];
    if (Array.isArray(v)) return v.map(function (x) { return str(x); });
    if (typeof v === 'object' && Array.isArray(v.values)) return v.values.map(String);
    return [String(v)];
  }

  function foundryDamageTokens(sys) {
    var tr = sys.traits || {};
    var di = setToArr((tr.di && tr.di.value) || []);
    var dr = setToArr((tr.dr && tr.dr.value) || []);
    var dv = setToArr((tr.dv && tr.dv.value) || []);
    var hasAll = di.some(function (x) { return str(x).toUpperCase() === 'ALL'; });
    return {
      resistances: hasAll ? [] : dr,   // 'ALL' damage immunity clears resistances (dnd5e rule)
      immunities: di,
      vulnerabilities: hasAll ? [] : dv
    };
  }

  function foundryAc(sys) {
    var ac = (sys.attributes && sys.attributes.ac) || {};
    if (ac.flat != null) return num(ac.flat, null);
    if (ac.bonus != null) return num(ac.bonus, null);
    var m = str(ac.formula).match(/-?\d+/);
    return m ? num(m[0], null) : null;
  }

  function foundrySpeed(sys) {
    var mv = (sys.attributes && sys.attributes.movement) || {};
    var walk = mv.speeds && mv.speeds.walk;
    if (walk != null) return num(walk, 30);
    var legacy = sys.attributes && sys.attributes.speed;
    if (legacy != null) {
      var m = str(legacy).match(/\d+/);
      return m ? num(m[0], 30) : 30;
    }
    return null; // let the tracker default to 30
  }

  function foundryClasses(doc, sys) {
    var out = [];
    var seen = {};
    function push(name, level, sub) {
      var key = str(name).toLowerCase();
      if (!name || seen[key]) return;
      seen[key] = true;
      out.push({ name: str(name), level: Math.max(1, num(level, 1)), subclass: str(sub) });
    }
    // system.classes mirror (verified): keyed by identifier; entries are
    // class item docs with a linked .subclass item doc.
    var mirror = sys.classes || {};
    Object.keys(mirror).forEach(function (k) {
      var e = mirror[k];
      if (!e || typeof e !== 'object') return;
      var sub = e.subclass && typeof e.subclass === 'object' ? str(e.subclass.name) : '';
      push(e.name, e.system && e.system.levels, sub);
    });
    // Fallback: flat items[]. Exported item docs carry no parent link, so
    // subclass items attach heuristically to the most recent class.
    var items = Array.isArray(doc.items) ? doc.items : [];
    items.forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var t = str(it.type).toLowerCase();
      if (t === 'class') push(it.name, it.system && it.system.levels, '');
      else if (t === 'subclass' && out.length) out[out.length - 1].subclass = str(it.name);
    });
    return out;
  }

  // Conditions live on the token document, not the actor (v13 derives
  // system.conditions). Read prototypeToken.statuses; alias the dnd5e
  // 'blind' key to the tracker's 'blinded'.
  var CONDITION_ALIASES = { blind: 'blinded' };
  function foundryConditions(doc) {
    var st = (doc && doc.prototypeToken && doc.prototypeToken.statuses) || [];
    return setToArr(st).map(function (s) { return CONDITION_ALIASES[s] || s; });
  }

  function normalizeFoundryActor(doc) {
    var sys = sysOf(doc);
    var classes = foundryClasses(doc, sys);
    var feats = (Array.isArray(doc.items) ? doc.items : [])
      .filter(function (it) { return it && str(it.type).toLowerCase() === 'feat'; })
      .map(function (it) { return str(it.name); })
      .filter(Boolean);
    var traits = foundryDamageTokens(sys);
    var hp = (sys.attributes && sys.attributes.hp) || {};
    var hpVal = hp.value != null ? num(hp.value, null) : null;
    var hpMax = hp.max != null ? num(hp.max, null) : null; // may be null: derive from HD+con in dnd5e
    var abilities = {};
    ABILITIES.forEach(function (k) {
      var a = sys.abilities && sys.abilities[k];
      abilities[k] = a && a.value != null ? num(a.value, 10) : 10;
    });
    var level = num(sys.details && sys.details.level, 0);
    var cr = sys.details && sys.details.cr;
    if (!level && cr) {
      // NPC actors carry CR instead of level — rough mapping: CR ≈ level.
      var crNum = parseFloat(str(cr));
      level = Number.isFinite(crNum) && crNum > 0 ? Math.max(1, Math.round(crNum)) : 1;
    }
    var speed = foundrySpeed(sys);
    var ac = foundryAc(sys);
    var slots = {};
    var spells = sys.spells || {};
    Object.keys(spells).forEach(function (k) {
      var m = /^spell([1-9])$/.exec(k);
      var e = spells[k];
      var v = e && e.value != null ? num(e.value, 0) : 0;
      if (m) slots[m[1]] = v;
      else if (k === 'pact') slots.pact = v;
    });
    return {
      id: str(doc._id) || undefined,   // stable id so re-imports merge, not duplicate
      name: str(doc.name),
      player: '',
      type: str(doc.type).toLowerCase() === 'npc' ? 'npc' : 'pc',
      race: '',
      background: '',
      level: level || 1,
      str: abilities.str, dex: abilities.dex, con: abilities.con,
      int: abilities.int, wis: abilities.wis, cha: abilities.cha,
      hp: hpVal != null ? hpVal : 0,
      hpMax: hpMax != null ? hpMax : (hpVal != null ? hpVal : 0),
      tempHp: num(hp.temp, 0),
      ac: ac != null ? ac : 10,
      speed: speed != null ? speed + ' ft.' : '30 ft.',
      classes: classes,
      class: classes.length ? classes[0].name : '',
      subclass: classes.length ? classes[0].subclass : '',
      feats: feats,
      resistances: traits.resistances.join(', '),
      immunities: traits.immunities.join(', '),
      vulnerabilities: traits.vulnerabilities.join(', '),
      conditions: foundryConditions(doc),
      spellSlots: slots,
      _vttSource: 'foundry-dnd5e',
      _vttRaw: doc
    };
  }

  function normalizeFoundry(doc) {
    var ch = normalizeFoundryActor(doc);
    var isNpc = ch.type === 'npc';
    return { party: isNpc ? [] : [ch], villains: isNpc ? [ch] : [] };
  }

  function normalizeFoundryList(arr) {
    var party = [];
    var villains = [];
    (Array.isArray(arr) ? arr : []).forEach(function (doc) {
      var v = normalizeFoundry(doc);
      party = party.concat(v.party);
      villains = villains.concat(v.villains);
    });
    return { party: party, villains: villains };
  }

  // ------------------------------------------------------------------
  // Roll20 → tracker sheet (best-effort: attribute names vary per sheet)
  // ------------------------------------------------------------------

  function roll20Pick(bag, candidates) {
    var lower = {};
    Object.keys(bag).forEach(function (k) { lower[k.toLowerCase()] = bag[k]; });
    var i, v;
    for (i = 0; i < candidates.length; i++) {
      v = lower[candidates[i].toLowerCase()];
      if (v !== undefined && v !== '' && v !== null) return v;
    }
    // substring fallback (sheet versions drift in names)
    for (i = 0; i < candidates.length; i++) {
      var c = candidates[i].toLowerCase();
      var hit = Object.keys(lower).filter(function (k) { return k.indexOf(c) !== -1; });
      if (hit.length) {
        hit.sort(function (a, b) { return a.length - b.length; }); // closest match first
        return lower[hit[0]];
      }
    }
    return null;
  }

  function roll20Num(v, dflt) {
    if (v == null) return dflt;
    var m = String(v).match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : dflt;
  }

  function roll20Hp(v) {
    if (v == null) return null;
    var s = String(v);
    var m = s.match(/^(\d+)\s*\/\s*(\d+)/); // "current/max"
    if (m) return { value: parseInt(m[1], 10), max: parseInt(m[2], 10) };
    var n = roll20Num(s, null);
    return n != null ? { value: n, max: null } : null;
  }

  var R2_CANDIDATES = {
    name: ['character_name', 'name', 'char_name', 'npc_name'],
    str: ['strength', 'npc_strength', 'str', 'npc_str'],
    dex: ['dexterity', 'npc_dexterity', 'dex', 'npc_dex'],
    con: ['constitution', 'npc_constitution', 'con', 'npc_con'],
    int: ['intelligence', 'npc_intelligence', 'int', 'npc_int'],
    wis: ['wisdom', 'npc_wisdom', 'wis', 'npc_wis'],
    cha: ['charisma', 'npc_charisma', 'cha', 'npc_cha'],
    ac: ['npc_ac', 'ac', 'armor_class', 'npc_armor_class'],
    hp: ['npc_hp', 'hp', 'hit_points', 'health', 'npc_health', 'current_hp'],
    speed: ['npc_speed', 'speed', 'movement', 'npc_movement', 'move'],
    init: ['npc_init_bonus', 'init_bonus', 'initiative', 'npc_initiative', 'init'],
    level: ['npc_level', 'level', 'char_level', 'npc_character_level'],
    cls: ['npc_class', 'class', 'character_class', 'npc_character_class'],
    feats: ['npc_feats', 'feats', 'npc_feat', 'feat']
  };

  function roll20ToChar(doc) {
    var bag = roll20AttrBag(doc);
    function pick(field) { return roll20Pick(bag, R2_CANDIDATES[field] || []); }
    var hp = roll20Hp(pick('hp'));
    var keys = Object.keys(bag);
    var npcHits = keys.filter(function (k) { return /^npc_/i.test(k); }).length;
    var pcHits = keys.filter(function (k) {
      return /^(strength|dexterity|constitution|intelligence|wisdom|charisma|ac|hp|speed)$/i.test(k);
    }).length;
    // explicit round-trip hint from our export wins over the prefix heuristic
    var isNpc = doc._vtt_npc === true ? true : (doc._vtt_npc === false ? false : npcHits > pcHits);
    var featsRaw = pick('feats');
    var feats = featsRaw
      ? String(featsRaw).split(/[,;\n]/).map(function (s) { return s.trim(); }).filter(Boolean)
      : [];
    return {
      id: str(doc.id || doc._charid) || undefined,
      name: str(pick('name') || doc.name),
      player: '',
      type: isNpc ? 'npc' : 'pc',
      race: '',
      background: '',
      level: Math.max(1, roll20Num(pick('level'), 1)),
      str: roll20Num(pick('str'), 10),
      dex: roll20Num(pick('dex'), 10),
      con: roll20Num(pick('con'), 10),
      int: roll20Num(pick('int'), 10),
      wis: roll20Num(pick('wis'), 10),
      cha: roll20Num(pick('cha'), 10),
      hp: hp ? hp.value : 0,
      hpMax: hp ? (hp.max != null ? hp.max : hp.value) : 0,
      tempHp: 0,
      ac: roll20Num(pick('ac'), 10),
      speed: (function () { var s = roll20Num(pick('speed'), null); return s != null ? s + ' ft.' : '30 ft.'; })(),
      classes: [],
      class: str(pick('cls')),
      subclass: '',
      feats: feats,
      resistances: '',
      immunities: '',
      vulnerabilities: '',
      conditions: [],
      spellSlots: {},
      _vttSource: 'roll20',
      _vttRaw: doc
    };
  }

  function normalizeRoll20(doc) {
    if (doc && Array.isArray(doc.characters)) {
      // our own buildRoll20Export payload — normalize each character
      var party = [];
      var villains = [];
      doc.characters.forEach(function (c) {
        var v = normalizeRoll20(c);
        party = party.concat(v.party);
        villains = villains.concat(v.villains);
      });
      return { party: party, villains: villains };
    }
    var ch = roll20ToChar(doc);
    var isNpc = ch.type === 'npc';
    return { party: isNpc ? [] : [ch], villains: isNpc ? [ch] : [] };
  }

  // ------------------------------------------------------------------
  // Tracker sheet → VTT (export)
  // ------------------------------------------------------------------

  function damageTokensFrom(s) {
    return String(s || '').split(/[,;]/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean)
      .map(function (t) { return t === 'all' ? 'ALL' : t; });
  }

  // Foundry dnd5e actor document. Minimal but valid: core fills missing
  // system fields from data-model defaults on import.
  function exportFoundryChar(ch) {
    var n = ch || {};
    var classes = (Array.isArray(n.classes) && n.classes.length)
      ? n.classes
      : [{ name: n.class || 'Character', level: n.level || 1, subclass: '' }];
    var items = [];
    classes.forEach(function (cl, i) {
      items.push({ name: str(cl.name) || ('Class ' + (i + 1)), type: 'class', system: { levels: Math.max(1, num(cl.level, 1)) } });
      if (str(cl.subclass)) items.push({ name: str(cl.subclass), type: 'subclass', system: {} });
    });
    (Array.isArray(n.feats) ? n.feats : []).forEach(function (f) {
      var name = f && typeof f === 'object' ? str(f.name || f.id || f.title) : str(f);
      if (name) items.push({ name: name, type: 'feat', system: {} });
    });
    var abilities = {};
    ABILITIES.forEach(function (k) { abilities[k] = { value: num(n[k], 10) }; });
    var speedNum = num((String(n.speed || '').match(/\d+/) || [30])[0], 30);
    var sys = {
      abilities: abilities,
      attributes: {
        ac: { flat: num(n.ac, 10), calc: 'flat' },
        hp: { value: num(n.hp, 0), max: num(n.hpMax, num(n.hp, 0)), temp: num(n.tempHp, 0) },
        movement: { speeds: { walk: speedNum } },
        init: { roll: { bonus: '' } },
        prof: num(n.profBonus, 2)
      },
      details: { level: Math.max(1, num(n.level, 1)) },
      traits: {}
    };
    // Physical damage types (slashing etc.) have no dnd5e trait equivalent;
    // they pass through unchanged and Foundry ignores unknown values.
    var dr = damageTokensFrom(n.resistances);
    var di = damageTokensFrom(n.immunities);
    var dv = damageTokensFrom(n.vulnerabilities);
    if (dr.length) sys.traits.dr = { value: dr };
    if (di.length) sys.traits.di = { value: di };
    if (dv.length) sys.traits.dv = { value: dv };
    return {
      name: str(n.name) || 'Character',
      type: (n.type === 'npc' || str(n.player) === 'NPC') ? 'npc' : 'character',
      flags: { dnd5e: { vttFormat: 'foundry-dnd5e' } },
      system: sys,
      items: items
    };
  }

  // Roll20 attribute map. Names follow the D&D 5E NPC-sheet convention
  // (npc_* family) because that is the only partially-verified naming
  // scheme; map them to your sheet's actual attributes before set()-ing.
  function exportRoll20Char(ch) {
    var n = ch || {};
    return {
      _vtt_format: 'roll20',
      _vtt_npc: (n.type === 'npc' || str(n.player) === 'NPC') ? true : false,
      character_name: str(n.name) || 'Character',
      strength: num(n.str, 10),
      dexterity: num(n.dex, 10),
      constitution: num(n.con, 10),
      intelligence: num(n.int, 10),
      wisdom: num(n.wis, 10),
      charisma: num(n.cha, 10),
      npc_ac: num(n.ac, 10),
      npc_hp: num(n.hp, 0),
      npc_hp_max: num(n.hpMax, num(n.hp, 0)),
      npc_speed: num((String(n.speed || '').match(/\d+/) || [30])[0], 30),
      npc_init_bonus: abilityMod(n.dex),
      npc_class: str(n.class),
      npc_level: Math.max(1, num(n.level, 1)),
      npc_feats: (Array.isArray(n.feats) ? n.feats : []).map(function (f) {
        return f && typeof f === 'object' ? str(f.name || f.id) : str(f);
      }).filter(Boolean).join('; '),
      npc_resistances: str(n.resistances),
      npc_immunities: str(n.immunities),
      notes: str(n.notes)
    };
  }

  function buildFoundryExport(party, villains) {
    var chars = (Array.isArray(party) ? party : []).concat(Array.isArray(villains) ? villains : []);
    return chars.map(exportFoundryChar); // bare array: directly importable by Foundry
  }

  function buildRoll20Export(party, villains, campaignName) {
    var chars = (Array.isArray(party) ? party : []).concat(Array.isArray(villains) ? villains : []);
    return {
      _vtt_format: 'roll20',
      exportedAt: new Date().toISOString(),
      campaignName: str(campaignName),
      characters: chars.map(exportRoll20Char),
      _note: 'Attribute names follow the D&D 5E NPC-sheet convention; remap to your sheet before using the Campaign API to set() them. Roll20 has no character-create API.'
    };
  }

  global.VTT = {
    isFoundryActor: isFoundryActor,
    isFoundryList: isFoundryList,
    isRoll20: isRoll20,
    normalizeFoundry: normalizeFoundry,
    normalizeFoundryList: normalizeFoundryList,
    normalizeRoll20: normalizeRoll20,
    exportFoundryChar: exportFoundryChar,
    exportRoll20Char: exportRoll20Char,
    buildFoundryExport: buildFoundryExport,
    buildRoll20Export: buildRoll20Export
  };
})(typeof window !== 'undefined' ? window : globalThis);