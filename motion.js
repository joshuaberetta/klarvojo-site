// Gentle movement: the wake behind the ring in the first picture, and faint
// ASCII water behind the page. Decoration only. It stays still for visitors
// who prefer less motion, and anyone can pause it.
(() => {
  const FPS = 12; // stepped, like a terminal redrawing
  const CELL = 10; // the picture's pixel grid, in its own units
  const RING = 66; // the ring's first column; the wake is everything before it
  const MID = 16; // the row of the clear line

  // One strand of the wake: ripples that travel away from the ring and grow.
  const STRANDS = [0, 1, 2, 3, 4, 5].map((i) => ({
    lean: (i - 2.5) * 1.5,
    waves: [
      [4.6, 0.105 + i * 0.009, 0.5 + i * 0.05, i * 2.1],
      [2.6, 0.21 + i * 0.017, 0.85 - i * 0.06, i * 4.3],
      [1.3, 0.43 - i * 0.021, 1.3 + i * 0.09, i * 1.7],
    ],
  }));

  /** The wake at time t (seconds), as path data. */
  function wake(t) {
    const cells = new Set();
    for (const { lean, waves } of STRANDS) {
      let last = MID;
      for (let x = RING - 1; x >= 0; x--) {
        const far = (RING - x) / RING;
        let y = lean * far;
        for (const [size, k, speed, phase] of waves) y += size * Math.sin(k * x + speed * t + phase);
        const row = Math.max(0, Math.min(31, Math.round(MID + y * Math.min(1, far * 1.5) ** 1.4)));
        // fill the column between this row and the last, so strands stay joined
        const step = Math.sign(row - last);
        for (let r = last + step; r !== row && step; r += step) cells.add(x + "," + r);
        cells.add(x + "," + row);
        last = row;
      }
    }
    let d = "";
    for (const cell of cells) {
      const [x, y] = cell.split(",");
      d += `M${x * CELL + 1} ${y * CELL + 1}h8v8h-8z`;
    }
    return d;
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const picture = document.querySelector(".way");
  const tangle = picture.querySelector(".tangle");

  // ASCII water: a slow field of ripples, drawn as characters, that scrolls
  // slower than the page.
  const water = document.createElement("canvas");
  water.className = "water";
  water.setAttribute("aria-hidden", "true");
  const ctx = water.getContext("2d");
  const W = 16.8; // two characters of the font at 14px
  const H = 24;
  const CHARS = ["· ", ": ", "~ ", "≈ "];
  function resize() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    water.width = innerWidth * ratio;
    water.height = innerHeight * ratio;
    ctx.scale(ratio, ratio);
    ctx.font = '14px "IBM Plex Mono", monospace';
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--water").trim();
  }
  function drawWater(t) {
    const top = scrollY * 0.35;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let row = Math.floor(top / H); row * H - top < innerHeight + H; row++) {
      let line = "";
      for (let col = 0; col * W < innerWidth; col++) {
        const v =
          Math.sin(col * 0.11 + t * 0.22 + Math.sin(row * 0.31 + t * 0.09) * 1.6) +
          Math.sin(row * 0.37 - col * 0.05 + t * 0.13);
        line += v > 1.1 ? CHARS[Math.min(3, Math.floor((v - 1.1) * 4.5))] : "  ";
      }
      if (line.trim()) ctx.fillText(line, 0, row * H - top);
    }
  }

  let t = 0;
  let beat = 0;
  let timer = 0;
  let paused = false;
  let inView = true;
  function tick() {
    if (document.hidden) return;
    t += 1 / FPS;
    requestAnimationFrame(() => {
      if (paused || still.matches) return;
      if (inView) tangle.setAttribute("d", wake(t));
      // the water drifts slowly, so every second redraw is enough
      if (beat++ % 2 === 0) drawWater(t);
    });
  }

  const button = document.createElement("button");
  button.type = "button";
  button.className = "pause";
  function update() {
    clearInterval(timer);
    water.hidden = button.hidden = still.matches;
    button.textContent = paused ? "Play movement" : "Pause movement";
    if (still.matches || paused) return;
    timer = setInterval(tick, 1000 / FPS);
  }
  button.addEventListener("click", () => {
    paused = !paused;
    document.documentElement.classList.toggle("paused", paused); // the blinking cursor too
    update();
  });

  document.body.prepend(water);
  picture.after(button);
  resize();
  const redraw = () => {
    resize();
    drawWater(t);
  };
  addEventListener("resize", redraw);
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", redraw);
  let queued = false;
  addEventListener("scroll", () => {
    if (queued || water.hidden) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      drawWater(t);
    });
  }, { passive: true });
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => (inView = e.isIntersecting)).observe(picture);
  still.addEventListener("change", update);
  update();
})();
