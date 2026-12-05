// 2D Canvas atmospheric space renderer, orbital telemetry HUD, discovery log, and star-chart upgrade bay.

import { SHIP_UPGRADES, getUpgradeCost, getWarpFuelCost, predictTrajectory } from './ship.js';
import { getReachableSectors } from './universe.js';

export function renderFrame(ctx, state) {
  const { width, height } = ctx.canvas;
  const { ship, system } = state;

  state.uiButtons = [];

  const camX = ship.x + ship.vx * 0.28;
  const camY = ship.y + ship.vy * 0.28;

  // Reserve HUD zones in screen space so world callout pills never collide with cockpit panels or each other
  const labelBoxes = [
    { x: 10, y: 8, w: 438, h: 146 },
    { x: width - 258, y: 8, w: 248, h: 236 },
    { x: 10, y: height - 204, w: 522, h: 196 },
    { x: width - 372, y: height - 126, w: 362, h: 118 },
  ];
  if (state.showCoverCrest || (state.banner && state.banner.timer > 0)) {
    labelBoxes.push({ x: 448, y: 8, w: 556, h: 88 });
  }
  state.labelCtx = {
    camX,
    camY,
    halfW: width * 0.5,
    halfH: height * 0.5,
    width,
    height,
    boxes: labelBoxes,
    queue: [],
  };

  drawDeepSpaceBackdrop(ctx, width, height, system, ship, camX, camY);

  if (state.mapOpen) {
    drawStarChartAndUpgradeBay(ctx, width, height, state);
    return;
  }

  ctx.save();
  ctx.translate(width * 0.5 - camX, height * 0.5 - camY);

  drawNebulaClouds(ctx, system, state.clock, state);
  drawGravityWellsAndOrbits(ctx, system);
  drawAsteroidsAndDerelicts(ctx, system, ship, state.clock, state);
  drawCelestialBodies(ctx, system, state.clock, state);
  drawScanPulseAndVectors(ctx, system, ship, state.clock, state);
  drawSurveyCraft(ctx, ship, state.clock);
  flushWorldPills(ctx, state);

  ctx.restore();

  drawCockpitHud(ctx, width, height, state);
  drawDiscoveryLog(ctx, width, height, state);
}

export function drawDeepSpaceBackdrop(ctx, w, h, system, ship, camX, camY) {
  ctx.fillStyle = '#050915';
  ctx.fillRect(0, 0, w, h);

  // Subtle cartographic coordinate grid
  ctx.strokeStyle = 'rgba(56, 242, 230, 0.05)';
  ctx.lineWidth = 1;
  const gridStep = 160;
  const offX = ((-camX * 0.5) % gridStep + gridStep) % gridStep;
  const offY = ((-camY * 0.5) % gridStep + gridStep) % gridStep;
  ctx.beginPath();
  for (let gx = offX; gx < w; gx += gridStep) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
  }
  for (let gy = offY; gy < h; gy += gridStep) {
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
  }
  ctx.stroke();

  // Multi-layer parallax stars + velocity streak cues
  const speed = Math.hypot(ship.vx, ship.vy);
  const streakX = speed > 18 ? -(ship.vx / speed) * Math.min(12, speed * 0.045) : 0;
  const streakY = speed > 18 ? -(ship.vy / speed) * Math.min(12, speed * 0.045) : 0;

  for (const s of system.bgStars) {
    const sx = Math.round(((s.x - camX * s.depth) % w + w) % w);
    const sy = Math.round(((s.y - camY * s.depth) % h + h) % h);
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = s.hue;
    ctx.fillRect(sx, sy, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

export function drawNebulaClouds(ctx, system, clock, state) {
  for (const neb of system.nebulae) {
    ctx.save();
    // Stylized 2-tier cartographic nebula zones (vivid at thumbnail scale + clean PNG compression)
    ctx.fillStyle = hexWithAlpha(neb.color, 0.18);
    ctx.beginPath();
    ctx.ellipse(neb.x, neb.y, neb.rx * 0.90, neb.ry * 0.86, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hexWithAlpha(neb.accent, 0.18);
    ctx.beginPath();
    ctx.ellipse(neb.x + neb.rx * 0.12, neb.y - neb.ry * 0.08, neb.rx * 0.54, neb.ry * 0.52, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Ionized perimeter contour & lightning arc
    ctx.strokeStyle = hexWithAlpha(neb.accent, 0.65);
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.ellipse(neb.x, neb.y, neb.rx * 0.90, neb.ry * 0.86, -0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp ion filaments
    ctx.strokeStyle = hexWithAlpha('#e0f2fe', 0.65);
    ctx.lineWidth = 2.0;
    const phase = Math.sin(clock * 2.2 + neb.x * 0.01) * 14;
    ctx.beginPath();
    ctx.moveTo(neb.x - 55, neb.y - 18 + phase);
    ctx.lineTo(neb.x - 12, neb.y + 8 - phase * 0.5);
    ctx.lineTo(neb.x + 34, neb.y - 14 + phase * 0.6);
    ctx.lineTo(neb.x + 76, neb.y + 16);
    ctx.stroke();

    drawSmartWorldPill(
      ctx,
      state,
      neb.x,
      neb.y - neb.ry * 0.72,
      `⚡ ${neb.name.toUpperCase()} [ION HAZARD]`,
      '#fb7185',
      false
    );
    ctx.restore();
  }
}

export function drawGravityWellsAndOrbits(ctx, system) {
  ctx.save();
  for (const star of system.stars) {
    for (let ring = 1; ring <= 3; ring++) {
      const r = star.radius + ring * 78;
      ctx.strokeStyle = `rgba(255, 184, 77, ${0.18 - ring * 0.04})`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.arc(star.x, star.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  for (const planet of system.planets) {
    for (let ring = 1; ring <= 2; ring++) {
      const r = planet.radius + ring * 44;
      ctx.strokeStyle = `rgba(56, 242, 230, ${0.19 - ring * 0.06})`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawCelestialBodies(ctx, system, clock, state) {
  // Draw Stars with crisp stepped solar corona shells
  for (const star of system.stars) {
    ctx.fillStyle = hexWithAlpha(star.rim, 0.14);
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius * 1.95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hexWithAlpha(star.corona, 0.28);
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius * 1.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = star.core;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = star.corona;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius + 8 + Math.sin(clock * 3) * 2, 0, Math.PI * 2);
    ctx.stroke();

    drawSmartWorldPill(ctx, state, star.x, star.y + star.radius + 26, `★ ${star.name.toUpperCase()}`, '#fde68a', false);
  }

  // Draw Planets with 3D split ring layers and surface survey sites
  const primaryStar = system.stars[0] ?? { x: -600, y: -300 };
  for (const p of system.planets) {
    if (p.rings) {
      drawPlanetRingHalf(ctx, p, true);
    }

    // Crisp atmospheric limb halo
    ctx.fillStyle = hexWithAlpha(p.atmo, 0.18);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 11, 0, Math.PI * 2);
    ctx.fill();

    // Planet sphere + clipped bands & craters
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = p.base;
    ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);

    // Atmospheric / continental bands
    ctx.fillStyle = hexWithAlpha(p.band, 0.56);
    for (let b = -2; b <= 2; b++) {
      const by = p.y + b * (p.radius * 0.34);
      const bh = p.radius * (b % 2 === 0 ? 0.18 : 0.11);
      ctx.beginPath();
      ctx.ellipse(p.x + b * 8, by, p.radius * 1.15, bh, -0.14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Surface basins
    ctx.fillStyle = 'rgba(8, 15, 32, 0.30)';
    for (const c of p.craters) {
      ctx.beginPath();
      ctx.arc(p.x + c.ox, p.y + c.oy, c.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp crescent night-side shadow away from primary star
    const lightAngle = Math.atan2(primaryStar.y - p.y, primaryStar.x - p.x);
    ctx.fillStyle = 'rgba(3, 7, 18, 0.52)';
    ctx.beginPath();
    ctx.arc(
      p.x - Math.cos(lightAngle) * p.radius * 0.48,
      p.y - Math.sin(lightAngle) * p.radius * 0.48,
      p.radius * 1.04,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();

    // Crisp rim stroke
    ctx.strokeStyle = hexWithAlpha(p.atmo, 0.9);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.stroke();

    if (p.rings) {
      drawPlanetRingHalf(ctx, p, false);
    }

    // Planet name & class label (reserve screen rect so site pills never cover it)
    const nameY = p.y + p.radius + 23;
    reserveWorldRect(state, p.x, nameY + 4, 156, 34);
    ctx.textAlign = 'center';
    ctx.font = '800 14.5px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(p.name.toUpperCase(), p.x, nameY);
    ctx.font = '600 11.5px "Segoe UI", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(p.kind, p.x, nameY + 15);

    // Surface Survey Site marker
    const site = p.site;
    const pulse = 8 + Math.sin(clock * 4) * 2;
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.strokeStyle = site.surveyed ? '#4ade80' : '#38f2e6';
    ctx.fillStyle = site.surveyed ? '#166534' : '#083344';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!site.surveyed) {
      ctx.strokeStyle = 'rgba(56, 242, 230, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, pulse + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    const isTetheredSite = state.ship.tether.active && state.ship.tether.targetId === site.id;
    if (!isTetheredSite) {
      const labelOffset = site.y <= p.y ? -24 : 26;
      drawSmartWorldPill(
        ctx,
        state,
        site.x,
        site.y + labelOffset,
        site.surveyed ? `✓ ${site.name}` : `◆ SITE: ${site.name} (+${site.rewardData} DATA)`,
        site.surveyed ? '#4ade80' : '#38f2e6',
        false
      );
    }
  }
}

function drawPlanetRingHalf(ctx, planet, backHalf) {
  const { inner, outer, tilt, color } = planet.rings;
  ctx.save();
  ctx.translate(planet.x, planet.y);
  ctx.rotate(tilt);
  ctx.scale(1, 0.34);
  ctx.beginPath();
  const start = backHalf ? Math.PI : 0;
  const end = backHalf ? Math.PI * 2 : Math.PI;
  ctx.arc(0, 0, outer, start, end, false);
  ctx.arc(0, 0, inner, end, start, true);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, (inner + outer) * 0.5, start, end, false);
  ctx.stroke();
  ctx.restore();
}

export function drawAsteroidsAndDerelicts(ctx, system, ship, clock, state) {
  // Asteroid mineral lodes
  for (const a of system.asteroids) {
    if (a.oreLeft <= 0.5) continue;
    reserveWorldRect(state, a.x, a.y, a.radius * 2.2, a.radius * 2.2);
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot + clock * a.spin * 0.4);
    ctx.fillStyle = a.rich ? '#2e2348' : '#27303f';
    ctx.strokeStyle = a.rich ? '#c4b5fd' : '#64748b';
    ctx.lineWidth = a.rich ? 2.4 : 1.8;
    ctx.beginPath();
    a.vertices.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing mineral crystal facets
    ctx.fillStyle = a.rich ? '#38f2e6' : '#4ade80';
    ctx.beginPath();
    ctx.arc(a.radius * 0.22, -a.radius * 0.16, a.rich ? 3.8 : 2.6, 0, Math.PI * 2);
    ctx.arc(-a.radius * 0.25, a.radius * 0.2, a.rich ? 3.0 : 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Derelict Beacons & Ancient Relays
  for (const d of system.derelicts) {
    ctx.save();
    ctx.translate(d.x, d.y);

    const beaconColor = d.salvaged ? '#4ade80' : '#ffb84d';
    const ringPulse = 24 + Math.sin(clock * 3.5 + d.phase) * 4;

    ctx.strokeStyle = hexWithAlpha(beaconColor, d.salvaged ? 0.40 : 0.78);
    ctx.lineWidth = 2.0;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, ringPulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Geometric station / relay structure
    ctx.rotate(0.28);
    ctx.scale(1.22, 1.22);
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-24, -5, 14, 10);
    ctx.strokeRect(-24, -5, 14, 10);
    ctx.fillRect(10, -5, 14, 10);
    ctx.strokeRect(10, -5, 14, 10);

    // Hexagonal core
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = beaconColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const hx = Math.cos(ang) * 11;
      const hy = Math.sin(ang) * 11;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = beaconColor;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    reserveWorldRect(state, d.x, d.y, 56, 48);
    const isTetheredRelic = ship.tether.active && ship.tether.targetId === d.id;
    if (!isTetheredRelic) {
      drawSmartWorldPill(
        ctx,
        state,
        d.x,
        d.y - 38,
        d.salvaged ? `✓ ${d.name} [ARCHIVED]` : `▲ ${d.name} [${d.freq}]`,
        beaconColor,
        false
      );
    }
  }
}

export function drawScanPulseAndVectors(ctx, system, ship, clock, state) {
  // Predicted curved gravity-slingshot orbit line
  const curve = predictTrajectory(ship, system, 26, 0.14);
  if (curve.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 242, 230, 0.72)';
    ctx.lineWidth = 3.0;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    for (const pt of curve) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    const endPt = curve[curve.length - 1];
    ctx.fillStyle = '#38f2e6';
    ctx.beginPath();
    ctx.arc(endPt.x, endPt.y, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Active Mag-Tether / Docking / Site Survey Beam (drawn before echo pills so tether pill gets top priority)
  if (ship.tether.active) {
    const { tx, ty, kind, progress, phase, targetName } = ship.tether;
    const beamColor = kind === 'RELIC' ? '#ffb84d' : kind === 'SITE' ? '#38f2e6' : '#4ade80';
    ctx.save();

    ctx.strokeStyle = hexWithAlpha(beamColor, 0.36);
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 3.4;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -phase * 8;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 4; i++) {
      const t = ((phase * 0.35 + i * 0.25) % 1);
      const mx = tx + (ship.x - tx) * t;
      const my = ty + (ship.y - ty) * t;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(tx, ty, 33, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(tx, ty, 33, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
    ctx.stroke();

    const verb = kind === 'RELIC' ? 'DOCKING CLAMP' : kind === 'SITE' ? 'SITE SURVEY' : 'HARVESTING';
    reserveWorldRect(state, tx, ty, 74, 74);
    drawSmartWorldPill(ctx, state, tx, ty - 52, `${verb} ${Math.round(progress * 100)}% · ${targetName}`, beamColor, true);
    ctx.restore();
  }

  // Active Sonar Wavefront + Target Return Echoes
  const scan = ship.activeScan;
  if (scan.active) {
    ctx.save();
    if (scan.alpha > 0.02) {
      ctx.strokeStyle = `rgba(56, 242, 230, ${scan.alpha * 0.92})`;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.arc(scan.x, scan.y, scan.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 184, 77, ${scan.alpha * 0.58})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(scan.x, scan.y, Math.max(8, scan.radius - 28), 0, Math.PI * 2);
      ctx.stroke();
    }

    let orePillsShown = 0;
    for (const echo of scan.echoes) {
      if (echo.pingAlpha <= 0.02 || echo.holdTime <= 0) continue;
      const vis = Math.min(1, echo.holdTime * 0.6) * echo.pingAlpha;
      ctx.save();
      ctx.globalAlpha = vis;

      const echoR = 22 + Math.sin(clock * 6) * 4;
      ctx.strokeStyle = echo.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(echo.x, echo.y, echoR, 0, Math.PI * 2);
      ctx.stroke();

      // Only add echo text pills for newly revealed mineral lodes (sites/relics/hazards already carry clean labels)
      if (echo.kind === 'ORE' && echo.id !== ship.tether.targetId && orePillsShown < 2) {
        const placed = drawSmartWorldPill(ctx, state, echo.x, echo.y + 30, `${echo.kind}: ${echo.detail}`, echo.color, false);
        if (placed) orePillsShown++;
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawSurveyCraft(ctx, ship, clock) {
  // Plasma wake ribbon
  if (ship.trail.length > 1) {
    for (let i = 1; i < ship.trail.length; i++) {
      const a = ship.trail[i - 1];
      const b = ship.trail[i];
      ctx.strokeStyle = b.hot
        ? `rgba(56, 242, 230, ${b.life * 0.65})`
        : `rgba(148, 163, 184, ${b.life * 0.32})`;
      ctx.lineWidth = b.hot ? 4.2 * b.life : 2.2 * b.life;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // Thruster & spark particles
  for (const p of ship.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Drift velocity vector indicator ring around ship
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 8) {
    const vxNorm = ship.vx / speed;
    const vyNorm = ship.vy / speed;
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ship.x + vxNorm * 24, ship.y + vyNorm * 24);
    ctx.lineTo(ship.x + vxNorm * 40, ship.y + vyNorm * 40);
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(ship.x + vxNorm * 43, ship.y + vyNorm * 43, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.36, 1.36);

  // Faraday Ion Shield bubble when inside ionized nebula
  if (ship.ionShieldActive) {
    ctx.strokeStyle = 'rgba(56, 242, 230, 0.85)';
    ctx.fillStyle = 'rgba(56, 242, 230, 0.14)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 27 + Math.sin(clock * 8) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Main plasma thruster plume (stepped luminous cones)
  if (ship.thrusting) {
    const flameLen = 30 + Math.sin(clock * 28) * 5;
    ctx.fillStyle = 'rgba(255, 184, 77, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(-16 - flameLen, 0);
    ctx.lineTo(-14, 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38f2e6';
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-15 - flameLen * 0.65, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Retrograde RCS braking jets
  if (ship.braking) {
    ctx.strokeStyle = '#38f2e6';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(14, -8);
    ctx.lineTo(25, -13);
    ctx.moveTo(14, 8);
    ctx.lineTo(25, 13);
    ctx.stroke();
  }

  // Twin sensor outrigger booms
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.lineTo(10, -14);
  ctx.moveTo(-10, 14);
  ctx.lineTo(10, 14);
  ctx.stroke();

  // Primary hull silhouette (CSV-09 Helios cutter)
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.lineTo(6, -11);
  ctx.lineTo(-14, -13);
  ctx.lineTo(-18, -6);
  ctx.lineTo(-15, 0);
  ctx.lineTo(-18, 6);
  ctx.lineTo(-14, 13);
  ctx.lineTo(6, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold cartographic trim & forward magnetometer spar
  ctx.fillStyle = '#ffb84d';
  ctx.fillRect(-6, -11, 8, 22);
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.lineTo(29, 0);
  ctx.stroke();

  // Cockpit canopy
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.ellipse(6, 0, 6.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCockpitHud(ctx, w, h, state) {
  const { ship, system, graph } = state;
  const sec = graph.sectors[system.sectorIndex];

  // Top-Left Primary Resource & Telemetry Panel
  drawHudPanel(ctx, 16, 14, 424, 132, '#38f2e6');

  ctx.textAlign = 'left';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#38f2e6';
  ctx.fillText(`${ship.name}  ·  ${sec.code} ${sec.name.toUpperCase()}`, 30, 36);

  ctx.textAlign = 'right';
  ctx.font = '700 12px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffb84d';
  ctx.fillText(formatMissionClock(ship.missionSeconds), 426, 36);

  // 2x2 Crisp Resource Gauges
  drawResourceBar(ctx, 30, 48, 188, 'FUEL', `${Math.round(ship.fuel)}/${ship.maxFuel} kg`, ship.fuel / ship.maxFuel, '#ffb84d');
  drawResourceBar(ctx, 238, 48, 188, 'HULL', `${Math.round(ship.hull)}/${ship.maxHull}%`, ship.hull / ship.maxHull, ship.hull > 45 ? '#4ade80' : '#ff5c77');
  drawResourceBar(ctx, 30, 86, 188, 'ORE', `${Math.round(ship.ore)}/${ship.maxOre} t`, ship.ore / ship.maxOre, '#a78bfa');
  drawResourceBar(ctx, 238, 86, 188, 'DATA', `${ship.data} pts`, Math.min(1, ship.data / 320), '#38f2e6');

  ctx.textAlign = 'left';
  ctx.font = '600 11.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#cbd5e1';
  const shieldNote = ship.ionShieldActive ? '  ·  ⚡ FARADAY SHIELD ENGAGED' : '';
  ctx.fillText(`WELL: ${ship.nearestWellName.toUpperCase()}  ·  SURGE FRONT: ${Math.round(ship.surgeProgress * 100)}%${shieldNote}`, 30, 134);

  // Top-Center Mission Crest OR Discovery Banner
  if (state.banner && state.banner.timer > 0) {
    drawHudPanel(ctx, 456, 14, 540, 78, '#ffb84d');
    ctx.textAlign = 'left';
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffb84d';
    ctx.fillText(`★ DISCOVERY LOGGED  ·  ${state.banner.tag}`, 474, 36);
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(truncateText(state.banner.title, 48), 474, 58);
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText(truncateText(state.banner.body, 68), 474, 78);
  } else if (state.showCoverCrest) {
    drawHudPanel(ctx, 456, 14, 540, 70, '#ffb84d');
    ctx.textAlign = 'center';
    ctx.font = '900 21px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('HELIOS DRIFT : DEEP-SECTOR CARTOGRAPHER', 726, 43);
    ctx.font = '700 12px "Segoe UI", sans-serif';
    ctx.fillStyle = '#38f2e6';
    ctx.fillText('NEWTONIAN SURVEY SIM  ·  SLINGSHOT  ·  ACTIVE SONAR  ·  RELIC ARCHIVES', 726, 66);
  }

  // Top-Right Sector Radar Minimap & Interactive Action Buttons
  const rx = w - 252;
  const ry = 14;
  drawHudPanel(ctx, rx, ry, 236, 224, '#38f2e6');
  ctx.textAlign = 'left';
  ctx.font = '800 12px "Segoe UI", sans-serif';
  ctx.fillStyle = '#38f2e6';
  ctx.fillText(`RADAR · TIER ${sec.tier}`, rx + 14, ry + 21);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`${graph.discoveredIds.size}/19 CHARTED`, rx + 222, ry + 21);

  // Radar viewport box
  const mapX = rx + 14;
  const mapY = ry + 30;
  const mapW = 208;
  const mapH = 132;
  ctx.fillStyle = '#030712';
  ctx.strokeStyle = 'rgba(56, 242, 230, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeRect(mapX, mapY, mapW, mapH);

  const scaleX = mapW / (system.bounds.halfW * 2);
  const scaleY = mapH / (system.bounds.halfH * 2);
  const toMiniX = (wx) => mapX + mapW * 0.5 + wx * scaleX;
  const toMiniY = (wy) => mapY + mapH * 0.5 + wy * scaleY;

  for (const n of system.nebulae) {
    ctx.fillStyle = hexWithAlpha(n.color, 0.28);
    ctx.beginPath();
    ctx.ellipse(toMiniX(n.x), toMiniY(n.y), n.rx * scaleX, n.ry * scaleY, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of system.stars) {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(toMiniX(s.x), toMiniY(s.y), 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of system.planets) {
    ctx.fillStyle = p.site.surveyed ? '#4ade80' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(toMiniX(p.x), toMiniY(p.y), 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of system.derelicts) {
    ctx.fillStyle = d.salvaged ? '#4ade80' : '#ffb84d';
    ctx.fillRect(toMiniX(d.x) - 2.5, toMiniY(d.y) - 2.5, 5, 5);
  }
  // Ship blip on radar
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(toMiniX(ship.x), toMiniY(ship.y), 3.6, 0, Math.PI * 2);
  ctx.fill();
  if (ship.activeScan.active) {
    ctx.strokeStyle = 'rgba(56, 242, 230, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(toMiniX(ship.activeScan.x), toMiniY(ship.activeScan.y), ship.activeScan.radius * scaleX, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Clickable HUD buttons below radar
  drawButton(ctx, state, rx + 14, ry + 172, 98, 38, '[E] SONAR', '#38f2e6', () => state.actions.sonar());
  drawButton(ctx, state, rx + 122, ry + 172, 100, 38, '[M] CHART', '#ffb84d', () => state.actions.toggleMap());

  // Bottom-Right Flight Telemetry & Controls Card
  const tx = w - 364;
  const ty = h - 118;
  drawHudPanel(ctx, tx, ty, 348, 104, '#38f2e6');
  const speed = Math.round(Math.hypot(ship.vx, ship.vy));
  ctx.textAlign = 'left';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`DRIFT VELOCITY: ${speed} m/s`, tx + 16, ty + 26);

  ctx.textAlign = 'right';
  ctx.font = '700 12px "Segoe UI", sans-serif';
  ctx.fillStyle = ship.tether.active ? '#ffb84d' : '#4ade80';
  ctx.fillText(ship.tether.active ? `TETHER LOCKED` : `SYSTEMS NOMINAL`, tx + 332, ty + 26);

  ctx.textAlign = 'left';
  ctx.font = '600 12px "Segoe UI", sans-serif';
  ctx.fillStyle = '#67e8f9';
  const lockMsg = state.nearestPrompt
    ? `LOCK READY: ${truncateText(state.nearestPrompt, 36)} [F / CLICK]`
    : 'APPROACH SITE, RELIC, OR LODE TO TETHER';
  ctx.fillText(lockMsg, tx + 16, ty + 52);

  ctx.font = '600 11.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('WASD/Arrows Thrust · Space Brake · E Sonar · M Star Chart', tx + 16, ty + 82);
}

export function drawDiscoveryLog(ctx, w, h, state) {
  const lx = 16;
  const ly = h - 196;
  const lw = 510;
  const lh = 182;

  drawHudPanel(ctx, lx, ly, lw, lh, '#ffb84d');

  ctx.textAlign = 'left';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffb84d';
  ctx.fillText('FIELD DISCOVERY & EXPEDITION LOG', lx + 16, ly + 24);

  ctx.textAlign = 'right';
  ctx.font = '700 12px "Segoe UI", sans-serif';
  ctx.fillStyle = '#38f2e6';
  ctx.fillText(`${state.logs.length} ENTRIES RECORDED`, lx + lw - 16, ly + 24);

  const recent = state.logs.slice(0, 3);
  recent.forEach((entry, idx) => {
    const ey = ly + 40 + idx * 44;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(lx + 14, ey, lw - 28, 38);

    const tagColor =
      entry.tag === 'RELIC' ? '#ffb84d' : entry.tag === 'PLANET' ? '#38f2e6' : entry.tag === 'WARP' ? '#f472b6' : '#4ade80';
    ctx.fillStyle = tagColor;
    ctx.fillRect(lx + 14, ey, 4, 38);

    ctx.textAlign = 'left';
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.fillStyle = tagColor;
    ctx.fillText(`[${entry.tag}] ${truncateText(entry.title, 46)}`, lx + 26, ey + 15);

    ctx.font = '600 11.5px "Segoe UI", sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(truncateText(entry.body, 66), lx + 26, ey + 32);
  });
}

export function drawStarChartAndUpgradeBay(ctx, w, h, state) {
  const { ship, graph, system } = state;
  const curIdx = system.sectorIndex;
  const selIdx = state.selectedSector ?? curIdx;
  const reachable = getReachableSectors(graph, curIdx);

  ctx.fillStyle = 'rgba(4, 8, 20, 0.84)';
  ctx.fillRect(0, 0, w, h);

  // Left Panel: Deep-Sector Star Chart
  const mx = 28;
  const my = 56;
  const mw = 706;
  const mh = 688;
  drawHudPanel(ctx, mx, my, mw, mh, '#38f2e6');

  ctx.textAlign = 'left';
  ctx.font = '900 18px "Segoe UI", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('MERIDIAN REACH · DEEP-SECTOR STAR CHART', mx + 22, my + 34);

  ctx.font = '600 12.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Select a connected star sector to inspect hazards, survey sites, and warp hydrazine burn.', mx + 22, my + 56);

  // Map canvas area
  const cx = mx + 22;
  const cy = my + 72;
  const cw = mw - 44;
  const ch = 438;
  ctx.fillStyle = '#040917';
  ctx.strokeStyle = 'rgba(56, 242, 230, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.fillRect(cx, cy, cw, ch);
  ctx.strokeRect(cx, cy, cw, ch);

  // Coronal Surge Wave warning zone on left frontier
  const surgeW = Math.min(92, Math.max(48, cw * ship.surgeProgress * 0.34));
  ctx.fillStyle = 'rgba(255, 92, 119, 0.18)';
  ctx.fillRect(cx, cy, surgeW * 0.65, ch);
  ctx.fillStyle = 'rgba(255, 92, 119, 0.09)';
  ctx.fillRect(cx + surgeW * 0.65, cy, surgeW * 0.35, ch);
  ctx.strokeStyle = '#ff5c77';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(cx + surgeW, cy);
  ctx.lineTo(cx + surgeW, cy + ch);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(4, 9, 23, 0.92)';
  ctx.fillRect(cx + 6, cy + 6, 178, 22);
  ctx.textAlign = 'left';
  ctx.font = '800 11.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ff5c77';
  ctx.fillText(`SURGE FRONT (${Math.round(ship.surgeProgress * 100)}%)`, cx + 12, cy + 21);

  const nodePos = (sec) => ({
    x: cx + sec.mapX * cw,
    y: cy + sec.mapY * ch,
  });

  // Draw standard warp corridors
  const drawnPairs = new Set();
  for (const sec of graph.sectors) {
    for (const targetIdx of sec.links) {
      const key = sec.index < targetIdx ? `${sec.index}-${targetIdx}` : `${targetIdx}-${sec.index}`;
      if (drawnPairs.has(key)) continue;
      drawnPairs.add(key);
      const a = nodePos(sec);
      const b = nodePos(graph.sectors[targetIdx]);
      const activeHop = (sec.index === curIdx && reachable.includes(targetIdx)) || (targetIdx === curIdx && reachable.includes(sec.index));
      ctx.strokeStyle = activeHop ? 'rgba(56, 242, 230, 0.78)' : 'rgba(100, 116, 139, 0.42)';
      ctx.lineWidth = activeHop ? 2.8 : 1.8;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // Draw unlocked 412 Hz Vespera -> Heliopause slipstream shortcut
  if (graph.shortcutUnlocked) {
    const a = nodePos(graph.sectors[1]);
    const b = nodePos(graph.sectors[5]);
    ctx.strokeStyle = '#ffb84d';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    drawWorldPill(ctx, a.x * 0.34 + b.x * 0.66, (a.y + b.y) * 0.5 - 32, '412 Hz SLIPSTREAM (18 kg FUEL)', '#ffb84d');
  }

  // Draw sector nodes
  for (const sec of graph.sectors) {
    const p = nodePos(sec);
    const isCurrent = sec.index === curIdx;
    const isSelected = sec.index === selIdx;
    const canJump = reachable.includes(sec.index);

    const nodeColor = isCurrent ? '#4ade80' : canJump ? '#38f2e6' : sec.visited ? '#94a3b8' : '#64748b';
    if (isSelected) {
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = nodeColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = nodeColor;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Solid dark plate behind sector node label so warp lines never bleed through text
    ctx.fillStyle = 'rgba(4, 9, 23, 0.90)';
    ctx.fillRect(p.x - 78, p.y + 21, 156, 33);

    ctx.textAlign = 'center';
    ctx.font = '800 13px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(sec.name.toUpperCase(), p.x, p.y + 34);

    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.fillStyle = isCurrent ? '#4ade80' : canJump ? '#38f2e6' : '#94a3b8';
    const subTag = isCurrent
      ? 'CURRENT POSITION'
      : canJump
        ? `WARP: ${getWarpFuelCost(ship, graph, curIdx, sec.index)} kg FUEL`
        : `TIER ${sec.tier}`;
    ctx.fillText(subTag, p.x, p.y + 49);

    state.uiButtons.push({
      x: p.x - 36,
      y: p.y - 28,
      w: 72,
      h: 76,
      onClick: () => {
        state.selectedSector = sec.index;
      },
    });
  }

  // Selected Sector Dossier Footer
  const selSec = graph.sectors[selIdx];
  const fy = cy + ch + 16;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(cx, fy, cw, 142);
  ctx.strokeStyle = 'rgba(255, 184, 77, 0.45)';
  ctx.strokeRect(cx, fy, cw, 142);

  ctx.textAlign = 'left';
  ctx.font = '800 16px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffb84d';
  ctx.fillText(`${selSec.code} · ${selSec.name.toUpperCase()}  —  ${selSec.subtitle}`, cx + 18, fy + 30);

  ctx.font = '600 13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`Hazard Profile: ${selSec.hazardLabel}`, cx + 18, fy + 58);
  ctx.fillStyle = '#67e8f9';
  ctx.fillText(`Survey Progress: ${selSec.surveyedCount} / ${selSec.totalSites} Sites & Relics Logged`, cx + 18, fy + 82);

  const canWarpSel = selIdx !== curIdx && reachable.includes(selIdx);
  const warpCost = getWarpFuelCost(ship, graph, curIdx, selIdx);
  const warpLabel = selIdx === curIdx
    ? 'IN THIS SECTOR'
    : canWarpSel
      ? `ENGAGE WARP (${warpCost} kg FUEL)`
      : 'UNREACHABLE DIRECTLY';

  drawButton(
    ctx,
    state,
    cx + cw - 246,
    fy + 84,
    228,
    42,
    warpLabel,
    canWarpSel && ship.fuel >= warpCost ? '#4ade80' : '#64748b',
    () => state.actions.warp(selIdx)
  );

  // Right Panel: CSV-09 Helios Ship Upgrade & Refinery Bay
  const ux = 752;
  const uy = 56;
  const uw = 500;
  const uh = 688;
  drawHudPanel(ctx, ux, uy, uw, uh, '#ffb84d');

  ctx.textAlign = 'left';
  ctx.font = '900 18px "Segoe UI", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('CSV-09 HELIOS · ENGINEERING BAY', ux + 22, uy + 34);

  drawButton(ctx, state, ux + uw - 122, uy + 14, 102, 32, 'RESUME [M]', '#38f2e6', () => state.actions.toggleMap());

  ctx.textAlign = 'left';
  ctx.font = '800 13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#a78bfa';
  ctx.fillText(`ORE HOLD: ${Math.round(ship.ore)}t`, ux + 22, uy + 64);
  ctx.fillStyle = '#38f2e6';
  ctx.fillText(`DATA: ${ship.data} pts`, ux + 178, uy + 64);
  ctx.fillStyle = '#ffb84d';
  ctx.fillText(`FUEL: ${Math.round(ship.fuel)}/${ship.maxFuel} kg`, ux + 324, uy + 64);

  // Ore-to-Fuel Field Refinery strip
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(ux + 22, uy + 78, uw - 44, 54);
  ctx.strokeStyle = 'rgba(56, 242, 230, 0.35)';
  ctx.strokeRect(ux + 22, uy + 78, uw - 44, 54);
  ctx.textAlign = 'left';
  ctx.font = '700 13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('CRYO-REFINERY · Synthesize +35 kg Fuel', ux + 36, uy + 102);
  ctx.font = '600 11.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Cost: 14t Mineral Ore', ux + 36, uy + 121);
  drawButton(
    ctx,
    state,
    ux + uw - 168,
    uy + 88,
    134,
    34,
    'REFINE FUEL',
    ship.ore >= 14 && ship.fuel < ship.maxFuel ? '#ffb84d' : '#64748b',
    () => state.actions.refineFuel()
  );

  // 5 Ship System Upgrade Cards
  SHIP_UPGRADES.forEach((def, idx) => {
    const cyCard = uy + 148 + idx * 102;
    const cost = getUpgradeCost(ship, def);
    const affordable = !cost.maxed && ship.ore >= cost.oreCost && ship.data >= cost.dataCost;

    ctx.fillStyle = 'rgba(12, 20, 38, 0.94)';
    ctx.fillRect(ux + 22, cyCard, uw - 44, 90);
    ctx.strokeStyle = affordable ? 'rgba(74, 222, 128, 0.55)' : 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ux + 22, cyCard, uw - 44, 90);

    ctx.textAlign = 'left';
    ctx.font = '800 14px "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(def.name, ux + 36, cyCard + 25);

    // Level pips
    for (let lv = 1; lv <= def.maxLevel; lv++) {
      ctx.fillStyle = lv <= cost.level ? '#38f2e6' : '#1e293b';
      ctx.fillRect(ux + 245 + lv * 18, cyCard + 14, 12, 12);
      ctx.strokeStyle = '#38f2e6';
      ctx.strokeRect(ux + 245 + lv * 18, cyCard + 14, 12, 12);
    }

    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(def.role, ux + 36, cyCard + 48);

    ctx.font = '700 12px "Segoe UI", sans-serif';
    ctx.fillStyle = cost.maxed ? '#4ade80' : '#ffb84d';
    ctx.fillText(
      cost.maxed ? 'MAX TIER INSTALLED' : `COST: ${cost.oreCost}t ORE  +  ${cost.dataCost} DATA`,
      ux + 36,
      cyCard + 72
    );

    drawButton(
      ctx,
      state,
      ux + uw - 156,
      cyCard + 26,
      122,
      38,
      cost.maxed ? 'MAXED' : `INSTALL LV.${cost.level + 1}`,
      affordable ? '#4ade80' : '#64748b',
      () => state.actions.upgrade(def.key)
    );
  });
}

function drawHudPanel(ctx, x, y, w, h, accent) {
  ctx.fillStyle = 'rgba(6, 11, 24, 0.98)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = hexWithAlpha(accent, 0.55);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = accent;
  ctx.fillRect(x, y, 14, 3);
  ctx.fillRect(x, y, 3, 14);
  ctx.fillRect(x + w - 14, y + h - 3, 14, 3);
  ctx.fillRect(x + w - 3, y + h - 14, 3, 14);
}

function drawResourceBar(ctx, x, y, w, label, valText, ratio, color) {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.textAlign = 'left';
  ctx.font = '800 12.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(label, x, y + 12);

  ctx.textAlign = 'right';
  ctx.font = '800 13.5px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(valText, x + w, y + 12);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x, y + 17, w, 12);
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 17, Math.round(w * clamped), 12);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.48)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y + 17, w, 12);
}

function reserveWorldRect(state, wx, wy, w, h) {
  if (!state || !state.labelCtx) return;
  const { camX, camY, halfW, halfH, boxes } = state.labelCtx;
  const sx = halfW + (wx - camX) - w * 0.5;
  const sy = halfH + (wy - camY) - h * 0.5;
  boxes.push({ x: sx, y: sy, w, h });
}

function drawSmartWorldPill(ctx, state, wx, wy, text, borderColor, forceDraw) {
  if (!state || !state.labelCtx || !state.labelCtx.queue) {
    drawWorldPill(ctx, wx, wy, text, borderColor);
    return true;
  }
  state.labelCtx.queue.push({
    wx,
    wy,
    text,
    borderColor,
    priority: forceDraw ? 0 : borderColor === '#38f2e6' || borderColor === '#ffb84d' ? 1 : 2,
    forceDraw,
  });
  return true;
}

function flushWorldPills(ctx, state) {
  if (!state || !state.labelCtx) return;
  const { camX, camY, halfW, halfH, width, height, boxes, queue } = state.labelCtx;
  queue.sort((a, b) => a.priority - b.priority);

  const offsets = [0, -28, -54, 58, 84];
  for (const item of queue) {
    ctx.save();
    ctx.font = '700 12px "Segoe UI", sans-serif';
    const tw = ctx.measureText(item.text).width + 18;
    const th = 23;
    ctx.restore();

    const baseSx = halfW + (item.wx - camX);
    const baseSy = halfH + (item.wy - camY);
    let placed = false;

    for (const dy of offsets) {
      const sx = baseSx - tw * 0.5;
      const sy = baseSy + dy - th * 0.5;
      if (sx < 14 || sx + tw > width - 14 || sy < 12 || sy + th > height - 12) {
        continue;
      }
      const hit = boxes.some(
        (b) => sx < b.x + b.w + 6 && sx + tw + 6 > b.x && sy < b.y + b.h + 4 && sy + th + 4 > b.y
      );
      if (!hit) {
        boxes.push({ x: sx, y: sy, w: tw, h: th });
        drawWorldPill(ctx, item.wx, item.wy + dy, item.text, item.borderColor);
        placed = true;
        break;
      }
    }

    if (!placed && item.forceDraw) {
      boxes.push({ x: baseSx - tw * 0.5, y: baseSy - th * 0.5, w: tw, h: th });
      drawWorldPill(ctx, item.wx, item.wy, item.text, item.borderColor);
    }
  }
}

function drawWorldPill(ctx, x, y, text, borderColor) {
  ctx.save();
  ctx.font = '700 12px "Segoe UI", sans-serif';
  const padX = 9;
  const tw = ctx.measureText(text).width + padX * 2;
  const th = 23;
  ctx.fillStyle = 'rgba(6, 11, 25, 0.92)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.6;
  ctx.fillRect(x - tw * 0.5, y - th * 0.5, tw, th);
  ctx.strokeRect(x - tw * 0.5, y - th * 0.5, tw, th);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawButton(ctx, state, x, y, w, h, label, color, onClick) {
  ctx.fillStyle = hexWithAlpha(color, 0.16);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 12px "Segoe UI", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
  ctx.textBaseline = 'alphabetic';

  state.uiButtons.push({ x, y, w, h, onClick });
}

function formatMissionClock(totalSec) {
  const day = 1 + Math.floor(totalSec / 86400);
  const rem = Math.floor(totalSec % 86400);
  const hh = String(Math.floor(rem / 3600)).padStart(2, '0');
  const mm = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
  return `DAY ${String(day).padStart(2, '0')} · ${hh}:${mm}`;
}

function truncateText(str, maxChars) {
  if (!str || str.length <= maxChars) return str || '';
  return `${str.slice(0, maxChars - 1)}…`;
}

function hexWithAlpha(hex, alpha) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
