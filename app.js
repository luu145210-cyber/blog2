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

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function renderProviders() {
  const query = searchInput.value.trim().toLocaleLowerCase("zh-CN");
  const visible = providers.filter((provider) => {
    const url = new URL(provider.url);
    if (url.protocol !== "https:") throw new Error(`服务商链接必须使用 HTTPS：${provider.name}`);
    return `${provider.name} ${url.hostname}`.toLocaleLowerCase("zh-CN").includes(query);
  });

  document.querySelector("#resultCount").textContent = String(visible.length);
  providerGrid.hidden = visible.length === 0;
  document.querySelector("#emptyState").hidden = visible.length > 0;
  providerGrid.innerHTML = visible.map((provider) => {
    const url = new URL(provider.url);
    return `
      <article class="service-card">
        <div class="service-card-top">
          <span class="service-mark" aria-hidden="true">↗</span>
          <span class="service-source">用户提供</span>
        </div>
        <h3>${escapeHTML(provider.name)}</h3>
        <p class="service-host">${escapeHTML(url.hostname)}</p>
        <p class="service-note">注册链接由网站提供者提交。服务套餐、收费规则、隐私条款及线路表现尚未核实。</p>
        <a class="service-link" href="${escapeHTML(url.href)}" target="_blank" rel="noopener noreferrer" aria-label="在新标签页打开${escapeHTML(provider.name)}注册链接">打开注册链接 <span aria-hidden="true">↗</span></a>
      </article>
    `;
  }).join("");
}

function renderGuides() {
  guideGrid.innerHTML = guides.map((guide, index) => `
    <article class="guide-card">
      <div class="guide-card-top"><span class="guide-number">0${index + 1}</span><span class="guide-category">${escapeHTML(guide.category)}</span></div>
      <h3>${escapeHTML(guide.title)}</h3>
      <p>${escapeHTML(guide.intro)}</p>
      <div class="guide-card-bottom"><span>${guide.minutes} 分钟阅读</span><button type="button" data-guide="${escapeHTML(guide.id)}">阅读指南 <span aria-hidden="true">→</span></button></div>
    </article>
  `).join("");
}

function openGuide(guideId) {
  const guide = guides.find((item) => item.id === guideId);
  if (!guide) return;
  document.querySelector("#detailContent").innerHTML = `
    <span class="dialog-kicker">${escapeHTML(guide.category)} / ${guide.minutes} 分钟阅读</span>
    <h2 id="detailTitle">${escapeHTML(guide.title)}</h2>
    <p class="dialog-intro">${escapeHTML(guide.intro)}</p>
    <div class="guide-article">${guide.sections.map((section) => `<section><h3>${escapeHTML(section.heading)}</h3><p>${escapeHTML(section.body)}</p></section>`).join("")}</div>
    <p class="detail-warning">本文为一般性信息整理，不构成服务推荐。请根据所在地法律法规、服务商条款及个人情况自行核实。</p>
  `;
  detailDialog.showModal();
}

searchInput.addEventListener("input", renderProviders);
guideGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-guide]");
  if (button) openGuide(button.dataset.guide);
});
document.querySelector("[data-close-dialog]").addEventListener("click", () => detailDialog.close());
detailDialog.addEventListener("click", (event) => {
  if (event.target === detailDialog) detailDialog.close();
});
document.addEventListener("keydown", (event) => {
  const isTyping = event.target instanceof HTMLElement
    && (event.target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName));
  if (event.key === "/" && !isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    searchInput.focus();
  }
});

renderProviders();
renderGuides();
