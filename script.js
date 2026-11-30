/* Higher Education RCSA dashboard — no external chart library; all charts are HTML/SVG. */
{
  /* ---------- Constants ---------- */
  const COSO_ORDER = [
    "Control Environment",
    "Risk Assessment",
    "Control Activities",
    "Information & Communication",
    "Monitoring Activities"
  ];
  const ISO_ORDER = ["Identify", "Analyze", "Evaluate", "Treat", "Monitor"];
  const BANDS = ["High", "Moderate", "Low"];
  const BAND_VAR = { High: "var(--high)", Moderate: "var(--mod)", Low: "var(--low)" };
  const COMPLIANCE_HEAVY = ["Compliance", "Claims"];

  let rcsaData = [];

  /* ---------- Helpers ---------- */
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const sum = arr => arr.reduce((a, b) => a + b, 0);
  const fmtPct = v => `${v > 0 ? "+" : ""}${v}%`;

  const inherentOf = (impact, likelihood) => impact * likelihood;
  const residualRaw = (inherent, control) => Math.max(1, inherent * (1 - control / 5));
  const residualOf = (inherent, control) => Math.max(1, Math.round(residualRaw(inherent, control)));
  const bandOf = score => (score >= 10 ? "High" : score >= 5 ? "Moderate" : "Low");
  const bandClass = band => `risk-${band.toLowerCase()}`;
  const statusClass = s => (/needs/i.test(s) ? "status-needs" : /monitor/i.test(s) ? "status-monitoring" : /active/i.test(s) ? "status-active" : "");

  function enrich(records) {
    return records.map((r, i) => {
      const inherent = inherentOf(r.impact, r.likelihood);
      const residual = residualOf(inherent, r.control_effectiveness);
      return {
        ...r,
        id: r.id || `R${String(i + 1).padStart(2, "0")}`,
        inherent,
        residual,
        inherentBand: bandOf(inherent),
        band: bandOf(residual)
      };
    });
  }

  function countBy(records, key, order) {
    const out = {};
    (order || []).forEach(k => (out[k] = 0));
    records.forEach(r => (out[r[key]] = (out[r[key]] || 0) + 1));
    return out;
  }

  /* ---------- Veins: the page is the specimen ----------
     Red tendrils grow down from a blue-violet sky band into a black void, wandering,
     branching and tapering; gold is caught in the strands; denser clumps gather low.
     The black gaps between veins are where the eye rests. A soft void keeps the title clear. */
  const REDS = ["#7d1f26", "#96252c", "#b02c37", "#c43a46", "#d33f4a", "#e0505a", "#e8606a", "#f07a7e"];
  const GOLDS = ["#c9a94f", "#d6bf75", "#e6d18c", "#a88a3a"];

  function collage() {
    const host = $("collage");
    if (!host) return;
    const W = document.documentElement.clientWidth;
    const footer = document.querySelector(".footer");
    const H = footer ? footer.offsetTop : document.body.scrollHeight;
    const wide = W > 720;
    host.style.height = `${H}px`;

    let seed = 41;
    const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const pick = arr => arr[Math.floor(rand() * arr.length)];
    const f1 = v => v.toFixed(1);
    const pageRect = el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };

    const heroCopy = document.querySelector(".hero-copy");
    const nav = document.querySelector(".nav");
    const hc = heroCopy ? pageRect(heroCopy) : { x: 0, y: 0, w: 0, h: 0 };
    const nv = nav ? pageRect(nav) : hc;

    // Sky band: a dome that swells to the right, like the reference.
    const skyEdge = x => (wide ? 22 : 14) + (wide ? 170 : 70) * Math.pow(x / W, 2.2) + 9 * Math.sin(x / 47) + 5 * Math.sin(x / 13);
    const sky = [];
    for (let x = 0; x <= W + 8; x += 8) sky.push(`${x} ${f1(skyEdge(x))}`);

    // Ribbon with tapering width
    const ribbon = (pts, wFn) => {
      const L = [], R = [];
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
        const tx = q[0] - o[0], ty = q[1] - o[1], tl = Math.hypot(tx, ty) || 1;
        const w = wFn(i, pts.length) / 2;
        L.push(`${f1(p[0] - (ty / tl) * w)} ${f1(p[1] + (tx / tl) * w)}`);
        R.push(`${f1(p[0] + (ty / tl) * w)} ${f1(p[1] - (tx / tl) * w)}`);
      });
      return `M${L.join("L")}L${R.reverse().join("L")}Z`;
    };

    const veins = [], specks = [], beads = [];
    const hairs = REDS.map(() => []);           // fibres: one path per colour
    const budget = { n: 0 };

    // Veins run on a lattice: down the columns, across the rows, turning at the nodes.
    const G = wide ? 22 : 18;
    function grow(x, y, ang, len, w0, depth) {
      if (budget.n-- <= 0) return;
      const pts = [[x, y]];
      x = Math.round(x / G) * G;
      y = Math.ceil(y / G) * G;
      pts.push([x, y]);
      const sub = G / 4;
      let dir = depth && rand() < 0.6 ? (rand() < 0.5 ? -1 : 1) : 0;   // 0 = down, ±1 = across
      let run = dir ? 1 + Math.floor(rand() * 3) : 0;
      let travelled = 0, k = 0;
      while (travelled < len) {
        for (let s2 = 0; s2 < 4; s2++) {
          if (dir === 0) y += sub; else x += dir * sub;
          const j = (rand() - 0.5) * 1.4;
          pts.push(dir === 0 ? [x + j, y] : [x, y + j]);
          if (rand() < 0.3) {
            const h = 2 + rand() * (3 + w0 * 1.3);
            const ha = (dir === 0 ? (rand() < 0.5 ? 0 : Math.PI) : (rand() < 0.5 ? Math.PI / 2 : -Math.PI / 2)) + (rand() - 0.5) * 0.5;
            hairs[Math.floor(rand() * REDS.length)].push(`M${f1(x)} ${f1(y)}l${f1(Math.cos(ha) * h)} ${f1(Math.sin(ha) * h)}`);
          }
        }
        travelled += G; k++;
        if (x < -G || x > W + G || y > H + G) break;
        if (rand() < 0.12) specks.push([x, y, 1 + rand() * 1.4]);                 // gold caught at the nodes
        if (rand() < 0.035 && w0 > 2) beads.push([x, y, w0 * (0.6 + rand() * 0.7)]);
        if (dir === 0) { if (rand() < 0.17) { dir = rand() < 0.5 ? -1 : 1; run = 1 + Math.floor(rand() * 3); } }
        else if (--run <= 0) dir = 0;
        if (depth < 3 && k > 2 && rand() < 0.07) grow(x, y, 0, (len - travelled) * (0.3 + rand() * 0.5), w0 * 0.6, depth + 1);
      }
      if (pts.length < 6) return;
      const pulse = rand() * 6;
      veins.push({
        d: ribbon(pts, (i, m) => Math.max(0.5, w0 * (1 - (i / m) * 0.8) * (0.85 + 0.25 * Math.sin(i * 0.25 + pulse)))),
        c: pick(REDS),
        o: depth ? 0.75 + rand() * 0.25 : 0.85 + rand() * 0.15
      });
    }

    // 1. Curtain from the sky: many roots along the dome edge.
    const roots = Math.round(W / (wide ? 6 : 7));
    budget.n = wide ? 1100 : 450;
    for (let i = 0; i < roots; i++) {
      const x = (i + rand()) * (W / roots);
      const reach = Math.pow(rand(), 1.4);                       // most short, some drip far
      budget.n = wide ? 7 : 5;                                   // each root gets its own allowance
      grow(x, skyEdge(x) - 4, Math.PI / 2 + (rand() - 0.5) * 0.5, 80 + reach * H * 0.85, 1.6 + Math.pow(rand(), 1.5) * (wide ? 10 : 6), 0);
    }
    // 2. Clumps lower down: knots of short tendrils, denser toward the bottom.
    const knots = Math.round((W * H) / (wide ? 26000 : 22000));
    budget.n = wide ? 1400 : 600;
    for (let k = 0; k < knots; k++) {
      const kx = rand() * W, ky = H * (0.25 + Math.pow(rand(), 0.6) * 0.75);
      const n = 5 + Math.floor(rand() * 8);
      budget.n = n * 3;
      for (let j = 0; j < n; j++) grow(kx + (rand() - 0.5) * 70, ky + (rand() - 0.5) * 50, Math.PI / 2 + (rand() - 0.5) * 1.8, 30 + rand() * 200, 1.4 + rand() * 6, 1);
    }
    // 3. Dust: gold and red cells drifting in the void.
    const dust = Math.round((W * H) / 1500);
    for (let i = 0; i < dust; i++) {
      const y = Math.pow(rand(), 0.8) * H;
      const snap = rand() < 0.5;
      specks.push(snap ? [Math.round(rand() * W / G) * G, Math.round(y / G) * G, 0.6 + rand() * 1.2, true] : [rand() * W, y, 0.4 + rand() * 1.4, rand() < 0.55]);
    }

    // Faint lattice the veins grow along; every fourth line a little stronger.
    let lattice = "", latticeMajor = "";
    for (let gx = 0, i = 0; gx <= W; gx += G, i++) (i % 4 ? (lattice += `M${gx} 0V${H}`) : (latticeMajor += `M${gx} 0V${H}`));
    for (let gy = 0, i = 0; gy <= H; gy += G, i++) (i % 4 ? (lattice += `M0 ${gy}H${W}`) : (latticeMajor += `M0 ${gy}H${W}`));

    // The void: a soft dark pool behind the title and nav.
    const vx0 = Math.min(hc.x, nv.x) - 40, vy0 = hc.y - 40, vx1 = Math.max(hc.x + hc.w, nv.x + nv.w) + 60, vy1 = nv.y + nv.h + 40;
    const voidEl = `<rect x="${f1(vx0)}" y="${f1(vy0)}" width="${f1(vx1 - vx0)}" height="${f1(vy1 - vy0)}" rx="80" fill="#070404" opacity=".9" filter="url(#feather)"/>`;

    host.innerHTML =
      `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
        `<defs>` +
          `<linearGradient id="skyg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b3f9a"/><stop offset=".55" stop-color="#5a5ec8"/><stop offset="1" stop-color="#8a9ae0"/></linearGradient>` +
          `<pattern id="skytex" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#fff" opacity=".35"/><circle cx="5.5" cy="5" r=".6" fill="#d6bf75" opacity=".6"/></pattern>` +
          `<filter id="glow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
          `<filter id="feather" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="34"/></filter>` +
        `</defs>` +
        `<path d="M0 0L${sky.join("L")}L${W + 8} 0Z" fill="url(#skyg)"/>` +
        `<path d="M0 0L${sky.join("L")}L${W + 8} 0Z" fill="url(#skytex)"/>` +
        `<path d="${lattice}" stroke="#96252c" stroke-width=".6" opacity=".16" fill="none"/>` +
        `<path d="${latticeMajor}" stroke="#c43a46" stroke-width=".8" opacity=".2" fill="none"/>` +
        `<g filter="url(#glow)">` +
          veins.map(v => `<path d="${v.d}" fill="${v.c}" opacity="${v.o.toFixed(2)}"/>`).join("") +
          beads.map(([x, y, r]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${pick(REDS)}"/>`).join("") +
        `</g>` +
        hairs.map((h, i) => h.length ? `<path d="${h.join("")}" stroke="${REDS[i]}" stroke-width="${i % 2 ? 0.8 : 1.3}" stroke-linecap="round" opacity=".8"/>` : "").join("") +
        specks.map(([x, y, r, gold]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${gold === false ? pick(REDS) : pick(GOLDS)}" opacity="${(0.55 + rand() * 0.45).toFixed(2)}"/>`).join("") +
        voidEl +
      `</svg>`;

    // Panels take the tint of the stratum they sit in.
    document.querySelectorAll(".panel, .kpi-card, .takeaway").forEach(el => {
      const r = el.getBoundingClientRect();
      const t = (r.top + scrollY + r.height / 2) / H;
      el.dataset.stratum = t < 0.3 ? "sky" : t < 0.62 ? "field" : "earth";
    });
  }

  let collageW = 0, collageH = 0, collageFrame = 0;
  function watchCollage() {
    const ro = new ResizeObserver(() => {
      const W = document.documentElement.clientWidth;
      const H = document.querySelector(".footer")?.offsetTop || 0;
      if (W === collageW && Math.abs(H - collageH) < 4) return;
      collageW = W; collageH = H;
      cancelAnimationFrame(collageFrame);
      collageFrame = requestAnimationFrame(collage);
    });
    ro.observe(document.querySelector("main") || document.body);
    ro.observe(document.documentElement);
  }

  /* ---------- Shared chart pieces ---------- */
  function renderBars(root, items, { max, unit = "" } = {}) {
    if (!root) return;
    const top = max || Math.max(1, ...items.map(i => i.value));
    root.innerHTML = items
      .map(item => {
        const pct = (item.value / top) * 100;
        const fill = item.segments
          ? `<div class="split" style="height:14px">${item.segments
              .filter(s => s.value > 0)
              .map(s => `<div style="width:${(s.value / top) * 100}%;background:${s.color}" title="${esc(s.label)}: ${s.value}"></div>`)
              .join("")}</div>`
          : `<div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${item.color}"></div></div>`;
        return `<div class="bar-row${item.value === 0 ? " zero" : ""}">
          <span class="bar-label">${esc(item.label)}</span>
          ${fill}
          <span class="bar-val">${esc(item.display ?? item.value)}${unit}</span>
        </div>`;
      })
      .join("");
  }

  function renderSplitRows(root, rows) {
    if (!root) return;
    root.innerHTML = rows
      .map(row => {
        const total = sum(BANDS.map(b => row.counts[b])) || 1;
        const segs = BANDS.map(b => {
          const n = row.counts[b];
          if (!n) return "";
          const w = (n / total) * 100;
          const color = b === "Moderate" ? "#2b1a0f" : "#fff";
          return `<div style="width:${w}%;background:${BAND_VAR[b]};color:${color};font-size:.75rem;font-weight:700;display:grid;place-items:center" title="${b}: ${n}">${w >= 9 ? n : ""}</div>`;
        }).join("");
        return `<div class="compare-row"><span>${esc(row.label)}</span><div class="split" style="height:26px" role="img" aria-label="${esc(row.label)}: ${BANDS.map(b => `${b} ${row.counts[b]}`).join(", ")}">${segs}</div></div>`;
      })
      .join("");
  }

  function bandLegend(root) {
    if (!root) return;
    root.innerHTML = BANDS.map(b => `<span><i style="background:${BAND_VAR[b]}"></i>${b}</span>`).join("");
  }

  /* ---------- Home ---------- */
  function buildKPIs(records) {
    const grid = $("kpiGrid");
    if (!grid) return;
    const high = records.filter(r => r.band === "High").length;
    const avgControl = (sum(records.map(r => r.control_effectiveness)) / records.length).toFixed(1);
    const needs = records.filter(r => /needs/i.test(r.status)).length;
    const reduction = Math.round((1 - sum(records.map(r => r.residual)) / sum(records.map(r => r.inherent))) * 100);
    const depts = new Set(records.map(r => r.department)).size;

    const kpis = [
      { label: "High residual risks", value: high, detail: `of ${records.length} RCSA entries`, alert: high > 0 },
      { label: "Exposure removed by controls", value: `${reduction}%`, detail: "Inherent → residual, all risks" },
      { label: "Average control rating", value: `${avgControl}/5`, detail: "Self-assessed effectiveness" },
      { label: "Controls needing improvement", value: needs, detail: "Status flagged by owners", alert: needs > 0 },
      { label: "Departments assessed", value: depts, detail: "Decentralized structure" }
    ];
    grid.innerHTML = kpis
      .map(k => `<div class="kpi-card${k.alert ? " alert" : ""}">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-value">${esc(k.value)}</div>
        <div class="kpi-detail">${esc(k.detail)}</div>
      </div>`)
      .join("");
  }

  function renderHeatmap(records) {
    const root = $("heatmap");
    if (!root) return;
    const zone = s => (s >= 15 ? "zone-crit" : s >= 10 ? "zone-high" : s >= 5 ? "zone-mod" : "zone-low");
    let cells = "";
    for (let l = 5; l >= 1; l--) {
      cells += `<div class="heat-axis">${l}</div>`;
      for (let i = 1; i <= 5; i++) {
        const here = records.filter(r => r.likelihood === l && r.impact === i);
        const chips = here
          .map(r => `<span class="chip band-${r.band}" tabindex="0" data-risk="${esc(r.id)}" aria-label="${esc(r.id)} ${esc(r.risk_name)}, residual ${r.residual} ${r.band}">${esc(r.id)}</span>`)
          .join("");
        cells += `<div class="heat-cell ${zone(l * i)}">${chips}<span class="score">${l * i}</span></div>`;
      }
    }
    cells += `<div></div>` + [1, 2, 3, 4, 5].map(i => `<div class="heat-axis">${i}</div>`).join("");
    root.innerHTML = `<div class="heatmap"><div class="heat-y">Likelihood →</div><div><div class="heat-grid">${cells}</div><div class="heat-x">Impact →</div></div></div>`;
    root.setAttribute("aria-label", `Heat map of ${records.length} risks by inherent likelihood and impact. ${records.filter(r => r.inherentBand === "High").length} start High; ${records.filter(r => r.band === "High").length} remain High after controls.`);
    bandLegend($("bandLegend"));
    $("bandLegend")?.insertAdjacentHTML("beforeend", `<span>Cell shade = inherent score</span>`);
  }

  function renderResidualMix(records) {
    renderSplitRows($("residualBars"), [
      { label: "Inherent", counts: countBy(records, "inherentBand", BANDS) },
      { label: "Residual", counts: countBy(records, "band", BANDS) }
    ]);
    const root = $("residualBars");
    if (root) root.insertAdjacentHTML("beforeend", `<div class="legend" style="margin-top:0">${BANDS.map(b => `<span><i style="background:${BAND_VAR[b]}"></i>${b}</span>`).join("")}</div>`);
  }

  function cosoItems(records, split) {
    return COSO_ORDER.map(c => {
      const rows = records.filter(r => r.coso_component === c);
      const item = { label: c, value: rows.length, color: "var(--steel)" };
      if (split) item.segments = BANDS.map(b => ({ label: b, value: rows.filter(r => r.band === b).length, color: BAND_VAR[b] }));
      return item;
    });
  }

  function renderTopRisks(records) {
    const root = $("topRisks");
    if (!root) return;
    const ranked = [...records].sort((a, b) => b.residual - a.residual || b.inherent - a.inherent).slice(0, 5);
    root.innerHTML = ranked
      .map(r => `<div class="top-risk-card" tabindex="0" data-risk="${esc(r.id)}">
        <span class="chip band-${r.band}">${esc(r.id)}</span>
        <div>
          <h3>${esc(r.risk_name)}</h3>
          <div class="top-risk-meta">${esc(r.department)} · ${esc(r.coso_component)} · ${esc(r.owner_role)}</div>
        </div>
        <div class="shift"><span class="muted">${r.inherent} →</span> <b>${r.residual}</b><br><span class="risk-pill ${bandClass(r.band)}">${r.band}</span></div>
      </div>`)
      .join("");
  }

  function deptAverages(records) {
    const grouped = {};
    records.forEach(r => (grouped[r.department] = grouped[r.department] || []).push(r.residual));
    return Object.entries(grouped)
      .map(([dept, scores]) => ({ dept, avg: sum(scores) / scores.length }))
      .sort((a, b) => b.avg - a.avg);
  }

  function renderDeptSummary(records) {
    const avgs = deptAverages(records);
    renderBars(
      $("deptSummary"),
      avgs.map(d => ({ label: d.dept, value: d.avg, display: d.avg.toFixed(1), color: BAND_VAR[bandOf(d.avg)] })),
      { max: Math.max(...avgs.map(d => d.avg)) * 1.05 }
    );
  }

  function renderExecutiveSummary(records) {
    const el = $("executiveSummary");
    if (!el) return;
    const high = records.filter(r => r.band === "High").sort((a, b) => b.residual - a.residual);
    const reduction = Math.round((1 - sum(records.map(r => r.residual)) / sum(records.map(r => r.inherent))) * 100);
    const priority = deptAverages(records).slice(0, 2).map(d => d.dept);
    const needs = records.filter(r => /needs/i.test(r.status)).length;
    const lead = high.length
      ? `${high.length} risk${high.length > 1 ? "s remain" : " remains"} High after controls, led by ${high[0].risk_name.toLowerCase()} (${high[0].department}, residual ${high[0].residual}).`
      : "No risks remain in the High band after controls.";
    el.textContent = `Controls remove ${reduction}% of inherent exposure. ${lead} Priority departments by average residual: ${priority.join(" and ")}; ${needs} control${needs === 1 ? " is" : "s are"} flagged as needing improvement.`;
  }

  /* ---------- Register ---------- */
  const sortState = { key: "residual", dir: -1 };

  function populateFilters(records) {
    const fill = (id, values) => {
      const el = $(id);
      if (!el) return;
      values.forEach(v => el.insertAdjacentHTML("beforeend", `<option value="${esc(v)}">${esc(v)}</option>`));
    };
    fill("departmentFilter", [...new Set(records.map(r => r.department))].sort());
    fill("cosoFilter", COSO_ORDER.filter(c => records.some(r => r.coso_component === c)));
    fill("riskTypeFilter", [...new Set(records.map(r => r.risk_category))].sort());
  }

  function getFilteredRecords() {
    const v = id => $(id)?.value || "All";
    const dept = v("departmentFilter"), coso = v("cosoFilter"), cat = v("riskTypeFilter"), band = v("bandFilter");
    const q = ($("searchBox")?.value || "").trim().toLowerCase();
    return rcsaData.filter(r =>
      (dept === "All" || r.department === dept) &&
      (coso === "All" || r.coso_component === coso) &&
      (cat === "All" || r.risk_category === cat) &&
      (band === "All" || r.band === band) &&
      (!q || Object.values(r).join(" ").toLowerCase().includes(q))
    );
  }

  function renderTable(records) {
    const tbody = document.querySelector("#rcsaTable tbody");
    if (!tbody) return;
    const { key, dir } = sortState;
    const sorted = [...records].sort((a, b) => {
      const x = a[key], y = b[key];
      return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * dir;
    });
    tbody.innerHTML = sorted.length
      ? sorted.map(r => `<tr>
          <td data-l="ID">${esc(r.id)}</td>
          <td data-l="Department">${esc(r.department)}</td>
          <td data-l="Category">${esc(r.risk_category)}</td>
          <td data-l="Risk"><button type="button" class="risk-link" data-risk="${esc(r.id)}">${esc(r.risk_name)}</button></td>
          <td data-l="Control">${esc(r.control_name)}</td>
          <td class="num" data-l="Impact">${r.impact}</td>
          <td class="num" data-l="Likelihood">${r.likelihood}</td>
          <td class="num" data-l="Inherent">${r.inherent}</td>
          <td class="num" data-l="Control rating">${r.control_effectiveness}/5</td>
          <td data-l="Residual"><span class="risk-pill ${bandClass(r.band)}">${r.residual} · ${r.band}</span></td>
          <td data-l="COSO component">${esc(r.coso_component)}</td>
          <td data-l="Principle">${esc(r.coso_principle)}</td>
          <td data-l="ISO stage">${esc(r.iso_stage)}</td>
          <td data-l="Owner">${esc(r.owner_role)}</td>
          <td data-l="Status"><span class="status-pill ${statusClass(r.status)}">${esc(r.status)}</span></td>
        </tr>`).join("")
      : `<tr><td colspan="15" class="empty">No risks match these filters.</td></tr>`;
    const count = $("resultCount");
    if (count) count.textContent = `Showing ${records.length} of ${rcsaData.length} risks · ${records.filter(r => r.band === "High").length} High residual`;
    document.querySelectorAll("#rcsaTable th[aria-sort]").forEach(th => {
      const k = th.querySelector("button")?.dataset.key;
      th.setAttribute("aria-sort", k === key ? (dir === 1 ? "ascending" : "descending") : "none");
    });
  }

  function updateRegisterPage() { renderTable(getFilteredRecords()); tagTerms(document.querySelector("#rcsaTable")?.closest(".panel")); }

  function bindRegisterEvents() {
    ["departmentFilter", "cosoFilter", "riskTypeFilter", "bandFilter", "searchBox"].forEach(id => $(id)?.addEventListener("input", updateRegisterPage));
    document.querySelectorAll("#rcsaTable th button").forEach(btn =>
      btn.addEventListener("click", () => {
        const k = btn.dataset.key;
        sortState.dir = sortState.key === k ? -sortState.dir : (["residual", "inherent", "impact", "likelihood"].includes(k) ? -1 : 1);
        sortState.key = k;
        updateRegisterPage();
      })
    );
  }

  /* ---------- Forecast ---------- */
  const SLIDERS = ["incidentShift", "controlShift", "budgetStress", "complianceChange"];
  const PRESETS = {
    baseline: [0, 0, 0, 0],
    budget: [5, -8, 20, 0],
    cyber: [22, -4, 4, 3],
    regulatory: [3, -2, 6, 18],
    invest: [-5, 15, 2, 0]
  };

  function scenarioRecords(shift) {
    const [incident, control, budget, compliance] = shift;
    return rcsaData.map(r => {
      const w = COMPLIANCE_HEAVY.includes(r.risk_category) ? 1 : 0.5;
      const L = clamp(r.likelihood * (1 + (incident + compliance * w) / 100), 1, 5);
      const I = clamp(r.impact * (1 + (budget * 0.6 + compliance * w * 0.5) / 100), 1, 5);
      const C = clamp(r.control_effectiveness * (1 + (control - budget * 0.4) / 100), 1, 5);
      const raw = residualRaw(I * L, C);
      const residual = Math.max(1, Math.round(raw));
      return { ...r, sL: L, sI: I, sC: C, sRaw: raw, sResidual: residual, sBand: bandOf(residual) };
    });
  }

  function updateForecast() {
    const els = SLIDERS.map($);
    if (els.some(e => !e)) return;
    const shift = els.map(e => Number(e.value));
    SLIDERS.forEach((id, i) => ($(`${id}Value`).textContent = fmtPct(shift[i])));
    document.querySelectorAll("#presets .btn").forEach(b => b.classList.toggle("on", PRESETS[b.dataset.preset].every((v, i) => v === shift[i])));

    const s = scenarioRecords(shift);
    scenarioById = Object.fromEntries(s.map(r => [r.id, r]));
    const baseTotal = sum(s.map(r => residualRaw(r.inherent, r.control_effectiveness)));
    const scenTotal = sum(s.map(r => r.sRaw));
    const change = Math.round((scenTotal / baseTotal - 1) * 100);
    const baseHigh = s.filter(r => r.band === "High").length;
    const scenHigh = s.filter(r => r.sBand === "High").length;
    const newlyHigh = s.filter(r => r.band !== "High" && r.sBand === "High");
    const avgC = sum(s.map(r => r.sC)) / s.length;
    const baseC = sum(s.map(r => r.control_effectiveness)) / s.length;
    const movers = [...s].sort((a, b) => Math.abs(b.sRaw - residualRaw(b.inherent, b.control_effectiveness)) - Math.abs(a.sRaw - residualRaw(a.inherent, a.control_effectiveness))).slice(0, 5);

    const dir = change > 0 ? "rises" : change < 0 ? "falls" : "holds steady";
    $("forecastSummary").textContent =
      `Total residual exposure ${dir}${change ? ` ${Math.abs(change)}%` : ""} under this scenario, with ${scenHigh} risk${scenHigh === 1 ? "" : "s"} in the High band (baseline ${baseHigh}).` +
      (newlyHigh.length ? ` Newly High: ${newlyHigh.map(r => r.risk_name.toLowerCase()).join("; ")}.` : "");

    renderSplitRows($("bandCompare"), [
      { label: "Baseline", counts: countBy(s, "band", BANDS) },
      { label: "Scenario", counts: countBy(s, "sBand", BANDS) }
    ]);
    bandLegend($("forecastLegend"));

    const metrics = [
      ["Total residual exposure", `${baseTotal.toFixed(0)} → ${scenTotal.toFixed(0)}`, change],
      ["High residual risks", `${baseHigh} → ${scenHigh}`, scenHigh - baseHigh],
      ["Average control rating", `${baseC.toFixed(1)} → ${avgC.toFixed(1)} / 5`, -(Number(avgC.toFixed(1)) - Number(baseC.toFixed(1)))],
      ["Risks crossing into High", `${newlyHigh.length}`, newlyHigh.length]
    ];
    $("forecastMetrics").innerHTML = metrics
      .map(([label, value, worse]) => `<div class="metric-row"><span>${esc(label)}</span><strong class="${worse > 0.001 ? "up" : worse < -0.001 ? "down" : ""}">${esc(value)}</strong></div>`)
      .join("");

    $("movers").innerHTML = movers
      .map(r => {
        const base = residualRaw(r.inherent, r.control_effectiveness);
        const d = r.sRaw - base;
        return `<div class="top-risk-card" tabindex="0" data-risk="${esc(r.id)}">
          <span class="chip band-${r.sBand}">${esc(r.id)}</span>
          <div><h3>${esc(r.risk_name)}</h3><div class="top-risk-meta">${esc(r.department)} · ${esc(r.risk_category)}</div></div>
          <div class="shift"><span class="muted">${base.toFixed(1)} →</span> <b>${r.sRaw.toFixed(1)}</b><br><span class="${d > 0.05 ? "up" : d < -0.05 ? "down" : "muted"}">${d >= 0 ? "+" : ""}${d.toFixed(1)}</span></div>
        </div>`;
      })
      .join("");
    tagTerms(document.querySelector("main"));
  }

  function bindForecastEvents() {
    SLIDERS.forEach(id => $(id)?.addEventListener("input", updateForecast));
    document.querySelectorAll("#presets .btn").forEach(btn =>
      btn.addEventListener("click", () => {
        PRESETS[btn.dataset.preset].forEach((v, i) => ($(SLIDERS[i]).value = v));
        updateForecast();
      })
    );
  }

  /* ---------- Glossary: every ERM term on the page explains itself ---------- */
  // real: true marks a documented real-world case; false marks an illustrative campus example.
  const GLOSSARY = {
    erm: { t: "Enterprise risk management (ERM)", d: "Managing an institution's risks as one portfolio tied to its strategy, instead of each office tracking its own risks in isolation.", e: "Rather than IT, athletics, and finance each keeping separate lists, the board sees enrollment decline, a cyberattack, and deferred maintenance side by side, and funds the risks that most threaten the strategic plan.", real: false },
    rcsa: { t: "Risk & Control Self-Assessment (RCSA)", d: "A recurring exercise in which the people who run a process identify what could go wrong, rate their own controls, and judge the risk that remains. Risk management facilitates; departments own the answers.", e: "Each spring the financial aid office lists ways disbursement could fail (for example, paying a student who already withdrew), rates how well its reconciliations catch that, and commits to fixing any gap.", real: false },
    coso: { t: "COSO Internal Control framework", d: "The Committee of Sponsoring Organizations of the Treadway Commission's Internal Control—Integrated Framework (updated 2013): 5 components and 17 principles. It is the common yardstick auditors use to judge whether controls are adequate.", e: "After the Enron and WorldCom collapses, the Sarbanes-Oxley Act (2002) required public companies to report on internal control, and most use COSO to do it. Universities' internal and external auditors apply the same framework to grants, payroll, and financial reporting.", real: true },
    iso: { t: "ISO 31000", d: "The international standard for risk management (current edition 2018). It sets principles and a repeatable process: establish context, identify, analyze, evaluate, treat, then monitor and review.", e: "A university uses the ISO 31000 cycle to run its institutional risk register: units identify risks, the ERM committee analyzes and evaluates them, owners treat them, and the board's audit committee reviews progress twice a year.", real: false },
    inherent: { t: "Inherent risk", d: "The level of risk before any controls are applied: impact × likelihood, as if nothing were in place to stop it.", e: "With no controls at all, a payroll office could keep paying a 'ghost employee' who left months ago: likely to happen and costly when it does, so inherent risk is high.", real: false },
    residual: { t: "Residual risk", d: "The risk that remains after controls do their job. Here: inherent score × (1 − control rating ÷ 5). Leadership decides whether that remainder is acceptable.", e: "With monthly payroll reconciliations and HR and payroll duties split between different people, ghost-employee risk drops, but not to zero: a reconciliation can still be skipped during a busy year-end close.", real: false },
    exposure: { t: "Risk exposure", d: "How much harm the institution stands to suffer from its risks, summed across the register. Controls shrink exposure; new pressures grow it.", e: "If 16 risks start at a combined inherent score of 210 and controls bring the total to 82, controls have removed about 61% of the exposure.", real: false },
    likelihood: { t: "Likelihood", d: "How probable it is that a risk occurs within a set period, rated 1 (rare) to 5 (almost certain).", e: "A 1 might be a once-in-a-decade campus flood; a 5 might be phishing emails reaching staff inboxes this month, which is near-certain at any university.", real: false },
    impact: { t: "Impact", d: "How severe the consequences would be if the risk occurs, rated 1 (minor) to 5 (severe), across money, reputation, regulation, safety, and mission.", e: "In 2019 the U.S. Department of Education fined Michigan State University a record $4.5 million under the Clery Act and required major corrective action after the Nassar case, and the provost resigned. Impact landed on finances, leadership, and reputation at once.", real: true },
    ctrl: { t: "Control effectiveness (control rating)", d: "How well a control is designed and how reliably it actually operates, rated 1 to 5. A strong design that people skip still earns a low rating.", e: "A vendor onboarding checklist that exists on paper but is completed for only half of new suppliers is well designed and poorly operated, so it rates about 2/5.", real: false },
    heat: { t: "Risk heat map", d: "A grid of likelihood against impact. Risks in the top-right corner are both probable and severe, and get attention first.", e: "Board risk reports commonly show the institution's top risks on a 5×5 heat map; anything in the red corner gets a named owner and a treatment plan with a deadline.", real: false },
    owner: { t: "Risk owner", d: "The person accountable for a risk: making sure controls exist, work, and are improved. They may not run the control day to day.", e: "The CIO owns 'unauthorized access to systems' even though help desk staff carry out the daily account reviews.", real: false },
    decentral: { t: "Decentralized environment", d: "Authority spread across colleges, departments, and auxiliaries, each with its own budgets, systems, and practices. It speeds local decisions but makes consistent control harder.", e: "Each college signs its own software contracts, so no one office sees every renewal date. That is exactly how auto-renewals and missed contract terms slip through.", real: false },
    scenario: { t: "Scenario and sensitivity analysis", d: "Changing one or more assumptions to see how the risk picture shifts. Scenarios test plausible futures; sensitivity shows which assumptions matter most.", e: "Budget offices model a 5% or 10% drop in first-year enrollment to see which programs and controls come under strain before it happens.", real: false },
    principle: { t: "COSO principle", d: "COSO's 17 principles describe what an effective control system must do. Each sits under one of the five components.", e: "", real: false },
    // COSO components
    c_env: { t: "Control Environment (COSO component 1)", d: "Tone at the top: integrity and ethical values, board oversight, structure, competence, and accountability (principles 1–5). It is the foundation every other control rests on.", e: "In 2016 the U.S. Department of Education fined Penn State a record $2.4 million for Clery Act violations tied to the Sandusky case, finding that campus police had concealed a 1998 investigation. Failures of oversight and accountability are control-environment failures.", real: true },
    c_ra: { t: "Risk Assessment (COSO component 2)", d: "Setting clear objectives, identifying and analyzing risks to them, considering fraud, and assessing significant change (principles 6–9).", e: "The 2024–25 FAFSA launched about three months late, and colleges did not know when they could send aid offers. Institutions that assessed that change early protected enrollment-dependent budgets.", real: true },
    c_ca: { t: "Control Activities (COSO component 3)", d: "The specific actions that reduce risk: approvals, reconciliations, segregation of duties, technology controls, and the policies that deploy them (principles 10–12).", e: "Requiring two approvals for any wire transfer over $50,000, and multi-factor authentication on the student information system.", real: false },
    c_ic: { t: "Information & Communication (COSO component 4)", d: "Getting quality information to the right people at the right time, inside the institution and out (principles 13–15).", e: "Clery Act timely warnings and the annual security report are communication controls. Michigan State's 2019 findings included failing to issue timely campus warnings.", real: true },
    c_ma: { t: "Monitoring Activities (COSO component 5)", d: "Ongoing and separate evaluations of whether controls are present and working, plus reporting deficiencies to people who can fix them (principles 16–17).", e: "Internal audit tests a sample of 25 purchasing-card transactions each quarter and reports exceptions to the board's audit committee.", real: false },
    // ISO 31000 stages
    s_id: { t: "Identify (ISO 31000)", d: "Find, recognize, and describe the risks that could help or hinder objectives.", e: "A workshop with the registrar's office lists what could disrupt registration week: system outages, staffing gaps, data errors.", real: false },
    s_an: { t: "Analyze (ISO 31000)", d: "Understand each risk's causes, likelihood, impact, and the controls already in place.", e: "Scoring registration-system downtime as likelihood 3 and impact 5, then noting that a failover server exists but has never been tested.", real: false },
    s_ev: { t: "Evaluate (ISO 31000)", d: "Compare analyzed risks against risk criteria and appetite to decide which need action and in what order.", e: "Leadership agrees that any residual score of 10 or more needs a treatment plan this year; scores under 5 are accepted and watched.", real: false },
    s_tr: { t: "Treat (ISO 31000)", d: "Choose and carry out responses: avoid, reduce, share or transfer (for example, through insurance), or accept with eyes open.", e: "Buying cyber insurance transfers part of the financial impact of a breach; adding multi-factor authentication reduces its likelihood.", real: false },
    s_mo: { t: "Monitor & review (ISO 31000)", d: "Keep watching risks and controls, because both change, and feed what is learned back into the cycle.", e: "A quarterly dashboard flags when phishing click rates rise above 5%, prompting refresher training before an incident occurs.", real: false },
    // Categories
    k_op: { t: "Operational risk", d: "Risk from failed processes, people, systems, or external events in day-to-day operations.", e: "A registration system crashing on the first day of enrollment, or a student case falling through the cracks between offices.", real: false },
    k_co: { t: "Compliance risk", d: "Risk of breaking laws, regulations, or grant and contract terms, and the fines, sanctions, or lost funding that follow.", e: "Clery Act penalties are counted per violation. Penn State's record $2.4 million fine in 2016 was largely for misclassified crime statistics and failure to issue warnings.", real: true },
    k_st: { t: "Strategic risk", d: "Risk to the institution's mission, market position, or long-term viability.", e: "In March 2015 Sweet Briar College announced it would close, citing enrollment and financial pressures. Alumnae fought the decision and the college stayed open, but it shows how fast strategic risk can become existential.", real: true },
    k_fi: { t: "Financial risk", d: "Risk to revenue, costs, liquidity, or the accuracy of financial reporting.", e: "A tuition-dependent college budgets for 1,200 new students and enrolls 1,050. The shortfall forces mid-year cuts.", real: false },
    k_cy: { t: "Cybersecurity risk", d: "Risk of unauthorized access to, or disruption of, systems and data.", e: "A staff member's stolen password is used to change direct-deposit details in the payroll system. Multi-factor authentication would likely have stopped it.", real: false },
    k_ve: { t: "Vendor (third-party) risk", d: "Risk that arises from suppliers and service providers who hold your data or run your processes.", e: "In 2023 a flaw in the MOVEit file-transfer tool let attackers take data from the National Student Clearinghouse, affecting about 890 colleges that had never used MOVEit themselves.", real: true },
    k_sa: { t: "Safety risk", d: "Risk of injury or harm to students, employees, or visitors.", e: "A facilities worker is hurt using a ladder with a known defect that no walkthrough had flagged.", real: false },
    k_cl: { t: "Claims risk", d: "Risk that incidents turn into claims or lawsuits, and that poor intake or documentation weakens the institution's position.", e: "An injury reported three weeks late, with no witness statements, becomes far harder and costlier to resolve.", real: false },
    k_in: { t: "Insurance risk", d: "Risk that coverage is missing, insufficient, or undocumented when a loss occurs.", e: "A student group hosts an off-campus event without the venue's required certificate of insurance, leaving the university exposed to an uncovered claim.", real: false },
    // Statuses
    st_mon: { t: "Status: Monitoring", d: "The control is in place and working; the owner watches for change.", e: "Quarterly grant reconciliations run on schedule with no exceptions, so the owner simply keeps checking.", real: false },
    st_act: { t: "Status: Active", d: "Work is underway on this risk: a control is being rolled out, tested, or strengthened.", e: "Multi-factor authentication is live for staff and being extended to student workers this term.", real: false },
    st_ni: { t: "Status: Needs Improvement", d: "The owner rates the control as not working well enough. It needs a corrective action plan with an owner and a deadline.", e: "Contract renewals are tracked in individual inboxes. The fix is a shared renewal calendar with 90-day reminders.", real: false }
  };

  const COSO_PRINCIPLES = {
    1: "Demonstrates commitment to integrity and ethical values", 2: "Board exercises oversight responsibility",
    3: "Establishes structure, authority, and responsibility", 4: "Demonstrates commitment to competence",
    5: "Enforces accountability", 6: "Specifies suitable objectives", 7: "Identifies and analyzes risk",
    8: "Assesses fraud risk", 9: "Identifies and analyzes significant change", 10: "Selects and develops control activities",
    11: "Selects and develops general controls over technology", 12: "Deploys through policies and procedures",
    13: "Uses relevant information", 14: "Communicates internally", 15: "Communicates externally",
    16: "Conducts ongoing and/or separate evaluations", 17: "Evaluates and communicates deficiencies"
  };
  const PRINCIPLE_COMPONENT = n => (n <= 5 ? "Control Environment" : n <= 9 ? "Risk Assessment" : n <= 12 ? "Control Activities" : n <= 15 ? "Information & Communication" : "Monitoring Activities");

  // Phrases found anywhere in text (cs = case-sensitive). Longest first wins.
  const PHRASES = [
    ["Risk & Control Self-Assessment", "rcsa"], ["Risk and Control Self-Assessment", "rcsa"], ["RCSA", "rcsa", 1],
    ["COSO", "coso", 1], ["ISO 31000", "iso", 1], ["ERM", "erm", 1],
    ["enterprise risk management", "erm"], ["enterprise risk", "erm"],
    ["inherent exposure", "inherent"], ["inherent risk", "inherent"], ["inherent score", "inherent"], ["inherent likelihood", "inherent"],
    ["residual risks", "residual"], ["residual risk", "residual"], ["residual score", "residual"], ["residual exposure", "residual"], ["residual band", "residual"],
    ["exposure", "exposure"], ["likelihood", "likelihood"], ["impact", "impact"],
    ["control effectiveness", "ctrl"], ["control rating", "ctrl"], ["heat map", "heat"],
    ["risk owner", "owner"], ["owners", "owner"], ["decentralized", "decentral"],
    ["sensitivity", "scenario"], ["scenario", "scenario"],
    ["Control Environment", "c_env", 1], ["Risk Assessment", "c_ra", 1], ["Control Activities", "c_ca", 1],
    ["Information & Communication", "c_ic", 1], ["Monitoring Activities", "c_ma", 1]
  ];
  // Whole-text matches only (table cells, labels), so common words are not over-tagged.
  const EXACT = {
    Identify: "s_id", Analyze: "s_an", Evaluate: "s_ev", Treat: "s_tr", Monitor: "s_mo",
    Operational: "k_op", Compliance: "k_co", Strategic: "k_st", Financial: "k_fi", Cybersecurity: "k_cy",
    Vendor: "k_ve", Safety: "k_sa", Claims: "k_cl", Insurance: "k_in",
    Monitoring: "st_mon", Active: "st_act", "Needs Improvement": "st_ni",
    Inherent: "inherent", Residual: "residual", Baseline: "scenario", Scenario: "scenario", Owner: "owner"
  };
  const escRe = v => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const PHRASE_RE = new RegExp(
    `(Principle \\d{1,2})|\\b(${PHRASES.map(p => p[0]).sort((a, b) => b.length - a.length).map(escRe).join("|")})\\b`, "gi");
  const PHRASE_KEY = Object.fromEntries(PHRASES.map(([a, k, cs]) => [a.toLowerCase(), { k, cs, a }]));
  const TAG_SKIP = "script,style,select,option,input,textarea,button,a,label,th,h1,svg,.chip,.term,#tip,.risk-pill";
  const TAG_SCOPE = ".panel,.takeaway,.kpi-card,.hero-copy,.slider-card,section";

  function tagTerms(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.nodeValue.trim() && !n.parentElement.closest(TAG_SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const scope = node.parentElement.closest(TAG_SCOPE) || root;
      const seen = key => scope.querySelector(`.term[data-term="${key}"]`);
      const make = (text, key) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "term"; b.dataset.term = key; b.textContent = text;
        return b;
      };
      const exact = EXACT[node.nodeValue.trim()];
      if (exact) {
        if (!seen(exact)) node.replaceWith(make(node.nodeValue, exact));
        return;
      }
      const text = node.nodeValue;
      PHRASE_RE.lastIndex = 0;
      let m, last = 0;
      const frag = document.createDocumentFragment();
      let changed = false;
      while ((m = PHRASE_RE.exec(text))) {
        let key;
        if (m[1]) key = `p${m[1].match(/\d+/)[0]}`;
        else {
          const hit = PHRASE_KEY[m[2].toLowerCase()];
          if (!hit || (hit.cs && m[2] !== hit.a)) continue;
          key = hit.k;
        }
        if (seen(key) || frag.querySelector?.(`[data-term="${key}"]`)) continue;
        frag.append(text.slice(last, m.index), make(m[0], key));
        last = m.index + m[0].length;
        changed = true;
      }
      if (!changed) return;
      frag.append(text.slice(last));
      node.replaceWith(frag);
    });
  }

  /* ---------- Tooltip: terms and risks ---------- */
  let scenarioById = null;
  let tipFor = null;
  const tip = (() => {
    const el = document.createElement("div");
    el.id = "tip"; el.setAttribute("role", "tooltip");
    document.body.appendChild(el);
    return el;
  })();

  const dots = (n, of = 5) => `<span class="dots" aria-label="${n} of ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;

  function termHTML(key) {
    if (key.startsWith("p")) {
      const n = Number(key.slice(1));
      const g = GLOSSARY.principle;
      return `<div class="tip-kicker">Glossary</div><h4>COSO Principle ${n}</h4>
        <p><b>${esc(COSO_PRINCIPLES[n] || "COSO principle")}</b>. Part of the ${esc(PRINCIPLE_COMPONENT(n))} component.</p>
        <p class="muted">${esc(g.d)}</p>`;
    }
    const g = GLOSSARY[key];
    if (!g) return "";
    return `<div class="tip-kicker">Glossary</div><h4>${esc(g.t)}</h4><p>${esc(g.d)}</p>` +
      (g.e ? `<div class="tip-example ${g.real ? "real" : ""}"><span>${g.real ? "Real-world case" : "On campus"}</span>${esc(g.e)}</div>` : "");
  }

  function riskHTML(id) {
    const r = rcsaData.find(x => x.id === id);
    if (!r) return "";
    const n = Number(String(r.coso_principle).match(/\d+/)?.[0]);
    const cut = Math.round((1 - r.residual / r.inherent) * 100);
    const sc = scenarioById?.[id];
    const scenarioLine = sc && document.body.dataset.page === "forecast"
      ? `<div class="tip-row"><span>Under this scenario</span><b>${residualRaw(r.inherent, r.control_effectiveness).toFixed(1)} → ${sc.sRaw.toFixed(1)} <span class="risk-pill ${bandClass(sc.sBand)}">${sc.sBand}</span></b></div>` : "";
    return `<div class="tip-head"><span class="chip band-${r.band}">${esc(r.id)}</span><span class="risk-pill ${bandClass(r.band)}">${r.band} residual</span><span class="status-pill ${statusClass(r.status)}">${esc(r.status)}</span></div>
      <h4>${esc(r.risk_name)}</h4>
      <p class="muted">${esc(r.department)} · ${esc(r.risk_category)} risk · Owner: ${esc(r.owner_role)}</p>
      <div class="tip-math">
        <div><span>Impact</span>${dots(r.impact)}<b>${r.impact}</b></div>
        <div><span>Likelihood</span>${dots(r.likelihood)}<b>${r.likelihood}</b></div>
        <div><span>Inherent</span><span class="tip-eq">${r.impact} × ${r.likelihood}</span><b>${r.inherent}</b></div>
        <div><span>Control rating</span>${dots(r.control_effectiveness)}<b>${r.control_effectiveness}/5</b></div>
        <div class="tip-total"><span>Residual</span><span class="tip-eq">${r.inherent} × (1 − ${r.control_effectiveness}/5)</span><b>${r.residual}</b></div>
      </div>
      <p class="tip-cut">Controls remove <b>${cut}%</b> of this risk's inherent score.</p>
      ${scenarioLine}
      <div class="tip-row"><span>Control</span><b>${esc(r.control_name)}</b></div>
      <div class="tip-row"><span>COSO</span><b>${esc(r.coso_component)} · Principle ${n || "?"}${COSO_PRINCIPLES[n] ? `: ${esc(COSO_PRINCIPLES[n])}` : ""}</b></div>
      <div class="tip-row"><span>ISO 31000 stage</span><b>${esc(r.iso_stage)}</b></div>`;
  }

  function showTip(target) {
    const html = target.dataset.risk ? riskHTML(target.dataset.risk) : termHTML(target.dataset.term);
    if (!html) return;
    tip.innerHTML = html;
    tip.classList.toggle("is-risk", !!target.dataset.risk);
    tipFor = target;
    target.setAttribute("aria-describedby", "tip");
    tip.classList.add("show");
    const r = target.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight, vw = innerWidth, vh = innerHeight;
    let left = clamp(r.left + r.width / 2 - tw / 2, 8, vw - tw - 8);
    let top = r.bottom + 10;
    if (top + th > vh - 8 && r.top - th - 10 > 8) top = r.top - th - 10;
    top = clamp(top, 8, Math.max(8, vh - th - 8));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }
  function hideTip() {
    tip.classList.remove("show");
    tipFor?.removeAttribute("aria-describedby");
    tipFor = null;
  }

  function bindTips() {
    const targetOf = el => el?.closest?.("[data-term],[data-risk]");
    document.addEventListener("pointerover", e => {
      const t = targetOf(e.target);
      if (t && e.pointerType !== "touch" && t !== tipFor) showTip(t);
    });
    document.addEventListener("pointerout", e => {
      const t = targetOf(e.target);
      if (t && e.pointerType !== "touch" && !t.contains(e.relatedTarget)) hideTip();
    });
    document.addEventListener("focusin", e => { const t = targetOf(e.target); if (t) showTip(t); });
    document.addEventListener("focusout", e => { if (targetOf(e.target)) hideTip(); });
    document.addEventListener("click", e => {
      const t = targetOf(e.target);
      if (!t) return hideTip();
      if (tipFor === t && e.pointerType === "touch") return hideTip();
      showTip(t);
    });
    document.addEventListener("keydown", e => { if (e.key === "Escape") hideTip(); });
    let tipFrame = 0;
    addEventListener("scroll", () => {
      if (!tipFor) return;
      cancelAnimationFrame(tipFrame);
      tipFrame = requestAnimationFrame(() => {
        if (!tipFor) return;
        const r = tipFor.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) hideTip(); else showTip(tipFor);
      });
    }, { passive: true });
  }

  /* ---------- Init ---------- */
  async function loadData() {
    const response = await fetch("data.json");
    if (!response.ok) throw new Error(`data.json: ${response.status}`);
    return response.json();
  }

  async function init() {
    try {
      const data = await loadData();
      rcsaData = enrich(data.records);
    } catch (err) {
      document.querySelector("main")?.insertAdjacentHTML("afterbegin", `<p class="panel">Could not load the risk register (${esc(err.message)}). If you opened this file directly, serve the folder over HTTP.</p>`);
      return;
    }

    const page = document.body.dataset.page || "home";
    if (page === "home") {
      renderExecutiveSummary(rcsaData);
      buildKPIs(rcsaData);
      renderHeatmap(rcsaData);
      renderResidualMix(rcsaData);
      renderBars($("cosoBars"), cosoItems(rcsaData, false));
      renderTopRisks(rcsaData);
      renderDeptSummary(rcsaData);
    }
    if (page === "register") {
      populateFilters(rcsaData);
      bindRegisterEvents();
      updateRegisterPage();
    }
    if (page === "framework") {
      renderBars($("frameworkCoso"), cosoItems(rcsaData, true));
      const iso = countBy(rcsaData, "iso_stage", ISO_ORDER);
      renderBars($("isoStages"), ISO_ORDER.map(st => ({ label: st, value: iso[st] || 0, color: "var(--ochre)" })));
    }
    if (page === "forecast") {
      [5, 4, 6, 3].forEach((v, i) => $(SLIDERS[i]) && ($(SLIDERS[i]).value = v));
      bindForecastEvents();
      updateForecast();
    }
    tagTerms(document.body);
    bindTips();
    collage();
    watchCollage();
    document.fonts?.ready.then(collage);
  }

  init();
}
