const siteData = window.SITE_DATA;
if (!siteData || !Array.isArray(siteData.providers) || !Array.isArray(siteData.guides)) {
  throw new Error("站点数据未正确加载，请检查 data.js。");
}

const providers = siteData.providers;
const guides = siteData.guides;
const providerGrid = document.querySelector("#providerGrid");
const guideGrid = document.querySelector("#guideGrid");
const searchInput = document.querySelector("#searchInput");
const detailDialog = document.querySelector("#detailDialog");
const filterChips = document.querySelector("#filterChips");
const favoritesKey = "skyport-favorites-v1";
let activeFilter = "all";
let favorites = loadFavorites();

function loadFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(favoritesKey) || "[]");
    return new Set(Array.isArray(value) ? value.filter((id) => providers.some((provider) => provider.id === id)) : []);
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try { localStorage.setItem(favoritesKey, JSON.stringify([...favorites])); } catch { /* Storage can be disabled in private browsing. */ }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function safeProviderUrl(provider) {
  const url = new URL(provider.url, window.location.href);
  if (url.protocol !== "https:") throw new Error(`服务商链接必须使用 HTTPS：${provider.name}`);
  return url;
}

function updateFilterUI() {
  filterChips.querySelectorAll("[data-filter]").forEach((button) => {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", String(selected));
  });
  document.querySelector("#favoriteCount").textContent = String(favorites.size).padStart(2, "0");
}

function renderProviders() {
  const query = searchInput.value.trim().toLocaleLowerCase("zh-CN");
  let visible = providers.filter((provider) => {
    const url = safeProviderUrl(provider);
    const searchable = `${provider.name} ${url.hostname} ${provider.note}`.toLocaleLowerCase("zh-CN");
    if (!searchable.includes(query)) return false;
    if (activeFilter === "我的收藏" && !favorites.has(provider.id)) return false;
    return true;
  });

  const sortMode = document.querySelector("#sortSelect").value;
  if (sortMode === "name") visible = [...visible].sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  if (sortMode === "saved") visible = [...visible].sort((a, b) => Number(favorites.has(b.id)) - Number(favorites.has(a.id)));

  document.querySelector("#resultCount").textContent = String(visible.length).padStart(2, "0");
  providerGrid.hidden = visible.length === 0;
  document.querySelector("#emptyState").hidden = visible.length > 0;
  providerGrid.innerHTML = visible.map((provider) => {
    const url = safeProviderUrl(provider);
    const favorite = favorites.has(provider.id);
    return `
      <article class="provider-card" style="--provider-accent:${escapeHTML(provider.color)}">
        <div class="card-top"><div class="provider-identity"><span class="provider-avatar" aria-hidden="true">${escapeHTML(provider.mark)}</span><div><h3>${escapeHTML(provider.name)}</h3><p class="provider-host">${escapeHTML(url.hostname)}</p></div></div>
          <button class="favorite-button${favorite ? " is-favorite" : ""}" type="button" data-favorite="${escapeHTML(provider.id)}" aria-label="${favorite ? "取消" : "加入"}${escapeHTML(provider.name)}收藏" aria-pressed="${favorite}">☆</button>
        </div>
        <div class="provider-tags"><span class="provider-tag is-accent">资料收录</span><span class="provider-tag">服务信息待确认</span></div>
        <p class="provider-description">${escapeHTML(provider.note)}</p>
        <div class="card-facts"><div><span>来源</span><strong>网站提供者</strong></div><div><span>链接</span><strong>注册链接</strong></div></div>
        <div class="card-bottom"><button class="details-button" type="button" data-provider="${escapeHTML(provider.id)}">选购前须知 <span>↗</span></button><a class="visit-link" href="${escapeHTML(url.href)}" target="_blank" rel="nofollow noopener noreferrer" aria-label="在新标签页打开${escapeHTML(provider.name)}注册链接">查看入口 <span>↗</span></a></div>
      </article>
    `;
  }).join("");
  updateFilterUI();
}

function renderGuides() {
  guideGrid.innerHTML = guides.map((guide, index) => `
    <article class="guide-card"><div class="guide-card-top"><span>NOTE / 0${index + 1}</span><span>${escapeHTML(guide.category)}</span></div><h3>${escapeHTML(guide.title)}</h3><p>${escapeHTML(guide.intro)}</p><div class="guide-card-bottom"><span>${guide.minutes} MIN READ</span><button type="button" data-guide="${escapeHTML(guide.id)}">阅读指南 <span>↗</span></button></div></article>
  `).join("");
}

function openProvider(providerId) {
  const provider = providers.find((item) => item.id === providerId);
  if (!provider) return;
  const url = safeProviderUrl(provider);
  document.querySelector("#detailContent").innerHTML = `
    <span class="dialog-kicker">NODE ENTRY / USER SUBMITTED</span>
    <h2 id="detailTitle">${escapeHTML(provider.name)}</h2>
    <p class="dialog-intro">以下信息只描述当前收录的链接。本站尚未独立核实服务商、套餐、线路表现和条款。</p>
    <div class="dialog-facts"><div><small>LINK HOST</small><strong>${escapeHTML(url.hostname)}</strong></div><div><small>CONNECTION</small><strong>HTTPS</strong></div><div><small>SUBMISSION</small><strong>网站提供者</strong></div><div><small>REVIEW</small><strong>尚未核验</strong></div></div>
    <section class="dialog-section"><h3>前往前请确认</h3><p>核对官方站点与服务主体，阅读套餐价格、续费周期、流量算法、设备限制、退款条件和隐私政策。对于链接中的注册参数或邀请信息，也请自行确认其用途。</p></section>
    <section class="dialog-section"><h3>本站说明</h3><p>${escapeHTML(provider.note)}</p></section>
    <p class="dialog-warning">外部链接将在新标签页打开。请自行判断服务适用性，并遵守所在地法律法规和服务商协议。</p>
    <a class="button button-primary" href="${escapeHTML(url.href)}" target="_blank" rel="nofollow noopener noreferrer">打开注册链接 <span>↗</span></a>
  `;
  detailDialog.showModal();
}

function openGuide(guideId) {
  const guide = guides.find((item) => item.id === guideId);
  if (!guide) return;
  document.querySelector("#detailContent").innerHTML = `
    <span class="dialog-kicker">FIELD NOTE / ${escapeHTML(guide.category)} / ${guide.minutes} MIN</span>
    <h2 id="detailTitle">${escapeHTML(guide.title)}</h2>
    <p class="dialog-intro">${escapeHTML(guide.intro)}</p>
    <div class="guide-article">${guide.sections.map((section) => `<section><h3>${escapeHTML(section.heading)}</h3><p>${escapeHTML(section.body)}</p></section>`).join("")}</div>
    <p class="dialog-warning">本文为一般性信息整理，不构成服务推荐。请根据所在地法律法规、服务商条款及个人情况自行核实。</p>
  `;
  detailDialog.showModal();
}

searchInput.addEventListener("input", renderProviders);
document.querySelector("#sortSelect").addEventListener("change", renderProviders);
filterChips.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  renderProviders();
});
document.querySelector("#filterTrigger").addEventListener("click", (event) => {
  const trigger = event.currentTarget;
  const collapsed = filterChips.classList.toggle("is-collapsed");
  trigger.classList.toggle("active", !collapsed);
  trigger.setAttribute("aria-expanded", String(!collapsed));
});
providerGrid.addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");
  if (favoriteButton) {
    const { favorite: id } = favoriteButton.dataset;
    if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
    saveFavorites();
    renderProviders();
    return;
  }
  const detailsButton = event.target.closest("[data-provider]");
  if (detailsButton) openProvider(detailsButton.dataset.provider);
});
guideGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-guide]");
  if (button) openGuide(button.dataset.guide);
});
document.querySelector("#protocol").addEventListener("click", (event) => {
  const link = event.target.closest("[data-guide-link]");
  if (!link) return;
  event.preventDefault();
  openGuide(link.dataset.guideLink);
});
document.querySelector("#clearFilters").addEventListener("click", () => {
  searchInput.value = "";
  activeFilter = "all";
  document.querySelector("#sortSelect").value = "default";
  renderProviders();
});
document.querySelector("[data-close-dialog]").addEventListener("click", () => detailDialog.close());
detailDialog.addEventListener("click", (event) => { if (event.target === detailDialog) detailDialog.close(); });
document.addEventListener("keydown", (event) => {
  const isTyping = event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName));
  if (event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); searchInput.focus(); }
});

const mobileMenu = document.querySelector(".mobile-menu");
mobileMenu.addEventListener("click", () => {
  const expanded = mobileMenu.getAttribute("aria-expanded") === "true";
  mobileMenu.setAttribute("aria-expanded", String(!expanded));
  document.querySelector(".main-nav").classList.toggle("is-open", !expanded);
});
document.querySelectorAll(".main-nav a").forEach((link) => link.addEventListener("click", () => {
  mobileMenu.setAttribute("aria-expanded", "false");
  document.querySelector(".main-nav").classList.remove("is-open");
}));

renderProviders();
renderGuides();
