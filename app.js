/* ESTUDIANTES JUVENILES | Consumo público de datos */
const cfg = window.PORTAL_CONFIG || {};
let portalData = { categorias: [], fixture: [], resultados: [], entrenamientos: [], noticias: [], galeria: [] };
let activeArea = "Todas";
let activeFixtureArea = "Todas";

const $ = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = (v) => String(v ?? "").trim();
const isYes = (v) => ["si","sí","true","1","publicar"].includes(clean(v).toLowerCase());

function jsonp(url, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const callback = "portalCallback_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    const timer = setTimeout(() => finish(new Error("Tiempo de espera agotado")), timeoutMs);
    function finish(err, data) {
      clearTimeout(timer);
      delete window[callback];
      script.remove();
      err ? reject(err) : resolve(data);
    }
    window[callback] = data => finish(null, data);
    script.onerror = () => finish(new Error("No se pudo conectar con la planilla"));
    script.src = url + (url.includes("?") ? "&" : "?") + "callback=" + callback + "&_=" + Date.now();
    document.body.appendChild(script);
  });
}

async function loadPortalData() {
  if (!cfg.API_URL) {
    renderAll();
    return;
  }
  try {
    const data = await jsonp(cfg.API_URL);
    if (data && data.ok) {
      portalData = { ...portalData, ...(data.data || {}) };
      renderAll();
    } else {
      throw new Error(data?.error || "Respuesta inválida");
    }
  } catch (err) {
    console.warn("No se pudieron cargar los datos del portal:", err);
    renderAll();
  }
}

function renderAll() {
  renderCategories();
  renderFixture();
  renderResults();
  renderTrainings();
  configureContactButtons();
}

function categoryList() {
  if (portalData.categorias.length) return portalData.categorias;
  return [
    {area:"Femenino", categoria:"Primera División", descripcion:"Fútbol femenino"},
    {area:"Femenino", categoria:"Sub 15", descripcion:"Fútbol femenino"},
    {area:"Femenino", categoria:"Sub 13", descripcion:"Fútbol femenino"},
    {area:"AFA", categoria:"Cuarta", descripcion:"Juveniles AFA"},
    {area:"AFA", categoria:"Quinta", descripcion:"Juveniles AFA"},
    {area:"AFA", categoria:"Sexta", descripcion:"Juveniles AFA"},
    {area:"AFA", categoria:"Séptima", descripcion:"Juveniles AFA"},
    {area:"AFA", categoria:"Octava", descripcion:"Juveniles AFA"},
    {area:"AFA", categoria:"Novena", descripcion:"Juveniles AFA"}
  ];
}

function renderCategories() {
  const list = categoryList().filter(c => activeArea === "Todas" || c.area === activeArea);
  $("categoryGrid").innerHTML = list.length ? list.map(c => `
    <article class="category-card">
      <span class="cat-area">${escapeHTML(c.area || "JUVENILES")}</span>
      <h3>${escapeHTML(c.categoria || c.nombre || "Categoría")}</h3>
      <p>${escapeHTML(c.descripcion || "Información del plantel y actividad deportiva.")}</p>
      <a href="#fixture" data-category="${escapeHTML(c.categoria || c.nombre || "")}">CONSULTAR ACTIVIDAD ↗</a>
    </article>`).join("") : `<div class="empty-state">Todavía no hay categorías cargadas en esta sección.</div>`;
}

function renderFixture() {
  const rows = portalData.fixture.filter(r => activeFixtureArea === "Todas" || r.area === activeFixtureArea)
    .filter(r => !r.estado || !["finalizado","suspendido"].includes(clean(r.estado).toLowerCase()));
  $("fixtureList").innerHTML = rows.length ? rows.map(r => `
    <article class="match-card">
      <div class="match-date">${escapeHTML(r.fecha || "Fecha a confirmar")}<br>${escapeHTML(r.dia || "")}</div>
      <div class="match-main"><strong>${escapeHTML(r.local || "Estudiantes")} <span style="color:#0798d2">VS</span> ${escapeHTML(r.visitante || "Rival a confirmar")}</strong><small>${escapeHTML(r.categoria || "")} · ${escapeHTML(r.area || "")}</small></div>
      <div class="match-meta"><b>${escapeHTML(r.horario || "Horario a confirmar")}</b>${escapeHTML(r.cancha || r.sede || "")}</div>
    </article>`).join("") : `<div class="empty-state">Los próximos partidos se publicarán aquí cuando se confirme el calendario.</div>`;
}

function renderResults() {
  const rows = portalData.resultados.filter(r => isYes(r.publicar));
  $("resultsList").innerHTML = rows.length ? rows.map(r => `
    <article class="result-card">
      <div class="result-date">${escapeHTML(r.fecha || "")}<br>${escapeHTML(r.categoria || "")}</div>
      <div class="result-teams"><span>${escapeHTML(r.local || "Estudiantes")}</span><b class="score">${escapeHTML(r.goles_local ?? "-")} — ${escapeHTML(r.goles_visitante ?? "-")}</b><span>${escapeHTML(r.visitante || "Rival")}</span></div>
      <div class="result-detail">${escapeHTML(r.area || "")}<br>${escapeHTML(r.competencia || "")}</div>
    </article>`).join("") : `<div class="empty-state empty-dark">Los resultados aparecerán aquí una vez que sean cargados.</div>`;
}

function renderTrainings() {
  const rows = portalData.entrenamientos.filter(r => isYes(r.publicar));
  $("trainingList").innerHTML = rows.length ? rows.map(r => `
    <div class="training-row"><b>${escapeHTML(r.categoria || r.area || "Juveniles")}</b><span>${escapeHTML(r.dias || "")} · ${escapeHTML(r.horarios || "")}<br>${escapeHTML(r.lugar || "")}</span></div>`).join("") : `<div class="empty-state">Próximamente se publicarán los días y horarios.</div>`;
}

function configureContactButtons() {
  const photoLink = cfg.DRIVE_GALLERY_URL || "#";
  $("photoButton").href = photoLink;
  if (!cfg.DRIVE_GALLERY_URL) $("photoButton").classList.add("disabled");
  const tryout = cfg.COORDINATOR_WHATSAPP
    ? `https://wa.me/${cfg.COORDINATOR_WHATSAPP}?text=${encodeURIComponent(cfg.TRYOUT_MESSAGE || "")}` : "#";
  $("tryoutButton").href = tryout;
  if (!cfg.COORDINATOR_WHATSAPP) $("tryoutButton").classList.add("disabled");
  // If a photographer's WhatsApp is configured, add the request action to each gallery link in future updates.
}

function setupFilters() {
  $("categoryFilters").addEventListener("click", e => {
    const btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    activeArea = btn.dataset.filter;
    $("categoryFilters").querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
    renderCategories();
  });
  $("fixtureFilters").addEventListener("click", e => {
    const btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    activeFixtureArea = btn.dataset.filter;
    $("fixtureFilters").querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
    renderFixture();
  });
  $("areaGrid").addEventListener("click", e => {
    const link = e.target.closest("a[data-area]");
    if (!link) return;
    activeArea = link.dataset.area;
    $("categoryFilters").querySelectorAll("button").forEach(b => b.classList.toggle("active", b.dataset.filter === activeArea));
    renderCategories();
  });
}

function setupMenu() {
  const btn = $("menuToggle"), nav = $("mainNav");
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "×" : "☰";
  });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = "☰";
  }));
}

document.addEventListener("DOMContentLoaded", () => {
  setupFilters();
  setupMenu();
  loadPortalData();
});
