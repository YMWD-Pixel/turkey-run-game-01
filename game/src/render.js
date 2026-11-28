// Every pixel of Gobble Run: the autumn farm, the barn, the kitchen, the
// turkey, the farmer, the obstacles, and the HUD and menus drawn over them.
// All art is drawn with canvas shapes — no image files, nothing fetched.

import { FIELD, STAGES, PALETTE, FONT, LIVES, ESCAPE_DISTANCE } from './config.js';
import { FARMER_CHASE, FARMER_SEARCH, FARMER_SPRINT } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Round a rectangle path (no ctx.roundRect, for older Chrome). */
function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align = 'center') {
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(58, 36, 16, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const state = { width: FIELD.width, height: FIELD.height, shake: 0 };

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.floor(FIELD.width * scale);
    canvas.height = Math.floor(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }

  function withField(draw) {
    const scale = canvas.width / FIELD.width;
    ctx.save();
    ctx.scale(scale, scale);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    draw();
    ctx.restore();
  }

  function drawSky(stage, scrolled) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.skyTop);
    gradient.addColorStop(1, stage.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun and slow clouds.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 - scrolled * 0.08) % (FIELD.width + 260) + FIELD.width + 260) % (FIELD.width + 260) - 130;
      const cy = 90 + i * 55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 45, cy + 8, 48, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFarmBackdrop(stageIndex, scrolled) {
    if (stageIndex === 2) {
      drawKitchenBackdrop(scrolled);
      return;
    }
    // Rolling hills, a red barn and fence posts drifting past.
    ctx.fillStyle = stageIndex === 1 ? '#7a5a2e' : '#6d8a4a';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.ellipse(320, FIELD.groundY + 40, 420, 90, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(980, FIELD.groundY + 30, 480, 80, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    drawBarn(880 - ((scrolled * 0.25) % 1600), 430);
    drawWindmill(220 - ((scrolled * 0.2) % 1600), 400);
    // Fence posts along the field.
    ctx.fillStyle = '#7a4a26';
    const spacing = 130;
    const offset = -(scrolled % spacing);
    for (let x = offset; x < FIELD.width + spacing; x += spacing) {
      ctx.fillRect(x, FIELD.groundY - 52, 10, 52);
    }
    ctx.fillRect(0, FIELD.groundY - 46, FIELD.width, 8);
  }

  function drawBarn(x, y) {
    if (x < -260 || x > FIELD.width + 40) return;
    ctx.fillStyle = '#a83226';
    ctx.fillRect(x, y, 190, 150);
    ctx.fillStyle = '#7c241a';
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 95, y - 62);
    ctx.lineTo(x + 202, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e6c9';
    ctx.fillRect(x + 70, y + 62, 50, 88);
    ctx.strokeStyle = '#f2e6c9';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 70, y + 62);
    ctx.lineTo(x + 120, y + 150);
    ctx.moveTo(x + 120, y + 62);
    ctx.lineTo(x + 70, y + 150);
    ctx.stroke();
  }

  function drawWindmill(x, y) {
    if (x < -140 || x > FIELD.width + 40) return;
    ctx.fillStyle = '#8a6a3c';
    ctx.beginPath();
    ctx.moveTo(x, y + 130);
    ctx.lineTo(x + 26, y);
    ctx.lineTo(x + 52, y + 130);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2 + 0.6;
      ctx.moveTo(x + 26, y + 6);
      ctx.lineTo(x + 26 + Math.cos(a) * 52, y + 6 + Math.sin(a) * 52);
    }
    ctx.stroke();
  }

  function drawKitchenBackdrop(scrolled) {
    // Inside the farmhouse kitchen: tiled wall, window, table, hanging pans.
    ctx.fillStyle = '#e8d5b0';
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    ctx.strokeStyle = 'rgba(120, 90, 60, 0.35)';
    ctx.lineWidth = 2;
    for (let y = 40; y < FIELD.groundY; y += 56) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    // Window with the farm outside.
    ctx.fillStyle = '#7fb3d5';
    ctx.fillRect(120, 90, 220, 170);
    ctx.fillStyle = '#f7e6a2';
    ctx.beginPath();
    ctx.arc(300, 140, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d8a4a';
    ctx.fillRect(120, 210, 220, 50);
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 8;
    ctx.strokeRect(120, 90, 220, 170);
    ctx.beginPath();
    ctx.moveTo(230, 90);
    ctx.lineTo(230, 260);
    ctx.moveTo(120, 175);
    ctx.lineTo(340, 175);
    ctx.stroke();
    // Hanging pans drifting with the scroll.
    for (let i = 0; i < 3; i += 1) {
      const px = 620 + i * 170 - ((scrolled * 0.3) % 510);
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(px, 130, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#555';
      ctx.beginPath();
      ctx.arc(px, 130, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    // The big table the turkey runs along behind.
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(0, FIELD.groundY - 90, FIELD.width, 26);
    ctx.fillStyle = '#5a3418';
    ctx.fillRect(60, FIELD.groundY - 64, 18, 64);
    ctx.fillRect(1200, FIELD.groundY - 64, 18, 64);
  }

  function drawGround(stage) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 12);
    // Grass tufts and floorboards scrolling past.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.lineWidth = 2;
    for (let x = 20; x < FIELD.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 26);
      ctx.lineTo(x + 6, FIELD.groundY + 16);
      ctx.lineTo(x + 12, FIELD.groundY + 26);
      ctx.stroke();
    }
  }

  function drawHaystack(x) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(x - 70, FIELD.groundY);
    ctx.quadraticCurveTo(x - 62, FIELD.groundY - 78, x, FIELD.groundY - 88);
    ctx.quadraticCurveTo(x + 62, FIELD.groundY - 78, x + 70, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a8762a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 24, FIELD.groundY - 78 + Math.abs(i) * 8);
      ctx.lineTo(x + i * 20, FIELD.groundY - 8);
      ctx.stroke();
    }
    text(ctx, 'HIDE ↓', x, FIELD.groundY - 108, 20, PALETTE.text);
  }

  function drawTurkey(turkey, time) {
    if (turkey.hidden) return; // tucked inside the haystack
    const x = turkey.x;
    const y = turkey.y;
    const bob = turkey.onGround ? Math.sin(turkey.runCycle * 2) * 3 : 0;
    const legSwing = turkey.onGround ? Math.sin(turkey.runCycle * 2) * 10 : 8;
    ctx.save();
    ctx.translate(x, y + bob);
    if (turkey.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    // Tail feathers, fanned.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45;
      ctx.save();
      ctx.translate(6, 22);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
      ctx.beginPath();
      ctx.ellipse(-16, -26, 10, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(30, 30, 32, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(26, 32, 18, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(22, 52);
    ctx.lineTo(22 + legSwing, 58);
    ctx.moveTo(38, 52);
    ctx.lineTo(38 - legSwing, 58);
    ctx.stroke();
    // Neck and head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(52, -6, 10, 26);
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(58, -10, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle and eye.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(68, -12);
    ctx.lineTo(80, -8);
    ctx.lineTo(68, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(64, 2, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(61, -13, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(farmer, turkeyX, time) {
    const x = turkeyX - farmer.gap;
    const y = FIELD.groundY - 108;
    const sprinting = farmer.state === FARMER_SPRINT;
    const searching = farmer.state === FARMER_SEARCH;
    const legSwing = sprinting ? 16 : 9;
    const phase = time * (sprinting ? 16 : 10);
    ctx.save();
    ctx.translate(x, y);
    // Legs (overalls).
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(24, 62);
    ctx.lineTo(24 + Math.sin(phase) * legSwing, 104);
    ctx.moveTo(40, 62);
    ctx.lineTo(40 - Math.sin(phase) * legSwing, 104);
    ctx.stroke();
    // Body: plaid shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(12, 26, 44, 40);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(16, 48, 36, 22);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 40);
    ctx.lineTo(56, 40);
    ctx.moveTo(12, 54);
    ctx.lineTo(56, 54);
    ctx.stroke();
    // Arms: one reaching forward, one holding the pitchfork.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(52, 34);
    ctx.lineTo(72, 26 + Math.sin(phase) * 4);
    ctx.stroke();
    // Pitchfork.
    ctx.strokeStyle = '#8a6a3c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(66, 18);
    ctx.lineTo(66, 96);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(66 + i * 7, 18);
      ctx.lineTo(66 + i * 7, 2);
      ctx.stroke();
    }
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(34, 14, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(34, 4, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(20, -12, 28, 14);
    // Angry eyes and moustache.
    ctx.fillStyle = '#222';
    ctx.fillRect(38, 10, 4, 3);
    ctx.fillRect(48, 10, 4, 3);
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(38, 20, 16, 4);
    if (searching) {
      text(ctx, '?', 34, -26, 30, '#fff', 'center');
    }
    if (farmer.spottedFlash > 0) {
      text(ctx, '!', 78, -8, 34, '#ffdf3d', 'center');
    }
    ctx.restore();
    if (sprinting) {
      outlinedText(ctx, "HE'S RIGHT BEHIND YOU!", FIELD.width / 2, 120, 30, '#ffdf3d');
    }
  }

  function drawObstacle(thing) {
    const { x, y, width, height, kind } = thing;
    if (kind === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(x, y, 8, height);
      ctx.fillRect(x + width - 8, y, 8, height);
      ctx.fillRect(x, y + 8, width, 10);
      ctx.fillRect(x, y + height / 2, width, 10);
      ctx.fillStyle = '#a8762a';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 4, y - 10);
      ctx.lineTo(x + 8, y);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'haybale') {
      ctx.fillStyle = '#d9a441';
      roundedRect(ctx, x, y, width, height, 12);
      ctx.fill();
      ctx.strokeStyle = '#a8762a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 12);
      ctx.lineTo(x + width - 10, y + 12);
      ctx.moveTo(x + 10, y + height - 12);
      ctx.lineTo(x + width - 10, y + height - 12);
      ctx.stroke();
    } else if (kind === 'puddle') {
      ctx.fillStyle = '#5a7a9c';
      ctx.beginPath();
      ctx.ellipse(x + width / 2, FIELD.groundY + 4, width / 2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(x + width / 3, FIELD.groundY + 2, 18, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'knife') {
      // A carving knife swinging down from the top of the frame.
      const sway = Math.sin(thing.bob) * 14;
      ctx.save();
      ctx.translate(x + width / 2 + sway, y);
      ctx.rotate(Math.sin(thing.bob) * 0.25);
      ctx.fillStyle = '#c9ced6';
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.lineTo(10, height - 26);
      ctx.lineTo(0, height - 8);
      ctx.lineTo(-10, height - 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(-7, -26, 14, 28);
      ctx.restore();
      ctx.fillStyle = 'rgba(229, 83, 75, 0.85)';
      text(ctx, '!', x + width / 2, y - 40, 26, '#ffdf3d');
    } else if (kind === 'oven') {
      ctx.fillStyle = '#3a3a3a';
      roundedRect(ctx, x, y, width, height, 8);
      ctx.fill();
      ctx.fillStyle = '#e5534b';
      roundedRect(ctx, x + 12, y + 14, width - 24, 44, 6);
      ctx.fill();
      ctx.fillStyle = '#f2994a';
      ctx.beginPath();
      ctx.moveTo(x + 26, y + 58);
      ctx.lineTo(x + 36, y + 30);
      ctx.lineTo(x + 46, y + 58);
      ctx.moveTo(x + 60, y + 58);
      ctx.lineTo(x + 70, y + 34);
      ctx.lineTo(x + 80, y + 58);
      ctx.fill();
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + width - 22, y + 70, 12, 8);
    } else if (kind === 'rollingpin') {
      ctx.save();
      ctx.translate(x + width / 2, y + height / 2);
      ctx.rotate(thing.bob);
      ctx.fillStyle = '#d9b36c';
      roundedRect(ctx, -width / 2, -height / 2, width, height, 10);
      ctx.fill();
      ctx.fillStyle = '#8a6a3c';
      ctx.fillRect(-width / 2 - 10, -5, 12, 10);
      ctx.fillRect(width / 2 - 2, -5, 12, 10);
      ctx.restore();
    } else if (kind === 'pot') {
      ctx.fillStyle = '#4a4a4a';
      roundedRect(ctx, x, y, width, height, 10);
      ctx.fill();
      ctx.fillStyle = '#e8e0d0';
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + 6, width / 2 - 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + width / 2, y - 6, 14, Math.PI, 0);
      ctx.stroke();
    }
  }

  function drawPickup(thing, time) {
    const bobY = Math.sin(thing.bob) * 5;
    const { x, y, kind } = thing;
    ctx.save();
    ctx.translate(x, y + bobY);
    if (kind === 'corn') {
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.ellipse(13, 13, 11, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7da05c';
      ctx.beginPath();
      ctx.moveTo(2, 26);
      ctx.lineTo(13, 12);
      ctx.lineTo(24, 26);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'pie') {
      ctx.fillStyle = '#c97b2e';
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.lineTo(28, 26);
      ctx.lineTo(14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e5534b';
      ctx.beginPath();
      ctx.arc(14, 20, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'feather') {
      ctx.fillStyle = '#fff7e6';
      ctx.beginPath();
      ctx.ellipse(13, 13, 7, 14, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9b36c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(13, 26);
      ctx.lineTo(20, 0);
      ctx.stroke();
    }
    ctx.restore();
    void time;
  }

  function drawHearts(lives) {
    for (let i = 0; i < LIVES; i += 1) {
      const x = 1180 + i * -34;
      const y = 30;
      ctx.fillStyle = i < lives ? PALETTE.heart : PALETTE.heartEmpty;
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 12, x, y - 4);
      ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
  }

  function drawHud(world, best, muted) {
    const s = world.state;
    ctx.fillStyle = PALETTE.panel;
    roundedRect(ctx, 12, 10, FIELD.width - 24, 56, 12);
    ctx.fill();
    text(ctx, `SCORE ${s.score}`, 30, 38, 24, PALETTE.text, 'left');
    const metres = Math.floor(s.distance);
    text(ctx, `DISTANCE ${metres}m / ${ESCAPE_DISTANCE}m`, 300, 38, 24, PALETTE.text, 'left');
    // Progress bar to the woods.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundedRect(ctx, 640, 26, 260, 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    roundedRect(ctx, 640, 26, 260 * Math.min(1, s.distance / ESCAPE_DISTANCE), 14, 7);
    ctx.fill();
    // A little pine tree marks the woods at the end of the bar.
    ctx.fillStyle = '#2e5a2e';
    ctx.beginPath();
    ctx.moveTo(912, 18);
    ctx.lineTo(922, 38);
    ctx.lineTo(902, 38);
    ctx.closePath();
    ctx.fill();
    text(ctx, STAGES[s.stageIndex].name, 940, 38, 22, PALETTE.gold, 'left');
    drawHearts(s.lives);
    text(ctx, `BEST ${best}`, 250, 91, 16, 'rgba(255,247,230,0.85)', 'left');
    // Farmer gap meter.
    ctx.fillStyle = PALETTE.panel;
    roundedRect(ctx, 12, 76, 220, 30, 8);
    ctx.fill();
    text(ctx, 'FARMER', 22, 91, 14, PALETTE.text, 'left');
    const gapRatio = Math.max(0, Math.min(1, world.farmer.gap / 260));
    ctx.fillStyle = gapRatio < 0.4 ? '#e5534b' : '#f2c94c';
    roundedRect(ctx, 96, 84, 110 * gapRatio, 14, 7);
    ctx.fill();
    if (world.shieldTime > 0) {
      text(ctx, 'FEATHER SHIELD', FIELD.width / 2, 100, 20, '#bfe3ff');
    }
    ctx.fillStyle = 'rgba(58, 36, 16, 0.6)';
    roundedRect(ctx, 12, FIELD.height - 34, 132, 24, 8);
    ctx.fill();
    text(ctx, muted ? 'MUTED  (M)' : 'SOUND ON  (M)', 20, FIELD.height - 22, 14, PALETTE.text, 'left');
    if (world.bannerTime > 0) {
      ctx.fillStyle = 'rgba(58, 36, 16, 0.55)';
      roundedRect(ctx, FIELD.width / 2 - 260, 130, 520, 52, 12);
      ctx.fill();
      outlinedText(ctx, world.banner, FIELD.width / 2, 156, 28, PALETTE.text);
    }
  }

  function drawTitle(world, best) {
    withField(() => {
      const stage = STAGES[0];
      drawSky(stage, 0);
      drawFarmBackdrop(0, 0);
      drawGround(stage);
      drawHaystack(1050);
      drawTurkey({ x: 300, y: FIELD.groundY - 58, onGround: true, hidden: false, invulnerable: 0, runCycle: 0.6 }, 0);
      drawFarmer({ gap: 190, state: FARMER_CHASE, searchTime: 0, sprintTime: 0, spottedFlash: 0 }, 300, 0);
      ctx.fillStyle = 'rgba(58, 36, 16, 0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      outlinedText(ctx, 'GOBBLE RUN', FIELD.width / 2, 150, 84, '#f2c94c');
      outlinedText(ctx, 'The Great Thanksgiving Escape', FIELD.width / 2, 220, 32, PALETTE.text);
      text(ctx, 'You are the turkey. The farmer wants you for dinner. Run 1000m to the woods!', FIELD.width / 2, 280, 24, PALETTE.text);
      ctx.fillStyle = PALETTE.panel;
      roundedRect(ctx, FIELD.width / 2 - 330, 320, 660, 150, 14);
      ctx.fill();
      text(ctx, 'SPACE / ↑ / CLICK — jump', FIELD.width / 2, 348, 22, PALETTE.text);
      text(ctx, '↓ near a haystack — hide from the farmer', FIELD.width / 2, 380, 22, PALETTE.text);
      text(ctx, 'SHIFT — dash   •   P — pause   •   M — mute', FIELD.width / 2, 412, 22, PALETTE.text);
      text(ctx, 'Dodge fences, knives and the oven. Grab corn and pie. Do not get caught!', FIELD.width / 2, 444, 22, '#f2c94c');
      const pulse = 0.75 + Math.sin(Date.now() / 300) * 0.25;
      ctx.globalAlpha = pulse;
      outlinedText(ctx, 'PRESS SPACE OR CLICK TO START', FIELD.width / 2, 540, 30, '#fff7e6');
      ctx.globalAlpha = 1;
      if (best > 0) text(ctx, `Best score: ${best}`, FIELD.width / 2, 590, 22, PALETTE.text);
      text(ctx, 'An original game — no turkeys were harmed. The farmer disagrees.', FIELD.width / 2, 660, 16, 'rgba(255,247,230,0.7)');
    });
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    outlinedText(ctx, 'PAUSED', FIELD.width / 2, 320, 64, PALETTE.text);
    text(ctx, 'Press P or click to keep running', FIELD.width / 2, 390, 24, PALETTE.text);
  }

  function drawOver(world, best) {
    const s = world.state;
    withField(() => {
      const stage = STAGES[s.stageIndex];
      drawSky(stage, world.scrolled);
      drawFarmBackdrop(s.stageIndex, world.scrolled);
      drawGround(stage);
      if (s.escaped) {
        drawTurkey({ x: 620, y: FIELD.groundY - 58, onGround: true, hidden: false, invulnerable: 0, runCycle: 0 }, 0);
        ctx.fillStyle = '#2e5a2e';
        ctx.beginPath();
        ctx.moveTo(1080, FIELD.groundY);
        ctx.lineTo(1120, FIELD.groundY - 190);
        ctx.lineTo(1160, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2e5a2e';
        ctx.beginPath();
        ctx.moveTo(160, FIELD.groundY);
        ctx.lineTo(200, FIELD.groundY - 170);
        ctx.lineTo(240, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
      } else {
        drawFarmer(world.farmer, s.turkey.x, 0);
        drawTurkey({ x: s.turkey.x, y: FIELD.groundY - 58, onGround: true, hidden: false, invulnerable: 0, runCycle: 0 }, 0);
      }
      ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      if (s.escaped) {
        outlinedText(ctx, 'ESCAPED!', FIELD.width / 2, 180, 76, '#7ddb7d');
        text(ctx, 'You made it to the woods. No Thanksgiving dinner for you!', FIELD.width / 2, 250, 26, PALETTE.text);
      } else {
        outlinedText(ctx, 'CAUGHT!', FIELD.width / 2, 180, 76, '#e5534b');
        text(ctx, 'The farmer got you… Thanksgiving dinner is served.', FIELD.width / 2, 250, 26, PALETTE.text);
      }
      text(ctx, `Score ${s.score}   •   Distance ${Math.floor(s.distance)}m   •   Best combo x${s.bestCombo}`, FIELD.width / 2, 310, 24, PALETTE.text);
      text(ctx, `Best score: ${best}`, FIELD.width / 2, 350, 24, PALETTE.text);
      const pulse = 0.75 + Math.sin(Date.now() / 300) * 0.25;
      ctx.globalAlpha = pulse;
      outlinedText(ctx, 'PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 430, 30, '#fff7e6');
      ctx.globalAlpha = 1;
    });
  }

  return {
    resize,
    setShake(amount) {
      state.shake = amount;
    },
    draw(world, screen, best, muted, time) {
      if (screen === SCREEN_TITLE) {
        drawTitle(world, best);
        return;
      }
      if (screen === SCREEN_OVER) {
        drawOver(world, best);
        return;
      }
      withField(() => {
        const s = world.state;
        const stage = STAGES[s.stageIndex];
        drawSky(stage, world.scrolled);
        drawFarmBackdrop(s.stageIndex, world.scrolled);
        drawGround(stage);
        for (const stack of world.haystacks) {
          if (stack.active) drawHaystack(stack.x);
        }
        for (const thing of world.things) {
          if (!thing.active) continue;
          if (thing.kind === 'corn' || thing.kind === 'pie' || thing.kind === 'feather') drawPickup(thing, time);
          else drawObstacle(thing);
        }
        drawTurkey(s.turkey, time);
        drawFarmer(world.farmer, s.turkey.x, time);
        // Feather shield ring around the turkey.
        if (world.shieldTime > 0 && !s.turkey.hidden) {
          ctx.strokeStyle = 'rgba(191, 227, 255, 0.9)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(s.turkey.x + 31, s.turkey.y + 28, 48, 0, Math.PI * 2);
          ctx.stroke();
        }
        drawHud(world, best, muted);
        if (screen === SCREEN_PAUSED) drawPaused();
      });
    },
  };
}
