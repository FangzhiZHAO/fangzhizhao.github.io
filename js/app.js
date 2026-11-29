function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.stroke();
}

function makePointsForShape(kind, width, height) {
  const sz = Math.max(1, Math.floor(Math.min(width * 0.9, height * 0.9, 510)));
  const off = document.createElement("canvas");
  off.width = sz; off.height = sz;
  const ctx = off.getContext("2d");
  ctx.clearRect(0, 0, sz, sz);

  ctx.strokeStyle = "#fff";
  ctx.fillStyle   = "#fff";
  ctx.lineWidth   = Math.max(6, sz * 0.026);
  ctx.lineJoin    = "round";
  ctx.lineCap     = "round";

  const cx = sz / 2, cy = sz / 2;

  if (kind === "globe") {
    const r = sz * 0.38;
    // Outer sphere
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    // Equator (flat ellipse)
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    // North latitude
    ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.55, r * 0.84, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    // South latitude
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.55, r * 0.84, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    // Central meridian (vertical ellipse)
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.44, r, 0, 0, Math.PI * 2); ctx.stroke();
    // Second meridian
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.80, r, 0, 0, Math.PI * 2); ctx.stroke();

  } else if (kind === "face") {
    const r = sz * 0.38;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx - r * 0.33, cy - r * 0.20, r * 0.10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.33, cy - r * 0.20, r * 0.10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.08, r * 0.52, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();

  } else if (kind === "mac") {
    // Screen
    const sw = sz * 0.76, sh = sz * 0.46;
    const sx = (sz - sw) / 2, sy = sz * 0.07;
    roundRect(ctx, sx, sy, sw, sh, sz * 0.04);
    // Hinge
    ctx.beginPath();
    ctx.moveTo(sx + sw * 0.15, sy + sh);
    ctx.lineTo(sx + sw * 0.85, sy + sh);
    ctx.stroke();
    // Base
    const bw = sz * 0.88, bh = sz * 0.09;
    const bx = (sz - bw) / 2, by = sy + sh + sz * 0.04;
    roundRect(ctx, bx, by, bw, bh, bh * 0.4);
    // Trackpad
    const tw = sz * 0.26, th = sz * 0.05;
    roundRect(ctx, (sz - tw) / 2, by + (bh - th) / 2, tw, th, th * 0.3);

  } else if (kind === "pencil") {
    const len = sz * 0.72, thick = sz * 0.13;
    const bs = -len * 0.44, be = len * 0.24;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);
    ctx.strokeRect(bs, -thick / 2, be - bs, thick);
    // Tip
    ctx.beginPath();
    ctx.moveTo(be, -thick / 2);
    ctx.lineTo(be + thick * 0.85, 0);
    ctx.lineTo(be, thick / 2);
    ctx.closePath(); ctx.stroke();
    // Eraser band
    ctx.beginPath();
    ctx.moveTo(bs + len * 0.15, -thick / 2);
    ctx.lineTo(bs + len * 0.15,  thick / 2);
    ctx.stroke();
    ctx.restore();
  }

  const data = ctx.getImageData(0, 0, sz, sz).data;
  const points = [];
  const step = Math.max(2, Math.round(sz / 110));
  const offX = (width - sz) / 2;
  const offY = (height - sz) / 2;

  for (let y = 0; y < sz; y += step) {
    for (let x = 0; x < sz; x += step) {
      if (data[(y * sz + x) * 4 + 3] > 20) {
        points.push({ x: x + offX, y: y + offY });
      }
    }
  }
  return points;
}

function setUpParticleStudy() {
  const stage = document.querySelector(".particle-stage");
  const canvas = stage.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const hint = document.querySelector("#particle-hint");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const shapes = [
    { kind: "globe", name: "Globe" },
    { kind: "face", name: "Face" },
    { kind: "mac", name: "Macintosh" },
    { kind: "pencil", name: "Pencil" },
  ];
  const particleCount = 900;
  let shapeIndex = 0;
  let currentPoints = [];
  let pointer = null;
  let frame = 0;
  let width = 0;
  let height = 0;

  function draw(points) {
    const radius = Math.min(width, height) * 0.24;
    context.clearRect(0, 0, width, height);
    for (const [index, point] of points.entries()) {
      let { x, y } = point;
      if (pointer) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0 && distance < radius) {
          const push = 0.36 * (radius - distance) ** 2 / radius;
          x += dx / distance * push;
          y += dy / distance * push;
        }
      }
      const shade = index % 4;
      const size = shade === 0 ? 2.1 : 1.5;
      context.fillStyle = shade < 2 ? "#252525" : "#777";
      context.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }

  function setShape(animate) {
    cancelAnimationFrame(frame);
    frame = 0;
    const { kind, name } = shapes[shapeIndex];
    const points = makePointsForShape(kind, width, height);
    if (!points.length) return;
    stage.setAttribute("aria-label", `Change particle shape. Current shape: ${name}.`);

    const targets = Array.from({ length: particleCount }, (_, index) =>
      points[Math.floor(index * points.length / particleCount)]
    );

    if (!animate || motion.matches || !currentPoints.length) {
      currentPoints = targets;
      draw(currentPoints);
      return;
    }

    const start = performance.now();
    const from = currentPoints;
    function transition(now) {
      const progress = Math.min(1, (now - start) / 650);
      const eased = 1 - (1 - progress) ** 3;
      const arc = Math.sin(Math.PI * progress);
      currentPoints = targets.map((target, index) => ({
        x: from[index].x + (target.x - from[index].x) * eased,
        y: from[index].y + (target.y - from[index].y) * eased + ((index % 7) - 3) * 4 * arc,
      }));
      draw(currentPoints);
      frame = progress < 1 ? requestAnimationFrame(transition) : 0;
    }

    frame = requestAnimationFrame(transition);
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    pointer = null;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    setShape(false);
  }

  function nextShape() {
    shapeIndex = (shapeIndex + 1) % shapes.length;
    setShape(true);
  }

  function clearPointer() {
    if (!pointer) return;
    pointer = null;
    if (!frame) draw(currentPoints);
  }

  stage.addEventListener("pointermove", (event) => {
    if (motion.matches) return;
    const bounds = stage.getBoundingClientRect();
    pointer = {
      x: event.clientX - bounds.left - stage.clientLeft,
      y: event.clientY - bounds.top - stage.clientTop,
    };
    if (!frame) draw(currentPoints);
  });
  stage.addEventListener("pointerleave", clearPointer);
  stage.addEventListener("pointercancel", clearPointer);
  stage.addEventListener("pointerup", (event) => {
    if (event.pointerType === "touch") clearPointer();
  });
  stage.addEventListener("click", nextShape);
  stage.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) nextShape();
  });

  stage.setAttribute("role", "button");
  stage.tabIndex = 0;
  stage.setAttribute("aria-describedby", hint.id);
  resize();
  stage.querySelector(".globe-fallback").hidden = true;
  canvas.hidden = false;
  hint.hidden = false;
  window.addEventListener("resize", resize);
  motion.addEventListener("change", () => {
    if (!motion.matches) return;
    pointer = null;
    setShape(false);
  });
}

setUpParticleStudy();
