// Helios Drift main simulation loop, keyboard/mouse controls, and deterministic demo presets.

import { SoundEngine } from './audio.js';
import { renderFrame } from './render.js';
import {
  applyShipUpgrade,
  createSurveyShip,
  executeSectorWarp,
  stepShipPhysics,
  triggerSonarScan,
  updateGrappleAndDocking,
} from './ship.js';
import { buildStarSystem, generateSectorGraph } from './universe.js';

export function createGameSession() {
  const graph = generateSectorGraph();
  const system = buildStarSystem(0, graph);
  const ship = createSurveyShip(-35, 35);
  const sound = new SoundEngine();

  const state = {
    graph,
    system,
    ship,
    sound,
    clock: 1.5,
    mapOpen: false,
    selectedSector: 1,
    showCoverCrest: true,
    coverTimer: 9.0,
    nearestPrompt: '',
    uiButtons: [],
    banner: null,
    demoLocked: false,
    input: {
      up: false,
      down: false,
      left: false,
      right: false,
      tether: false,
      pointerAim: false,
      aimAngle: 0,
      mouseX: 640,
      mouseY: 400,
    },
    logs: [
      {
        tag: 'PLANET',
        title: 'SEC-01 Cygnus Shoal Orbital Insertion',
        body: 'Survey Pelagia IV, harvest mineral lodes, and decode Meridian relays ahead of the surge.',
      },
      {
        tag: 'RELIC',
        title: 'Carrier Signal 412 Hz Detected',
        body: 'Press [E] or Right-Click for Active Sonar to reveal relics and high-grade Aetherite.',
      },
    ],
    actions: {},
  };

  state.actions = {
    sonar: () => {
      const scan = triggerSonarScan(state.ship, state.system);
      state.sound.playSonarPing(scan.echoes.length);
    },
    toggleMap: () => {
      state.mapOpen = !state.mapOpen;
    },
    upgrade: (key) => {
      const res = applyShipUpgrade(state.ship, key);
      if (res.ok) {
        state.sound.playDiscoveryChime();
        pushLog(state, 'MINERAL', `Installed ${res.name} Lv.${res.level}`, 'Engineering bay recalibrated ship systems.');
      }
    },
    refineFuel: () => {
      if (state.ship.ore >= 14 && state.ship.fuel < state.ship.maxFuel) {
        state.ship.ore -= 14;
        state.ship.fuel = Math.min(state.ship.maxFuel, state.ship.fuel + 35);
        state.sound.playDiscoveryChime();
        pushLog(state, 'MINERAL', 'Cryo-Refinery Batch Complete', 'Converted 14t Mineral Ore into +35 kg Hydrazine.');
      }
    },
    warp: (targetIdx) => {
      const res = executeSectorWarp(state.ship, state.graph, state.system.sectorIndex, targetIdx);
      if (res.ok) {
        state.system = buildStarSystem(targetIdx, state.graph);
        state.mapOpen = false;
        state.selectedSector = targetIdx;
        state.sound.playWarpJump();
        pushLog(
          state,
          'WARP',
          `Entered ${res.sector.code} · ${res.sector.name}`,
          `Burned ${res.fuelSpent} kg hydrazine across Lagrange slipstream.`
        );
      }
    },
  };

  return state;
}

function pushLog(state, tag, title, body) {
  state.logs.unshift({ tag, title, body });
  if (state.logs.length > 18) state.logs.pop();
  state.banner = { tag, title, body, timer: 5.5 };
}

export function applyDemoPreset(state, demoId) {
  state.demoLocked = true;
  state.clock = 4.2;

  if (demoId === '1') {
    // 01-cover.png: Orbital slingshot past ringed Pelagia IV in Cygnus Shoal
    state.system = buildStarSystem(0, state.graph);
    const { ship } = state;
    ship.x = -25;
    ship.y = 68;
    ship.vx = 84;
    ship.vy = -56;
    ship.angle = -0.58;
    ship.fuel = 102;
    ship.hull = 96;
    ship.ore = 48;
    ship.data = 135;
    ship.missionSeconds = 114200;
    state.showCoverCrest = true;
    state.banner = null;
    state.logs = [
      {
        tag: 'PLANET',
        title: 'Pelagia IV · Coral Plateau Sighted',
        body: 'Ringed ocean world ahead — close within 155m to survey (+35 Data).',
      },
      {
        tag: 'RELIC',
        title: 'LOG #01 · Meridian Buoy M-01',
        body: 'Surge advancing 1.4 AU/day. Vespera Binary holds the vault key.',
      },
      {
        tag: 'MINERAL',
        title: 'Aetherite Crystal Vein Sampled',
        body: 'Harvested +24t pure Aetherite ore for Ion-Gimbal Thruster refit.',
      },
    ];
    // Warm up wake trail & thruster sparks deterministically
    for (let i = 0; i < 14; i++) {
      stepShipPhysics(ship, state.system, { up: true, down: false, left: false, right: false }, 0.045);
    }
    ship.thrusting = true;
    state.nearestPrompt = 'Pelagia IV · Coral Plateau';
  } else if (demoId === '2') {
    // 02-nebula-scan.png: Active Sonar Wave & Mag-Tether harvesting inside Ochre Rift nebula
    state.graph.sectors[2].visited = true;
    state.system = buildStarSystem(2, state.graph);
    const { ship } = state;
    ship.upgrades.sonar = 2;
    ship.upgrades.harvester = 2;
    ship.x = 24;
    ship.y = -18;
    ship.vx = 52;
    ship.vy = -30;
    ship.angle = -0.52;
    ship.fuel = 74;
    ship.hull = 82;
    ship.ore = 68;
    ship.data = 245;
    ship.missionSeconds = 328500;
    state.showCoverCrest = false;

    for (let i = 0; i < 12; i++) {
      stepShipPhysics(ship, state.system, { up: true, down: false, left: false, right: false }, 0.045);
    }
    triggerSonarScan(ship, state.system);
    ship.activeScan.radius = 360;
    ship.activeScan.alpha = 0.88;
    for (const echo of ship.activeScan.echoes) {
      echo.pingAlpha = 1.0;
      echo.holdTime = 6.0;
    }
    const targetAst = state.system.asteroids[0];
    targetAst.x = ship.x - 122;
    targetAst.y = ship.y - 78;
    targetAst.rich = true;
    targetAst.name = 'Aetherite Lode';
    ship.tether = {
      active: true,
      kind: 'ORE',
      targetId: targetAst.id,
      targetName: 'Aetherite Lode (+32t)',
      tx: targetAst.x,
      ty: targetAst.y,
      progress: 0.68,
      phase: 3.4,
    };
    state.logs = [
      {
        tag: 'RELIC',
        title: 'SONAR · 412 Hz Storm Pylon & Lodes',
        body: 'Active chirp pierced Ochre Squall static — mineral echoes locked.',
      },
      {
        tag: 'MINERAL',
        title: 'Mag-Tether Mining Aetherite Lode',
        body: 'Streaming ore (68/140t) while Faraday hull deflects ion squall.',
      },
      {
        tag: 'PLANET',
        title: 'Pyrrhos II · Obsidian Spire Sighted',
        body: 'Magma world at bearing 062° holds +45 Data & +36t refined ore.',
      },
    ];
    state.nearestPrompt = 'Aetherite Lode';
  } else if (demoId === '3') {
    // 03-derelict-docking.png: Derelict Archive Vault docking & route-changing discovery in Vespera Binary
    state.graph.sectors[1].visited = true;
    state.graph.shortcutUnlocked = true;
    state.system = buildStarSystem(1, state.graph);
    const { ship } = state;
    ship.x = -88;
    ship.y = 58;
    ship.vx = 24;
    ship.vy = -16;
    ship.angle = -0.32;
    ship.fuel = 88;
    ship.hull = 91;
    ship.ore = 84;
    ship.data = 340;
    ship.missionSeconds = 419000;
    state.showCoverCrest = false;

    for (let i = 0; i < 10; i++) {
      stepShipPhysics(ship, state.system, { up: true, down: false, left: false, right: false }, 0.04);
    }
    const vault = state.system.derelicts[0];
    ship.tether = {
      active: true,
      kind: 'RELIC',
      targetId: vault.id,
      targetName: vault.name,
      tx: vault.x,
      ty: vault.y,
      progress: 0.92,
      phase: 5.1,
    };
    state.banner = {
      tag: 'RELIC ARCHIVE · 412 Hz',
      title: 'LOG #07 · THE HELIOPAUSE GATE DECODED',
      body: '+60 DATA · Direct 18 kg shortcut to Heliopause Spire unlocked!',
      timer: 9.0,
    };
    state.logs = [
      {
        tag: 'RELIC',
        title: 'LOG #07 · Vespera Archive Vault',
        body: 'Harmonic 412 Hz decoded! Direct Heliopause Spire corridor open.',
      },
      {
        tag: 'PLANET',
        title: 'Cryon VII · Shepherd Ring Dock',
        body: 'Skimmed cobalt rings for +18 kg fuel and +45 Survey Data.',
      },
      {
        tag: 'WARP',
        title: 'Twin-Sun Periapsis Slingshot',
        body: 'Vespera binary gravity shear added +165 m/s at zero fuel cost.',
      },
    ];
    state.nearestPrompt = vault.name;
  } else if (demoId === '4') {
    // 04-starchart-upgrades.png: Deep-Sector Star Chart & CSV-09 Engineering Upgrade Bay
    state.graph.sectors[0].visited = true;
    state.graph.sectors[0].surveyedCount = 4;
    state.graph.sectors[1].visited = true;
    state.graph.sectors[1].surveyedCount = 3;
    state.graph.sectors[2].visited = true;
    state.graph.sectors[2].surveyedCount = 3;
    state.graph.shortcutUnlocked = true;
    for (let i = 0; i < 10; i++) state.graph.discoveredIds.add(`demo-id-${i}`);

    state.system = buildStarSystem(1, state.graph);
    const { ship } = state;
    ship.upgrades = { thrusters: 2, sonar: 2, hull: 2, harvester: 2, tanks: 1 };
    ship.maxHull = 130;
    ship.hull = 118;
    ship.fuel = 96;
    ship.ore = 76;
    ship.data = 290;
    ship.missionSeconds = 465000;
    ship.surgeProgress = 0.38;
    state.mapOpen = true;
    state.selectedSector = 5;
    state.showCoverCrest = false;
  }
}

export function bindControls(canvas, state) {
  const { input, sound } = state;

  window.addEventListener('keydown', (e) => {
    sound.unlock();
    state.demoLocked = false;
    const code = e.code;
    if (code === 'KeyW' || code === 'ArrowUp') input.up = true;
    if (code === 'KeyS' || code === 'ArrowDown' || code === 'Space') input.down = true;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = true;
    if (code === 'KeyF') input.tether = true;
    if (code === 'KeyE' && !e.repeat) state.actions.sonar();
    if ((code === 'KeyM' || code === 'Tab' || code === 'KeyU') && !e.repeat) {
      e.preventDefault();
      state.actions.toggleMap();
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'KeyW' || code === 'ArrowUp') input.up = false;
    if (code === 'KeyS' || code === 'ArrowDown' || code === 'Space') input.down = false;
    if (code === 'KeyA' || code === 'ArrowLeft') input.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') input.right = false;
    if (code === 'KeyF') input.tether = false;
  });

  const toCanvasCoords = (evt) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  };

  canvas.addEventListener('mousemove', (evt) => {
    const pt = toCanvasCoords(evt);
    input.mouseX = pt.x;
    input.mouseY = pt.y;
    if (!state.mapOpen) {
      input.aimAngle = Math.atan2(pt.y - canvas.height * 0.5, pt.x - canvas.width * 0.5);
    }
  });

  canvas.addEventListener('mousedown', (evt) => {
    sound.unlock();
    state.demoLocked = false;
    const pt = toCanvasCoords(evt);

    if (evt.button === 2) {
      state.actions.sonar();
      return;
    }

    for (let i = state.uiButtons.length - 1; i >= 0; i--) {
      const btn = state.uiButtons[i];
      if (pt.x >= btn.x && pt.x <= btn.x + btn.w && pt.y >= btn.y && pt.y <= btn.y + btn.h) {
        btn.onClick();
        return;
      }
    }

    if (!state.mapOpen) {
      input.tether = true;
      input.pointerAim = true;
      input.aimAngle = Math.atan2(pt.y - canvas.height * 0.5, pt.x - canvas.width * 0.5);
    }
  });

  window.addEventListener('mouseup', () => {
    input.tether = false;
    input.pointerAim = false;
  });

  canvas.addEventListener('contextmenu', (evt) => evt.preventDefault());
}

export function stepSimulation(state, dt) {
  if (state.demoLocked) return;

  state.clock += dt;
  if (state.coverTimer > 0) {
    state.coverTimer -= dt;
    if (state.coverTimer <= 0) state.showCoverCrest = false;
  }
  if (state.banner && state.banner.timer > 0) {
    state.banner.timer = Math.max(0, state.banner.timer - dt);
  }

  if (!state.mapOpen) {
    stepShipPhysics(state.ship, state.system, state.input, dt);
    state.sound.updateThrusterSynth(state.ship.thrusting, state.ship.braking);

    const cand = updateGrappleAndDocking(
      state.ship,
      state.system,
      state.graph,
      state.input.tether,
      dt,
      (disc) => {
        state.sound.playDiscoveryChime();
        pushLog(state, disc.tag, disc.title, disc.body);
      }
    );
    state.nearestPrompt = cand ? cand.name : '';
  } else {
    state.sound.updateThrusterSynth(false, false);
  }
}

export function bootHeliosDrift() {
  const canvas = document.getElementById('viewport');
  const ctx = canvas.getContext('2d');
  const state = createGameSession();

  const params = new URLSearchParams(window.location.search);
  const demoId = params.get('demo');
  if (demoId === '1' || demoId === '2' || demoId === '3' || demoId === '4') {
    applyDemoPreset(state, demoId);
  } else {
    // Launch directly into playable Sector 01 with an initial active sonar sweep
    triggerSonarScan(state.ship, state.system);
  }

  bindControls(canvas, state);
  renderFrame(ctx, state);

  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - prev) / 1000));
    prev = now;
    stepSimulation(state, dt);
    renderFrame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootHeliosDrift();
