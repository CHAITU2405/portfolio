/* =========================================================
   Chaitanya Pati — Portfolio interactions
   ========================================================= */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------------- Clock (IST) + small facts ---------------- */
  const istFmt = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
  const tick = () => {
    const t = istFmt.format(new Date()).toUpperCase();
    $("#localTime").textContent = t;
    $("#footTime").textContent = t;
  };
  tick(); setInterval(tick, 30_000);
  $("#year").textContent = new Date().getFullYear();

  // chai count grows through the (IST) day
  const istHour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  $("#chaiCount").textContent = Math.max(1, Math.min(5, Math.floor((istHour - 5) / 4)));

  /* ---------------- Nav state + progress ---------------- */
  const nav = $(".nav");
  const pct = $(".progress__pct");
  const bar = $(".progress__bar");
  const pills = $$(".pill[data-section]");
  const sections = pills.map(p => document.getElementById(p.dataset.section));

  const onScroll = () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.round((y / max) * 100) : 0;
    pct.textContent = p + "%";
    bar.style.height = p + "%";
    nav.classList.toggle("is-scrolled", y > 30);

    // active pill: last section whose top passed 40% of the viewport
    let active = 0;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) active = i; });
    if (y < 200) active = 0;
    pills.forEach((p, i) => p.classList.toggle("is-active", i === active));

    spotlightProjects();
    parallaxMocks();
    scrubStory();
  };

  /* ---------------- Project spotlight + parallax ---------------- */
  const projects = $$(".project");
  function spotlightProjects() {
    const mid = innerHeight / 2;
    let best = null, bestD = Infinity;
    projects.forEach(p => {
      const r = p.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      if (d < bestD) { bestD = d; best = p; }
    });
    const anyVisible = projects.some(p => { const r = p.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
    projects.forEach(p => p.classList.toggle("is-dim", anyVisible && p !== best));
  }
  const mocks = $$(".mock");
  function parallaxMocks() {
    if (reduceMotion) return;
    mocks.forEach(m => {
      const r = m.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const off = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; // -1..1
      m.style.setProperty("--py", (off * -24).toFixed(1) + "px");
    });
  }

  /* ---------------- Story word scrub ---------------- */
  const scrubWords = [];
  $$(".scrub").forEach(p => {
    const words = p.textContent.trim().split(/\s+/);
    p.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(" ");
    scrubWords.push(...$$(".w", p));
  });
  const story = $(".story");
  function scrubStory() {
    const r = story.getBoundingClientRect();
    const start = innerHeight * 0.85, end = innerHeight * 0.15;
    const prog = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * 0.5)));
    const n = Math.round(prog * scrubWords.length);
    scrubWords.forEach((w, i) => w.classList.toggle("on", reduceMotion || i < n));
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  /* ---------------- Reveal + counters ---------------- */
  const countUp = el => {
    const target = parseFloat(el.dataset.count);
    const dec = Number(el.dataset.decimals || 0);
    const suffix = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = target.toFixed(dec) + suffix; return; }
    const t0 = performance.now(), dur = 1400;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = (target * e).toFixed(dec) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("is-in");
      if (el.dataset.count !== undefined) countUp(el);
      io.unobserve(el);
    });
  }, { threshold: 0.3 });
  $$(".reveal, .craft__grid, .display--fade, [data-count]").forEach(el => io.observe(el));

  /* ---------------- Scroll to discover ----------------
     Headings slide up word by word, visuals wipe open, cards rise
     and settle, text fades up out of a blur. Elements entering
     together are staggered in reading order. */
  if (!reduceMotion) {
    $$(".display, .cta__title").forEach(h => {
      const words = h.textContent.trim().split(/\s+/);
      h.innerHTML = words.map((w, i) => `<span class="wm"><span class="wi" style="--i:${i}">${w}</span></span>`).join(" ");
      h.classList.add("sr-words");
    });
    const groups = [
      [".hero__intro, .hero__meta, .hero__sub, .section-head .muted, .carousel-btns", "sr"],
      [".project__info > *, .project__meta > *", "sr"],
      [".mock, .portrait", "sr sr--wipe"],
      [".quest, .craft__card, .stat, .logos, .role, .edu, .certs li, .cta__btns a", "sr sr--card"],
      [".marquee, .story__text p, .story__caption, .learn .eyebrow, .footer__copy, .footer__bar", "sr"],
    ];
    const targets = [...$$(".sr-words")];
    groups.forEach(([sel, cls]) => $$(sel).forEach(el => { el.classList.add(...cls.split(" ")); targets.push(el); }));
    // a fully clip-path'd element never reports as intersecting, so wipes watch their parent
    const watchOf = new Map(targets.map(el => [el.classList.contains("sr--wipe") ? el.parentElement : el, el]));

    const srIO = new IntersectionObserver(entries => {
      entries
        .filter(e => e.isIntersecting)
        .map(e => e.target)
        .filter(w => watchOf.has(w))
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        .forEach((watched, i) => {
          const el = watchOf.get(watched);
          srIO.unobserve(watched);
          const d = Math.min(i, 7) * 0.08;
          el.style.setProperty("--d", d + "s");
          el.classList.add("is-in");
          if (!el.classList.contains("sr-words")) {
            setTimeout(() => {
              el.classList.remove("sr", "sr--wipe", "sr--card", "is-in");
              el.style.removeProperty("--d");
            }, d * 1000 + 1300);
          }
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    watchOf.forEach((_, watched) => srIO.observe(watched));
  }

  /* ---------------- Carousel ---------------- */
  const track = $("#questTrack");
  const prev = $("#qPrev"), next = $("#qNext");
  const cardStep = () => { const c = $(".quest", track); return c ? c.getBoundingClientRect().width + 30 : 300; };
  prev.addEventListener("click", () => track.scrollBy({ left: -cardStep(), behavior: "smooth" }));
  next.addEventListener("click", () => track.scrollBy({ left: cardStep(), behavior: "smooth" }));
  const syncBtns = () => {
    prev.disabled = track.scrollLeft < 5;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
  };
  track.addEventListener("scroll", syncBtns, { passive: true });
  window.addEventListener("resize", syncBtns);
  syncBtns();

  /* ---------------- PMedia watermark bits ---------------- */
  const bitsEl = $("#pmBits");
  bitsEl.innerHTML = "<i></i>".repeat(96);
  const bits = $$("i", bitsEl);
  const flip = () => bits.forEach(b => b.classList.toggle("on", Math.random() < 0.45));
  flip();
  if (!reduceMotion) setInterval(flip, 1800);

  /* ---------------- Call timer ---------------- */
  const callEl = $("#callTime");
  let secs = 0;
  setInterval(() => {
    secs = (secs + 1) % 600;
    callEl.textContent = String(Math.floor(secs / 60)).padStart(2, "0") + ":" + String(secs % 60).padStart(2, "0");
  }, 1000);

  /* =========================================================
     PIXEL HERO
     Text is drawn 5× larger off-screen, then sampled into a
     grid. Each cell keeps its ink coverage, so edge cells are
     drawn smaller: anti-aliased pixel type.
     Effects: assemble-on-load, cursor scatter + heat glow,
     click shockwave, periodic shimmer sweep.
     ========================================================= */
  const heroCanvas = $("#pixelHero");
  const hctx = heroCanvas.getContext("2d");
  let pixels = [], cell = 8, cw = 0, ch = 0, dpr = 1, topPad = 0, t0 = 0;
  const mouse = { x: -9999, y: -9999, active: false };
  const INK = [20, 20, 20], HOT = [226, 87, 59];

  const SPRITES = [
    { color: "#e2573b", map: ["01111110", "11111111", "11211211", "11111111", "11111111", "10100101"] },
    { color: "#1f9d6b", map: ["00011000", "00111100", "01111110", "11211211", "11111111", "01011010"] },
    { color: "#5b6cff", map: ["01100110", "11111111", "12111121", "11111111", "01111110", "01000010"] },
  ];
  let critters = [];

  /* Hand-drawn bitmap typeface: 8 cells wide, 14 rows (11 above the
     baseline + 3 descender), 2-cell strokes, chamfered corners — no
     curves, so the word reads sharp and angular. */
  const B = "........";
  const cap = rows => [...rows, B, B, B];
  const low = rows => [B, B, B, ...rows, B, B, B];
  const GLYPHS = {
    S: cap([".1111111", "11111111", "11......", "11......", "1111111.", ".1111111", "......11", "......11", "......11", "11111111", "1111111."]),
    E: cap(["11111111", "11111111", "11......", "11......", "1111111.", "1111111.", "11......", "11......", "11......", "11111111", "11111111"]),
    f: cap(["...11111", "..111111", "..11....", "1111111.", "1111111.", "..11....", "..11....", "..11....", "..11....", "..11....", "..11...."]),
    t: cap(["........", "..11....", "..11....", "1111111.", "1111111.", "..11....", "..11....", "..11....", "..11....", "..111111", "...11111"]),
    i: cap(["...11...", "...11...", "........", ".1111...", ".1111...", "...11...", "...11...", "...11...", "...11...", ".111111.", ".111111."]),
    o: low([".111111.", "11111111", "11....11", "11....11", "11....11", "11....11", "11111111", ".111111."]),
    w: low(["11....11", "11....11", "11....11", "11.11.11", "11.11.11", "11.11.11", "11111111", ".11..11."]),
    a: low(["1111111.", "11111111", "......11", ".1111111", "11111111", "11....11", "11111111", ".1111111"]),
    r: low(["11.11111", "11111111", "111.....", "11......", "11......", "11......", "11......", "11......"]),
    e: low([".111111.", "11111111", "11....11", "11111111", "11111111", "11......", "11111111", ".1111111"]),
    n: low(["1111111.", "11111111", "11....11", "11....11", "11....11", "11....11", "11....11", "11....11"]),
    g: [B, B, B, ".1111111", "11111111", "11....11", "11....11", "11....11", "11111111", ".1111111", "......11", "......11", "11111111", "1111111."],
  };
  const GW = 8, GH = 14, GAP = 2, SPACE = 7, LINE_GAP = 3;

  function buildHero(animateIn) {
    const W = heroCanvas.parentElement.clientWidth;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const lines = W < 760 ? ["Software", "Engineer"] : ["Software Engineer"];

    const lineWidth = l => [...l].reduce((w, c) => w + (c === " " ? SPACE : GW + GAP), 0) - GAP;
    const cols = Math.max(...lines.map(lineWidth));
    const rows = lines.length * GH + (lines.length - 1) * LINE_GAP;

    cell = W / cols;
    cw = W;
    topPad = cell * 8;
    ch = Math.ceil(rows * cell + topPad + cell * 2);
    heroCanvas.width = Math.round(cw * dpr);
    heroCanvas.height = Math.round(ch * dpr);
    heroCanvas.style.height = ch + "px";

    pixels = [];
    lines.forEach((line, li) => {
      let gx0 = 0;
      const gy0 = li * (GH + LINE_GAP);
      [...line].forEach(chr => {
        if (chr === " ") { gx0 += SPACE; return; }
        const glyph = GLYPHS[chr];
        glyph.forEach((row, ry) => {
          [...row].forEach((v, rx) => {
            if (v !== "1") return;
            const hx = (gx0 + rx) * cell, hy = topPad + (gy0 + ry) * cell;
            const p = { hx, hy, x: hx, y: hy, vx: 0, vy: 0, cov: 1, heat: 0, a: 1, delay: 0 };
            if (animateIn && !reduceMotion) {
              p.x = hx + (Math.random() - 0.5) * cw * 0.25;
              p.y = hy + 120 + Math.random() * 220;
              p.a = 0;
              p.delay = (hx / cw) * 700 + Math.random() * 350;
            }
            pixels.push(p);
          });
        });
        gx0 += GW + GAP;
      });
    });

    const s = Math.max(2, cell * 0.6);
    critters = SPRITES.map((sp, i) => ({ ...sp, size: s, x: cw * [0.1, 0.47, 0.82][i], y: topPad - s * 7.5, phase: i * 1.7 }));
    t0 = performance.now();
    if (reduceMotion) drawHero(0);
  }

  function drawHero(t) {
    hctx.setTransform(1, 0, 0, 1, 0, 0);
    hctx.clearRect(0, 0, heroCanvas.width, heroCanvas.height); // full device-pixel clear (no edge residue)
    hctx.setTransform(heroCanvas.width / cw, 0, 0, heroCanvas.height / ch, 0, 0);

    // shimmer: a diagonal band crosses the word every 7s
    const cycle = 7000, sweepDur = 1600;
    const ph = (t % cycle);
    const sweep = ph < sweepDur ? (ph / sweepDur) * (cw + ch * 2) - ch : -1e9;
    const band = cell * 9;

    for (const p of pixels) {
      if (p.a <= 0.01) continue;
      const diag = p.hx + (p.hy - topPad) * 0.6;
      const sh = Math.max(0, 1 - Math.abs(diag - sweep) / band);
      const scale = 0.9 * (1 + p.heat * 0.3 + sh * 0.18);   // crisp square cells
      const sz = cell * Math.min(1.2, scale);
      const k = Math.min(1, p.heat);
      const r = INK[0] + (HOT[0] - INK[0]) * k + sh * 90;
      const g = INK[1] + (HOT[1] - INK[1]) * k + sh * 90;
      const b = INK[2] + (HOT[2] - INK[2]) * k + sh * 90;
      hctx.globalAlpha = p.a;
      hctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
      const off = (cell - sz) / 2;
      hctx.fillRect(p.x + off, p.y + off, sz, sz);
    }
    hctx.globalAlpha = 1;

    for (const c of critters) {
      const bob = reduceMotion ? 0 : Math.sin(t / 400 + c.phase) * c.size * 1.5;
      const dx = mouse.x - (c.x + c.size * 4), dy = mouse.y - (c.y + c.size * 3);
      const scared = dx * dx + dy * dy < (cell * 14) ** 2;
      c.map.forEach((row, ry) => {
        [...row].forEach((v, rx) => {
          if (v === "0") return;
          hctx.fillStyle = v === "2" ? "#fff" : c.color;
          hctx.fillRect(c.x + rx * c.size, c.y + ry * c.size + bob - (scared ? c.size * 4 : 0), c.size, c.size);
        });
      });
    }
  }

  function stepHero(now) {
    const t = now - t0;
    const R = Math.max(70, cell * 11), R2 = R * R;
    for (const p of pixels) {
      if (t < p.delay) continue;
      if (p.a < 1) p.a = Math.min(1, p.a + 0.06);
      if (mouse.active) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1, f = 1 - d / R;
          p.vx += (dx / d) * f * 5;
          p.vy += (dy / d) * f * 5;
          p.heat = Math.min(1.4, p.heat + f * 0.35);
        }
      }
      p.heat *= 0.95;
      p.vx += (p.hx - p.x) * 0.075;
      p.vy += (p.hy - p.y) * 0.075;
      p.vx *= 0.8; p.vy *= 0.8;
      p.x += p.vx; p.y += p.vy;
    }
    drawHero(now);
    requestAnimationFrame(stepHero);
  }

  heroCanvas.addEventListener("pointermove", e => {
    const r = heroCanvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = true;
  });
  heroCanvas.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; mouse.active = false; });
  heroCanvas.addEventListener("pointerdown", e => {
    if (reduceMotion) return;
    const r = heroCanvas.getBoundingClientRect();
    const cx = e.clientX - r.left, cy = e.clientY - r.top;
    for (const p of pixels) {
      const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
      const f = Math.max(0, 1 - d / (cw * 0.45));
      p.vx += (dx / d) * f * 38 * (0.6 + Math.random() * 0.8);
      p.vy += (dy / d) * f * 38 * (0.6 + Math.random() * 0.8);
      p.heat = Math.max(p.heat, f * 1.4);
    }
  });

  /* =========================================================
     PORTRAIT: the photo is cropped to the face, contrast-boosted
     and ordered-dithered. On hover the real photo "develops"
     inside a soft circle that follows the cursor.
     ========================================================= */
  const pc = $("#portrait");
  const pPhoto = $("#portraitPhoto");
  const pWrap = $("#portraitWrap");
  const PW = 200, PH = 250;
  pc.width = PW; pc.height = PH;
  const pctx = pc.getContext("2d", { willReadFrequently: true });

  function dither(ctx, w, h) {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        let lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        lum = Math.min(1, Math.max(0, (lum - 0.5) * 1.3 + 0.53));
        const on = lum < (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
        d[i] = on ? 20 : 238; d[i + 1] = on ? 20 : 238; d[i + 2] = on ? 20 : 232; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const photo = new Image();
  photo.onload = () => {
    // crop: focus on the person (lower-middle of the frame), 4:5
    const iw = photo.naturalWidth, ih = photo.naturalHeight;
    let sw = iw * 0.86, sh = sw * 1.25;
    if (sh > ih * 0.62) { sh = ih * 0.62; sw = sh / 1.25; }
    const sx = (iw - sw) / 2;
    const sy = Math.min(ih - sh, ih * 0.43);
    pctx.drawImage(photo, sx, sy, sw, sh, 0, 0, PW, PH);
    dither(pctx, PW, PH);

    pPhoto.width = 640; pPhoto.height = 800;
    const fctx = pPhoto.getContext("2d");
    fctx.filter = "grayscale(1) contrast(1.08)";
    fctx.drawImage(photo, sx, sy, sw, sh, 0, 0, 640, 800);
    pWrap.classList.add("has-photo");
  };
  photo.src = "chaitu.jpeg";

  pWrap.addEventListener("pointermove", e => {
    const r = pWrap.getBoundingClientRect();
    pWrap.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
    pWrap.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
  });

  /* =========================================================
     HOVER FOLLOWERS (mouse only): "View project" pill over the
     work visuals, and a role card over experience rows.
     ========================================================= */
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer) {
    const pill = $(".cursor-pill");
    const pop = $(".role-pop");
    const cur = { x: 0, y: 0 }, pillPos = { x: 0, y: 0 }, popPos = { x: 0, y: 0 };
    window.addEventListener("pointermove", e => { cur.x = e.clientX; cur.y = e.clientY; }, { passive: true });

    $$(".project__visual").forEach(v => {
      v.addEventListener("pointerenter", () => {
        pillPos.x = cur.x; pillPos.y = cur.y;
        pill.classList.add("is-on");
      });
      v.addEventListener("pointerleave", () => pill.classList.remove("is-on"));
    });


    // scrolling moves content under a still cursor without firing pointerleave
    window.addEventListener("scroll", () => {
      const el = document.elementFromPoint(cur.x, cur.y);
      if (!el || !el.closest(".project__visual")) pill.classList.remove("is-on");
      if (!el || !el.closest(".role summary")) pop.classList.remove("is-on");
    }, { passive: true });

    const follow = () => {
      pillPos.x += (cur.x - pillPos.x) * 0.22; pillPos.y += (cur.y - pillPos.y) * 0.22;
      popPos.x += (cur.x - popPos.x) * 0.16; popPos.y += (cur.y - popPos.y) * 0.16;
      pill.style.translate = `${pillPos.x}px ${pillPos.y}px`;
      // keep the role card on-screen
      const pw = pop.offsetWidth, phh = pop.offsetHeight;
      const px = Math.min(popPos.x + 24, innerWidth - pw - 16);
      const py = popPos.y + 24 + phh > innerHeight - 10 ? popPos.y - phh - 18 : popPos.y + 24;
      pop.style.translate = `${px}px ${py}px`;
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }

  /* ---------------- Boot ---------------- */
  const boot = () => {
    buildHero(true);
    if (!reduceMotion) requestAnimationFrame(stepHero);
    onScroll();
  };
  let resizeT, lastW = innerWidth;
  window.addEventListener("resize", () => {
    if (innerWidth === lastW) return; // ignore mobile URL-bar height changes
    lastW = innerWidth;
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { buildHero(false); if (reduceMotion) drawHero(0); }, 150);
  });

  if (document.fonts && document.fonts.load) {
    Promise.race([
      document.fonts.load('800 80px "JetBrains Mono"'),
      new Promise(r => setTimeout(r, 1500)),
    ]).finally(boot);
  } else boot();
})();
