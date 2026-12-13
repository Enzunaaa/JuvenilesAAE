/* ESTUDIANTES JUVENILES | Consumo público de datos */
const cfg = window.PORTAL_CONFIG || {};
let portalData = { categorias: [], fixture: [], resultados: [], entrenamientos: [], noticias: [], galeria: [] };
let activeArea = "Todas";
let activeFixtureArea = "Todas";

const $ = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = (v) => String(v ?? "").trim();
const isYes = (v) => ["si","sí","true","1","publicar"].includes(clean(v).toLowerCase());

const DATA_CACHE_KEY = "estudiantes_juveniles_public_data_v1";
const DATA_CACHE_TTL = 5 * 60 * 1000;

function jsonp(url, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const callback = "portalCallback_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    const timer = setTimeout(() => finish(new Error("Tiempo de espera agotado")), timeoutMs);
    function finish(err, data) {
      clearTimeout(timer);
      try { delete window[callback]; } catch (_) { window[callback] = undefined; }
      script.remove();
      err ? reject(err) : resolve(data);
    }
    window[callback] = data => finish(null, data);
    script.onerror = () => finish(new Error("No se pudo conectar con la planilla"));
    script.src = url + (url.includes("?") ? "&" : "?") + "callback=" + callback;
    script.async = true;
    document.head.appendChild(script);
  });
}

function savePublicCache(data) {
  try {
    localStorage.setItem(DATA_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
  } catch (_) { /* El portal sigue funcionando aunque el navegador no permita almacenamiento. */ }
}

function readPublicCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(DATA_CACHE_KEY) || "null");
    if (cached && cached.data && Date.now() - cached.savedAt < DATA_CACHE_TTL) return cached.data;
  } catch (_) { /* Caché dañada: se vuelve a consultar el origen. */ }
  return null;
}

async function loadPortalData() {
  if (!cfg.API_URL) {
    renderAll();
    return;
  }

  const cached = readPublicCache();
  if (cached) {
    portalData = { ...portalData, ...cached };
    renderAll();
    return; // Evita golpear Apps Script en cada visita durante la ventana de caché.
  }

  try {
    const response = await jsonp(cfg.API_URL);
    if (response && response.ok && response.data) {
      portalData = { ...portalData, ...response.data };
      savePublicCache(response.data);
    } else {
      throw new Error(response?.error || "Respuesta inválida");
    }
  } catch (err) {
    console.warn("No se pudieron actualizar los datos del portal:", err);
  }
  renderAll();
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
    {area:"Cancha Chica", categoria:"Categorías infantiles", descripcion:"Divisiones a confirmar"},
    {area:"Cancha Grande", categoria:"Categorías juveniles", descripcion:"Divisiones a confirmar"},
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
    <article class="category-card" data-category-area="${escapeHTML(c.area || "")}" tabindex="0" role="link" aria-label="Ver actividad de ${escapeHTML(c.categoria || c.nombre || "esta categoría")}">
      <span class="cat-area">${escapeHTML(c.area || "JUVENILES")}</span>
      <h3>${escapeHTML(c.categoria || c.nombre || "Categoría")}</h3>
      <p>${escapeHTML(c.descripcion || "Información del plantel y actividad deportiva.")}</p>
      <span class="category-card-cta">CONSULTAR ACTIVIDAD ↗</span>
    </article>`).join("") : `<div class="empty-state">Todavía no hay categorías cargadas en esta sección.</div>`;
}

function renderFixture() {
  const rows = portalData.fixture
    .filter(r => isYes(r.publicar))
    .filter(r => activeFixtureArea === "Todas" || r.area === activeFixtureArea)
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
  const photoLink = cfg.DRIVE_GALLERY_URL || "";
  $("photoButton").href = photoLink || "#";
  $("photoButton").classList.toggle("disabled", !photoLink);
  $("photoButton").setAttribute("aria-disabled", String(!photoLink));

  const photoNumber = clean(cfg.PHOTO_WHATSAPP).replace(/\D/g, "");
  const photoMessage = cfg.PHOTO_MESSAGE || "Hola, quisiera solicitar una fotografía de Juveniles de Estudiantes.";
  const photoRequest = photoNumber
    ? `https://wa.me/${photoNumber}?text=${encodeURIComponent(photoMessage)}`
    : "";
  if (photoRequest) {
    $("photoButton").insertAdjacentHTML("afterend",
      `<a class="button button-blue photo-request-button" href="${photoRequest}" target="_blank" rel="noopener">PEDIR MI FOTO POR WHATSAPP ↗</a>`);
  }

  const coordinator = clean(cfg.COORDINATOR_WHATSAPP).replace(/\D/g, "");
  const tryout = coordinator
    ? `https://wa.me/${coordinator}?text=${encodeURIComponent(cfg.TRYOUT_MESSAGE || "")}`
    : "";
  $("tryoutButton").href = tryout || "#";
  $("tryoutButton").classList.toggle("disabled", !tryout);
  $("tryoutButton").setAttribute("aria-disabled", String(!tryout));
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
  const openArea = area => {
    if (!area) return;
    activeArea = area;
    $("categoryFilters").querySelectorAll("button").forEach(b => b.classList.toggle("active", b.dataset.filter === activeArea));
    renderCategories();
    $("categorias").scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Toda la tarjeta funciona como acceso; el enlace visible conserva su función.
  $("areaGrid").addEventListener("click", e => {
    const card = e.target.closest("[data-area-card]");
    if (!card) return;
    openArea(card.dataset.areaCard);
  });
  $("areaGrid").addEventListener("keydown", e => {
    const card = e.target.closest("[data-area-card]");
    if (!card || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    openArea(card.dataset.areaCard);
  });

  const openCategoryActivity = card => {
    if (!card) return;
    const area = card.dataset.categoryArea;
    if (area) {
      activeFixtureArea = area;
      $("fixtureFilters").querySelectorAll("button").forEach(b => b.classList.toggle("active", b.dataset.filter === area));
      renderFixture();
    }
    $("fixture").scrollIntoView({ behavior: "smooth", block: "start" });
  };
  $("categoryGrid").addEventListener("click", e => {
    const card = e.target.closest("[data-category-area]");
    if (card) openCategoryActivity(card);
  });
  $("categoryGrid").addEventListener("keydown", e => {
    const card = e.target.closest("[data-category-area]");
    if (!card || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    openCategoryActivity(card);
  });

  const crest = $("crestTrigger");
  if (crest) {
    crest.addEventListener("click", () => {
      crest.classList.remove("claw-active");
      void crest.offsetWidth;
      crest.classList.add("claw-active");
      window.setTimeout(() => crest.classList.remove("claw-active"), 1250);
    });
  }
}

function setupMotion() {
  const targets = document.querySelectorAll(".section-heading, .area-card, .category-card, .match-card, .result-card, .split-section, .cta-content, .photo-section, .insta-inner, .quick-grid > a");
  targets.forEach(el => el.classList.add("js-reveal"));
  if (!("IntersectionObserver" in window)) {
    targets.forEach(el => el.classList.add("is-visible"));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  targets.forEach(el => observer.observe(el));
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
  setupMotion();
  loadPortalData();
});
