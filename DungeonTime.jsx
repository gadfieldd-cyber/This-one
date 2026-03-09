import { useState, useEffect, useRef, useCallback } from "react";

// ============================================================
// CONSTANTS
// ============================================================
const CLAUDE_MODEL = "claude-sonnet-4-20250514";
const STORAGE_PREFIX = "dungeon_time_claude_";

const CAMPAIGN_TEXT = `
# Dragons of Stormwreck Isle - DM Guide

## Adventure Background
Two dragon families: Bahamut's metallic dragons (gold, silver, bronze, brass, copper) and Tiamat's chromatic dragons (red, blue, green, black, white) are in eternal conflict. Sharruth, an ancient red dragon, was imprisoned beneath the ocean by metallic dragons, causing the volcanic activity that formed Stormwreck Isle. Her magic drew other dragons, making the island a battlefield.

## Key Locations
- **Neverwinter**: Major city on the Sword Coast, starting point
- **Dragon's Rest**: A cloister on Stormwreck Isle, home base. Run by Elder Runara (ancient brass dragon in human form).
- **Seagrow Caves**: Sea caves with sea spawn (corrupted humanoids) serving the Scaled Queen
- **Cursed Shipwreck**: The Compass Rose, wrecked by Sparkrender (blue dragon wyrmling)
- **Stormwreck Isle Summit**: Lair of Sparkrender who seeks to free Sharruth

## Key NPCs
- **Elder Runara**: Ancient brass dragon disguised as elderly human woman. Wise and kind. Runs Dragon's Rest.
- **Tarak**: Half-orc monk at Dragon's Rest. Suspicious of strangers but loyal.
- **Myla**: Gnome tinker at Dragon's Rest workshop.
- **Sparkrender**: Young blue dragon wyrmling, chromatic dragon, antagonist. Wants to free Sharruth.
- **The Scaled Queen**: Large two-headed merrow blessed by Demogorgon. Commands sea creatures around the isle.

## Scripted Event: The Merrow Encounter
TRIGGER: When players charter a ship or leave Neverwinter for Stormwreck Isle.
ACTION: Describe journey, sudden storm, then a hulking Merrow boards and demands: "These waters belong to the Scaled Queen. I'm here to collect her tribute. 400 gold pieces, or your lives."
- Negotiate (DC 15 Persuasion/Intimidation/Deception): Each success reduces tribute by 100 gp
- Attack: Roll for Initiative
- The Scaled Queen is a huge, two-headed merrow blessed by Demogorgon

## Encounters
- Sea Spawn (CR 1): HP 32, AC 11, attacks with Corrupted Flesh (melee +4, 1d6+2)
- Zombie (CR 1/4): HP 22, AC 8, Slam +3 1d6+1
- Sparkrender (Young Blue Dragon Wyrmling, CR 3): HP 52, AC 17, Bite +4 2d10+2, Lightning Breath (30ft line, DC 12 DEX, 4d8)
- Merrow (CR 2): HP 45, AC 13, Harpoon +6 2d6+4, can drag harpooned targets
`;

const VENDOR_INVENTORIES = {
  "Dragon's Rest - Myla's Workshop": [
    { name: "Tinker's Tools", cost: "50 gp", desc: "A set of tools for tinkering." },
    { name: "Alchemist's Fire", cost: "50 gp", desc: "A sticky, adhesive fluid that ignites when exposed to air." },
    { name: "Light Crossbow", cost: "25 gp", desc: "A simple ranged weapon." },
    { name: "Crossbow Bolts (20)", cost: "1 gp", desc: "Ammunition for a crossbow." },
    { name: "Rope, Hempen (50 feet)", cost: "1 gp", desc: "A strong rope." },
    { name: "Lantern, Bullseye", cost: "10 gp", desc: "Bright light in a 60-foot cone." },
  ],
  "Neverwinter - Port Docks": [
    { name: "Dagger", cost: "2 gp", desc: "A simple melee weapon." },
    { name: "Shortsword", cost: "10 gp", desc: "A martial melee weapon." },
    { name: "Leather Armor", cost: "10 gp", desc: "Light armor." },
    { name: "Potion of Healing", cost: "50 gp", desc: "Restores 2d4+2 HP." },
    { name: "Rope, Hempen (50 feet)", cost: "1 gp", desc: "A strong rope." },
  ],
  "Neverwinter - Protector's Enclave Market": [
    { name: "Backpack", cost: "2 gp", desc: "A large canvas bag." },
    { name: "Rations (1 day)", cost: "5 sp", desc: "Dry foods for travel." },
    { name: "Torch", cost: "1 cp", desc: "Burns for 1 hour, bright light 20ft." },
    { name: "Waterskin", cost: "2 sp", desc: "Holds 4 pints of liquid." },
    { name: "Bedroll", cost: "1 gp", desc: "A basic sleeping roll." },
  ],
  "Neverwinter - Shining Knight Arms & Armor": [
    { name: "Longsword", cost: "15 gp", desc: "Versatile martial weapon. 1d8 slashing." },
    { name: "Battleaxe", cost: "10 gp", desc: "Versatile martial weapon. 1d8 slashing." },
    { name: "Shield", cost: "10 gp", desc: "+2 AC." },
    { name: "Chain Mail", cost: "75 gp", desc: "AC 16. Str 13 required." },
    { name: "Breastplate", cost: "400 gp", desc: "Medium armor. AC 14 + Dex (max 2)." },
  ],
  "Neverwinter - The Beached Leviathan": [
    { name: "Ale (Mug)", cost: "4 cp", desc: "A refreshing drink." },
    { name: "Hearty Meal", cost: "5 sp", desc: "A filling meal." },
    { name: "Room Key (1 night)", cost: "5 sp", desc: "A comfortable bed." },
    { name: "Local Rumors", cost: "1 sp", desc: "Juicy gossip or useful information." },
  ],
};

const CONDITIONS = ["Blinded","Charmed","Deafened","Frightened","Grappled","Incapacitated","Invisible","Paralyzed","Petrified","Poisoned","Prone","Restrained","Stunned","Unconscious","Concentrating"];

const INITIAL_CHARACTERS = [
  {
    id: "ariyah", name: "Ariyah", species: "Orc", class: "Fighter", level: 1,
    inspiration: false, exhaustion: 0,
    currency: { pp: 0, gp: 79, sp: 0, cp: 0 },
    stats: { str: 20, dex: 12, con: 14, int: 8, wis: 11, cha: 10 },
    hp: { current: 16, max: 16, temp: 0 }, ac: 16, speed: 30, initiative: 1, proficiency: 2,
    skills: [
      { name: "Acrobatics", mod: 1, prof: false }, { name: "Animal Handling", mod: 0, prof: false },
      { name: "Arcana", mod: -1, prof: false }, { name: "Athletics", mod: 7, prof: true },
      { name: "Deception", mod: 0, prof: false }, { name: "History", mod: -1, prof: false },
      { name: "Insight", mod: 0, prof: false }, { name: "Intimidation", mod: 2, prof: true },
      { name: "Investigation", mod: -1, prof: false }, { name: "Medicine", mod: 0, prof: false },
      { name: "Nature", mod: -1, prof: false }, { name: "Perception", mod: 2, prof: true },
      { name: "Performance", mod: 0, prof: false }, { name: "Persuasion", mod: 0, prof: false },
      { name: "Religion", mod: -1, prof: false }, { name: "Sleight of Hand", mod: 1, prof: false },
      { name: "Stealth", mod: 1, prof: false }, { name: "Survival", mod: 2, prof: true },
    ],
    attacks: [
      { name: "Greatsword", bonus: 7, damage: "2d6+5", type: "Slashing", mastery: "Graze", range: "Melee" },
      { name: "Unarmed Strike", bonus: 7, damage: "6", type: "Bludgeoning", mastery: "", range: "Melee" },
    ],
    spells: { cantrips: [], lvl1: [], slots: { 1: { max: 0, used: 0 } } },
    features: [
      { name: "Second Wind", type: "Class", desc: "Bonus Action: Regain 1d10 + Level HP. (2/LR).", action: { type: "SelfHeal", roll: "1d10+1", label: "Use Second Wind" } },
      { name: "Great Weapon Fighting", type: "Fighting Style", desc: "Treat 1 or 2 on damage dice as 3 for Two-Handed weapons." },
      { name: "Alert", type: "Feat", desc: "Initiative Proficiency and Swap initiative with willing ally." },
      { name: "Adrenaline Rush", type: "Species", desc: "Bonus Action: Dash and gain 2 Temp HP. (2/Short Rest)." },
      { name: "Relentless Endurance", type: "Species", desc: "Drop to 1 HP instead of 0. (1/Long Rest)." },
      { name: "Darkvision", type: "Species", desc: "Darkvision 120 ft." },
    ],
    equipment: [
      { name: "Chain Mail", weight: 55, qty: 1, category: "Armor", equipped: true, desc: "AC 16." },
      { name: "Greatsword", weight: 6, qty: 1, category: "Weapon", equipped: true, desc: "2d6 Slashing." },
      { name: "Backpack", weight: 5, qty: 1, category: "Gear", equipped: false },
      { name: "Rations", weight: 2, qty: 10, category: "Consumable", equipped: false },
      { name: "Rope", weight: 5, qty: 1, category: "Gear", equipped: false },
      { name: "Torch", weight: 1, qty: 10, category: "Gear", equipped: false },
    ],
    avatarColor: "#475569",
  },
  {
    id: "brandi", name: "Brandi", species: "Aasimar", class: "Cleric", level: 1,
    inspiration: false, exhaustion: 0,
    currency: { pp: 0, gp: 78, sp: 0, cp: 0 },
    stats: { str: 15, dex: 11, con: 16, int: 11, wis: 20, cha: 14 },
    hp: { current: 14, max: 14, temp: 0 }, ac: 18, speed: 30, initiative: 0, proficiency: 2,
    skills: [
      { name: "Acrobatics", mod: 0, prof: false }, { name: "Animal Handling", mod: 7, prof: true },
      { name: "Arcana", mod: 0, prof: false }, { name: "Athletics", mod: 2, prof: false },
      { name: "Deception", mod: 2, prof: false }, { name: "History", mod: 0, prof: false },
      { name: "Insight", mod: 7, prof: true }, { name: "Intimidation", mod: 2, prof: false },
      { name: "Investigation", mod: 0, prof: false }, { name: "Medicine", mod: 7, prof: true },
      { name: "Nature", mod: 0, prof: false }, { name: "Perception", mod: 5, prof: false },
      { name: "Performance", mod: 2, prof: false }, { name: "Persuasion", mod: 2, prof: false },
      { name: "Religion", mod: 2, prof: true }, { name: "Sleight of Hand", mod: 0, prof: false },
      { name: "Stealth", mod: 0, prof: false }, { name: "Survival", mod: 5, prof: false },
    ],
    attacks: [
      { name: "Mace", bonus: 4, damage: "1d6+2", type: "Bludgeoning", mastery: "Sap", range: "Melee" },
      { name: "Unarmed Strike", bonus: 4, damage: "3", type: "Bludgeoning", mastery: "", range: "Melee" },
    ],
    spells: {
      cantrips: [
        { name: "Guidance", type: "Utility", desc: "D: 1m, V/S" },
        { name: "Toll the Dead", type: "Save (WIS)", damage: "1d8/1d12", desc: "V/S" },
        { name: "Word of Radiance", type: "Save (CON)", damage: "1d6", desc: "5ft, V/M" },
      ],
      lvl1: [
        { name: "Bless", type: "Buff", desc: "D: 1m, V/S/M" },
        { name: "Cure Wounds", type: "Heal", damage: "2d8+5", desc: "V/S" },
        { name: "Guiding Bolt", type: "Attack", damage: "4d6", desc: "V/S" },
        { name: "Healing Word", type: "Heal", damage: "2d4+5", desc: "V" },
        { name: "Inflict Wounds", type: "Attack", damage: "3d10", desc: "V/S" },
        { name: "Shield of Faith", type: "Buff", desc: "D: 10m, V/S/M" },
      ],
      slots: { 1: { max: 2, used: 0 } },
    },
    features: [
      { name: "Divine Order: Protector", type: "Class", desc: "Proficiency with Martial Weapons and Heavy Armor." },
      { name: "Healing Hands", type: "Species", desc: "Magic Action: Regain 2d4 HP. (1/Long Rest).", action: { type: "Heal", roll: "2d4", label: "Heal Target" } },
      { name: "Darkvision", type: "Species", desc: "Darkvision 60 ft." },
    ],
    equipment: [
      { name: "Chain Mail", weight: 55, qty: 1, category: "Armor", equipped: true, desc: "AC 16." },
      { name: "Shield", weight: 6, qty: 1, category: "Armor", equipped: true, desc: "+2 AC" },
      { name: "Mace", weight: 4, qty: 1, category: "Weapon", equipped: true, desc: "1d6 Bludgeoning." },
      { name: "Rations (1 day)", weight: 20, qty: 10, category: "Consumable", equipped: false },
      { name: "Rope, Hempen", weight: 10, qty: 1, category: "Gear", equipped: false },
      { name: "Torch", weight: 10, qty: 10, category: "Gear", equipped: false },
    ],
    avatarColor: "#92400e",
  },
  {
    id: "david", name: "David", species: "Elf", class: "Rogue", level: 1,
    inspiration: false, exhaustion: 0,
    currency: { pp: 0, gp: 83, sp: 0, cp: 0 },
    stats: { str: 9, dex: 19, con: 16, int: 16, wis: 13, cha: 13 },
    hp: { current: 14, max: 14, temp: 0 }, ac: 16, speed: 30, initiative: 6, proficiency: 2,
    skills: [
      { name: "Acrobatics", mod: 6, prof: true }, { name: "Animal Handling", mod: 1, prof: false },
      { name: "Arcana", mod: 3, prof: false }, { name: "Athletics", mod: -1, prof: false },
      { name: "Deception", mod: 3, prof: true }, { name: "History", mod: 3, prof: false },
      { name: "Insight", mod: 3, prof: true }, { name: "Intimidation", mod: 1, prof: false },
      { name: "Investigation", mod: 5, prof: true }, { name: "Medicine", mod: 1, prof: false },
      { name: "Nature", mod: 3, prof: false }, { name: "Perception", mod: 5, prof: true, expert: true },
      { name: "Performance", mod: 1, prof: false }, { name: "Persuasion", mod: 1, prof: false },
      { name: "Religion", mod: 3, prof: false }, { name: "Sleight of Hand", mod: 6, prof: true },
      { name: "Stealth", mod: 8, prof: true, expert: true }, { name: "Survival", mod: 1, prof: false },
    ],
    attacks: [
      { name: "Shortsword +1", bonus: 7, damage: "1d6+5", type: "Piercing", mastery: "Vex", range: "Melee" },
      { name: "Fine Dagger", bonus: 7, damage: "1d4+5", type: "Piercing", mastery: "Nick", range: "Melee/Thrown" },
      { name: "Shortbow", bonus: 6, damage: "1d6+4", type: "Piercing", mastery: "Vex", range: "80/320 ft" },
    ],
    spells: { cantrips: [{ name: "Dancing Lights", type: "Utility", desc: "D: 1m" }], lvl1: [], slots: { 1: { max: 0, used: 0 } } },
    features: [
      { name: "Sneak Attack", type: "Class", desc: "1d6 extra damage once per turn with advantage or ally adjacent.", action: { type: "Damage", roll: "1d6", label: "Roll Sneak Attack" } },
      { name: "Expertise", type: "Class", desc: "Double proficiency on Stealth and Perception." },
      { name: "Thieves' Cant", type: "Class", desc: "Understand secret criminal cant." },
      { name: "Darkvision", type: "Species", desc: "Darkvision 120 ft (Drow lineage)." },
    ],
    equipment: [
      { name: "Studded Leather", weight: 13, qty: 1, category: "Armor", equipped: true },
      { name: "Shortsword +1", weight: 2, qty: 1, category: "Weapon", equipped: true },
      { name: "Shortbow", weight: 2, qty: 1, category: "Weapon", equipped: true },
      { name: "Fine Dagger", weight: 1, qty: 1, category: "Weapon", equipped: true },
      { name: "Thieves' Tools", weight: 1, qty: 1, category: "Gear", equipped: false },
      { name: "Arrows", weight: 0.05, qty: 20, category: "Gear", equipped: false },
      { name: "Rations", weight: 2, qty: 5, category: "Consumable", equipped: false },
    ],
    avatarColor: "#3730a3",
  },
  {
    id: "talon", name: "Talon", species: "Tiefling", class: "Sorcerer", level: 1,
    inspiration: false, exhaustion: 0,
    currency: { pp: 0, gp: 36, sp: 0, cp: 0 },
    stats: { str: 9, dex: 13, con: 16, int: 13, wis: 14, cha: 18 },
    hp: { current: 9, max: 9, temp: 0 }, ac: 11, speed: 30, initiative: 1, proficiency: 2,
    skills: [
      { name: "Acrobatics", mod: 1, prof: false }, { name: "Animal Handling", mod: 2, prof: false },
      { name: "Arcana", mod: 3, prof: true }, { name: "Athletics", mod: -1, prof: false },
      { name: "Deception", mod: 6, prof: true }, { name: "History", mod: 3, prof: true },
      { name: "Insight", mod: 2, prof: false }, { name: "Intimidation", mod: 4, prof: false },
      { name: "Investigation", mod: 1, prof: false }, { name: "Medicine", mod: 2, prof: false },
      { name: "Nature", mod: 1, prof: false }, { name: "Perception", mod: 2, prof: false },
      { name: "Performance", mod: 4, prof: false }, { name: "Persuasion", mod: 6, prof: true },
      { name: "Religion", mod: 1, prof: false }, { name: "Sleight of Hand", mod: 1, prof: false },
      { name: "Stealth", mod: 1, prof: false }, { name: "Survival", mod: 2, prof: false },
    ],
    attacks: [
      { name: "Fire Bolt", bonus: 6, damage: "1d10", type: "Fire", mastery: "", range: "120 ft" },
      { name: "Quarterstaff", bonus: 1, damage: "1d6-1", type: "Bludgeoning", mastery: "Topple", range: "Melee" },
    ],
    spells: {
      cantrips: [
        { name: "Fire Bolt", type: "Attack", damage: "1d10", desc: "V/S" },
        { name: "Mage Hand", type: "Utility", desc: "D: 1m, V/S" },
        { name: "Minor Illusion", type: "Utility", desc: "D: 1m, S/M" },
        { name: "Thaumaturgy", type: "Utility", desc: "D: 1m, V" },
      ],
      lvl1: [
        { name: "Chromatic Orb", type: "Attack", damage: "3d8", desc: "V/S/M (50gp diamond)" },
        { name: "Sleep", type: "Control", desc: "D: 1m, 5ft sphere, V/S/M" },
        { name: "Magic Missile", type: "Attack", damage: "3x 1d4+1", desc: "V/S" },
      ],
      slots: { 1: { max: 2, used: 0 } },
    },
    features: [
      { name: "Innate Sorcery", type: "Class", desc: "Bonus Action: Adv. on spell attacks, +1 DC for 1 min. 2/LR." },
      { name: "Fiendish Legacy", type: "Species", desc: "Resistance to Fire damage." },
      { name: "Darkvision", type: "Species", desc: "Darkvision 60 ft." },
    ],
    equipment: [
      { name: "Quarterstaff", weight: 4, qty: 1, category: "Weapon", equipped: true },
      { name: "Crystal (arcane focus)", weight: 1, qty: 1, category: "Gear", equipped: true },
      { name: "Diamond (50gp)", weight: 0, qty: 1, category: "Gear", equipped: false, desc: "Spell component for Chromatic Orb." },
      { name: "Rations", weight: 2, qty: 10, category: "Consumable", equipped: false },
      { name: "Torch", weight: 1, qty: 10, category: "Gear", equipped: false },
    ],
    avatarColor: "#991b1b",
  },
];

// ============================================================
// HELPERS
// ============================================================
const rollDie = (sides) => Math.floor(Math.random() * sides) + 1;

const rollDamageString = (damageStr, isCrit = false) => {
  const match = damageStr.replace(/\s/g, '').match(/(\d+)d(\d+)(?:([+-])(\d+))?/);
  if (!match) return { text: damageStr, total: 0 };
  let count = parseInt(match[1]);
  if (isCrit) count *= 2;
  const sides = parseInt(match[2]);
  const sign = match[3] === '-' ? -1 : 1;
  const mod = match[4] ? parseInt(match[4]) * sign : 0;
  let total = mod;
  const rolls = [];
  for (let i = 0; i < count; i++) { const r = rollDie(sides); rolls.push(r); total += r; }
  const modStr = mod !== 0 ? (mod > 0 ? `+${mod}` : `${mod}`) : '';
  return { text: `[${rolls.join(',')}]${modStr}=${total}`, total };
};

const playDice = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.start(); osc.stop(ctx.currentTime + 0.3);
  } catch(e) {}
};

// ============================================================
// SIMPLE BATTLE MAP COMPONENT
// ============================================================
function BattleMap({ characters, combatState, mapState, onUpdateMapState }) {
  const canvasRef = useRef(null);
  const GRID = 50;
  const [dragging, setDragging] = useState(null);
  const [tokens, setTokens] = useState(() => {
    const t = mapState.tokens || [];
    if (t.length === 0) {
      return characters.map((c, i) => ({
        id: c.id, name: c.name, color: c.avatarColor || "#4b5563",
        x: (i + 1) * GRID + GRID / 2, y: GRID + GRID / 2, type: "player"
      }));
    }
    return t;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Draw grid
    ctx.strokeStyle = "#374151"; ctx.lineWidth = 0.5;
    for (let x = 0; x <= W; x += GRID) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += GRID) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Draw tokens
    tokens.forEach(tok => {
      ctx.beginPath();
      ctx.arc(tok.x, tok.y, 20, 0, Math.PI * 2);
      ctx.fillStyle = tok.color;
      ctx.fill();
      ctx.strokeStyle = tok.type === "player" ? "#fbbf24" : "#ef4444";
      ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tok.name[0], tok.x, tok.y);

      // HP bar for combatants
      const combatant = combatState.combatants.find(c => c.id === tok.id);
      if (combatant) {
        const barW = 40, barH = 4;
        const bx = tok.x - barW / 2, by = tok.y + 23;
        ctx.fillStyle = "#1f2937"; ctx.fillRect(bx, by, barW, barH);
        const pct = Math.max(0, combatant.hp / combatant.maxHp);
        ctx.fillStyle = pct > 0.5 ? "#22c55e" : pct > 0.25 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(bx, by, barW * pct, barH);
      }
    });
  }, [tokens, combatState]);

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = (e) => {
    const pos = getPos(e);
    const tok = tokens.find(t => Math.hypot(t.x - pos.x, t.y - pos.y) < 20);
    if (tok) setDragging(tok.id);
  };

  const handleMouseMove = (e) => {
    if (!dragging) return;
    const pos = getPos(e);
    setTokens(prev => prev.map(t => t.id === dragging ? { ...t, x: pos.x, y: pos.y } : t));
  };

  const handleMouseUp = (e) => {
    if (dragging) {
      const pos = getPos(e);
      const snappedX = Math.round(pos.x / GRID) * GRID - GRID / 2 + GRID;
      const snappedY = Math.round(pos.y / GRID) * GRID - GRID / 2 + GRID;
      setTokens(prev => {
        const updated = prev.map(t => t.id === dragging ? { ...t, x: snappedX, y: snappedY } : t);
        onUpdateMapState({ tokens: updated });
        return updated;
      });
    }
    setDragging(null);
  };

  const addEnemy = () => {
    const newTok = {
      id: `enemy_${Date.now()}`, name: "Enemy", color: "#7f1d1d",
      x: 200, y: 200, type: "enemy"
    };
    setTokens(prev => {
      const updated = [...prev, newTok];
      onUpdateMapState({ tokens: updated });
      return updated;
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "#0f172a" }}>
      <div style={{ padding: "8px 12px", borderBottom: "1px solid #1e293b", display: "flex", gap: 8, alignItems: "center" }}>
        <span style={{ color: "#94a3b8", fontSize: 11, fontWeight: "bold", textTransform: "uppercase", letterSpacing: 2 }}>Battle Map</span>
        <button onClick={addEnemy} style={{ marginLeft: "auto", padding: "4px 10px", background: "#991b1b", color: "#fff", border: "none", borderRadius: 4, fontSize: 11, cursor: "pointer", fontWeight: "bold" }}>+ Enemy</button>
        <button onClick={() => setTokens([])} style={{ padding: "4px 10px", background: "#1e293b", color: "#94a3b8", border: "1px solid #334155", borderRadius: 4, fontSize: 11, cursor: "pointer" }}>Clear</button>
      </div>
      <canvas
        ref={canvasRef} width={700} height={500}
        style={{ flex: 1, cursor: dragging ? "grabbing" : "grab", maxWidth: "100%" }}
        onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}
      />
      <div style={{ padding: "4px 12px", color: "#4b5563", fontSize: 10 }}>Drag tokens to move • 1 square = 5 feet</div>
    </div>
  );
}

// ============================================================
// COMBAT TRACKER
// ============================================================
function CombatTracker({ combatState, onUpdate, characters, selectedCharId, onSelectCharacter }) {
  const [statusMenuId, setStatusMenuId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editForm, setEditForm] = useState({});

  if (!combatState.isActive) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", padding: 24, textAlign: "center", gap: 16 }}>
        <div style={{ fontSize: 40 }}>⚔️</div>
        <div style={{ color: "#64748b", fontWeight: "bold", fontSize: 13 }}>No Active Combat</div>
        <div style={{ color: "#475569", fontSize: 12 }}>Start an encounter to track initiative and HP.</div>
        <button
          onClick={() => {
            const combatants = characters.map(c => ({
              id: c.id, name: c.name, type: "player",
              hp: c.hp.current, maxHp: c.hp.max, ac: c.ac,
              initiative: rollDie(20) + Math.floor((c.stats.dex - 10) / 2),
              status: []
            }));
            onUpdate({ action: "start", combatants });
          }}
          style={{ padding: "10px 20px", background: "#b45309", color: "#fff", border: "none", borderRadius: 8, fontWeight: "bold", cursor: "pointer", fontSize: 13 }}
        >▶ Start Combat</button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "10px 12px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ color: "#f59e0b", fontWeight: "bold", fontSize: 11, textTransform: "uppercase", letterSpacing: 1.5, flex: 1 }}>⚔️ Round {combatState.round}</span>
        <button onClick={() => onUpdate({ action: "add_combatant", combatant: { id: `npc_${Date.now()}`, name: "NPC", type: "monster", hp: 10, maxHp: 10, ac: 10, initiative: rollDie(20), status: [] } })} title="Add" style={{ ...btnStyle("#1e293b", "#94a3b8") }}>+</button>
        <button onClick={() => onUpdate({ action: "prev_turn" })} style={{ ...btnStyle("#1e293b", "#94a3b8") }}>◀</button>
        <button onClick={() => onUpdate({ action: "next_turn" })} style={{ ...btnStyle("#1e293b", "#f59e0b") }}>▶</button>
        <button onClick={() => onUpdate({ action: "end_combat" })} title="End" style={{ ...btnStyle("#1e293b", "#ef4444") }}>✕</button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
        {combatState.combatants.map((c, i) => {
          const isActive = i === combatState.turn;
          const isSelected = c.id === selectedCharId;
          return (
            <div key={c.id} style={{
              marginBottom: 6, padding: "8px 10px", borderRadius: 8,
              border: `1px solid ${isActive ? "#f59e0b" : isSelected ? "#3b82f6" : "#1e293b"}`,
              background: isActive ? "#1c1407" : isSelected ? "#0d1629" : "#0f172a",
              transition: "all 0.2s"
            }}>
              {editId === c.id ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <input value={editForm.name} onChange={e => setEditForm(p => ({...p, name: e.target.value}))} style={inputStyle} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 4 }}>
                    {["initiative","hp","maxHp","ac"].map(k => (
                      <div key={k}>
                        <div style={{ color: "#475569", fontSize: 9, textTransform: "uppercase", marginBottom: 2 }}>{k}</div>
                        <input type="number" value={editForm[k]} onChange={e => setEditForm(p => ({...p, [k]: e.target.value}))} style={{ ...inputStyle, textAlign: "center" }} />
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => { onUpdate({ action: "update_combatants", combatants: [{ id: editId, ...editForm, hp: +editForm.hp, maxHp: +editForm.maxHp, ac: +editForm.ac, initiative: +editForm.initiative }] }); setEditId(null); }} style={{ ...btnStyle("#166534","#fff"), flex:1, fontSize:11 }}>Save</button>
                    <button onClick={() => setEditId(null)} style={{ ...btnStyle("#1e293b","#94a3b8"), flex:1, fontSize:11 }}>Cancel</button>
                    <button onClick={() => { onUpdate({ action:"remove_combatant", targetId: c.id }); setEditId(null); }} style={{ ...btnStyle("#7f1d1d","#fca5a5"), flex:1, fontSize:11 }}>Del</button>
                  </div>
                </div>
              ) : (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    {isActive && <span style={{ color: "#f59e0b", fontSize: 12 }}>▶</span>}
                    <span style={{ fontWeight: "bold", fontSize: 13, color: c.type === "player" ? "#e2e8f0" : "#fca5a5", flex: 1 }}>{c.name}</span>
                    <span style={{ color: "#475569", fontSize: 10, fontFamily: "monospace" }}>Init:{c.initiative}</span>
                    <span style={{ color: "#475569", fontSize: 10 }}>AC:{c.ac}</span>
                    <button onClick={() => { setEditId(c.id); setEditForm({ name: c.name, initiative: c.initiative, hp: c.hp, maxHp: c.maxHp, ac: c.ac }); }} style={{ color: "#475569", background: "none", border: "none", cursor: "pointer", fontSize: 12 }}>✎</button>
                    <div style={{ position: "relative" }}>
                      <button onClick={() => setStatusMenuId(statusMenuId === c.id ? null : c.id)} style={{ color: "#475569", background: "none", border: "none", cursor: "pointer", fontSize: 12 }}>+</button>
                      {statusMenuId === c.id && (
                        <div style={{ position: "absolute", right: 0, top: "100%", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 6, zIndex: 50, width: 130, maxHeight: 160, overflowY: "auto", padding: 4 }}>
                          {CONDITIONS.map(cond => (
                            <button key={cond} onClick={() => { onUpdate({ action:"update_status", targetId:c.id, status:cond, add:true }); setStatusMenuId(null); }} style={{ display:"block", width:"100%", textAlign:"left", padding:"4px 8px", background:"none", border:"none", color:"#94a3b8", fontSize:10, cursor:"pointer" }}>{cond}</button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  {/* HP Bar */}
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button onClick={() => onUpdate({ action:"update_combatants", combatants:[{id:c.id, hp:Math.max(0,c.hp-1)}] })} style={{ color:"#ef4444", background:"none", border:"none", cursor:"pointer", fontSize:14, lineHeight:1 }}>−</button>
                    <div style={{ flex:1, height:6, background:"#1e293b", borderRadius:3, overflow:"hidden" }}>
                      <div style={{ height:"100%", width:`${Math.min(100,(c.hp/c.maxHp)*100)}%`, background: c.hp < c.maxHp/2 ? "#ef4444" : "#22c55e", transition:"width 0.3s" }} />
                    </div>
                    <button onClick={() => onUpdate({ action:"update_combatants", combatants:[{id:c.id, hp:Math.min(c.maxHp,c.hp+1)}] })} style={{ color:"#22c55e", background:"none", border:"none", cursor:"pointer", fontSize:14, lineHeight:1 }}>+</button>
                    <span style={{ color:"#94a3b8", fontSize:11, fontFamily:"monospace", minWidth:50, textAlign:"right" }}>{c.hp}/{c.maxHp}</span>
                  </div>
                  {c.status && c.status.length > 0 && (
                    <div style={{ display:"flex", flexWrap:"wrap", gap:3, marginTop:4 }}>
                      {c.status.map((s,si) => (
                        <button key={si} onClick={() => onUpdate({ action:"update_status", targetId:c.id, status:s, add:false })} style={{ padding:"1px 6px", background:"#1e293b", border:"1px solid #334155", borderRadius:3, color:"#94a3b8", fontSize:9, cursor:"pointer", fontWeight:"bold", textTransform:"uppercase" }}>{s} ✕</button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const btnStyle = (bg, color) => ({ padding:"5px 8px", background:bg, color, border:"none", borderRadius:4, cursor:"pointer", fontSize:13, fontWeight:"bold" });
const inputStyle = { width:"100%", background:"#0f172a", border:"1px solid #334155", borderRadius:4, color:"#e2e8f0", padding:"4px 6px", fontSize:12, boxSizing:"border-box" };

// ============================================================
// TTS HOOK
// ============================================================
function useTTS() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const utteranceRef = useRef(null);

  const getVoice = () => {
    const voices = window.speechSynthesis?.getVoices() || [];
    // Priority order: deep/dramatic voices for the DM persona
    const preferred = [
      "Google UK English Male",
      "Microsoft George - English (United Kingdom)",
      "Daniel",                        // macOS deep male
      "Arthur",                        // macOS British
      "Google US English",
      "Alex",                          // macOS fallback
    ];
    for (const name of preferred) {
      const v = voices.find(v => v.name === name);
      if (v) return v;
    }
    // Fallback: first English male-sounding voice
    return voices.find(v => /en/i.test(v.lang) && /male/i.test(v.name))
      || voices.find(v => /en/i.test(v.lang))
      || voices[0]
      || null;
  };

  const speak = (text, id) => {
    if (!window.speechSynthesis) return;
    // Stop any current speech
    window.speechSynthesis.cancel();
    if (speakingId === id && isSpeaking) {
      // Toggle off — already cancelled above
      setIsSpeaking(false);
      setSpeakingId(null);
      return;
    }
    // Strip markdown symbols and action brackets for cleaner speech
    const clean = text
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/\[COMBAT_UPDATE\][\s\S]*?\[\/COMBAT_UPDATE\]/g, "")
      .replace(/[#`_~]/g, "")
      .trim();

    const utter = new SpeechSynthesisUtterance(clean);
    utter.pitch = 0.8;
    utter.rate = 0.92;
    utter.volume = 1;
    // Voice may not be loaded yet; try after voices populate
    const trySetVoice = () => {
      const v = getVoice();
      if (v) utter.voice = v;
    };
    trySetVoice();
    if (!utter.voice) {
      window.speechSynthesis.addEventListener("voiceschanged", trySetVoice, { once: true });
    }
    utter.onstart = () => { setIsSpeaking(true); setSpeakingId(id); };
    utter.onend = () => { setIsSpeaking(false); setSpeakingId(null); };
    utter.onerror = () => { setIsSpeaking(false); setSpeakingId(null); };
    utteranceRef.current = utter;
    window.speechSynthesis.speak(utter);
  };

  const stop = () => {
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    setSpeakingId(null);
  };

  return { speak, stop, isSpeaking, speakingId };
}

// ============================================================
// CHAT MESSAGE
// ============================================================
function ChatMessage({ msg, msgId, onSpeak, speakingId }) {
  const isDM = msg.role === "assistant";
  const isSystem = msg.role === "system";
  const isThisPlaying = speakingId === msgId;

  if (isSystem) return (
    <div style={{ textAlign:"center", margin:"8px 0" }}>
      <span style={{ fontSize:10, color:"#475569", background:"#0f172a", border:"1px solid #1e293b", padding:"3px 12px", borderRadius:20, textTransform:"uppercase", letterSpacing:1 }}>{msg.content}</span>
    </div>
  );
  return (
    <div style={{ display:"flex", justifyContent: isDM ? "flex-start" : "flex-end", marginBottom:16 }}>
      <div style={{
        maxWidth:"85%", borderRadius: isDM ? "4px 16px 16px 16px" : "16px 4px 16px 16px",
        padding:"12px 14px",
        background: isDM ? "#1e293b" : "#1c1407",
        border: `1px solid ${isDM ? (isThisPlaying ? "#f59e0b" : "#334155") : "#78350f"}`,
        color:"#e2e8f0",
        transition: "border-color 0.2s",
        position: "relative",
      }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
          <div style={{ fontSize:9, fontWeight:"bold", textTransform:"uppercase", letterSpacing:1.5, color: isDM ? "#64748b" : "#92400e" }}>
            {isDM ? "🎲 Dungeon Master" : "🗡️ Player"}
          </div>
          {isDM && (
            <button
              onClick={() => onSpeak(msg.content, msgId)}
              title={isThisPlaying ? "Stop narration" : "Read aloud"}
              style={{
                background: isThisPlaying ? "#78350f" : "none",
                border: `1px solid ${isThisPlaying ? "#f59e0b" : "#334155"}`,
                borderRadius: 6,
                padding: "3px 7px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 4,
                transition: "all 0.2s",
                color: isThisPlaying ? "#fbbf24" : "#475569",
                fontSize: 11,
              }}
              onMouseEnter={e => { if (!isThisPlaying) { e.currentTarget.style.borderColor="#f59e0b80"; e.currentTarget.style.color="#94a3b8"; } }}
              onMouseLeave={e => { if (!isThisPlaying) { e.currentTarget.style.borderColor="#334155"; e.currentTarget.style.color="#475569"; } }}
            >
              {isThisPlaying ? (
                <>
                  <span style={{ fontSize:10, lineHeight:1 }}>■</span>
                  <span style={{ fontSize:9, fontWeight:"bold", letterSpacing:0.5 }}>STOP</span>
                </>
              ) : (
                <>
                  {/* Runic speaker icon */}
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
                    <path d="M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" opacity="0.5"/>
                  </svg>
                  <span style={{ fontSize:9, fontWeight:"bold", letterSpacing:0.5 }}>NARRATE</span>
                </>
              )}
            </button>
          )}
        </div>
        <div style={{ fontSize:13, lineHeight:1.7, whiteSpace:"pre-wrap" }}>{msg.content}</div>
        {/* Subtle pulsing border glow when speaking */}
        {isThisPlaying && (
          <div style={{
            position:"absolute", inset:-1, borderRadius:"inherit",
            border:"1px solid #f59e0b40",
            animation: "tts-pulse 1.5s ease-in-out infinite",
            pointerEvents:"none",
          }} />
        )}
      </div>
    </div>
  );
}

// ============================================================
// STAT BLOCK
// ============================================================
function StatBlock({ label, value, onClick }) {
  const mod = Math.floor((value - 10) / 2);
  return (
    <button onClick={() => onClick(label, mod)} style={{
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      width:58, height:70, background:"#0f172a", border:"1px solid #1e293b", borderRadius:8,
      cursor:"pointer", transition:"all 0.15s", color:"#e2e8f0"
    }}
    onMouseEnter={e => { e.currentTarget.style.borderColor = "#f59e0b"; e.currentTarget.style.background = "#1e293b"; }}
    onMouseLeave={e => { e.currentTarget.style.borderColor = "#1e293b"; e.currentTarget.style.background = "#0f172a"; }}
    >
      <span style={{ fontSize:8, fontWeight:"black", color:"#64748b", textTransform:"uppercase", letterSpacing:0.5 }}>{label}</span>
      <span style={{ fontSize:18, fontWeight:"900", fontFamily:"Georgia, serif", margin:"2px 0" }}>{value}</span>
      <span style={{ fontSize:10, fontWeight:"bold", color:"#f59e0b" }}>{mod >= 0 ? "+" : ""}{mod}</span>
    </button>
  );
}

// ============================================================
// MAIN APP
// ============================================================
const SLOT_KEYS = { 1: `${STORAGE_PREFIX}1`, 2: `${STORAGE_PREFIX}2`, 3: `${STORAGE_PREFIX}3` };

export default function App() {
  const [activeSlot, setActiveSlot] = useState(null);
  const [slotsData, setSlotsData] = useState({});
  const [characters, setCharacters] = useState([]);
  const [history, setHistory] = useState([]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState("actions");
  const [selectedCharId, setSelectedCharId] = useState(null);
  const [viewMode, setViewMode] = useState("sheet");
  const [showCombat, setShowCombat] = useState(true);
  const [showChat, setShowChat] = useState(true);
  const [rollMode, setRollMode] = useState("normal");
  const [combatState, setCombatState] = useState({ isActive: false, round: 1, turn: 0, combatants: [] });
  const [storyState, setStoryState] = useState({
    location: "Neverwinter - Port Docks",
    recentEvents: "The party has just arrived at the docks.",
    quests: [], npcs: [], events: [], shops: VENDOR_INVENTORIES
  });
  const [mapState, setMapState] = useState({ tokens: [] });
  const [dashTab, setDashTab] = useState("quests");
  const [autoSpeak, setAutoSpeak] = useState(false);
  const chatEndRef = useRef(null);
  const { speak, stop, isSpeaking, speakingId } = useTTS();
  const lastDMIdxRef = useRef(-1);

  const activeChar = characters.find(c => c.id === selectedCharId) || characters[0] || null;

  // Inject CSS keyframes for TTS pulse animation once
  useEffect(() => {
    if (document.getElementById("tts-styles")) return;
    const style = document.createElement("style");
    style.id = "tts-styles";
    style.textContent = `
      @keyframes tts-pulse {
        0%, 100% { opacity: 0.3; }
        50% { opacity: 0.9; }
      }
      @keyframes tts-bar-0 {
        0%, 100% { transform: scaleY(0.3); }
        50% { transform: scaleY(1); }
      }
      @keyframes tts-bar-1 {
        0%, 100% { transform: scaleY(0.6); }
        50% { transform: scaleY(0.2); }
      }
      @keyframes tts-bar-2 {
        0%, 100% { transform: scaleY(1); }
        50% { transform: scaleY(0.4); }
      }
      @keyframes tts-bar-3 {
        0%, 100% { transform: scaleY(0.4); }
        50% { transform: scaleY(0.9); }
      }
    `;
    document.head.appendChild(style);
  }, []);

  // Auto-speak new DM messages when toggle is on
  useEffect(() => {
    if (!autoSpeak) return;
    const dmMsgs = history.map((m, i) => ({ m, i })).filter(({ m }) => m.role === "assistant");
    if (dmMsgs.length === 0) return;
    const latest = dmMsgs[dmMsgs.length - 1];
    if (latest.i > lastDMIdxRef.current) {
      lastDMIdxRef.current = latest.i;
      setTimeout(() => speak(latest.m.content, latest.i), 250);
    }
  }, [history, autoSpeak]);

  // Load slots
  useEffect(() => {
    const slots = {};
    [1,2,3].forEach(id => {
      try { const s = localStorage.getItem(SLOT_KEYS[id]); if (s) slots[id] = JSON.parse(s); } catch(e) {}
    });
    setSlotsData(slots);
  }, []);

  // Auto-save
  useEffect(() => {
    if (activeSlot && characters.length > 0) {
      const data = { characters, history: history.slice(-40), combatState, mapState, storyState, lastSaved: new Date().toISOString() };
      localStorage.setItem(SLOT_KEYS[activeSlot], JSON.stringify(data));
      setSlotsData(p => ({ ...p, [activeSlot]: data }));
    }
  }, [characters, history, combatState, mapState, storyState, activeSlot]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [history, isGenerating]);

  const updateCharacter = (id, updates) => {
    setCharacters(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    if (updates.hp) {
      setCombatState(prev => ({
        ...prev,
        combatants: prev.combatants.map(c => c.id === id ? { ...c, hp: updates.hp.current, maxHp: updates.hp.max ?? c.maxHp } : c)
      }));
    }
  };

  const addSystem = (text) => setHistory(p => [...p, { role: "system", content: text }]);

  const performRoll = (mod, formatFn) => {
    const r1 = rollDie(20), r2 = rollDie(20);
    let roll = r1, rollText = `${r1}`;
    if (rollMode === "advantage") { roll = Math.max(r1,r2); rollText = `${roll}(Adv:${r1},${r2})`; }
    else if (rollMode === "disadvantage") { roll = Math.min(r1,r2); rollText = `${roll}(Dis:${r1},${r2})`; }
    const total = roll + mod;
    const flavor = input.trim() ? `${input.trim()}. ` : "";
    const message = formatFn(roll, rollText, total, flavor);
    setInput(message);
    playDice();
    setRollMode("normal");
  };

  const handleCombatUpdate = (update) => {
    if (update.action === "update_story_state") {
      setStoryState(p => ({ ...p, location: update.location || p.location, recentEvents: update.recentEvents || p.recentEvents }));
      return;
    }
    if (update.action === "update_quest") {
      setStoryState(p => {
        const quests = [...(p.quests||[])];
        const idx = quests.findIndex(q => q.id === update.questId);
        if (idx >= 0) quests[idx] = { ...quests[idx], ...update };
        else quests.push({ id: update.questId, title: update.title, description: update.description, status: update.status || "Active" });
        return { ...p, quests };
      });
      return;
    }
    if (update.action === "update_npc") {
      setStoryState(p => {
        const npcs = [...(p.npcs||[])];
        const idx = npcs.findIndex(n => n.id === update.npcId);
        if (idx >= 0) npcs[idx] = { ...npcs[idx], ...update };
        else npcs.push({ id: update.npcId, name: update.name, location: update.location, status: update.status, description: update.description });
        return { ...p, npcs };
      });
      return;
    }
    if (update.action === "log_event") {
      setStoryState(p => ({ ...p, events: [...(p.events||[]), { id: Date.now(), timestamp: new Date().toISOString(), description: update.description }] }));
      return;
    }
    if (update.action === "add_shop_items") {
      setStoryState(p => {
        const shops = { ...(p.shops||VENDOR_INVENTORIES) };
        if (update.vendorName && Array.isArray(update.items)) {
          shops[update.vendorName] = [...(shops[update.vendorName]||[]), ...update.items.filter(ni => !(shops[update.vendorName]||[]).some(ei => ei.name === ni.name))];
        }
        return { ...p, shops };
      });
      return;
    }
    if (update.action === "add_to_inventory") {
      setCharacters(prev => prev.map(char => {
        if (char.name.toLowerCase() === (update.characterName||"").toLowerCase()) {
          const eq = [...(char.equipment||[])];
          const idx = eq.findIndex(i => i.name.toLowerCase() === (update.itemName||"").toLowerCase());
          if (idx >= 0) eq[idx] = { ...eq[idx], qty: (eq[idx].qty||1) + (update.quantity||1) };
          else eq.push({ name: update.itemName, qty: update.quantity||1, desc: update.description||"", category: "Gear", equipped: false, weight: 0 });
          return { ...char, equipment: eq };
        }
        return char;
      }));
      return;
    }

    // Sync HP to characters
    if ((update.action === "update_combatants" || update.action === "start") && update.combatants) {
      setCharacters(prev => {
        let changed = false;
        const next = prev.map(c => {
          const pu = update.combatants.find(u => u.id === c.id || u.name === c.name);
          if (pu && pu.hp !== undefined) { changed = true; return { ...c, hp: { ...c.hp, current: pu.hp, max: pu.maxHp ?? c.hp.max } }; }
          return c;
        });
        return changed ? next : prev;
      });
    }

    setCombatState(prev => {
      let s = { ...prev };
      switch(update.action) {
        case "start": {
          const seen = new Set();
          const uniq = (update.combatants||[]).map(c => {
            let id = c.id;
            while(seen.has(id)) id = `${id}_${Math.floor(Math.random()*1000)}`;
            seen.add(id);
            return { ...c, id, status: Array.isArray(c.status) ? c.status : [] };
          });
          s = { isActive:true, round:1, turn:0, combatants: uniq.sort((a,b) => b.initiative - a.initiative) };
          break;
        }
        case "end_combat": s = { isActive:false, round:1, turn:0, combatants:[] }; break;
        case "next_turn": {
          let t = s.turn + 1;
          if (t >= s.combatants.length) { t = 0; s = { ...s, round: s.round + 1 }; }
          s = { ...s, turn: t };
          break;
        }
        case "prev_turn": {
          let t = s.turn - 1;
          if (t < 0) { t = Math.max(0, s.combatants.length - 1); s = { ...s, round: Math.max(1, s.round - 1) }; }
          s = { ...s, turn: t };
          break;
        }
        case "update_combatants": {
          const combs = [...s.combatants];
          (update.combatants||[]).forEach(u => {
            let idx = combs.findIndex(c => c.id === u.id);
            if (idx === -1) idx = combs.findIndex(c => c.name === u.name);
            if (idx >= 0) combs[idx] = { ...combs[idx], ...u, status: Array.isArray(u.status) ? u.status : combs[idx].status || [] };
            else combs.push({ ...u, status: Array.isArray(u.status) ? u.status : [] });
          });
          s = { ...s, combatants: combs };
          break;
        }
        case "add_combatant": {
          let id = update.combatant.id || `npc_${Date.now()}`;
          while(s.combatants.some(c => c.id === id)) id = `${id}_${Math.floor(Math.random()*1000)}`;
          const status = Array.isArray(update.combatant.status) ? update.combatant.status : [];
          s = { ...s, combatants: [...s.combatants, { ...update.combatant, id, status }].sort((a,b) => b.initiative - a.initiative) };
          break;
        }
        case "remove_combatant": {
          const removeIdx = s.combatants.findIndex(c => c.id === update.targetId);
          if (removeIdx >= 0) {
            const combs = s.combatants.filter((_,i) => i !== removeIdx);
            let turn = s.turn;
            if (removeIdx < turn) turn--;
            else if (turn >= combs.length) turn = Math.max(0, combs.length - 1);
            s = { ...s, combatants: combs, turn };
          }
          break;
        }
        case "update_status": {
          const combs = s.combatants.map(c => {
            if (c.id !== update.targetId) return c;
            const cur = Array.isArray(c.status) ? c.status : [];
            return { ...c, status: update.add ? (cur.includes(update.status) ? cur : [...cur, update.status]) : cur.filter(x => x !== update.status) };
          });
          s = { ...s, combatants: combs };
          break;
        }
      }
      return s;
    });
  };

  // Auto-select character on turn change
  useEffect(() => {
    if (combatState.isActive && combatState.combatants.length > 0) {
      const active = combatState.combatants[combatState.turn];
      if (active) {
        const match = characters.find(c => c.id === active.id || c.name === active.name);
        if (match) setSelectedCharId(match.id);
      }
    }
  }, [combatState.turn, combatState.isActive]);

  const handleSendMessage = async () => {
    const text = input.trim();
    if (!text || isGenerating) return;
    const msgText = activeChar ? `{${activeChar.name}} ${text}` : text;
    const userMsg = { role: "user", content: msgText };
    setHistory(p => [...p, userMsg]);
    setInput("");
    setIsGenerating(true);

    const contextChars = characters.map(c => ({
      name: c.name, species: c.species, class: c.class, level: c.level,
      hp: `${c.hp.current}/${c.hp.max}`, ac: c.ac,
    }));

    const systemPrompt = `You are the Dungeon Master for a D&D 5e (2024 rules) game running "Dragons of Stormwreck Isle".

Current Location: ${storyState.location}
Recent Events: ${storyState.recentEvents}
Active Quests: ${JSON.stringify(storyState.quests)}
Known NPCs: ${JSON.stringify(storyState.npcs)}
Party: ${JSON.stringify(contextChars)}
Combat State: ${JSON.stringify(combatState)}

Campaign Module Context:
${CAMPAIGN_TEXT}

RULES:
1. Be descriptive, immersive, and fair. Ask for rolls when needed.
2. When damage is dealt, update HP using [COMBAT_UPDATE] blocks.
3. Keep responses focused and evocative (2-4 paragraphs max).
4. Use 2024 D&D rules (Weapon Mastery, Exhaustion 1-10, Inspiration).
5. Never ignore explicit damage reports — apply them immediately.
6. For the Merrow Encounter: trigger ONLY when party explicitly leaves for Stormwreck Isle.

SCRIPTED EVENT - Merrow Encounter:
TRIGGER: Players charter a ship or leave Neverwinter for Stormwreck Isle.
ACTION: Describe the journey, storm, then a Merrow boards demanding "400 gold or your lives" on behalf of the Scaled Queen.
RESOLUTION: Let players negotiate (DC 15, each success = -100gp), attack (roll initiative), or get creative.

COMBAT TRACKER MANAGEMENT:
Append JSON update blocks at the END of your response wrapped in [COMBAT_UPDATE]...[/COMBAT_UPDATE] tags.

Supported actions:
- "start": { "action":"start", "combatants": [...] }
- "end_combat": { "action":"end_combat" }
- "next_turn": { "action":"next_turn" }
- "update_combatants": { "action":"update_combatants", "combatants":[{"id":"x","hp":5}] }
- "add_combatant": { "action":"add_combatant", "combatant":{...} }
- "remove_combatant": { "action":"remove_combatant", "targetId":"x" }
- "update_status": { "action":"update_status", "targetId":"x", "status":"Poisoned", "add":true }
- "update_story_state": { "action":"update_story_state", "location":"...", "recentEvents":"..." }
- "update_quest": { "action":"update_quest", "questId":"q1", "title":"...", "description":"...", "status":"Active" }
- "update_npc": { "action":"update_npc", "npcId":"n1", "name":"...", "location":"...", "status":"Friendly", "description":"..." }
- "log_event": { "action":"log_event", "description":"..." }
- "add_to_inventory": { "action":"add_to_inventory", "characterName":"...", "itemName":"...", "quantity":1, "description":"..." }
- "add_shop_items": { "action":"add_shop_items", "vendorName":"...", "items":[{"name":"...","cost":"...","desc":"..."}] }

Example:
[COMBAT_UPDATE]
{"action":"start","combatants":[{"id":"c1","name":"Goblin","type":"monster","hp":7,"maxHp":7,"ac":15,"initiative":12,"status":[]}]}
[/COMBAT_UPDATE]

Shop location names (use EXACTLY):
- "Neverwinter - Port Docks"
- "Neverwinter - Protector's Enclave Market"
- "Neverwinter - Shining Knight Arms & Armor"
- "Neverwinter - The Beached Leviathan"
- "Dragon's Rest - Myla's Workshop"

IMPORTANT: All combatant IDs must be unique. Use m1, m2, m3 for monsters.`;

    // Build messages for API (exclude system messages from history)
    const apiMessages = history.filter(m => m.role !== "system").concat(userMsg).map(m => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content
    }));

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: CLAUDE_MODEL,
          max_tokens: 1000,
          system: systemPrompt,
          messages: apiMessages
        })
      });
      const data = await response.json();
      const fullText = data.content?.map(b => b.type === "text" ? b.text : "").join("") || "";

      // Parse [COMBAT_UPDATE] blocks
      const blockRegex = /\[COMBAT_UPDATE\]([\s\S]*?)\[\/COMBAT_UPDATE\]/g;
      let cleanText = fullText;
      let match;
      while ((match = blockRegex.exec(fullText)) !== null) {
        const jsonStr = match[1].trim();
        try {
          const parsed = JSON.parse(jsonStr);
          if (Array.isArray(parsed)) parsed.forEach(handleCombatUpdate);
          else handleCombatUpdate(parsed);
        } catch(e) {
          console.warn("Failed to parse combat update:", e);
        }
      }
      cleanText = fullText.replace(blockRegex, "").trim();
      if (cleanText) setHistory(p => [...p, { role: "assistant", content: cleanText }]);
    } catch(e) {
      addSystem(`Error connecting to DM: ${e.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoad = (slotId) => {
    const data = slotsData[slotId];
    if (!data) return;
    const merged = (data.characters||[]).map(lc => {
      const init = INITIAL_CHARACTERS.find(c => c.id === lc.id);
      return init ? { ...init, hp: lc.hp, currency: lc.currency, inspiration: lc.inspiration, exhaustion: lc.exhaustion, equipment: lc.equipment||init.equipment, spells: lc.spells||init.spells } : lc;
    });
    setCharacters(merged);
    setHistory(data.history||[]);
    setCombatState(data.combatState||{ isActive:false, round:1, turn:0, combatants:[] });
    setMapState(data.mapState||{ tokens:[] });
    setStoryState(data.storyState||{ location:"Neverwinter - Port Docks", recentEvents:"The party has just arrived at the docks.", quests:[], npcs:[], events:[], shops:VENDOR_INVENTORIES });
    setActiveSlot(slotId);
    if (merged.length > 0) setSelectedCharId(merged[0].id);
  };

  const handleNew = (slotId) => {
    const chars = JSON.parse(JSON.stringify(INITIAL_CHARACTERS));
    setCharacters(chars);
    setHistory([{ role:"assistant", content:'You stand on the salt-worn docks of Neverwinter, the Jewel of the North. Gulls cry overhead, sailors shout in three languages, and the smell of fish mingles with tar and roasting meat from the market stalls. \n\nA frantic merchant—red-faced, missing a boot—clutches your sleeve: "Adventurers! Thank the gods! The cloister of Dragon\'s Rest on Stormwreck Isle desperately needs help. Strange things in the water. The monks haven\'t sent a ship in weeks. I\'ll pay handsomely for anyone willing to charter passage!"\n\nYou have gold in your pockets and the city before you. The Protector\'s Enclave Market is nearby, as is the famous Shining Knight armory and the Beached Leviathan tavern.\n\n*What do you do?*' }]);
    setCombatState({ isActive:false, round:1, turn:0, combatants:[] });
    setMapState({ tokens:[] });
    setStoryState({ location:"Neverwinter - Port Docks", recentEvents:"The party has just arrived at the docks.", quests:[], npcs:[], events:[], shops:VENDOR_INVENTORIES });
    setActiveSlot(slotId);
    setSelectedCharId(chars[0].id);
  };

  const handleDelete = (slotId) => {
    localStorage.removeItem(SLOT_KEYS[slotId]);
    setSlotsData(p => { const n = {...p}; delete n[slotId]; return n; });
  };

  // ============ GAME MENU ============
  if (!activeSlot) {
    return (
      <div style={{ minHeight:"100vh", background:"#020617", display:"flex", alignItems:"center", justifyContent:"center", padding:24, fontFamily:"Georgia, serif" }}>
        <div style={{ maxWidth:900, width:"100%" }}>
          <div style={{ textAlign:"center", marginBottom:48 }}>
            <div style={{ fontSize:11, color:"#475569", letterSpacing:6, textTransform:"uppercase", marginBottom:12 }}>A Dungeon & Dragons Experience</div>
            <h1 style={{ fontSize:56, fontWeight:900, color:"#fff", margin:0, lineHeight:1 }}>
              DUNGEON <span style={{ color:"#dc2626" }}>TIME</span>
            </h1>
            <div style={{ width:120, height:2, background:"linear-gradient(90deg, transparent, #f59e0b, transparent)", margin:"20px auto" }} />
            <div style={{ color:"#64748b", fontSize:13, letterSpacing:2, textTransform:"uppercase" }}>Powered by Claude AI • Campaign Manager</div>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:20 }}>
            {[1,2,3].map(id => {
              const data = slotsData[id];
              return (
                <div key={id} style={{
                  background: data ? "#0f172a" : "transparent",
                  border: `2px ${data ? "solid #1e293b" : "dashed #1e293b"}`,
                  borderRadius:20, overflow:"hidden", minHeight:280,
                  display:"flex", flexDirection:"column"
                }}>
                  <div style={{ padding:"16px 20px 0", color:"#334155", fontSize:10, fontFamily:"monospace", letterSpacing:2, textTransform:"uppercase" }}>Save Slot {id}</div>
                  {data ? (
                    <>
                      <div style={{ flex:1, padding:20, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12 }}>
                        <div style={{ fontSize:32 }}>📖</div>
                        <div style={{ color:"#e2e8f0", fontWeight:"bold", fontSize:16 }}>Campaign {id}</div>
                        <div style={{ color:"#475569", fontSize:11, fontFamily:"monospace" }}>{new Date(data.lastSaved).toLocaleDateString()}</div>
                        <div style={{ display:"flex", gap:-4 }}>
                          {(data.characters||[]).map((c,i) => (
                            <div key={i} title={c.name} style={{ width:32, height:32, borderRadius:"50%", background:c.avatarColor||"#4b5563", border:"2px solid #0f172a", display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontSize:12, fontWeight:"bold", marginLeft: i > 0 ? -8 : 0 }}>{c.name[0]}</div>
                          ))}
                        </div>
                        <div style={{ color:"#475569", fontSize:11 }}>📍 {data.storyState?.location || "Neverwinter"}</div>
                      </div>
                      <div style={{ padding:16, borderTop:"1px solid #1e293b", display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                        <button onClick={() => handleLoad(id)} style={{ gridColumn:"span 2", padding:"12px", background:"#f1f5f9", color:"#0f172a", border:"none", borderRadius:10, fontWeight:"900", cursor:"pointer", fontSize:13, letterSpacing:1, textTransform:"uppercase" }}>▶ Continue</button>
                        <button onClick={() => handleNew(id)} style={{ padding:"8px", background:"#0f172a", color:"#64748b", border:"1px solid #1e293b", borderRadius:8, cursor:"pointer", fontSize:11, fontWeight:"bold" }}>⟳ Reset</button>
                        <button onClick={() => handleDelete(id)} style={{ padding:"8px", background:"#0f172a", color:"#64748b", border:"1px solid #1e293b", borderRadius:8, cursor:"pointer", fontSize:11, fontWeight:"bold" }}>🗑 Delete</button>
                      </div>
                    </>
                  ) : (
                    <button onClick={() => handleNew(id)} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12, background:"none", border:"none", cursor:"pointer", color:"#334155", transition:"color 0.2s" }}
                      onMouseEnter={e => e.currentTarget.style.color="#f59e0b"}
                      onMouseLeave={e => e.currentTarget.style.color="#334155"}
                    >
                      <div style={{ width:64, height:64, border:"2px dashed currentColor", borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, transition:"all 0.2s" }}>+</div>
                      <span style={{ fontSize:11, fontWeight:"bold", textTransform:"uppercase", letterSpacing:2 }}>New Campaign</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ============ MAIN GAME ============
  const hasShop = (storyState.shops||VENDOR_INVENTORIES)[storyState.location];
  const tabs = ["actions","spells","inventory","skills","features",...(hasShop ? ["shop"] : [])];
  const getSpellMod = (char) => {
    if (!char) return 0;
    if (["Cleric","Druid","Ranger"].includes(char.class)) return Math.floor((char.stats.wis - 10) / 2);
    if (["Bard","Paladin","Sorcerer","Warlock"].includes(char.class)) return Math.floor((char.stats.cha - 10) / 2);
    return Math.floor((char.stats.int - 10) / 2);
  };

  return (
    <div style={{ display:"flex", height:"100vh", background:"#020617", color:"#e2e8f0", fontFamily:"'Segoe UI', system-ui, sans-serif", overflow:"hidden" }}>
      {/* LEFT: Party Sidebar */}
      <div style={{ width:220, borderRight:"1px solid #1e293b", background:"#0a0f1a", display:"flex", flexDirection:"column", flexShrink:0 }}>
        <div style={{ padding:"14px 12px 10px", borderBottom:"1px solid #1e293b", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <span style={{ fontWeight:"900", color:"#f59e0b", fontSize:14, letterSpacing:1 }}>🛡 Party</span>
          <div style={{ display:"flex", gap:6 }}>
            <button title="Short Rest" onClick={() => addSystem("The party takes a Short Rest.")} style={{ background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:14 }}>☕</button>
            <button title="Long Rest" onClick={() => {
              if (activeChar) {
                updateCharacter(activeChar.id, { hp: { ...activeChar.hp, current: activeChar.hp.max }, spells: { ...activeChar.spells, slots: Object.fromEntries(Object.entries(activeChar.spells.slots).map(([k,v]) => [k, { ...v, used:0 }])) } });
                addSystem(`${activeChar.name} takes a Long Rest. HP and slots restored.`);
              }
            }} style={{ background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:14 }}>🌙</button>
            <button title="Back to Menu" onClick={() => setActiveSlot(null)} style={{ background:"none", border:"none", color:"#475569", cursor:"pointer", fontSize:14 }}>⬅</button>
          </div>
        </div>
        <div style={{ flex:1, overflowY:"auto", padding:8 }}>
          {characters.map(char => (
            <div key={char.id} onClick={() => setSelectedCharId(char.id)} style={{
              padding:"10px 10px", borderRadius:10, marginBottom:8, cursor:"pointer",
              border:`1px solid ${selectedCharId === char.id ? "#22c55e" : "#1e293b"}`,
              background: selectedCharId === char.id ? "#0a1f0d" : "#0f172a",
              transition:"all 0.2s"
            }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                <div style={{ width:34, height:34, borderRadius:"50%", background:char.avatarColor, display:"flex", alignItems:"center", justifyContent:"center", color:"#fff", fontWeight:"900", fontSize:14, border:"2px solid #0a0f1a" }}>{char.name[0]}</div>
                <div>
                  <div style={{ fontWeight:"bold", fontSize:13, color:"#e2e8f0" }}>{char.name}</div>
                  <div style={{ fontSize:10, color:"#475569", textTransform:"uppercase", letterSpacing:0.5 }}>Lv{char.level} {char.class}</div>
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:4 }}>
                {[["HP",`${char.hp.current}/${char.hp.max}`, char.hp.current < char.hp.max/2 ? "#ef4444" : "#22c55e"],["AC",char.ac,"#60a5fa"],["Init",`${char.initiative>=0?"+":""}${char.initiative}`,"#f59e0b"]].map(([l,v,c]) => (
                  <div key={l} style={{ background:"#0a0f1a", borderRadius:6, padding:"4px 0", textAlign:"center" }}>
                    <div style={{ fontSize:8, color:"#475569", textTransform:"uppercase", fontWeight:"bold" }}>{l}</div>
                    <div style={{ fontSize:12, fontWeight:"bold", color:c }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CENTER: Character Sheet / Map / Dashboard */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:0, overflow:"hidden" }}>
        {/* Header */}
        <div style={{ height:52, background:"#0a0f1a", borderBottom:"1px solid #1e293b", display:"flex", alignItems:"center", padding:"0 16px", gap:12, flexShrink:0 }}>
          {activeChar && (
            <div style={{ display:"flex", alignItems:"center", gap:10, flex:1, minWidth:0 }}>
              <span style={{ fontWeight:"900", fontSize:16, color:"#fff", fontFamily:"Georgia, serif" }}>{activeChar.name}</span>
              <span style={{ fontSize:11, color:"#475569" }}>Lv{activeChar.level} {activeChar.species} {activeChar.class}</span>
              <span style={{ fontSize:10, color:"#64748b", background:"#0f172a", border:"1px solid #1e293b", borderRadius:12, padding:"2px 8px" }}>📍 {storyState.location}</span>
            </div>
          )}
          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
            {/* Roll mode */}
            <div style={{ display:"flex", background:"#0f172a", border:"1px solid #1e293b", borderRadius:6, overflow:"hidden" }}>
              {[["ADV","advantage","#166534"],["NRM","normal","#1e293b"],["DIS","disadvantage","#7f1d1d"]].map(([label, mode, bg]) => (
                <button key={mode} onClick={() => setRollMode(mode)} style={{ padding:"4px 8px", background: rollMode===mode ? bg : "transparent", color: rollMode===mode ? "#fff" : "#64748b", border:"none", cursor:"pointer", fontSize:10, fontWeight:"bold", transition:"all 0.15s" }}>{label}</button>
              ))}
            </div>
            {/* Inspiration */}
            {activeChar && (
              <button onClick={() => updateCharacter(activeChar.id, { inspiration: !activeChar.inspiration })} style={{ padding:"4px 10px", background: activeChar.inspiration ? "#78350f" : "#0f172a", border:`1px solid ${activeChar.inspiration ? "#f59e0b" : "#1e293b"}`, borderRadius:6, color: activeChar.inspiration ? "#f59e0b" : "#475569", fontSize:11, fontWeight:"bold", cursor:"pointer", transition:"all 0.2s" }}>✨ {activeChar.inspiration ? "Inspired" : "Inspire"}</button>
            )}
            {/* View toggles */}
            {[["📋","sheet"],["🗺","map"],["📖","dashboard"]].map(([icon, mode]) => (
              <button key={mode} onClick={() => setViewMode(mode)} style={{ padding:"5px 8px", background: viewMode===mode ? "#1e293b" : "transparent", border:`1px solid ${viewMode===mode ? "#475569" : "#1e293b"}`, borderRadius:6, color: viewMode===mode ? "#fff" : "#475569", fontSize:14, cursor:"pointer", transition:"all 0.15s" }}>{icon}</button>
            ))}
            <button onClick={() => setShowCombat(p => !p)} style={{ padding:"5px 8px", background: showCombat ? "#1e293b" : "transparent", border:`1px solid ${showCombat ? "#475569" : "#1e293b"}`, borderRadius:6, color: showCombat ? "#fff" : "#475569", fontSize:14, cursor:"pointer" }}>⚔️</button>
            <button onClick={() => setShowChat(p => !p)} style={{ padding:"5px 8px", background: showChat ? "#1e293b" : "transparent", border:`1px solid ${showChat ? "#475569" : "#1e293b"}`, borderRadius:6, color: showChat ? "#fff" : "#475569", fontSize:14, cursor:"pointer" }}>💬</button>
            {/* TTS Auto-Speak Toggle */}
            <button
              onClick={() => { setAutoSpeak(p => { if (p) stop(); return !p; }); }}
              title={autoSpeak ? "Auto-narration ON — click to disable" : "Enable auto-narration of DM responses"}
              style={{
                padding:"5px 9px", borderRadius:6, fontSize:11, fontWeight:"bold",
                cursor:"pointer", letterSpacing:0.5, transition:"all 0.2s",
                background: autoSpeak ? "#78350f" : "transparent",
                border: `1px solid ${autoSpeak ? "#f59e0b" : "#1e293b"}`,
                color: autoSpeak ? "#fbbf24" : "#475569",
                display:"flex", alignItems:"center", gap:5,
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
                {autoSpeak && <path d="M14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>}
              </svg>
              {autoSpeak ? "AUTO" : "TTS"}
            </button>
          </div>
        </div>

        {/* Main content area */}
        <div style={{ flex:1, display:"flex", overflow:"hidden" }}>
          {/* Sheet/Map/Dashboard */}
          <div style={{ flex:1, overflowY:"auto", minWidth:0 }}>
            {viewMode === "map" ? (
              <BattleMap characters={characters} combatState={combatState} mapState={mapState} onUpdateMapState={(updates) => setMapState(p => ({ ...p, ...updates }))} />
            ) : viewMode === "dashboard" ? (
              <div style={{ padding:24, maxWidth:800, margin:"0 auto" }}>
                <h2 style={{ color:"#f59e0b", fontFamily:"Georgia, serif", fontSize:22, marginBottom:20, borderBottom:"1px solid #1e293b", paddingBottom:12 }}>📖 Campaign Dashboard</h2>
                <div style={{ display:"flex", gap:8, marginBottom:20, borderBottom:"1px solid #1e293b", paddingBottom:0 }}>
                  {["quests","npcs","events"].map(t => (
                    <button key={t} onClick={() => setDashTab(t)} style={{ padding:"8px 16px", background:"none", border:"none", borderBottom:`2px solid ${dashTab===t?"#f59e0b":"transparent"}`, color: dashTab===t ? "#f59e0b" : "#64748b", cursor:"pointer", fontWeight:"bold", fontSize:12, textTransform:"uppercase", letterSpacing:1, marginBottom:-1 }}>{t}</button>
                  ))}
                </div>
                {dashTab === "quests" && (
                  <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                    {storyState.quests.length === 0 ? (
                      <div style={{ color:"#334155", textAlign:"center", padding:40, fontSize:13, fontStyle:"italic" }}>No quests yet. Talk to NPCs to begin!</div>
                    ) : storyState.quests.map((q, i) => (
                      <div key={i} style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:12, padding:16 }}>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                          <div style={{ fontWeight:"bold", color:"#e2e8f0", fontSize:15 }}>{q.title}</div>
                          <span style={{ fontSize:10, fontWeight:"bold", textTransform:"uppercase", padding:"2px 8px", borderRadius:12, background: q.status==="Completed"?"#14532d":q.status==="Failed"?"#7f1d1d":"#78350f", color: q.status==="Completed"?"#86efac":q.status==="Failed"?"#fca5a5":"#fcd34d" }}>{q.status}</span>
                        </div>
                        <div style={{ color:"#94a3b8", fontSize:13 }}>{q.description}</div>
                      </div>
                    ))}
                  </div>
                )}
                {dashTab === "npcs" && (
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                    {storyState.npcs.length === 0 ? (
                      <div style={{ color:"#334155", textAlign:"center", padding:40, fontSize:13, fontStyle:"italic", gridColumn:"span 2" }}>No known NPCs yet.</div>
                    ) : storyState.npcs.map((n, i) => (
                      <div key={i} style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:12, padding:14 }}>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:4 }}>
                          <div style={{ fontWeight:"bold", color:"#e2e8f0" }}>{n.name}</div>
                          <span style={{ fontSize:9, fontWeight:"bold", textTransform:"uppercase", padding:"2px 6px", borderRadius:8, background: n.status==="Friendly"?"#14532d":n.status==="Hostile"?"#7f1d1d":"#1e293b", color: n.status==="Friendly"?"#86efac":n.status==="Hostile"?"#fca5a5":"#94a3b8" }}>{n.status}</span>
                        </div>
                        <div style={{ color:"#475569", fontSize:11, marginBottom:6 }}>📍 {n.location}</div>
                        <div style={{ color:"#94a3b8", fontSize:12 }}>{n.description}</div>
                      </div>
                    ))}
                  </div>
                )}
                {dashTab === "events" && (
                  <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                    {storyState.events?.length === 0 ? (
                      <div style={{ color:"#334155", textAlign:"center", padding:40, fontSize:13, fontStyle:"italic" }}>No events yet.</div>
                    ) : (storyState.events||[]).map((ev, i) => (
                      <div key={i} style={{ display:"flex", gap:12, background:"#0f172a", border:"1px solid #1e293b", borderRadius:10, padding:12 }}>
                        <div style={{ color:"#f59e0b", fontSize:18, marginTop:2 }}>⏰</div>
                        <div>
                          <div style={{ color:"#475569", fontSize:10, marginBottom:4, fontFamily:"monospace" }}>{new Date(ev.timestamp).toLocaleString()}</div>
                          <div style={{ color:"#94a3b8", fontSize:13 }}>{ev.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : activeChar ? (
              <div style={{ display:"flex", flexDirection:"column", height:"100%" }}>
                {/* Stats row */}
                <div style={{ background:"#0a0f1a", borderBottom:"1px solid #1e293b", padding:"12px 16px" }}>
                  <div style={{ display:"flex", gap:8, justifyContent:"center", marginBottom:10 }}>
                    {Object.entries(activeChar.stats).map(([key, val]) => (
                      <StatBlock key={key} label={key.toUpperCase()} value={val} onClick={(l, mod) => {
                        performRoll(mod, (roll, rollText, total, flavor) => `${flavor}${activeChar.name} ${l} check: ${rollText}+${mod}=${total}`);
                      }} />
                    ))}
                  </div>
                  {/* Quick stats */}
                  <div style={{ display:"flex", gap:16, justifyContent:"center", fontSize:11 }}>
                    {[["Prof",`+${activeChar.proficiency}`,"#94a3b8"],["Speed",`${activeChar.speed}ft`,"#94a3b8"],["Pass.Per",10+(activeChar.skills?.find(s=>s.name==="Perception")?.mod||0),"#94a3b8"],...(["Cleric","Wizard","Sorcerer","Bard","Druid","Warlock"].includes(activeChar.class)?[["Spell DC",8+activeChar.proficiency+getSpellMod(activeChar),"#c084fc"],["Spell Atk",`+${activeChar.proficiency+getSpellMod(activeChar)}`,"#c084fc"]]:[] )].map(([l,v,c]) => (
                      <div key={l} style={{ textAlign:"center" }}>
                        <div style={{ color:"#475569", fontSize:9, textTransform:"uppercase" }}>{l}</div>
                        <div style={{ fontWeight:"bold", color:c }}>{v}</div>
                      </div>
                    ))}
                    {/* HP editor */}
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <div style={{ textAlign:"center" }}>
                        <div style={{ color:"#475569", fontSize:9, textTransform:"uppercase" }}>HP</div>
                        <div style={{ display:"flex", alignItems:"center", gap:4 }}>
                          <button onClick={() => updateCharacter(activeChar.id, { hp: { ...activeChar.hp, current: Math.max(0, activeChar.hp.current - 1) } })} style={{ color:"#ef4444", background:"none", border:"none", cursor:"pointer", fontSize:14 }}>−</button>
                          <span style={{ fontWeight:"bold", color: activeChar.hp.current < activeChar.hp.max/2 ? "#ef4444" : "#22c55e", fontSize:13, fontFamily:"monospace" }}>{activeChar.hp.current}/{activeChar.hp.max}</span>
                          <button onClick={() => updateCharacter(activeChar.id, { hp: { ...activeChar.hp, current: Math.min(activeChar.hp.max, activeChar.hp.current + 1) } })} style={{ color:"#22c55e", background:"none", border:"none", cursor:"pointer", fontSize:14 }}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div style={{ display:"flex", background:"#0a0f1a", borderBottom:"1px solid #1e293b", flexShrink:0 }}>
                  {tabs.map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)} style={{
                      flex:1, padding:"10px 4px", background:"none", border:"none",
                      borderBottom:`2px solid ${activeTab===tab?"#f59e0b":"transparent"}`,
                      color: activeTab===tab ? "#f59e0b" : "#475569",
                      cursor:"pointer", fontSize:10, fontWeight:"bold", textTransform:"uppercase", letterSpacing:0.5,
                      transition:"all 0.15s"
                    }}>{tab}</button>
                  ))}
                </div>

                {/* Tab content */}
                <div style={{ flex:1, overflowY:"auto", padding:16 }}>
                  {activeTab === "actions" && (
                    <div>
                      <div style={{ marginBottom:16 }}>
                        <div style={{ color:"#475569", fontSize:10, fontWeight:"bold", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Common Actions</div>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:6 }}>
                          {["Attack","Dash","Disengage","Dodge","Help","Hide","Ready","Search","Utilize","Magic","Study","Influence"].map(a => (
                            <button key={a} onClick={() => setInput(p => `${p} Takes the ${a} action.`.trim())} style={{
                              padding:"8px 4px", background:"#0f172a", border:"1px solid #1e293b", borderRadius:8,
                              color:"#94a3b8", fontSize:11, fontWeight:"bold", cursor:"pointer", transition:"all 0.15s"
                            }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor="#f59e0b"; e.currentTarget.style.color="#f59e0b"; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor="#1e293b"; e.currentTarget.style.color="#94a3b8"; }}
                            >{a}</button>
                          ))}
                        </div>
                      </div>
                      <div style={{ color:"#475569", fontSize:10, fontWeight:"bold", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Attacks</div>
                      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                        {activeChar.attacks.map((atk, i) => (
                          <button key={i} onClick={() => {
                            performRoll(atk.bonus, (roll, rollText, total, flavor) => {
                              const isCrit = roll === 20;
                              const dmg = rollDamageString(atk.damage, isCrit);
                              return `${flavor}Attacks with ${atk.name}: ${rollText}+${atk.bonus}=${total}${isCrit?" CRIT!":""} Dmg ${dmg.text} ${atk.type}.`;
                            });
                          }} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 14px", background:"#0f172a", border:"1px solid #1e293b", borderRadius:10, cursor:"pointer", transition:"all 0.15s", textAlign:"left" }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor="#f59e0b55"; e.currentTarget.style.background="#1c1407"; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor="#1e293b"; e.currentTarget.style.background="#0f172a"; }}
                          >
                            <div>
                              <div style={{ fontWeight:"bold", color:"#e2e8f0", fontSize:13 }}>{atk.name}</div>
                              <div style={{ fontSize:10, color:"#475569" }}>{atk.type}{atk.mastery ? ` • ${atk.mastery}` : ""}</div>
                              {atk.range && <div style={{ fontSize:10, color:"#334155" }}>{atk.range}</div>}
                            </div>
                            <div style={{ textAlign:"right" }}>
                              <div style={{ fontWeight:"bold", color:"#f59e0b", fontFamily:"monospace" }}>+{atk.bonus}</div>
                              <div style={{ fontSize:11, color:"#64748b" }}>{atk.damage}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === "spells" && (
                    <div>
                      {activeChar.spells.cantrips.length > 0 && (
                        <div style={{ marginBottom:16 }}>
                          <div style={{ color:"#475569", fontSize:10, fontWeight:"bold", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Cantrips</div>
                          <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                            {activeChar.spells.cantrips.map((sp, i) => (
                              <button key={i} onClick={() => {
                                if (sp.type?.includes("Attack") && sp.damage) {
                                  const mod = getSpellMod(activeChar) + activeChar.proficiency;
                                  performRoll(mod, (roll, rollText, total, flavor) => {
                                    const isCrit = roll === 20;
                                    const dmg = rollDamageString(sp.damage, isCrit);
                                    return `${flavor}Casts ${sp.name}: ${rollText}+${mod}=${total}${isCrit?" CRIT!":""} Dmg ${dmg.text}.`;
                                  });
                                } else { setInput(p => `${p} Casts ${sp.name}.`.trim()); }
                              }} style={{ padding:"10px 12px", background:"#0f172a", border:"1px solid #1e293b", borderRadius:8, cursor:"pointer", textAlign:"left", transition:"all 0.15s" }}
                              onMouseEnter={e => { e.currentTarget.style.borderColor="#a855f7"; }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor="#1e293b"; }}
                              >
                                <div style={{ fontWeight:"bold", color:"#e2e8f0", fontSize:13 }}>{sp.name}</div>
                                <div style={{ fontSize:10, color:"#7c3aed" }}>{sp.type}{sp.damage ? ` • ${sp.damage}` : ""}</div>
                                {sp.desc && <div style={{ fontSize:10, color:"#475569" }}>{sp.desc}</div>}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {Object.keys(activeChar.spells).filter(k => k.startsWith("lvl")).sort().map(lvlKey => {
                        const lvlNum = parseInt(lvlKey.replace("lvl",""));
                        const slotData = activeChar.spells.slots[lvlNum];
                        if (!slotData || slotData.max === 0) return null;
                        const remaining = slotData.max - slotData.used;
                        return (
                          <div key={lvlKey} style={{ marginBottom:16 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
                              <div style={{ color:"#475569", fontSize:10, fontWeight:"bold", textTransform:"uppercase", letterSpacing:1 }}>Level {lvlNum} Spells</div>
                              <div style={{ display:"flex", gap:3 }}>
                                {Array.from({ length: slotData.max }).map((_, si) => (
                                  <div key={si} style={{ width:10, height:10, borderRadius:"50%", background: si < remaining ? "#a855f7" : "#1e293b", border:"1px solid #334155" }} />
                                ))}
                              </div>
                              <button onClick={() => { const ns = { ...activeChar.spells.slots }; if (ns[lvlNum].used < ns[lvlNum].max) ns[lvlNum].used++; updateCharacter(activeChar.id, { spells: { ...activeChar.spells, slots: ns } }); }} style={{ color:"#475569", background:"none", border:"none", cursor:"pointer", fontSize:11 }}>−slot</button>
                              <button onClick={() => { const ns = { ...activeChar.spells.slots }; if (ns[lvlNum].used > 0) ns[lvlNum].used--; updateCharacter(activeChar.id, { spells: { ...activeChar.spells, slots: ns } }); }} style={{ color:"#475569", background:"none", border:"none", cursor:"pointer", fontSize:11 }}>+slot</button>
                            </div>
                            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                              {activeChar.spells[lvlKey].map((sp, i) => (
                                <button key={i} onClick={() => {
                                  if (remaining === 0) { addSystem("No spell slots remaining!"); return; }
                                  const ns = { ...activeChar.spells.slots }; ns[lvlNum].used++;
                                  updateCharacter(activeChar.id, { spells: { ...activeChar.spells, slots: ns } });
                                  if ((sp.type?.includes("Attack") || sp.type?.includes("Save")) && sp.damage) {
                                    const mod = getSpellMod(activeChar) + activeChar.proficiency;
                                    if (sp.type?.includes("Attack")) {
                                      performRoll(mod, (roll, rollText, total, flavor) => {
                                        const isCrit = roll === 20;
                                        const dmg = rollDamageString(sp.damage, isCrit);
                                        return `${flavor}Casts ${sp.name} (Lvl${lvlNum}): ${rollText}+${mod}=${total}${isCrit?" CRIT!":""} Dmg ${dmg.text}.`;
                                      });
                                    } else {
                                      const dc = 8 + mod;
                                      const dmg = rollDamageString(sp.damage);
                                      setInput(p => `${p} Casts ${sp.name} (Lvl${lvlNum}), DC${dc}. Dmg ${dmg.text}.`.trim());
                                    }
                                  } else { setInput(p => `${p} Casts ${sp.name} (Lvl${lvlNum}).`.trim()); }
                                }} style={{ padding:"10px 12px", background:"#0f172a", border:"1px solid #1e293b", borderRadius:8, cursor:"pointer", textAlign:"left", opacity: remaining===0 ? 0.4 : 1, transition:"all 0.15s" }}
                                onMouseEnter={e => { if (remaining > 0) e.currentTarget.style.borderColor="#a855f7"; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor="#1e293b"; }}
                                >
                                  <div style={{ fontWeight:"bold", color:"#e2e8f0", fontSize:13 }}>{sp.name}</div>
                                  <div style={{ fontSize:10, color:"#7c3aed" }}>{sp.type}{sp.damage ? ` • ${sp.damage}` : ""}</div>
                                  {sp.desc && <div style={{ fontSize:10, color:"#475569" }}>{sp.desc}</div>}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeTab === "inventory" && (
                    <div>
                      {/* Currency */}
                      <div style={{ background:"#0f172a", border:"1px solid #1e293b", borderRadius:10, padding:14, marginBottom:16 }}>
                        <div style={{ color:"#475569", fontSize:10, fontWeight:"bold", textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>💰 Wealth</div>
                        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 }}>
                          {Object.entries(activeChar.currency).map(([type, amount]) => (
                            <div key={type} style={{ textAlign:"center" }}>
                              <div style={{ color:"#475569", fontSize:9, textTransform:"uppercase", marginBottom:4 }}>{type}</div>
                              <input type="number" value={amount} onChange={e => updateCharacter(activeChar.id, { currency: { ...activeChar.currency, [type]: Math.max(0, parseInt(e.target.value)||0) } })} style={{ ...inputStyle, textAlign:"center", fontWeight:"bold", color:"#f59e0b" }} />
                            </div>
                          ))}
                        </div>
                      </div>
                      {/* Equipment */}
                      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                        {activeChar.equipment.map((item, i) => (
                          <div key={i} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 12px", background:"#0f172a", border:`1px solid ${item.equipped?"#78350f":"#1e293b"}`, borderRadius:10, gap:10 }}>
                            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                              <div style={{ width:32, height:32, borderRadius:8, background: item.equipped ? "#78350f" : "#1e293b", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>
                                {item.category==="Weapon"?"⚔️":item.category==="Armor"?"🛡":item.category==="Consumable"?"🧪":"🎒"}
                              </div>
                              <div>
                                <div style={{ fontSize:12, fontWeight:"bold", color:"#e2e8f0" }}>{item.name}{item.qty > 1 ? ` ×${item.qty}` : ""}</div>
                                {item.desc && <div style={{ fontSize:10, color:"#475569" }}>{item.desc}</div>}
                                <div style={{ fontSize:9, color:"#334155", textTransform:"uppercase" }}>{item.category} • {item.weight}lb</div>
                              </div>
                            </div>
                            <div style={{ display:"flex", gap:4 }}>
                              {["Weapon","Armor","Gear"].includes(item.category) && (
                                <button onClick={() => { const eq = [...activeChar.equipment]; eq[i] = { ...eq[i], equipped: !eq[i].equipped }; updateCharacter(activeChar.id, { equipment: eq }); }} style={{ padding:"4px 8px", background: item.equipped ? "#1e293b" : "#78350f20", border:`1px solid ${item.equipped?"#1e293b":"#78350f"}`, borderRadius:6, color: item.equipped ? "#475569" : "#f59e0b", fontSize:10, cursor:"pointer", fontWeight:"bold" }}>
                                  {item.equipped ? "Unequip" : "Equip"}
                                </button>
                              )}
                              <button onClick={() => updateCharacter(activeChar.id, { equipment: activeChar.equipment.filter((_,n) => n !== i) })} style={{ padding:"4px 6px", background:"none", border:"none", color:"#334155", cursor:"pointer", fontSize:13, transition:"color 0.15s" }}
                              onMouseEnter={e => e.currentTarget.style.color="#ef4444"}
                              onMouseLeave={e => e.currentTarget.style.color="#334155"}
                              >🗑</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === "skills" && (
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:4 }}>
                      {activeChar.skills.map((sk) => (
                        <button key={sk.name} onClick={() => { performRoll(sk.mod, (roll, rollText, total, flavor) => `${flavor}${sk.name} check: ${rollText}+${sk.mod}=${total}`); }} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 10px", background:"none", border:"none", borderRadius:6, cursor:"pointer", textAlign:"left", transition:"background 0.15s" }}
                        onMouseEnter={e => e.currentTarget.style.background="#0f172a"}
                        onMouseLeave={e => e.currentTarget.style.background="none"}
                        >
                          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                            <div style={{ width:6, height:6, borderRadius:"50%", background: sk.expert ? "#f59e0b" : sk.prof ? "#64748b" : "transparent", border: sk.expert||sk.prof ? "none" : "1px solid #334155" }} />
                            <span style={{ fontSize:12, color:"#94a3b8" }}>{sk.name}</span>
                          </div>
                          <span style={{ fontSize:12, fontWeight:"bold", fontFamily:"monospace", color:"#f59e0b" }}>{sk.mod>=0?"+":""}{sk.mod}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {activeTab === "features" && (
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {activeChar.features.map((feat, i) => (
                        <div key={i} style={{ padding:"12px 14px", background:"#0f172a", border:"1px solid #1e293b", borderRadius:10 }}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:4 }}>
                            <div style={{ fontWeight:"bold", color:"#e2e8f0", fontSize:13 }}>{feat.name}</div>
                            <span style={{ fontSize:9, padding:"2px 6px", background:"#1e293b", border:"1px solid #334155", borderRadius:4, color:"#64748b", textTransform:"uppercase", fontWeight:"bold" }}>{feat.type}</span>
                          </div>
                          <div style={{ fontSize:12, color:"#64748b", lineHeight:1.5 }}>{feat.desc}</div>
                          {feat.action && (
                            <button onClick={() => {
                              const { roll } = feat.action;
                              if (roll) {
                                const match = roll.replace(/\s/g,'').match(/(\d+)d(\d+)(?:([+-])(\d+))?/);
                                if (match) {
                                  let total = 0;
                                  const count = parseInt(match[1]), sides = parseInt(match[2]);
                                  const sign = match[3]==='-'?-1:1, mod = match[4]?parseInt(match[4])*sign:0;
                                  for (let j=0;j<count;j++) total += rollDie(sides);
                                  total += feat.name.includes("Second Wind") ? activeChar.level : mod;
                                  if (feat.action.type === "SelfHeal" || feat.action.type === "Heal") {
                                    updateCharacter(activeChar.id, { hp: { ...activeChar.hp, current: Math.min(activeChar.hp.max, activeChar.hp.current + total) } });
                                    setInput(p => `${p} Used ${feat.name}: healed ${total} HP.`.trim());
                                  } else if (feat.action.type === "Damage") {
                                    setInput(p => `${p} Used ${feat.name}: ${total} extra damage.`.trim());
                                  }
                                  playDice();
                                }
                              }
                            }} style={{ marginTop:8, width:"100%", padding:"6px", background:"#1e293b", border:"none", borderRadius:6, color:"#94a3b8", fontSize:11, cursor:"pointer", fontWeight:"bold", transition:"all 0.15s" }}
                            onMouseEnter={e => { e.currentTarget.style.background="#78350f20"; e.currentTarget.style.color="#f59e0b"; }}
                            onMouseLeave={e => { e.currentTarget.style.background="#1e293b"; e.currentTarget.style.color="#94a3b8"; }}
                            >🎲 {feat.action.label}</button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === "shop" && hasShop && (
                    <div>
                      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
                        <div style={{ fontWeight:"bold", color:"#f59e0b", fontSize:14 }}>🏪 {storyState.location.split(" - ")[1] || "Shop"}</div>
                        <div style={{ fontSize:12, color:"#94a3b8" }}>💰 {activeChar.currency.gp} gp</div>
                      </div>
                      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                        {(storyState.shops||VENDOR_INVENTORIES)[storyState.location].map((item, i) => (
                          <div key={i} style={{ padding:"12px 14px", background:"#0f172a", border:"1px solid #1e293b", borderRadius:10 }}>
                            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:6 }}>
                              <div>
                                <div style={{ fontWeight:"bold", color:"#e2e8f0", fontSize:13 }}>{item.name}</div>
                                {item.desc && <div style={{ fontSize:11, color:"#475569" }}>{item.desc}</div>}
                              </div>
                              <span style={{ color:"#fbbf24", fontWeight:"bold", fontSize:12, background:"#78350f20", padding:"2px 8px", borderRadius:6, border:"1px solid #78350f40", whiteSpace:"nowrap" }}>{item.cost}</span>
                            </div>
                            <button onClick={() => {
                              const match = String(item.cost).match(/(\d+)\s*(gp|sp|cp|pp)/i);
                              if (!match) return;
                              const val = parseInt(match[1]), type = match[2].toLowerCase();
                              const costGp = type==="pp"?val*10:type==="gp"?val:type==="sp"?val/10:val/100;
                              if (activeChar.currency.gp < costGp) { alert("Not enough gold!"); return; }
                              const newEq = [...activeChar.equipment];
                              const idx = newEq.findIndex(e => e.name.toLowerCase() === item.name.toLowerCase());
                              if (idx >= 0) newEq[idx] = { ...newEq[idx], qty: (newEq[idx].qty||1)+1 };
                              else newEq.push({ name:item.name, qty:1, desc:item.desc||"", equipped:false, weight:0, category:"Gear" });
                              updateCharacter(activeChar.id, { currency: { ...activeChar.currency, gp: activeChar.currency.gp - costGp }, equipment: newEq });
                              setInput(p => `${p} ${activeChar.name} purchases ${item.name} for ${item.cost}.`.trim());
                            }} style={{ width:"100%", padding:"6px", background:"#1e293b", border:"none", borderRadius:6, color:"#94a3b8", fontSize:11, cursor:"pointer", fontWeight:"bold", transition:"all 0.15s" }}
                            onMouseEnter={e => { e.currentTarget.style.background="#78350f20"; e.currentTarget.style.color="#f59e0b"; }}
                            onMouseLeave={e => { e.currentTarget.style.background="#1e293b"; e.currentTarget.style.color="#94a3b8"; }}
                            >🛒 Buy</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>

          {/* COMBAT TRACKER */}
          {showCombat && (
            <div style={{ width:260, borderLeft:"1px solid #1e293b", background:"#0a0f1a", flexShrink:0, overflow:"hidden", display:"flex", flexDirection:"column" }}>
              <CombatTracker combatState={combatState} onUpdate={handleCombatUpdate} characters={characters} selectedCharId={selectedCharId} onSelectCharacter={setSelectedCharId} />
            </div>
          )}

          {/* CHAT */}
          {showChat && (
            <div style={{ width:360, borderLeft:"1px solid #1e293b", background:"#020617", display:"flex", flexDirection:"column", flexShrink:0 }}>
              {/* TTS status bar */}
              {isSpeaking && (
                <div style={{ padding:"6px 14px", background:"#1c1407", borderBottom:"1px solid #78350f", display:"flex", alignItems:"center", gap:8 }}>
                  <div style={{ display:"flex", gap:2, alignItems:"center" }}>
                    {[0,1,2,3].map(k => (
                      <div key={k} style={{
                        width:3, height:14, background:"#f59e0b", borderRadius:2,
                        transformOrigin:"bottom",
                        animation:`tts-bar-${k} 0.8s ease-in-out infinite`,
                        animationDelay:`${k*0.15}s`,
                      }} />
                    ))}
                  </div>
                  <span style={{ fontSize:10, color:"#f59e0b", fontWeight:"bold", letterSpacing:1, textTransform:"uppercase" }}>DM is speaking…</span>
                  <button onClick={stop} style={{ marginLeft:"auto", background:"none", border:"1px solid #78350f", borderRadius:4, color:"#f59e0b", fontSize:10, padding:"2px 8px", cursor:"pointer", fontWeight:"bold" }}>■ Stop</button>
                </div>
              )}
              <div style={{ flex:1, overflowY:"auto", padding:"16px 16px 0" }}>
                {history.map((msg, i) => (
                  <ChatMessage
                    key={i}
                    msg={msg}
                    msgId={i}
                    onSpeak={speak}
                    speakingId={speakingId}
                  />
                ))}
                {isGenerating && (
                  <div style={{ display:"flex", justifyContent:"flex-start", marginBottom:16 }}>
                    <div style={{ padding:"12px 16px", background:"#1e293b", border:"1px solid #334155", borderRadius:"4px 16px 16px 16px", color:"#94a3b8", fontSize:13 }}>
                      🎲 The DM is thinking...
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div style={{ padding:"12px 16px", borderTop:"1px solid #1e293b", background:"#0a0f1a" }}>
                <div style={{ position:"relative" }}>
                  <textarea
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                    placeholder="What do you do? (Enter to send, Shift+Enter for newline)"
                    disabled={isGenerating}
                    rows={2}
                    style={{ width:"100%", background:"#0f172a", border:"1px solid #1e293b", borderRadius:10, color:"#e2e8f0", padding:"10px 50px 10px 14px", fontSize:12, resize:"none", outline:"none", boxSizing:"border-box", fontFamily:"inherit", lineHeight:1.5 }}
                    onFocus={e => e.target.style.borderColor="#f59e0b55"}
                    onBlur={e => e.target.style.borderColor="#1e293b"}
                  />
                  <button onClick={handleSendMessage} disabled={isGenerating || !input.trim()} style={{
                    position:"absolute", right:8, top:"50%", transform:"translateY(-50%)",
                    width:34, height:34, background: input.trim() ? "#b45309" : "#1e293b",
                    border:"none", borderRadius:8, color:"#fff", cursor: input.trim() ? "pointer" : "not-allowed",
                    display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, transition:"all 0.15s"
                  }}>→</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
