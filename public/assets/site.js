{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  root.classList.add("js");

  /* ---------- The leash ---------- */
  const stage = $("#stage"), rope = $(".rope", stage), clip = $("#clip"), hook = $("g", clip);
  // On a phone the stage runs top to bottom, so the line bows sideways instead of hanging.
  const tall = matchMedia("(max-width: 760px)");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // The table in the page is the only copy of the demo data.
  const events = $$("#log tbody tr").map(row => ({
    row,
    place: $(`.places [data-place="${row.dataset.place}"]`),
    flag: row.classList.contains("flag"),
    cells: [...row.cells].map(c => c.textContent),
  }));

  rope.innerHTML = '<path class="cord"/><path class="stitch"/>';
  rope.removeAttribute("viewBox");
  const paths = $$("path", rope);
  clip.removeAttribute("hidden");

  const N = 36, HOLD = 2600, TRAVEL = 620;
  let arrived = true, pts = [], from, to, end, moveAt = 0, length = 0, index = 0;
  let pull = 0;
  let playing = !calm.matches, visible = true, due = 0, frame = 0, last = 0;

  const at = el => ({ x: el.offsetLeft, y: el.offsetTop });
  const post = $(".post", stage);
  const anchor = () => { const p = at(post); return { x: p.x + 15, y: p.y + 15 }; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // Line paid out: none to spare when flagged, otherwise enough to sag by a
  // fixed share of the stage (parabola length: d + 8s²/3d).
  const slack = e => {
    if (e.flag) return 1;
    const d = dist(anchor(), at(e.place)), most = tall.matches ? stage.offsetWidth * 0.12 : stage.offsetHeight * 0.27;
    const sag = Math.min(most, d * 0.4);
    return 1 + (8 / 3) * (sag / d) ** 2;
  };

  function lay() {
    const a = anchor(), b = end;
    pts = Array.from({ length: N }, (_, i) => {
      const t = i / (N - 1), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      return { x, y, px: x, py: y };
    });
  }
  function solve(iterations) {
    const a = anchor(), seg = length / (N - 1);
    for (let k = 0; k < iterations; k++) {
      Object.assign(pts[0], a); Object.assign(pts[N - 1], end);
      for (let i = 1; i < N; i++) {
        const p = pts[i - 1], q = pts[i];
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1e-3;
        const f = (d - seg) / d / 2;
        p.x += dx * f; p.y += dy * f; q.x -= dx * f; q.y -= dy * f;
      }
    }
    Object.assign(pts[0], a); Object.assign(pts[N - 1], end);
  }
  function step() {
    // Under tension the line's own weight stops showing and it runs straight.
    const tight = arrived && events[index].flag;
    pull = tight ? Math.min(1, pull + 0.12) : Math.max(0, pull - 0.2);
    const drag = tight ? 0.93 : 0.975;
    for (const p of pts) {
      const vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy;
      if (tall.matches) p.x += 0.42 * (1 - pull); else p.y += 0.42 * (1 - pull);
    }
    if (tight) { // draw it onto the straight line, leaving time for the pluck to ring
      const a = pts[0], b = pts[N - 1];
      pts.forEach((p, i) => { const t = i / (N - 1); p.x += (a.x + (b.x - a.x) * t - p.x) * 0.06; p.y += (a.y + (b.y - a.y) * t - p.y) * 0.06; });
    }
    solve(tight ? 90 : 45);
  }
  function settle() { lay(); pull = events[index].flag ? 1 : 0; for (let i = 0; i < 260; i++) step(); }

  function draw() {
    const near = pts[N - 6], ang = Math.atan2(end.y - near.y, end.x - near.x);
    const tail = { x: end.x - Math.cos(ang) * 46, y: end.y - Math.sin(ang) * 46 };
    const line = [...pts.filter((p, i) => i === 0 || (i < N - 1 && dist(p, end) > 58)), tail];
    let d = `M${line[0].x.toFixed(1)} ${line[0].y.toFixed(1)}`;
    for (let i = 1; i < line.length - 1; i++) {
      const p = line[i], q = line[i + 1];
      d += `Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${((p.x + q.x) / 2).toFixed(1)} ${((p.y + q.y) / 2).toFixed(1)}`;
    }
    d += `L${tail.x.toFixed(1)} ${tail.y.toFixed(1)}`;
    for (const p of paths) p.setAttribute("d", d);
    hook.setAttribute("transform", `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)}) rotate(${(ang * 180 / Math.PI).toFixed(1)}) translate(9 0)`);
  }

  function arrive() {
    const e = events[index];
    stage.classList.toggle("taut", e.flag);
    root.classList.toggle("pulled", e.flag);
    if (e.flag && !calm.matches) { // pluck the line
      pts.forEach((p, i) => { p[tall.matches ? "px" : "py"] += 9 * Math.sin(i / (N - 1) * Math.PI * 3); });
    }
  }

  function tick(now) {
    frame = 0;
    if (!visible) return;
    const dt = Math.min(48, now - last); last = now;
    if (!arrived) {
      const t = Math.min(1, (now - moveAt) / TRAVEL), k = 1 - (1 - t) ** 3;
      end = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
      length = Math.max(length + (dist(anchor(), to) * slack(events[index]) - length) * k, dist(anchor(), end));
      if (t === 1) { arrived = true; arrive(); }
    }
    for (let i = 0; i < Math.max(1, Math.round(dt / 16)); i++) step();
    draw();
    if (playing && now > due) go((index + 1) % events.length);
    frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame && !calm.matches && visible) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  function go(i, instant = calm.matches) {
    index = i;
    const e = events[i];
    from = end || at(e.place); to = at(e.place);
    due = performance.now() + HOLD + (e.flag ? 700 : 0) + (i === events.length - 1 ? 1200 : 0);
    if (!e.flag) { stage.classList.remove("taut"); root.classList.remove("pulled"); }
    if (instant) {
      end = to; length = dist(anchor(), to) * slack(e); arrived = true; settle(); arrive(); draw();
    } else { moveAt = performance.now(); arrived = false; wake(); }

    const seen = new Set(events.slice(0, i + 1).map(x => x.place));
    for (const p of $$(".places li")) {
      p.classList.toggle("seen", seen.has(p));
      p.classList.toggle("on", p === e.place);
      p.classList.toggle("hot", events.some(x => x.place === p && x.flag));
    }
    events.forEach((x, n) => {
      x.row.classList.toggle("on", n === i);
      const b = x.knot;
      if (n === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    const [time, kind, what, why] = e.cells, now = $("#now");
    $("time", now).textContent = time;
    $("b", now).textContent = kind;
    $("code", now).textContent = what;
    $("em", now).textContent = why ? `Flagged: ${why}` : "";
  }

  const play = $("#play");
  function setPlaying(on) {
    playing = on;
    play.textContent = on ? "Pause" : "Play";
    // Only announce events the reader asked for, not the ones that play by themselves.
    $("#now").setAttribute("aria-live", on ? "off" : "polite");
  }

  events.forEach((e, i) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `${e.cells[0]} ${e.cells[1]} ${e.cells[2]}${e.flag ? `, flagged: ${e.cells[3]}` : ""}`);
    b.append(document.createElement("i"));
    b.addEventListener("click", () => { setPlaying(false); go(i); });
    if (e.flag) li.className = "flag";
    li.append(b); $("#knots").append(li); e.knot = b;
  });
  play.hidden = calm.matches; // with reduced motion you step through it yourself
  play.addEventListener("click", () => {
    setPlaying(!playing);
    if (playing) go((index + 1) % events.length);
  });
  calm.addEventListener("change", () => { play.hidden = calm.matches; if (calm.matches) setPlaying(false); go(index, true); wake(); });

  setPlaying(playing);
  // Open on the moment the page is about.
  go(events.findIndex(e => e.place.dataset.place === "ssh"), true);
  wake();
  let width = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; go(index, true); } });
  new IntersectionObserver(([x]) => {
    visible = x.isIntersecting;
    if (visible) { due = performance.now() + HOLD; wake(); }
  }).observe($(".hero"));

  /* ---------- Log filter ---------- */
  const filter = $("#filter");
  filter.hidden = false;
  filter.addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    for (const x of $$("button", filter)) x.setAttribute("aria-pressed", String(x === b));
    for (const e of events) e.row.hidden = b.dataset.f === "flag" && !e.flag;
  });

  /* ---------- Waitlist: off until config.js has an endpoint ---------- */
  const endpoint = window.LEASH_WAITLIST_ENDPOINT;
  if (typeof endpoint === "string" && endpoint.startsWith("https://")) {
    const form = $("#wait"), box = $("fieldset", form), note = $("#wait-note"), email = $("#email");
    box.disabled = false;
    for (const el of $$("[data-open]")) el.textContent = el.dataset.open;
    note.textContent = "We’ll use your address only to tell you when LeashAI can be installed, and to answer you if you write to us. Formspree stores what you send.";
    $("#ask").addEventListener("click", () => { $("#company").open = true; });
    form.addEventListener("submit", async ev => {
      ev.preventDefault();
      if (!email.checkValidity()) {
        email.setAttribute("aria-invalid", "true");
        note.textContent = "Enter an email address like you@example.com.";
        email.focus();
        return;
      }
      email.removeAttribute("aria-invalid");
      const body = new FormData(form), wrote = String(body.get("message")).trim() !== "";
      if (!wrote) body.delete("message");
      box.disabled = true;
      note.textContent = "Sending…";
      try {
        // The page sends no referrer; the form service needs our origin to accept the signup.
        const res = await fetch(endpoint, { method: "POST", body, headers: { Accept: "application/json" }, credentials: "omit", referrerPolicy: "origin" });
        if (!res.ok) throw new Error(String(res.status));
        form.reset();
        note.textContent = wrote ? "Thanks, we have your message. You’re on the list too." : "You’re on the list.";
      } catch {
        box.disabled = false;
        note.textContent = "That didn’t go through, so you’re not on the list yet. Please try again.";
      }
    });
  }
}
