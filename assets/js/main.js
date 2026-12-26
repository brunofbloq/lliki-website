/* lliki landing — no dependencies, no build step */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TOUCH = matchMedia("(hover: none)").matches;
  const GLYPHS = "!<>-_\\/[]{}=+*^?#%&@$01░▒▓|~";
  const rg = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const strip = (h) => h.replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

  /* ── text scramble ─────────────────────────────────────────── */
  function scramble(el, text, dur = 800) {
    const id = (el._scr = (el._scr || 0) + 1);
    if (REDUCE) { el.textContent = text; return Promise.resolve(); }
    return new Promise((res) => {
      const t0 = performance.now();
      const tick = (now) => {
        if (el._scr !== id) return res();
        const p = Math.min(1, (now - t0) / dur);
        const n = Math.floor(p * text.length);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          out += i < n || ch === " " || ch === "\n" ? ch : rg();
        }
        el.textContent = out;
        p < 1 ? requestAnimationFrame(tick) : res();
      };
      requestAnimationFrame(tick);
    });
  }

  /* ── hover / touch activation for the "images" ─────────────── */
  const HINT = TOUCH ? "scroll" : "hover";
  if (TOUCH) $$("[data-touch]").forEach((el) => { el.textContent = el.dataset.touch; });

  function activate(panel, on, off) {
    let active = false;
    const enter = () => { if (active) return; active = true; panel.classList.add("is-on"); on(); };
    const leave = () => { if (!active) return; active = false; panel.classList.remove("is-on"); off && off(); };
    if (TOUCH) {
      new IntersectionObserver(([e]) => (e.isIntersecting ? enter() : leave()), { threshold: 0.55 }).observe(panel);
    } else {
      panel.addEventListener("pointerenter", enter);
      panel.addEventListener("pointerleave", leave);
    }
    panel.addEventListener("focus", enter);
    panel.addEventListener("blur", leave);
  }

  function onVisible(el, cb, opts = { threshold: 0.01 }) {
    let vis = false;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; cb && cb(vis); }, opts).observe(el);
    return () => vis;
  }

  /* ── cursor glow ───────────────────────────────────────────── */
  if (!TOUCH && !REDUCE) {
    let raf = 0, x = 0, y = 0;
    addEventListener("pointermove", (e) => {
      x = e.clientX; y = e.clientY;
      if (!raf) raf = requestAnimationFrame(() => {
        document.documentElement.style.setProperty("--mx", x + "px");
        document.documentElement.style.setProperty("--my", y + "px");
        raf = 0;
      });
    }, { passive: true });
  }

  /* ── hero: reactive ASCII field ────────────────────────────── */
  function heroField() {
    const host = $("#hero"), cv = $(".hero__field"), ctx = cv.getContext("2d");
    const CW = 14, CH = 22, R = 150;
    const CHARS = ".:-=+*#%@/\\|[]{}<>01";
    const rc = () => CHARS[(Math.random() * CHARS.length) | 0];
    let w, h, cols, rows, cells;
    const mouse = { x: -1e4, y: -1e4 };

    function resize() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = host.clientWidth; h = host.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.width = w + "px"; cv.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = "13px 'JetBrains Mono', monospace";
      ctx.textBaseline = "top";
      cols = Math.ceil(w / CW); rows = Math.ceil(h / CH);
      cells = Array.from({ length: cols * rows }, () => ({ c: rc(), heat: 0 }));
    }
    resize();
    addEventListener("resize", resize);
    host.addEventListener("pointermove", (e) => {
      const r = host.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    host.addEventListener("pointerleave", () => { mouse.x = mouse.y = -1e4; });
    const visible = onVisible(host);

    let last = 0;
    function draw(t) {
      if (!REDUCE) requestAnimationFrame(draw);
      if (!visible() || t - last < 33) return;
      last = t;
      ctx.clearRect(0, 0, w, h);
      const wave = (t / 18) % (cols + rows + 40); // diagonal scan wave
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const c = cells[y * cols + x];
          const px = x * CW, py = y * CH;
          const dx = px - mouse.x, dy = py - mouse.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < R) {
            c.heat = Math.min(1, c.heat + (1 - d / R) * 0.35);
            if (Math.random() < 0.25) c.c = rc();
          } else c.heat *= 0.93;
          if (Math.random() < 0.0015) { c.c = rc(); c.heat = Math.max(c.heat, 0.3); }
          const onWave = Math.abs(x + y - wave) < 1.2;
          let a = 0.07 + c.heat * 0.9 + (onWave ? 0.12 : 0);
          let col;
          if (c.heat > 0.55) col = "5,205,249";
          else if (c.heat > 0.2) col = "238,0,108";
          else col = onWave ? "11,74,249" : "157,143,184";
          ctx.fillStyle = `rgba(${col},${Math.min(1, a)})`;
          ctx.fillText(c.c, px, py);
        }
      }
    }
    requestAnimationFrame(draw);
  }

  /* ── hero: logo you can disturb with the cursor ────────────── */
  function heroLogo() {
    const pre = $("#logo");
    const src = pre.textContent.replace(/^\n/, "");
    pre.textContent = "";
    const spans = [];
    src.split("\n").forEach((line, li, arr) => {
      for (const ch of line) {
        const s = document.createElement("span");
        s.className = "ch"; s.textContent = ch; s._o = ch;
        pre.appendChild(s);
        if (ch !== " ") spans.push(s);
      }
      if (li < arr.length - 1) pre.appendChild(document.createTextNode("\n"));
    });

    // boot: decode in
    if (!REDUCE) {
      spans.forEach((s) => { s.textContent = rg(); s.classList.add("hot"); });
      spans.forEach((s, i) => setTimeout(() => { s.textContent = s._o; s.classList.remove("hot"); }, 250 + Math.random() * 1100 + i * 2));
    }

    let rects = [];
    const measure = () => { rects = spans.map((s) => { const r = s.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); };
    const hit = (cx, cy, rad) => {
      spans.forEach((s, i) => {
        const [x, y] = rects[i];
        const d = Math.hypot(x - cx, y - cy);
        if (d < rad && Math.random() < 0.65) {
          s.textContent = rg();
          s.classList.add("hot");
          s.classList.toggle("m", Math.random() < 0.4);
          clearTimeout(s._t);
          s._t = setTimeout(() => { s.textContent = s._o; s.classList.remove("hot", "m"); }, 180 + Math.random() * 420);
        }
      });
    };
    pre.addEventListener("pointerenter", measure);
    pre.addEventListener("pointermove", (e) => { if (!REDUCE) hit(e.clientX, e.clientY, 46); });
    addEventListener("scroll", () => (rects = []), { passive: true });
    pre.addEventListener("pointermove", () => { if (!rects.length) measure(); });

    // periodic glitch
    if (!REDUCE) {
      const glitch = () => {
        pre.classList.add("glitch");
        setTimeout(() => pre.classList.remove("glitch"), 340);
        setTimeout(glitch, 3500 + Math.random() * 4000);
      };
      setTimeout(glitch, 2600);
    }
  }

  /* ── typed terminal session, shared by the two terminals ───── */
  const PROMPT = `<span class="m">❯</span> `;
  // steps: { c: command to type } or { o: output line, as HTML }. Resolves to false if live() turns false midway.
  async function typeSession(scr, steps, live, keyMs = () => 22 + Math.random() * 45) {
    let html = "";
    const paint = (s) => { scr.innerHTML = s; };
    for (const step of steps) {
      if (step.c) {
        if (html) await sleep(REDUCE ? 0 : 380);
        let typed = "";
        for (const ch of step.c) {
          if (!live()) return false;
          typed += ch;
          paint(html + PROMPT + `<span class="w">${esc(typed)}</span><span class="caret"></span>`);
          await sleep(REDUCE ? 0 : keyMs());
        }
        html += PROMPT + `<span class="w">${esc(step.c)}</span>\n`;
        await sleep(REDUCE ? 0 : 180);
      } else {
        html += step.o + "\n";
        paint(html + `<span class="caret"></span>`);
        await sleep(REDUCE ? 0 : 70 + Math.random() * 90);
      }
      if (!live()) return false;
    }
    paint(html + PROMPT + `<span class="caret"></span>`);
    return true;
  }

  /* ── panel: context recovery ───────────────────────────────── */
  function recoverPanel() {
    const panel = $("#recover"), scr = $(".recover", panel);
    const W = 48, H = 13;
    const frags = ["?? what was I doing", "re-reading src/ ...", "grep -r auth", "which test failed?", "context window: 0%", "re-running same debug", "...why this decision?"];
    let run = 0, noiseTimer = 0;
    const visible = onVisible(panel);

    function noise() {
      const lines = [];
      for (let y = 0; y < H; y++) {
        let row = "";
        for (let x = 0; x < W; x++) {
          const r = Math.random();
          row += r < 0.55 ? " " : r < 0.8 ? "░" : r < 0.92 ? "▒" : rg();
        }
        lines.push(esc(row));
      }
      // fragments of an agent that forgot
      for (let k = 0; k < 3; k++) {
        const f = frags[(Math.random() * frags.length) | 0];
        const y = 2 + ((Math.random() * (H - 3)) | 0), x = (Math.random() * (W - f.length)) | 0;
        const raw = strip(lines[y]);
        lines[y] = `${esc(raw.slice(0, x))}<span class="w">${esc(f)}</span>${esc(raw.slice(x + f.length))}`;
      }
      lines[0] = `<span class="gm"> ⚠ CONTEXT LOST</span><span class="d"> · compaction / session reset</span>`;
      return lines.join("\n");
    }
    function idle() {
      clearInterval(noiseTimer);
      scr.innerHTML = noise();
      if (!REDUCE) noiseTimer = setInterval(() => { if (visible() && !panel.classList.contains("is-on")) scr.innerHTML = noise(); }, 110);
    }

    // One session per bullet, keyed by the use case numbers of lliki's demo cheat sheet
    // (wiki/docs/lliki-demo-cheatsheet.md). Output is from lliki 1.2.0, shortened to fit.
    const d = (t) => ({ o: `<span class="d">${t}</span>` });
    const ok = (t) => ({ o: `<span class="c">${t}</span>` });
    const out = (t) => ({ o: t });
    const CASES = {
      1: [
        d("# recover after a reset or agent switch"),
        { c: "lliki tasks resume TASK-042 && \\\n  lliki context --task TASK-042 --max-tokens 4000 --format markdown" },
        out(`Changed TASK-042: standby -> <span class="c">active</span>.`),
        ok("  scratchpad: saved recovery context restored"),
        d("# Lliki context export"),
        out(`- Task: <span class="w">TASK-042</span> - Token refresh retry`),
        out(`- Budget: about <span class="c">772</span> of <span class="m">4000</span> estimated tokens`),
        out("## [task] Token refresh retry"),
        out("## [instructions] AGENTS.md"),
        out("## [decision] DEC-001: Retry login once"),
        out("## [lesson] LL-001: Login timeout needs retry"),
      ],
      2: [
        d("# one task, one handover, one focused context"),
        { c: "lliki tasks list --brief" },
        out(`TASK-042  <span class="c">active</span>  Token refresh retry`),
        out("1 task(s)"),
        { c: 'lliki task -n "Demo: retry login"' },
        out(`Created <span class="w">wiki/tasks/TASK-043-demo-retry-login.md</span>`),
        { c: "lliki tasks list --brief" },
        out(`TASK-042  <span class="c">active</span>   Token refresh retry`),
        out(`TASK-043  <span class="m">planned</span>  Demo: retry login`),
        out("2 task(s)"),
      ],
      3: [
        d("# load one task, not the whole repo or wiki"),
        { c: "lliki context --task TASK-042 --max-tokens 2500 --format markdown" },
        d("# Lliki context export"),
        out(`- Task: <span class="w">TASK-042</span> - Token refresh retry`),
        out(`- Budget: about <span class="c">591</span> of <span class="m">2500</span> estimated tokens`),
        out("- Items: 2; omitted: 0; truncated: no"),
        out("## [task] Token refresh retry"),
        out("## [instructions] AGENTS.md"),
      ],
      4: [
        d("# search what is already known before debugging"),
        { c: 'lliki search "login timeout" --limit 5' },
        out(`<span class="w">wiki/notes/2026-12-26-debug-login-timeout-on-slow-networks.md</span>  <span class="m">[notes]</span>  score 53`),
        ok("  Debug: login timeout on slow networks"),
        out("1 result(s)"),
      ],
      5: [
        d("# write it down once, keep it in the repo"),
        { c: 'lliki decisions new --title "Retry login once" \\\n  --decision "Retry once" --task TASK-042' },
        out(`Recorded <span class="c">DEC-001</span> in <span class="w">wiki/decisions.md</span>`),
        { c: 'lliki lessons new --title "Login timeout needs retry" \\\n  --resolution "Retry once" --task TASK-042' },
        out(`Recorded <span class="c">LL-001</span> in <span class="w">wiki/lessons_learned.md</span>`),
      ],
      6: [
        d("# same rules for every agent, checked"),
        { c: "lliki update" },
        out(`Update result · errors: <span class="c">0</span> · warnings: <span class="c">0</span>`),
        { c: "lliki index" },
        out("unchanged: wiki/wiki-index.md, wiki/docs/docs-index.md, …"),
        { c: "lliki doctor --strict --json" },
        out(`{… <span class="c">"ok": true</span>, "issues": [], …}`),
        { c: "lliki integration status" },
        out(`generic: <span class="c">installed</span> (managed section present)`),
        out(`codex: <span class="c">native</span> (reads AGENTS.md; no adapter)`),
        out(`cursor: <span class="c">native</span> (reads AGENTS.md; no adapter)`),
      ],
      7: [
        d("# raw session handover"),
        { c: "lliki sessions import --agent claude --last" },
        out(`Summary: <span class="c">1 copied</span>; 0 skipped.`),
        out("Private: wiki/raw/sessions is excluded locally"),
        { c: "lliki context --task TASK-042 \\\n  --session wiki/raw/sessions/claude/<session-file>.jsonl \\\n  -b <prompt-id-or-line> \\\n  --max-tokens 8000 --format markdown \\\n  > /tmp/TASK-042-handover.md" },
        { c: "echo $?" },
        ok("0"),
      ],
    };
    const LOOP = [2, 3, 4, 5, 6, 1, 7]; // the cheat sheet's demo order; 7 has no bullet
    const HOLD = REDUCE ? 6000 : 2800; // ms a finished demo stays before the next one
    const LINGER = 6000; // extra ms before a clicked demo gives way to the noise
    const buttons = $$(".play");
    let hovered = false, clicked = false;

    function mark(n) {
      buttons.forEach((b) => (+b.dataset.case === n ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    }
    function rest() {
      run++;
      clicked = false;
      mark(0);
      panel.classList.remove("is-on");
      scr.classList.remove("is-session");
      idle();
    }
    // plays case n, then loops while the panel is hovered (or, on touch, in view)
    async function play(n) {
      const id = ++run, live = () => id === run;
      clearInterval(noiseTimer);
      panel.classList.add("is-on");
      scr.classList.add("is-session");
      for (;;) {
        mark(n);
        if (!(await typeSession(scr, CASES[n], live, () => 12 + Math.random() * 24))) return;
        await sleep(HOLD);
        if (live() && !hovered) await sleep(LINGER);
        if (!live()) return;
        if (!hovered) return rest();
        clicked = false;
        n = LOOP[(LOOP.indexOf(n) + 1) % LOOP.length];
      }
    }

    idle();
    // a clicked demo always plays to its end; hovering meanwhile only makes the loop go on from it
    activate(panel, () => { hovered = true; if (!clicked) play(LOOP[0]); }, () => {
      hovered = false;
      if (clicked) panel.classList.add("is-on"); else rest();
    });
    buttons.forEach((b) => b.addEventListener("click", () => {
      clicked = true;
      play(+b.dataset.case);
      panel.scrollIntoView({ block: "nearest" });
    }));
  }

  /* ── panel: terminal demo ──────────────────────────────────── */
  function termPanel() {
    const panel = $("#term"), scr = $(".term", panel);
    const SCRIPT = [
      { c: "pipx install lliki" },
      { o: `  installed package <span class="w">lliki 1.2.0</span>` },
      { c: "lliki init --default --yes" },
      { o: `  <span class="d">setup result ·</span> created <span class="c">wiki/</span>` },
      { o: `  <span class="c">+</span> AGENTS.md` },
      { o: `  <span class="c">+</span> wiki/wiki-index.md   <span class="c">+</span> wiki/wiki-rules.md` },
      { o: `  <span class="c">+</span> wiki/tasks/tasks-index.md   <span class="c">+</span> wiki/decisions.md` },
      { o: `  <span class="g">✓</span> wiki ready <span class="d">· LLM init prompt printed with token estimate</span>` },
      { c: 'lliki task new "Implement API"' },
      { o: `  <span class="g">✓</span> task created <span class="d">→ wiki/tasks/TASK-001-implement-api.md</span>` },
      { c: "lliki context --task TASK-001 --max-tokens 4000" },
      { o: `  <span class="d">task +</span> AGENTS.md <span class="d">·</span> about 590 of <span class="m">4000 estimated tokens</span>` },
      { c: "lliki doctor --strict" },
      { o: `  Errors: <span class="c">0</span>  Warnings: <span class="m">3</span> <span class="d">· exit code 2 until resolved</span>` },
      { o: `  <span class="m">!</span> needs-context: wiki/docs/project-overview.md` },
      { o: `  <span class="m">!</span> needs-context: wiki/docs/development-workflow.md` },
      { o: `  <span class="m">!</span> needs-context: wiki/docs/repository-rules.md` },
      { o: `  <span class="d">next: you or your agent fill in the project docs</span>` },
    ];
    let run = 0, finished = false;
    const idleHTML = `<span class="d"># lliki — local continuity for coding agents</span>\n<span class="d"># ${HINT} to run the session</span>\n\n${PROMPT}<span class="caret"></span>`;
    scr.innerHTML = idleHTML;

    async function play() {
      const id = ++run;
      finished = false;
      if (!(await typeSession(scr, SCRIPT, () => id === run))) return;
      finished = true;
    }
    // keep playing even if the cursor leaves mid-run; replay on next hover once finished
    activate(panel, () => { if (finished || run === 0) play(); }, () => {});
  }

  /* ── panel: wiki tree ──────────────────────────────────────── */
  function treePanel() {
    const panel = $("#tree"), scr = $(".tree", panel);
    const L = [
      `<span class="m">$</span> <span class="w">lliki init</span>`,
      ``,
      `<span class="w">AGENTS.md</span>`,
      `<span class="c">wiki/</span>`,
      `<span class="d">|--</span> wiki-index.md        <span class="d">← start here</span>`,
      `<span class="d">|--</span> wiki-rules.md`,
      `<span class="d">|--</span> <span class="c">tasks/</span>`,
      `<span class="d">|   |--</span> tasks-index.md`,
      `<span class="d">|   \`--</span> <span class="gm">scratchpad.md</span>    <span class="m">← resume</span>`,
      `<span class="d">|--</span> decisions.md`,
      `<span class="d">|--</span> lessons_learned.md`,
      `<span class="d">|--</span> <span class="c">exploratory/</span>`,
      `<span class="d">|--</span> <span class="c">notes/</span>`,
      `<span class="d">|--</span> <span class="c">docs/</span>`,
      `<span class="d">|   |--</span> project-overview.md`,
      `<span class="d">|   \`--</span> repository-rules.md`,
      `<span class="d">\`--</span> <span class="b">raw/</span>                 <span class="d">(private)</span>`,
    ];
    const idleHTML = L[0] + "\n\n" + L[2] + "\n" + `<span class="c">wiki/</span>  <span class="d">▸ [13 entries collapsed]</span>\n\n<span class="d">  ${HINT} to expand</span>`;
    let run = 0;
    scr.innerHTML = idleHTML;

    async function expand() {
      const id = ++run;
      const out = [];
      for (const line of L) {
        if (id !== run) return;
        const plain = strip(line);
        if (!REDUCE && plain.trim()) {
          for (let k = 0; k < 4; k++) {
            if (id !== run) return;
            let s = "";
            for (let i = 0; i < plain.length; i++) s += plain[i] === " " ? " " : Math.random() < k / 4 ? plain[i] : rg();
            scr.innerHTML = out.join("\n") + (out.length ? "\n" : "") + `<span class="c">${esc(s)}</span>`;
            await sleep(16);
          }
        }
        out.push(line);
        scr.innerHTML = out.join("\n");
        await sleep(REDUCE ? 0 : 25);
      }
    }
    activate(panel, expand, () => { run++; setTimeout(() => { if (!panel.classList.contains("is-on")) scr.innerHTML = idleHTML; }, 260); });
  }

  /* ── panel: rotating ASCII knowledge graph ─────────────────── */
  function graphPanel() {
    const panel = $("#graph"), scr = $(".graph", panel);
    const labels = ["wiki-index", "decisions", "lessons", "tasks-index", "scratchpad", "TASK-042", "notes", "docs-index", "overview", "rules", "exploratory", "AGENTS.md", "sessions", "workflow"];
    const HOT = 4;
    const N = labels.length;
    const pts = labels.map((_, i) => {
      const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), th = i * 2.39996;
      return [Math.cos(th) * r, y, Math.sin(th) * r];
    });
    const edges = [[0, 1], [0, 2], [0, 3], [0, 6], [0, 7], [0, 10], [0, 11], [3, 4], [3, 5], [7, 8], [7, 9], [7, 13], [4, 5], [1, 5], [2, 5], [12, 4], [6, 10], [11, 9]];
    const W = 60, H = 25;
    let a = 0, tilt = 0.35, tTilt = 0.35, speed = 0.004, tSpeed = 0.004, mx = 0, my = 0;
    const visible = onVisible(panel);

    panel.addEventListener("pointermove", (e) => {
      const r = panel.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - 0.5;
      my = (e.clientY - r.top) / r.height - 0.5;
    });

    function frame(t) {
      const on = panel.classList.contains("is-on");
      tSpeed = on ? 0.012 + mx * 0.05 : 0.004;
      tTilt = on ? 0.35 + my * 1.1 : 0.35;
      speed += (tSpeed - speed) * 0.06;
      tilt += (tTilt - tilt) * 0.06;
      a += REDUCE ? 0 : speed;

      const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
      const P = pts.map(([x, y, z]) => {
        const x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
        const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        return [W / 2 - 4 + x1 * W * 0.4, H / 2 + y2 * H * 0.46, z2];
      });
      const ch = new Array(W * H).fill(" "), cl = new Array(W * H).fill(""), zb = new Array(W * H).fill(-9);
      const put = (x, y, c, k, z) => {
        x = Math.round(x); y = Math.round(y);
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        const i = y * W + x;
        if (z < zb[i]) return;
        ch[i] = c; cl[i] = k; zb[i] = z;
      };
      for (const [i, j] of edges) {
        const [x0, y0, z0] = P[i], [x1, y1, z1] = P[j];
        const dx = x1 - x0, dy = y1 - y0;
        const steps = Math.max(Math.abs(dx), Math.abs(dy)) | 0;
        const c = Math.abs(dy) < Math.abs(dx) * 0.4 ? "-" : Math.abs(dx) < Math.abs(dy) * 0.4 ? "|" : dx * dy > 0 ? "\\" : "/";
        const z = (z0 + z1) / 2;
        const k = z > 0.3 ? "e2" : z > -0.3 ? "e1" : "e0";
        const pulse = on && ((t / 60 | 0) % Math.max(steps, 1));
        for (let s = 1; s < steps; s++) {
          const isPulse = on && (i === 3 || j === 4) && s === pulse;
          put(x0 + (dx * s) / steps, y0 + (dy * s) / steps, isPulse ? "•" : c, isPulse ? "hot" : k, z - 2);
        }
      }
      P.forEach(([x, y, z], i) => {
        const front = z > -0.1;
        const isHot = i === HOT;
        const glyph = isHot ? ((t / 400) | 0) % 2 ? "◆" : "◇" : front ? "●" : "○";
        put(x, y, glyph, isHot ? "hot" : "n", z + 5);
        if (on ? front || isHot : isHot || i === 0) {
          const lab = " " + labels[i];
          for (let k = 0; k < lab.length; k++) put(x + 1 + k, y, lab[k], isHot ? "hot" : "nl", z + 4);
        }
      });

      let html = "";
      for (let y = 0; y < H; y++) {
        let run = "", cur = null;
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          if (cl[i] !== cur) {
            if (run) html += cur ? `<span class="${cur}">${esc(run)}</span>` : esc(run);
            run = ""; cur = cl[i];
          }
          run += ch[i];
        }
        if (run) html += cur ? `<span class="${cur}">${esc(run)}</span>` : esc(run);
        if (y < H - 1) html += "\n";
      }
      scr.innerHTML = `<div>${html}</div>`;
    }
    let last = 0;
    const loop = (t) => {
      requestAnimationFrame(loop);
      if (!visible() || t - last < 40) return;
      last = t;
      frame(t);
    };
    frame(0);
    if (!REDUCE) requestAnimationFrame(loop);
    activate(panel, () => {}, () => {});
  }

  /* ── stack: lliki · obsidian · cocoindex ASCII animations ──── */
  function stackPanels() {
    const sp = (cls, s) => `<span class="${cls}">${esc(s)}</span>`;

    // lliki: a stack of pages cycling plan → decisions → lessons → scratchpad
    const DOCS = [
      ["# plan", ["read index", "edit task", "run tests"]],
      ["# decisions", ["DEC-036", "DEC-035", "DEC-034"]],
      ["# lessons", ["utf-8 pipes", "lock writes", "small reads"]],
      ["# scratchpad", ["TASK-042", "next: retry", "verify git"]],
    ];
    function lliki(f, on) {
      const [title, items] = on ? DOCS[((f / 14) | 0) % DOCS.length] : DOCS[0];
      const ticks = on ? Math.min(3, ((f % 14) / 3) | 0) : 1;
      const fb = on ? "c" : "d", bk = "m";
      const row = (inner, tail) => sp(fb, "│") + inner + sp(fb, "│") + sp(bk, tail);
      const item = (i) => " " + (i < ticks ? sp("c", "[x]") : sp("d", "[ ]")) + " " + sp(i < ticks ? "w" : "", items[i].slice(0, 11).padEnd(11));
      return [
        sp(fb, "┌────────────────┐") + "  ",
        row(" " + sp(on ? "gm" : "w", title.padEnd(15)), "┐ "),
        row(item(0), "│┐"),
        row(item(1), "││"),
        row(item(2), "││"),
        sp(fb, "└────────────────┘") + sp(bk, "││"),
        " " + sp(bk, "└────────────────┘│"),
        "  " + sp(bk, "└────────────────┘"),
      ].join("\n");
    }

    // obsidian: a rotating crystal with orbiting [[links]]
    function obsidian(f, on) {
      const W = 34, H = 11, cx = 17, top = 1;
      const g = Array.from({ length: H }, () => Array(W).fill([" ", ""]));
      const put = (x, y, c, k) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = [c, k]; };
      const ph = f * 0.22;
      for (let r = 0; r < 8; r++) {
        const hw = r < 4 ? r + 1 : 8 - r, y = top + r, up = r < 4;
        const edge = on ? "c" : "w";
        put(cx - hw, y, up ? "/" : "\\", edge);
        put(cx + hw - 1, y, up ? "\\" : "/", edge);
        if (hw > 1) {
          const span = hw - 1;
          const a = cx - 1 + Math.round(Math.sin(ph) * span * 0.9);
          const b = cx - 1 + Math.round(Math.sin(ph + 2.1) * span * 0.9);
          for (let x = cx - hw + 1; x < cx + hw - 1; x++) put(x, y, on ? "·" : " ", "d");
          put(Math.max(cx - hw + 1, Math.min(cx + hw - 2, a)), y, ":", on ? "m" : "d");
          put(Math.max(cx - hw + 1, Math.min(cx + hw - 2, b)), y, "|", on ? "b" : "d");
        }
      }
      if (on) {
        const links = ["[[task]]", "[[dec]]", "[[lesson]]"];
        links.forEach((l, i) => {
          const t = ph * 0.6 + (i * Math.PI * 2) / links.length;
          const x = Math.round(cx + Math.cos(t) * 13 - l.length / 2), y = Math.round(top + 3.5 + Math.sin(t) * 4);
          const front = Math.sin(t) > 0;
          for (let k = 0; k < l.length; k++) {
            const [c] = g[y] ? g[y][x + k] || [" "] : [" "];
            if (front || c === " ") put(x + k, y, l[k], front ? "w" : "d");
          }
        });
      }
      return g.map((row) => {
        let out = "", cur = null, run = "";
        for (const [c, k] of row) {
          if (k !== cur) { if (run) out += cur ? sp(cur, run) : esc(run); run = ""; cur = k; }
          run += c;
        }
        if (run) out += cur ? sp(cur, run) : esc(run);
        return out;
      }).join("\n");
    }

    // cocoindex: a lens sweeps the codebase and keeps only what matches
    const WORDS = ["auth.py", "session", "cache", "router", "retry", "backoff", "jwt", "token", "refresh", "logger", "http", "config", "models", "queue", "tests", "utils"];
    const HITS = new Set(["session", "retry", "token", "refresh"]);
    let found = new Set();
    function coco(f, on) {
      const lens = on ? ((f / 3) | 0) % WORDS.length : -1;
      if (on && HITS.has(WORDS[lens])) found.add(WORDS[lens]);
      const lines = [sp("m", "❯ ") + sp("w", 'ccc search "retry token refresh"'), ""];
      for (let r = 0; r < 4; r++) {
        let l = " ";
        for (let c = 0; c < 4; c++) {
          const i = r * 4 + c, w = WORDS[i];
          let cell;
          if (i === lens) cell = sp("g", ("(" + w + ")").padEnd(10));
          else if (found.has(w)) cell = sp("gm", (" " + w).padEnd(10));
          else cell = sp("d", (" " + w).padEnd(10));
          l += cell;
        }
        lines.push(l);
      }
      lines.push("");
      lines.push(on
        ? sp("c", " → ") + sp("w", `${found.size}/4 matches`) + sp("d", " · load only these chunks")
        : sp("d", " → semantic matches, not the whole repo"));
      return lines.join("\n");
    }

    [["#st-lliki", lliki], ["#st-obsidian", obsidian], ["#st-coco", coco]].forEach(([sel, draw]) => {
      const panel = $(sel), scr = $(".st", panel);
      let f = 0, timer = 0;
      const paint = (on) => (scr.innerHTML = `<div>${draw(f, on)}</div>`);
      paint(false);
      activate(panel, () => {
        clearInterval(timer);
        f = 0; paint(true);
        if (!REDUCE) timer = setInterval(() => { f++; paint(true); }, 110);
      }, () => {
        clearInterval(timer);
        if (sel === "#st-coco") found = new Set();
        f = 0; paint(false);
      });
    });
  }

  /* ── command cards: scramble descriptions on hover ─────────── */
  function cmdCards() {
    $$(".cmd").forEach((card) => {
      const p = $("p", card), txt = p.dataset.desc;
      const go = () => scramble(p, txt, 420);
      card.addEventListener("pointerenter", go);
      card.addEventListener("focus", go);
    });
  }

  /* ── logo carousels: repeat the list so the loop has no gap ── */
  function marquees() {
    if (REDUCE) return;
    const MAX = 1120, SPEED = 36; // .section max-width in px, px per second
    $$(".marquee").forEach((box) => {
      const list = $("ul", box), track = document.createElement("div");
      track.className = "marquee__track";
      box.classList.add("is-live");
      track.append(list);
      box.append(track);
      const w = list.offsetWidth, copies = Math.ceil(MAX / w) + 2;
      for (let i = 1; i < copies; i++) {
        const c = list.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        $$("a", c).forEach((a) => { a.tabIndex = -1; });
        track.append(c);
      }
      track.style.setProperty("--shift", -100 / copies + "%");
      track.style.setProperty("--dur", w / SPEED + "s");
    });
  }

  /* ── headings decode when scrolled into view ───────────────── */
  function headings() {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        scramble(e.target, e.target.dataset.text, 900);
      });
    }, { threshold: 0.6 });
    $$("[data-scramble]").forEach((el) => {
      el.dataset.text = el.textContent;
      io.observe(el);
      el.addEventListener("pointerenter", () => scramble(el, el.dataset.text, 500));
    });
  }

  /* ── reveal on scroll ──────────────────────────────────────── */
  function reveals() {
    const els = $$(".section__head, .copytext, .panel, .flows, .cmds, .works, .outcomes, .install--big, .ctas, .lede");
    const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
    els.forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  }

  /* ── changelog: releases read from lliki's CHANGELOG.md ────── */
  function changelog() {
    const RAW = "https://raw.githubusercontent.com/brunofbloq/lliki/main/CHANGELOG.md";
    const PAGE = "https://github.com/brunofbloq/lliki/blob/main/CHANGELOG.md";
    const SHOWN = 3;
    const list = $("#log"), status = $(".log__status"), more = $(".log__more");

    // "## version - date", optional intro, optional "### group", "- item" with indented lines
    function parse(md) {
      const releases = [];
      let rel, group, item;
      for (const line of md.split(/\r?\n/)) {
        let m;
        if ((m = /^## \[?v?([^\]\s]+)\]?(?: - (\d{4}-\d{2}-\d{2}))?/.exec(line))) {
          rel = { version: m[1], date: m[2], intro: "", groups: [] };
          releases.push(rel);
          group = item = null;
        } else if (!rel) continue;
        else if ((m = /^### (.+)/.exec(line))) {
          group = { title: m[1], items: [] };
          rel.groups.push(group);
          item = null;
        } else if ((m = /^- (.+)/.exec(line))) {
          if (!group) rel.groups.push((group = { title: "", items: [] }));
          item = group.items.push(m[1]);
        } else if (line.trim()) {
          if (item) group.items[item - 1] += " " + line.trim();
          else if (!group) rel.intro += (rel.intro ? " " : "") + line.trim();
        }
      }
      releases.forEach((r) => { r.groups = r.groups.flatMap((g) => (g.title ? [g] : byVerb(g.items))).filter((g) => g.items.length); });
      return releases.filter((r) => r.groups.length || r.intro);
    }

    // releases without "###" groups: sort items by their opening verb
    function byVerb(items) {
      const g = { added: [], changed: [], fixed: [], removed: [] };
      items.forEach((t) => {
        const m = /^(add|fix|remove)(?:e?d)?\b/i.exec(t);
        g[m ? { add: "added", fix: "fixed", remove: "removed" }[m[1].toLowerCase()] : "changed"].push(t);
      });
      return Object.entries(g).map(([title, items]) => ({ title, items }));
    }

    // [first sentence, rest]; ignores full stops inside `code`
    function split(text) {
      const masked = text.replace(/`[^`]*`/g, (c) => "`" + "x".repeat(c.length - 2) + "`");
      const m = /(?<!\b(?:e\.g|i\.e|vs|etc))\. (?=[A-Z`[])/.exec(masked);
      return m ? [text.slice(0, m.index + 1), text.slice(m.index + 2)] : [text, ""];
    }

    function inline(text) {
      return text.split(/(`[^`]+`)/).map((part) => {
        if (/^`[^`]+`$/.test(part)) return `<code>${esc(part.slice(1, -1))}</code>`;
        return esc(part).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label, href) => {
          let url;
          try { url = new URL(href.replace(/&amp;/g, "&"), PAGE); } catch { return label; }
          return url.protocol === "https:" ? `<a href="${esc(url.href).replace(/"/g, "%22")}" target="_blank" rel="noopener">${label}</a>` : label;
        });
      }).join("");
    }

    const itemHTML = (text) => {
      const [head, rest] = split(text);
      return `<li>${rest ? `<details><summary>${inline(head)}</summary><p>${inline(rest)}</p></details>` : inline(head)}</li>`;
    };

    function entryHTML(r, i) {
      const date = r.date ? new Date(r.date + "T00:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }) : "";
      const n = r.groups.reduce((sum, g) => sum + g.items.length, 0);
      return `<li class="log__entry"${i >= SHOWN ? " hidden" : ""}>
        <div class="log__meta">${date ? `<time class="log__date" datetime="${r.date}">${date}</time>` : ""}<span class="log__ver">${esc(r.version)}</span></div>
        <div class="log__body">
          <h3 tabindex="-1">lliki ${esc(r.version)}</h3>
          ${r.intro ? `<p>${inline(r.intro)}</p>` : ""}
          <ul class="log__tags">${i ? "" : `<li class="is-latest">latest</li>`}<li>${n} ${n === 1 ? "change" : "changes"}</li></ul>
          ${r.groups.map((g, k) => `<details class="log__group"${!i && !k ? " open" : ""}><summary>${inline(g.title)}<span class="log__count">${g.items.length}</span></summary><ul class="log__items">${g.items.map(itemHTML).join("")}</ul></details>`).join("")}
        </div>
      </li>`;
    }

    const markLast = () => {
      const shown = $$(".log__entry:not([hidden])", list);
      shown.forEach((el, i) => el.classList.toggle("is-last", i === shown.length - 1));
    };

    status.textContent = "loading releases…";
    fetch(RAW)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((md) => {
        const releases = parse(md);
        if (!releases.length) throw new Error("no releases found");
        list.innerHTML = releases.map(entryHTML).join("");
        status.textContent = "";
        markLast();
        const older = releases.length - SHOWN;
        if (older <= 0) return;
        more.textContent = `[+] show ${older} older ${older === 1 ? "release" : "releases"}`;
        more.hidden = false;
        more.addEventListener("click", () => {
          const hidden = $$(".log__entry[hidden]", list);
          hidden.forEach((el) => { el.hidden = false; });
          more.hidden = true;
          markLast();
          $("h3", hidden[0]).focus({ preventScroll: true });
        });
      })
      .catch(() => { status.textContent = "couldn't load the releases here. The full changelog is on GitHub, linked above."; });
  }

  /* ── copy buttons ──────────────────────────────────────────── */
  function copyButtons() {
    $$(".copy").forEach((b) => b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch { /* clipboard blocked */ }
      b.textContent = "copied"; b.classList.add("done");
      setTimeout(() => { b.textContent = "copy"; b.classList.remove("done"); }, 1400);
    }));
  }

  /* ── live GitHub star count (fails silently) ───────────────── */
  function stars() {
    fetch("https://api.github.com/repos/brunofbloq/lliki")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && typeof d.stargazers_count === "number") $("#stars").textContent = d.stargazers_count; })
      .catch(() => {});
  }

  /* ── latest stable release (keeps the version in the HTML on failure) ── */
  function version() {
    fetch("https://api.github.com/repos/brunofbloq/lliki/releases/latest")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const m = d && /^v?(\d+\.\d+\.\d+)$/.exec(d.tag_name);
        if (m) $("#version").textContent = "v" + m[1];
      })
      .catch(() => {});
  }

  heroField();
  heroLogo();
  recoverPanel();
  termPanel();
  treePanel();
  graphPanel();
  stackPanels();
  cmdCards();
  marquees();
  headings();
  changelog();
  reveals();
  copyButtons();
  stars();
  version();
})();
