// Survey craft Newtonian physics, active sonar pulse, tether harvesting, docking, and ship upgrades.

import { computeGravityForces, getReachableSectors, queryScanTargets, sampleNebulaHazard } from './universe.js';

export const SHIP_UPGRADES = [
  {
    key: 'thrusters',
    name: 'Ion-Gimbal Thrusters',
    role: '+22% Thrust · -20% Hydrazine Burn',
    baseOre: 24,
    baseData: 30,
    maxLevel: 3,
  },
  {
    key: 'sonar',
    name: 'Deep-Chirp Sonar Array',
    role: '+45% Scan Wave Range & Relic Lock',
    baseOre: 20,
    baseData: 35,
    maxLevel: 3,
  },
  {
    key: 'hull',
    name: 'Faraday Ablative Hull',
    role: '+30 Max Hull · -35% Nebula Ion Drain',
    baseOre: 28,
    baseData: 25,
    maxLevel: 3,
  },
  {
    key: 'harvester',
    name: 'Mag-Tether Harvester',
    role: '+45% Mining & Docking Clamp Speed',
    baseOre: 22,
    baseData: 30,
    maxLevel: 3,
  },
  {
    key: 'tanks',
    name: 'Cryo-Slingshot Tanks',
    role: '+35 Max Fuel · -18% Sector Warp Burn',
    baseOre: 26,
    baseData: 25,
    maxLevel: 3,
  },
];

export function createSurveyShip(x = -40, y = 45) {
  return {
    name: 'CSV-09 HELIOS',
    x,
    y,
    vx: 46,
    vy: -22,
    angle: -0.42,
    thrusting: false,
    braking: false,
    turnDir: 0,
    fuel: 108,
    maxFuel: 120,
    hull: 96,
    maxHull: 100,
    ore: 28,
    maxOre: 140,
    data: 40,
    missionSeconds: 5120,
    surgeProgress: 0.14,
    ionShieldActive: false,
    nearestWellName: 'Pelagia IV',
    wellStrength: 0,
    upgrades: {
      thrusters: 1,
      sonar: 1,
      hull: 1,
      harvester: 1,
      tanks: 1,
    },
    trail: [],
    trailTimer: 0,
    particles: [],
    activeScan: {
      active: false,
      x: 0,
      y: 0,
      radius: 0,
      maxRadius: 560,
      alpha: 0,
      echoes: [],
    },
    tether: {
      active: false,
      kind: '',
      targetId: '',
      targetName: '',
      tx: 0,
      ty: 0,
      progress: 0,
      phase: 0,
    },
  };
}

export function getUpgradeCost(ship, upgradeDef) {
  const level = ship.upgrades[upgradeDef.key] ?? 1;
  return {
    level,
    maxed: level >= upgradeDef.maxLevel,
    oreCost: Math.round(upgradeDef.baseOre * (1 + (level - 1) * 0.65)),
    dataCost: Math.round(upgradeDef.baseData * (1 + (level - 1) * 0.65)),
  };
}

export function applyShipUpgrade(ship, upgradeKey) {
  const def = SHIP_UPGRADES.find((u) => u.key === upgradeKey);
  if (!def) return { ok: false, reason: 'Unknown system' };
  const cost = getUpgradeCost(ship, def);
  if (cost.maxed) return { ok: false, reason: 'Max level installed' };
  if (ship.ore < cost.oreCost || ship.data < cost.dataCost) {
    return { ok: false, reason: `Need ${cost.oreCost}t Ore & ${cost.dataCost} Data` };
  }

  ship.ore -= cost.oreCost;
  ship.data -= cost.dataCost;
  ship.upgrades[upgradeKey] = cost.level + 1;

  if (upgradeKey === 'hull') {
    ship.maxHull += 30;
    ship.hull = Math.min(ship.maxHull, ship.hull + 35);
  } else if (upgradeKey === 'tanks') {
    ship.maxFuel += 35;
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + 30);
  }

  return { ok: true, level: ship.upgrades[upgradeKey], name: def.name };
}

export function stepShipPhysics(ship, system, input, dt) {
  ship.missionSeconds += dt * 18;
  ship.surgeProgress = Math.min(0.95, 0.10 + (ship.missionSeconds / 95000));

  const turnSpeed = 3.1;
  ship.turnDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (ship.turnDir !== 0) {
    ship.angle += ship.turnDir * turnSpeed * dt;
  } else if (input.pointerAim) {
    let diff = input.aimAngle - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += Math.max(-turnSpeed * dt, Math.min(turnSpeed * dt, diff * 4.5 * dt));
  }

  const thrustMult = 1 + (ship.upgrades.thrusters - 1) * 0.22;
  const burnMult = Math.max(0.5, 1 - (ship.upgrades.thrusters - 1) * 0.20);
  const thrustAccel = 158 * thrustMult;

  ship.thrusting = Boolean(input.up && ship.fuel > 0.05);
  ship.braking = Boolean(input.down && ship.fuel > 0.05);

  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - 3.6 * burnMult * dt);
    emitExhaustParticle(ship, 1.0);
  } else if (ship.braking) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 4) {
      const damp = Math.min(speed, thrustAccel * 0.78 * dt);
      ship.vx -= (ship.vx / speed) * damp;
      ship.vy -= (ship.vy / speed) * damp;
      ship.fuel = Math.max(0, ship.fuel - 2.1 * burnMult * dt);
    } else {
      ship.vx -= Math.cos(ship.angle) * thrustAccel * 0.45 * dt;
      ship.vy -= Math.sin(ship.angle) * thrustAccel * 0.45 * dt;
      ship.fuel = Math.max(0, ship.fuel - 1.8 * burnMult * dt);
    }
  }

  // Emergency solar trickle collector when stranded at 0 fuel
  if (ship.fuel <= 0.05) {
    ship.fuel = Math.min(ship.maxFuel, ship.fuel + 1.4 * dt);
  }

  // Newtonian gravity well acceleration
  const grav = computeGravityForces(system, ship.x, ship.y);
  ship.vx += grav.ax * dt;
  ship.vy += grav.ay * dt;
  ship.wellStrength = grav.wellStrength;
  ship.nearestWellName = grav.nearestBody ? grav.nearestBody.name : system.blueprint.name;

  // Ionized nebula drag & Faraday hull protection
  const hazard = sampleNebulaHazard(system, ship.x, ship.y);
  ship.ionShieldActive = hazard.density > 0.08;
  if (hazard.density > 0.01) {
    const dragFactor = Math.max(0, 1 - hazard.drag * dt);
    ship.vx *= dragFactor;
    ship.vy *= dragFactor;
    const hullMitigation = Math.max(0.25, 1 - (ship.upgrades.hull - 1) * 0.35);
    ship.hull = Math.max(12, ship.hull - hazard.ionDamageRate * hullMitigation * dt);
  }

  // Cap extreme velocity while preserving Newtonian drift feel
  const maxSpeed = 290;
  const curSpeed = Math.hypot(ship.vx, ship.vy);
  if (curSpeed > maxSpeed) {
    ship.vx = (ship.vx / curSpeed) * maxSpeed;
    ship.vy = (ship.vy / curSpeed) * maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft collision deflection off celestial surfaces
  for (const body of [...system.stars, ...system.planets]) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.hypot(dx, dy) || 1;
    const minSep = body.radius + 20;
    if (dist < minSep) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = body.x + nx * minSep;
      ship.y = body.y + ny * minSep;
      const vn = ship.vx * nx + ship.vy * ny;
      if (vn < 0) {
        ship.vx -= 1.55 * vn * nx;
        ship.vy -= 1.55 * vn * ny;
        ship.hull = Math.max(10, ship.hull - Math.min(12, Math.abs(vn) * 0.08));
      }
    }
  }

  // Keep within sector cartography bounds
  if (Math.abs(ship.x) > system.bounds.halfW) {
    ship.x = Math.sign(ship.x) * system.bounds.halfW;
    ship.vx *= -0.65;
  }
  if (Math.abs(ship.y) > system.bounds.halfH) {
    ship.y = Math.sign(ship.y) * system.bounds.halfH;
    ship.vy *= -0.65;
  }

  // Update plasma wake ribbon
  ship.trailTimer += dt;
  if (ship.trailTimer >= 0.045) {
    ship.trailTimer = 0;
    ship.trail.push({
      x: ship.x - Math.cos(ship.angle) * 14,
      y: ship.y - Math.sin(ship.angle) * 14,
      life: 1.0,
      hot: ship.thrusting,
    });
    if (ship.trail.length > 36) ship.trail.shift();
  }
  for (const pt of ship.trail) {
    pt.life = Math.max(0, pt.life - dt * 0.72);
  }

  // Update thruster & mining particles
  for (let i = ship.particles.length - 1; i >= 0; i--) {
    const p = ship.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt * p.decay;
    if (p.life <= 0) ship.particles.splice(i, 1);
  }

  // Step active sonar pulse wave
  if (ship.activeScan.active) {
    ship.activeScan.radius += 340 * dt;
    const progress = ship.activeScan.radius / ship.activeScan.maxRadius;
    ship.activeScan.alpha = Math.max(0, 1 - Math.pow(progress, 1.4));
    for (const echo of ship.activeScan.echoes) {
      if (ship.activeScan.radius >= echo.dist) {
        echo.pingAlpha = Math.min(1, echo.pingAlpha + dt * 5);
      }
      echo.holdTime = Math.max(0, echo.holdTime - dt);
    }
    if (ship.activeScan.radius >= ship.activeScan.maxRadius && ship.activeScan.echoes.every((e) => e.holdTime <= 0)) {
      ship.activeScan.active = false;
    }
  }
}

function emitExhaustParticle(ship, power) {
  const spread = ((ship.particles.length % 7) - 3) * 0.09;
  const dir = ship.angle + Math.PI + spread;
  const speed = 95 + (ship.particles.length % 5) * 18;
  ship.particles.push({
    x: ship.x - Math.cos(ship.angle) * 17,
    y: ship.y - Math.sin(ship.angle) * 17,
    vx: ship.vx * 0.35 + Math.cos(dir) * speed * power,
    vy: ship.vy * 0.35 + Math.sin(dir) * speed * power,
    life: 1.0,
    decay: 2.3,
    size: 3.4,
    color: ship.particles.length % 2 === 0 ? '#38f2e6' : '#ffb84d',
  });
  if (ship.particles.length > 48) ship.particles.shift();
}

export function predictTrajectory(ship, system, steps = 26, stepDt = 0.14) {
  const pts = [];
  let px = ship.x;
  let py = ship.y;
  let pvx = ship.vx;
  let pvy = ship.vy;
  for (let i = 0; i < steps; i++) {
    const g = computeGravityForces(system, px, py);
    pvx += g.ax * stepDt;
    pvy += g.ay * stepDt;
    px += pvx * stepDt;
    py += pvy * stepDt;
    pts.push({ x: px, y: py });
  }
  return pts;
}

export function triggerSonarScan(ship, system) {
  const maxRadius = 540 * (1 + (ship.upgrades.sonar - 1) * 0.45);
  const rawTargets = queryScanTargets(system, ship.x, ship.y, maxRadius);
  ship.activeScan = {
    active: true,
    x: ship.x,
    y: ship.y,
    radius: 28,
    maxRadius,
    alpha: 1.0,
    echoes: rawTargets.map((t) => ({
      ...t,
      pingAlpha: 0,
      holdTime: 6.5,
    })),
  };
  return ship.activeScan;
}

export function updateGrappleAndDocking(ship, system, graph, engage, dt, onDiscovery) {
  const rangeMult = 1 + (ship.upgrades.harvester - 1) * 0.35;
  const speedMult = 1 + (ship.upgrades.harvester - 1) * 0.45;
  const lockRange = 155 * rangeMult;

  // Find closest interactive target in lock range: Derelict, Survey Site, or Asteroid Lode
  let candidate = null;
  let bestDist = lockRange;

  for (const d of system.derelicts) {
    if (d.salvaged) continue;
    const dist = Math.hypot(d.x - ship.x, d.y - ship.y);
    if (dist < bestDist) {
      bestDist = dist;
      candidate = { kind: 'RELIC', id: d.id, name: d.name, x: d.x, y: d.y, ref: d };
    }
  }

  for (const p of system.planets) {
    if (p.site.surveyed) continue;
    const dist = Math.hypot(p.site.x - ship.x, p.site.y - ship.y);
    if (dist < bestDist + 24) {
      bestDist = dist;
      candidate = { kind: 'SITE', id: p.site.id, name: `${p.name}: ${p.site.name}`, x: p.site.x, y: p.site.y, ref: p };
    }
  }

  for (const a of system.asteroids) {
    if (a.oreLeft <= 0.5 || ship.ore >= ship.maxOre) continue;
    const dist = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (dist < bestDist) {
      bestDist = dist;
      candidate = { kind: 'ORE', id: a.id, name: a.name, x: a.x, y: a.y, ref: a };
    }
  }

  if (!candidate) {
    ship.tether.active = false;
    ship.tether.progress = 0;
    return null;
  }

  // Auto-engage when close & slow, or immediately when holding F / Left-Click
  const relSpeed = Math.hypot(ship.vx, ship.vy);
  const autoEngage = bestDist < lockRange * 0.85 && relSpeed < 135;
  if (!engage && !autoEngage) {
    ship.tether.active = false;
    ship.tether.targetId = candidate.id;
    ship.tether.targetName = candidate.name;
    ship.tether.kind = candidate.kind;
    ship.tether.tx = candidate.x;
    ship.tether.ty = candidate.y;
    ship.tether.progress = Math.max(0, ship.tether.progress - dt * 0.5);
    return candidate;
  }

  if (ship.tether.targetId !== candidate.id) {
    ship.tether.progress = 0;
  }

  ship.tether.active = true;
  ship.tether.kind = candidate.kind;
  ship.tether.targetId = candidate.id;
  ship.tether.targetName = candidate.name;
  ship.tether.tx = candidate.x;
  ship.tether.ty = candidate.y;
  ship.tether.phase += dt * 9;

  if (candidate.kind === 'ORE') {
    const ast = candidate.ref;
    const mined = Math.min(ast.oreLeft, 13 * speedMult * dt, ship.maxOre - ship.ore);
    ast.oreLeft -= mined;
    ship.ore = Math.min(ship.maxOre, ship.ore + mined);
    ship.tether.progress = 1 - ast.oreLeft / ast.maxOre;
    if (ast.oreLeft <= 0.5 && onDiscovery) {
      onDiscovery({
        tag: 'MINERAL',
        title: `Depleted ${ast.name}`,
        body: `Mag-tether extracted refined ore into hold (${Math.round(ship.ore)}t/${ship.maxOre}t).`,
      });
    }
  } else if (candidate.kind === 'SITE') {
    ship.tether.progress = Math.min(1, ship.tether.progress + 0.52 * speedMult * dt);
    if (ship.tether.progress >= 1) {
      const planet = candidate.ref;
      planet.site.surveyed = true;
      graph.discoveredIds.add(planet.site.id);
      graph.sectors[system.sectorIndex].surveyedCount++;
      ship.data += planet.site.rewardData;
      ship.ore = Math.min(ship.maxOre, ship.ore + planet.site.rewardOre);
      ship.fuel = Math.min(ship.maxFuel, ship.fuel + planet.site.rewardFuel);
      ship.tether.active = false;
      ship.tether.progress = 0;
      if (onDiscovery) {
        onDiscovery({
          tag: 'PLANET',
          title: `${planet.name} · ${planet.site.name}`,
          body: `${planet.site.summary} (+${planet.site.rewardData} Data)`,
        });
      }
    }
  } else if (candidate.kind === 'RELIC') {
    ship.tether.progress = Math.min(1, ship.tether.progress + 0.46 * speedMult * dt);
    if (ship.tether.progress >= 1) {
      const rel = candidate.ref;
      rel.salvaged = true;
      graph.discoveredIds.add(rel.id);
      graph.sectors[system.sectorIndex].surveyedCount++;
      ship.data += rel.rewardData;
      ship.ore = Math.min(ship.maxOre, ship.ore + rel.rewardOre);
      ship.fuel = Math.min(ship.maxFuel, ship.fuel + rel.rewardFuel);
      ship.hull = Math.min(ship.maxHull, ship.hull + 12);
      if (rel.unlocksShortcut) {
        graph.shortcutUnlocked = true;
      }
      ship.tether.active = false;
      ship.tether.progress = 0;
      if (onDiscovery) {
        onDiscovery({
          tag: 'RELIC',
          title: rel.logTitle,
          body: rel.logBody,
          shortcut: rel.unlocksShortcut,
        });
      }
    }
  }

  return candidate;
}

export function getWarpFuelCost(ship, graph, fromIdx, toIdx) {
  const dest = graph.sectors[toIdx];
  if (!dest) return 999;
  const isShortcut =
    graph.shortcutUnlocked &&
    ((fromIdx === 1 && toIdx === 5) || (fromIdx === 5 && toIdx === 1));
  const base = isShortcut ? 18 : dest.warpFuel;
  const mult = Math.max(0.5, 1 - (ship.upgrades.tanks - 1) * 0.18);
  return Math.round(base * mult);
}

export function executeSectorWarp(ship, graph, fromIdx, toIdx) {
  if (fromIdx === toIdx) return { ok: false, reason: 'Already in sector' };
  const reachable = getReachableSectors(graph, fromIdx);
  if (!reachable.includes(toIdx)) return { ok: false, reason: 'No charted warp corridor' };

  const cost = getWarpFuelCost(ship, graph, fromIdx, toIdx);
  if (ship.fuel < cost) return { ok: false, reason: `Requires ${cost} kg Fuel` };

  ship.fuel -= cost;
  ship.missionSeconds += 4800;
  ship.x = -110;
  ship.y = 65;
  ship.vx = 42;
  ship.vy = -18;
  ship.angle = -0.35;
  ship.trail = [];
  ship.tether.active = false;
  graph.sectors[toIdx].visited = true;

  return { ok: true, sector: graph.sectors[toIdx], fuelSpent: cost };
}
