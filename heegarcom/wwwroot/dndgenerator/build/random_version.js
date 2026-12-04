// TO DO
// 1. Fix Cleric (flow of domains and equipment) and Rogue (expertise function) logic (~2227)
// 2. Test thoroughly

// Initialize stats and stats array
let stats = [];
let strength = 0;
let dexterity = 0;
let constitution = 0;
let intelligence = 0;
let wisdom = 0;
let charisma = 0;
let min = 0;
let max = 0;
let sum = 0;
let racialLanguage1;
let racialLanguage2;
let randomStatArray = [];
let stat1 = stats[0];
let stat2 = stats[1];
let stat3 = stats[2];
let stat4 = stats[3];
let stat5 = stats[4];
let stat6 = stats[5];
let newBackground1 = "";
let newBackground2 = 0;
let classCounter = 0;
let firstWeaponFirstSectionId = "form79_1";
let firstWeaponSecondSectionId = "form64_1";
let firstWeaponThirdSectionId = "form76_1";
let secondWeaponFirstSectionId = "form78_1";
let secondWeaponSecondSectionId = "form65_1";
let secondWeaponThirdSectionId = "form74_1";
let thirdWeaponFirstSectionId = "form77_1";
let thirdWeaponSecondSectionId = "form66_1";
let thirdWeaponThirdSectionId = "form75_1";
let currentName;
let bardModifier;
let charName;
let statModifier;
let nameGenerator = {};
let spellFormsByLevel = null;
let spellcastingProgression = {};
let spellListsByClass = {};
let cantripListsByClass = {};
let datasets = null;
let datasetsPromise = null;

const SPELL_LEVEL_KEYS = ["lvl1", "lvl2", "lvl3", "lvl4", "lvl5"];
const SPELL_DATASET_CLASS_KEYS = [
  "bard",
  "cleric",
  "druid",
  "sorcerer",
  "warlock",
  "wizard",
  "paladin",
  "ranger",
];
const SPELL_FORM_DEFAULTS = {
  cantrips: ["form213_3", "form204_3", "form203_3", "form202_3", "form201_3", "form200_3"],
  lvl1: ["form193_3", "form159_3", "form137_3", "form136_3", "form135_3", "form133_3", "form131_3", "form129_3", "form128_3", "form127_3", "form126_3", "form122_3"],
  lvl2: ["form161_3", "form115_3", "form192_3", "form190_3", "form187_3", "form184_3", "form181_3", "form178_3", "form177_3", "form172_3", "form169_3", "form166_3", "form163_3"],
  lvl3: ["form157_3", "form158_3", "form156_3", "form155_3", "form154_3", "form153_3", "form152_3", "form151_3", "form150_3", "form149_3", "form148_3", "form147_3", "form146_3"],
  lvl4: ["form110_3", "form145_3", "form144_3", "form109_3", "form108_3", "form107_3", "form132_3", "form106_3", "form130_3", "form105_3", "form104_3", "form103_3", "form102_3"],
  lvl5: ["form123_3", "form124_3", "form121_3", "form120_3", "form119_3", "form118_3", "form117_3", "form116_3", "form125_3"],
  slotsTotal: {
    1: "form97_3",
    2: "form94_3",
    3: "form99_3",
    4: "form93_3",
    5: "form95_3",
    6: "form96_3",
    7: "form101_3",
    8: "form100_3",
    9: "form98_3",
  },
  slotsRemaining: {
    1: "form207_3",
    2: "form205_3",
    3: "form209_3",
    4: "form197_3",
    5: "form206_3",
    6: "form212_3",
    7: "form211_3",
    8: "form210_3",
    9: "form208_3",
  },
};

function loadJson(path) {
  return fetch(path).then((res) => {
    if (!res.ok) {
      throw new Error(`Failed to load ${path}: ${res.status}`);
    }
    return res.json();
  });
}

function normalizeSpellFormsByLevel(config, legacyCantripForms) {
  const safeConfig = config && typeof config === "object" ? config : {};
  const normalized = {
    cantrips: Array.isArray(safeConfig.cantrips) ? safeConfig.cantrips.slice() : [],
    lvl1: Array.isArray(safeConfig.lvl1) ? safeConfig.lvl1.slice() : [],
    lvl2: Array.isArray(safeConfig.lvl2) ? safeConfig.lvl2.slice() : [],
    lvl3: Array.isArray(safeConfig.lvl3) ? safeConfig.lvl3.slice() : [],
    lvl4: Array.isArray(safeConfig.lvl4) ? safeConfig.lvl4.slice() : [],
    lvl5: Array.isArray(safeConfig.lvl5) ? safeConfig.lvl5.slice() : [],
    slotsTotal: safeConfig.slotsTotal && typeof safeConfig.slotsTotal === "object" ? { ...safeConfig.slotsTotal } : {},
    slotsRemaining: safeConfig.slotsRemaining && typeof safeConfig.slotsRemaining === "object" ? { ...safeConfig.slotsRemaining } : {},
  };

  if (normalized.cantrips.length === 0 && Array.isArray(legacyCantripForms) && legacyCantripForms.length > 0) {
    normalized.cantrips = legacyCantripForms.slice();
  }

  if (normalized.cantrips.length === 0) {
    normalized.cantrips = SPELL_FORM_DEFAULTS.cantrips.slice();
  }

  SPELL_LEVEL_KEYS.forEach((levelKey) => {
    if (!Array.isArray(normalized[levelKey]) || normalized[levelKey].length === 0) {
      normalized[levelKey] = SPELL_FORM_DEFAULTS[levelKey].slice();
    }
  });

  for (let spellLevel = 1; spellLevel <= 9; spellLevel++) {
    const levelKey = String(spellLevel);
    if (!normalized.slotsTotal[levelKey]) {
      normalized.slotsTotal[levelKey] = SPELL_FORM_DEFAULTS.slotsTotal[spellLevel];
    }
    if (!normalized.slotsRemaining[levelKey]) {
      normalized.slotsRemaining[levelKey] = SPELL_FORM_DEFAULTS.slotsRemaining[spellLevel];
    }
  }

  return normalized;
}

function loadSpellListsByClass() {
  const spellLoads = [];
  for (let classIndex = 0; classIndex < SPELL_DATASET_CLASS_KEYS.length; classIndex++) {
    const classKey = SPELL_DATASET_CLASS_KEYS[classIndex];
    for (let level = 1; level <= 5; level++) {
      const levelKey = "lvl" + level;
      const path = `datasets/${classKey}_spells_${levelKey}.json`;
      spellLoads.push(
        loadJson(path)
          .catch(() => [])
          .then((spells) => ({
            classKey,
            levelKey,
            spells: Array.isArray(spells) ? spells.slice() : [],
          }))
      );
    }
  }

  return Promise.all(spellLoads).then((entries) => {
    const grouped = {};
    for (let classIndex = 0; classIndex < SPELL_DATASET_CLASS_KEYS.length; classIndex++) {
      const classKey = SPELL_DATASET_CLASS_KEYS[classIndex];
      grouped[classKey] = {
        lvl1: [],
        lvl2: [],
        lvl3: [],
        lvl4: [],
        lvl5: [],
      };
    }

    for (let index = 0; index < entries.length; index++) {
      const entry = entries[index];
      grouped[entry.classKey][entry.levelKey] = entry.spells;
    }
    return grouped;
  });
}

function ensureDatasetsLoaded() {
  if (datasetsPromise) {
    return datasetsPromise;
  }
  datasetsPromise = Promise.all([
    loadJson("datasets/name_generator.json"),
    loadJson("datasets/standard_array.json"),
    loadJson("datasets/array_of_stat_combos.json"),
    loadJson("datasets/personality_traits.json"),
    loadJson("datasets/ideals.json"),
    loadJson("datasets/bonds.json"),
    loadJson("datasets/flaws.json"),
    loadJson("datasets/personality_background_traits.json"),
    loadJson("datasets/ideals_background.json"),
    loadJson("datasets/bonds_background.json"),
    loadJson("datasets/flaws_background.json"),
    loadJson("datasets/standard_languages.json"),
    loadJson("datasets/exotic_languages.json"),
    loadJson("datasets/simple_weapons.json"),
    loadJson("datasets/martial_weapons.json"),
    loadJson("datasets/simple_weapons_array.json"),
    loadJson("datasets/martial_weapons_array.json"),
    loadJson("datasets/spell_forms_by_level.json").catch(() => null),
    loadJson("datasets/cantrip_forms.json"),
    loadJson("datasets/bard_cantrips.json"),
    loadJson("datasets/cleric_cantrips.json"),
    loadJson("datasets/druid_cantrips.json"),
    loadJson("datasets/sorcerer_cantrips.json"),
    loadJson("datasets/warlock_cantrips.json"),
    loadJson("datasets/wizard_cantrips.json"),
    loadJson("datasets/spellcasting_progression.json").catch(() => ({})),
    loadSpellListsByClass(),
    loadJson("datasets/barbarian_subclasses.json"),
    loadJson("datasets/bard_subclasses.json"),
    loadJson("datasets/cleric_subclasses.json"),
    loadJson("datasets/druid_subclasses.json"),
    loadJson("datasets/fighter_subclasses.json"),
    loadJson("datasets/monk_subclasses.json"),
    loadJson("datasets/paladin_subclasses.json"),
    loadJson("datasets/ranger_subclasses.json"),
    loadJson("datasets/rogue_subclasses.json"),
    loadJson("datasets/sorcerer_subclasses.json"),
    loadJson("datasets/warlock_subclasses.json"),
    loadJson("datasets/wizard_subclasses.json"),
    loadJson("datasets/barbarian_subclass_features.json"),
    loadJson("datasets/bard_subclass_features.json"),
    loadJson("datasets/cleric_subclass_features.json"),
    loadJson("datasets/druid_subclass_features.json"),
    loadJson("datasets/fighter_subclass_features.json"),
    loadJson("datasets/monk_subclass_features.json"),
    loadJson("datasets/paladin_subclass_features.json"),
    loadJson("datasets/ranger_subclass_features.json"),
    loadJson("datasets/rogue_subclass_features.json"),
    loadJson("datasets/sorcerer_subclass_features.json"),
    loadJson("datasets/warlock_subclass_features.json"),
    loadJson("datasets/wizard_subclass_features.json"),
    loadJson("datasets/racial_features.json"),
    loadJson("datasets/backgrounds.json"),
    loadJson("datasets/background_features.json"),
    loadJson("datasets/pibf_bias.json").catch(() => null),
    loadJson("datasets/class_progression.json").catch(() => ({})),
    loadJson("datasets/class_features_by_level.json").catch(() => ({})),
    loadJson("datasets/subclass_features_by_level.json").catch(() => ({})),
  ]).then(
    ([
      nameGeneratorData,
      standardArray,
      arrayOfStatCombos,
      traits,
      ideals,
      bonds,
      flaws,
      backgroundPersonalityTraits,
      backgroundIdeals,
      backgroundBonds,
      backgroundFlaws,
      standardLanguages,
      exoticLanguages,
      simpleWeapons,
      martialWeapons,
      simpleWeaponsArray,
      martialWeaponsArray,
      spellFormsByLevelData,
      cantripFormsData,
      bardCantripsData,
      clericCantripsData,
      druidCantripsData,
      sorcererCantripsData,
      warlockCantripsData,
      wizardCantripsData,
      spellcastingProgressionData,
      spellListsByClassData,
      barbarianSubclasses,
      bardSubclasses,
      clericSubclasses,
      druidSubclasses,
      fighterSubclasses,
      monkSubclasses,
      paladinSubclasses,
      rangerSubclasses,
      rogueSubclasses,
      sorcererSubclasses,
      warlockSubclasses,
      wizardSubclasses,
      barbarianSubclassFeatures,
      bardSubclassFeatures,
      clericSubclassFeatures,
      druidSubclassFeatures,
      fighterSubclassFeatures,
      monkSubclassFeatures,
      paladinSubclassFeatures,
      rangerSubclassFeatures,
      rogueSubclassFeatures,
      sorcererSubclassFeatures,
      warlockSubclassFeatures,
      wizardSubclassFeatures,
      racialFeatures,
      backgrounds,
      backgroundFeatures,
      pibfBias,
      classProgression,
      classFeaturesByLevel,
      subclassFeaturesByLevel,
    ]) => {
      datasets = {
        nameGenerator: nameGeneratorData,
        standardArray,
        arrayOfStatCombos,
        traits,
        ideals,
        bonds,
        flaws,
        backgroundPersonalityTraits,
        backgroundIdeals,
        backgroundBonds,
        backgroundFlaws,
        standardLanguages,
        exoticLanguages,
        simpleWeapons,
        martialWeapons,
        simpleWeaponsArray,
        martialWeaponsArray,
        spellFormsByLevel: normalizeSpellFormsByLevel(spellFormsByLevelData, cantripFormsData),
        spellcastingProgression: spellcastingProgressionData && typeof spellcastingProgressionData === "object" ? spellcastingProgressionData : {},
        spellListsByClass: spellListsByClassData && typeof spellListsByClassData === "object" ? spellListsByClassData : {},
        cantripListsByClass: {
          bard: Array.isArray(bardCantripsData) ? bardCantripsData.slice() : [],
          cleric: Array.isArray(clericCantripsData) ? clericCantripsData.slice() : [],
          druid: Array.isArray(druidCantripsData) ? druidCantripsData.slice() : [],
          sorcerer: Array.isArray(sorcererCantripsData) ? sorcererCantripsData.slice() : [],
          warlock: Array.isArray(warlockCantripsData) ? warlockCantripsData.slice() : [],
          wizard: Array.isArray(wizardCantripsData) ? wizardCantripsData.slice() : [],
          paladin: [],
          ranger: [],
        },
        barbarianSubclasses,
        bardSubclasses,
        clericSubclasses,
        druidSubclasses,
        fighterSubclasses,
        monkSubclasses,
        paladinSubclasses,
        rangerSubclasses,
        rogueSubclasses,
        sorcererSubclasses,
        warlockSubclasses,
        wizardSubclasses,
        barbarianSubclassFeatures,
        bardSubclassFeatures,
        clericSubclassFeatures,
        druidSubclassFeatures,
        fighterSubclassFeatures,
        monkSubclassFeatures,
        paladinSubclassFeatures,
        rangerSubclassFeatures,
        rogueSubclassFeatures,
        sorcererSubclassFeatures,
        warlockSubclassFeatures,
        wizardSubclassFeatures,
        racialFeatures,
        backgrounds,
        backgroundFeatures,
        pibfBias,
        classProgression,
        classFeaturesByLevel,
        subclassFeaturesByLevel,
      };
    }
  );
  return datasetsPromise;
}

function escape_features_html(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function render_features_traits_rich(featuresLines) {
  const richElement = document.getElementById("form106_1_rich");
  if (!richElement) {
    return;
  }

  const lines = Array.isArray(featuresLines) ? featuresLines : [];
  const richLines = [];
  for (let index = 0; index < lines.length; index++) {
    const currentLine = String(lines[index] == null ? "" : lines[index]).trim();
    if (currentLine.length === 0) {
      richLines.push('<div class="features-line">&nbsp;</div>');
      continue;
    }

    const separatorIndex = currentLine.indexOf(":");
    if (separatorIndex > 0) {
      const featureName = currentLine.slice(0, separatorIndex + 1).trim();
      const featureDescription = currentLine.slice(separatorIndex + 1).trim();
      if (featureDescription.length > 0) {
        richLines.push(
          `<div class="features-line"><strong>${escape_features_html(featureName)}</strong> ${escape_features_html(featureDescription)}</div>`
        );
      } else {
        richLines.push(
          `<div class="features-line"><strong>${escape_features_html(featureName)}</strong></div>`
        );
      }
      continue;
    }

    richLines.push(
      `<div class="features-line"><strong>${escape_features_html(currentLine)}</strong></div>`
    );
  }

  richElement.innerHTML = richLines.join("");
  const textarea = document.getElementById("form106_1");
  if (textarea && !textarea.dataset.featuresTraitsBinding) {
    textarea.dataset.featuresTraitsBinding = "true";
    const showEditableFeatures = () => {
      textarea.style.color = "#000";
      textarea.style.caretColor = "#000";
      richElement.style.display = "none";
    };
    const hideEditableFeatures = () => {
      textarea.style.color = "transparent";
      textarea.style.caretColor = "transparent";
      richElement.style.display = "block";
    };
    textarea.addEventListener("focus", showEditableFeatures);
    textarea.addEventListener("mousedown", showEditableFeatures);
    textarea.addEventListener("pointerdown", showEditableFeatures);
    textarea.addEventListener("touchstart", showEditableFeatures, { passive: true });
    textarea.addEventListener("keydown", showEditableFeatures);
    textarea.addEventListener("blur", hideEditableFeatures);
    textarea.style.color = "transparent";
    textarea.style.caretColor = "transparent";
    richElement.style.display = "block";
  }
  if (document.body && document.body.classList) {
    document.body.classList.add("rich-features-enabled");
  }
}

function pibf_merge_unique(target, additions) {
  if (!Array.isArray(target) || !Array.isArray(additions)) {
    return target;
  }
  for (let i = 0; i < additions.length; i++) {
    if (!target.includes(additions[i])) {
      target.push(additions[i]);
    }
  }
  return target;
}

function pibf_unique_nonempty_list(list) {
  if (!Array.isArray(list)) {
    return [];
  }
  const uniqueList = [];
  for (let listIndex = 0; listIndex < list.length; listIndex++) {
    const normalizedEntry = String(list[listIndex] || "").trim();
    if (!normalizedEntry || uniqueList.includes(normalizedEntry)) {
      continue;
    }
    uniqueList.push(normalizedEntry);
  }
  return uniqueList;
}

function pibf_read_bias_list(container, key) {
  if (!container || !key || !Array.isArray(container[key])) {
    return [];
  }
  return container[key];
}

function parse_pibf_class_name(classAndLevelText) {
  const normalized = String(classAndLevelText || "").trim();
  if (!normalized) {
    return "";
  }
  return normalized.replace(/\s+\d+\s*$/, "").trim();
}

function normalize_pibf_alignment_word(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "lawful") {
    return "Lawful";
  }
  if (normalized === "neutral") {
    return "Neutral";
  }
  if (normalized === "chaotic") {
    return "Chaotic";
  }
  if (normalized === "good") {
    return "Good";
  }
  if (normalized === "evil") {
    return "Evil";
  }
  return "";
}

function parse_pibf_alignment_values(alignmentText) {
  const normalized = String(alignmentText || "").trim();
  if (!normalized) {
    return ["", ""];
  }
  if (/^true\s+neutral$/i.test(normalized)) {
    return ["Neutral", "Neutral"];
  }
  const parts = normalized.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return [
      normalize_pibf_alignment_word(parts[0]),
      normalize_pibf_alignment_word(parts[1]),
    ];
  }
  return ["", ""];
}

function get_current_pibf_context() {
  const classAndLevelField = document.getElementById("form94_1");
  const alignmentField = document.getElementById("form92_1");
  const backgroundField = document.getElementById("form93_1");
  return {
    className: parse_pibf_class_name(classAndLevelField && classAndLevelField.value),
    alignmentValues: parse_pibf_alignment_values(alignmentField && alignmentField.value),
    backgroundName: String((backgroundField && backgroundField.value) || "").trim(),
  };
}

function get_default_pibf_bias_config() {
  const traits = Array.isArray(datasets && datasets.traits) ? datasets.traits : [];
  const ideals = Array.isArray(datasets && datasets.ideals) ? datasets.ideals : [];
  const bonds = Array.isArray(datasets && datasets.bonds) ? datasets.bonds : [];
  const flaws = Array.isArray(datasets && datasets.flaws) ? datasets.flaws : [];
  const backgroundPersonalityTraits = Array.isArray(datasets && datasets.backgroundPersonalityTraits) ? datasets.backgroundPersonalityTraits : [];
  const backgroundIdeals = Array.isArray(datasets && datasets.backgroundIdeals) ? datasets.backgroundIdeals : [];
  const backgroundBonds = Array.isArray(datasets && datasets.backgroundBonds) ? datasets.backgroundBonds : [];
  const backgroundFlaws = Array.isArray(datasets && datasets.backgroundFlaws) ? datasets.backgroundFlaws : [];

  return {
    traits: {
      byClass: {},
      byAlignment: {},
      byBackground: {},
      fallback: pibf_unique_nonempty_list(traits.concat(backgroundPersonalityTraits)),
    },
    ideals: {
      byClass: {},
      byAlignment: {},
      byBackground: {},
      fallback: pibf_unique_nonempty_list(ideals.concat(backgroundIdeals)),
    },
    bonds: {
      byClass: {},
      byAlignment: {},
      byBackground: {},
      fallback: pibf_unique_nonempty_list(bonds.concat(backgroundBonds)),
    },
    flaws: {
      byClass: {},
      byAlignment: {},
      byBackground: {},
      fallback: pibf_unique_nonempty_list(flaws.concat(backgroundFlaws)),
    },
  };
}

const PIBF_RELIGIOUS_LEAK_PATTERN = /\b(faith|deity|god|goddess|temple|holy|saint|abbot|clergy|divine|prayer|shrine|piety|religious|heretic)\b/i;
const PIBF_CLASS_DENY_PATTERNS = {};
[
  "Barbarian",
  "Bard",
  "Fighter",
  "Monk",
  "Ranger",
  "Rogue",
  "Sorcerer",
  "Wizard",
].forEach((className) => {
  PIBF_CLASS_DENY_PATTERNS[className] = {
    traits: [PIBF_RELIGIOUS_LEAK_PATTERN],
    ideals: [PIBF_RELIGIOUS_LEAK_PATTERN],
    bonds: [PIBF_RELIGIOUS_LEAK_PATTERN],
    flaws: [PIBF_RELIGIOUS_LEAK_PATTERN],
  };
});

function filter_pibf_pool_for_class(category, classKey, entries) {
  const source = Array.isArray(entries) ? entries : [];
  if (source.length === 0) {
    return [];
  }

  const classRules = PIBF_CLASS_DENY_PATTERNS[classKey];
  if (!classRules) {
    return source.slice();
  }

  const patterns = Array.isArray(classRules[category]) ? classRules[category] : [];
  if (patterns.length === 0) {
    return source.slice();
  }

  const filtered = [];
  for (let index = 0; index < source.length; index++) {
    const entry = String(source[index] || "");
    let blocked = false;
    for (let patternIndex = 0; patternIndex < patterns.length; patternIndex++) {
      if (patterns[patternIndex].test(entry)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) {
      filtered.push(source[index]);
    }
  }
  return filtered;
}

function build_pibf_pool_from_bias(biasConfig, category, classKey, alignmentValues, backgroundKey) {
  const categoryConfig = (biasConfig && biasConfig[category]) || {};
  const byClass = categoryConfig.byClass || {};
  const byAlignment = categoryConfig.byAlignment || {};
  const byBackground = categoryConfig.byBackground || {};
  const balance = (alignmentValues && alignmentValues[0]) || "";
  const morality = (alignmentValues && alignmentValues[1]) || "";
  const pool = [];

  pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byClass, classKey)));
  if (category === "traits") {
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, balance)));
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, morality)));
  } else if (category === "ideals") {
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, morality)));
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, balance)));
  } else if (category === "bonds") {
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, balance)));
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, morality)));
  } else if (category === "flaws") {
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, balance)));
    pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, morality)));
  }
  pibf_merge_unique(pool, pibf_unique_nonempty_list(pibf_read_bias_list(byBackground, backgroundKey)));
  return filter_pibf_pool_for_class(category, classKey, pibf_unique_nonempty_list(pool));
}

function get_pibf_fallback_pool(biasConfig, category, classKey = "") {
  const fallbackList = (((biasConfig || {})[category] || {}).fallback || []);
  return filter_pibf_pool_for_class(category, classKey, pibf_unique_nonempty_list(fallbackList));
}

function build_pibf_ideal_alignment_tag_map(biasConfig) {
  const tagMap = {};
  const byAlignment = ((((biasConfig || {}).ideals || {}).byAlignment) || {});
  const alignmentTags = ["Lawful", "Neutral", "Chaotic", "Good", "Evil"];
  for (let tagIndex = 0; tagIndex < alignmentTags.length; tagIndex++) {
    const tagName = alignmentTags[tagIndex];
    const entries = pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, tagName));
    for (let entryIndex = 0; entryIndex < entries.length; entryIndex++) {
      const entry = entries[entryIndex];
      if (!tagMap[entry]) {
        tagMap[entry] = [];
      }
      if (!tagMap[entry].includes(tagName)) {
        tagMap[entry].push(tagName);
      }
    }
  }
  return tagMap;
}

function pibf_text_matches_any_pattern(text, patterns) {
  for (let patternIndex = 0; patternIndex < patterns.length; patternIndex++) {
    if (patterns[patternIndex].test(text)) {
      return true;
    }
  }
  return false;
}

function pibf_ideal_conflicts_with_alignment_keywords(idealText, balance, morality) {
  const normalizedText = String(idealText || "").toLowerCase();
  const lawfulLeanPatterns = [/\border\b/, /\blaw\b/, /\bobedien/, /\bdisciplin/, /\bhierarchy\b/, /\btradition\b/];
  const chaoticLeanPatterns = [/\bindependence\b/, /\bfreedom\b/, /\banarch/, /\brebel/, /\bno one tells me\b/];
  const goodLeanPatterns = [/\bgreater good\b/, /\bcharity\b/, /\bcompassion\b/, /\bmercy\b/, /\baltruism\b/, /\bself[- ]sacrifice\b/];
  const evilLeanPatterns = [/\bdomination\b/, /\btyranny\b/, /\bcruelty\b/, /\bpower at any cost\b/, /\bmight makes right\b/, /\bexploit\b/];

  if (balance === "Chaotic" && pibf_text_matches_any_pattern(normalizedText, lawfulLeanPatterns)) {
    return true;
  }
  if (balance === "Lawful" && pibf_text_matches_any_pattern(normalizedText, chaoticLeanPatterns)) {
    return true;
  }
  if (morality === "Evil" && pibf_text_matches_any_pattern(normalizedText, goodLeanPatterns)) {
    return true;
  }
  if (morality === "Good" && pibf_text_matches_any_pattern(normalizedText, evilLeanPatterns)) {
    return true;
  }
  return false;
}

function pibf_ideal_conflicts_with_alignment_tags(idealEntry, idealTagMap, balance, morality) {
  const tags = (idealTagMap && idealTagMap[idealEntry]) || [];
  if (morality === "Good" && tags.includes("Evil")) {
    return true;
  }
  if (morality === "Evil" && tags.includes("Good")) {
    return true;
  }
  if (balance === "Lawful" && tags.includes("Chaotic")) {
    return true;
  }
  if (balance === "Chaotic" && tags.includes("Lawful")) {
    return true;
  }
  return false;
}

function filter_pibf_ideals_for_alignment(idealPool, biasConfig, idealTagMap, balance, morality) {
  const validBalance = balance === "Lawful" || balance === "Neutral" || balance === "Chaotic";
  const validMorality = morality === "Good" || morality === "Neutral" || morality === "Evil";
  if (!validBalance && !validMorality) {
    return idealPool;
  }

  const filtered = [];
  for (let idealIndex = 0; idealIndex < idealPool.length; idealIndex++) {
    const idealEntry = idealPool[idealIndex];
    if (pibf_ideal_conflicts_with_alignment_tags(idealEntry, idealTagMap, balance, morality)) {
      continue;
    }
    if (pibf_ideal_conflicts_with_alignment_keywords(idealEntry, balance, morality)) {
      continue;
    }
    filtered.push(idealEntry);
  }
  if (filtered.length > 0) {
    return filtered;
  }

  const byAlignment = (((biasConfig || {}).ideals || {}).byAlignment || {});
  let fallbackPool = [];
  pibf_merge_unique(fallbackPool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, morality)));
  pibf_merge_unique(fallbackPool, pibf_unique_nonempty_list(pibf_read_bias_list(byAlignment, balance)));
  fallbackPool = pibf_unique_nonempty_list(fallbackPool).filter((idealEntry) => {
    return (
      !pibf_ideal_conflicts_with_alignment_tags(idealEntry, idealTagMap, balance, morality) &&
      !pibf_ideal_conflicts_with_alignment_keywords(idealEntry, balance, morality)
    );
  });
  if (fallbackPool.length > 0) {
    return fallbackPool;
  }
  return idealPool;
}

function pick_pibf_entry(pool, fallbackPool, hardFallback) {
  const sourcePool = Array.isArray(pool) && pool.length > 0
    ? pool
    : (Array.isArray(fallbackPool) && fallbackPool.length > 0 ? fallbackPool : []);
  if (sourcePool.length === 0) {
    return hardFallback || "";
  }
  return sourcePool[Math.floor(Math.random() * sourcePool.length)];
}

function strip_pibf_ideal_alignment_suffix(idealText) {
  return String(idealText || "").replace(/\s+\((Lawful|Neutral|Chaotic|Good|Evil)\)\s*$/i, "");
}

async function reroll_pibf_only() {
  try {
    await ensureDatasetsLoaded();
    const context = get_current_pibf_context();
    const biasConfig = datasets.pibfBias || get_default_pibf_bias_config();
    const idealTagMap = build_pibf_ideal_alignment_tag_map(biasConfig);

    const traitsPool = build_pibf_pool_from_bias(
      biasConfig,
      "traits",
      context.className,
      context.alignmentValues,
      context.backgroundName
    );
    const idealsPool = filter_pibf_ideals_for_alignment(
      build_pibf_pool_from_bias(
        biasConfig,
        "ideals",
        context.className,
        context.alignmentValues,
        context.backgroundName
      ),
      biasConfig,
      idealTagMap,
      context.alignmentValues[0],
      context.alignmentValues[1]
    );
    const bondsPool = build_pibf_pool_from_bias(
      biasConfig,
      "bonds",
      context.className,
      context.alignmentValues,
      context.backgroundName
    );
    const flawsPool = build_pibf_pool_from_bias(
      biasConfig,
      "flaws",
      context.className,
      context.alignmentValues,
      context.backgroundName
    );

    document.getElementById("form102_1").value = pick_pibf_entry(
      traitsPool,
      get_pibf_fallback_pool(biasConfig, "traits", context.className),
      "Adaptable. I adjust quickly to unfamiliar situations."
    );
    document.getElementById("form100_1").value = strip_pibf_ideal_alignment_suffix(
      pick_pibf_entry(
        idealsPool,
        get_pibf_fallback_pool(biasConfig, "ideals", context.className),
        "Self-improvement. The goal of a life of study is the betterment of oneself."
      )
    );
    document.getElementById("form101_1").value = pick_pibf_entry(
      bondsPool,
      get_pibf_fallback_pool(biasConfig, "bonds", context.className),
      "I owe a debt I can never fully repay."
    );
    document.getElementById("form99_1").value = pick_pibf_entry(
      flawsPool,
      get_pibf_fallback_pool(biasConfig, "flaws", context.className),
      "I can be stubborn and slow to trust."
    );
  } catch (error) {
    console.error("PIBF reroll failed.", error);
  }
}

function pick_reroll_name_from(list, fallback = "") {
  if (!Array.isArray(list) || list.length === 0) {
    return fallback;
  }
  return list[Math.floor(Math.random() * list.length)];
}

function get_reroll_selected_sex() {
  const sexSelector = document.getElementById("sex_select");
  const selectedSex = String((sexSelector && sexSelector.value) || "").toLowerCase();
  if (selectedSex === "male" || selectedSex === "female") {
    return selectedSex;
  }
  return "random";
}

function resolve_name_reroll_race_mapping(raceText) {
  const raceValue = String(raceText || "").trim();
  const raceLower = raceValue.toLowerCase();

  if (raceLower.includes("half-elf") || raceLower.includes("half elf")) {
    return { raceKey: "_halfelf", raceContext: "" };
  }
  if (raceLower.includes("half-orc") || raceLower.includes("half orc") || raceLower === "orc") {
    return { raceKey: "_halforc", raceContext: "" };
  }
  if (raceLower.includes("dragonborn")) {
    return { raceKey: "_dragonborn", raceContext: "" };
  }
  if (raceLower.includes("dwarf")) {
    return { raceKey: "_dwarf", raceContext: "" };
  }
  if (raceLower.includes("halfling")) {
    return { raceKey: "_halfling", raceContext: "" };
  }
  if (raceLower.includes("gnome")) {
    return { raceKey: "_gnome", raceContext: "" };
  }
  if (raceLower.includes("human")) {
    return { raceKey: "_human", raceContext: "" };
  }
  if (raceLower.includes("tiefling")) {
    return { raceKey: "_tiefling", raceContext: "" };
  }
  if (raceLower.includes("genasi")) {
    if (/^air genasi$/i.test(raceValue)) {
      return { raceKey: "_genasi", raceContext: "Air Genasi" };
    }
    if (/^earth genasi$/i.test(raceValue)) {
      return { raceKey: "_genasi", raceContext: "Earth Genasi" };
    }
    if (/^fire genasi$/i.test(raceValue)) {
      return { raceKey: "_genasi", raceContext: "Fire Genasi" };
    }
    if (/^water genasi$/i.test(raceValue)) {
      return { raceKey: "_genasi", raceContext: "Water Genasi" };
    }
    return { raceKey: "_genasi", raceContext: "" };
  }
  if (raceLower.includes("elf")) {
    return { raceKey: "_elf", raceContext: "" };
  }
  return { raceKey: "", raceContext: "" };
}

function build_rerolled_name_for_race(raceText) {
  const raceMap = datasets && datasets.nameGenerator && datasets.nameGenerator._races;
  if (!raceMap || typeof raceMap !== "object") {
    return "Nameless";
  }

  const mapping = resolve_name_reroll_race_mapping(raceText);
  let raceKey = mapping.raceKey;
  let raceContext = mapping.raceContext;

  if (!raceKey || !raceMap[raceKey]) {
    const availableRaceKeys = Object.keys(raceMap);
    raceKey = pick_reroll_name_from(availableRaceKeys, "");
    raceContext = "";
  }

  const raceNameData = raceMap[raceKey];
  if (!raceNameData) {
    return "Nameless";
  }

  let effectiveRaceNameData = raceNameData;
  if (
    raceKey === "_genasi" &&
    raceContext &&
    raceNameData.bySubrace &&
    raceNameData.bySubrace[raceContext]
  ) {
    effectiveRaceNameData = raceNameData.bySubrace[raceContext];
  }

  const selectedSex = get_reroll_selected_sex();
  const selectedGender = selectedSex === "male" || selectedSex === "female"
    ? selectedSex
    : (Math.random() < 0.5 ? "male" : "female");
  const maleFirstNamePool = Array.isArray(effectiveRaceNameData.firstNameMale) ? effectiveRaceNameData.firstNameMale : [];
  const femaleFirstNamePool = Array.isArray(effectiveRaceNameData.firstNameFemale) ? effectiveRaceNameData.firstNameFemale : [];
  let firstNamePool = selectedGender === "male" ? maleFirstNamePool : femaleFirstNamePool;
  if (firstNamePool.length === 0) {
    firstNamePool = selectedGender === "male" ? femaleFirstNamePool : maleFirstNamePool;
  }
  const finalFirstName = pick_reroll_name_from(firstNamePool, "Nameless");

  const singleNameChance = typeof raceNameData.singleNameChance === "number" ? raceNameData.singleNameChance : 0;
  let finalLastName = "";
  if (Math.random() >= singleNameChance) {
    finalLastName = pick_reroll_name_from(
      effectiveRaceNameData.lastName || raceNameData.lastName,
      ""
    );
  }

  if (!finalLastName) {
    return finalFirstName;
  }
  return finalFirstName + " " + finalLastName;
}

async function reroll_name_only() {
  try {
    await ensureDatasetsLoaded();
    const raceField = document.getElementById("form95_1");
    const rerolledName = build_rerolled_name_for_race(raceField && raceField.value);
    charName = rerolledName;
    document.getElementById("form96_1").value = rerolledName;
    document.getElementById("form8_2").value = rerolledName;
  } catch (error) {
    console.error("Name reroll failed.", error);
  }
}

// Function to get random number depending on int
function getRandomNumber(int) {
  return Math.ceil(Math.random() * int);
}

// Create stat modifiers for under the ability scores
function stat_modifier_generator(stat) {
  if (3 >= stat) {
    statModifier = -4;
  } else if (5 >= stat) {
    statModifier = -3;
  } else if (7 >= stat) {
    statModifier = -2;
  } else if (9 >= stat) {
    statModifier = -1;
  } else if (11 >= stat) {
    statModifier = 0;
  } else if (13 >= stat) {
    statModifier = 1;
  } else if (15 >= stat) {
    statModifier = 2;
  } else if (17 >= stat) {
    statModifier = 3;
  } else if (19 >= stat) {
    statModifier = 4;
  } else if (20 >= stat) {
    statModifier = 5;
  }
  return statModifier;
}

function shuffle(array) {
  let currentIndex = array.length,
    temporaryValue,
    randomIndex;

  // While there remain elements to shuffle...
  while (0 !== currentIndex) {
    // Pick a remaining element...
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex -= 1;

    // And swap it with the current element.
    temporaryValue = array[currentIndex];
    array[currentIndex] = array[randomIndex];
    array[randomIndex] = temporaryValue;
  }

  return array;
}

// Initialize length of all arrays
let lengthOfCheckedRaceArray = 0;
let lengthOfCheckedBackgroundArray = 0;
let lengthOfCheckedClassArray = 0;
let lengthOfCheckedAlignmentArray = 0;

// To determine which version is being used this variable will be assigned a value at the end of each version's ()
let versionForChecking = 0;

// Function that shows/hides whichever section isn't active (either the character page or the information page)
function show_or_hide_pages() {
  lastPage = document.getElementById("lastPage");
  dndPage = document.getElementById("dnd");
  if (lastPage.style.display === "none") {
    lastPage.style.display = "block";
    dndPage.style.display = "none";
  } else if (lastPage.style.display === "block") {
    lastPage.style.display = "none";
    dndPage.style.display = "block";
  } else {
    lastPage.style.display = "block";
    dndPage.style.display = "none";
  }
  if (
    document.getElementById("top_button").innerHTML === "Show Information Page"
  ) {
    document.getElementById("top_button").innerHTML = "Show Character Page";
  } else {
    document.getElementById("top_button").innerHTML = "Show Information Page";
  }
}

function show_func() {
  lastPage = document.getElementById("lastPage");
  dndPage = document.getElementById("dnd");
  if (lastPage.style.display === "block" || null) {
    lastPage.style.display = "none";
    dndPage.style.display = "block";
  }
  if (
    document.getElementById("top_button").innerHTML === "Show Character Page"
  ) {
    document.getElementById("top_button").innerHTML = "Show Information Page";
  }
}

function standard_version() {
  // STANDARD ARRAY STAT BLOCK

  // Standard array used for stats
  standard_array = datasets.standardArray.slice();

  // Assign the standard array to a different variable
  final_stat_array1 = standard_array;

  // Assign the shuffled array into individual variables
  stat1 = final_stat_array1[0];
  stat2 = final_stat_array1[1];
  stat3 = final_stat_array1[2];
  stat4 = final_stat_array1[3];
  stat5 = final_stat_array1[4];
  stat6 = final_stat_array1[5];

  // Assign individual stats to an array named stats
  stats = [stat1, stat2, stat3, stat4, stat5, stat6];

  stats = shuffle(stats);

  // 1 means standard
  versionForChecking = 1;

  // Return stats array
  return stats;
}

function roll_version() {
  // ROLL STATS STAT BLOCK

  // Function to remove the smallest number from an array, this is used in get_random_stat() to drop 4d6 to 3d6
  function remove_smallest_number(arr) {
    arr.splice(arr.indexOf(Math.min.apply(null, arr)), 1);
    return arr;
  }

  // Get a random stat for an ability score
  function get_random_stat() {
    randomStatArray = [];
    for (i = 0; i < 4; i++) {
      randomStatArray.push(getRandomNumber(6));
    }
    remove_smallest_number(randomStatArray);
    return randomStatArray;
  }

  // Function to get the sum of the 4d6 drop lowest that was rolled by get_random_stat()
  function get_sum(stat) {
    for (i = 0, sum = 0; i < stat.length; sum += stat[i++]) {}
    return sum;
  }

  // Block of arrays that are assigned a random stat each
  firstStat = get_random_stat();
  secondStat = get_random_stat();
  thirdStat = get_random_stat();
  fourthStat = get_random_stat();
  fifthStat = get_random_stat();
  sixthStat = get_random_stat();

  // Block of variables that had arrays that were summed up to equal a single number
  temporaryStatHolder1 = get_sum(firstStat);
  temporaryStatHolder2 = get_sum(secondStat);
  temporaryStatHolder3 = get_sum(thirdStat);
  temporaryStatHolder4 = get_sum(fourthStat);
  temporaryStatHolder5 = get_sum(fifthStat);
  temporaryStatHolder6 = get_sum(sixthStat);

  // Assign individual stats to an array named stats
  statspt1 = [
    temporaryStatHolder1,
    temporaryStatHolder2,
    temporaryStatHolder3,
    temporaryStatHolder4,
    temporaryStatHolder5,
    temporaryStatHolder6,
  ];

  stats = shuffle(statspt1);

  // 2 means roll
  versionForChecking = 2;

  // Return stats array
  return stats;
}

function pointbuy_version() {
  // POINT BUY STAT BLOCK

  // Array of all possible combinations of the point buy system
  array_of_stat_combos = datasets.arrayOfStatCombos.map((combo) => combo.slice());

  // Function to shuffle all the numbers in a random point buy combination into random order and return it
  function random_array() {
    number = Math.floor(Math.random() * 65);
    array = array_of_stat_combos[number];
    return array;
  }

  // Final array of the random point buy combination
  final_stat_array2 = random_array();

  // Block of variables that are assigned a random stat each
  stat1 = final_stat_array2[0];
  stat2 = final_stat_array2[1];
  stat3 = final_stat_array2[2];
  stat4 = final_stat_array2[3];
  stat5 = final_stat_array2[4];
  stat6 = final_stat_array2[5];

  // Assign individual stats to an array named stats
  stats = [stat1, stat2, stat3, stat4, stat5, stat6];

  stats = shuffle(stats);

  // 3 means pointbuy
  versionForChecking = 3;

  // Return stats array
  return stats;
}

// Function used to generate a new character
async function generate_character() {
  await ensureDatasetsLoaded();
  // Name generator object that contains all names
  nameGenerator = datasets.nameGenerator;
  spellFormsByLevel = datasets.spellFormsByLevel;
  spellcastingProgression = datasets.spellcastingProgression || {};
  spellListsByClass = datasets.spellListsByClass || {};
  cantripListsByClass = datasets.cantripListsByClass || {};

  // Initialize variables
  let language;
  let firstLanguage;
  let secondlanguage;
  let extralanguage;
  let knowledgeLanguage;
  let knowledgeLanguage2;
  let musicalinstrument;
  let musicalinstrument2;
  let musicalinstrument3;
  let artisantool;
  let randomAritsanTool;
  let soldierGamingSet;
  let gladiatorWeapon;
  let beefiness;
  let individualDiscrepancy;
  let randomValue;
  let lightGo;
  let finalFirstName;
  let finalLastName;
  let race;
  let ancestry;
  let ancestryHuman;
  let statTotal;
  let raceSplitter;
  let raceSplitter1;
  let raceSplitter2;
  let raceSplitter3;
  let subraceSplitter;
  let subraceSplitter1;
  let subraceSplitter2;
  let subraceSplitter3;
  let i;
  let j;
  let random;
  let random2;
  let random3;
  let random4;
  let random5;
  let random6;
  let className;
  let classAndLevelDisplay = "";
  let subclassName = "";
  let selectedLevel = 3;
  let proficiencyBonus = 2;
  let classHitDie = 8;
  let randomClassVariable;
  let randomChance;
  let clericBuild;
  let name;
  let newLangs;
  let newWeaponProfs;
  let newArmorProfs;
  let newToolProfs;
  let firstNumber;
  let secondNumber;
  let finalLanguages;
  let finalweaponProficiencies;
  let finalarmorProficiencies;
  let finaltoolProficiencies;
  let arrayOfAlignment;
  let lengthOfAlignmentArray;
  let AlignmentRandomizerNumber;
  let actualAlignment;
  let balanceAndMorality;
  let balance;
  let morality;
  let arrayOfBackgrounds;
  let lengthOfBackgroundArray;
  let BackgroundRandomizerNumber;
  let actualBackground;
  let raceNameLower;
  let raceNameLowerString;
  let arrayOfRaces;
  let lengthOfRaceArray;
  let RaceRandomizerNumber;
  let actualRace;
  let strengthModifier;
  let dexterityModifier;
  let constitutionModifier;
  let intelligenceModifier;
  let wisdomModifier;
  let charismaModifier;
  let number;
  let raceChecker;
  let arrayOfClass;
  let lengthOfClassArray;
  let ClassRandomizerNumber;
  let actualClass;
  let alignmentChecker = false;
  let hp = 0;
  let gold = 0;
  let armorClass = 0;
  let arrayOfCheckedClass = [];
  let dwarves = [];
  let dragonborn = [];
  let elves = [];
  let genasi = [];
  let gnomes = [];
  let halflings = [];
  let humans = [];
  let leftoverArray = [];
  let arrayOfCheckedRaces = [];
  let arrayOfCheckedAlignment = [];
  let arrayOfCheckedBackgrounds = [];
  let listOfExoticLanguages = datasets.exoticLanguages.slice();
  let listOfStandardLanguages = datasets.standardLanguages.slice();
  let martialWeapons = datasets.martialWeapons.slice();
  let simpleWeapons = datasets.simpleWeapons.slice();
  let simpleWeaponsChoices = [];
  let equipment = [];
  let spellcastingSection = [];
  let alliesAndOrganizations = [];
  let features = [];
  let additionalFeatures = [];
  let personalityTraits = [];
  let alignment = [];
  let arrayOfIdeals = [];
  let arrayOfBonds = [];
  let arrayOfFlaws = [];
  let proficienciesAndLanguages = [];
  let simpleWeaponsArray = datasets.simpleWeaponsArray.slice();
  let martialWeaponsArray = datasets.martialWeaponsArray.slice();
  let armor = {};
  let profsAndLangs = {
    languages: [],
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: [],
  };
  const classProgressionData = datasets.classProgression || {};
  const classFeaturesByLevelData = datasets.classFeaturesByLevel || {};
  const subclassFeaturesByLevelData = datasets.subclassFeaturesByLevel || {};

  function mergeUnique(target, additions) {
    for (let i = 0; i < additions.length; i++) {
      if (!target.includes(additions[i])) {
        target.push(additions[i]);
      }
    }
  }

  const traits = datasets.traits.slice();

  const ideals = datasets.ideals.slice();

  const bonds = datasets.bonds.slice();

  const flaws = datasets.flaws.slice();

  const backgroundPersonalityTraits = datasets.backgroundPersonalityTraits.slice();

  const backgroundIdeals = datasets.backgroundIdeals.slice();

  const backgroundBonds = datasets.backgroundBonds.slice();

  const backgroundFlaws = datasets.backgroundFlaws.slice();

  mergeUnique(traits, backgroundPersonalityTraits);
  mergeUnique(ideals, backgroundIdeals);
  mergeUnique(bonds, backgroundBonds);
  mergeUnique(flaws, backgroundFlaws);

  const racialFeatureMap = (datasets.racialFeatures && datasets.racialFeatures.features) || {};
  const racialFeatureTemplates = (datasets.racialFeatures && datasets.racialFeatures.templates) || {};
  const backgroundFeatureMap = (datasets.backgroundFeatures && datasets.backgroundFeatures.features) || {};
  const backgroundFeatureKeyByName = {
    "Acolyte": "acolyte",
    "Charlatan": "charlatan",
    "Criminal": "criminal",
    "Entertainer": "entertainer",
    "Folk Hero": "folkHero",
    "Gladiator": "gladiator",
    "Guild Artisan": "guildMembership",
    "Guild Merchant": "guildMembership",
    "Hermit": "hermit",
    "Knight": "knight",
    "Noble": "noble",
    "Outlander": "outlander",
    "Pirate": "pirate",
    "Sage": "sage",
    "Sailor": "sailor",
    "Soldier": "soldier",
    "Spy": "spy",
    "Street Urchin": "streetUrchin",
    "Apprentice": "apprentice",
    "Errand Runner": "errandRunner",
    "Farmhand": "farmhand",
    "Village Scout": "villageScout",
    "Apprentice to a Scribe": "apprenticeScribe",
    "Entertainer's Assistant": "entertainersAssistant",
    "Shopkeeper's Kid": "shopkeepersKid",
    "Wanderer": "wanderer",
    "Outcast": "outcast",
    "Laborer": "laborer",
    "Tavern Hand": "tavernHand",
    "Young Noble": "youngNoble",
    "Fisher's Child": "fishersChild",
    "Young Healer": "youngHealer",
    "Scholar's Son": "scholarsSon",
    "Bandit's Kin": "banditsKin",
    "Beggar's Companion": "beggarsCompanion",
    "Petty Criminal": "pettyCriminal",
    "Cultural Nomad": "culturalNomad",
  };
  const normalizedBackgroundFeatureKeyByName = {};

  function normalize_background_name(name) {
    return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  Object.keys(backgroundFeatureKeyByName).forEach((backgroundName) => {
    normalizedBackgroundFeatureKeyByName[normalize_background_name(backgroundName)] = backgroundFeatureKeyByName[backgroundName];
  });

  function resolve_background_feature_key(backgroundName) {
    if (backgroundFeatureKeyByName[backgroundName]) {
      return backgroundFeatureKeyByName[backgroundName];
    }
    return normalizedBackgroundFeatureKeyByName[normalize_background_name(backgroundName)] || "";
  }

  function getFeatureText(map, key, label) {
    if (map && map[key]) {
      return map[key];
    }
    return "[Missing " + label + ": " + key + "]";
  }

  function pushRacialFeature(key, targetArray) {
    const target = targetArray || features;
    target.push(getFeatureText(racialFeatureMap, key, "racial feature"));
  }

  function pushBackgroundFeature(key) {
    features.push(getFeatureText(backgroundFeatureMap, key, "background feature"));
  }

  function renderFeatureTemplate(template, replacements) {
    let output = template;
    const keys = Object.keys(replacements || {});
    for (let i = 0; i < keys.length; i++) {
      const replacementKey = keys[i];
      output = output.split("{" + replacementKey + "}").join(String(replacements[replacementKey]));
    }
    return output;
  }

  function pushRacialTemplate(templateKey, replacements, targetArray) {
    const template = getFeatureText(racialFeatureTemplates, templateKey, "racial feature template");
    const target = targetArray || features;
    target.push(renderFeatureTemplate(template, replacements || {}));
  }

  function push_racial_feature(key, targetArray) {
    pushRacialFeature(key, targetArray);
  }

  function push_background_feature(key) {
    pushBackgroundFeature(key);
  }

  function push_racial_template(templateKey, replacements, targetArray) {
    pushRacialTemplate(templateKey, replacements, targetArray);
  }

  function getSelectedLevel() {
    const levelSelector = document.getElementById("level_select");
    const parsedLevel = parseInt(levelSelector && levelSelector.value, 10);
    if (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 9) {
      return 3;
    }
    return parsedLevel;
  }

  function getSelectedSex() {
    const sexSelector = document.getElementById("sex_select");
    const selectedSex = String((sexSelector && sexSelector.value) || "").toLowerCase();
    if (selectedSex === "male" || selectedSex === "female") {
      return selectedSex;
    }
    return "random";
  }

  function getProficiencyBonus(level) {
    if (level >= 9) {
      return 4;
    }
    if (level >= 5) {
      return 3;
    }
    return 2;
  }

  function getClassProgressionEntry(baseClassName) {
    const fallbackHitDice = {
      Barbarian: 12,
      Fighter: 10,
      Paladin: 10,
      Ranger: 10,
      Bard: 8,
      Cleric: 8,
      Druid: 8,
      Monk: 8,
      Rogue: 8,
      Warlock: 8,
      Sorcerer: 6,
      Wizard: 6,
    };
    const sourceEntry = classProgressionData[baseClassName] || {};
    const hitDie = Number.isInteger(sourceEntry.hitDie)
      ? sourceEntry.hitDie
      : (fallbackHitDice[baseClassName] || 8);
    const subclassUnlockLevel = Number.isInteger(sourceEntry.subclassUnlockLevel)
      ? sourceEntry.subclassUnlockLevel
      : 3;
    return { hitDie, subclassUnlockLevel };
  }

  function collectLevelFeatures(levelMap, maxLevel) {
    const collected = [];
    if (!levelMap || typeof levelMap !== "object") {
      return collected;
    }
    for (let level = 1; level <= maxLevel; level++) {
      const levelKey = String(level);
      const levelFeatures = levelMap[levelKey];
      if (!Array.isArray(levelFeatures)) {
        continue;
      }
      for (let featureIndex = 0; featureIndex < levelFeatures.length; featureIndex++) {
        const featureText = String(levelFeatures[featureIndex] || "").trim();
        if (!featureText) {
          continue;
        }
        collected.push({ level, text: featureText });
      }
    }
    return collected;
  }

  function addLevelProgressionFeatures(baseClassName, selectedSubclassName, level) {
    const classLevelFeatures = collectLevelFeatures(
      classFeaturesByLevelData[baseClassName] || {},
      level
    );
    for (let featureIndex = 0; featureIndex < classLevelFeatures.length; featureIndex++) {
      const classFeature = classLevelFeatures[featureIndex];
      features.push(`Class Feature (Level ${classFeature.level}): ${classFeature.text}`);
    }

    if (!selectedSubclassName || level < 3) {
      return;
    }

    const subclassLevelMap =
      (((subclassFeaturesByLevelData[baseClassName] || {})[selectedSubclassName]) || {});
    let subclassLevelFeatures = collectLevelFeatures(subclassLevelMap, level);
    if (subclassLevelFeatures.length === 0) {
      const legacySubclassFeatures = getSubclassFeaturesForClass(
        baseClassName,
        selectedSubclassName
      );
      for (let index = 0; index < legacySubclassFeatures.length; index++) {
        const featureText = String(legacySubclassFeatures[index] || "").trim();
        if (!featureText) {
          continue;
        }
        subclassLevelFeatures.push({ level: 3, text: featureText });
      }
    }

    for (let featureIndex = 0; featureIndex < subclassLevelFeatures.length; featureIndex++) {
      const subclassFeature = subclassLevelFeatures[featureIndex];
      if (subclassFeature.level > level) {
        continue;
      }
      features.push(
        `Subclass Feature (Level ${subclassFeature.level}): ${subclassFeature.text}`
      );
    }
  }

  selectedLevel = getSelectedLevel();
  proficiencyBonus = getProficiencyBonus(selectedLevel);
  randomClassVariable = getRandomNumber(12);
  randomChance = Math.random();
  clericBuild = "";

  // Function to decide if dexterity is more than strength and return the higher value
  function biggerWeaponStatDecider(dex, str) {
    if (dex > str) {
      return dex;
    } else {
      return str;
    }
  }

  // Function to assign stats randomly
  function assign_stats(stats, classtype) {
    let statsValuesArray = stats;
    statsValuesArray = shuffle(statsValuesArray);
    ///
    strength += statsValuesArray[0];
    dexterity += statsValuesArray[1];
    constitution += statsValuesArray[2];
    intelligence += statsValuesArray[3];
    wisdom += statsValuesArray[4];
    charisma += statsValuesArray[5];
    statTotal =
      strength + dexterity + intelligence + constitution + wisdom + charisma;
    ///
    // Change the value of the temp hit points section to tell the user what the total stats are, and each individual stat in order.
    document.getElementById("form98_1").value =
      classtype +
      "(" +
      statTotal +
      "): " +
      strength +
      ", " +
      dexterity +
      ", " +
      statsValuesArray[2] +
      ", " +
      constitution +
      ", " +
      intelligence +
      ", " +
      charisma;
  }

  function class_dropdown_generator() {
    arrayOfClass = document.querySelectorAll("input.class_class");
    arrayOfCheckedClass = [];
    // Length of how many are checked
    lengthOfClassArray = arrayOfClass.length;
    // If statement to choose based on the choices given
    for (i = 0; i < lengthOfClassArray; i++) {
      if (arrayOfClass[i].checked) {
        arrayOfCheckedClass.push(arrayOfClass[i].value);
      }
    }
    // Length of how many are checked
    lengthOfCheckedClassArray = arrayOfCheckedClass.length;
    // Equation to randomize based on length
    ClassRandomizerNumber = Math.floor(
      Math.random() * lengthOfCheckedClassArray
    );
    // Find Class value
    actualClass = arrayOfCheckedClass[ClassRandomizerNumber];
    return actualClass;
  }

  function pickSubclassForClass(baseClassName) {
    const subclassMap = {
      Barbarian: datasets.barbarianSubclasses,
      Bard: datasets.bardSubclasses,
      Cleric: datasets.clericSubclasses,
      Druid: datasets.druidSubclasses,
      Fighter: datasets.fighterSubclasses,
      Monk: datasets.monkSubclasses,
      Paladin: datasets.paladinSubclasses,
      Ranger: datasets.rangerSubclasses,
      Rogue: datasets.rogueSubclasses,
      Sorcerer: datasets.sorcererSubclasses,
      Warlock: datasets.warlockSubclasses,
      Wizard: datasets.wizardSubclasses,
    };
    const options = subclassMap[baseClassName] || [];
    if (options.length === 0) {
      return "";
    }
    return options[Math.floor(Math.random() * options.length)];
  }

  function getSubclassFeaturesForClass(baseClassName, subclassName) {
    const subclassFeatureMap = {
      Barbarian: datasets.barbarianSubclassFeatures,
      Bard: datasets.bardSubclassFeatures,
      Cleric: datasets.clericSubclassFeatures,
      Druid: datasets.druidSubclassFeatures,
      Fighter: datasets.fighterSubclassFeatures,
      Monk: datasets.monkSubclassFeatures,
      Paladin: datasets.paladinSubclassFeatures,
      Ranger: datasets.rangerSubclassFeatures,
      Rogue: datasets.rogueSubclassFeatures,
      Sorcerer: datasets.sorcererSubclassFeatures,
      Warlock: datasets.warlockSubclassFeatures,
      Wizard: datasets.wizardSubclassFeatures,
    };
    const classFeatures = subclassFeatureMap[baseClassName] || {};
    return classFeatures[subclassName] || [];
  }

  function clearSubclassEntriesFromFeatures() {
    features = features.filter((featureEntry) => {
      return !featureEntry.startsWith("Subclass: ") && !featureEntry.startsWith("Subclass Feature: ");
    });
  }

  function applySubclassToFeatures(baseClassName, selectedSubclassName) {
    clearSubclassEntriesFromFeatures();
    if (selectedSubclassName === "") {
      return;
    }
    features.push("Subclass: " + selectedSubclassName + ".");
  }

  function isFullElfRace(raceName) {
    return raceName === "Elf" || raceName === "High Elf" || raceName === "Wood Elf" || raceName === "Dark Elf (Drow)";
  }

  function pickRandomClassName() {
    const classList = [
      "Barbarian",
      "Bard",
      "Cleric",
      "Druid",
      "Fighter",
      "Monk",
      "Paladin",
      "Ranger",
      "Rogue",
      "Sorcerer",
      "Warlock",
      "Wizard",
    ];
    return classList[Math.floor(Math.random() * classList.length)];
  }

  // Generates class based on user input
  if (document.getElementById("class_random").checked) {
    className = pickRandomClassName();
  } else {
    className = class_dropdown_generator() || pickRandomClassName();
  }

  const classProgressionEntry = getClassProgressionEntry(className);
  classHitDie = classProgressionEntry.hitDie;
  if (selectedLevel >= classProgressionEntry.subclassUnlockLevel) {
    subclassName = pickSubclassForClass(className);
  } else {
    subclassName = "";
  }
  classAndLevelDisplay = className + " " + selectedLevel;
  applySubclassToFeatures(className, subclassName);

  // Code block that assigns the stats to the class that was chosen
  assign_stats(stats, className);

  // Random number generator assigned to a variable
  number = Math.floor(Math.random() * 10);

  // Code block to read what the user input for the race dropdown box
  if (document.getElementById("race_random").checked) {
    if (number === 0) {
      raceChecker = 0;
      race_generator("Dragonborn");
    } else if (number === 1) {
      raceChecker = 0;
      race_generator("Dwarf");
    } else if (number === 2) {
      raceChecker = 0;
      race_generator("Elf");
    } else if (number === 3) {
      raceChecker = 0;
      race_generator("Gnome");
    } else if (number === 4) {
      raceChecker = 0;
      race_generator("HalfElf");
    } else if (number === 5) {
      raceChecker = 0;
      race_generator("HalfOrc");
    } else if (number === 6) {
      raceChecker = 0;
      race_generator("Halfling");
    } else if (number === 7) {
      raceChecker = 0;
      race_generator("Human");
    } else if (number === 8) {
      raceChecker = 0;
      race_generator("Tiefling");
    } else if (number === 9) {
      raceChecker = 0;
      race_generator("Genasi");
    }
  } else {
    raceChecker++;
    race_dropdown_generator();
  }

  function pickRandomFromNames(list, fallback = "") {
    if (!Array.isArray(list) || list.length === 0) {
      return fallback;
    }
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickGenderForName() {
    const selectedSex = getSelectedSex();
    if (selectedSex === "male" || selectedSex === "female") {
      return selectedSex;
    }
    return Math.random() < 0.5 ? "male" : "female";
  }

  const defaultBackgroundPools = {
    physicalMentalDexterous: [
      "Acolyte", "Charlatan", "Criminal", "Entertainer", "Folk Hero", "Gladiator",
      "Guild Artisan", "Guild Merchant", "Hermit", "Knight", "Noble", "Outlander",
      "Pirate", "Sage", "Sailor", "Soldier", "Spy", "Street Urchin"
    ],
    physical: ["Criminal", "Folk Hero", "Gladiator", "Hermit", "Knight", "Outlander", "Pirate", "Sailor", "Soldier"],
    mental: ["Acolyte", "Entertainer", "Folk Hero", "Guild Artisan", "Guild Merchant", "Hermit", "Noble", "Sage"],
    dexterous: ["Charlatan", "Criminal", "Entertainer", "Folk Hero", "Guild Artisan", "Guild Merchant", "Hermit", "Outlander", "Spy", "Street Urchin"],
    dexterousPhysical: [
      "Acolyte", "Charlatan", "Criminal", "Entertainer", "Folk Hero", "Gladiator",
      "Guild Artisan", "Guild Merchant", "Hermit", "Knight", "Outlander", "Pirate",
      "Sailor", "Soldier", "Spy", "Street Urchin"
    ],
    dexterousMental: [
      "Acolyte", "Charlatan", "Criminal", "Entertainer", "Folk Hero", "Guild Artisan",
      "Guild Merchant", "Hermit", "Noble", "Outlander", "Sage", "Soldier", "Spy", "Street Urchin"
    ],
    physicalMental: [
      "Acolyte", "Criminal", "Entertainer", "Folk Hero", "Gladiator", "Guild Artisan",
      "Guild Merchant", "Hermit", "Knight", "Noble", "Outlander", "Pirate", "Sage", "Sailor", "Soldier"
    ],
    none: ["Entertainer", "Folk Hero", "Guild Artisan", "Guild Merchant", "Hermit", "Noble"],
    cleric: ["Acolyte", "Criminal", "Folk Hero", "Gladiator", "Hermit", "Knight", "Pirate", "Sage", "Sailor", "Soldier"],
    druid: ["Charlatan", "Folk Hero", "Hermit", "Outlander", "Sage"],
    warlock: ["Acolyte", "Criminal", "Entertainer", "Guild Artisan", "Guild Merchant", "Hermit", "Noble", "Sage", "Street Urchin"]
  };
  const backgroundPools = (datasets.backgrounds && datasets.backgrounds.pools) || defaultBackgroundPools;

  function getNewBackgroundForStats() {
    let backgroundChoice = "Folk Hero";
    if (strength > 11 && constitution > 9 && intelligence > 11 && dexterity > 11) {
      backgroundChoice = pickRandomFromNames(backgroundPools.physicalMentalDexterous, "Hermit");
    } else if (strength > 11 && constitution > 9 && intelligence < 12 && dexterity < 12) {
      backgroundChoice = pickRandomFromNames(backgroundPools.physical, "Soldier");
    } else if ((strength < 12 || constitution < 10) && intelligence > 11 && dexterity < 12) {
      backgroundChoice = pickRandomFromNames(backgroundPools.mental, "Sage");
    } else if ((strength < 12 || constitution < 10) && intelligence < 12 && dexterity > 11) {
      backgroundChoice = pickRandomFromNames(backgroundPools.dexterous, "Street Urchin");
    } else if (strength > 11 && constitution > 9 && intelligence < 12 && dexterity > 11) {
      backgroundChoice = pickRandomFromNames(backgroundPools.dexterousPhysical, "Sailor");
    } else if ((strength < 12 || constitution < 10) && intelligence > 11 && dexterity > 11) {
      backgroundChoice = pickRandomFromNames(backgroundPools.dexterousMental, "Guild Artisan");
    } else if (strength > 11 && constitution > 9 && intelligence > 11 && dexterity < 12) {
      backgroundChoice = pickRandomFromNames(backgroundPools.physicalMental, "Knight");
    } else if (className === "Cleric") {
      backgroundChoice = pickRandomFromNames(backgroundPools.cleric, "Acolyte");
    } else if (className === "Druid") {
      backgroundChoice = pickRandomFromNames(backgroundPools.druid, "Hermit");
    } else if (className === "Warlock") {
      backgroundChoice = pickRandomFromNames(backgroundPools.warlock, "Noble");
    } else {
      backgroundChoice = pickRandomFromNames(backgroundPools.none, "Folk Hero");
    }
    return backgroundChoice;
  }

  function createNewName(firstName, lastName) {
    if (!lastName) {
      return firstName;
    }
    return firstName + " " + lastName;
  }

  function generateNameForRaceKey(raceKey, raceContext = "") {
    const raceNameData = nameGenerator && nameGenerator._races ? nameGenerator._races[raceKey] : null;
    if (!raceNameData) {
      finalFirstName = "Nameless";
      finalLastName = "";
      return;
    }

    let effectiveRaceNameData = raceNameData;
    if (
      raceKey === "_genasi" &&
      raceContext &&
      raceNameData.bySubrace &&
      raceNameData.bySubrace[raceContext]
    ) {
      effectiveRaceNameData = raceNameData.bySubrace[raceContext];
    }

    const selectedGender = pickGenderForName();
    const maleFirstNamePool = Array.isArray(effectiveRaceNameData.firstNameMale) ? effectiveRaceNameData.firstNameMale : [];
    const femaleFirstNamePool = Array.isArray(effectiveRaceNameData.firstNameFemale) ? effectiveRaceNameData.firstNameFemale : [];
    let firstNamePool = selectedGender === "male" ? maleFirstNamePool : femaleFirstNamePool;
    if (firstNamePool.length === 0) {
      firstNamePool = selectedGender === "male" ? femaleFirstNamePool : maleFirstNamePool;
    }
    finalFirstName = pickRandomFromNames(firstNamePool, "Nameless");

    const singleNameChance = typeof raceNameData.singleNameChance === "number" ? raceNameData.singleNameChance : 0;
    if (Math.random() < singleNameChance) {
      finalLastName = "";
    } else {
      finalLastName = pickRandomFromNames(effectiveRaceNameData.lastName || raceNameData.lastName, "");
    }
  }

  // Function to minimize code when assigning race based on user-choice
  function race_generator(raceName) {
    raceNameLower = raceName.toLowerCase();
    raceNameLowerString = "_" + raceNameLower.toString();
    generateNameForRaceKey(raceNameLowerString);
    if (raceName === "HalfElf") {
      race = "Half-Elf";
    } else if (raceName === "HalfOrc") {
      race = "Half-Orc";
    } else {
      race = raceName;
    }
  }

  function sub_subrace_picker(race, arrayYouWantToAddTo) {
    randomValue = Math.floor(Math.random() * race.length);
    if (race.length === 0) {
    } else {
      arrayYouWantToAddTo.push(race[randomValue]);
    }
  }

  function subrace_picker(thearray) {
    for (i = 0; i < thearray.length; i++) {
      subraceSplitter = thearray[i];
      if (
        subraceSplitter === "HalfElf" ||
        subraceSplitter === "HalfOrc" ||
        subraceSplitter === "Tiefling"
      ) {
        leftoverArray.push(subraceSplitter);
      } else {
        subraceSplitter1 = subraceSplitter.split(" ", 1).toString();
        subraceSplitter2 = subraceSplitter.split(" ", 2);
        subraceSplitter3 = subraceSplitter2[1];
      }
      if (subraceSplitter3 === "Dragonborn") {
        dragonborn.push(subraceSplitter);
      } else if (subraceSplitter3 === "Dwarf") {
        dwarves.push(subraceSplitter);
      } else if (
        subraceSplitter3 === "Elf" ||
        subraceSplitter === "Dark Elf (Drow)"
      ) {
        elves.push(subraceSplitter);
      } else if (subraceSplitter3 === "Genasi") {
        genasi.push(subraceSplitter);
      } else if (subraceSplitter3 === "Gnome") {
        gnomes.push(subraceSplitter);
      } else if (subraceSplitter3 === "Halfling") {
        halflings.push(subraceSplitter);
      } else if (subraceSplitter1 === "Human") {
        humans.push(subraceSplitter);
      }
    }
    sub_subrace_picker(dragonborn, leftoverArray);
    sub_subrace_picker(dwarves, leftoverArray);
    sub_subrace_picker(elves, leftoverArray);
    sub_subrace_picker(genasi, leftoverArray);
    sub_subrace_picker(gnomes, leftoverArray);
    sub_subrace_picker(halflings, leftoverArray);
    sub_subrace_picker(humans, leftoverArray);
    return leftoverArray;
  }

  function race_dropdown_generator() {
    // Needs:
    // Function to determine which ones are checked and not
    arrayOfRaces = document.querySelectorAll("input.race_class");
    arrayOfCheckedRaces = [];
    // Length of how many are checked
    lengthOfRaceArray = arrayOfRaces.length;
    // If statement to choose based on the choices given
    for (i = 0; i < lengthOfRaceArray; i++) {
      if (arrayOfRaces[i].checked) {
        arrayOfCheckedRaces.push(arrayOfRaces[i].value);
      }
    }
    arrayOfCheckedRaces = subrace_picker(arrayOfCheckedRaces);

    // Length of how many are checked
    lengthOfCheckedRaceArray = arrayOfCheckedRaces.length;
    // Equation to randomize based on length
    RaceRandomizerNumber = Math.floor(Math.random() * lengthOfCheckedRaceArray);

    // Find race value
    actualRace = arrayOfCheckedRaces[RaceRandomizerNumber];
    if (actualRace === "HalfElf") {
      race = "Half-Elf";
    } else if (actualRace === "HalfOrc") {
      race = "Half-Orc";
    } else {
      race = actualRace;
    }

    raceSplitter = race;

    if (
      raceSplitter === "HalfElf" ||
      raceSplitter === "HalfOrc" ||
      raceSplitter === "(Drow)"
    ) {
    } else {
      raceSplitter1 = raceSplitter.split(" ", 1).toString();
      raceSplitter2 = raceSplitter.split(" ", 2);
      raceSplitter3 = raceSplitter2[1];
    }

    if (raceSplitter3 === undefined) {
      raceNameLower = actualRace.toLowerCase();
      raceNameLowerString = "_" + raceNameLower.toString();
      generateNameForRaceKey(raceNameLowerString, race);
    } else if (raceSplitter1 === "Human") {
      raceNameLower = raceSplitter1.toLowerCase();
      raceNameLowerString = "_" + raceNameLower.toString();
      generateNameForRaceKey(raceNameLowerString, race);
    } else if (raceSplitter3 === "(Drow)") {
      raceNameLower = "Elf";
      raceNameLowerString = "_" + raceNameLower.toString();
      generateNameForRaceKey(raceNameLowerString, race);
    } else {
      raceNameLower = raceSplitter3.toLowerCase();
      raceNameLowerString = "_" + raceNameLower.toString();
      generateNameForRaceKey(raceNameLowerString, race);
    }
  }

  function background_dropdown_generator() {
    // Needs:
    // Function to determine which ones are checked and not
    arrayOfBackgrounds = document.querySelectorAll("input.background_class");
    arrayOfCheckedBackgrounds = [];
    // Length of how many are checked
    lengthOfBackgroundArray = arrayOfBackgrounds.length;
    // If statement to choose based on the choices given
    for (i = 0; i < lengthOfBackgroundArray; i++) {
      if (arrayOfBackgrounds[i].checked) {
        arrayOfCheckedBackgrounds.push(arrayOfBackgrounds[i].value);
      }
    }
    // Length of how many are checked
    lengthOfCheckedBackgroundArray = arrayOfCheckedBackgrounds.length;
    // Equation to randomize based on length
    BackgroundRandomizerNumber = Math.floor(
      Math.random() * lengthOfCheckedBackgroundArray
    );

    // Find Background value
    actualBackground = arrayOfCheckedBackgrounds[BackgroundRandomizerNumber];
    newBackground1 = actualBackground;
    return newBackground1;
  }

  // Generates background based on user input
  if (document.getElementById("background_random").checked) {
    newBackground1 = getNewBackgroundForStats();
  } else {
    newBackground1 = background_dropdown_generator();
  }

  // Function to help facilitate easier code for alignment picking
  function alignmentHelper(balance, morality) {
    alignmentChecker = true;
    const enforcedBalance = className === "Paladin" ? "Lawful" : balance;
    alignment.push(enforcedBalance);
    randomByLength(flaws, arrayOfFlaws, "form99_1");
    randomByLength(ideals, arrayOfIdeals, "form100_1");
    alignment.push(morality);
  }

  function alignment_dropdown_generator() {
    // Needs:
    // Function to determine which ones are checked and not
    arrayOfAlignment = document.querySelectorAll("input.alignment_class");
    // Length of how many are checked
    lengthOfAlignmentArray = arrayOfAlignment.length;
    // If statement to choose based on the choices given
    for (i = 0; i < lengthOfAlignmentArray; i++) {
      if (arrayOfAlignment[i].checked) {
        arrayOfCheckedAlignment.push(arrayOfAlignment[i].value);
      }
    }
    // Length of how many are checked
    lengthOfCheckedAlignmentArray = arrayOfCheckedAlignment.length;
    // Equation to randomize based on length
    AlignmentRandomizerNumber = Math.floor(
      Math.random() * lengthOfCheckedAlignmentArray
    );
    // Find Alignment value
    actualAlignment = arrayOfCheckedAlignment[AlignmentRandomizerNumber];
    return actualAlignment;
  }

  // Generates alignment based on the users input
  if (document.getElementById("alignment_random").checked) {
  } else {
    balanceAndMorality = alignment_dropdown_generator();
    balance = balanceAndMorality.split(" ", 1).toString();
    morality = balanceAndMorality.split(" ", 2);
    morality = morality[1].toString();
    alignmentHelper(balance, morality);
  }

  // Function to get a random interger between a minimum value and a maximum value
  function getRandomInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min)) + min; // The maximum is exclusive and the minimum is inclusive
  }

  // Function to check if a stat needs a plus or not, usually used to add it to ability modifiers or saving throw modifiers
  function statChecker(stat, id) {
    if (stat <= 0) {
      document.getElementById(id).value = stat;
    } else {
      document.getElementById(id).value = "+" + stat;
    }
  }

  // Function to check if the hit die is less than, equal to, or greater than 0, and add the proper syntax
  function statChecker2(stat, id, dieType) {
    if (stat < 0) {
      document.getElementById(id).value = dieType + stat;
    } else if (stat === 0) {
      document.getElementById(id).value = dieType;
    } else if (stat > 0) {
      document.getElementById(id).value = dieType + "+" + stat;
    }
  }

  // HP by level: level 1 max hit die, then random hit-die rolls (rerolling 1s) for each additional level.
  function calculateHpForLevel(hitDie, constitutionMod, level) {
    function rollHitDieIgnoringOnes(dieSize) {
      let roll = 1;
      while (roll === 1) {
        roll = Math.floor(Math.random() * dieSize) + 1;
      }
      return roll;
    }
    const boundedLevel = Number.isInteger(level) ? Math.min(Math.max(level, 1), 9) : 3;
    let totalHp = Math.max(1, hitDie + constitutionMod);
    for (let currentLevel = 2; currentLevel <= boundedLevel; currentLevel++) {
      totalHp += Math.max(1, rollHitDieIgnoringOnes(hitDie) + constitutionMod);
    }
    return totalHp;
  }

  // Function to check if the weapon dice are less than, equal to, or greater than 0, and add the proper syntax
  function statChecker3(stat, id, dieType, damagetype) {
    if (stat < 0) {
      document.getElementById(id).value = dieType + stat + " " + damagetype;
    } else if (stat === 0) {
      document.getElementById(id).value = dieType + " " + damagetype;
    } else if (stat > 0) {
      document.getElementById(id).value =
        dieType + "+" + stat + " " + damagetype;
    }
  }

  // Function to check the weapon dice in the attack & spellcasting section are less than, equal to, or greater than 0, and add the proper syntax
  function statChecker_no_id(stat) {
    if (stat <= 0) {
      return stat;
    } else {
      return "+" + stat;
    }
  }

  // Array of standard languages
  listOfStandardLanguages = datasets.standardLanguages.slice();

  // Array of exotic languages
  listOfExoticLanguages = datasets.exoticLanguages.slice();

  // Function to choose a random language, with a small chance for exotic languages
  function random_language() {
    random = Math.random();
    randomStandardLanguageNumber = Math.floor(Math.random() * 7);
    randomExoticLanguageNumber = Math.floor(Math.random() * 8);
    while (
      listOfStandardLanguages[randomStandardLanguageNumber] === racialLanguage2
    ) {
      randomStandardLanguageNumber = Math.floor(Math.random() * 7);
    }
    if (random >= 0.1) {
      language = listOfStandardLanguages[randomStandardLanguageNumber];
    } else {
      language = listOfExoticLanguages[randomExoticLanguageNumber];
    }
    return language;
  }

  // Function to choose the right language based on race, with error checking that it doesn't give the same language twice
  function right_language() {
    if (race === "High Elf" || race === "Wood Elf" || race === "Elf") {
      while (
        firstLanguage === "Elvish" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (race === "Hill Dwarf" || race === "Mountain Dwarf") {
      while (
        firstLanguage === "Dwarvish" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (race === "Lightfoot Halfling" || race === "Stout Halfling") {
      while (
        firstLanguage === "Halfling" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (
      race === "Black Dragonborn" ||
      race === "Blue Dragonborn" ||
      race === "Brass Dragonborn" ||
      race === "Bronze Dragonborn" ||
      race === "Copper Dragonborn" ||
      race === "Gold Dragonborn" ||
      race === "Green Dragonborn" ||
      race === "Red Dragonborn" ||
      race === "Silver Dragonborn" ||
      race === "White Dragonborn"
    ) {
      while (
        firstLanguage === "Draconic" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (race === "Forest Gnome" || race === "Rock Gnome") {
      while (
        firstLanguage === "Gnomish" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (race === "Half-Elf") {
      while (
        firstLanguage === "Elvish" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (race === "Orc") {
      while (
        firstLanguage === "Orc" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (race === "Tiefling") {
      while (
        firstLanguage === "Infernal" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    } else if (
      race === "Air Genasi" ||
      race === "Earth Genasi" ||
      race === "Fire Genasi" ||
      race === "Water Genasi" ||
      race === "Genasi"
    ) {
      while (
        firstLanguage === "Primordial" ||
        firstLanguage === extralanguage ||
        extralanguage === racialLanguage2
      ) {
        firstLanguage = random_language();
      }
    }
    return firstLanguage;
  }

  // Function to choose another language after you already added one via right language
  function right_language2(languagevariable) {
    while (
      firstLanguage === languagevariable ||
      languagevariable === racialLanguage1 ||
      languagevariable === racialLanguage2 ||
      extralanguage === languagevariable ||
      knowledgeLanguage === languagevariable
    ) {
      languagevariable = random_language();
    }
    return languagevariable;
  }

  // Object that contains armor names and their values
  armor = {
    lightArmor: {
      padded: {
        armorname: "Padded armor",
        armorAC: 11 + dexterityModifier,
      },
      leather: {
        armorname: "Leather armor",
        armorAC: 11 + dexterityModifier,
      },
      studdedleather: {
        armorname: "Studded leather",
        armorAC: 12 + dexterityModifier,
      },
    },
    mediumArmor: {
      hide: {
        armorname: "Hide armor",
        armorAC: 12 + dexterityModifier,
      },
      chainshirt: {
        armorname: "Chain shirt",
        armorAC: 13 + dexterityModifier,
      },
      scalemail: {
        armorname: "Scale mail",
        armorAC: 14 + dexterityModifier,
      },
      breastplate: {
        armorname: "Breastplate",
        armorAC: 14 + dexterityModifier,
      },
      halfplate: {
        armorname: "Half plate",
        armorAC: 15 + dexterityModifier,
      },
      shield: {
        armorname: "Shield",
        armorAC: 2,
      },
    },
    heavyArmor: {
      ringmail: {
        armorname: "Ring mail",
        armorAC: 14,
      },
      chainmail: {
        armorname: "Chain mail",
        armorAC: 16,
      },
      splint: {
        armorname: "Splint armor",
        armorAC: 17,
      },
      plate: {
        armorname: "Plate armor",
        armorAC: 18,
      },
    },
  };

  // Array that contains list of simple weapons
  simpleWeapons = datasets.simpleWeapons.slice();

  // Array that contains list of martial weapons
  martialWeapons = datasets.martialWeapons.slice();

  function attackSectionWeaponPicker(obj) {
    return obj[Math.floor(Math.random() * Math.floor(obj.length))];
  }

  function attackSectionWeaponAdder(weaponObject, form1, form2, form3) {
    equipment.push(weaponObject.inventoryName);
    document.getElementById(form1).value = weaponObject.weaponName;
    statChecker(dexterityModifier + proficiencyBonus, form2);
    statChecker3(
      weaponObject.modifier,
      form3,
      weaponObject.damageDie,
      weaponObject.damageType
    );
  }

  // Function to add weapons to proficiencies section
  function weaponAdder(weapon) {
    for (i = 0; i < simpleWeapons.length; i++) {
      if (simpleWeapons[i] === weapon) {
        for (j = 0; j < profsAndLangs.weaponProficiencies.length; j++) {
          if (profsAndLangs.weaponProficiencies[j] === "simple weapons") {
            return;
          } else if (profsAndLangs.weaponProficiencies[j] === weapon) {
            return;
          }
        }
      }
    }
    for (i = 0; i < martialWeapons.length; i++) {
      if (martialWeapons[i] === weapon) {
        for (j = 0; j < profsAndLangs.weaponProficiencies.length; j++) {
          if (profsAndLangs.weaponProficiencies[j] === "martial weapons") {
            return;
          } else if (profsAndLangs.weaponProficiencies[j] === weapon) {
            return;
          }
        }
      }
    }
    return weapon;
  }

  // Function to check weaponAdder()
  function weaponAdder2(weaponAdder1) {
    if (weaponAdder1 !== undefined) {
      profsAndLangs.weaponProficiencies.push(weaponAdder1);
    }
  }

  // Function to add armor to proficiencies section
  function armorAdder(armorToAddToList) {
    for (i = 0; i < profsAndLangs.armorProficiencies.length; i++) {
      if (profsAndLangs.armorProficiencies[i] === armorToAddToList) {
        return;
      }
    }
    return armorToAddToList;
  }

  // Function to check armorAdder()
  function armorAdder2(armorAdder1) {
    if (armorAdder1 !== undefined) {
      profsAndLangs.armorProficiencies.push(armorAdder1);
    }
  }

  // Function to add tools to proficiencies section
  function toolAdder(tool) {
    for (j = 0; j < profsAndLangs.toolProficiencies.length; j++) {
      if (profsAndLangs.toolProficiencies[j] === tool) {
        return;
      }
    }
    return tool;
  }

  // Function to check toolAdder()
  function toolAdder2(toolAdder1) {
    if (toolAdder1 !== undefined) {
      profsAndLangs.toolProficiencies.push(toolAdder1);
    }
  }

  // Function to add languages to proficiencies section
  function language_adder(language) {
    for (j = 0; j < profsAndLangs.languages.length; j++) {
      if (profsAndLangs.languages[j] === language) {
        return;
      }
    }
    return language;
  }

  // Function to check language_adder()
  function language_adder_2(language_adder1) {
    if (language_adder1 !== undefined) {
      profsAndLangs.languages.push(language_adder1);
    }
  }

  // Variable used to determine ancestry of the Dragonborn race
  ancestry = getRandomNumber(10);

  // Variable used to determine ancestry of the Human race
  ancestryHuman = getRandomNumber(9);

  // Function to add a racial cantrip to the last form in the cantrip section
  function add_race_cantrip(cantrip) {
    document.getElementById("form198_3").value = cantrip;
  }

  // Race and subrace decider
  if (race === "Dragonborn" || raceSplitter3 === "Dragonborn") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Draconic";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    strength += 2;
    charisma += 1;
    document.getElementById("form87_1").value = "30";
    randomByLength(traits, personalityTraits, "form102_1");
    if (raceChecker === 0) {
      if (ancestry === 1) {
        race = "Black Dragonborn";
      } else if (ancestry === 2) {
        race = "Blue Dragonborn";
      } else if (ancestry === 3) {
        race = "Brass Dragonborn";
      } else if (ancestry === 4) {
        race = "Bronze Dragonborn";
      } else if (ancestry === 5) {
        race = "Copper Dragonborn";
      } else if (ancestry === 6) {
        race = "Gold Dragonborn";
      } else if (ancestry === 7) {
        race = "Green Dragonborn";
      } else if (ancestry === 8) {
        race = "Red Dragonborn";
      } else if (ancestry === 9) {
        race = "Silver Dragonborn";
      } else if (ancestry === 10) {
        race = "White Dragonborn";
      }
    }
  } else if (race === "Dwarf" || raceSplitter3 === "Dwarf") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Dwarvish";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    constitution += 2;
    randomByLength(traits, personalityTraits, "form102_1");
    push_racial_feature("darkvision60");
    push_racial_feature("dwarvenResilience");
    document.getElementById("form87_1").value = "25";
    if (raceChecker === 0) {
      ancestry = getRandomNumber(2);
      if (ancestry === 1) {
        race = "Hill Dwarf";
      } else {
        race = "Mountain Dwarf";
      }
    }
  } else if (race === "Elf" || raceSplitter3 === "Elf") {
    dexterity += 2;
    document.getElementById("form87_1").value = "30";
    randomByLength(traits, personalityTraits, "form102_1");
    push_racial_feature("feyAncestry", additionalFeatures);
    push_racial_feature("trance", additionalFeatures);
    if (raceChecker === 0) {
      ancestry = getRandomNumber(3);
      if (ancestry === 1) {
        race = "High Elf";
      } else if (ancestry === 2) {
        race = "Wood Elf";
      } else {
        race = "Dark Elf (Drow)";
      }
    }
  } else if (race === "Halfling" || raceSplitter3 === "Halfling") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Halfling";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    dexterity += 2;
    document.getElementById("form87_1").value = "25";
    randomByLength(traits, personalityTraits, "form102_1");
    push_racial_feature("halflingNimbleness", additionalFeatures);
    push_racial_feature("lucky", additionalFeatures);
    push_racial_feature("brave");
    if (raceChecker === 0) {
      ancestry = getRandomNumber(2);
      if (ancestry === 1) {
        race = "Lightfoot Halfling";
      } else {
        race = "Stout Halfling";
      }
    }
  } else if (race === "Human" || raceSplitter1 === "Human") {
    racialLanguage1 = "Common";
    racialLanguage2 = random_language();
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    strength += 1;
    dexterity += 1;
    constitution += 1;
    intelligence += 1;
    wisdom += 1;
    charisma += 1;
    document.getElementById("form87_1").value = "30";
    if (raceChecker === 0) {
      if (ancestryHuman === 1) {
        race = "Human (Calishite)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 2) {
        race = "Human (Chondathan)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 3) {
        race = "Human (Damaran)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 4) {
        race = "Human (Illuskan)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 5) {
        race = "Human (Mulan)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 6) {
        race = "Human (Rashemi)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 7) {
        race = "Human (Shou)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 8) {
        race = "Human (Tethyrian)";
        randomByLength(traits, personalityTraits, "form102_1");
      } else if (ancestryHuman === 9) {
        race = "Human (Turami)";
        randomByLength(traits, personalityTraits, "form102_1");
      }
    }
  } else if (race === "Gnome" || raceSplitter3 === "Gnome") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Gnomish";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    intelligence += 2;
    document.getElementById("form87_1").value = "25";
    randomByLength(traits, personalityTraits, "form102_1");
    push_racial_feature("darkvision60");
    push_racial_feature("gnomeCunning");
    if (raceChecker === 0) {
      ancestry = getRandomNumber(2);
      if (ancestry === 1) {
        race = "Forest Gnome";
      } else {
        race = "Rock Gnome";
      }
    }
  } else if (race === "Genasi" || raceSplitter3 === "Genasi") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Primordial";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    constitution += 2;
    document.getElementById("form87_1").value = "30";
    if (raceChecker === 0) {
      ancestry = getRandomNumber(4);
      if (ancestry === 1) {
        race = "Air Genasi";
      } else if (ancestry === 2) {
        race = "Earth Genasi";
      } else if (ancestry === 3) {
        race = "Fire Genasi";
      } else {
        race = "Water Genasi";
      }
    }
    if (race === "Air Genasi" || race === "Earth Genasi" || race === "Fire Genasi" || race === "Water Genasi") {
      generateNameForRaceKey("_genasi", race);
    }
  }

  // Function for trait randomization by length of the array
  function randomByLength(array, personalityVariable, id) {
    let randomEntry = array[Math.floor(Math.random() * array.length)];
    if (id === "form100_1") {
      randomEntry = randomEntry.replace(/\s+\((Lawful|Neutral|Chaotic|Good|Evil)\)\s*$/i, "");
    }
    personalityVariable.push(randomEntry);
    document.getElementById(id).value = personalityVariable.join("\r\n");
  }

  // Function for picking balance alignment
  function generate_balance() {
    if (alignmentChecker === false) {
      randomByLength(flaws, arrayOfFlaws, "form99_1");
      if (className === "Paladin") {
        alignment.push("Lawful");
      } else if (Math.random() >= 0.666666666) {
        alignment.push("Lawful");
      } else if (
        0.666666666 >= Math.random() &&
        Math.random() >= 0.3333333333
      ) {
        alignment.push("Chaotic");
      } else {
        alignment.push("Neutral");
      }
    }
  }

  // Function for picking morality alignment
  function generate_morality() {
    if (alignmentChecker === false) {
      randomByLength(ideals, arrayOfIdeals, "form100_1");
      if (Math.random() >= 0.666666666) {
        alignment.push("Good");
      } else if (
        0.666666666 >= Math.random() &&
        Math.random() >= 0.3333333333
      ) {
        alignment.push("Evil");
      } else {
        alignment.push("Neutral");
      }
    }
  }

  function skill_adder() {
    random = Math.floor(Math.random() * 17);
    if (
      random === 0 &&
      document.getElementById("form19_1").checked === undefined
    ) {
      addClick(19);
      statChecker(dexterityModifier + proficiencyBonus, "form38_1"); // acrobatics
    } else if (
      random === 1 &&
      document.getElementById("form8_1").checked === undefined
    ) {
      addClick(8);
      statChecker(wisdomModifier + proficiencyBonus, "form50_1"); // animal handling
    } else if (
      random === 2 &&
      document.getElementById("form21_1").checked === undefined
    ) {
      addClick(21);
      statChecker(intelligenceModifier + proficiencyBonus, "form40_1"); // arcana
    } else if (
      random === 3 &&
      document.getElementById("form2_1").checked === undefined
    ) {
      addClick(2);
      statChecker(strengthModifier + proficiencyBonus, "form49_1"); // athletics
    } else if (
      random === 4 &&
      document.getElementById("form17_1").checked === undefined
    ) {
      addClick(17);
      statChecker(charismaModifier + proficiencyBonus, "form36_1"); // deception
    } else if (
      random === 5 &&
      document.getElementById("form9_1").checked === undefined
    ) {
      addClick(9);
      statChecker(intelligenceModifier + proficiencyBonus, "form48_1"); // history
    } else if (
      random === 6 &&
      document.getElementById("form13_1").checked === undefined
    ) {
      addClick(13);
      statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
    } else if (
      random === 7 &&
      document.getElementById("form24_1").checked === undefined
    ) {
      addClick(24);
      statChecker(charismaModifier + proficiencyBonus, "form44_1"); // intimidation
    } else if (
      random === 8 &&
      document.getElementById("form14_1").checked === undefined
    ) {
      addClick(14);
      statChecker(intelligenceModifier + proficiencyBonus, "form31_1"); // investigation
    } else if (
      random === 9 &&
      document.getElementById("form5_1").checked === undefined
    ) {
      addClick(5);
      statChecker(wisdomModifier + proficiencyBonus, "form53_1"); // medicine
    } else if (
      random === 10 &&
      document.getElementById("form11_1").checked === undefined
    ) {
      addClick(11);
      statChecker(intelligenceModifier + proficiencyBonus, "form37_1"); // nature
    } else if (
      random === 11 &&
      document.getElementById("form16_1").checked === undefined
    ) {
      addClick(16);
      statChecker(charismaModifier + proficiencyBonus, "form34_1"); // performance
    } else if (
      random === 12 &&
      document.getElementById("form1_1").checked === undefined
    ) {
      addClick(1);
      statChecker(charismaModifier + proficiencyBonus, "form45_1"); // persuasion
    } else if (
      random === 13 &&
      document.getElementById("form20_1").checked === undefined
    ) {
      addClick(20);
      statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
    } else if (
      random === 14 &&
      document.getElementById("form4_1").checked === undefined
    ) {
      addClick(4);
      statChecker(dexterityModifier + proficiencyBonus, "form46_1"); // sleight of hand
    } else if (
      random === 15 &&
      document.getElementById("form23_1").checked === undefined
    ) {
      addClick(23);
      statChecker(dexterityModifier + proficiencyBonus, "form32_1"); // stealth
    } else if (
      random === 16 &&
      document.getElementById("form12_1").checked === undefined
    ) {
      addClick(12);
      statChecker(wisdomModifier + proficiencyBonus, "form47_1"); // survival
    } else if (
      random === 17 &&
      document.getElementById("form7_1").checked === undefined
    ) {
      addClick(7);
      statChecker(wisdomModifier + proficiencyBonus, "form43_1"); // perception
    } else {
      skill_adder();
    }
  }

  // Racial features adder
  generate_balance();
  generate_morality();
  if (race === "Black Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Black" });
    push_racial_template("damageResistance", { damageType: "Acid" });
  } else if (race === "Blue Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Blue" });
    push_racial_template("damageResistance", { damageType: "Lightning" });
  } else if (race === "Brass Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Brass" });
    push_racial_template("damageResistance", { damageType: "Fire" });
  } else if (race === "Bronze Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Bronze" });
    push_racial_template("damageResistance", { damageType: "Lightning" });
  } else if (race === "Copper Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Copper" });
    push_racial_template("damageResistance", { damageType: "Acid" });
  } else if (race === "Gold Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Gold" });
    push_racial_template("damageResistance", { damageType: "Fire" });
  } else if (race === "Green Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Green" });
    push_racial_template("damageResistance", { damageType: "Poison" });
  } else if (race === "Red Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Red" });
    push_racial_template("damageResistance", { damageType: "Fire" });
  } else if (race === "Silver Dragonborn") {
    push_racial_template("draconicAncestry", { color: "Silver" });
    push_racial_template("damageResistance", { damageType: "Cold" });
  } else if (race === "White Dragonborn") {
    push_racial_template("draconicAncestry", { color: "White" });
    push_racial_template("damageResistance", { damageType: "Cold" });
  } else if (race === "Hill Dwarf") {
    wisdom += 1;
    push_racial_feature("dwarvenToughness");
  } else if (race === "Mountain Dwarf") {
    strength += 2;
  } else if (race === "High Elf") {
    push_racial_feature("darkvision60");
    racialLanguage1 = "Common";
    racialLanguage2 = "Elvish";
    extralanguage = random_language();
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    profsAndLangs.languages.push(extralanguage);
    weaponAdder2(weaponAdder("longsword"));
    weaponAdder2(weaponAdder("shortsword"));
    weaponAdder2(weaponAdder("shortbow"));
    weaponAdder2(weaponAdder("longbow"));
    push_racial_feature("highElfCantrip");
    add_race_cantrip("Prestidigitation");
    intelligence += 1;
  } else if (race === "Wood Elf") {
    push_racial_feature("darkvision60");
    racialLanguage1 = "Common";
    racialLanguage2 = "Elvish";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    weaponAdder2(weaponAdder("longsword"));
    weaponAdder2(weaponAdder("shortsword"));
    weaponAdder2(weaponAdder("shortbow"));
    weaponAdder2(weaponAdder("longbow"));
    wisdom += 1;
    document.getElementById("form87_1").value = "35";
    push_racial_feature("maskOfTheWild");
  } else if (race === "Dark Elf (Drow)") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Elvish";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    weaponAdder2(weaponAdder("rapier"));
    weaponAdder2(weaponAdder("shortsword"));
    weaponAdder2(weaponAdder("crossbow"));
    push_racial_feature("drowCantrip");
    add_race_cantrip("Dancing Lights");
    charisma += 1;
    push_racial_feature("superiorDarkvision120");
    push_racial_feature("sunlightSensitivity", additionalFeatures);
  } else if (race === "Lightfoot Halfling") {
    charisma += 1;
    push_racial_feature("naturallyStealthy");
  } else if (race === "Stout Halfling") {
    constitution += 1;
    push_racial_feature("stoutResilience");
  } else if (race === "Forest Gnome") {
    constitution += 1;
    push_racial_feature("speakWithSmallBeasts", additionalFeatures);
    push_racial_feature("naturalIllusionist");
    add_race_cantrip("Minor Illusion");
  } else if (race === "Rock Gnome") {
    constitution += 1;
    toolAdder2(toolAdder("tinker's tools"));
    push_racial_feature("tinker", additionalFeatures);
  } else if (race === "Half-Elf") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Elvish";
    extralanguage = random_language();
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    profsAndLangs.languages.push(extralanguage);
    charisma += 2;
    randomByLength(traits, personalityTraits, "form102_1");
    firstNumber = Math.floor(Math.random() * 4);
    secondNumber = Math.floor(Math.random() * 4);
    while (firstNumber === secondNumber) {
      firstNumber = Math.floor(Math.random() * 4);
      secondNumber = Math.floor(Math.random() * 4);
    }
    if (firstNumber === 0) {
      strength += 1;
    } else if (firstNumber === 1) {
      dexterity += 1;
    } else if (firstNumber === 2) {
      constitution += 1;
    } else if (firstNumber === 3) {
      intelligence += 1;
    } else if (firstNumber === 4) {
      wisdom += 1;
    }
    if (secondNumber === 0) {
      strength += 1;
    } else if (secondNumber === 1) {
      dexterity += 1;
    } else if (secondNumber === 2) {
      constitution += 1;
    } else if (secondNumber === 3) {
      intelligence += 1;
    } else if (secondNumber === 4) {
      wisdom += 1;
    }
    document.getElementById("form87_1").value = "30";
    push_racial_feature("darkvision60");
    push_racial_feature("feyAncestry");
  } else if (race === "Half-Orc") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Orc";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    strength += 2;
    constitution += 1;
    document.getElementById("form87_1").value = "30";
    randomByLength(traits, personalityTraits, "form102_1");
    push_racial_feature("darkvision60");
    push_racial_feature("relentlessEndurance");
    push_racial_feature("savageAttacks", additionalFeatures);
  } else if (race === "Tiefling") {
    racialLanguage1 = "Common";
    racialLanguage2 = "Infernal";
    profsAndLangs.languages.push(racialLanguage1);
    profsAndLangs.languages.push(racialLanguage2);
    push_racial_feature("infernalLegacy");
    add_race_cantrip("Thaumaturgy");
    charisma += 2;
    intelligence += 1;
    document.getElementById("form87_1").value = "30";
    randomByLength(traits, personalityTraits, "form102_1");
    push_racial_feature("darkvision60");
    push_racial_feature("hellishResistance");
  } else if (race === "Air Genasi") {
    dexterity += 1;
    push_racial_feature("genasiUnendingBreath");
    push_racial_feature("genasiMingleWithWind");
  } else if (race === "Earth Genasi") {
    strength += 1;
    push_racial_feature("genasiEarthWalk");
    push_racial_feature("genasiMergeWithStone");
  } else if (race === "Fire Genasi") {
    intelligence += 1;
    push_racial_feature("genasiFireResistance");
    push_racial_feature("genasiReachToTheBlaze");
    push_racial_feature("genasiDarkvision60");
    add_race_cantrip("Produce Flame");
  } else if (race === "Water Genasi") {
    wisdom += 1;
    push_racial_feature("genasiAmphibious");
    push_racial_feature("genasiSwimSpeed");
    push_racial_feature("genasiAcidResistance");
  }

  if (className === "Wizard" && subclassName === "Bladesinger" && !isFullElfRace(race)) {
    const nonBladesingerWizardSubclasses = (datasets.wizardSubclasses || []).filter((candidateSubclass) => candidateSubclass !== "Bladesinger");
    if (nonBladesingerWizardSubclasses.length > 0) {
      subclassName = nonBladesingerWizardSubclasses[Math.floor(Math.random() * nonBladesingerWizardSubclasses.length)];
      applySubclassToFeatures(className, subclassName);
    }
  }

  // Creating modifiers for each stat
  strengthModifier = stat_modifier_generator(strength);
  dexterityModifier = stat_modifier_generator(dexterity);
  constitutionModifier = stat_modifier_generator(constitution);
  intelligenceModifier = stat_modifier_generator(intelligence);
  wisdomModifier = stat_modifier_generator(wisdom);
  charismaModifier = stat_modifier_generator(charisma);
  hitDiceModifier = stat_modifier_generator(constitution);

  function applyWeaponModifiers(weaponArray) {
    return weaponArray.map((weapon) => {
      let modifier;
      if (weapon.modifierType === "dex") {
        modifier = dexterityModifier;
      } else if (weapon.modifierType === "finesse") {
        modifier = biggerWeaponStatDecider(
          dexterityModifier,
          strengthModifier
        );
      } else {
        modifier = strengthModifier;
      }
      return {
        weaponName: weapon.weaponName,
        inventoryName: weapon.inventoryName,
        damageDie: weapon.damageDie,
        damageType: weapon.damageType,
        modifier,
      };
    });
  }

  simpleWeaponsArray = applyWeaponModifiers(datasets.simpleWeaponsArray);
  martialWeaponsArray = applyWeaponModifiers(datasets.martialWeaponsArray);

  // Filling in all skills before proficiencies are put in
  statChecker(dexterityModifier, "form38_1"); // acrobatics
  statChecker(wisdomModifier, "form50_1"); // animal handling
  statChecker(intelligenceModifier, "form40_1"); // arcana
  statChecker(strengthModifier, "form49_1"); // athletics
  statChecker(charismaModifier, "form36_1"); // deception
  statChecker(intelligenceModifier, "form48_1"); // history
  statChecker(wisdomModifier, "form35_1"); // insight
  statChecker(charismaModifier, "form44_1"); // intimidation
  statChecker(intelligenceModifier, "form31_1"); // investigation
  statChecker(wisdomModifier, "form53_1"); // medicine
  statChecker(intelligenceModifier, "form37_1"); // nature
  statChecker(wisdomModifier, "form43_1"); // perception
  statChecker(charismaModifier, "form34_1"); // performance
  statChecker(charismaModifier, "form45_1"); // persuasion
  statChecker(intelligenceModifier, "form33_1"); // religion
  statChecker(dexterityModifier, "form46_1"); // sleight of hand
  statChecker(dexterityModifier, "form32_1"); // stealth
  statChecker(wisdomModifier, "form47_1"); // survival

  // Block that determines the right saving throws by class
  if (
    className === "Barbarian" ||
    className === "Fighter" ||
    className === "Monk" ||
    className === "Ranger"
  ) {
    statChecker(strengthModifier + proficiencyBonus, "form42_1");
    addClick(15);
  } else {
    statChecker(strengthModifier, "form42_1");
  }
  if (
    className === "Bard" ||
    className === "Rogue" ||
    className === "Ranger" ||
    className === "Monk"
  ) {
    statChecker(dexterityModifier + proficiencyBonus, "form54_1");
    addClick(18);
  } else {
    statChecker(dexterityModifier, "form54_1");
  }
  if (
    className === "Barbarian" ||
    className === "Fighter" ||
    className === "Sorcerer"
  ) {
    statChecker(constitutionModifier + proficiencyBonus, "form41_1");
    addClick(22);
  } else {
    statChecker(constitutionModifier, "form41_1");
  }
  if (
    className === "Druid" ||
    className === "Rogue" ||
    className === "Wizard"
  ) {
    statChecker(intelligenceModifier + proficiencyBonus, "form52_1");
    addClick(6);
  } else {
    statChecker(intelligenceModifier, "form52_1");
  }
  if (
    className === "Druid" ||
    className === "Cleric" ||
    className === "Wizard" ||
    className === "Paladin" ||
    className === "Warlock"
  ) {
    statChecker(wisdomModifier + proficiencyBonus, "form39_1");
    addClick(10);
  } else {
    statChecker(wisdomModifier, "form39_1");
  }
  if (
    className === "Bard" ||
    className === "Cleric" ||
    className === "Sorcerer" ||
    className === "Paladin" ||
    className === "Warlock"
  ) {
    statChecker(charismaModifier + proficiencyBonus, "form51_1");
    addClick(3);
  } else {
    statChecker(charismaModifier, "form51_1");
  }

  // Set hit die string and max HP by selected level.
  statChecker2(constitutionModifier, "form89_1", "1d" + classHitDie);
  hp = calculateHpForLevel(classHitDie, constitutionModifier, selectedLevel);

  // Block that adds proficiency in perception if you are an Elf
  if (
    race === "High Elf" ||
    race === "Dark Elf (Drow)" ||
    race === "Wood Elf"
  ) {
    addClick(7);
    statChecker(wisdomModifier + proficiencyBonus, "form43_1");
  }

  // Block that adds proficiency in intimidation if you are a Half-Orc
  if (race === "Half-Orc") {
    addClick(24);
    statChecker(charismaModifier + proficiencyBonus, "form44_1");
  }

  // Function to choose a random musical instrument
  function randomMusicalInstrument() {
    random = getRandomNumber(10);
    if (random === 1) {
      return "Bagpipes";
    } else if (random === 2) {
      return "Drum";
    } else if (random === 3) {
      return "Dulcimer";
    } else if (random === 4) {
      return "Flute";
    } else if (random === 5) {
      return "Lute";
    } else if (random === 6) {
      return "Lyre";
    } else if (random === 7) {
      return "Horn";
    } else if (random === 8) {
      return "Pan Flute";
    } else if (random === 9) {
      return "Shawm";
    } else if (random === 10) {
      return "Viola";
    }
  }

  // Function to determine what equipment/spells/features you should have based on your class
  function equipmentChooser(className) {
    random = Math.random();
    random2 = Math.random();
    random3 = Math.random();
    random4 = Math.random();
    random5 = Math.random();
    random6 = Math.random();
    if (className === "Barbarian") {
      armorClass += 10 + dexterityModifier + constitutionModifier; // armor class
      equipment.push("Four javelins");
      equipment.push("Explorer's pack");
      features.push(
        "Rage (2/lr): On your turn, you can enter a rage as a Bonus Action. While raging, you gain the following benefits if you aren't wearing heavy armor: You have advantage on Strength Checks and Strength saving throws. When you make a melee weapon Attack using Strength, you gain a +2 bonus to the damage roll. This bonus increases as you level. You have Resistance to bludgeoning, piercing, and slashing damage. If you are able to cast Spells, you can't cast them or concentrate on them while raging. See player's handbook for more details."
      );
      features.push(
        "Unarmored Defense: While you are not wearing any armor, your armor class equals 10 + your dexterity modifier + your constitution modifier, usable with shield.."
      );
      spellcastingSection.push(
        "Rage (2/lr): Use your bonus action to rage and gain +2 to melee damage rolls using strength, and gain defensive benefits outlined in the features section."
      );
      if (random > 0.5) {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(martialWeaponsArray),
          firstWeaponFirstSectionId,
          firstWeaponSecondSectionId,
          firstWeaponThirdSectionId
        );
      } else {
        equipment.push("Greataxe");
        document.getElementById(firstWeaponFirstSectionId).value = "Greataxe"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d12", "S"); // 1st weapon 3rd section
      }
      if (random2 > 0.5) {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          secondWeaponFirstSectionId,
          secondWeaponSecondSectionId,
          secondWeaponThirdSectionId
        );
      } else {
        equipment.push("Two handaxes");
        document.getElementById(secondWeaponFirstSectionId).value = "Handaxe"; // 2nd weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section
        statChecker3(strengthModifier, secondWeaponThirdSectionId, "1d6", "S"); // 2nd weapon 3rd section
      }
    } else if (className === "Bard") {
      if (charismaModifier < 1) {
        bardModifier = 1;
      } else {
        bardModifier = charismaModifier;
      }
      features.push(
        "Bardic Inspiration (" +
          bardModifier +
          "/lr): Use a bonus action on your turn to choose one creature other than yourself within 60 feet of you who can hear you. That creature gains one Bardic Inspiration die, a d6. Once within the next 10 minutes, the creature can roll the die and add the number rolled to one ability check, attack roll, or saving throw it makes."
      );
      spellcastingSection.push(
        "Bardic Inspiration (" +
          bardModifier +
          "/lr): Use a bonus action to give another creature an inspiration die of 1d6."
      );
      musicalinstrument = randomMusicalInstrument();
      toolAdder2(toolAdder(musicalinstrument.toLowerCase()));
      equipment.push(musicalinstrument + " - Focus");
      musicalinstrument2 = randomMusicalInstrument();
      toolAdder2(toolAdder(musicalinstrument2.toLowerCase()));
      if (random > 0.5) {
        toolAdder2(toolAdder("voice"));
      } else {
        musicalinstrument3 = randomMusicalInstrument();
        toolAdder2(toolAdder(musicalinstrument3.toLowerCase()));
      }
      equipment.push("Leather armor");
      equipment.push("Dagger");
      document.getElementById(secondWeaponFirstSectionId).value = "Dagger"; // 2nd weapon 1st section
      if (random2 > 0.5) {
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          secondWeaponSecondSectionId
        ); // 2nd weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          secondWeaponThirdSectionId,
          "1d4",
          "P"
        ); // 2nd weapon 3rd section
        equipment.push("Longsword");
        document.getElementById(firstWeaponFirstSectionId).value = "Longsword"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d8", "S"); // 1st weapon 3rd section
      } else {
        equipment.push("Rapier");
        document.getElementById(firstWeaponFirstSectionId).value = "Rapier"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          firstWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          firstWeaponThirdSectionId,
          "1d8",
          "P"
        ); // 1st weapon 3rd section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          secondWeaponSecondSectionId
        ); // 2nd weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          secondWeaponThirdSectionId,
          "1d4",
          "P"
        ); // 2nd weapon 3rd section
      }
      if (random3 > 0.5) {
        equipment.push("Diplomat's pack");
      } else {
        equipment.push("Entertainer's pack");
      }
    } else if (className === "Cleric") {
      if (random > 0.5) {
        equipment.push("Explorer's pack");
      } else {
        equipment.push("Priest's pack");
      }
      equipment.push("Shield");
      equipment.push("A holy symbol");
      if (random2 > 0.889) {
        features.push("Cleric Domain: Life.");
        armorAdder2(armorAdder("heavy armor"));
        equipment.push("Mace");
        document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        features.push(
          "Disciple of Life: Whenever you use a spell of 1st level or higher to restore hit points, the target regains additional hit points equal to 2 + the spell's level."
        );
        document.getElementById("form193_3").value = "Bless";
        document.getElementById("form159_3").value = "Cure Wounds";
        if (random4 > 0.666) {
          equipment.push("Scale mail");
        } else if (random4 > 0.333) {
          equipment.push("Leather armor");
        } else {
          equipment.push("Chain mail");
        }
      } else if (random2 > 0.778) {
        features.push("Cleric Domain: War.");
        armorAdder2(armorAdder("heavy armor"));
        weaponAdder2(weaponAdder("martial weapons"));
        if (random3 > 0.5) {
          equipment.push("Mace");
          document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        } else {
          equipment.push("Warhammer");
          document.getElementById(firstWeaponFirstSectionId).value =
            "Warhammer"; // 1st weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d8", "B"); // 1st weapon 3rd section
        }
        document.getElementById("form193_3").value = "Divine Favor";
        document.getElementById("form159_3").value = "Shield of Faith";
        if (wisdomModifier <= 0) {
          lightGo = 1;
        } else {
          lightGo = wisdomModifier;
        }
        features.push(
          "War Priest (" +
            lightGo +
            "/lr): When you use the Attack action, you can make one weapon attack as a bonus action. Can be used = to WIS modifier (minimum of once) per long rest."
        );
        if (random4 > 0.666) {
          equipment.push("Scale mail");
        } else if (random4 > 0.333) {
          equipment.push("Leather armor");
        } else {
          equipment.push("Chain mail");
        }
      } else if (random2 > 0.668) {
        features.push("Cleric Domain: Nature.");
        armorAdder2(armorAdder("heavy armor"));
        equipment.push("Mace");
        document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        if (
          random4 > 0.75 &&
          document.getElementById("form8_1").checked === undefined
        ) {
          addClick(8);
          statChecker(wisdomModifier + proficiencyBonus, "form50_1"); // animal handling
        } else if (
          random4 > 0.5 &&
          document.getElementById("form11_1").checked === undefined
        ) {
          addClick(11);
          statChecker(intelligenceModifier + proficiencyBonus, "form37_1"); // nature
        } else if (
          random4 > 0.25 &&
          document.getElementById("form12_1").checked === undefined
        ) {
          addClick(12);
          statChecker(wisdomModifier + proficiencyBonus, "form47_1"); // survival
        } else {
          addClick(11);
          statChecker(intelligenceModifier + proficiencyBonus, "form37_1"); // nature
        }
        if (random5 > 0.666) {
          equipment.push("Scale mail");
        } else if (random5 > 0.333) {
          equipment.push("Leather armor");
        } else {
          equipment.push("Chain mail");
        }
      } else if (random2 > 0.556) {
        features.push("Cleric Domain: Trickery.");
        features.push(
          "Blessing of the Trickster: You can use your action to touch a willing creature other than yourself to give it advantage on Stealth checks. This blessing lasts for 1 hour or until you use this feature again."
        );
        equipment.push("Mace");
        document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        if (random4 > 0.5) {
          equipment.push("Scale mail");
        } else {
          equipment.push("Leather armor");
        }
      } else if (random2 > 0.445) {
        features.push("Cleric Domain: Tempest.");
        armorAdder2(armorAdder("heavy armor"));
        weaponAdder2(weaponAdder("martial weapons"));
        if (random3 > 0.5) {
          equipment.push("Mace");
          document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        } else {
          equipment.push("Warhammer");
          document.getElementById(firstWeaponFirstSectionId).value =
            "Warhammer"; // 1st weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d8", "B"); // 1st weapon 3rd section
        }
        document.getElementById("form193_3").value = "Fog Cloud";
        document.getElementById("form159_3").value = "Thunderwave";
        if (wisdomModifier <= 0) {
          lightGo = 1;
        } else {
          lightGo = wisdomModifier;
        }
        features.push(
          "Wrath of the Storm (" +
            lightGo +
            "/lr): When a creature within 5 feet of you that you can see hits you with an attack, you can use your reaction to cause the creature to make a DEX saving throw. The creature takes 2d8 lightning or thunder damage (your choice) on a failed saving throw, and half as much damage on a successful one. Can be used = to WIS modifier (minimum of once) per long rest."
        );
        if (random4 > 0.666) {
          equipment.push("Scale mail");
        } else if (random4 > 0.333) {
          equipment.push("Leather armor");
        } else {
          equipment.push("Chain mail");
        }
      } else if (random2 > 0.334) {
        features.push("Cleric Domain: Death.");
        weaponAdder2(weaponAdder("martial weapons"));
        if (random3 > 0.5) {
          equipment.push("Mace");
          document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        } else {
          equipment.push("Warhammer");
          document.getElementById(firstWeaponFirstSectionId).value =
            "Warhammer"; // 1st weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d8", "B"); // 1st weapon 3rd section
        }
        features.push(
          "Reaper: You learn one necromancy cantrip, and when you cast a necromancy cantrip that normally targets only one creature, the spell instead targets two creatures within range and within 5 feet of each other."
        );
        if (random4 > 0.5) {
          equipment.push("Scale mail");
        } else {
          equipment.push("Leather armor");
        }
        if (random5 > 0.5) {
          document.getElementById("form202_3").value = "Chill Touch";
        } else {
          document.getElementById("form202_3").value = "Spare The Dying";
        }
      } else if (random2 > 0.223) {
        features.push("Cleric Domain: Knowledge.");
        knowledgeLanguage = random_language();
        knowledgeLanguage = right_language2(knowledgeLanguage);
        profsAndLangs.languages.push(knowledgeLanguage);
        knowledgeLanguage2 = random_language();
        knowledgeLanguage2 = right_language2(knowledgeLanguage2);
        profsAndLangs.languages.push(knowledgeLanguage2);
        document.getElementById("form193_3").value = "Command";
        document.getElementById("form159_3").value = "Identify";
        equipment.push("Mace");
        document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        for (i = 0; i < 2; i++) {
          if (
            random5 > 0.5 &&
            document.getElementById("form20_1").checked === undefined
          ) {
            addClick(20);
            statChecker(intelligenceModifier + (proficiencyBonus * 2), "form33_1"); // religion
            features.push("Knowledge Double Proficiency: Religion.");
          } else if (
            random5 < 0.5 &&
            document.getElementById("form9_1").checked === undefined
          ) {
            addClick(9);
            statChecker(intelligenceModifier + (proficiencyBonus * 2), "form48_1"); // history
            features.push("Knowledge Double Proficiency: History.");
          } else if (
            random4 > 0.5 &&
            document.getElementById("form21_1").checked === undefined
          ) {
            addClick(21);
            statChecker(intelligenceModifier + (proficiencyBonus * 2), "form40_1"); // arcana
            features.push("Knowledge Double Proficiency: Arcana.");
          } else if (
            random4 < 0.5 &&
            document.getElementById("form11_1").checked === undefined
          ) {
            addClick(11);
            statChecker(intelligenceModifier + (proficiencyBonus * 2), "form37_1"); // nature
            features.push("Knowledge Double Proficiency: Nature.");
          } else {
            addClick(11);
            statChecker(intelligenceModifier + (proficiencyBonus * 2), "form37_1"); // nature
            features.push("Knowledge Double Proficiency: Nature.");
          }
        }
        if (random4 > 0.5) {
          equipment.push("Scale mail");
        } else {
          equipment.push("Leather armor");
        }
      } else if (random2 > 0.112) {
        features.push("Cleric Domain: Light.");
        document.getElementById("form193_3").value = "Burning Hands";
        document.getElementById("form159_3").value = "Faerie Fire";
        equipment.push("Mace");
        document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        if (wisdomModifier <= 0) {
          lightGo = 1;
        } else {
          lightGo = wisdomModifier;
        }
        features.push(
          "Warding Flare (" +
            lightGo +
            "/lr): When you are attacked by a creature within 30 feet of you that you can see, you can use your reaction to impose disadvantage on the attack roll causing light to flare before the attacker before it hits or misses. An attacker can't be blinded is immune to this feature. You can use this equal to your WIS modifier (minimum of once) per long rest."
        );
        if (random4 > 0.5) {
          equipment.push("Scale mail");
        } else {
          equipment.push("Leather armor");
        }
      } else {
        features.push("Cleric Domain: Arcana.");
        document.getElementById("form193_3").value = "Detect Magic";
        document.getElementById("form159_3").value = "Magic Missile";
        equipment.push("Mace");
        document.getElementById(firstWeaponFirstSectionId).value = "Mace"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
        addClick(21);
        statChecker(intelligenceModifier + (proficiencyBonus * 2), "form40_1"); // arcana
        if (random4 > 0.5) {
          equipment.push("Scale mail");
        } else {
          equipment.push("Leather armor");
        }
      }
      if (random6 > 0.5) {
        equipment.push("Light crossbow w/ quiver of 20 bolts");
        document.getElementById(secondWeaponFirstSectionId).value = "Light CB"; // 2nd weapon 1st section
        statChecker(dexterityModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section
        statChecker3(dexterityModifier, secondWeaponThirdSectionId, "1d8", "P"); // 2nd weapon 3rd section
      } else {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          secondWeaponFirstSectionId,
          secondWeaponSecondSectionId,
          secondWeaponThirdSectionId
        );
        if (
          document.getElementById(secondWeaponFirstSectionId).value ===
          document.getElementById(firstWeaponFirstSectionId).value
        ) {
          equipment.pop();
          equipment.pop();
          equipment.push(
            "Two " + document.getElementById(firstWeaponFirstSectionId).value
          );
          document.getElementById(secondWeaponFirstSectionId).value = "";
          document.getElementById(secondWeaponSecondSectionId).value = "";
          document.getElementById(secondWeaponThirdSectionId).value = "";
        }
      }
    } else if (className === "Druid") {
      toolAdder2(toolAdder("herbalism kit"));
      profsAndLangs.languages.push("Druidic");
      features.push(
        "Druidic: You know the language Druidic, you can see hidden messages of druids and speak the language. Those who don't know Druidic can see the message with a succesful DC 15 Wisdom check, but cannot decipher it."
      );
      equipment.push("Leather armor");
      equipment.push("Explorer's pack");
      if (random > 0.5) {
        equipment.push("Wooden shield");
      } else {
        equipment.push("Shortbow w/ quiver of 20 arrows");
        document.getElementById(secondWeaponFirstSectionId).value = "Shortbow"; // 2nd weapon 1st section
        statChecker(dexterityModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section
        statChecker3(dexterityModifier, secondWeaponThirdSectionId, "1d6", "P"); // 2nd weapon 3rd section
      }
      if (random2 > 0.8) {
        equipment.push("Quarterstaff");
        document.getElementById(firstWeaponFirstSectionId).value =
          "Quarterstaff"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(
          strengthModifier,
          firstWeaponThirdSectionId,
          "1d6/10",
          "B"
        ); // 1st weapon 3rd section
        equipment.push("Petrified bear heart - Focus");
      } else if (random2 > 0.6) {
        equipment.push("Scimitar");
        document.getElementById(firstWeaponFirstSectionId).value = "Scimitar"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          firstWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          firstWeaponThirdSectionId,
          "1d6",
          "S"
        ); // 1st weapon 3rd section
        equipment.push("Yew branch - Focus");
      } else if (random2 > 0.4) {
        equipment.push("Spear");
        document.getElementById(firstWeaponFirstSectionId).value = "Spear"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "P"); // 1st weapon 3rd section
        equipment.push("Opalized oak wand - Focus");
      } else if (random2 > 0.2) {
        equipment.push("Scimitar");
        document.getElementById(firstWeaponFirstSectionId).value = "Scimitar"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          firstWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          firstWeaponThirdSectionId,
          "1d6",
          "S"
        ); // 1st weapon 3rd section
        equipment.push("Dreamcatcher willow totem - Focus");
      } else {
        equipment.push("Spear");
        document.getElementById(firstWeaponFirstSectionId).value = "Spear"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "P"); // 1st weapon 3rd section
        equipment.push("Animal totem staff - Focus");
      }
    } else if (className === "Fighter") {
      features.push(
        "Second Wind (1/r): On your turn, you can use a bonus action to regain hit points equal to 1d10 + your fighter level."
      );
      spellcastingSection.push(
        "Second Wind (1/r): Use a bonus action to gain 1d10 + 1 hp."
      );
      spellcastingSection.push(" ");
      if (random2 > 0.5) {
        equipment.push("Dungeoneer's pack");
      } else {
        equipment.push("Explorer's pack");
      }
      if (random3 > 0.833) {
        features.push(
          "Fighting Style: Defense, While you are wearing armor, you gain a +1 bonus to AC."
        );
        armorClass += 1;
      } else if (random3 > 0.667) {
        features.push(
          "Fighting Style: Dueling, when you are wielding a melee wepaon in one hand and no other weapons, you gain a +2 bonus to damage rolls with that weapon."
        );
        spellcastingSection.push("Dueling: +2 bonus to damage rolls");
        spellcastingSection.push(" ");
      } else if (random3 > 0.5) {
        features.push(
          "Fighting Style: Protection, When a creature you can see attacks a target other than you that is within 5 feet o f you, you can use your reaction to impose disadvantage on the attack roll. You must be w ielding a shield."
        );
        spellcastingSection.push(
          "Protection: Can use reaction to impose DA on the attack roll of an enemy."
        );
        spellcastingSection.push(" ");
      } else if (random3 > 0.334) {
        features.push(
          "Fighting Style: Great Weapon Fighting, when you roll a 1 or 2 on a damage die for an attack you make with a melee weapon that you are wielding with two hands, you can reroll the die and must use the new roll, even if the new roll is a 1 or a 2. The weapon must be a two-handed weapon or have the versatile property to gain this benefit."
        );
        spellcastingSection.push(
          "Great Weapon Fighting: Reroll damage rolls that are a 1 or a 2, once per roll."
        );
        spellcastingSection.push(" ");
      } else if (random3 > 0.167) {
        features.push(
          "Fighting Style: Two Weapon Fighting, can add your ability modifier to the damage of the second attack."
        );
        spellcastingSection.push(
          "Two Weapon Fighting: +" + dexterityModifier + " to offhand attacks."
        );
        spellcastingSection.push(" ");
      } else {
        features.push(
          "Fighting Style: Archery, gain a +2 bonus to attack rolls you make with ranged weapons."
        );
        spellcastingSection.push("Archery: +2 ranged attack bonus");
        spellcastingSection.push(" ");
      }
      if (random4 > 0.5) {
        equipment.push("Shield");
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(martialWeaponsArray),
          firstWeaponFirstSectionId,
          firstWeaponSecondSectionId,
          firstWeaponThirdSectionId
        );
      } else {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(martialWeaponsArray),
          firstWeaponFirstSectionId,
          firstWeaponSecondSectionId,
          firstWeaponThirdSectionId
        );
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(martialWeaponsArray),
          secondWeaponFirstSectionId,
          secondWeaponSecondSectionId,
          secondWeaponThirdSectionId
        );
      }
      if (random > 0.5) {
        console.log("test");
        equipment.push("Chain mail");
      } else {
        if (
          document.getElementById(secondWeaponFirstSectionId).value ===
            undefined ||
          document.getElementById(secondWeaponFirstSectionId).value === null ||
          document.getElementById(secondWeaponFirstSectionId).value === ""
        ) {
          console.log("test2");
          equipment.push("Leather armor");
          equipment.push("Longbow w/ quiver of 20 arrows");
          document.getElementById(secondWeaponFirstSectionId).value = "Longbow"; // 2nd weapon 1st section
          statChecker(dexterityModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section
          statChecker3(
            dexterityModifier,
            secondWeaponThirdSectionId,
            "1d8",
            "P"
          ); // 2nd weapon 3rd section
        } else {
          console.log("test3");
          equipment.push("Leather armor");
          equipment.push("Longbow w/ quiver of 20 arrows");
          document.getElementById(thirdWeaponFirstSectionId).value = "Longbow";
          statChecker(dexterityModifier + proficiencyBonus, thirdWeaponSecondSectionId);
          statChecker3(
            dexterityModifier,
            thirdWeaponThirdSectionId,
            "1d8",
            "P"
          );
        }
      }
      if (
        document.getElementById(secondWeaponFirstSectionId).value ===
          document.getElementById(thirdWeaponFirstSectionId).value &&
        document.getElementById(thirdWeaponFirstSectionId).value != ""
      ) {
        equipment.pop();
        equipment.pop();
        equipment.pop();
        equipment.push("Leather armor");
        equipment.push(
          "Two " +
            document.getElementById(secondWeaponFirstSectionId).value +
            "s"
        );
        if (
          document.getElementById(secondWeaponFirstSectionId).value ===
            "Longbow" ||
          document.getElementById(secondWeaponFirstSectionId).value ===
            "Shortbow"
        ) {
          equipment.push("Quiver of 40 arrows");
        } else if (
          document.getElementById(secondWeaponFirstSectionId).value ===
            "Light CB" ||
          document.getElementById(secondWeaponFirstSectionId).value ===
            "Heavy CB" ||
          document.getElementById(secondWeaponFirstSectionId).value ===
            "Hand CB"
        ) {
          equipment.push("Quiver of 40 bolts");
        }
        document.getElementById(thirdWeaponFirstSectionId).value = "";
        document.getElementById(thirdWeaponSecondSectionId).value = "";
        document.getElementById(thirdWeaponThirdSectionId).value = "";
      }
      if (
        document.getElementById(firstWeaponFirstSectionId).value ===
          document.getElementById(secondWeaponFirstSectionId).value &&
        document.getElementById(secondWeaponFirstSectionId).value != ""
      ) {
        equipment.pop();
        equipment.pop();
        equipment.push(
          "Two " +
            document.getElementById(firstWeaponFirstSectionId).value +
            "s"
        );
        document.getElementById(secondWeaponFirstSectionId).value = "";
        document.getElementById(secondWeaponSecondSectionId).value = "";
        document.getElementById(secondWeaponThirdSectionId).value = "";
      }
      if (
        document.getElementById(secondWeaponFirstSectionId).value ===
          undefined ||
        document.getElementById(secondWeaponFirstSectionId).value === null ||
        document.getElementById(secondWeaponFirstSectionId).value === ""
      ) {
        if (random5 > 0.5) {
          equipment.push("Light crossbow w/ quiver of 20 bolts");
          document.getElementById(secondWeaponFirstSectionId).value =
            "Light CB"; // 1st weapon 1st section
          statChecker(dexterityModifier + proficiencyBonus, secondWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(
            dexterityModifier,
            secondWeaponThirdSectionId,
            "1d8",
            "P"
          ); // 1st weapon 3rd section
        } else {
          equipment.push("Two handaxes");
          document.getElementById(secondWeaponFirstSectionId).value = "Handaxe"; // 2nd weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section

          statChecker3(
            strengthModifier,
            secondWeaponThirdSectionId,
            "1d6",
            "S"
          ); // 2nd weapon 3rd section
        }
      } else if (
        document.getElementById(thirdWeaponFirstSectionId).value ===
          undefined ||
        document.getElementById(thirdWeaponFirstSectionId).value === null ||
        document.getElementById(thirdWeaponFirstSectionId).value === ""
      ) {
        if (random5 > 0.5) {
          equipment.push("Light crossbow w/ quiver of 20 bolts");
          document.getElementById(thirdWeaponFirstSectionId).value = "Light CB"; // 1st weapon 1st section
          statChecker(dexterityModifier + proficiencyBonus, thirdWeaponSecondSectionId); // 1st weapon 2nd section
          statChecker3(
            dexterityModifier,
            thirdWeaponThirdSectionId,
            "1d8",
            "P"
          ); // 1st weapon 3rd section
        } else {
          equipment.push("Two handaxes");
          document.getElementById(thirdWeaponFirstSectionId).value = "Handaxe"; // 2nd weapon 1st section
          statChecker(strengthModifier + proficiencyBonus, thirdWeaponSecondSectionId); // 2nd weapon 2nd section
          statChecker3(strengthModifier, thirdWeaponThirdSectionId, "1d6", "S"); // 2nd weapon 3rd section
        }
      } else {
        if (random5 > 0.5) {
          equipment.push("Light crossbow w/ quiver of 20 bolts");
          spellcastingSection.push(
            "Light CB  +" +
              (dexterityModifier + 2) +
              "  1d8+" +
              dexterityModifier +
              " P"
          );
        } else {
          equipment.push("Two handaxes");
          spellcastingSection.push(
            "Handaxe  +" +
              (strengthModifier + 2) +
              "  1d6+" +
              strengthModifier +
              " P"
          );
        }
      }
    } else if (className === "Monk") {
      armorClass += 10 + dexterityModifier + wisdomModifier; // armor class
      features.push(
        "Unarmored Defense: While you are not wearing any armor or shields, your armor class equals 10 + your dexterity modifier + your wisdom modifier."
      );
      features.push(
        "Martial Arts: You gain the following benefits when you are unarmed or wielding only monk weapons and you aren't wearing armor or wielding a shield:\rYou can use DEX instead of STR for atk and dmg rolls of your unarmed strikes or monk weapons.\rYou can roll a d4 in place of the normal dmg of your unarmed strike or monk weapon.\rWhenever you use the Attack action with an unarmed strike or monk weapon, you can use your bonus action to make an unarmed strike as well."
      );
      spellcastingSection.push(
        "Martial Arts: When you attack with the above weapons, you can use your bonus action to make an unarmed strike."
      );
      musicalinstrument = randomMusicalInstrument();
      toolAdder2(toolAdder(musicalinstrument));
      randomAritsanTool = random_artisan_tool();
      toolAdder2(toolAdder(randomAritsanTool));
      document.getElementById(secondWeaponFirstSectionId).value = "Unarmed"; // 2nd weapon 1st section
      statChecker(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
        secondWeaponSecondSectionId
      ); // 2nd weapon 2nd section
      statChecker3(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier),
        secondWeaponThirdSectionId,
        "1d4",
        "B"
      ); // 2nd weapon 3rd section
      if (random > 0.5) {
        equipment.push("Dungeoneer's pack");
      } else {
        equipment.push("Explorer's pack");
      }
      equipment.push("Ten darts");
      document.getElementById(thirdWeaponFirstSectionId).value = "Dart"; // 3rd weapon 1st section
      statChecker(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
        thirdWeaponSecondSectionId
      ); // 3rd weapon 2nd section
      statChecker3(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier),
        thirdWeaponThirdSectionId,
        "1d4",
        "P"
      ); // 3rd weapon 3rd section
      if (random2 > 0.666) {
        equipment.push("Nunchaku");
        document.getElementById(firstWeaponFirstSectionId).value = "Nunchaku"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          firstWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          firstWeaponThirdSectionId,
          "1d4",
          "B"
        ); // 1st weapon 3rd section
      } else if (random2 > 0.333) {
        equipment.push("Kama");
        document.getElementById(firstWeaponFirstSectionId).value = "Kama"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          firstWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          firstWeaponThirdSectionId,
          "1d4",
          "S"
        ); // 1st weapon 3rd section
      } else {
        equipment.push("Quarterstaff");
        document.getElementById(firstWeaponFirstSectionId).value =
          "Quarterstaff"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          firstWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          firstWeaponThirdSectionId,
          "1d6",
          "B"
        ); // 1st weapon 3rd section
      }
    } else if (className === "Paladin") {
      equipment.push("Chain mail");
      features.push(
        "Divine Sense (" +
          (charismaModifier + 1) +
          "/lr: As an action, until the end of your next turn, you know the location of any celestial, fiend, or Undead within 60 feet of you that is not behind total cover. You know the type of any being whose presence you sense, but not its identity. Within the same radius, you also detect the presence of any place or object that has been consecrated or desecrated."
      );
      features.push(
        "Lay on Hands (5 hp/lr): You can restore a total number of hit points equal to your paladin level x 5. As an action, you can use your pool to heal a target. Alternatively, you can expend 5 hit points from your pool to cure the target of one disease or neutralize one poison affecting it. No effect on Undead and constructs."
      );
      spellcastingSection.push(
        "Lay on Hands (5 hp/lr): As an action you can heal another creature or cure them of disease or poison."
      );
      if (alignment[0] === "Lawful" && alignment[1] === "Good") {
        equipment.push("Silver bracer - Symbol");
        alliesAndOrganizations.push(
          "Pholtus - God of light and law, I will protect the good and bright light to such dark times like the present. This is my moment, this is his will."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Neutral" && alignment[1] === "Good") {
        equipment.push("Sun tattoo on right palm - Symbol");
        alliesAndOrganizations.push(
          "Pelor, God of the sun and healing, the sun has been beating on my back my entire life, I have only just begun to appreciate the wonders it has presented me."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Chaotic" && alignment[1] === "Good") {
        equipment.push("Triangular star ring - Symbol");
        alliesAndOrganizations.push(
          "Lliira - Goddess of joy, I won't let anyone take others happiness away, not even for a second if I can help it."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Lawful" && alignment[1] === "Neutral") {
        equipment.push("Partially-burnt gauntlet - Symbol");
        alliesAndOrganizations.push(
          "Helm, God of protection, I will uplift the just, and smite the self-righteous and wicked."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Neutral" && alignment[1] === "Neutral") {
        equipment.push("Fire-glass necklace - Symbol");
        alliesAndOrganizations.push(
          "Sirrion, God of fire and change, he will guide me through the world, and the chaos amongst it."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Chaotic" && alignment[1] === "Neutral") {
        equipment.push("Father's fingerbones - Symbol");
        alliesAndOrganizations.push(
          "The Traveler - deity of chaos and change, I feel like things only get better with change, and I am a catalyst."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Lawful" && alignment[1] === "Evil") {
        equipment.push("Black glove - Symbol");
        alliesAndOrganizations.push(
          "Bane - God of Tyranny, my one true master."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Neutral" && alignment[1] === "Evil") {
        equipment.push("Dragonshard stone (fang-shaped) - Symbol");
        alliesAndOrganizations.push(
          "The Keeper, God of greed and death, I will gain everything in this world, I will devour this planet."
        );
        alliesAndOrganizations.push(" ");
      } else if (alignment[0] === "Chaotic" && alignment[1] === "Evil") {
        equipment.push("Skull of a wicked man - Symbol");
        alliesAndOrganizations.push(
          "Iuz - God of pain and oppression, I will worship this man as a vehicle for the pain and suffering that my wife suffered at the hands of those men."
        );
        alliesAndOrganizations.push(" ");
      }
      if (random > 0.5) {
        equipment.push("Explorer's pack");
      } else {
        equipment.push("Priest's pack");
      }
      if (random2 > 0.5) {
        equipment.push("Five javelins");
        document.getElementById(firstWeaponFirstSectionId).value = "Javelin"; // 2nd weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 2nd weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "P"); // 2nd weapon 3rd section
      } else {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          firstWeaponFirstSectionId,
          firstWeaponSecondSectionId,
          firstWeaponThirdSectionId
        );
      }
      attackSectionWeaponAdder(
        attackSectionWeaponPicker(martialWeaponsArray),
        secondWeaponFirstSectionId,
        secondWeaponSecondSectionId,
        secondWeaponThirdSectionId
      );
      if (random4 > 0.5) {
        equipment.push("Shield");
      } else {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(martialWeaponsArray),
          thirdWeaponFirstSectionId,
          thirdWeaponSecondSectionId,
          thirdWeaponThirdSectionId
        );
      }
      if (
        document.getElementById(thirdWeaponFirstSectionId).value ===
          document.getElementById(secondWeaponFirstSectionId).value &&
        document.getElementById(secondWeaponFirstSectionId).value != ""
      ) {
        equipment.pop();
        equipment.pop();
        equipment.push(
          "Two " +
            document.getElementById(firstWeaponFirstSectionId).value +
            "s"
        );
        document.getElementById(thirdWeaponFirstSectionId).value = "";
        document.getElementById(thirdWeaponSecondSectionId).value = "";
        document.getElementById(thirdWeaponThirdSectionId).value = "";
      }
    } else if (className === "Ranger") {
      equipment.push("Longbow w/ quiver of 20 arrows");
      document.getElementById(firstWeaponFirstSectionId).value = "Longbow"; // 1st weapon 1st section
      statChecker(dexterityModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
      statChecker3(dexterityModifier, firstWeaponThirdSectionId, "1d8", "P"); // 1st weapon 3rd section
      if (random > 0.5) {
        equipment.push("Scale mail");
      } else {
        equipment.push("Leather armor");
      }
      if (random2 > 0.91) {
        features.push(
          "Favored Enemy: Your favored enemies are dragons, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy."
        );
        language_adder_2(language_adder("Draconic"));
      } else if (random2 > 0.78) {
        features.push(
          "Favored Enemy: Your favored enemies are beasts, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy, if they have one."
        );
      } else if (random2 > 0.65) {
        features.push(
          "Favored Enemy: Your favored enemies are celestials, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy."
        );
        language_adder_2(language_adder("Celestial"));
      } else if (random2 > 0.52) {
        features.push(
          "Favored Enemy: Your favored enemies are fiends, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy."
        );
        language_adder_2(language_adder("Abyssal"));
      } else if (random2 > 0.39) {
        features.push(
          "Favored Enemy: Your favored enemies are elementals, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy."
        );
        language_adder_2(language_adder("Primordial"));
      } else if (random2 > 0.26) {
        features.push(
          "Favored Enemy: Your favored enemies are goblins and orcs, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy."
        );
        language_adder_2(language_adder("Orc"));
      } else if (random2 > 0.13) {
        features.push(
          "Favored Enemy: Your favored enemies are undead, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy."
        );
      } else {
        features.push(
          "Favored Enemy: Your favored enemies are giants, you have advantage on Survival checks to track them, as well as INT checks to recall information about them. You also learn the language of your favored enemy."
        );
        language_adder_2(language_adder("Giant"));
      }
      let favoredTerrain = "Swamp";
      if (random3 > 0.91) {
        favoredTerrain = "Underdark";
      } else if (random3 > 0.78) {
        favoredTerrain = "Arctic";
      } else if (random3 > 0.65) {
        favoredTerrain = "Coast";
      } else if (random3 > 0.52) {
        favoredTerrain = "Desert";
      } else if (random3 > 0.39) {
        favoredTerrain = "Forest";
      } else if (random3 > 0.26) {
        favoredTerrain = "Grasslands";
      } else if (random3 > 0.13) {
        favoredTerrain = "Mountains";
      }
      features.push(
        "Natural Explorer: Favored terrain is the " +
          favoredTerrain +
          ". Double proficiency on related INT/WIS checks (if proficient). In this terrain: no difficult terrain slowdown, no getting lost except by magic, stay alert while traveling, solo stealth at normal pace, double forage, and better tracking details."
      );
      if (random4 > 0.5) {
        equipment.push("Dungeoneer's pack");
      } else {
        equipment.push("Explorer's pack");
      }
      if (random5 > 0.5) {
        equipment.push("Two shortswords");
        document.getElementById(secondWeaponFirstSectionId).value =
          "Shortsword"; // 2nd weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          secondWeaponSecondSectionId
        ); // 2nd weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          secondWeaponThirdSectionId,
          "1d6",
          "S"
        ); // 2nd weapon 3rd section
      } else {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          secondWeaponFirstSectionId,
          secondWeaponSecondSectionId,
          secondWeaponThirdSectionId
        );
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          thirdWeaponFirstSectionId,
          thirdWeaponSecondSectionId,
          thirdWeaponThirdSectionId
        );
        if (
          document.getElementById(secondWeaponFirstSectionId).value ===
          document.getElementById(thirdWeaponFirstSectionId).value
        ) {
          equipment.pop();
          equipment.pop();
          equipment.push(
            "Two " + document.getElementById(secondWeaponFirstSectionId).value
          );
          if (
            document.getElementById(secondWeaponFirstSectionId).value ===
              "Longbow" ||
            document.getElementById(secondWeaponFirstSectionId).value ===
              "Shortbow"
          ) {
            equipment.push("Quiver of 40 arrows");
          } else if (
            document.getElementById(secondWeaponFirstSectionId).value ===
              "Light CB" ||
            document.getElementById(secondWeaponFirstSectionId).value ===
              "Heavy CB" ||
            document.getElementById(secondWeaponFirstSectionId).value ===
              "Hand CB"
          ) {
            equipment.push("Quiver of 40 bolts");
          }
          document.getElementById(thirdWeaponFirstSectionId).value = "";
          document.getElementById(thirdWeaponSecondSectionId).value = "";
          document.getElementById(thirdWeaponThirdSectionId).value = "";
        }
      }
    } else if (className === "Rogue") {
      toolAdder2(toolAdder("thieves' tools"));
      equipment.push("Leather armor");
      equipment.push("Two daggers");
      document.getElementById(firstWeaponFirstSectionId).value = "Dagger"; // 2nd weapon 1st section
      statChecker(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
        firstWeaponSecondSectionId
      ); // 2nd weapon 2nd section
      statChecker3(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier),
        firstWeaponThirdSectionId,
        "1d4",
        "P"
      ); // 2nd weapon 3rd section
      features.push(
        "Sneak Attack: If an enemy is getting flanked or you have advantage on the attack, you can use your sneak attack dice (1d6) on the attack (once a turn). The weapon must be a finesse or ranged weapon."
      );
      spellcastingSection.push(
        "Sneak Attack: 1d6 to first attack roll of the round that has advantage and hits."
      );
      language_adder_2(language_adder("Thieves' Cant"));
      features.push(
        "Thieves' Cant: You know the secret code of thieves and rogues everywhere, and the secret signs and jargon associated with it."
      );
      if (random > 0.5) {
        features.push(
          "Expertise: Your two skills of expertise are Stealth and Perception. Your proficiency bonus is doubled for any ability check you make that uses either of those proficiencies."
        );
        equipment.push("Thieves' tools");
        statChecker(dexterityModifier + (proficiencyBonus * 2), "form32_1");
        statChecker(wisdomModifier + (proficiencyBonus * 2), "form43_1");
      } else if (document.getElementById("form17_1").checked === true) {
        features.push(
          "Expertise: Your two skills of expertise are Stealth and Deception. Your proficiency bonus is doubled for any ability check you make that uses either of those proficiencies."
        );
        statChecker(dexterityModifier + (proficiencyBonus * 2), "form32_1");
        statChecker(charismaModifier + (proficiencyBonus * 2), "form36_1");
        equipment.push("Thieves' tools");
      } else if (document.getElementById("form14_1").checked === true) {
        features.push(
          "Expertise: Your two skills of expertise are Stealth and Investigation. Your proficiency bonus is doubled for any ability check you make that uses either of those proficiencies."
        );
        statChecker(dexterityModifier + (proficiencyBonus * 2), "form32_1");
        statChecker(intelligenceModifier + (proficiencyBonus * 2), "form31_1");
        equipment.push("Thieves' tools");
      } else {
        features.push(
          "Expertise: Your two skills of expertise are Stealth and Thieves' tools. Your proficiency bonus is doubled for any ability check you make that uses either of those proficiencies."
        );
        statChecker(dexterityModifier + (proficiencyBonus * 2), "form32_1");
        equipment.push("Thieves' tools (+4)");
      } /* Levi N. Blodgett */
      if (random2 > 0.5) {
        equipment.push("Rapier");
        document.getElementById(secondWeaponFirstSectionId).value = "Rapier"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          secondWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          secondWeaponThirdSectionId,
          "1d8",
          "P"
        ); // 1st weapon 3rd section
      } else {
        equipment.push("Shortsword");
        document.getElementById(secondWeaponFirstSectionId).value =
          "Shortsword"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          secondWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          secondWeaponThirdSectionId,
          "1d6",
          "S"
        ); // 1st weapon 3rd section
      }
      if (random3 > 0.5) {
        equipment.push("Shortbow w/ quiver of 20 arrows");
        document.getElementById(thirdWeaponFirstSectionId).value = "Shortbow"; // 3rd weapon 1st section
        statChecker(dexterityModifier + proficiencyBonus, thirdWeaponSecondSectionId); // 3rd weapon 2nd section
        statChecker3(dexterityModifier, thirdWeaponThirdSectionId, "1d6", "P"); // 3rd weapon 3rd section
      } else {
        equipment.push("Shortsword");
        document.getElementById(thirdWeaponFirstSectionId).value = "Shortsword"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          thirdWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          thirdWeaponThirdSectionId,
          "1d6",
          "S"
        ); // 1st weapon 3rd section
      }
      if (
        document.getElementById(secondWeaponFirstSectionId).value ===
        document.getElementById(thirdWeaponFirstSectionId).value
      ) {
        equipment.pop();
        equipment.pop();
        equipment.push(
          "Two " + document.getElementById(secondWeaponFirstSectionId).value
        );
        document.getElementById(thirdWeaponFirstSectionId).value = "";
        document.getElementById(thirdWeaponSecondSectionId).value = "";
        document.getElementById(thirdWeaponThirdSectionId).value = "";
      }
      if (random4 > 0.666) {
        equipment.push("Burglar's Pack");
      } else if (random4 > 0.333) {
        equipment.push("Dungeoneer's Pack");
      } else {
        equipment.push("Explorer's Pack");
      }
    } else if (className === "Sorcerer") {
      equipment.push("Two daggers");
      document.getElementById(firstWeaponFirstSectionId).value = "Dagger"; // 1st weapon 1st section
      statChecker(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
        firstWeaponSecondSectionId
      ); // 1st weapon 2nd section
      statChecker3(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier),
        firstWeaponThirdSectionId,
        "1d4",
        "P"
      ); // 1st weapon 3rd section
      if (random3 > 0.5) {
        equipment.push("Light crossbow w/ quiver of 20 bolts");
        document.getElementById(secondWeaponFirstSectionId).value = "Light CB"; // 2nd weapon 1st section
        statChecker(dexterityModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section
        statChecker3(dexterityModifier, secondWeaponThirdSectionId, "1d8", "P"); // 2nd weapon 3rd section
      } else {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          secondWeaponFirstSectionId,
          secondWeaponSecondSectionId,
          secondWeaponThirdSectionId
        );
      }
      if (
        document.getElementById(secondWeaponFirstSectionId).value ===
        document.getElementById(firstWeaponFirstSectionId).value
      ) {
        equipment.pop();
        equipment.pop();
        if (
          document.getElementById(secondWeaponFirstSectionId).value === "Dagger"
        ) {
          equipment.push("Three daggers");
        }
        document.getElementById(secondWeaponFirstSectionId).value = "";
        document.getElementById(secondWeaponSecondSectionId).value = "";
        document.getElementById(secondWeaponThirdSectionId).value = "";
      }
      if (document.getElementById(secondWeaponFirstSectionId).value != "") {
        equipment.push("Two daggers");
      }
      equipment.push("Component pouch");
      if (random > 0.5) {
        if (random2 > 0.9) {
          features.push(
            "Draconic Ancestor: Black, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.8) {
          features.push(
            "Draconic Ancestor: Blue, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.7) {
          features.push(
            "Draconic Ancestor: Brass, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.6) {
          features.push(
            "Draconic Ancestor: Bronze, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.5) {
          features.push(
            "Draconic Ancestor: Copper, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.4) {
          features.push(
            "Draconic Ancestor: Gold, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.3) {
          features.push(
            "Draconic Ancestor: Green, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.2) {
          features.push(
            "Draconic Ancestor: Red, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.1) {
          features.push(
            "Draconic Ancestor: Silver, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        } else if (random2 > 0.0) {
          features.push(
            "Draconic Ancestor: White, and you know the language 'Draconic', you also get double your proficiency bonus when making a CHA check interacting with dragons."
          );
          features.push(
            "Draconic Resilience: At 1st level, your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class. Additionally, when you aren't wearing armor, your AC equals 13 + your dexterity modifier."
          );
          armorClass += 13 + dexterityModifier; // armor class
          hp++;
        }
      } else {
        features.push(
          "Wild Magic Surge: Immediately after you cast a sorcerer spell of 1st level or higher, the DM can have you roll a d20. If you roll a 1, roll on the Wild Magic Surge table to create a random magical effect."
        );
        features.push(
          "Tides of Chaos (1/lr): You can gain advantage on one attack roll, ability check, or saving throw. Anytime you regain this feature, the DM can have you roll on the Wild Magic Surge table immediately after you cast a sorcerer spell of 1st level or higher. You then regain the use of this feature."
        );
        armorClass += 10 + dexterityModifier;
      }
      if (random2 > 0.5) {
        equipment.push("Explorer's pack");
      } else {
        equipment.push("Dungeoneer's pack");
      }
    } else if (className === "Warlock") {
      equipment.push("Component pouch");
      equipment.push("Leather armor");
      document.getElementById(firstWeaponFirstSectionId).value = "Dagger"; // 3rd weapon 1st section
      statChecker(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
        firstWeaponSecondSectionId
      ); // 3rd weapon 2nd section
      statChecker3(
        biggerWeaponStatDecider(dexterityModifier, strengthModifier),
        firstWeaponThirdSectionId,
        "1d4",
        "P"
      ); // 3rd weapon 3rd section
      if (random > 0.5) {
        equipment.push("Scholar's pack");
      } else {
        equipment.push("Dungeoneer's pack");
      }
      if (random2 > 0.5) {
        equipment.push("Light crossbow w/ quiver of 20 bolts");
        document.getElementById(secondWeaponFirstSectionId).value = "Light CB"; // 2nd weapon 1st section
        statChecker(dexterityModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section
        statChecker3(dexterityModifier, secondWeaponThirdSectionId, "1d8", "P"); // 2nd weapon 3rd section
      } else {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          secondWeaponFirstSectionId,
          secondWeaponSecondSectionId,
          secondWeaponThirdSectionId
        );
      }
      attackSectionWeaponAdder(
        attackSectionWeaponPicker(simpleWeaponsArray),
        thirdWeaponFirstSectionId,
        thirdWeaponSecondSectionId,
        thirdWeaponThirdSectionId
      );
      while (
        document.getElementById(secondWeaponFirstSectionId).value ===
          document.getElementById(thirdWeaponFirstSectionId).value &&
        document.getElementById(firstWeaponFirstSectionId).value !=
          document.getElementById(thirdWeaponFirstSectionId).value &&
        document.getElementById(secondWeaponFirstSectionId).value !=
          document.getElementById(firstWeaponFirstSectionId).value
      ) {
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          thirdWeaponFirstSectionId,
          thirdWeaponSecondSectionId,
          thirdWeaponThirdSectionId
        );
        attackSectionWeaponAdder(
          attackSectionWeaponPicker(simpleWeaponsArray),
          secondWeaponFirstSectionId,
          secondWeaponSecondSectionId,
          secondWeaponThirdSectionId
        );
        if (
          document.getElementById(secondWeaponFirstSectionId).value ===
          document.getElementById(thirdWeaponFirstSectionId).value
        ) {
          equipment.pop();
          equipment.pop();
          if (
            document.getElementById(secondWeaponFirstSectionId).value !=
            "Dagger"
          ) {
            equipment.push(
              "Two " + document.getElementById(secondWeaponFirstSectionId).value
            );
          }
          document.getElementById(thirdWeaponFirstSectionId).value = "";
          document.getElementById(thirdWeaponSecondSectionId).value = "";
          document.getElementById(thirdWeaponThirdSectionId).value = "";
        }
      }
      if (
        document.getElementById(secondWeaponFirstSectionId).value ===
        document.getElementById(firstWeaponFirstSectionId).value
      ) {
        document.getElementById(secondWeaponFirstSectionId).value =
          document.getElementById(thirdWeaponFirstSectionId).value; // 2nd weapon 1st section
        statChecker(dexterityModifier + proficiencyBonus, secondWeaponSecondSectionId); // 2nd weapon 2nd section
        statChecker3(dexterityModifier, secondWeaponThirdSectionId, "1d8", "P"); // 2nd weapon 3rd section
        document.getElementById(thirdWeaponFirstSectionId).value = ""; // 3rd weapon 1st section
        statChecker("", thirdWeaponSecondSectionId); // 3rd weapon 2nd section
        statChecker3("", thirdWeaponThirdSectionId, "", ""); // 3rd weapon 3rd section
      }
      if (
        document.getElementById(thirdWeaponFirstSectionId).value ===
          document.getElementById(secondWeaponFirstSectionId).value &&
        document.getElementById(thirdWeaponFirstSectionId).value ===
          document.getElementById(firstWeaponFirstSectionId).value
      ) {
        equipment.push("Four daggers");
        document.getElementById(thirdWeaponFirstSectionId).value = "";
        document.getElementById(thirdWeaponSecondSectionId).value = "";
        document.getElementById(thirdWeaponThirdSectionId).value = "";
        document.getElementById(secondWeaponFirstSectionId).value = "";
        document.getElementById(secondWeaponSecondSectionId).value = "";
        document.getElementById(secondWeaponThirdSectionId).value = "";
      } else if (
        document.getElementById(thirdWeaponFirstSectionId).value ===
        document.getElementById(firstWeaponFirstSectionId).value
      ) {
        equipment.push("Three daggers");
        document.getElementById(thirdWeaponFirstSectionId).value = "";
        document.getElementById(thirdWeaponSecondSectionId).value = "";
        document.getElementById(thirdWeaponThirdSectionId).value = "";
      } else if (
        document.getElementById(thirdWeaponFirstSectionId).value ===
        document.getElementById(secondWeaponFirstSectionId).value
      ) {
        equipment.push("Three daggers");
        document.getElementById(thirdWeaponFirstSectionId).value = "";
        document.getElementById(thirdWeaponSecondSectionId).value = "";
        document.getElementById(thirdWeaponThirdSectionId).value = "";
      } else {
        equipment.push("Two daggers");
      }
      if (random4 > 0.666) {
        features.push("Otherworldly Patron: Archfey.");
        document.getElementById("form193_3").value = "Faerie Fire";
        document.getElementById("form159_3").value = "Sleep";
        features.push(
          "Fey Presence (1/r): As an action, you can cause each creature in a 10-foot cube originating from you to make a Wisdom saving throw against your warlock spell save DC. If a target fails the saving throw, they are charmed or frightened by you (your choice) until the end of your next turn."
        );
      } else if (random4 > 0.333) {
        features.push("Otherworldly Patron: Fiend.");
        document.getElementById("form193_3").value = "Burning Hands";
        document.getElementById("form159_3").value = "Command";
        features.push(
          "Dark One's Blessing: When you reduce a hostile creature to 0 hit points, you gain temporary hit points equal to your CHA modifier + your warlock level."
        );
      } else {
        features.push("Otherworldly Patron: Great Old One.");
        document.getElementById("form193_3").value = "Dissonant Whispers";
        document.getElementById("form159_3").value = "Tasha's Hideous Laughter";
        features.push(
          "Awakened Mind: You can communicate telepathically with any creature you can see within 30 feet of you. You don't need to share a language with the creature for it to understand your telepathic utterances, but the creature must be able to understand at least one language."
        );
      }
    } else if (className === "Wizard") {
      armorClass += 10 + dexterityModifier;
      features.push(
        "Arcane Recovery (1/d): When you finish a short rest once a day, you can choose expended spell slots to recover. The spell slots can have a combined level that is equal to or less than half your wizard level (rounded up), and none of the slots can be 6th level or higher."
      );
      if (random > 0.5) {
        equipment.push("Quarterstaff");
        document.getElementById(firstWeaponFirstSectionId).value =
          "Quarterstaff"; // 1st weapon 1st section
        statChecker(strengthModifier + proficiencyBonus, firstWeaponSecondSectionId); // 1st weapon 2nd section
        statChecker3(strengthModifier, firstWeaponThirdSectionId, "1d6", "B"); // 1st weapon 3rd section
      } else {
        equipment.push("Dagger");
        document.getElementById(firstWeaponFirstSectionId).value = "Dagger"; // 1st weapon 1st section
        statChecker(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier) + 2,
          firstWeaponSecondSectionId
        ); // 1st weapon 2nd section
        statChecker3(
          biggerWeaponStatDecider(dexterityModifier, strengthModifier),
          firstWeaponThirdSectionId,
          "1d4",
          "P"
        ); // 1st weapon 3rd section
      }
      if (random2 > 0.8) {
        equipment.push("Crumpled up notes - Spellbook");
        equipment.push("Lightning in a bottle - Focus");
      } else if (random2 > 0.6) {
        equipment.push("Various colorful tattoos - Spellbook");
        equipment.push("Crystal with pink water inside - Focus");
      } else if (random2 > 0.4) {
        equipment.push(
          "Leather-bound tome with suspiciously red ink - Spellbook"
        );
        equipment.push("Metallic rod with amber stone on top - Focus");
      } else if (random2 > 0.2) {
        equipment.push(
          "Thick black leather with platinum reinforced corners, silvery ink, the front embossed with your name, " +
            charName +
            " - Spellbook"
        );
        equipment.push("Specially carved, gnarled, wooden staff - Focus");
      } else {
        equipment.push(
          "Light leather book with gem-encrusted spine - Spellbook"
        );
        equipment.push("Partially petrified willow wand - Focus");
      }
      if (random3 > 0.5) {
        equipment.push("Scholar's pack");
      } else {
        equipment.push("Explorer's pack");
      }
    }
  }

  // Block that adds weapon proficiencies by class
  randomByLength(bonds, arrayOfBonds, "form101_1");
  if (className === "Barbarian") {
    weaponAdder2(weaponAdder("simple weapons"));
    weaponAdder2(weaponAdder("martial weapons"));
    armorAdder2(armorAdder("light armor"));
    armorAdder2(armorAdder("medium armor"));
    armorAdder2(armorAdder("shield"));
  } else if (className === "Fighter") {
    weaponAdder2(weaponAdder("simple weapons"));
    weaponAdder2(weaponAdder("martial weapons"));
    armorAdder2(armorAdder("light armor"));
    armorAdder2(armorAdder("medium armor"));
    armorAdder2(armorAdder("heavy armor"));
    armorAdder2(armorAdder("shield"));
  } else if (className === "Bard") {
    weaponAdder2(weaponAdder("simple weapons"));
    armorAdder2(armorAdder("light armor"));
    weaponAdder2(weaponAdder("hand crossbow"));
    weaponAdder2(weaponAdder("longsword"));
    weaponAdder2(weaponAdder("rapier"));
    weaponAdder2(weaponAdder("shortsword"));
  } else if (className === "Cleric") {
    weaponAdder2(weaponAdder("simple weapons"));
    armorAdder2(armorAdder("light armor"));
    armorAdder2(armorAdder("medium armor"));
    armorAdder2(armorAdder("shield"));
  } else if (className === "Sorcerer") {
    weaponAdder2(weaponAdder("dagger"));
    weaponAdder2(weaponAdder("dart"));
    weaponAdder2(weaponAdder("quarterstaff"));
    weaponAdder2(weaponAdder("sling"));
    weaponAdder2(weaponAdder("light crossbow"));
  } else if (className === "Wizard") {
    weaponAdder2(weaponAdder("dagger"));
    weaponAdder2(weaponAdder("dart"));
    weaponAdder2(weaponAdder("quarterstaff"));
    weaponAdder2(weaponAdder("sling"));
    weaponAdder2(weaponAdder("light crossbow"));
  } else if (className === "Druid") {
    armorAdder2(armorAdder("light armor"));
    armorAdder2(armorAdder("medium armor"));
    armorAdder2(armorAdder("shield"));
    features.push("(All armor and shields must be nonmetal)");
    weaponAdder2(weaponAdder("club"));
    weaponAdder2(weaponAdder("dagger"));
    weaponAdder2(weaponAdder("dart"));
    weaponAdder2(weaponAdder("javelin"));
    weaponAdder2(weaponAdder("mace"));
    weaponAdder2(weaponAdder("quarterstaff"));
    weaponAdder2(weaponAdder("scimitar"));
    weaponAdder2(weaponAdder("sickle"));
    weaponAdder2(weaponAdder("sling"));
    weaponAdder2(weaponAdder("spear"));
  } else if (className === "Rogue") {
    weaponAdder2(weaponAdder("simple weapons"));
    armorAdder2(armorAdder("light armor"));
    weaponAdder2(weaponAdder("hand crossbow"));
    weaponAdder2(weaponAdder("longsword"));
    weaponAdder2(weaponAdder("rapier"));
    weaponAdder2(weaponAdder("shortsword"));
  } else if (className === "Warlock") {
    weaponAdder2(weaponAdder("simple weapons"));
    armorAdder2(armorAdder("light armor"));
  } else if (className === "Ranger") {
    weaponAdder2(weaponAdder("simple weapons"));
    weaponAdder2(weaponAdder("martial weapons"));
    armorAdder2(armorAdder("light armor"));
    armorAdder2(armorAdder("medium armor"));
    armorAdder2(armorAdder("shield"));
  } else if (className === "Paladin") {
    weaponAdder2(weaponAdder("simple weapons"));
    weaponAdder2(weaponAdder("martial weapons"));
    armorAdder2(armorAdder("light armor"));
    armorAdder2(armorAdder("medium armor"));
    armorAdder2(armorAdder("heavy armor"));
    armorAdder2(armorAdder("shield"));
  } else if (className === "Monk") {
    weaponAdder2(weaponAdder("simple weapons"));
    weaponAdder2(weaponAdder("shortsword"));
  }

  // Randomize skin based on parameters
  function skinRandomizer(skin1, skin2, skin3, skin4, skin5) {
    random = Math.floor(Math.random() * 5);
    if (random === 0) {
      document.getElementById("form2_2").value = skin1;
    } else if (random === 1) {
      document.getElementById("form2_2").value = skin2;
    } else if (random === 2) {
      document.getElementById("form2_2").value = skin3;
    } else if (random === 3) {
      document.getElementById("form2_2").value = skin4;
    } else if ((random = 4)) {
      document.getElementById("form2_2").value = skin5;
    }
  }

  // Randomize eye color based on parameters
  function eye_randomizer(eyecolor1, eyecolor2, eyecolor3, eyecolor4) {
    random = Math.floor(Math.random() * 4);
    if (random === 0) {
      document.getElementById("form6_2").value = eyecolor1;
    } else if (random === 1) {
      document.getElementById("form6_2").value = eyecolor2;
    } else if (random === 2) {
      document.getElementById("form6_2").value = eyecolor3;
    } else if (random === 3) {
      document.getElementById("form6_2").value = eyecolor4;
    }
  }

  // Randomize hair based on parameters
  function hair_randomizer(hair1, hair2, hair3, hair4) {
    random = Math.floor(Math.random() * 4);
    if (random === 0) {
      document.getElementById("form3_2").value = hair1;
    } else if (random === 1) {
      document.getElementById("form3_2").value = hair2;
    } else if (random === 2) {
      document.getElementById("form3_2").value = hair3;
    } else if (random === 3) {
      document.getElementById("form3_2").value = hair4;
    }
  }

  // Randomize weight based on how strong and tough they are, as well as the races height and weight parameters
  function weightRandomizer(
    constitutionNumber,
    strengthNumber,
    lowestWeight,
    lowerWeight,
    mediumWeight,
    highWeight,
    higherWeight,
    highestWeight
  ) {
    beefiness = constitutionNumber + strengthNumber;
    random = Math.floor(Math.random() * 3);
    individualDiscrepancy = 0;
    if (random === 0) {
      individualDiscrepancy = -getRandomInt(5, 15);
    } else if (random === 1) {
      individualDiscrepancy = getRandomInt(5, 15);
    } else if (random === 2) {
      individualDiscrepancy = Math.floor(Math.random() * 5);
    }
    if (beefiness < 14) {
      document.getElementById("form4_2").value =
        lowestWeight + individualDiscrepancy;
    } else if (beefiness < 20) {
      document.getElementById("form4_2").value =
        lowerWeight + individualDiscrepancy;
    } else if (beefiness < 24) {
      document.getElementById("form4_2").value =
        mediumWeight + individualDiscrepancy;
    } else if (beefiness < 32) {
      document.getElementById("form4_2").value =
        highWeight + individualDiscrepancy;
    } else if (beefiness < 36) {
      document.getElementById("form4_2").value =
        higherWeight + individualDiscrepancy;
    } else {
      document.getElementById("form4_2").value =
        highestWeight + individualDiscrepancy;
    }
  }

  // Randomize weight based on how strong and tough they are, as well as the races height and weight parameters, but for the small races
  function weightRandomizerSmall(
    constitutionNumber,
    strengthNumber,
    lowestWeight,
    lowerWeight,
    mediumWeight,
    highWeight,
    higherWeight,
    highestWeight
  ) {
    beefiness = constitutionNumber + strengthNumber;
    random = Math.floor(Math.random() * 3);
    individualDiscrepancy = 0;
    if (random === 0) {
      individualDiscrepancy = -getRandomInt(1, 3);
    } else if (random === 1) {
      individualDiscrepancy = getRandomInt(1, 3);
    } else if (random === 2) {
      individualDiscrepancy = Math.floor(Math.random() * 2);
    }
    if (beefiness < 14) {
      document.getElementById("form4_2").value =
        lowestWeight + individualDiscrepancy;
    } else if (beefiness < 20) {
      document.getElementById("form4_2").value =
        lowerWeight + individualDiscrepancy;
    } else if (beefiness < 24) {
      document.getElementById("form4_2").value =
        mediumWeight + individualDiscrepancy;
    } else if (beefiness < 32) {
      document.getElementById("form4_2").value =
        highWeight + individualDiscrepancy;
    } else if (beefiness < 36) {
      document.getElementById("form4_2").value =
        higherWeight + individualDiscrepancy;
    } else {
      document.getElementById("form4_2").value =
        highestWeight + individualDiscrepancy;
    }
  }

  // Function to determine breath type, calculate the saving throw, and push to additional features
  function breathDecider(color, damagetype) {
    if (
      color === "Black" ||
      color === "Blue" ||
      color === "Brass" ||
      color === "Bronze" ||
      color === "Copper"
    ) {
      push_racial_template("breathWeaponLineDex", { damageType: damagetype, dc: 10 + constitutionModifier, damageTypeLower: damagetype.toLowerCase() }, additionalFeatures);
    } else if (color === "Gold" || color === "Red") {
      push_racial_template("breathWeaponConeDex", { damageType: damagetype, dc: 10 + constitutionModifier, damageTypeLower: damagetype.toLowerCase() }, additionalFeatures);
    } else if (color === "Green" || color === "Silver" || color === "White") {
      push_racial_template("breathWeaponConeCon", { damageType: damagetype, dc: 10 + constitutionModifier, damageTypeLower: damagetype.toLowerCase() }, additionalFeatures);
    }
  }

  // Block to determine physical traits - age, height, skin, hair, weight, and eye color
  if (race === "Black Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Ivory Black",
      "Onyx Black",
      "Carbon Black",
      "Pearlescent Black",
      "Black"
    ); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Violet", "Blue", "Red", "Purple"); // eyes

    breathDecider("Black", "Acid");
  } else if (race === "Blue Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Blue", "Azure Blue", "Navy", "Pale Blue", "Royal Blue"); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Violet", "Blue", "Red", "Purple"); // eyes

    breathDecider("Blue", "Lightning");
  } else if (race === "Brass Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Brass",
      "Rusty Brass",
      "Copper & Brass",
      "Fiery Brass",
      "Brass"
    ); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Yellow", "Green", "Red", "Blue"); // eyes

    breathDecider("Brass", "Fire");
  } else if (race === "Bronze Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Bronze",
      "Old Gold",
      "Dark Bronze",
      "Sandy Bronze",
      "Bronze"
    ); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Yellow", "Green", "Red", "Blue"); // eyes

    breathDecider("Bronze", "Lightning");
  } else if (race === "Copper Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Copper",
      "Bronze & Copper",
      "Rusty Copper",
      "Fiery Copper",
      "Copper"
    ); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Yellow", "Green", "Red", "Blue"); // eyes

    breathDecider("Copper", "Acid");
  } else if (race === "Gold Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Golden Yellow",
      "Gold",
      "Golden Rod",
      "Nugget Gold",
      "Gold"
    ); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Yellow", "Green", "Red", "Blue"); // eyes

    breathDecider("Gold", "Fire");
  } else if (race === "Green Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Sea Green", "Forest Green", "Jade", "Emerald", "Green"); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Yellow", "Green", "Red", "Blue"); // eyes

    breathDecider("Green", "Acid");
  } else if (race === "Red Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Scarlet", "Red & Orange", "Blood Red", "Cherry Red", "Red"); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Yellow", "Green", "Red", "Blue"); // eyes

    breathDecider("Red", "Fire");
  } else if (race === "Silver Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Ice Silver",
      "Liquid Silver",
      "Lunar Silver",
      "Silver",
      "Silver"
    ); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Violet", "Blue", "Red", "Purple"); // eyes

    breathDecider("Silver", "Cold");
  } else if (race === "White Dragonborn") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 80); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Snow",
      "Ghost White",
      "White Smoke",
      "Frost White",
      "White"
    ); // skin
    hair_randomizer("", "", "", ""); // hair
    weightRandomizer(constitution, strength, 200, 225, 250, 275, 310, 340); // weight
    eye_randomizer("Violet", "Blue", "Red", "Purple"); // eyes

    breathDecider("White", "Cold");
  } else if (race === "Hill Dwarf") {
    document.getElementById("form5_2").value = getRandomInt(50, 250); // age
    document.getElementById("form1_2").value = getRandomInt(52, 60); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Pale Reddish",
      "Light Brown",
      "Deep Brown",
      "Deep Tan",
      "Tan"
    ); // skin
    hair_randomizer("Gray", "Black", "Brown", "Red"); // hair
    weightRandomizer(constitution, strength, 110, 130, 150, 170, 190, 215); // weight
    eye_randomizer("Black", "Brown", "Green", "Blue"); // eyes
    weaponAdder2(weaponAdder("battleaxe"));
    weaponAdder2(weaponAdder("battleaxe"));
    weaponAdder2(weaponAdder("handaxe"));
    weaponAdder2(weaponAdder("light hammer"));
    weaponAdder2(weaponAdder("warhammer"));
    hp++;
  } else if (race === "Mountain Dwarf") {
    document.getElementById("form5_2").value = getRandomInt(50, 250); // age
    document.getElementById("form1_2").value = getRandomInt(55, 63); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Pale Reddish",
      "Light Brown",
      "Deep Brown",
      "Deep Tan",
      "Tan"
    ); // skin
    hair_randomizer("Gray", "Black", "Brown", "Red"); // hair
    weightRandomizer(constitution, strength, 110, 130, 150, 170, 190, 215); // weight
    eye_randomizer("Black", "Brown", "Green", "Blue"); // eyes
    weaponAdder2(weaponAdder("battleaxe"));
    weaponAdder2(weaponAdder("battleaxe"));
    weaponAdder2(weaponAdder("handaxe"));
    weaponAdder2(weaponAdder("light hammer"));
    weaponAdder2(weaponAdder("warhammer"));
    armorAdder2(armorAdder("light armor"));
    armorAdder2(armorAdder("medium armor"));
  } else if (race === "Human (Calishite)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(64, 73); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Dusky Brown",
      "Brown",
      "Light Brown",
      "Tan",
      "Light Copper"
    ); // skin
    hair_randomizer("Dusky Brown", "Brown", "Light Brown", "Black", "Auburn"); // hair
    weightRandomizer(constitution, strength, 140, 160, 180, 200, 225, 240); // weight
    eye_randomizer("Light Brown", "Dark Brown", "Black", "Brown"); // eyes
  } else if (race === "Human (Chondathan)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(65, 73); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Tawny", "Light Tawny", "Light Tan", "Tan", "Light"); // skin
    hair_randomizer("Blond", "Brown", "Light Brown", "Black", "Dark Brown"); // hair
    weightRandomizer(constitution, strength, 140, 155, 170, 190, 215, 230); // weight
    eye_randomizer("Green", "Hazel", "Dark Brown", "Brown"); // eyes
  } else if (race === "Human (Damaran)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(65, 73); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Tawny", "Fair", "Light Tan", "Tan", "Light"); // skin
    hair_randomizer("Brown", "Brown", "Light Brown", "Black", "Dark Brown"); // hair
    weightRandomizer(constitution, strength, 145, 165, 180, 200, 225, 245); // weight
    eye_randomizer("Dark Brown", "Hazel", "Blue", "Light Brown"); // eyes
  } else if (race === "Human (Illuskan)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(67, 76); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Pale", "Fair", "Light Tan", "Fair", "Light"); // skin
    hair_randomizer(
      "Raven-black",
      "Red",
      "Light Brown",
      "Blond",
      "Raven-black"
    ); // hair
    weightRandomizer(constitution, strength, 150, 165, 185, 205, 230, 250); // weight
    eye_randomizer("Blue", "Steel", "Gray", "Dark Bluish-Gray"); // eyes
  } else if (race === "Human (Mulan)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(66, 75); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Amber", "Dark Tan", "Light Tan", "Amber", "Tan"); // skin
    hair_randomizer("Bald", "Bald", "Dark Brown", "Black", "Bald"); // hair
    weightRandomizer(constitution, strength, 145, 160, 175, 195, 220, 235); // weight
    eye_randomizer("Hazel", "Brown", "Dark Brown", "Dark Hazel"); // eyes
  } else if (race === "Human (Rashemi)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(64, 71); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Dusky", "Dark Tan", "Tan", "Brown", "Dark Amber"); // skin
    hair_randomizer("Black", "Brown", "Dark Brown", "Dark Aurburn", "Black"); // hair
    weightRandomizer(constitution, strength, 155, 170, 185, 205, 230, 250); // weight
    eye_randomizer("Dark Brown", "Brown", "Black", "Dark Hazel"); // eyes
  } else if (race === "Human (Shou)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(64, 73); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Yellowish",
      "Bronze",
      "Copper",
      "Yellowish-Bronze",
      "Light Copper"
    ); // skin
    hair_randomizer("Black", "Brown", "Black", "Black", "Dark Brown"); // hair
    weightRandomizer(constitution, strength, 140, 160, 180, 200, 225, 245); // weight
    eye_randomizer("Dark Auburn", "Dark Brown", "Black", "Brown"); // eyes
  } else if (race === "Human (Tethyrian)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(64, 74); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Dusky", "Fair", "Dark Tan", "Tan", "Dusky"); // skin
    hair_randomizer("Light Brown", "Black", "Blond", "Red", "Dark Brown"); // hair
    weightRandomizer(constitution, strength, 140, 160, 180, 200, 225, 245); // weight
    eye_randomizer("Blue", "Blue", "Green", "Hazel"); // eyes
  } else if (race === "Human (Turami)") {
    document.getElementById("form5_2").value = getRandomInt(19, 55); // age
    document.getElementById("form1_2").value = getRandomInt(66, 76); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Dark Mahogany",
      "Mahogany",
      "Dark Brown",
      "Brown",
      "Dark Amber"
    ); // skin
    hair_randomizer("Black", "Black", "Dark Brown", "Dark Aurburn", "Black"); // hair
    weightRandomizer(constitution, strength, 155, 170, 185, 205, 230, 250); // weight
    eye_randomizer("Dark Brown", "Brown", "Black", "Dark Hazel"); // eyes
  } else if (race === "High Elf") {
    document.getElementById("form5_2").value = getRandomInt(100, 600); // age
    document.getElementById("form1_2").value = getRandomInt(65, 73); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Copper",
      "Bronze",
      "Pale Bluish-White",
      "Bluish-White",
      "Light Copper"
    ); // skin
    hair_randomizer("Green", "Blue", "Turquoise", "Silver-White"); // hair
    weightRandomizer(constitution, strength, 110, 115, 130, 140, 155, 165); // weight
    eye_randomizer("Gold", "Silver", "Black", "Green"); // eyes
  } else if (race === "Wood Elf") {
    document.getElementById("form5_2").value = getRandomInt(100, 600); // age
    document.getElementById("form1_2").value = getRandomInt(65, 73); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Copper",
      "Bronze",
      "Copper-Hazel",
      "Dark Tan",
      "Light Copper"
    ); // skin
    hair_randomizer("Brown", "Black", "Copper", "Blond"); // hair
    weightRandomizer(constitution, strength, 110, 115, 130, 140, 155, 165); // weight
    eye_randomizer("Green", "Brown", "Hazel", "Amber"); // eyes
    weaponAdder2(weaponAdder("longsword"));
    weaponAdder2(weaponAdder("shortsword"));
    weaponAdder2(weaponAdder("shortbow"));
    weaponAdder2(weaponAdder("longbow"));
  } else if (race === "Dark Elf (Drow)") {
    document.getElementById("form5_2").value = getRandomInt(100, 600); // age
    document.getElementById("form1_2").value = getRandomInt(64, 71); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Black", "Onyx", "Dark Gray", "Black", "Dark Silver"); // skin
    hair_randomizer("White", "Light Blond", "Pale Yellow", "White & Yellow"); // hair
    weightRandomizer(constitution, strength, 100, 105, 120, 130, 145, 155); // weight
    eye_randomizer("Lilac", "Silver", "Pink", "Blue"); // eyes
    weaponAdder2(weaponAdder("rapier"));
    weaponAdder2(weaponAdder("shortsword"));
    weaponAdder2(weaponAdder("hand crossbow"));
  } else if (race === "Lightfoot Halfling") {
    document.getElementById("form5_2").value = getRandomInt(20, 100); // age
    document.getElementById("form1_2").value = getRandomInt(32, 41); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Tan", "Light Tan", "Pale & Ruddy", "Light", "Fair"); // skin
    hair_randomizer("Brown", "Sandy Brown", "Dark Blond", "Auburn"); // hair
    weightRandomizerSmall(constitution, strength, 35, 39, 42, 44, 47, 50); // weight
    eye_randomizer("Brown", "Hazel", "Green", "Light Brown"); // eyes
    size = "small";
  } else if (race === "Stout Halfling") {
    document.getElementById("form5_2").value = getRandomInt(20, 100); // age
    document.getElementById("form1_2").value = getRandomInt(34, 43); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Pale",
      "Light Tan",
      "Pale & Ruddy",
      "Light",
      "Fair & Ruddy"
    ); // skin
    hair_randomizer("Brown", "Sandy Brown", "Dark Brown", "Auburn"); // hair
    size = "small";
    weightRandomizerSmall(constitution, strength, 37, 41, 44, 46, 49, 52); // weight
    eye_randomizer("Brown", "Hazel", "Green", "Light Brown"); // eyes
  } else if (race === "Forest Gnome") {
    document.getElementById("form5_2").value = getRandomInt(40, 250); // age
    document.getElementById("form1_2").value = getRandomInt(34, 43); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Tan", "Light Tan", "Brown", "Dark Tan", "Light Brown"); // skin
    hair_randomizer("Blond", "Sandy Brown", "Dark Blond", "Light Brown"); // hair
    weightRandomizerSmall(constitution, strength, 35, 39, 42, 44, 47, 50); // weight
    eye_randomizer("Icy Blue", "Navy", "Pale Blue", "Bright Blue"); // eyes
    size = "small";
  } else if (race === "Rock Gnome") {
    document.getElementById("form5_2").value = getRandomInt(40, 250); // age
    document.getElementById("form1_2").value = getRandomInt(35, 45); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Tan", "Light Tan", "Brown", "Dark Tan", "Light Brown"); // skin
    hair_randomizer("Blond", "Sandy Brown", "Dark Blond", "Light Brown"); // hair
    weightRandomizerSmall(constitution, strength, 37, 41, 44, 46, 49, 52); // weight
    eye_randomizer("Icy Blue", "Navy", "Pale Blue", "Bright Blue"); // eyes
    size = "small";
  } else if (race === "Air Genasi") {
    document.getElementById("form5_2").value = getRandomInt(20, 120); // age
    document.getElementById("form1_2").value = getRandomInt(64, 75); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Pale Blue", "Sky Gray", "Cloud White", "Light Tan", "Pale"); // skin
    hair_randomizer("Silver", "White", "Pale Blue", "Ash"); // hair
    weightRandomizer(constitution, strength, 120, 135, 150, 170, 190, 210); // weight
    eye_randomizer("Blue", "Gray", "Silver", "White"); // eyes
  } else if (race === "Earth Genasi") {
    document.getElementById("form5_2").value = getRandomInt(20, 120); // age
    document.getElementById("form1_2").value = getRandomInt(63, 76); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Sandy Tan", "Bronze", "Granite Gray", "Deep Brown", "Ashen"); // skin
    hair_randomizer("Black", "Dark Brown", "Stone Gray", "Sandy Brown"); // hair
    weightRandomizer(constitution, strength, 140, 160, 185, 210, 235, 260); // weight
    eye_randomizer("Brown", "Gray", "Amber", "Black"); // eyes
  } else if (race === "Fire Genasi") {
    document.getElementById("form5_2").value = getRandomInt(20, 120); // age
    document.getElementById("form1_2").value = getRandomInt(64, 75); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Copper", "Bronze", "Dark Red", "Smoky Gray", "Ember"); // skin
    hair_randomizer("Red", "Orange", "Black", "Dark Brown"); // hair
    weightRandomizer(constitution, strength, 125, 145, 165, 190, 210, 230); // weight
    eye_randomizer("Red", "Orange", "Gold", "Black"); // eyes
  } else if (race === "Water Genasi") {
    document.getElementById("form5_2").value = getRandomInt(20, 120); // age
    document.getElementById("form1_2").value = getRandomInt(63, 75); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Sea Green", "Blue Gray", "Teal", "Pale Blue", "Azure"); // skin
    hair_randomizer("Blue", "Green", "Black", "White"); // hair
    weightRandomizer(constitution, strength, 120, 140, 160, 180, 205, 225); // weight
    eye_randomizer("Blue", "Green", "Aqua", "Gray"); // eyes
  } else if (race === "Half-Elf") {
    document.getElementById("form5_2").value = getRandomInt(20, 120); // age
    document.getElementById("form1_2").value = getRandomInt(65, 74); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer("Copper", "Fair", "Pale", "Dark Tan", "Light Copper"); // skin
    hair_randomizer(
      "Brownish Green",
      "Bluish Black",
      "Reddish White",
      "Silvery Blond"
    ); // hair
    weightRandomizer(constitution, strength, 120, 130, 145, 165, 180, 205); // weight
    eye_randomizer("Gold", "Pink", "Lilac", "Green"); // eyes
  } else if (race === "Half-Orc") {
    document.getElementById("form5_2").value = getRandomInt(15, 40); // age
    document.getElementById("form1_2").value = getRandomInt(72, 85); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Grayish",
      "Grayish Green",
      "Gray",
      "Tannish Gray",
      "Grayish"
    ); // skin
    hair_randomizer("Light Brown", "Black", "Auburn", "Dark Brown"); // hair
    weightRandomizer(constitution, strength, 170, 190, 210, 230, 250, 265); // weight
    eye_randomizer("Green", "Blue", "Brown", "Black"); // eyes
  } else if (race === "Tiefling") {
    document.getElementById("form5_2").value = getRandomInt(20, 55); // age
    document.getElementById("form1_2").value = getRandomInt(65, 74); // height
    document.getElementById("form1_2").value =
      Math.floor(document.getElementById("form1_2").value / 12) +
      "'" +
      (document.getElementById("form1_2").value % 12); //height converter
    skinRandomizer(
      "Brick Red",
      "Reddish Tan",
      "Maroon",
      "Blood Red",
      "Tawny Red"
    ); // skin
    hair_randomizer("Dark Purple", "Black", "Dark Red", "Dark Blue"); // hair
    weightRandomizer(constitution, strength, 140, 160, 180, 200, 225, 245); // weight
    eye_randomizer("White", "Black", "Red", "Silver"); // eyes
  }

  // Function to determine a random con for the charlatan background
  function random_con() {
    random = Math.floor(Math.random() * 4);
    if (random === 0) {
      return "Ten stoppered bottles filled with colored liquid";
    } else if (random === 1) {
      return "Set of weighted dice";
    } else if (random === 2) {
      return "Deck of marked cards";
    } else if (random === 3) {
      return "Signet ring of an imaginary duke";
    }
  }

  // Function to determine a random gaming set
  function random_gaming_set_capitalize() {
    random = Math.floor(Math.random() * 4);
    if (random === 0) {
      return "Dice";
    } else if (random === 1) {
      return "Dragonchess";
    } else if (random === 2) {
      return "Playing cards";
    } else if (random === 3) {
      return "Three-dragon ante";
    }
  }

  // Function to determine a random trinket
  function random_trinket() {
    random = Math.floor(Math.random() * 20);
    if (random === 0) {
      return "Piece of crystal that faintly glows in the moonlight";
    } else if (random === 1) {
      return "Gold coin minted in an unknown land";
    } else if (random === 2) {
      return "Dragon's bony talon hanging from a plain leather necklace";
    } else if (random === 3) {
      return "Tiny silver icon of a raven";
    } else if (random === 4) {
      return "Old key";
    } else if (random === 5) {
      return "Silver skull the size of a coin";
    } else if (random === 6) {
      return "Set of bone pipes";
    } else if (random === 7) {
      return "Ancient arrow of elven design";
    } else if (random === 8) {
      return "Iron holy symbol devoted to an unknown God";
    } else if (random === 9) {
      return "Invitation to a party where a murder happened";
    } else if (random === 10) {
      return "Glass orb filled with moving smoke";
    } else if (random === 11) {
      return "Deed for a parcel of land in a realm unknown to you";
    } else if (random === 12) {
      return "Old chess piece made from unbreakable glass";
    } else if (random === 13) {
      return "Small wooden statuette of a smug halfling";
    } else if (random === 14) {
      return "Brass orb etched with strange runes";
    } else if (random === 15) {
      return "Shard of obsidian that always feels warm to the touch";
    } else if (random === 16) {
      return "Rectangular metal device with two tiny metal cups on one end that throws sparks when wet";
    } else if (random === 17) {
      return "Gemstone that looks like a lump of coal when examined by anyone but you";
    } else if (random === 18) {
      return "Whistle made from gold-colored wood";
    } else if (random === 19) {
      return "Indecipherable treasure map";
    }
  }

  // Function to determine a random favor from an admirer for entertainer background
  function random_favor_from_admirer() {
    random = Math.floor(Math.random() * 3);
    if (random === 0) {
      return "Lover letter from an admirer";
    } else if (random === 1) {
      return "Lock of hair from an admirer";
    } else if (random === 2) {
      return random_trinket() + " from an admirer";
    }
  }

  // Function to determine a random artisan tool
  function random_artisan_tool() {
    random = Math.floor(Math.random() * 17);
    if (random === 0) {
      return "Alchemist's supplies";
    } else if (random === 1) {
      return "Brewer's supplies";
    } else if (random === 2) {
      return "Calligrapher's supplies";
    } else if (random === 3) {
      return "Carpenter's tools";
    } else if (random === 4) {
      return "Cartographer's tools";
    } else if (random === 5) {
      return "Cobbler's tools";
    } else if (random === 6) {
      return "Cook's utensils";
    } else if (random === 7) {
      return "Glassblower's tools";
    } else if (random === 8) {
      return "Jeweler's tools";
    } else if (random === 9) {
      return "Leatherworker's tools";
    } else if (random === 10) {
      return "Mason's tools";
    } else if (random === 11) {
      return "Painter's supplies";
    } else if (random === 12) {
      return "Potter's tools";
    } else if (random === 13) {
      return "Smith's tools";
    } else if (random === 14) {
      return "Tinker's tools";
    } else if (random === 15) {
      return "Weaver's tools";
    } else if (random === 16) {
      return "Woodcarver's tools";
    }
  }

  // Function to determine a random gaming set for soldier background
  function random_gaming_set_soldier() {
    random = Math.floor(Math.random() * 2);
    if (random === 0) {
      return "Dice";
    } else if (random === 1) {
      return "Playing Cards";
    }
  }

  // Function to determine a random trophy
  function random_trophy() {
    random = Math.floor(Math.random() * 4);
    if (random === 0) {
      return "Dagger from fallen enemy";
    } else if (random === 1) {
      return "Broken blade from fallen enemy";
    } else if (random === 2) {
      return "Piece of banner from fallen enemy";
    } else if (random === 3) {
      return random_trinket() + " from fallen enemy";
    }
  }

  // Function to determine a random flashy weapon for the gladiator background
  function random_gladiator_weapon() {
    random = Math.floor(Math.random() * 4);
    if (random === 0) {
      if (weaponAdder("trident") !== undefined) {
        weaponAdder2(weaponAdder("trident"));
        equipment.push("Trident");
      } else {
        return "Trident already added";
      }
    } else if (random === 1) {
      if (weaponAdder("net") !== undefined) {
        weaponAdder2(weaponAdder("net"));
        equipment.push("Net");
      } else {
        return "Net already added";
      }
    } else if (random === 2) {
      if (weaponAdder("sling") !== undefined) {
        weaponAdder2(weaponAdder("sling"));
        equipment.push("Sling");
      } else {
        return "Sling already added";
      }
    } else if (random === 3) {
      if (weaponAdder("whip") !== undefined) {
        weaponAdder2(weaponAdder("whip"));
        equipment.push("Whip");
      } else {
        return "Whip already added";
      }
    }
  }

  // Function to check random_gladiator_weapon()
  function random_gladiator_weapon_checker(variable) {
    if (variable === "Trident already added") {
      equipment.push("Trident");
    } else if (variable === "Net already added") {
      equipment.push("Net");
    } else if (variable === "Sling already added") {
      equipment.push("Sling");
    } else if (variable === "Whip already added") {
      equipment.push("Whip");
    } else {
    }
  }

  // Function to determine a random animal trophy for the outlander background
  function random_animal_trophy() {
    random = Math.floor(Math.random() * 8);
    if (random === 0) {
      return "Wolf fang trophy";
    } else if (random === 1) {
      return "Boar tusk trophy";
    } else if (random === 2) {
      return "Bear claw trophy";
    } else if (random === 3) {
      return "Eagle feather trophy";
    } else if (random === 4) {
      return "Small dragon tooth trophy";
    } else if (random === 5) {
      return "Bearskin cloak trophy";
    } else if (random === 6) {
      return "Wolf pelt trophy";
    } else if (random === 7) {
      return "Lion tooth necklace trophy";
    }
  }

  // Block that determines what equipment/languages/proficiencies/features you get for your background, and adds writing prompts to pg. 2
  if (newBackground1 === "Acolyte") {
    firstLanguage = random_language();
    firstLanguage = right_language();
    profsAndLangs.languages.push(firstLanguage);
    secondlanguage = random_language();
    secondlanguage = right_language();
    profsAndLangs.languages.push(secondlanguage);
    addClick(13);
    statChecker(wisdomModifier + proficiencyBonus, "form35_1");
    addClick(20);
    statChecker(intelligenceModifier + proficiencyBonus, "form33_1");
    equipment.push("A holy symbol");
    equipment.push("Prayer Book");
    equipment.push("5 sticks of incense");
    equipment.push("Vestments");
    equipment.push("Set of common clothes");
    equipment.push("Belt Pouch");
    gold += 15;
    push_background_feature("acolyte");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat caused you to become an acolyte?\rWhat deity do you serve?\rWhere was your temple/monastery?\rWhy did you learn those languages?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from acolyte to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Charlatan") {
    toolAdder2(toolAdder("disguise kit"));
    toolAdder2(toolAdder("forgery kit"));
    addClick(17);
    statChecker(charismaModifier + proficiencyBonus, "form36_1");
    addClick(4);
    statChecker(dexterityModifier + proficiencyBonus, "form46_1");
    equipment.push("Disguise kit");
    equipment.push(random_con());
    equipment.push("Set of fine clothes");
    equipment.push("Belt Pouch");
    gold += 15;
    push_background_feature("charlatan");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat caused you to become a charlatan?\rWhat is your choice ploy?\rWhat was your biggest trick at?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from charlatan to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?\r" +
      "Are you still duping people, if not, why the change of heart?";
  } else if (newBackground1 === "Criminal") {
    toolAdder2(toolAdder("thieves' tools"));
    toolAdder2(toolAdder(random_gaming_set_capitalize().toLowerCase()));
    addClick(17);
    statChecker(charismaModifier + proficiencyBonus, "form36_1");
    addClick(23);
    statChecker(dexterityModifier + proficiencyBonus, "form32_1");
    equipment.push("Crowbar");
    equipment.push("Set of dark common clothes with a hood");
    equipment.push("Belt Pouch");
    gold += 15;
    push_background_feature("criminal");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat caused you to become a criminal?\rWhat kind of criminal were you?\rDid you do anything terrible?\rWho is your criminal contact?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from criminal to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?\r" +
      "Are you still breaking the law, if not, why the change of heart?";
  } else if (newBackground1 === "Entertainer") {
    musicalinstrument = randomMusicalInstrument();
    toolAdder2(toolAdder(musicalinstrument.toLowerCase()));
    toolAdder2(toolAdder("disguise kit"));
    addClick(19);
    statChecker(dexterityModifier + proficiencyBonus, "form38_1");
    addClick(16);
    statChecker(charismaModifier + proficiencyBonus, "form34_1");
    equipment.push(musicalinstrument);
    equipment.push("Costume");
    document.getElementById("form14_2").value = random_favor_from_admirer();
    equipment.push("Belt Pouch");
    gold += 15;
    push_background_feature("entertainer");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat caused you to become an entertainer?\rHow did you entertain?\rDo you still have any contacts or people you know from performing?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from entertainer to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Folk Hero") {
    artisantool = random_artisan_tool();
    toolAdder2(toolAdder(artisantool.toLowerCase()));
    toolAdder2(toolAdder("land vehicles"));
    addClick(8);
    statChecker(wisdomModifier + proficiencyBonus, "form50_1");
    addClick(12);
    statChecker(wisdomModifier + proficiencyBonus, "form47_1");
    equipment.push(artisantool);
    equipment.push("Shovel");
    equipment.push("Iron pot");
    equipment.push("Set of common clothes");
    equipment.push("Belt Pouch");
    gold += 10;
    push_background_feature("folkHero");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat made you famous to your people?\rWhy did you leave them?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from folk hero to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Gladiator") {
    gladiatorWeapon = random_gladiator_weapon();
    random_gladiator_weapon_checker(gladiatorWeapon);
    toolAdder2(toolAdder("disguise kit"));
    addClick(19);
    statChecker(dexterityModifier + proficiencyBonus, "form38_1");
    addClick(16);
    statChecker(charismaModifier + proficiencyBonus, "form34_1");
    equipment.push("Costume");
    equipment.push("Belt Pouch");
    gold += 15;
    push_background_feature("gladiator");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhy did you become a gladiator?\rWas it slavery?\rWas it money?\rWas it family?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from gladiator to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Guild Artisan") {
    firstLanguage = random_language();
    firstLanguage = right_language();
    profsAndLangs.languages.push(firstLanguage);
    artisantool = random_artisan_tool();
    toolAdder2(toolAdder(artisantool.toLowerCase()));
    addClick(13);
    statChecker(wisdomModifier + proficiencyBonus, "form35_1");
    addClick(1);
    statChecker(charismaModifier + proficiencyBonus, "form45_1");
    equipment.push(artisantool);
    equipment.push("Guild introduction letter");
    equipment.push("Set of traveler's clothes");
    equipment.push("Belt Pouch");
    gold += 15;
    push_background_feature("guildMembership");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhy did you become an artisan?\rWhy did you choose your artistry?\rWhat's your guilds name?\rWas it money?\rWas it passion?\rWas it the family business?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from guild artisan to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Guild Merchant") {
    firstLanguage = random_language();
    firstLanguage = right_language();
    profsAndLangs.languages.push(firstLanguage);
    secondlanguage = random_language();
    secondlanguage = right_language();
    profsAndLangs.languages.push(secondlanguage);
    addClick(13);
    statChecker(wisdomModifier + proficiencyBonus, "form35_1");
    addClick(1);
    statChecker(charismaModifier + proficiencyBonus, "form45_1");
    equipment.push("Guild introduction letter");
    equipment.push("Set of traveler's clothes");
    equipment.push("Belt Pouch");
    equipment.push("Mule");
    equipment.push("Cart");
    gold += 15;
    push_background_feature("guildMembership");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhy did you become a merchant?\rWhy did you choose your artistry?\rWhat's your guilds name?\rWas it money?\rWas it passion for trade or meeting new people?\rWas it the family business?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from guild merchant to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Hermit") {
    firstLanguage = random_language();
    firstLanguage = right_language();
    profsAndLangs.languages.push(firstLanguage);
    toolAdder2(toolAdder("herbalism kit"));
    addClick(5);
    statChecker(wisdomModifier + proficiencyBonus, "form53_1");
    addClick(20);
    statChecker(intelligenceModifier + proficiencyBonus, "form33_1");
    equipment.push("Scroll case stuffed full of notes from your studies");
    equipment.push("Winter blanket");
    equipment.push("Set of common clothes");
    equipment.push("Herbalism kit");
    gold += 5;
    push_background_feature("hermit");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhere were you secluded at?\rDid you travel a lot?\rWhat's your big discovery? Talk it over with your DM as well.\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from hermit to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Knight") {
    firstLanguage = random_language();
    firstLanguage = right_language();
    profsAndLangs.languages.push(firstLanguage);
    toolAdder2(toolAdder(random_gaming_set_capitalize().toLowerCase()));
    addClick(9);
    statChecker(intelligenceModifier + proficiencyBonus, "form48_1");
    addClick(1);
    statChecker(charismaModifier + proficiencyBonus, "form45_1");
    bonds.splice(0, 1);
    bonds.push("I have an emblem of chivalry and chastity from a noble lady.");
    equipment.push("Emblem of chivalry");
    equipment.push("Signet ring");
    equipment.push("Scroll of pedigree");
    equipment.push("Set of fine clothes");
    equipment.push("Purse");
    gold += 25;
    push_background_feature("knight");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWho is your family?\rAre there any famous persons in it, or is your family famous for something in particular?\rWho is the woman you recieved the emblem of chivalry from?.\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from knight to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Noble") {
    firstLanguage = random_language();
    firstLanguage = right_language();
    profsAndLangs.languages.push(firstLanguage);
    toolAdder2(toolAdder(random_gaming_set_capitalize().toLowerCase()));
    addClick(9);
    statChecker(intelligenceModifier + proficiencyBonus, "form48_1");
    addClick(1);
    statChecker(charismaModifier + proficiencyBonus, "form45_1");
    equipment.push("Signet ring");
    equipment.push("Scroll of pedigree");
    equipment.push("Set of fine clothes");
    equipment.push("Purse");
    gold += 25;
    push_background_feature("noble");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWho is your family?\rAre there any famous persons in it, or is your family famous for something in particular?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from noble to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Outlander") {
    musicalinstrument = randomMusicalInstrument();
    toolAdder2(toolAdder(musicalinstrument.toLowerCase()));
    addClick(2);
    statChecker(strengthModifier + proficiencyBonus, "form49_1");
    addClick(12);
    statChecker(wisdomModifier + proficiencyBonus, "form47_1");
    equipment.push("Staff");
    equipment.push("Hunting Trap");
    equipment.push(random_animal_trophy());
    equipment.push("Set of traveler's clothes");
    equipment.push("Belt Pouch");
    gold += 10;
    push_background_feature("outlander");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhere were you at?\rDid you travel a lot?\rWhat's the story behind your animal trophy?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from outlander to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Pirate") {
    toolAdder2(toolAdder("navigator's tools"));
    toolAdder2(toolAdder("water vehicles"));
    addClick(2);
    statChecker(strengthModifier + proficiencyBonus, "form49_1");
    addClick(7);
    statChecker(wisdomModifier + proficiencyBonus, "form43_1");
    equipment.push("Club");
    equipment.push("50 feet of silk rope");
    document.getElementById("form14_2").value = random_trinket();
    equipment.push("Set of common clothes");
    equipment.push("Belt Pouch");
    gold += 10;
    push_background_feature("pirate");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rHow did you become a pirate?\rDid you have a seaport that was your home?\rDo you still keep in contact with your shipmates?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from pirate to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?\r" +
      "Why aren't you a pirate still?";
  } else if (newBackground1 === "Sage") {
    firstLanguage = random_language();
    firstLanguage = right_language();
    profsAndLangs.languages.push(firstLanguage);
    secondlanguage = random_language();
    secondlanguage = right_language();
    profsAndLangs.languages.push(secondlanguage);
    addClick(21);
    statChecker(intelligenceModifier + proficiencyBonus, "form40_1");
    addClick(9);
    statChecker(intelligenceModifier + proficiencyBonus, "form48_1");
    equipment.push("Bottle of black ink");
    equipment.push("Quill");
    equipment.push("Small knife");
    equipment.push("Letter from dead colleague");
    equipment.push("Set of common clothes");
    equipment.push("Belt pouch");
    gold += 10;
    push_background_feature("sage");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat were you spending all that time studying?\rWhat does the letter from your dead colleague say?\rWhy did you learn those languages?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from sage to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?";
  } else if (newBackground1 === "Sailor") {
    toolAdder2(toolAdder("navigator's tools"));
    toolAdder2(toolAdder("water vehicles"));
    addClick(2);
    statChecker(strengthModifier + proficiencyBonus, "form49_1");
    addClick(7);
    statChecker(wisdomModifier + proficiencyBonus, "form43_1");
    equipment.push("Club");
    equipment.push("50 feet of silk rope");
    document.getElementById("form14_2").value = random_trinket();
    equipment.push("Set of common clothes");
    equipment.push("Belt Pouch");
    gold += 10;
    push_background_feature("sailor");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rHow did you become a sailor?\rDid you have a seaport that was your home?\rDo you still keep in contact with your shipmates?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from sailor to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?\r";
  } else if (newBackground1 === "Soldier") {
    soldierGamingSet = random_gaming_set_soldier();
    toolAdder2(toolAdder(soldierGamingSet.toLowerCase()));
    toolAdder2(toolAdder("land vehicles"));
    addClick(2);
    statChecker(strengthModifier + proficiencyBonus, "form49_1");
    addClick(24);
    statChecker(charismaModifier + proficiencyBonus, "form44_1");
    equipment.push("Insignia of rank");
    document.getElementById("form14_2").value = random_trophy();
    if (soldierGamingSet === "Dice") {
      equipment.push("Bone " + soldierGamingSet);
    } else {
      equipment.push(soldierGamingSet);
    }
    equipment.push("Set of common clothes");
    equipment.push("Belt Pouch");
    gold += 10;
    push_background_feature("soldier");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rHow did you become a soldier?\rWhat rank were you?\rDo you still keep in contact with any of your brothers and sisters in arms?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from soldier to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?\r";
  } else if (newBackground1 === "Spy") {
    toolAdder2(toolAdder("thieves' tools"));
    toolAdder2(toolAdder(random_gaming_set_capitalize().toLowerCase()));
    addClick(17);
    statChecker(charismaModifier + proficiencyBonus, "form36_1");
    addClick(23);
    statChecker(dexterityModifier + proficiencyBonus, "form32_1");
    equipment.push("Crowbar");
    equipment.push("Set of dark common clothes with a hood");
    equipment.push("Belt Pouch");
    gold += 15;
    push_background_feature("spy");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat caused you to become a spy?\rDid you do anything terrible?\rWho is your spy contact?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from spy to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?\r" +
      "Who did you work for when you were a spy?";
  } else if (newBackground1 === "Street Urchin") {
    toolAdder2(toolAdder("disguise kit"));
    toolAdder2(toolAdder("thieves' tools"));
    addClick(4);
    statChecker(dexterityModifier + proficiencyBonus, "form46_1");
    addClick(23);
    statChecker(dexterityModifier + proficiencyBonus, "form32_1");
    equipment.push("Small knife");
    equipment.push("Map of hometown");
    equipment.push("Pet mouse");
    document.getElementById("form14_2").value =
      random_trinket() + " from parents";
    equipment.push("Set of common clothes");
    equipment.push("Belt Pouch");
    gold += 10;
    push_background_feature("streetUrchin");
    document.getElementById("form15_2").value =
      "What made you start adventuring?\rWhat were the circumstances of your birth?\rWhat caused you to become an Street Urchin?\rDid someone wrong you?\rAre you an orphan?\rDid your family's jobs fall through?\rWhy are you a " +
      className.toLowerCase() +
      "?\r" +
      "How did you go from Street Urchin to " +
      className.toLowerCase() +
      "?\r" +
      "What does being a " +
      race +
      " mean to you?\r";
  }
  const mechanicalBackgroundNames = new Set([
    "Acolyte",
    "Charlatan",
    "Criminal",
    "Entertainer",
    "Folk Hero",
    "Gladiator",
    "Guild Artisan",
    "Guild Merchant",
    "Hermit",
    "Knight",
    "Noble",
    "Outlander",
    "Pirate",
    "Sage",
    "Sailor",
    "Soldier",
    "Spy",
    "Street Urchin",
  ]);
  const canonicalBackgroundName = newBackground1;
  if (!mechanicalBackgroundNames.has(canonicalBackgroundName)) {
    const fallbackFeatureKey = resolve_background_feature_key(canonicalBackgroundName);
    if (fallbackFeatureKey !== "") {
      push_background_feature(fallbackFeatureKey);
    } else {
      features.push("[Missing background feature: " + canonicalBackgroundName + "]");
    }
    document.getElementById("form15_2").value =
      "What made you start adventuring?\r" +
      "What were the circumstances of your birth?\r" +
      "How did your " + canonicalBackgroundName.toLowerCase() + " background shape you?\r" +
      "Why are you a " + className.toLowerCase() + "?\r" +
      "How did you go from " + canonicalBackgroundName.toLowerCase() + " to " + className.toLowerCase() + "?\r" +
      "What does being a " + race + " mean to you?";
  }
  // Block to give a Half-Elf two random skills based on the most useful
  if (race === "Half-Elf") {
    skill_adder();
    skill_adder();
  }

  // Function to determine what proficiencies a character gets based on their class and their proficiencies they already have
  function class_proficiencies() {
    if (className === "Barbarian") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 6);
        if (
          random === 0 &&
          document.getElementById("form7_1").checked === undefined
        ) {
          addClick(7);
          statChecker(wisdomModifier + proficiencyBonus, "form43_1"); // perception
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form2_1").checked === undefined
        ) {
          addClick(2);
          statChecker(strengthModifier + proficiencyBonus, "form49_1"); // athletics
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form12_1").checked === undefined
        ) {
          addClick(12);
          statChecker(wisdomModifier + proficiencyBonus, "form47_1"); // survival
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form24_1").checked === undefined
        ) {
          addClick(24);
          statChecker(charismaModifier + proficiencyBonus, "form44_1"); // intimidation
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form8_1").checked === undefined
        ) {
          addClick(8);
          statChecker(wisdomModifier + proficiencyBonus, "form50_1"); // animal handling
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form11_1").checked === undefined
        ) {
          addClick(11);
          statChecker(intelligenceModifier + proficiencyBonus, "form37_1"); // nature
          classCounter++;
        }
      }
    } else if (className === "Fighter") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 8);
        if (
          random === 0 &&
          document.getElementById("form7_1").checked === undefined
        ) {
          addClick(7);
          statChecker(wisdomModifier + proficiencyBonus, "form43_1"); // perception
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form2_1").checked === undefined
        ) {
          addClick(2);
          statChecker(strengthModifier + proficiencyBonus, "form49_1"); // athletics
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form12_1").checked === undefined
        ) {
          addClick(12);
          statChecker(wisdomModifier + proficiencyBonus, "form47_1"); // survival
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form24_1").checked === undefined
        ) {
          addClick(24);
          statChecker(charismaModifier + proficiencyBonus, "form44_1"); // intimidation
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form9_1").checked === undefined
        ) {
          addClick(9);
          statChecker(intelligenceModifier + proficiencyBonus, "form48_1"); // history
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form8_1").checked === undefined
        ) {
          addClick(8);
          statChecker(wisdomModifier + proficiencyBonus, "form50_1"); // animal handling
          classCounter++;
        } else if (
          random === 6 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 7 &&
          document.getElementById("form19_1").checked === undefined
        ) {
          addClick(19);
          statChecker(dexterityModifier + proficiencyBonus, "form38_1"); // acrobatics
          classCounter++;
        }
      }
    } else if (className === "Bard") {
      for (i = 0; i < 2; i++) {
        skill_adder();
      }
    } else if (className === "Cleric") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 5);
        if (
          random === 0 &&
          document.getElementById("form5_1").checked === undefined
        ) {
          addClick(5);
          statChecker(wisdomModifier + proficiencyBonus, "form53_1"); // medicine
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form9_1").checked === undefined
        ) {
          addClick(9);
          statChecker(intelligenceModifier + proficiencyBonus, "form48_1"); // history
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form20_1").checked === undefined
        ) {
          addClick(20);
          statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form1_1").checked === undefined
        ) {
          addClick(1);
          statChecker(charismaModifier + proficiencyBonus, "form45_1"); // persuasion
          classCounter++;
        }
      }
    } else if (className === "Sorcerer") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 6);
        if (
          random === 0 &&
          document.getElementById("form21_1").checked === undefined
        ) {
          addClick(21);
          statChecker(intelligenceModifier + proficiencyBonus, "form40_1"); // arcana
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form24_1").checked === undefined
        ) {
          addClick(24);
          statChecker(charismaModifier + proficiencyBonus, "form44_1"); // intimidation
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form20_1").checked === undefined
        ) {
          addClick(20);
          statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form1_1").checked === undefined
        ) {
          addClick(1);
          statChecker(charismaModifier + proficiencyBonus, "form45_1"); // persuasion
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form17_1").checked === undefined
        ) {
          addClick(17);
          statChecker(charismaModifier + proficiencyBonus, "form36_1"); // deception
          classCounter++;
        }
      }
    } else if (className === "Wizard") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 6);
        if (
          random === 0 &&
          document.getElementById("form21_1").checked === undefined
        ) {
          addClick(21);
          statChecker(intelligenceModifier + proficiencyBonus, "form40_1"); // arcana
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form14_1").checked === undefined
        ) {
          addClick(14);
          statChecker(intelligenceModifier + proficiencyBonus, "form31_1"); // investigation
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form20_1").checked === undefined
        ) {
          addClick(20);
          statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form1_1").checked === undefined
        ) {
          addClick(1);
          statChecker(charismaModifier + proficiencyBonus, "form45_1"); // persuasion
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form5_1").checked === undefined
        ) {
          addClick(5);
          statChecker(wisdomModifier + proficiencyBonus, "form53_1"); // medicine
          classCounter++;
        }
      }
    } else if (className === "Druid") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 8);
        if (
          random === 0 &&
          document.getElementById("form21_1").checked === undefined
        ) {
          addClick(21);
          statChecker(intelligenceModifier + proficiencyBonus, "form40_1"); // arcana
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form14_1").checked === undefined
        ) {
          addClick(14);
          statChecker(intelligenceModifier + proficiencyBonus, "form31_1"); // investigation
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form20_1").checked === undefined
        ) {
          addClick(20);
          statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form7_1").checked === undefined
        ) {
          addClick(7);
          statChecker(wisdomModifier + proficiencyBonus, "form43_1"); // perception
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form5_1").checked === undefined
        ) {
          addClick(5);
          statChecker(wisdomModifier + proficiencyBonus, "form53_1"); // medicine
          classCounter++;
        } else if (
          random === 6 &&
          document.getElementById("form11_1").checked === undefined
        ) {
          addClick(11);
          statChecker(intelligenceModifier + proficiencyBonus, "form37_1"); // nature
          classCounter++;
        } else if (
          random === 7 &&
          document.getElementById("form12_1").checked === undefined
        ) {
          addClick(12);
          statChecker(wisdomModifier + proficiencyBonus, "form47_1"); // survival
          classCounter++;
        }
      }
    } else if (className === "Rogue") {
      while (classCounter < 4) {
        random = Math.floor(Math.random() * 11);
        if (
          random === 0 &&
          document.getElementById("form7_1").checked === undefined
        ) {
          addClick(7);
          statChecker(wisdomModifier + proficiencyBonus, "form43_1"); // perception
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form23_1").checked === undefined
        ) {
          addClick(23);
          statChecker(dexterityModifier + proficiencyBonus, "form32_1"); // stealth
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form2_1").checked === undefined
        ) {
          addClick(2);
          statChecker(strengthModifier + proficiencyBonus, "form49_1"); // athletics
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form19_1").checked === undefined
        ) {
          addClick(19);
          statChecker(dexterityModifier + proficiencyBonus, "form38_1"); // acrobatics
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form17_1").checked === undefined
        ) {
          addClick(17);
          statChecker(charismaModifier + proficiencyBonus, "form36_1"); // deception
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form4_1").checked === undefined
        ) {
          addClick(4);
          statChecker(dexterityModifier + proficiencyBonus, "form46_1"); // sleight of hand
          classCounter++;
        } else if (
          random === 6 &&
          document.getElementById("form14_1").checked === undefined
        ) {
          addClick(14);
          statChecker(intelligenceModifier + proficiencyBonus, "form31_1"); // investigation
          classCounter++;
        } else if (
          random === 7 &&
          document.getElementById("form1_1").checked === undefined
        ) {
          addClick(1);
          statChecker(charismaModifier + proficiencyBonus, "form45_1"); // persuasion
          classCounter++;
        } else if (
          random === 8 &&
          document.getElementById("form16_1").checked === undefined
        ) {
          addClick(16);
          statChecker(charismaModifier + proficiencyBonus, "form34_1"); // performance
          classCounter++;
        } else if (
          random === 9 &&
          document.getElementById("form12_1").checked === undefined
        ) {
          addClick(12);
          statChecker(wisdomModifier + proficiencyBonus, "form47_1"); // survival
          classCounter++;
        } else if (
          random === 10 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        }
      }
    } else if (className === "Warlock") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 7);
        if (
          random === 0 &&
          document.getElementById("form21_1").checked === undefined
        ) {
          addClick(21);
          statChecker(intelligenceModifier + proficiencyBonus, "form40_1"); // arcana
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form24_1").checked === undefined
        ) {
          addClick(24);
          statChecker(charismaModifier + proficiencyBonus, "form44_1"); // intimidation
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form20_1").checked === undefined
        ) {
          addClick(20);
          statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form11_1").checked === undefined
        ) {
          addClick(11);
          statChecker(intelligenceModifier + proficiencyBonus, "form37_1"); // nature
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form17_1").checked === undefined
        ) {
          addClick(17);
          statChecker(charismaModifier + proficiencyBonus, "form36_1"); // deception
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form14_1").checked === undefined
        ) {
          addClick(14);
          statChecker(intelligenceModifier + proficiencyBonus, "form31_1"); // investigation
          classCounter++;
        } else if (
          random === 6 &&
          document.getElementById("form9_1").checked === undefined
        ) {
          addClick(9);
          statChecker(intelligenceModifier + proficiencyBonus, "form48_1"); // history
          classCounter++;
        }
      }
    } else if (className === "Ranger") {
      while (classCounter < 3) {
        random = Math.floor(Math.random() * 8);
        if (
          random === 0 &&
          document.getElementById("form7_1").checked === undefined
        ) {
          addClick(7);
          statChecker(wisdomModifier + proficiencyBonus, "form43_1"); // perception
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form2_1").checked === undefined
        ) {
          addClick(2);
          statChecker(strengthModifier + proficiencyBonus, "form49_1"); // athletics
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form11_1").checked === undefined
        ) {
          addClick(11);
          statChecker(intelligenceModifier + proficiencyBonus, "form37_1"); // nature
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form23_1").checked === undefined
        ) {
          addClick(23);
          statChecker(dexterityModifier + proficiencyBonus, "form32_1"); // stealth
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form14_1").checked === undefined
        ) {
          addClick(14);
          statChecker(intelligenceModifier + proficiencyBonus, "form31_1"); // investigation
          classCounter++;
        } else if (
          random === 6 &&
          document.getElementById("form12_1").checked === undefined
        ) {
          addClick(12);
          statChecker(wisdomModifier + proficiencyBonus, "form47_1"); // survival
          classCounter++;
        } else if (
          random === 7 &&
          document.getElementById("form8_1").checked === undefined
        ) {
          addClick(8);
          statChecker(wisdomModifier + proficiencyBonus, "form50_1"); // animal handling
          classCounter++;
        }
      }
    } else if (className === "Paladin") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 6);
        if (
          random === 0 &&
          document.getElementById("form20_1").checked === undefined
        ) {
          addClick(20);
          statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form2_1").checked === undefined
        ) {
          addClick(2);
          statChecker(strengthModifier + proficiencyBonus, "form49_1"); // athletics
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form24_1").checked === undefined
        ) {
          addClick(24);
          statChecker(charismaModifier + proficiencyBonus, "form44_1"); // intimidation
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form1_1").checked === undefined
        ) {
          addClick(1);
          statChecker(charismaModifier + proficiencyBonus, "form45_1"); // persuasion
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form5_1").checked === undefined
        ) {
          addClick(5);
          statChecker(wisdomModifier + proficiencyBonus, "form53_1"); // medicine
          classCounter++;
        }
      }
    } else if (className === "Monk") {
      while (classCounter < 2) {
        random = Math.floor(Math.random() * 6);
        if (
          random === 0 &&
          document.getElementById("form20_1").checked === undefined
        ) {
          addClick(20);
          statChecker(intelligenceModifier + proficiencyBonus, "form33_1"); // religion
          classCounter++;
        } else if (
          random === 1 &&
          document.getElementById("form13_1").checked === undefined
        ) {
          addClick(13);
          statChecker(wisdomModifier + proficiencyBonus, "form35_1"); // insight
          classCounter++;
        } else if (
          random === 2 &&
          document.getElementById("form2_1").checked === undefined
        ) {
          addClick(2);
          statChecker(strengthModifier + proficiencyBonus, "form49_1"); // athletics
          classCounter++;
        } else if (
          random === 3 &&
          document.getElementById("form19_1").checked === undefined
        ) {
          addClick(19);
          statChecker(dexterityModifier + proficiencyBonus, "form38_1"); // acrobatics
          classCounter++;
        } else if (
          random === 4 &&
          document.getElementById("form23_1").checked === undefined
        ) {
          addClick(23);
          statChecker(dexterityModifier + proficiencyBonus, "form32_1"); // stealth
          classCounter++;
        } else if (
          random === 5 &&
          document.getElementById("form9_1").checked === undefined
        ) {
          addClick(9);
          statChecker(intelligenceModifier + proficiencyBonus, "form48_1"); // history
          classCounter++;
        }
      }
    }
  }

  // Block that determines what equipment you get based on class
  equipmentChooser(className);

  // Variable that holds your character name
  charName = createNewName(finalFirstName, finalLastName);

  // Variable that holds the name of the player
  name = "Your name";

  // Pushes string to alliesAndOrganizations as a writing prompt
  alliesAndOrganizations.push(
    "Friends? Family? Guild? Crew? Brothers in arms? Priests? Orphans? Good monsters? Lovers? Deities? Rivals? Enemies? Complicated relationships? Party members?"
  );

  // Block of arrays that makes new arrays with commas between them
  newLangs = profsAndLangs.languages.join(", ");
  newWeaponProfs = profsAndLangs.weaponProficiencies.join(", ");
  newArmorProfs = profsAndLangs.armorProficiencies.join(", ");
  newToolProfs = profsAndLangs.toolProficiencies.join(", ");

  // Function to determine if an array is empty
  function determine_if_empty(array) {
    if (array.length === 0) {
      return "none";
    } else {
      return array;
    }
  }

  //Block of arrays that makes new arrays with the sections at the start
  finalLanguages = "Languages: " + determine_if_empty(newLangs);
  finalweaponProficiencies =
    "Weapon Proficiencies: " + determine_if_empty(newWeaponProfs);
  finalarmorProficiencies =
    "Armor Proficiencies: " + determine_if_empty(newArmorProfs);
  finaltoolProficiencies =
    "Tool Proficiencies: " + determine_if_empty(newToolProfs);

  // Pushes arrays to proficienciesAndLanguages
  proficienciesAndLanguages.push(finalLanguages);
  proficienciesAndLanguages.push(finalweaponProficiencies);
  proficienciesAndLanguages.push(finalarmorProficiencies);
  proficienciesAndLanguages.push(finaltoolProficiencies);

  function classKeyFromName(currentClassName) {
    return String(currentClassName || "").toLowerCase().replace(/[^a-z]/g, "");
  }

  function getSpellcastingAbilityModifier(abilityCode) {
    if (abilityCode === "STR") return strengthModifier;
    if (abilityCode === "DEX") return dexterityModifier;
    if (abilityCode === "CON") return constitutionModifier;
    if (abilityCode === "INT") return intelligenceModifier;
    if (abilityCode === "WIS") return wisdomModifier;
    if (abilityCode === "CHA") return charismaModifier;
    return 0;
  }

  function getFieldElement(fieldId) {
    return document.getElementById(fieldId);
  }

  function writeFieldValue(fieldId, value) {
    const element = getFieldElement(fieldId);
    if (!element) return;
    if (value === undefined || value === null || value === 0 || value === "0") {
      element.value = "";
      return;
    }
    element.value = value;
  }

  function clearFieldValue(fieldId) {
    const element = getFieldElement(fieldId);
    if (element) {
      element.value = "";
    }
  }

  function clearSpellcastingFields() {
    clearFieldValue("form214_3");
    clearFieldValue("form196_3");
    clearFieldValue("form194_3");
    clearFieldValue("form195_3");

    const formGroups = [
      spellFormsByLevel.cantrips,
      spellFormsByLevel.lvl1,
      spellFormsByLevel.lvl2,
      spellFormsByLevel.lvl3,
      spellFormsByLevel.lvl4,
      spellFormsByLevel.lvl5,
    ];
    for (let groupIndex = 0; groupIndex < formGroups.length; groupIndex++) {
      const formIds = Array.isArray(formGroups[groupIndex]) ? formGroups[groupIndex] : [];
      for (let index = 0; index < formIds.length; index++) {
        clearFieldValue(formIds[index]);
      }
    }

    for (let level = 1; level <= 9; level++) {
      clearFieldValue(spellFormsByLevel.slotsTotal[String(level)]);
      clearFieldValue(spellFormsByLevel.slotsRemaining[String(level)]);
    }
  }

  function normalizeSpellList(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const normalized = [];
    for (let index = 0; index < list.length; index++) {
      const value = String(list[index] == null ? "" : list[index]).trim();
      if (value.length === 0) continue;
      const key = value.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      normalized.push(value);
    }
    return normalized;
  }

  function writeSpellsToForms(formIds, values) {
    const safeForms = Array.isArray(formIds) ? formIds : [];
    const safeValues = Array.isArray(values) ? values : [];
    for (let index = 0; index < safeForms.length; index++) {
      writeFieldValue(safeForms[index], index < safeValues.length ? safeValues[index] : "");
    }
  }

  function getClassSpellSlotsForLevel(progressionEntry, level) {
    const row =
      progressionEntry &&
      progressionEntry.slotsByCharacterLevel &&
      progressionEntry.slotsByCharacterLevel[String(level)] &&
      typeof progressionEntry.slotsByCharacterLevel[String(level)] === "object"
        ? progressionEntry.slotsByCharacterLevel[String(level)]
        : {};

    return {
      lvl1: Number(row.lvl1 || 0),
      lvl2: Number(row.lvl2 || 0),
      lvl3: Number(row.lvl3 || 0),
      lvl4: Number(row.lvl4 || 0),
      lvl5: Number(row.lvl5 || 0),
      lvl6: Number(row.lvl6 || 0),
      lvl7: Number(row.lvl7 || 0),
      lvl8: Number(row.lvl8 || 0),
      lvl9: Number(row.lvl9 || 0),
    };
  }

  function getSpellsToPickCount(mode, progressionEntry, level, castingAbilityModifier) {
    const levelIndex = Math.max(0, Math.min(8, level - 1));
    if (!progressionEntry || typeof progressionEntry !== "object") {
      return 0;
    }

    if (mode === "known" || mode === "pact") {
      const knownByLevel = Array.isArray(progressionEntry.spellsKnownByLevel)
        ? progressionEntry.spellsKnownByLevel
        : [];
      return Math.max(0, Number(knownByLevel[levelIndex] || 0));
    }

    if (mode === "prepared") {
      const formula = progressionEntry.preparedFormula || "levelPlusMod";
      let preparedCount = 0;
      if (formula === "halfLevelPlusMod") {
        preparedCount = Math.floor(level / 2) + castingAbilityModifier;
      } else {
        preparedCount = level + castingAbilityModifier;
      }
      preparedCount = Math.max(1, preparedCount);

      if (
        progressionEntry.spellbookKnownByLevel &&
        Array.isArray(progressionEntry.spellbookKnownByLevel)
      ) {
        const spellbookCap = Number(progressionEntry.spellbookKnownByLevel[levelIndex] || 0);
        if (spellbookCap > 0) {
          preparedCount = Math.min(preparedCount, spellbookCap);
        }
      }
      return preparedCount;
    }

    return 0;
  }

  function getUnlockedSpellLevels(mode, progressionEntry, level, slotCounts) {
    if (mode === "pact") {
      const pactLevel = Number(
        progressionEntry &&
          progressionEntry.pactSlotLevelByCharacterLevel &&
          progressionEntry.pactSlotLevelByCharacterLevel[String(level)]
          ? progressionEntry.pactSlotLevelByCharacterLevel[String(level)]
          : 0
      );
      const unlocked = [];
      for (let spellLevel = 1; spellLevel <= Math.min(5, pactLevel); spellLevel++) {
        unlocked.push(spellLevel);
      }
      return unlocked;
    }

    const unlocked = [];
    for (let spellLevel = 1; spellLevel <= 5; spellLevel++) {
      const levelKey = "lvl" + spellLevel;
      if (Number(slotCounts[levelKey] || 0) > 0) {
        unlocked.push(spellLevel);
      }
    }
    return unlocked;
  }

  function pickWeightedSpellLevel(candidateLevels, slotCounts, mode) {
    if (!Array.isArray(candidateLevels) || candidateLevels.length === 0) {
      return 0;
    }
    let totalWeight = 0;
    const weights = [];
    for (let index = 0; index < candidateLevels.length; index++) {
      const level = candidateLevels[index];
      const levelKey = "lvl" + level;
      const weight =
        mode === "pact"
          ? Math.max(1, level)
          : Math.max(1, Number(slotCounts[levelKey] || 0));
      weights.push(weight);
      totalWeight += weight;
    }

    if (totalWeight <= 0) {
      return candidateLevels[Math.floor(Math.random() * candidateLevels.length)];
    }

    let roll = Math.random() * totalWeight;
    for (let index = 0; index < candidateLevels.length; index++) {
      roll -= weights[index];
      if (roll <= 0) {
        return candidateLevels[index];
      }
    }
    return candidateLevels[candidateLevels.length - 1];
  }

  function applySpellcastingForClass() {
    clearSpellcastingFields();

    const classKey = classKeyFromName(className);
    const progressionEntry = spellcastingProgression[className];
    if (!progressionEntry || typeof progressionEntry !== "object") {
      return;
    }

    const slotCounts = getClassSpellSlotsForLevel(progressionEntry, selectedLevel);
    const hasSlots = SPELL_LEVEL_KEYS.some((levelKey) => Number(slotCounts[levelKey] || 0) > 0);
    const classCantripPool = normalizeSpellList(cantripListsByClass[classKey] || []);
    const cantripCounts = Array.isArray(progressionEntry.cantripsKnownByLevel)
      ? progressionEntry.cantripsKnownByLevel
      : [];
    const cantripsToPick = Math.max(
      0,
      Number(cantripCounts[Math.max(0, Math.min(8, selectedLevel - 1))] || 0)
    );
    const hasSpellcastingAtLevel = hasSlots || cantripsToPick > 0;
    if (!hasSpellcastingAtLevel) {
      return;
    }

    const spellcastingAbility = String(progressionEntry.spellcastingAbility || "").toUpperCase();
    const castingAbilityModifier = getSpellcastingAbilityModifier(spellcastingAbility);
    const spellSaveDc = 8 + proficiencyBonus + castingAbilityModifier;
    writeFieldValue("form214_3", className);
    writeFieldValue("form196_3", spellcastingAbility);
    writeFieldValue("form194_3", spellSaveDc);
    statChecker(castingAbilityModifier + proficiencyBonus, "form195_3");

    for (let spellLevel = 1; spellLevel <= 9; spellLevel++) {
      const levelKey = "lvl" + spellLevel;
      const slotTotal = Number(slotCounts[levelKey] || 0);
      writeFieldValue(spellFormsByLevel.slotsTotal[String(spellLevel)], slotTotal > 0 ? String(slotTotal) : "");
      writeFieldValue(
        spellFormsByLevel.slotsRemaining[String(spellLevel)],
        slotTotal > 0 ? String(slotTotal) : ""
      );
    }

    const cantripPool = classCantripPool.slice();
    const cantripSelections = [];
    const cantripLimit = Math.min(cantripsToPick, spellFormsByLevel.cantrips.length);
    for (let index = 0; index < cantripLimit && cantripPool.length > 0; index++) {
      const pickIndex = Math.floor(Math.random() * cantripPool.length);
      cantripSelections.push(cantripPool.splice(pickIndex, 1)[0]);
    }
    writeSpellsToForms(spellFormsByLevel.cantrips, cantripSelections);

    const mode = String(progressionEntry.mode || "known").toLowerCase();
    let spellsToPick = getSpellsToPickCount(
      mode,
      progressionEntry,
      selectedLevel,
      castingAbilityModifier
    );
    spellsToPick = Math.max(0, spellsToPick);

    const unlockedSpellLevels = getUnlockedSpellLevels(
      mode,
      progressionEntry,
      selectedLevel,
      slotCounts
    );
    if (spellsToPick <= 0 || unlockedSpellLevels.length === 0) {
      writeSpellsToForms(spellFormsByLevel.lvl1, []);
      writeSpellsToForms(spellFormsByLevel.lvl2, []);
      writeSpellsToForms(spellFormsByLevel.lvl3, []);
      writeSpellsToForms(spellFormsByLevel.lvl4, []);
      writeSpellsToForms(spellFormsByLevel.lvl5, []);
      return;
    }

    const classSpellPools = spellListsByClass[classKey] || {};
    const sourcePoolsByLevel = {
      1: normalizeSpellList(classSpellPools.lvl1 || []),
      2: normalizeSpellList(classSpellPools.lvl2 || []),
      3: normalizeSpellList(classSpellPools.lvl3 || []),
      4: normalizeSpellList(classSpellPools.lvl4 || []),
      5: normalizeSpellList(classSpellPools.lvl5 || []),
    };
    const poolsByLevel = {
      1: sourcePoolsByLevel[1].slice(),
      2: sourcePoolsByLevel[2].slice(),
      3: sourcePoolsByLevel[3].slice(),
      4: sourcePoolsByLevel[4].slice(),
      5: sourcePoolsByLevel[5].slice(),
    };
    const selectedByLevel = {
      lvl1: [],
      lvl2: [],
      lvl3: [],
      lvl4: [],
      lvl5: [],
    };
    const usedSpellNames = new Set();
    const levelFormCapacity = {};
    let maxWritableSpellCount = 0;
    for (let index = 0; index < unlockedSpellLevels.length; index++) {
      const levelNumber = unlockedSpellLevels[index];
      const levelKey = "lvl" + levelNumber;
      const capacity = Array.isArray(spellFormsByLevel[levelKey])
        ? spellFormsByLevel[levelKey].length
        : 0;
      levelFormCapacity[levelNumber] = capacity;
      maxWritableSpellCount += capacity;
    }

    if (maxWritableSpellCount <= 0) {
      writeSpellsToForms(spellFormsByLevel.lvl1, []);
      writeSpellsToForms(spellFormsByLevel.lvl2, []);
      writeSpellsToForms(spellFormsByLevel.lvl3, []);
      writeSpellsToForms(spellFormsByLevel.lvl4, []);
      writeSpellsToForms(spellFormsByLevel.lvl5, []);
      return;
    }

    spellsToPick = Math.min(spellsToPick, maxWritableSpellCount);

    function pickUniqueFromLevel(levelNumber) {
      const levelPool = poolsByLevel[levelNumber];
      while (levelPool.length > 0) {
        const pickIndex = Math.floor(Math.random() * levelPool.length);
        const choice = levelPool.splice(pickIndex, 1)[0];
        const key = String(choice).toLowerCase();
        if (usedSpellNames.has(key)) {
          continue;
        }
        usedSpellNames.add(key);
        return choice;
      }
      return "";
    }

    const seedLevels = unlockedSpellLevels.slice();
    for (let index = 0; index < seedLevels.length && spellsToPick > 0; index++) {
      const levelNumber = seedLevels[index];
      if (selectedByLevel["lvl" + levelNumber].length >= (levelFormCapacity[levelNumber] || 0)) {
        continue;
      }
      const spellChoice = pickUniqueFromLevel(levelNumber);
      if (!spellChoice) {
        continue;
      }
      selectedByLevel["lvl" + levelNumber].push(spellChoice);
      spellsToPick--;
    }

    while (spellsToPick > 0) {
      const candidateLevels = [];
      for (let index = 0; index < unlockedSpellLevels.length; index++) {
        const levelNumber = unlockedSpellLevels[index];
        if (
          poolsByLevel[levelNumber].length > 0 &&
          selectedByLevel["lvl" + levelNumber].length < (levelFormCapacity[levelNumber] || 0)
        ) {
          candidateLevels.push(levelNumber);
        }
      }
      if (candidateLevels.length === 0) {
        break;
      }

      const chosenLevel = pickWeightedSpellLevel(candidateLevels, slotCounts, mode);
      if (!chosenLevel) {
        break;
      }

      const spellChoice = pickUniqueFromLevel(chosenLevel);
      if (!spellChoice) {
        continue;
      }
      selectedByLevel["lvl" + chosenLevel].push(spellChoice);
      spellsToPick--;
    }

    // Fallback: if unique pools are exhausted, allow repeats so displayed count still matches target.
    while (spellsToPick > 0) {
      const candidateLevels = [];
      for (let index = 0; index < unlockedSpellLevels.length; index++) {
        const levelNumber = unlockedSpellLevels[index];
        if (
          sourcePoolsByLevel[levelNumber].length > 0 &&
          selectedByLevel["lvl" + levelNumber].length < (levelFormCapacity[levelNumber] || 0)
        ) {
          candidateLevels.push(levelNumber);
        }
      }
      if (candidateLevels.length === 0) {
        break;
      }

      const chosenLevel = pickWeightedSpellLevel(candidateLevels, slotCounts, mode);
      if (!chosenLevel) {
        break;
      }

      const fallbackPool = sourcePoolsByLevel[chosenLevel];
      if (!Array.isArray(fallbackPool) || fallbackPool.length === 0) {
        break;
      }

      const pickIndex = Math.floor(Math.random() * fallbackPool.length);
      const spellChoice = fallbackPool[pickIndex];
      if (!spellChoice) {
        break;
      }
      selectedByLevel["lvl" + chosenLevel].push(spellChoice);
      spellsToPick--;
    }

    for (let level = 1; level <= 5; level++) {
      const levelKey = "lvl" + level;
      const formIds = spellFormsByLevel[levelKey];
      const pickedSpells = selectedByLevel[levelKey];
      const cappedSpells = pickedSpells.slice(
        0,
        Array.isArray(formIds) ? formIds.length : 0
      );
      writeSpellsToForms(formIds, cappedSpells);
    }
  }

  applySpellcastingForClass();

  // For loop that searches your inventory and determines armor class based on what armor you have
  for (i = 0; i < equipment.length; i++) {
    if (equipment[i] === armor.lightArmor.padded.armorname) {
      armorClass += 11 + dexterityModifier;
    } else if (equipment[i] === armor.lightArmor.leather.armorname) {
      armorClass += 11 + dexterityModifier;
    } else if (equipment[i] === armor.lightArmor.studdedleather.armorname) {
      armorClass += 12 + dexterityModifier;
    } else if (equipment[i] === armor.mediumArmor.hide.armorname) {
      armorClass += 12 + dexterityModifier;
    } else if (equipment[i] === armor.mediumArmor.chainshirt.armorname) {
      armorClass += 13 + dexterityModifier;
    } else if (equipment[i] === armor.mediumArmor.scalemail.armorname) {
      armorClass += 14 + dexterityModifier;
      features.push(
        "Scale Mail: Disadvantage on stealth rolls from medium armor."
      );
    } else if (equipment[i] === armor.heavyArmor.ringmail.armorname) {
      armorClass += 14;
      features.push(
        "Ring Mail: Disadvantage on stealth rolls from heavy armor."
      );
    } else if (equipment[i] === armor.heavyArmor.chainmail.armorname) {
      armorClass += 16;
      features.push(
        "Chain Mail: Disadvantage on stealth rolls from heavy armor."
      );
    }
  }

  // For loop that searches your inventory and adds +2 armor class if you have a shield
  for (i = 0; i < equipment.length; i++) {
    if (
      equipment[i] === "Shield" ||
      equipment[i] === "Shield - Focus" ||
      equipment[i] === "Wooden shield"
    ) {
      armorClass += 2;
    }
  }

  class_proficiencies(); // Get proficiencies based on class and previous proficiencies

  // Ensure trait fields are populated even if no race/alignment/class was selected.
  if (personalityTraits.length === 0) {
    randomByLength(traits, personalityTraits, "form102_1");
  }
  if (arrayOfIdeals.length === 0) {
    randomByLength(ideals, arrayOfIdeals, "form100_1");
  }
  if (arrayOfBonds.length === 0) {
    randomByLength(bonds, arrayOfBonds, "form101_1");
  }
  if (arrayOfFlaws.length === 0) {
    randomByLength(flaws, arrayOfFlaws, "form99_1");
  }
  addLevelProgressionFeatures(className, subclassName, selectedLevel);
  features = Array.from(new Set(
    features
      .map((entry) => String(entry == null ? "" : entry).trim())
      .filter((entry) => entry.length > 0)
  ));

  statChecker(strengthModifier, "form56_1"); // str modifier
  statChecker(dexterityModifier, "form59_1"); // dex modifier
  statChecker(dexterityModifier, "form88_1"); // initiative
  statChecker(constitutionModifier, "form58_1"); // con modifier
  statChecker(intelligenceModifier, "form57_1"); // int modifier
  statChecker(wisdomModifier, "form60_1"); // wis modifier
  statChecker(charismaModifier, "form55_1"); // cha modifier
  document.getElementById("form13_2").value = alliesAndOrganizations.join("\r"); // allies and organizations pg 2
  document.getElementById("form61_1").value = "+" + proficiencyBonus; // proficiency
  document.getElementById("form80_1").value = hp; // max hp
  document.getElementById("form97_1").value = hp; // current hp
  document.getElementById("form67_1").value = selectedLevel; // number of hit dice
  document.getElementById("form93_1").value = newBackground1; // background
  document.getElementById("form90_1").value = subclassName; // subclass (middle top field)
  document.getElementById("form96_1").value = charName; // character name
  document.getElementById("form8_2").value = charName; // character name 2nd page
  document.getElementById("form83_1").value = strength; // strength stat
  document.getElementById("form84_1").value = dexterity; // dex stat
  document.getElementById("form82_1").value = constitution; // con stat
  document.getElementById("form86_1").value = intelligence; // int stat
  document.getElementById("form81_1").value = wisdom; // wis stat
  document.getElementById("form85_1").value = charisma; // cha stat
  document.getElementById("form95_1").value = race; // race text field
  document.getElementById("form68_1").value = gold; // gold
  document.getElementById("form104_1").value = equipment.join("\r\n"); // equipment section
  document.getElementById("form94_1").value = classAndLevelDisplay; // class and level text field
  document.getElementById("form105_1").value =
    proficienciesAndLanguages.join("\r"); // proficiencies and languages
  document.getElementById("form106_1").value = features.join("\r\n"); // features & traits
  render_features_traits_rich(features); // rich text features & traits (screen only)
  document.getElementById("form16_2").value = additionalFeatures.join("\r\n"); // additional features, pg. 2
  document.getElementById("form92_1").value = alignment.join(" "); // alignment text fielddice
  document.getElementById("form73_1").value = armorClass; // AC
  document.getElementById("form103_1").value = spellcastingSection.join("\r\n"); // adding spell descriptions to the spellcasting section

  // Block to determine passive perception
  if (document.getElementById("form7_1").checked === "checked") {
    document.getElementById("form63_1").value = 12 + wisdomModifier; // passive perception
  } else {
    document.getElementById("form63_1").value = 10 + wisdomModifier; // passive perception
  }

  // Block to replace' Neutral Neutral' with 'True Neutral'
  if (document.getElementById("form92_1").value === "Neutral Neutral") {
    document.getElementById("form92_1").value = "True Neutral";
  }
}
// Call the character generator on page load
generate_initial_character(standard_version);

// Function to make a skill proficient and checked
function addClick(j) {
  i = j.toString();
  document.getElementById("form" + i + "_1").checked = "checked";
  click_on(i - 1);
}

// Function to remove skill proficiency and checked status
function remove_click(j) {
  document.getElementById("form" + j + "_1").checked = undefined;
  click_off(j);
}

// Function to generate a new character by clearing all forms and checkboxes and then generating a character again
async function generate_initial_character(version) {
  await ensureDatasetsLoaded();
  clear_All();
  version();
  await generate_character();
}

// Function to generate a new character by clearing all forms and checkboxes and then generating a character again
async function generate_new_character(version) {
  await ensureDatasetsLoaded();
  clear_All();
  version();
  await generate_character();
}








