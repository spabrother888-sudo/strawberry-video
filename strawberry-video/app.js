(function () {
  "use strict";

  const DATA = window.STRAWBERRY_DATA;

  const state = {
    route: "home",
    categoryFormat: "全部",
    categoryGenre: "全部",
    rankFormat: "全部",
    subRank: "熱播榜",
    searchQuery: "",
    playerDramaId: "sb-101",
    playerEp: 1,
    playerTab: "episodes", // 'episodes' | 'comments'
    epPage: 0,
    user: null,
    likedDramas: new Set(),
    favoritedDramas: new Set(),
    likedPosts: new Set(),
    customPosts: [],
    dramaComments: {},
    danmakuEnabled: true,
    playback: {
      playing: true,
      currentTime: 0,
      duration: 155,
      speed: 1,
      quality: "1080P",
      muted: false,
      rafId: null,
      lastTick: 0,
      danmakuTimer: 0,
    },
  };

  const mainEl = document.getElementById("app-main");
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // Deterministic crisp SVG QR code generator
  function createQrSvg(seedText) {
    const size = 21;
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const isFinder = (r, c) => {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= size - 7;
      const inBottomLeft = r >= size - 7 && c < 7;
      if (!inTopLeft && !inTopRight && !inBottomLeft) return null;
      const lr = r >= size - 7 ? r - (size - 7) : r;
      const lc = c >= size - 7 ? c - (size - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };

    let rects = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const finder = isFinder(r, c);
        let filled = false;
        if (finder !== null) {
          filled = finder;
        } else if ((r === 7 && c < 8) || (c === 7 && r < 8) || (r === 7 && c >= size - 8) || (c === size - 8 && r < 8) || (r === size - 8 && c < 8) || (c === 7 && r >= size - 8)) {
          filled = false;
        } else {
          hash ^= (r * 31 + c * 17) & 0xff;
          hash = Math.imul(hash, 16777619);
          filled = (hash >>> 24) % 2 === 0;
        }
        if (filled) {
          rects += `<rect x="${c}" y="${r}" width="1" height="1" fill="#141418" />`;
        }
      }
    }

    return `
      <svg viewBox="0 0 ${size} ${size}" width="100%" height="100%" shape-rendering="crispEdges">
        <rect width="${size}" height="${size}" fill="#ffffff"/>
        ${rects}
        <rect x="8.3" y="8.3" width="4.4" height="4.4" rx="1.1" fill="#ffffff"/>
        <path d="M9.6 9.3L11.9 10.5L9.6 11.7Z" fill="#ff2e54" transform="translate(0,0.05)"/>
      </svg>
    `;
  }

  function initQrCodes() {
    const pQr = document.getElementById("popover-qr");
    const mQr = document.getElementById("modal-qr");
    const lQr = document.getElementById("login-qr");
    if (pQr) pQr.innerHTML = createQrSvg("strawberry-app-download-nav");
    if (mQr) mQr.innerHTML = createQrSvg("strawberry-app-download-modal");
    if (lQr) lQr.innerHTML = createQrSvg("strawberry-app-login-qr");
  }

  function getMotifGraphic(motif, accent, accentLight) {
    switch (motif) {
      case "strawberry-fizz":
        return `
          <circle cx="150" cy="110" r="64" fill="${accent}" opacity="0.24"/>
          <circle cx="80" cy="90" r="14" fill="${accentLight}" opacity="0.45"/>
          <circle cx="215" cy="145" r="10" fill="${accentLight}" opacity="0.35"/>
          <circle cx="185" cy="65" r="6" fill="#fff" opacity="0.5"/>
          <path d="M150 65 C185 65 202 102 184 145 C171 174 157 188 150 192 C143 188 129 174 116 145 C98 102 115 65 150 65Z" fill="${accent}" opacity="0.72"/>
          <path d="M126 66 C134 52 146 58 150 67 C154 58 166 52 174 66 Z" fill="#34d399" opacity="0.9"/>
        `;
      case "city-tower":
        return `
          <rect x="65" y="95" width="38" height="190" fill="${accent}" opacity="0.22"/>
          <rect x="115" y="55" width="52" height="230" fill="${accent}" opacity="0.38"/>
          <rect x="178" y="110" width="44" height="175" fill="${accentLight}" opacity="0.2"/>
          <line x1="141" y1="25" x2="141" y2="55" stroke="${accentLight}" stroke-width="2.5"/>
          <circle cx="141" cy="25" r="4" fill="#fff"/>
        `;
      case "mystic-orb":
        return `
          <circle cx="150" cy="135" r="78" stroke="${accent}" stroke-width="1.5" opacity="0.4" fill="none"/>
          <circle cx="150" cy="135" r="54" fill="${accent}" opacity="0.26"/>
          <polygon points="150,70 198,155 102,155" stroke="${accentLight}" stroke-width="2" fill="none" opacity="0.7"/>
          <circle cx="150" cy="130" r="18" fill="${accentLight}" opacity="0.85"/>
        `;
      case "nebula-dome":
        return `
          <circle cx="150" cy="135" r="82" fill="${accent}" opacity="0.2"/>
          <ellipse cx="150" cy="140" rx="115" ry="26" stroke="${accentLight}" stroke-width="2" fill="none" transform="rotate(-18 150 140)" opacity="0.65"/>
          <circle cx="150" cy="135" r="36" fill="${accent}" opacity="0.65"/>
        `;
      case "hearts-neon":
        return `
          <circle cx="150" cy="120" r="76" fill="${accent}" opacity="0.22"/>
          <path d="M150 175 C110 145 92 115 110 92 C125 74 145 86 150 100 C155 86 175 74 190 92 C208 115 190 145 150 175Z" fill="${accent}" opacity="0.72"/>
          <path d="M150 164 C122 142 110 120 122 104" stroke="#fff" stroke-width="2" fill="none" opacity="0.5"/>
        `;
      case "lantern-fox":
        return `
          <circle cx="150" cy="115" r="70" fill="${accent}" opacity="0.25"/>
          <rect x="122" y="72" width="56" height="82" rx="22" fill="${accent}" opacity="0.78"/>
          <rect x="132" y="64" width="36" height="8" rx="3" fill="${accentLight}"/>
          <rect x="132" y="154" width="36" height="8" rx="3" fill="${accentLight}"/>
          <line x1="150" y1="30" x2="150" y2="64" stroke="${accentLight}" stroke-width="2"/>
        `;
      case "warm-bowl":
        return `
          <circle cx="150" cy="128" r="74" fill="${accent}" opacity="0.22"/>
          <path d="M84 148 Q150 220 216 148 Z" fill="${accent}" opacity="0.82"/>
          <path d="M122 120 Q114 96 128 76" stroke="${accentLight}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7"/>
          <path d="M152 116 Q144 90 158 68" stroke="${accentLight}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.85"/>
          <path d="M182 120 Q174 96 188 76" stroke="${accentLight}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.7"/>
        `;
      default:
        return `
          <circle cx="150" cy="125" r="74" fill="${accent}" opacity="0.25"/>
          <circle cx="150" cy="125" r="46" stroke="${accentLight}" stroke-width="2" fill="none" opacity="0.65"/>
          <polygon points="136,102 178,125 136,148" fill="#ffffff" opacity="0.82"/>
        `;
    }
  }

  function createPosterDataUri(drama) {
    const [accent, bgDark, accentLight] = drama.theme || ["#ff2e54", "#1b1018", "#ff9ebb"];
    const graphic = getMotifGraphic(drama.svgMotif, accent, accentLight);
    const titleText = escapeHtml(drama.shortPosterTitle || drama.title.slice(0, 6));
    const subText = escapeHtml(drama.format + " · " + drama.tags[0]);
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 412">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${bgDark}"/>
            <stop offset="55%" stop-color="#14141a"/>
            <stop offset="100%" stop-color="${bgDark}"/>
          </linearGradient>
          <linearGradient id="scrim" x1="0" y1="0.35" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(10,10,14,0)"/>
            <stop offset="100%" stop-color="rgba(10,10,14,0.92)"/>
          </linearGradient>
        </defs>
        <rect width="300" height="412" fill="url(#bg)"/>
        <circle cx="240" cy="52" r="90" fill="${accent}" opacity="0.14"/>
        ${graphic}
        <rect width="300" height="412" fill="url(#scrim)"/>
        <text x="22" y="316" fill="${accentLight}" font-family="sans-serif" font-size="14" font-weight="700" letter-spacing="2" opacity="0.9">${subText}</text>
        <text x="22" y="362" fill="#ffffff" font-family="serif" font-size="38" font-weight="900">${titleText}</text>
      </svg>
    `.trim();
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function getPosterSrc(drama) {
    return drama.posterImg ? drama.posterImg : createPosterDataUri(drama);
  }

  function renderPosterInner(drama, showTopBadge = true) {
    const epLabel = drama.duration ? drama.duration : `全${drama.episodes}集`;
    const src = getPosterSrc(drama);
    const photoTitleOverlay = drama.posterImg
      ? `<div style="position:absolute;left:10px;right:10px;bottom:28px;pointer-events:none;font-family:'Noto Serif TC',serif;font-weight:900;font-size:19px;line-height:1.15;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,0.95);">${escapeHtml(drama.shortPosterTitle || "")}</div>`
      : "";
    const topBadge = showTopBadge && drama.badge ? `<span class="poster-badge-top">${escapeHtml(drama.badge)}</span>` : "";

    return `
      <img src="${src}" alt="${escapeHtml(drama.title)}" loading="lazy" />
      <div class="poster-scrim"></div>
      ${topBadge}
      ${photoTitleOverlay}
      <span class="poster-episode-badge">${escapeHtml(epLabel)}</span>
    `;
  }

  function renderDramaCard(drama) {
    const tagsHtml = drama.tags
      .slice(0, 3)
      .map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`)
      .join("");
    return `
      <article class="drama-card" data-play-drama="${drama.id}" tabindex="0" role="button" aria-label="播放 ${escapeHtml(drama.title)}">
        <div class="poster-frame">
          ${renderPosterInner(drama)}
        </div>
        <h3 class="drama-title" title="${escapeHtml(drama.title)}">${escapeHtml(drama.title)}</h3>
        <div class="drama-tags">${tagsHtml}</div>
      </article>
    `;
  }

  function renderCarouselSection(title, items, targetRoute, targetFormat) {
    const cardsHtml = items.map(renderDramaCard).join("");
    return `
      <section class="carousel-section">
        <div class="section-header">
          <a href="#${targetRoute}" class="section-title-link" data-jump-route="${targetRoute}" data-jump-format="${escapeHtml(targetFormat || "全部")}">
            <span>${escapeHtml(title)}</span>
            <span aria-hidden="true">›</span>
          </a>
        </div>
        <div class="carousel-wrap">
          <button type="button" class="carousel-arrow prev" aria-label="向左滑動">‹</button>
          <div class="carousel-track">
            ${cardsHtml}
            <a href="#${targetRoute}" class="view-all-card" data-jump-route="${targetRoute}" data-jump-format="${escapeHtml(targetFormat || "全部")}">
              <span>查看全部</span>
              <span>›</span>
            </a>
          </div>
          <button type="button" class="carousel-arrow next" aria-label="向右滑動">›</button>
        </div>
      </section>
    `;
  }

  // ---------------- Views ----------------
  function renderHomeView() {
    const backdropTiles = DATA.dramas
      .concat(DATA.dramas.slice(0, 6))
      .slice(0, 24)
      .map((d) => `<div class="hero-backdrop-tile" style="background-image:url('${getPosterSrc(d)}')"></div>`)
      .join("");

    const fanDramas = DATA.dramas.slice(0, 7);
    const fanHtml = fanDramas
      .map(
        (d) => `
        <a href="#player=${d.id}&ep=1" class="fan-card" data-play-drama="${d.id}" title="${escapeHtml(d.title)}">
          ${renderPosterInner(d, false)}
        </a>
      `
      )
      .join("");

    const hotAll = [...DATA.dramas].sort((a, b) => b.heat - a.heat).slice(0, 9);
    const realDramas = DATA.dramas.filter((d) => d.format === "真人劇").concat(DATA.dramas.slice(0, 4)).slice(0, 8);
    const comicAiDramas = DATA.dramas.filter((d) => d.format === "漫劇" || d.format === "AI劇").concat(DATA.dramas.slice(2, 6)).slice(0, 8);
    const shortVideos = DATA.dramas.filter((d) => d.format === "短視頻").concat(DATA.dramas.filter((d) => d.episodes < 60)).slice(0, 8);

    mainEl.innerHTML = `
      <section class="hero-section">
        <div class="hero-backdrop-grid" aria-hidden="true">${backdropTiles}</div>
        <div class="hero-center">
          <div class="hero-brand-pill">
            <span class="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none"><path d="M10.2 6.8C11.4 5.2 13.7 4.7 15.6 5.6L29.6 12.6C32.4 14 32.4 18 29.6 19.4L15.6 26.4C13.7 27.3 11.4 26.8 10.2 25.2C8.4 22.8 7.5 19.5 7.5 16C7.5 12.5 8.4 9.2 10.2 6.8Z" fill="#FF2E54" transform="translate(1, 2)"/><path d="M11.5 7.2C10.4 4.8 12.2 2.8 14.5 4.2C15.8 2.4 18.2 2.6 18.8 4.8C20.5 3.6 22.4 5.1 21.1 7.1C18.5 8.3 14.2 8.4 11.5 7.2Z" fill="#34D399"/><path d="M15.2 13.4L22.5 17.6C23.1 17.95 23.1 18.85 22.5 19.2L15.2 23.4C14.6 23.75 13.85 23.32 13.85 22.62V14.18C13.85 13.48 14.6 13.05 15.2 13.4Z" fill="#FFF"/></svg>
            </span>
            <span>草莓視頻</span>
          </div>
          <h1 class="hero-headline">
            精彩短劇 盡在<span class="hero-underline-word">草莓
              <svg class="hero-swoosh" viewBox="0 0 180 18" fill="none" preserveAspectRatio="none">
                <path d="M4 13C46 5 118 3 176 9" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
                <path d="M28 16C72 11 128 10 164 13" stroke="#FF2E54" stroke-width="2.5" stroke-linecap="round"/>
              </svg>
            </span>
          </h1>
          <button type="button" class="primary-pill-btn" id="hero-download-btn">下載草莓視頻 App</button>
          <div class="hero-scroll-cue">
            <span>滑動查看更多短劇・短視頻</span>
            <span aria-hidden="true">⌄⌄</span>
          </div>
        </div>
        <div class="hero-fan">${fanHtml}</div>
        <div class="hero-bottom-fade"></div>
      </section>

      <div class="page-container">
        ${renderCarouselSection("熱播短劇", hotAll, "rank", "全部")}
        ${renderCarouselSection("熱播真人劇", realDramas, "category", "真人劇")}
        ${renderCarouselSection("熱播漫劇・AI劇", comicAiDramas, "category", "漫劇")}
        ${renderCarouselSection("精選短視頻", shortVideos, "category", "短視頻")}
      </div>
    `;
  }

  function renderCategoryView() {
    const filtered = DATA.dramas.filter((d) => {
      const formatOk = state.categoryFormat === "全部" || d.format === state.categoryFormat;
      const genreOk = state.categoryGenre === "全部" || d.tags.includes(state.categoryGenre);
      return formatOk && genreOk;
    });

    const formatTabs = DATA.formats
      .map(
        (f) => `<button type="button" class="format-tab ${state.categoryFormat === f ? "active" : ""}" data-cat-format="${escapeHtml(f)}">${escapeHtml(f)}</button>`
      )
      .join("");

    const genrePills = DATA.genres
      .map(
        (g) => `<button type="button" class="filter-pill ${state.categoryGenre === g ? "active" : ""}" data-cat-genre="${escapeHtml(g)}">${escapeHtml(g)}</button>`
      )
      .join("");

    const gridContent = filtered.length
      ? filtered.map(renderDramaCard).join("")
      : `<div style="grid-column:1/-1;padding:48px 0;text-align:center;color:var(--text-secondary);">暫無符合「${escapeHtml(state.categoryFormat)} · ${escapeHtml(state.categoryGenre)}」的作品，試試切換其他標籤吧！</div>`;

    mainEl.innerHTML = `
      <div class="page-container">
        <nav class="breadcrumb" aria-label="麵包屑">
          <a href="#home" data-route="home">首頁</a>
          <span>/</span>
          <span>分類片庫（共 ${filtered.length} 部）</span>
        </nav>
        <div class="format-tabs">${formatTabs}</div>
        <div class="genre-filter-row">${genrePills}</div>
        <div class="drama-grid">${gridContent}</div>
      </div>
    `;
  }

  function renderRankCard(drama, index, highlightQuery) {
    const rankNum = index + 1;
    const rankClass = rankNum === 1 ? "top-1" : rankNum === 2 ? "top-2" : rankNum === 3 ? "top-3" : "";
    let titleHtml = escapeHtml(drama.title);
    if (highlightQuery) {
      const safeKw = highlightQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      titleHtml = titleHtml.replace(new RegExp(`(${safeKw})`, "gi"), `<span class="highlight-kw">$1</span>`);
    }

    const epButtons = Array.from({ length: Math.min(10, drama.episodes) }, (_, i) => i + 1)
      .map((ep) => `<button type="button" class="ep-quick-btn" data-play-drama="${drama.id}" data-play-ep="${ep}">${ep}</button>`)
      .join("");

    return `
      <article class="rank-item">
        <div class="rank-poster-wrap" data-play-drama="${drama.id}">
          <span class="rank-number ${rankClass}">${rankNum}</span>
          ${renderPosterInner(drama, false)}
        </div>
        <div class="rank-info">
          <div>
            <div class="rank-title-row">
              <h2 class="rank-title" data-play-drama="${drama.id}">${titleHtml}</h2>
              <span class="heat-metric">🔥 ${drama.heat}萬熱度</span>
            </div>
            <div class="stat-pills">
              <span class="stat-pill">★ ${drama.rating}分</span>
              <span class="stat-pill">${escapeHtml(drama.favorites)} 收藏</span>
              <span class="stat-pill">${escapeHtml(drama.likes)} 點讚</span>
            </div>
            <div class="rank-meta-line">${escapeHtml(drama.format)} · ${drama.tags.map(escapeHtml).join(" · ")} · 主演：${escapeHtml(drama.actors)}</div>
            <p class="rank-synopsis">${escapeHtml(drama.synopsis)}</p>
          </div>
          <div class="rank-actions-row">
            <button type="button" class="play-feature-btn" data-play-drama="${drama.id}" data-play-ep="1">▶ 播放正片</button>
            ${epButtons}
          </div>
        </div>
      </article>
    `;
  }

  function renderRankView() {
    let list = DATA.dramas.filter((d) => state.rankFormat === "全部" || d.format === state.rankFormat);
    if (state.subRank === "口碑榜") {
      list = [...list].sort((a, b) => b.rating - a.rating);
    } else if (state.subRank === "新劇榜") {
      list = [...list].sort((a, b) => a.episodes - b.episodes);
    } else if (state.subRank === "收藏榜") {
      list = [...list].sort((a, b) => parseFloat(b.favorites) - parseFloat(a.favorites));
    } else if (state.subRank === "熱搜榜") {
      list = [...list].sort((a, b) => parseFloat(b.likes) - parseFloat(a.likes));
    } else {
      list = [...list].sort((a, b) => b.heat - a.heat);
    }

    const formatTabs = DATA.formats
      .map(
        (f) => `<button type="button" class="format-tab ${state.rankFormat === f ? "active" : ""}" data-rank-format="${escapeHtml(f)}">${escapeHtml(f)}</button>`
      )
      .join("");

    const subRankTabs = DATA.subRanks
      .map(
        (r) => `<button type="button" class="sub-rank-btn ${state.subRank === r ? "active" : ""}" data-sub-rank="${escapeHtml(r)}">${escapeHtml(r)}</button>`
      )
      .join("");

    mainEl.innerHTML = `
      <div class="page-container">
        <nav class="breadcrumb">
          <a href="#home" data-route="home">首頁</a>
          <span>/</span>
          <span>${escapeHtml(state.rankFormat)}</span>
          <span>/</span>
          <span>${escapeHtml(state.subRank)}</span>
        </nav>

        <div class="rank-banner">
          <h1>《草莓${escapeHtml(state.subRank)}》</h1>
          <p>每日即時更新 · 依據草莓視頻全站觀看熱度、互動與完播率綜合排序</p>
        </div>

        <div class="format-tabs">${formatTabs}</div>
        <div class="sub-rank-tabs">${subRankTabs}</div>

        <div class="rank-list">
          ${list.map((d, i) => renderRankCard(d, i, "")).join("")}
        </div>
      </div>
    `;
  }

  function renderCommunityView() {
    const allPosts = [...state.customPosts, ...DATA.communityPosts];
    const dramaOptions = DATA.dramas
      .map((d) => `<option value="${d.id}">${escapeHtml(d.title)}</option>`)
      .join("");

    const postsHtml = allPosts
      .map((post) => {
        const drama = DATA.dramas.find((d) => d.id === post.dramaId) || DATA.dramas[0];
        const isLiked = state.likedPosts.has(post.id);
        const likeCount = post.likes + (isLiked ? 1 : 0);
        return `
          <article class="community-card">
            <div class="community-author">
              <div class="author-left">
                <span class="author-dot">${escapeHtml(post.author.slice(0, 1))}</span>
                <div>
                  <div style="font-weight:700;font-size:14px;">${escapeHtml(post.author)}</div>
                  <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(post.time)}</div>
                </div>
              </div>
              <span class="tag-chip">${escapeHtml(drama.format)}</span>
            </div>
            <p class="community-body">${escapeHtml(post.content)}</p>
            <div class="community-ref-drama" data-play-drama="${drama.id}">
              <div class="community-ref-thumb">${renderPosterInner(drama, false)}</div>
              <div style="min-width:0;flex:1;">
                <div style="font-weight:700;font-size:14px;margin-bottom:4px;">${escapeHtml(drama.title)}</div>
                <div style="font-size:12px;color:var(--text-secondary);">★ ${drama.rating}分 · ${drama.tags.slice(0, 2).map(escapeHtml).join(" · ")}</div>
              </div>
              <span class="play-feature-btn" style="height:32px;padding:0 12px;font-size:12px;">去觀看</span>
            </div>
            <div class="community-actions">
              <button type="button" class="like-toggle ${isLiked ? "liked" : ""}" data-like-post="${post.id}">
                ♥ ${likeCount} 讚
              </button>
              <span>💬 ${post.comments} 則討論</span>
            </div>
          </article>
        `;
      })
      .join("");

    const hotTopics = DATA.dramas
      .slice(0, 5)
      .map(
        (d, idx) => `
        <div class="hot-topic-item" data-play-drama="${d.id}">
          <span><strong style="color:var(--brand-primary);margin-right:8px;">#${idx + 1}</strong>${escapeHtml(d.shortPosterTitle || d.title)}</span>
          <span style="color:var(--text-muted);font-size:12px;">${d.heat}萬</span>
        </div>
      `
      )
      .join("");

    mainEl.innerHTML = `
      <div class="page-container">
        <nav class="breadcrumb">
          <a href="#home" data-route="home">首頁</a>
          <span>/</span>
          <span>草莓社區 · 追劇討論區</span>
        </nav>
        <div class="community-layout">
          <div>
            <form class="post-composer" id="community-post-form">
              <textarea class="composer-textarea" id="community-post-text" placeholder="分享你最近在追的短劇心得、名場面或安利清單吧..." required></textarea>
              <div class="composer-footer">
                <select class="composer-select" id="community-post-drama" aria-label="關聯短劇">
                  ${dramaOptions}
                </select>
                <button type="submit" class="primary-pill-btn" style="height:36px;padding:0 20px;font-size:13px;">發布推薦</button>
              </div>
            </form>
            ${postsHtml}
          </div>
          <aside>
            <div class="sidebar-box">
              <h3>今日熱議劇集</h3>
              ${hotTopics}
            </div>
          </aside>
        </div>
      </div>
    `;
  }

  function renderSearchView() {
    const q = state.searchQuery.trim();
    const qLower = q.toLowerCase();
    const matches = DATA.dramas.filter((d) => {
      if (!qLower) return true;
      return (
        d.title.toLowerCase().includes(qLower) ||
        d.actors.toLowerCase().includes(qLower) ||
        d.synopsis.toLowerCase().includes(qLower) ||
        d.tags.some((t) => t.toLowerCase().includes(qLower))
      );
    });

    const listHtml = matches.length
      ? matches.map((d, i) => renderRankCard(d, i, q)).join("")
      : `<div style="padding:64px 0;text-align:center;color:var(--text-secondary);">找不到與「${escapeHtml(q)}」相關的短劇或短視頻，試試搜尋「總裁」、「仙俠」或「草莓」吧！</div>`;

    mainEl.innerHTML = `
      <div class="page-container">
        <nav class="breadcrumb">
          <a href="#home" data-route="home">首頁</a>
          <span>/</span>
          <span>「${escapeHtml(q)}」的搜尋結果（共 ${matches.length} 筆）</span>
        </nav>
        <div class="rank-list">${listHtml}</div>
      </div>
    `;
  }

  // ---------------- Interactive Theater Player ----------------
  function stopPlayerLoop() {
    if (state.playback.rafId) {
      cancelAnimationFrame(state.playback.rafId);
      state.playback.rafId = null;
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function spawnDanmaku(text, isSelf = false) {
    if (!state.danmakuEnabled) return;
    const layer = document.getElementById("danmaku-layer");
    if (!layer) return;
    const el = document.createElement("div");
    el.className = "danmaku-item";
    el.textContent = text;
    el.style.top = `${10 + Math.floor(Math.random() * 68)}%`;
    if (isSelf) {
      el.style.color = "#ff5c7c";
      el.style.border = "1px solid rgba(255,46,84,0.65)";
      el.style.padding = "2px 10px";
      el.style.borderRadius = "999px";
      el.style.background = "rgba(17,17,20,0.55)";
    }
    layer.appendChild(el);
    setTimeout(() => el.remove(), 8200);
  }

  function renderPlayerView() {
    stopPlayerLoop();
    const drama = DATA.dramas.find((d) => d.id === state.playerDramaId) || DATA.dramas[0];
    const ep = Math.min(Math.max(1, state.playerEp), drama.episodes);
    state.playerEp = ep;

    const epPerPage = 15;
    const totalPages = Math.ceil(drama.episodes / epPerPage);
    if (state.epPage >= totalPages) state.epPage = 0;

    const startEp = state.epPage * epPerPage + 1;
    const endEp = Math.min(drama.episodes, startEp + epPerPage - 1);

    const epPageRanges = Array.from({ length: totalPages }, (_, p) => {
      const a = p * epPerPage + 1;
      const b = Math.min(drama.episodes, a + epPerPage - 1);
      return `<button type="button" class="sub-rank-btn ${p === state.epPage ? "active" : ""}" data-ep-page="${p}" style="font-size:12px;">${a}-${b}</button>`;
    }).join("");

    const epCells = [];
    for (let i = startEp; i <= endEp; i++) {
      const locked = !state.user && i > 5;
      epCells.push(`
        <button type="button" class="ep-cell ${i === ep ? "active" : ""}" data-select-ep="${i}">
          <span>${i}</span>
          ${locked ? '<span class="ep-lock" title="登入免費看">🔒</span>' : ""}
        </button>
      `);
    }

    const isLiked = state.likedDramas.has(drama.id);
    const isFav = state.favoritedDramas.has(drama.id);
    const recDramas = DATA.dramas.filter((d) => d.id !== drama.id).slice(0, 3);
    const comments = state.dramaComments[drama.id] || [
      { user: "草莓甜心", text: `第 ${ep} 集節奏超抓人，一口氣追完完全停不下來！`, time: "5 分鐘前" },
      { user: "深夜追劇人", text: "主角演技在線，反轉設計得很有誠意。", time: "22 分鐘前" },
    ];

    const sidebarContent =
      state.playerTab === "episodes"
        ? `
          <div class="sidebar-drama-head">
            <div class="sidebar-cover">${renderPosterInner(drama, false)}</div>
            <div class="sidebar-drama-meta">
              <h3>${escapeHtml(drama.title)}</h3>
              <div class="drama-tags" style="margin-bottom:6px;">
                ${drama.tags.slice(0, 3).map((t) => `<span class="tag-chip">${escapeHtml(t)}</span>`).join("")}
              </div>
              <div style="font-size:12px;color:var(--gold);">★ ${drama.rating}分 · ${drama.heat}萬熱度</div>
            </div>
          </div>
          <p class="sidebar-synopsis">${escapeHtml(drama.synopsis)}</p>
          <div class="ep-grid-header">
            <span>選集（全 ${drama.episodes} 集）</span>
            <span style="font-size:11px;color:var(--text-muted);">${state.user ? "已登入 · 全集暢看" : "1-5集免費 · 登入看全集"}</span>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;">${epPageRanges}</div>
          <div class="ep-grid">${epCells.join("")}</div>
          <div style="font-size:14px;font-weight:700;margin-bottom:10px;">推薦短劇</div>
          <div class="mini-rec-list">
            ${recDramas
              .map(
                (r) => `
                <div class="mini-rec-item" data-play-drama="${r.id}">
                  <div class="poster-frame">${renderPosterInner(r, false)}</div>
                  <p>${escapeHtml(r.shortPosterTitle || r.title)}</p>
                </div>
              `
              )
              .join("")}
          </div>
        `
        : `
          <form id="player-comment-form" style="margin-bottom:14px;display:flex;gap:8px;">
            <input type="text" id="player-comment-input" placeholder="寫下你的追劇評論..." style="flex:1;padding:8px 12px;border-radius:999px;border:1px solid var(--border-subtle);background:var(--bg-page);font-size:13px;outline:none;" required />
            <button type="submit" class="primary-pill-btn" style="height:34px;padding:0 14px;font-size:12px;">送出</button>
          </form>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${comments
              .map(
                (c) => `
                <div style="padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid var(--border-subtle);">
                  <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);margin-bottom:4px;">
                    <strong style="color:var(--text-primary);">${escapeHtml(c.user)}</strong>
                    <span>${escapeHtml(c.time)}</span>
                  </div>
                  <div style="font-size:13px;line-height:1.5;color:#e3e3ec;">${escapeHtml(c.text)}</div>
                </div>
              `
              )
              .join("")}
          </div>
        `;

    mainEl.innerHTML = `
      <div class="page-container" style="padding-top:18px;">
        <div class="player-topbar">
          <nav class="breadcrumb" style="margin:0;">
            <a href="#home" data-route="home">首頁</a>
            <span>/</span>
            <span>${escapeHtml(drama.title)}</span>
            <span>/</span>
            <span style="color:var(--text-primary);">第 ${ep} 集</span>
          </nav>
          <span class="filing-code">草莓微短劇備字〔2026〕第081922號</span>
        </div>

        <div class="player-layout">
          <div class="player-stage">
            <div class="video-viewport" id="video-viewport">
              <canvas id="drama-canvas" class="vertical-screen-canvas" width="360" height="640"></canvas>
              <div class="danmaku-layer" id="danmaku-layer"></div>

              <div class="player-overlay-info">
                <h2>${escapeHtml(drama.title)} · 第 ${ep} 集</h2>
                <p>${escapeHtml(drama.format)} | 主演：${escapeHtml(drama.actors)}</p>
              </div>

              <div class="player-side-engagement">
                <button type="button" class="engage-btn ${isLiked ? "active" : ""}" id="player-like-btn">
                  <span class="engage-circle">♥</span>
                  <span>${isLiked ? "已讚" : drama.likes}</span>
                </button>
                <button type="button" class="engage-btn ${isFav ? "active" : ""}" id="player-fav-btn">
                  <span class="engage-circle">★</span>
                  <span>${isFav ? "已收藏" : "收藏"}</span>
                </button>
                <button type="button" class="engage-btn" id="player-share-btn">
                  <span class="engage-circle">↗</span>
                  <span>分享</span>
                </button>
              </div>
            </div>

            <div class="player-controls">
              <div class="progress-bar-wrap">
                <input type="range" class="progress-range" id="player-seek" min="0" max="${state.playback.duration}" value="${Math.floor(state.playback.currentTime)}" />
              </div>
              <div class="controls-row">
                <div class="controls-left">
                  <button type="button" class="ctrl-btn" id="player-play-toggle">${state.playback.playing ? "⏸ 暫停" : "▶ 播放"}</button>
                  <button type="button" class="ctrl-btn" id="player-next-ep">⏭ 下一集</button>
                  <span id="player-time-display" style="font-size:12.5px;color:var(--text-secondary);">
                    ${formatTime(state.playback.currentTime)} / ${formatTime(state.playback.duration)}
                  </span>
                </div>
                <div class="controls-right">
                  <button type="button" class="ctrl-btn ${state.danmakuEnabled ? "active" : ""}" id="danmaku-toggle">彈幕 ${state.danmakuEnabled ? "開" : "關"}</button>
                  <button type="button" class="ctrl-btn" id="quality-toggle">${state.playback.quality}</button>
                  <button type="button" class="ctrl-btn" id="speed-toggle">${state.playback.speed}x</button>
                  <button type="button" class="ctrl-btn" id="mute-toggle">${state.playback.muted ? "🔇" : "🔊"}</button>
                  <button type="button" class="ctrl-btn" id="fullscreen-toggle">⛶</button>
                </div>
              </div>
            </div>

            <form class="danmaku-input-bar" id="danmaku-form">
              <input type="text" id="danmaku-input" placeholder="發一條友善彈幕見證名場面..." maxlength="60" />
              <button type="submit">發送彈幕</button>
            </form>
          </div>

          <aside class="player-sidebar">
            <div class="sidebar-tabs">
              <button type="button" class="sidebar-tab ${state.playerTab === "episodes" ? "active" : ""}" data-player-tab="episodes">視頻選集</button>
              <button type="button" class="sidebar-tab ${state.playerTab === "comments" ? "active" : ""}" data-player-tab="comments">熱評 (${comments.length})</button>
            </div>
            ${sidebarContent}
          </aside>
        </div>
      </div>
    `;

    startDramaCanvasAnimation(drama, ep);
  }

  function startDramaCanvasAnimation(drama, ep) {
    const canvas = document.getElementById("drama-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const posterImg = new Image();
    posterImg.src = getPosterSrc(drama);

    const [accent, bgDark, accentLight] = drama.theme || ["#ff2e54", "#1b1018", "#ff9ebb"];
    const lines = [
      `第 ${ep} 集：命運交會的瞬間`,
      `「${drama.shortPosterTitle || drama.title}」精彩劇情正在上演...`,
      `無論風雨多大，我都會站在你身前`,
      `這一次，絕不再放開你的手！`,
    ];

    state.playback.lastTick = performance.now();

    function frame(now) {
      if (!document.getElementById("drama-canvas")) return;
      const dt = Math.min(0.1, (now - state.playback.lastTick) / 1000);
      state.playback.lastTick = now;

      if (state.playback.playing) {
        state.playback.currentTime += dt * state.playback.speed;
        state.playback.danmakuTimer += dt;
        if (state.playback.danmakuTimer > 3.2) {
          state.playback.danmakuTimer = 0;
          const pool = drama.danmaku && drama.danmaku.length ? drama.danmaku : ["好看！", "反轉好精彩"];
          spawnDanmaku(pool[Math.floor(Math.random() * pool.length)]);
        }
        if (state.playback.currentTime >= state.playback.duration) {
          state.playback.currentTime = 0;
        }
      }

      const t = state.playback.currentTime;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = bgDark;
      ctx.fillRect(0, 0, w, h);

      // Subtle Ken Burns zoom on poster backdrop inside the simulated vertical video
      if (posterImg.complete && posterImg.naturalWidth > 0) {
        const scale = 1.04 + 0.04 * Math.sin(t * 0.4);
        const dw = w * scale;
        const dh = h * scale;
        ctx.save();
        ctx.globalAlpha = 0.86;
        ctx.drawImage(posterImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
        ctx.restore();
      }

      // Dynamic cinema gradient + glowing ambient particles
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(0,0,0,0.35)");
      grad.addColorStop(0.5, "rgba(0,0,0,0.05)");
      grad.addColorStop(1, "rgba(8,8,12,0.88)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 8; i++) {
        const px = ((i * 73 + t * (16 + i * 3)) % (w + 40)) - 20;
        const py = (h - ((i * 97 + t * (22 + i * 4)) % (h + 40)));
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? accentLight : accent;
        ctx.globalAlpha = 0.35;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Top episode badge inside vertical frame
      ctx.fillStyle = "rgba(17,17,20,0.65)";
      ctx.fillRect(16, 18, 128, 28);
      ctx.fillStyle = accent;
      ctx.fillRect(16, 18, 4, 28);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(`草莓劇場 · 第 ${ep} 集`, 28, 37);

      // Dynamic subtitle strip
      const lineIdx = Math.floor(t / 4) % lines.length;
      const subtitle = lines[lineIdx];
      ctx.textAlign = "center";
      ctx.font = "600 15px sans-serif";
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillText(subtitle, w / 2 + 1, h - 102);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(subtitle, w / 2, h - 103);
      ctx.textAlign = "left";

      if (!state.playback.playing) {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(0, 0, w, h);
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,46,84,0.9)";
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w / 2 - 9, h / 2 - 14);
        ctx.lineTo(w / 2 + 16, h / 2);
        ctx.lineTo(w / 2 - 9, h / 2 + 14);
        ctx.closePath();
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      }

      const seekEl = document.getElementById("player-seek");
      const timeEl = document.getElementById("player-time-display");
      if (seekEl) seekEl.value = Math.floor(state.playback.currentTime);
      if (timeEl) timeEl.textContent = `${formatTime(state.playback.currentTime)} / ${formatTime(state.playback.duration)}`;

      state.playback.rafId = requestAnimationFrame(frame);
    }

    state.playback.rafId = requestAnimationFrame(frame);
  }

  // ---------------- Router & Header Sync ----------------
  function syncNavActive() {
    document.querySelectorAll(".main-nav .nav-link[data-route]").forEach((el) => {
      el.classList.toggle("active", el.dataset.route === state.route);
    });
  }

  function syncAuthUI() {
    const container = document.getElementById("auth-actions");
    if (!container) return;
    if (state.user) {
      container.innerHTML = `
        <div class="user-badge">
          <span class="user-avatar">${escapeHtml(state.user.name.slice(0, 1))}</span>
          <span>${escapeHtml(state.user.name)}</span>
        </div>
        <button type="button" class="auth-btn" id="logout-btn">登出</button>
      `;
    } else {
      container.innerHTML = `
        <button type="button" class="auth-btn" id="open-login-btn">登入</button>
        <button type="button" class="auth-btn" id="open-register-btn">註冊</button>
      `;
    }
  }

  function navigate(route, opts = {}) {
    state.route = route;
    if (opts.format) state.categoryFormat = opts.format;
    if (opts.dramaId) state.playerDramaId = opts.dramaId;
    if (opts.ep) state.playerEp = opts.ep;
    if (opts.search !== undefined) state.searchQuery = opts.search;

    if (route !== "player") stopPlayerLoop();

    if (route === "home") window.location.hash = "home";
    else if (route === "category") window.location.hash = "category";
    else if (route === "rank") window.location.hash = "rank";
    else if (route === "community") window.location.hash = "community";
    else if (route === "search") window.location.hash = `search=${encodeURIComponent(state.searchQuery)}`;
    else if (route === "player") window.location.hash = `player=${state.playerDramaId}&ep=${state.playerEp}`;

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderCurrentView() {
    syncNavActive();
    if (state.route === "home") renderHomeView();
    else if (state.route === "category") renderCategoryView();
    else if (state.route === "rank") renderRankView();
    else if (state.route === "community") renderCommunityView();
    else if (state.route === "search") renderSearchView();
    else if (state.route === "player") renderPlayerView();
  }

  function parseHash() {
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw || raw === "home") {
      state.route = "home";
    } else if (raw === "category") {
      state.route = "category";
    } else if (raw === "rank") {
      state.route = "rank";
    } else if (raw === "community") {
      state.route = "community";
    } else if (raw.startsWith("search=")) {
      state.route = "search";
      state.searchQuery = decodeURIComponent(raw.slice(7));
    } else if (raw.startsWith("player=")) {
      const params = new URLSearchParams(raw);
      state.route = "player";
      state.playerDramaId = params.get("player") || "sb-101";
      state.playerEp = parseInt(params.get("ep") || "1", 10) || 1;
    }
    renderCurrentView();
  }

  // ---------------- Modals ----------------
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function closeAllModals() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => (m.hidden = true));
  }

  // ---------------- Global Event Delegation ----------------
  document.addEventListener("click", (e) => {
    const target = e.target;

    // Close modals
    if (target.matches("[data-close-modal]") || target.classList.contains("modal-backdrop")) {
      closeAllModals();
      return;
    }

    // Header / Footer route links
    const routeEl = target.closest("[data-route]");
    if (routeEl) {
      e.preventDefault();
      navigate(routeEl.dataset.route);
      return;
    }

    // Section header jump
    const jumpEl = target.closest("[data-jump-route]");
    if (jumpEl) {
      e.preventDefault();
      const r = jumpEl.dataset.jumpRoute;
      const fmt = jumpEl.dataset.jumpFormat || "全部";
      if (r === "category") state.categoryFormat = fmt;
      if (r === "rank") state.rankFormat = fmt;
      navigate(r);
      return;
    }

    // Download modal triggers
    if (target.closest("#hero-download-btn") || target.closest("#nav-download-trigger")) {
      e.preventDefault();
      openModal("download-modal");
      return;
    }

    // Login / Logout
    if (target.closest("#open-login-btn") || target.closest("#open-register-btn")) {
      openModal("login-modal");
      return;
    }
    if (target.closest("#logout-btn")) {
      state.user = null;
      syncAuthUI();
      showToast("已登出草莓視頻");
      if (state.route === "player") renderPlayerView();
      return;
    }
    if (target.closest("#send-code-btn")) {
      showToast("模擬驗證碼已發送：1234");
      const codeInput = document.getElementById("login-code");
      if (codeInput) codeInput.value = "1234";
      return;
    }
    if (target.closest("#quick-demo-login")) {
      state.user = { name: "草莓會員" };
      syncAuthUI();
      closeAllModals();
      showToast("歡迎回來！已為您解鎖全集播放權限");
      if (state.route === "player") renderPlayerView();
      return;
    }

    // Carousel arrows
    const arrow = target.closest(".carousel-arrow");
    if (arrow) {
      const track = arrow.parentElement.querySelector(".carousel-track");
      if (track) {
        const delta = arrow.classList.contains("next") ? 630 : -630;
        track.scrollBy({ left: delta, behavior: "smooth" });
      }
      return;
    }

    // Play drama card / button
    const playEl = target.closest("[data-play-drama]");
    if (playEl) {
      e.preventDefault();
      const dramaId = playEl.dataset.playDrama;
      const ep = parseInt(playEl.dataset.playEp || "1", 10) || 1;
      if (!state.user && ep > 5) {
        openModal("login-modal");
        showToast("登入即可免費暢看第 6 集以上完整劇集");
        return;
      }
      state.playback.currentTime = 0;
      state.playback.playing = true;
      state.epPage = Math.floor((ep - 1) / 15);
      navigate("player", { dramaId, ep });
      return;
    }

    // Category filters
    const catFmt = target.closest("[data-cat-format]");
    if (catFmt) {
      state.categoryFormat = catFmt.dataset.catFormat;
      renderCategoryView();
      return;
    }
    const catGenre = target.closest("[data-cat-genre]");
    if (catGenre) {
      state.categoryGenre = catGenre.dataset.catGenre;
      renderCategoryView();
      return;
    }

    // Rank filters
    const rankFmt = target.closest("[data-rank-format]");
    if (rankFmt) {
      state.rankFormat = rankFmt.dataset.rankFormat;
      renderRankView();
      return;
    }
    const subRank = target.closest("[data-sub-rank]");
    if (subRank) {
      state.subRank = subRank.dataset.subRank;
      renderRankView();
      return;
    }

    // Community post like
    const likePostBtn = target.closest("[data-like-post]");
    if (likePostBtn) {
      const pid = likePostBtn.dataset.likePost;
      if (state.likedPosts.has(pid)) state.likedPosts.delete(pid);
      else state.likedPosts.add(pid);
      renderCommunityView();
      return;
    }

    // Player interactions
    if (target.closest("[data-player-tab]")) {
      state.playerTab = target.closest("[data-player-tab]").dataset.playerTab;
      renderPlayerView();
      return;
    }
    if (target.closest("[data-ep-page]")) {
      state.epPage = parseInt(target.closest("[data-ep-page]").dataset.epPage, 10) || 0;
      renderPlayerView();
      return;
    }
    const selEp = target.closest("[data-select-ep]");
    if (selEp) {
      const ep = parseInt(selEp.dataset.selectEp, 10);
      if (!state.user && ep > 5) {
        openModal("login-modal");
        showToast("登入即可免費解鎖全集！");
        return;
      }
      state.playerEp = ep;
      state.playback.currentTime = 0;
      state.playback.playing = true;
      renderPlayerView();
      return;
    }
    if (target.closest("#player-play-toggle") || target.id === "drama-canvas") {
      state.playback.playing = !state.playback.playing;
      const btn = document.getElementById("player-play-toggle");
      if (btn) btn.textContent = state.playback.playing ? "⏸ 暫停" : "▶ 播放";
      return;
    }
    if (target.closest("#player-next-ep")) {
      const drama = DATA.dramas.find((d) => d.id === state.playerDramaId) || DATA.dramas[0];
      const next = state.playerEp + 1;
      if (next > drama.episodes) {
        showToast("已經是最後一集啦！");
        return;
      }
      if (!state.user && next > 5) {
        openModal("login-modal");
        showToast("登入即可免費續看第 6 集！");
        return;
      }
      state.playerEp = next;
      state.playback.currentTime = 0;
      state.epPage = Math.floor((next - 1) / 15);
      renderPlayerView();
      return;
    }
    if (target.closest("#danmaku-toggle")) {
      state.danmakuEnabled = !state.danmakuEnabled;
      const btn = document.getElementById("danmaku-toggle");
      if (btn) {
        btn.classList.toggle("active", state.danmakuEnabled);
        btn.textContent = `彈幕 ${state.danmakuEnabled ? "開" : "關"}`;
      }
      if (!state.danmakuEnabled) {
        const layer = document.getElementById("danmaku-layer");
        if (layer) layer.innerHTML = "";
      }
      return;
    }
    if (target.closest("#quality-toggle")) {
      const qualities = ["1080P", "720P", "360P"];
      const idx = (qualities.indexOf(state.playback.quality) + 1) % qualities.length;
      state.playback.quality = qualities[idx];
      target.textContent = state.playback.quality;
      showToast(`已切換畫質為 ${state.playback.quality}`);
      return;
    }
    if (target.closest("#speed-toggle")) {
      const speeds = [1, 1.25, 1.5, 2];
      const idx = (speeds.indexOf(state.playback.speed) + 1) % speeds.length;
      state.playback.speed = speeds[idx];
      target.textContent = `${state.playback.speed}x`;
      return;
    }
    if (target.closest("#mute-toggle")) {
      state.playback.muted = !state.playback.muted;
      target.textContent = state.playback.muted ? "🔇" : "🔊";
      return;
    }
    if (target.closest("#fullscreen-toggle")) {
      const vp = document.getElementById("video-viewport");
      if (vp && document.fullscreenElement) document.exitFullscreen();
      else if (vp && vp.requestFullscreen) vp.requestFullscreen();
      return;
    }
    if (target.closest("#player-like-btn")) {
      if (state.likedDramas.has(state.playerDramaId)) state.likedDramas.delete(state.playerDramaId);
      else state.likedDramas.add(state.playerDramaId);
      renderPlayerView();
      return;
    }
    if (target.closest("#player-fav-btn")) {
      if (state.favoritedDramas.has(state.playerDramaId)) state.favoritedDramas.delete(state.playerDramaId);
      else {
        state.favoritedDramas.add(state.playerDramaId);
        showToast("已加入您的追劇收藏夾");
      }
      renderPlayerView();
      return;
    }
    if (target.closest("#player-share-btn")) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
      showToast("已複製劇集分享連結！");
      return;
    }

    if (target.closest(".footer-modal-trigger")) {
      e.preventDefault();
      showToast("草莓視頻嚴格保護用戶隱私與版權合規");
    }
  });

  // Form submissions & range inputs
  document.addEventListener("submit", (e) => {
    const form = e.target;
    if (form.id === "header-search-form") {
      e.preventDefault();
      const input = document.getElementById("header-search-input");
      const q = input ? input.value.trim() : "";
      if (!q) {
        showToast("請輸入想搜尋的短劇或關鍵字");
        return;
      }
      navigate("search", { search: q });
    } else if (form.id === "login-form") {
      e.preventDefault();
      const phone = document.getElementById("login-phone").value.trim();
      state.user = { name: phone ? `用戶${phone.slice(-4)}` : "草莓會員" };
      syncAuthUI();
      closeAllModals();
      showToast("登入成功！歡迎來到草莓視頻");
      if (state.route === "player") renderPlayerView();
    } else if (form.id === "danmaku-form") {
      e.preventDefault();
      const input = document.getElementById("danmaku-input");
      const txt = input ? input.value.trim() : "";
      if (!txt) return;
      if (!state.danmakuEnabled) {
        state.danmakuEnabled = true;
        const btn = document.getElementById("danmaku-toggle");
        if (btn) {
          btn.classList.add("active");
          btn.textContent = "彈幕 開";
        }
      }
      spawnDanmaku(txt, true);
      input.value = "";
    } else if (form.id === "community-post-form") {
      e.preventDefault();
      const textEl = document.getElementById("community-post-text");
      const dramaEl = document.getElementById("community-post-drama");
      const txt = textEl.value.trim();
      if (!txt) return;
      state.customPosts.unshift({
        id: "post-" + Date.now(),
        author: state.user ? state.user.name : "訪客草莓粉",
        time: "剛剛",
        content: txt,
        dramaId: dramaEl.value,
        likes: 1,
        comments: 0,
      });
      showToast("已發布至草莓社區！");
      renderCommunityView();
    } else if (form.id === "player-comment-form") {
      e.preventDefault();
      const input = document.getElementById("player-comment-input");
      const txt = input.value.trim();
      if (!txt) return;
      if (!state.dramaComments[state.playerDramaId]) {
        state.dramaComments[state.playerDramaId] = [];
      }
      state.dramaComments[state.playerDramaId].unshift({
        user: state.user ? state.user.name : "草莓觀眾",
        text: txt,
        time: "剛剛",
      });
      renderPlayerView();
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "player-seek") {
      state.playback.currentTime = Number(e.target.value) || 0;
    }
  });

  window.addEventListener("hashchange", parseHash);

  initQrCodes();
  syncAuthUI();
  parseHash();
})();
