// The landing scene. The load curve is the storm cloud, x is time, and the figure walking
// under the hail is the service being tested.
import { botsAt, niceScale, parseShape } from './shape.js';

const DURATION = 300; // seconds of test on the x axis
const CROSSING = 30; // seconds the figure takes to walk through them
const HEADROOM = 54; // pixels above the highest point of the curve, for the label
const ROAD = 34;

/** @param {HTMLElement} root Element that holds the canvas and its controls. */
export function startStorm(root) {
  const find = (selector) => root.querySelector(selector);
  const canvas = find('canvas');
  const ctx = canvas.getContext('2d');
  const input = find('[data-formula-input]');
  const problem = find('[data-problem]');
  const readout = find('[data-readout]');
  const pause = find('[data-pause]');
  const presets = [...root.querySelectorAll('[data-formula]')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const color = {};
  const cloud = document.createElement('canvas');
  let width = 0, height = 0, ratio = 1, font = 'sans-serif';
  let shape = () => 0;
  let load = new Float32Array(0); // height of the curve at each pixel, from 0 to 1
  let peak = 0, scale = 1, density = 1;
  let time = 62, stride = 0, lean = 0, rattle = 0;
  let stones = [];
  let canopy = { x: -999, y: 0, radius: 1, up: [0, -1], top: 0 };
  let playing = !reducedMotion.matches, visible = true, nextFrame = 0, lastFrame = 0;

  // --- Layout ---------------------------------------------------------------

  const base = () => height * 0.52; // flat underside of the cloud
  const ground = () => height - ROAD;
  const margin = () => Math.min(28, width * 0.03);
  const xAt = (seconds) => margin() + (width - 2 * margin()) * (seconds / DURATION);
  const secondsAt = (x) => ((x - margin()) / (width - 2 * margin())) * DURATION;
  const loadAt = (x) => load[Math.round(x)] ?? 0;
  const curveY = (x) => base() - loadAt(x) * (base() - HEADROOM);

  function measure() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    [width, height] = [box.width, box.height];
    ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    font = getComputedStyle(root).fontFamily;
    applyShape();
  }

  function applyShape({ keepStones = false } = {}) {
    if (!width) return;
    const bots = Array.from({ length: Math.ceil(width) }, (_, x) => {
      const seconds = secondsAt(x);
      return seconds < 0 || seconds > DURATION ? 0 : botsAt(shape, seconds);
    });
    peak = Math.max(...bots);
    scale = niceScale(peak);
    load = Float32Array.from(bots, (count) => count / scale);
    // A hundred bots drizzle, ten thousand pour.
    density = peak ? Math.min(2.4, Math.max(0.16, (Math.log10(peak + 1) / 2.95) ** 2)) : 0;
    paintCloud();
    if (!keepStones) settleStones();
    describe();
    draw();
  }

  /** Every bot pauses between actions, for 5 seconds unless the script says otherwise. */
  function describe() {
    if (!problem.hidden) return;
    const number = (value) => value.toLocaleString('en-US');
    const rate = Math.round(peak / 5);
    const actions = peak < 5 ? 'less than one action' : rate === 1 ? 'about one action' : `up to ${number(rate)} actions`;
    readout.textContent = peak
      ? `Up to ${number(peak)} bot${peak === 1 ? '' : 's'} at once. Each pauses 5 seconds between actions unless you change it, so that is ${actions} a second.`
      : 'No bots in these five minutes.';
  }

  // --- Hail -----------------------------------------------------------------

  function addStone(y = base() + 4 + Math.random() * 10) {
    const x = Math.random() * width;
    if (Math.random() > loadAt(x)) return;
    const radius = 1.7 + Math.random() ** 2 * 3.1;
    stones.push({
      x, y, radius,
      vx: -46 - Math.random() * 26,
      vy: 270 + radius * 34 + Math.random() * 60,
      angle: Math.random() * 6,
      bounced: false, onCanopy: false, life: 1,
    });
  }

  /** Fills the scene as if it had been hailing for a while. */
  function settleStones() {
    stones = [];
    for (let i = 0; i < width * density * 0.5; i++) addStone(base() + Math.random() * (ground() - base()));
    lean = loadAt(xAt(time));
    canopy = drawWalker(xAt(time));
    for (let i = 0; i < 70; i++) moveStones(1 / 60);
  }

  function moveStones(dt) {
    for (let due = width * density * 0.95 * dt + Math.random(); due >= 1; due--) addStone();
    for (const stone of stones) {
      stone.x += stone.vx * dt;
      stone.y += stone.vy * dt;
      stone.angle += dt * 5;
      if (stone.bounced) {
        stone.vy += 900 * dt;
        stone.life -= dt * (stone.y > ground() - 2 ? 6 : 1.9);
      }
      if (!stone.onCanopy) bounceOnCanopy(stone);
      if (!stone.bounced && stone.y > ground() - stone.radius) {
        Object.assign(stone, {
          y: ground() - stone.radius, bounced: true, life: 0.62,
          vx: (Math.random() - 0.6) * 90, vy: -(40 + Math.random() * 95),
        });
      }
    }
    stones = stones.filter((stone) => stone.life > 0 && stone.y < height + 8 && stone.x > -12);
  }

  function bounceOnCanopy(stone) {
    const dx = stone.x - canopy.x, dy = stone.y - canopy.y;
    const distance = Math.hypot(dx, dy), reach = canopy.radius + stone.radius;
    const above = dx * canopy.up[0] + dy * canopy.up[1] > canopy.radius * 0.1;
    if (distance >= reach || !above) return;
    const nx = dx / distance, ny = dy / distance, speed = 70 + Math.random() * 150;
    Object.assign(stone, {
      x: canopy.x + nx * (reach + 1), y: canopy.y + ny * (reach + 1),
      vx: nx * speed + (Math.random() - 0.5) * 60, vy: ny * speed - 50,
      bounced: true, onCanopy: true, life: 0.9,
    });
    rattle = Math.min(1, rattle + 0.1 + stone.radius * 0.02);
  }

  function traceStone({ x, y, radius, angle }) {
    for (let i = 0; i <= 6; i++) {
      const r = radius * (i % 2 ? 0.9 : 1.05), a = angle + (i * Math.PI) / 3;
      ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
    }
  }

  // --- The figure -------------------------------------------------------------
  // Drawn on a grid where the ground is at y = 478 and the figure is about 450 tall.

  function limb(points, thickness, style) {
    ctx.beginPath();
    points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
    ctx.lineWidth = thickness;
    ctx.strokeStyle = style;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke();
  }

  /** Hip, knee, ankle and toe. The first half of a stride is on the ground, the second in the air. */
  function leg([hipX, hipY], phase) {
    const part = phase - Math.floor(phase), planted = part < 0.5, u = (part * 2) % 1;
    const footX = hipX + (planted ? 50 - u * 108 : u * 108 - 58);
    const footY = planted ? 466 : 466 - Math.sin(u * Math.PI) * 26;
    const bone = 61, dx = footX - hipX, dy = footY - hipY;
    const reach = Math.min(bone * 2 - 0.5, Math.hypot(dx, dy));
    const thigh = Math.atan2(dy, dx) - Math.acos(reach / (2 * bone));
    const toe = planted ? Math.max(0, u - 0.72) * 2.6 : 0.73 - u * 0.95;
    return [
      [hipX, hipY],
      [hipX + bone * Math.cos(thigh), hipY + bone * Math.sin(thigh)],
      [footX, footY],
      [footX + 25 * Math.cos(toe), footY + 22 * Math.sin(toe)],
    ];
  }

  function traceCanopy(halfWidth, tall) {
    const scallop = halfWidth / 2, r = scallop * 0.6, drop = Math.sqrt(r * r - (scallop / 2) ** 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, halfWidth, tall, 0, Math.PI, 0);
    for (let i = 0; i < 4; i++) {
      const middle = halfWidth - scallop * (i + 0.5);
      ctx.arc(middle, drop, r, Math.atan2(-drop, scallop / 2), Math.atan2(-drop, -scallop / 2), true);
    }
    ctx.closePath();
  }

  /** Draws the figure and returns the canopy, which the stones bounce on. */
  function drawWalker(x) {
    const size = Math.min(0.44, (ground() - base()) / 505);
    const bend = 0.05 + lean * 0.17; // the heavier the hail, the lower it leans
    const tilt = 0.07 + lean * 0.42 + rattle * (Math.random() - 0.5) * 0.09;
    const hip = [220, 352 + 12 * lean + Math.cos(stride * 4 * Math.PI) * 3];
    const body = (px, py) => {
      const dx = px - 220, dy = py - 352;
      return [
        hip[0] + dx * Math.cos(bend) - dy * Math.sin(bend),
        hip[1] + dx * Math.sin(bend) + dy * Math.cos(bend),
      ];
    };
    const hand = body(300, 258 + 6 * lean), up = [Math.sin(tilt), -Math.cos(tilt)];
    const shaft = (distance) => [hand[0] + up[0] * distance, hand[1] + up[1] * distance];
    const rim = shaft(100), halfWidth = 168, tall = 138;

    ctx.save();
    ctx.translate(x, ground());
    ctx.scale(size, size);
    ctx.translate(-232, -478);
    limb(leg([hip[0] - 4, hip[1]], stride + 0.5), 28, color.figure);
    limb(leg([hip[0] + 4, hip[1]], stride), 28, color.figure);

    ctx.beginPath(); // coat
    ctx.moveTo(...body(204, 268));
    ctx.bezierCurveTo(...body(212, 238), ...body(256, 236), ...body(264, 268));
    ctx.lineTo(...body(262, 360));
    ctx.bezierCurveTo(...body(256, 376), ...body(186, 380), ...body(168 - 8 * lean, 364));
    ctx.bezierCurveTo(...body(180, 330), ...body(192, 300), ...body(204, 268));
    ctx.fillStyle = ctx.strokeStyle = color.figure;
    ctx.lineWidth = 16;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath(); // head
    ctx.arc(...body(243, 200), 34, 0, Math.PI * 2);
    ctx.fill();

    limb([shaft(100), shaft(-8)], 11, color.umbrella);
    limb([body(246, 280), body(276, 308), hand], 22, color.figure);
    ctx.translate(...rim);
    ctx.rotate(tilt);
    traceCanopy(halfWidth, tall);
    ctx.fillStyle = ctx.strokeStyle = color.umbrella;
    ctx.lineWidth = 8;
    ctx.fill();
    ctx.stroke();
    limb([[0, -tall], [0, -tall - 17]], 11, color.umbrella);
    ctx.restore();

    const rimY = ground() + (rim[1] - 478) * size;
    return {
      x: x + (rim[0] - 232) * size,
      y: rimY + 18 * size,
      radius: 158 * size,
      up,
      top: rimY - (tall + 22) * size,
    };
  }

  // --- Cloud, road and labels ---------------------------------------------------

  /** The cloud changes only with the formula or the size, so it is painted once. */
  function paintCloud() {
    const paper = cloud.getContext('2d'), left = Math.ceil(margin()), right = width - margin();
    cloud.width = canvas.width;
    cloud.height = canvas.height;
    paper.scale(ratio, ratio);

    const curve = new Path2D();
    for (let x = left; x <= right; x++) curve[x === left ? 'moveTo' : 'lineTo'](x, curveY(x));
    const body = new Path2D(curve);
    body.lineTo(right, base());
    body.lineTo(left, base());
    body.closePath();
    const tall = (x) => base() - curveY(x);
    const puffs = (radiusAt, step, least) => {
      const path = new Path2D();
      for (let x = left + 6, n = 0; x < right - 6; n++) {
        const radius = radiusAt(tall(x), n);
        if (radius > least) {
          path.moveTo(x + radius, base());
          path.arc(x, base(), radius, 0, Math.PI * 2);
        }
        x += Math.max(8, radius * step);
      }
      return path;
    };

    paper.fillStyle = color.cloud;
    paper.fill(body);
    paper.fill(puffs((h, n) => Math.min(15, h * 0.2) * (0.72 + 0.28 * Math.sin(n * 2.4)), 1.25, 1.6)); // underside
    paper.save();
    paper.clip(body); // the volume never leaves the exact curve
    paper.fillStyle = color.puff;
    paper.fill(puffs((h, n) => h * (0.4 + 0.13 * Math.sin(n * 2.3 + 1)), 1.15, 6));
    paper.restore();
    paper.strokeStyle = color.curve;
    paper.lineWidth = 3.5;
    paper.lineJoin = paper.lineCap = 'round';
    paper.stroke(curve);
  }

  function drawScale() {
    ctx.strokeStyle = ctx.fillStyle = color.axis;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([1, 7]);
    ctx.beginPath();
    ctx.moveTo(margin(), HEADROOM);
    ctx.lineTo(width - margin(), HEADROOM);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `600 13px ${font}`;
    const walkerOnTheLeft = time < DURATION / 2; // keep clear of its label
    ctx.textAlign = walkerOnTheLeft ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`${scale.toLocaleString('en-US')} bots`, walkerOnTheLeft ? width - margin() : margin(), HEADROOM - 7);
  }

  function drawRoad() {
    ctx.fillStyle = color.road;
    ctx.fillRect(0, ground(), width, ROAD);
    ctx.fillStyle = color.mark;
    ctx.fillRect(0, ground(), width, 2);
    ctx.font = `600 13px ${font}`;
    ctx.textBaseline = 'middle';
    for (let minute = 0; minute <= 5; minute++) {
      const x = xAt(minute * 60);
      ctx.fillRect(x - 1, ground(), 2, 9);
      ctx.textAlign = minute === 0 ? 'left' : minute === 5 ? 'right' : 'center';
      ctx.fillText(minute === 5 && width > 520 ? '5:00 minutes' : `${minute}:00`, x, ground() + 20);
    }
  }

  function drawLabel(x, y) {
    const bots = botsAt(shape, time);
    const clock = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
    const count = `${bots.toLocaleString('en-US')} bot${bots === 1 ? '' : 's'}`, when = `at ${clock}`;
    const strong = `700 17px ${font}`, light = `500 13px ${font}`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.font = strong;
    const countWidth = ctx.measureText(count).width;
    ctx.font = light;
    const boxWidth = countWidth + ctx.measureText(when).width + 28, boxHeight = 30;
    const left = Math.max(6, Math.min(width - boxWidth - 6, x - boxWidth / 2));
    const top = Math.max(4, y - boxHeight - 12);
    ctx.fillStyle = color.curve;
    ctx.beginPath();
    ctx.roundRect(left, top, boxWidth, boxHeight, 6);
    ctx.moveTo(x - 6, top + boxHeight - 1);
    ctx.lineTo(x + 6, top + boxHeight - 1);
    ctx.lineTo(x, top + boxHeight + 7);
    ctx.fill();
    ctx.fillStyle = color.label;
    ctx.font = strong;
    ctx.fillText(count, left + 10, top + 21);
    ctx.font = light;
    ctx.fillText(when, left + 18 + countWidth, top + 20.5);
  }

  function draw() {
    if (!width) return;
    const x = xAt(time), y = curveY(x);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawScale();
    ctx.drawImage(cloud, 0, 0, width, height);
    drawRoad();
    canopy = drawWalker(x);

    ctx.fillStyle = color.stone;
    ctx.beginPath();
    stones.filter((stone) => stone.life >= 0.35).forEach(traceStone);
    ctx.fill();
    for (const stone of stones.filter(({ life }) => life < 0.35)) {
      ctx.globalAlpha = stone.life / 0.35;
      ctx.beginPath();
      traceStone(stone);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = ctx.fillStyle = color.curve;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(x, Math.max(base() + 2, canopy.top - 6));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    drawLabel(x, y);
  }

  /** Starts the animation, or stops it when it is paused or out of sight. */
  function animate() {
    const run = playing && visible && width > 0;
    if (run && !nextFrame) nextFrame = requestAnimationFrame(frame);
    if (!run) {
      cancelAnimationFrame(nextFrame);
      nextFrame = 0;
    }
  }

  function frame(now) {
    nextFrame = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    time = (time + dt * (DURATION / CROSSING)) % DURATION;
    stride += dt * 1.12;
    rattle *= Math.exp(-dt * 9);
    lean += (loadAt(xAt(time)) - lean) * Math.min(1, dt * 3.2);
    moveStones(dt);
    draw();
  }

  // --- Controls -------------------------------------------------------------------

  function fitInput() {
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight}px`;
  }

  function useFormula(formula, options) {
    for (const preset of presets) preset.setAttribute('aria-pressed', String(preset.dataset.formula === formula));
    fitInput();
    try {
      shape = parseShape(formula);
      problem.hidden = true;
      input.removeAttribute('aria-invalid');
      applyShape(options);
    } catch (error) {
      problem.textContent = error.message;
      problem.hidden = false;
      readout.textContent = '';
      input.setAttribute('aria-invalid', 'true');
    }
  }

  function setPlaying(value) {
    playing = value;
    pause.textContent = value ? 'Pause' : 'Play';
    pause.setAttribute('aria-label', value ? 'Pause the storm' : 'Play the storm');
    animate();
  }

  input.addEventListener('input', () => useFormula(input.value, { keepStones: true }));
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') event.preventDefault(); });
  for (const preset of presets) {
    preset.addEventListener('click', () => { input.value = preset.dataset.formula; useFormula(input.value); });
  }
  pause.addEventListener('click', () => setPlaying(!playing));
  reducedMotion.addEventListener('change', () => setPlaying(!reducedMotion.matches));

  const styles = getComputedStyle(root);
  for (const name of ['axis', 'cloud', 'puff', 'curve', 'stone', 'figure', 'umbrella', 'road', 'mark', 'label']) {
    color[name] = styles.getPropertyValue(`--storm-${name}`).trim();
  }
  useFormula(input.value); // browsers may restore what was typed before a reload
  setPlaying(playing);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; animate(); }).observe(canvas);
  new ResizeObserver(() => { fitInput(); measure(); animate(); }).observe(canvas);
  document.fonts.ready.then(() => { fitInput(); draw(); });
}
