// Procedural star sectors, Newtonian gravity wells, nebula hazards, mineral belts, and relic logs.

export function createSeededRng(seed) {
  let state = (seed >>> 0) || 0x6d2b79f5;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SECTOR_BLUEPRINTS = [
  {
    id: 'cygnus-shoal',
    code: 'SEC-01',
    name: 'Cygnus Shoal',
    tier: 1,
    subtitle: 'Frontier Lagrange Nursery',
    mapX: 0.22,
    mapY: 0.56,
    warpFuel: 18,
    hazardLabel: 'LOW · Gentle Solar Wind',
    seed: 104729,
    links: [1, 2],
    stars: [
      { name: 'Helios-A', x: -660, y: -360, radius: 96, mass: 52000, core: '#fff5cc', corona: '#ff9d2e', rim: '#ff5e1a' },
    ],
    planets: [
      {
        id: 'pelagia-iv',
        name: 'Pelagia IV',
        kind: 'Ringed Ocean World',
        x: 235,
        y: -70,
        radius: 78,
        mass: 15500,
        base: '#124e8c',
        band: '#22c5b8',
        atmo: '#5eead4',
        rings: { inner: 104, outer: 146, tilt: -0.34, color: 'rgba(255, 214, 138, 0.58)' },
        site: {
          id: 'site-pelagia',
          name: 'Coral Plateau',
          angle: -2.35,
          rewardData: 35,
          rewardOre: 10,
          rewardFuel: 0,
          summary: 'Tidal receivers hum with Meridian carrier beacons.',
        },
      },
      {
        id: 'naiad-moon',
        name: 'Naiad',
        kind: 'Cryo-Plume Moon',
        x: 395,
        y: -210,
        radius: 28,
        mass: 3600,
        base: '#6ec6e6',
        band: '#cffafe',
        atmo: '#67e8f9',
        rings: null,
        site: {
          id: 'site-naiad',
          name: 'Geyser Vent',
          angle: -1.55,
          rewardData: 25,
          rewardOre: 0,
          rewardFuel: 26,
          summary: 'Hydrazine-ice plumes refine directly into fuel cells.',
        },
      },
      {
        id: 'cinder-i',
        name: 'Cinder I',
        kind: 'Basalt Inner World',
        x: -255,
        y: 42,
        radius: 45,
        mass: 7800,
        base: '#5c2d24',
        band: '#f97316',
        atmo: '#fb923c',
        rings: null,
        site: {
          id: 'site-cinder',
          name: 'Caldera Driver',
          angle: -1.5,
          rewardData: 30,
          rewardOre: 24,
          rewardFuel: 0,
          summary: 'Abandoned catapult holds refined iridium ingots.',
        },
      },
    ],
    nebulae: [
      { name: 'Cygnus Veil', x: 520, y: 185, rx: 240, ry: 155, color: '#14b8a6', accent: '#38bdf8', ionRate: 1.4, drag: 0.08 },
    ],
    derelicts: [
      {
        id: 'rel-buoy-01',
        name: 'Meridian Buoy M-01',
        hullClass: 'Telemetry Spire',
        x: -75,
        y: -215,
        freq: '388 Hz',
        rewardData: 30,
        rewardOre: 12,
        rewardFuel: 12,
        unlocksShortcut: false,
        logTitle: 'LOG #01 · MERIDIAN BUOY M-01',
        logBody: 'Coronal surge front advancing 1.4 AU/day. Vespera Binary holds the vault key to the Heliopause shortcut.',
      },
      {
        id: 'rel-tug-halcyon',
        name: 'Tug Wreck Halcyon',
        hullClass: 'Fuel Tender',
        x: 515,
        y: 230,
        freq: '404 Hz',
        rewardData: 25,
        rewardOre: 14,
        rewardFuel: 32,
        unlocksShortcut: false,
        logTitle: 'LOG #02 · TENDER HALCYON',
        logBody: 'Sealed cryo-cells transferred (+32 Fuel). Warning: Ochre Rift squalls strip unshielded hulls.',
      },
    ],
  },
  {
    id: 'vespera-binary',
    code: 'SEC-02',
    name: 'Vespera Binary',
    tier: 2,
    subtitle: 'Twin-Sun Gravity Slingshot',
    mapX: 0.37,
    mapY: 0.26,
    warpFuel: 22,
    hazardLabel: 'MODERATE · Twin Gravity Shear',
    seed: 209317,
    links: [0, 2, 3],
    stars: [
      { name: 'Vespera-Alpha', x: -345, y: -135, radius: 74, mass: 46000, core: '#fff3c4', corona: '#f59e0b', rim: '#ea580c' },
      { name: 'Vespera-Beta', x: -165, y: -235, radius: 48, mass: 31000, core: '#e0f2fe', corona: '#38bdf8', rim: '#2563eb' },
    ],
    planets: [
      {
        id: 'cryon-vii',
        name: 'Cryon VII',
        kind: 'Cobalt Ice Giant',
        x: 248,
        y: -80,
        radius: 78,
        mass: 18500,
        base: '#1e3a8a',
        band: '#60a5fa',
        atmo: '#93c5fd',
        rings: { inner: 104, outer: 144, tilt: 0.29, color: 'rgba(147, 197, 253, 0.52)' },
        site: {
          id: 'site-cryon',
          name: 'Shepherd Ring Dock',
          angle: -1.55,
          rewardData: 45,
          rewardOre: 18,
          rewardFuel: 18,
          summary: 'Automated ring skimmer yields deuterium slush and deep-sector star fixes.',
        },
      },
      {
        id: 'talos-minor',
        name: 'Talos Minor',
        kind: 'Ferric Canyon Moon',
        x: 470,
        y: 165,
        radius: 35,
        mass: 5200,
        base: '#7c2d12',
        band: '#fb923c',
        atmo: '#fdba74',
        rings: null,
        site: {
          id: 'site-talos',
          name: 'Monolith Trench',
          angle: -2.1,
          rewardData: 35,
          rewardOre: 30,
          rewardFuel: 0,
          summary: 'Crystalline alloy ribs resonant with Meridian slipstream pylons.',
        },
      },
    ],
    nebulae: [
      { name: 'Vespera Plume', x: -95, y: 220, rx: 260, ry: 150, color: '#6366f1', accent: '#38bdf8', ionRate: 2.2, drag: 0.1 },
    ],
    derelicts: [
      {
        id: 'rel-vespera-vault',
        name: 'Vespera Archive Vault',
        hullClass: 'Ancient Meridian Hex-Relay',
        x: 55,
        y: 18,
        freq: '412 Hz',
        rewardData: 60,
        rewardOre: 22,
        rewardFuel: 15,
        unlocksShortcut: true,
        logTitle: 'LOG #07 · THE HELIOPAUSE GATE',
        logBody: 'Harmonic 412 Hz decoded! Direct low-burn slipstream corridor from Vespera Binary to Heliopause Spire unlocked on Star Chart.',
      },
      {
        id: 'rel-sloop-kestrel',
        name: 'Sounding Sloop Kestrel-3',
        hullClass: 'Cartography Cutter',
        x: -335,
        y: 195,
        freq: '396 Hz',
        rewardData: 35,
        rewardOre: 20,
        rewardFuel: 14,
        unlocksShortcut: false,
        logTitle: 'LOG #08 · SLOOP KESTREL-3',
        logBody: 'Twin-star periapsis slingshot adds +180 m/s delta-v for zero hydrazine.',
      },
    ],
  },
  {
    id: 'ochre-rift',
    code: 'SEC-03',
    name: 'Ochre Rift',
    tier: 2,
    subtitle: 'Ionized Nebula & Aetherite Belt',
    mapX: 0.39,
    mapY: 0.76,
    warpFuel: 22,
    hazardLabel: 'HIGH · Ion Storm Squalls',
    seed: 314159,
    links: [0, 1, 3, 4],
    stars: [
      { name: 'Saffron Dwarf', x: -575, y: 285, radius: 74, mass: 39000, core: '#ffedd5', corona: '#f97316', rim: '#dc2626' },
    ],
    planets: [
      {
        id: 'pyrrhos-ii',
        name: 'Pyrrhos II',
        kind: 'Magma Fissure World',
        x: 335,
        y: -145,
        radius: 68,
        mass: 14200,
        base: '#451a03',
        band: '#f59e0b',
        atmo: '#fb7185',
        rings: { inner: 90, outer: 120, tilt: -0.45, color: 'rgba(251, 146, 60, 0.48)' },
        site: {
          id: 'site-pyrrhos',
          name: 'Obsidian Spire Tap',
          angle: 2.75,
          rewardData: 45,
          rewardOre: 36,
          rewardFuel: 0,
          summary: 'Geothermal plasma chimney concentrates pure Aetherite lattices.',
        },
      },
      {
        id: 'verdigris-iv',
        name: 'Verdigris IV',
        kind: 'Sulfate Cloud Sphere',
        x: -225,
        y: -215,
        radius: 48,
        mass: 9100,
        base: '#065f46',
        band: '#34d399',
        atmo: '#6ee7b7',
        rings: null,
        site: {
          id: 'site-verdigris',
          name: 'Aerostat Refinery 9',
          angle: -1.55,
          rewardData: 35,
          rewardOre: 12,
          rewardFuel: 28,
          summary: 'Floating cloud-skimmer transfers pressurized propellant cells.',
        },
      },
    ],
    nebulae: [
      { name: 'Ochre Squall Core', x: -15, y: 15, rx: 330, ry: 205, color: '#0d9488', accent: '#a855f7', ionRate: 4.8, drag: 0.14 },
      { name: 'Violet Eddy', x: 380, y: 195, rx: 230, ry: 145, color: '#7e22ce', accent: '#2dd4bf', ionRate: 3.6, drag: 0.11 },
    ],
    derelicts: [
      {
        id: 'rel-rift-mast',
        name: 'Sunken Telemetry Mast',
        hullClass: 'Storm Sensor Pylon',
        x: 125,
        y: 118,
        freq: '412 Hz',
        rewardData: 45,
        rewardOre: 26,
        rewardFuel: 10,
        unlocksShortcut: false,
        logTitle: 'LOG #04 · RIFT STORM PYLON',
        logBody: 'Ionized fog hides high-grade Aetherite lodes. Trigger active sonar [E] to lock mineral echoes through static.',
      },
    ],
  },
  {
    id: 'nereid-vault',
    code: 'SEC-04',
    name: 'Nereid Vault',
    tier: 3,
    subtitle: 'Neutron Lantern & Abyssal Worlds',
    mapX: 0.63,
    mapY: 0.44,
    warpFuel: 26,
    hazardLabel: 'MODERATE · Steep Neutron Well',
    seed: 427182,
    links: [1, 2, 4, 5],
    stars: [
      { name: 'Nereid Lantern', x: -420, y: -220, radius: 44, mass: 58000, core: '#ffffff', corona: '#22d3ee', rim: '#6366f1' },
    ],
    planets: [
      {
        id: 'thalassa-ix',
        name: 'Thalassa IX',
        kind: 'Terraced Super-Ocean',
        x: 265,
        y: -90,
        radius: 80,
        mass: 17000,
        base: '#0f766e',
        band: '#5eead4',
        atmo: '#2dd4bf',
        rings: { inner: 104, outer: 138, tilt: 0.22, color: 'rgba(94, 234, 212, 0.48)' },
        site: {
          id: 'site-thalassa',
          name: 'Abyssal Conduit Dome',
          angle: -2.6,
          rewardData: 55,
          rewardOre: 22,
          rewardFuel: 20,
          summary: ' intact pre-surge star tables map safe approach vectors into Heliopause Spire.',
        },
      },
      {
        id: 'beryl-4',
        name: 'Beryl-4',
        kind: 'Crystalline Core World',
        x: -140,
        y: 255,
        radius: 44,
        mass: 8400,
        base: '#115e59',
        band: '#a7f3d0',
        atmo: '#34d399',
        rings: null,
        site: {
          id: 'site-beryl',
          name: 'Prism Ridge Vault',
          angle: -0.6,
          rewardData: 50,
          rewardOre: 35,
          rewardFuel: 0,
          summary: 'Refractive crust yields dense survey calibration crystals.',
        },
      },
    ],
    nebulae: [
      { name: 'Nereid Halo', x: 95, y: -240, rx: 250, ry: 130, color: '#0284c7', accent: '#2dd4bf', ionRate: 2.8, drag: 0.09 },
    ],
    derelicts: [
      {
        id: 'rel-nereid-ark',
        name: 'Courier Frigate Solace',
        hullClass: 'Fast Packet',
        x: 455,
        y: 185,
        freq: '428 Hz',
        rewardData: 50,
        rewardOre: 24,
        rewardFuel: 26,
        unlocksShortcut: false,
        logTitle: 'LOG #11 · PACKET SOLACE',
        logBody: 'Meridian Sanctuary confirmed active beyond Heliopause Spire. Reserve 30% hydrazine for final braking burn.',
      },
    ],
  },
  {
    id: 'kestrel-graveyard',
    code: 'SEC-05',
    name: 'Kestrel Graveyard',
    tier: 3,
    subtitle: 'Shattered Moon & Salvage Drift',
    mapX: 0.67,
    mapY: 0.79,
    warpFuel: 28,
    hazardLabel: 'SEVERE · Ion Eddies & Debris',
    seed: 538911,
    links: [2, 3, 5],
    stars: [
      { name: 'Mire-Red', x: -590, y: -290, radius: 92, mass: 47000, core: '#ffe4e6', corona: '#fb7185', rim: '#be123c' },
    ],
    planets: [
      {
        id: 'scree-prime',
        name: 'Scree Prime',
        kind: 'Fractured Mantle World',
        x: 290,
        y: 80,
        radius: 70,
        mass: 15000,
        base: '#4c1d95',
        band: '#f472b6',
        atmo: '#c084fc',
        rings: { inner: 94, outer: 140, tilt: -0.52, color: 'rgba(244, 114, 182, 0.45)' },
        site: {
          id: 'site-scree',
          name: 'Breaker Yard Alpha',
          angle: -2.2,
          rewardData: 55,
          rewardOre: 44,
          rewardFuel: 18,
          summary: 'Heavy hull plates and rare isotopes stripped from drydock cradles.',
        },
      },
    ],
    nebulae: [
      { name: 'Crimson Drift', x: -40, y: -30, rx: 310, ry: 185, color: '#be185d', accent: '#fb923c', ionRate: 5.2, drag: 0.15 },
    ],
    derelicts: [
      {
        id: 'rel-dreadnought',
        name: 'Survey Flagship Atlas-02',
        hullClass: 'Deep-Range Dreadnought',
        x: -115,
        y: 165,
        freq: '440 Hz',
        rewardData: 65,
        rewardOre: 40,
        rewardFuel: 28,
        unlocksShortcut: false,
        logTitle: 'LOG #14 · FLAGSHIP ATLAS-02',
        logBody: 'Black-box core recovered! Full gravitational harmonics of Meridian Reach uploaded (+65 Data).',
      },
      {
        id: 'rel-barge-nine',
        name: 'Ore Barge Nine',
        hullClass: 'Bulk Carrier',
        x: 485,
        y: -175,
        freq: '372 Hz',
        rewardData: 40,
        rewardOre: 45,
        rewardFuel: 16,
        unlocksShortcut: false,
        logTitle: 'LOG #15 · BARGE NINE',
        logBody: 'Refined Aetherite canisters still clamped to dorsal spine (+45 Ore).',
      },
    ],
  },
  {
    id: 'heliopause-spire',
    code: 'SEC-06',
    name: 'Heliopause Spire',
    tier: 4,
    subtitle: 'Meridian Sanctuary & Outer Rim',
    mapX: 0.88,
    mapY: 0.48,
    warpFuel: 32,
    hazardLabel: 'CALM · Heliopause Shelter',
    seed: 691053,
    links: [3, 4],
    stars: [
      { name: 'Aurelia Crown', x: -520, y: -260, radius: 88, mass: 48000, core: '#fefce8', corona: '#facc15', rim: '#eab308' },
    ],
    planets: [
      {
        id: 'aurelia-prime',
        name: 'Aurelia Prime',
        kind: 'Sanctuary Biosphere',
        x: 295,
        y: -60,
        radius: 82,
        mass: 16500,
        base: '#065f46',
        band: '#6ee7b7',
        atmo: '#fef08a',
        rings: { inner: 108, outer: 152, tilt: -0.25, color: 'rgba(254, 240, 138, 0.58)' },
        site: {
          id: 'site-aurelia',
          name: 'Meridian Ark Spire',
          angle: -2.8,
          rewardData: 90,
          rewardOre: 30,
          rewardFuel: 45,
          summary: 'Sanctuary Citadel docked! Your sector charts secure safe passage for the Meridian fleet.',
        },
      },
    ],
    nebulae: [
      { name: 'Golden Heliopause', x: 40, y: 215, rx: 280, ry: 140, color: '#eab308', accent: '#38bdf8', ionRate: 0.6, drag: 0.05 },
    ],
    derelicts: [
      {
        id: 'rel-spire-beacon',
        name: 'Prime Meridian Anchor',
        hullClass: 'Grand Cartographic Relay',
        x: -35,
        y: -125,
        freq: '512 Hz',
        rewardData: 80,
        rewardOre: 30,
        rewardFuel: 40,
        unlocksShortcut: false,
        logTitle: 'LOG #20 · PRIME MERIDIAN ANCHOR',
        logBody: 'Grand Atlas telemetry synchronized! Deep-sector route beyond the coronal surge permanently charted.',
      },
    ],
  },
];

export function generateSectorGraph() {
  const sectors = SECTOR_BLUEPRINTS.map((bp, index) => ({
    index,
    id: bp.id,
    code: bp.code,
    name: bp.name,
    tier: bp.tier,
    subtitle: bp.subtitle,
    mapX: bp.mapX,
    mapY: bp.mapY,
    warpFuel: bp.warpFuel,
    hazardLabel: bp.hazardLabel,
    links: [...bp.links],
    visited: index === 0,
    surveyedCount: 0,
    totalSites: bp.planets.length + bp.derelicts.length,
  }));
  return {
    sectors,
    shortcutUnlocked: false,
    shortcutPair: [1, 5],
    discoveredIds: new Set(),
  };
}

export function getReachableSectors(graph, sectorIndex) {
  const base = [...graph.sectors[sectorIndex].links];
  if (graph.shortcutUnlocked) {
    const [a, b] = graph.shortcutPair;
    if (sectorIndex === a && !base.includes(b)) base.push(b);
    if (sectorIndex === b && !base.includes(a)) base.push(a);
  }
  return base;
}

export function buildStarSystem(sectorIndex, graph) {
  const bp = SECTOR_BLUEPRINTS[sectorIndex] ?? SECTOR_BLUEPRINTS[0];
  const rng = createSeededRng(bp.seed);

  const stars = bp.stars.map((s) => ({ ...s }));
  const planets = bp.planets.map((p) => {
    const craters = [];
    for (let i = 0; i < 5; i++) {
      craters.push({
        ox: (rng() - 0.5) * p.radius * 1.1,
        oy: (rng() - 0.5) * p.radius * 1.1,
        r: p.radius * (0.11 + rng() * 0.16),
      });
    }
    const sx = p.x + Math.cos(p.site.angle) * (p.radius + 14);
    const sy = p.y + Math.sin(p.site.angle) * (p.radius + 14);
    return {
      ...p,
      craters,
      site: {
        ...p.site,
        x: sx,
        y: sy,
        surveyed: graph ? graph.discoveredIds.has(p.site.id) : false,
      },
    };
  });

  const nebulae = bp.nebulae.map((n) => {
    const puffs = [];
    for (let i = 0; i < 6; i++) {
      puffs.push({
        ox: (rng() - 0.5) * n.rx * 0.9,
        oy: (rng() - 0.5) * n.ry * 0.9,
        r: Math.min(n.rx, n.ry) * (0.48 + rng() * 0.42),
      });
    }
    return { ...n, puffs };
  });

  const derelicts = bp.derelicts.map((d) => ({
    ...d,
    salvaged: graph ? graph.discoveredIds.has(d.id) : false,
    phase: rng() * Math.PI * 2,
  }));

  const asteroids = [];
  const beltCount = 14;
  for (let i = 0; i < beltCount; i++) {
    const beltAngle = (i / beltCount) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const beltDist = 260 + rng() * 520;
    let ax = Math.cos(beltAngle) * beltDist * 1.25 + (rng() - 0.5) * 140;
    let ay = Math.sin(beltAngle) * beltDist * 0.78 + (rng() - 0.5) * 110;
    // Keep asteroids clear of planet/star interiors
    for (const body of [...stars, ...planets]) {
      const dx = ax - body.x;
      const dy = ay - body.y;
      const minClear = body.radius + 64;
      const d = Math.hypot(dx, dy) || 1;
      if (d < minClear) {
        ax = body.x + (dx / d) * minClear;
        ay = body.y + (dy / d) * minClear;
      }
    }
    const rich = i % 3 === 0 || bp.tier >= 2;
    const vertices = [];
    const sides = 7;
    const radius = 11 + rng() * 13;
    for (let v = 0; v < sides; v++) {
      const va = (v / sides) * Math.PI * 2;
      const vr = radius * (0.76 + rng() * 0.34);
      vertices.push({ x: Math.cos(va) * vr, y: Math.sin(va) * vr });
    }
    asteroids.push({
      id: `${bp.id}-ast-${i}`,
      name: rich ? 'Aetherite Crystal Lode' : 'Fe-Ni Silicate Node',
      rich,
      x: ax,
      y: ay,
      radius,
      oreLeft: rich ? 26 + Math.floor(rng() * 14) : 14 + Math.floor(rng() * 10),
      maxOre: rich ? 36 : 22,
      rot: rng() * Math.PI * 2,
      spin: (rng() - 0.5) * 0.35,
      vertices,
    });
  }

  const bgStars = [];
  for (let i = 0; i < 74; i++) {
    bgStars.push({
      x: Math.round(rng() * 1280),
      y: Math.round(rng() * 800),
      size: rng() < 0.2 ? 2 : 1,
      depth: 0.06 + (i % 3) * 0.06,
      hue: i % 5 === 0 ? '#93c5fd' : i % 7 === 0 ? '#fde68a' : '#e2e8f0',
      alpha: 0.45 + rng() * 0.45,
    });
  }

  return {
    sectorIndex,
    blueprint: bp,
    bounds: { halfW: 1180, halfH: 780 },
    stars,
    planets,
    nebulae,
    derelicts,
    asteroids,
    bgStars,
  };
}

export function computeGravityForces(system, x, y) {
  let ax = 0;
  let ay = 0;
  let nearestBody = null;
  let nearestDist = Infinity;

  const bodies = [...system.stars, ...system.planets];
  for (const body of bodies) {
    const dx = body.x - x;
    const dy = body.y - y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq) || 1;
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestBody = body;
    }
    const soften = Math.max(distSq, (body.radius + 55) * (body.radius + 55));
    const accel = (body.mass * 18) / soften;
    ax += (dx / dist) * accel;
    ay += (dy / dist) * accel;
  }

  const mag = Math.hypot(ax, ay);
  const cap = 92;
  if (mag > cap) {
    ax = (ax / mag) * cap;
    ay = (ay / mag) * cap;
  }

  return {
    ax,
    ay,
    nearestBody,
    nearestDist,
    wellStrength: Math.min(1, mag / 65),
  };
}

export function sampleNebulaHazard(system, x, y) {
  let maxDensity = 0;
  let ionDamageRate = 0;
  let drag = 0;
  let activeNebula = null;

  for (const neb of system.nebulae) {
    const nx = (x - neb.x) / neb.rx;
    const ny = (y - neb.y) / neb.ry;
    const d2 = nx * nx + ny * ny;
    if (d2 < 1.15) {
      const density = Math.max(0, 1 - d2 / 1.15);
      if (density > maxDensity) {
        maxDensity = density;
        ionDamageRate = neb.ionRate * density;
        drag = neb.drag * density;
        activeNebula = neb;
      }
    }
  }

  return {
    density: maxDensity,
    ionDamageRate,
    drag,
    nebula: activeNebula,
  };
}

export function queryScanTargets(system, x, y, maxRadius) {
  const results = [];

  for (const p of system.planets) {
    const dist = Math.hypot(p.site.x - x, p.site.y - y);
    if (dist <= maxRadius) {
      results.push({
        id: p.site.id,
        kind: 'SITE',
        label: `${p.name} · ${p.site.name}`,
        detail: p.site.surveyed ? 'SURVEY COMPLETE' : `+${p.site.rewardData} DATA${p.site.rewardFuel ? ` · +${p.site.rewardFuel} FUEL` : ''}${p.site.rewardOre ? ` · +${p.site.rewardOre} ORE` : ''}`,
        x: p.site.x,
        y: p.site.y,
        dist,
        color: '#38f2e6',
        done: p.site.surveyed,
      });
    }
  }

  for (const d of system.derelicts) {
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= maxRadius) {
      results.push({
        id: d.id,
        kind: 'RELIC',
        label: d.name,
        detail: d.salvaged ? 'LOG ARCHIVED' : `SIGNAL ${d.freq} · +${d.rewardData} DATA`,
        x: d.x,
        y: d.y,
        dist,
        color: '#ffb84d',
        done: d.salvaged,
      });
    }
  }

  for (const a of system.asteroids) {
    if (a.oreLeft <= 0.5) continue;
    const dist = Math.hypot(a.x - x, a.y - y);
    if (dist <= maxRadius && (a.rich || dist < maxRadius * 0.65)) {
      results.push({
        id: a.id,
        kind: 'ORE',
        label: a.name,
        detail: `+${Math.round(a.oreLeft)}t MINERAL`,
        x: a.x,
        y: a.y,
        dist,
        color: a.rich ? '#a78bfa' : '#4ade80',
        done: false,
      });
    }
  }

  for (const n of system.nebulae) {
    const dist = Math.hypot(n.x - x, n.y - y);
    if (dist <= maxRadius + 140) {
      results.push({
        id: `neb-${n.name}`,
        kind: 'HAZARD',
        label: n.name,
        detail: `ION SQUALL · ${n.ionRate.toFixed(1)}/s`,
        x: n.x,
        y: n.y,
        dist,
        color: '#fb7185',
        done: false,
      });
    }
  }

  results.sort((a, b) => a.dist - b.dist);
  return results.slice(0, 8);
}
