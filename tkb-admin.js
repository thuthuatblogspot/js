(function () {
  'use strict';

  var root = document.getElementById('tkb-admin');
  if (!root || root.dataset.tkbShellInit === 'true') return;
  root.dataset.tkbShellInit = 'true';

  var BLOG_ID = (window.tkbAdminAuth && window.tkbAdminAuth.blogId) || '1452417794068999357';
  var BLOG_BASE_URL = 'https://www.thietkeblogspot.com';
  var LOGIN_PAGE_URL = (window.tkbAdminAuth && window.tkbAdminAuth.loginPageUrl) || (BLOG_BASE_URL + '/p/login.html');
  var ACCOUNT_PAGE_URL = BLOG_BASE_URL + '/p/tai-khoan.html';
  var BLOGGER_API_KEY = 'AIzaSyAvhka1h4zAy7kIDiDTH_bbW7vjrXa5JsY';
  var FEED_PAGE_SIZE = 20;
  var MSG_AUTO_HIDE_MS = 3500;
  var COLLAPSE_KEY = 'tkb_adm_sidebar_collapsed_' + BLOG_ID;
  var LABEL_VI_KEY = 'tkb_adm_label_vi_' + BLOG_ID;
  var DRAFT_LABELS_KEY = 'tkb_adm_draft_labels_' + BLOG_ID;
  var BLOG_SETTINGS_KEY = 'tkb_adm_blog_settings_' + BLOG_ID;

  var SHARED_BLOG_INFO_KEY = 'tkb_shared_blog_info_' + BLOG_ID;
  var SHARED_BLOG_INFO_TTL = 5 * 60 * 1000;
  var DEFAULT_BLOG_DESC = 'Thiết kế Blogspot - Chia sẻ giao diện, thủ thuật và giải pháp web';
  var DEFAULT_ROBOTS_TXT =
    'User-agent: *\n' +
    'Disallow: /search\n' +
    'Allow: /\n\n' +
    'Sitemap: ' + BLOG_BASE_URL + '/sitemap.xml';

  var COPY_DEFAULT_HTML = '&#128203; Sao chép UID';
  var COPY_DONE_HTML = '&#10003; Đã sao chép UID';

  var sectionTitles = {
    overview: 'TRANG QUẢN TRỊ · TỔNG QUAN',
    orders: 'TRANG QUẢN TRỊ · ĐƠN HÀNG',
    'order-detail': 'TRANG QUẢN TRỊ · CHI TIẾT ĐƠN HÀNG',
    'label-detail': 'TRANG QUẢN TRỊ · CHI TIẾT & SỬA NHÃN',
    customers: 'TRANG QUẢN TRỊ · KHÁCH HÀNG',
    'customer-detail': 'TRANG QUẢN TRỊ · CHI TIẾT KHÁCH HÀNG',
    posts: 'TRANG QUẢN TRỊ · BÀI VIẾT',
    labels: 'TRANG QUẢN TRỊ · NHÃN',
    pages: 'TRANG QUẢN TRỊ · TRANG',
    comments: 'TRANG QUẢN TRỊ · BÌNH LUẬN',
    blog: 'TRANG QUẢN TRỊ · THÔNG TIN BLOG'
  };

  var sections = {
    overview: document.getElementById('tkb-sec-overview'),
    blog: document.getElementById('tkb-sec-blog'),
    posts: document.getElementById('tkb-sec-posts'),
    labels: document.getElementById('tkb-sec-labels'),
    pages: document.getElementById('tkb-sec-pages'),
    comments: document.getElementById('tkb-sec-comments'),
    orders: document.getElementById('tkb-sec-orders'),
    'order-detail': document.getElementById('tkb-sec-order-detail'),
    'label-detail': document.getElementById('tkb-sec-label-detail'),
    customers: document.getElementById('tkb-sec-customers'),
    'customer-detail': document.getElementById('tkb-sec-customer-detail')
  };

  var elNav = document.getElementById('tkb-adm-nav');
  var elPageTitle = document.getElementById('tkb-page-title');
  var elMsg = document.getElementById('tkb-adm-msg');
  var elPostLabel = document.getElementById('tkb-posts-label');
  var elBackdrop = document.getElementById('tkb-backdrop');
  var elMobileToggle = document.getElementById('tkb-mobile-toggle');
  var elCollapseBtn = document.getElementById('tkb-collapse-btn');

  var activeSection = 'overview';
  var pendingDeepLink = null;
  var sharedBlogInfoLoading = false;
  var msgTimer = null;
  var observers = [];
  var labelBusy = false;
  var currentDetailLabel = '';
  var labelDetailSectionEl = null;
  var apiLabelsCache = null; // map[label] -> { label, count, latestPublished, url }

  var feedState = {
    posts: {
      path: '/feeds/posts/default', cbPrefix: 'tkbPostsCb', tbodyId: 'tkb-posts-tbody',
      searchId: 'tkb-posts-search', sizeId: 'tkb-posts-size', reloadId: 'tkb-posts-reload',
      prevId: 'tkb-posts-prev', nextId: 'tkb-posts-next', moreId: 'tkb-posts-more',
      pageId: 'tkb-posts-page', metaId: 'tkb-posts-meta', badgeId: 'tkb-nav-cnt-posts',
      items: [], total: 0, nextStart: 1, hasMore: true, loading: false, page: 1, pageSize: 20,
      colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem bài viết.'
    },
    pages: {
      path: '/feeds/pages/default', cbPrefix: 'tkbPagesCb', tbodyId: 'tkb-pages-tbody',
      searchId: 'tkb-pages-search', sizeId: 'tkb-pages-size', reloadId: 'tkb-pages-reload',
      prevId: 'tkb-pages-prev', nextId: 'tkb-pages-next', moreId: 'tkb-pages-more',
      pageId: 'tkb-pages-page', metaId: 'tkb-pages-meta', badgeId: 'tkb-nav-cnt-pages',
      items: [], total: 0, nextStart: 1, hasMore: true, loading: false, page: 1, pageSize: 20,
      colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem trang.'
    },
    comments: {
      path: '/feeds/comments/default', cbPrefix: 'tkbCommentsCb', tbodyId: 'tkb-comments-tbody',
      searchId: 'tkb-comments-search', sizeId: 'tkb-comments-size', reloadId: 'tkb-comments-reload',
      prevId: 'tkb-comments-prev', nextId: 'tkb-comments-next', moreId: 'tkb-comments-more',
      pageId: 'tkb-comments-page', metaId: 'tkb-comments-meta', badgeId: 'tkb-nav-cnt-comments',
      items: [], total: 0, nextStart: 1, hasMore: true, loading: false, page: 1, pageSize: 20,
      colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem bình luận.'
    }
  };

  var labelState = {
    tbodyId: 'tkb-labels-tbody',
    searchId: 'tkb-labels-search',
    sizeId: 'tkb-labels-size',
    reloadId: 'tkb-labels-reload',
    prevId: 'tkb-labels-prev',
    nextId: 'tkb-labels-next',
    moreId: 'tkb-labels-more',
    pageId: 'tkb-labels-page',
    metaId: 'tkb-labels-meta',
    badgeId: 'tkb-nav-cnt-labels',
    page: 1,
    pageSize: 20,
    colspan: 4,
    emptyText: 'Vui lòng đăng nhập Admin để xem nhãn.'
  };

  var blogMeta = {
    id: BLOG_ID, title: 'Thiết kế Blogspot', description: DEFAULT_BLOG_DESC,
    url: BLOG_BASE_URL + '/', locale: 'vi', published: '--', updated: ''
  };

  function isAuthorized() {
    if (window.tkbAdminAuth && typeof window.tkbAdminAuth.isAuthorized === 'function') {
      return Boolean(window.tkbAdminAuth.isAuthorized());
    }
    var uidText = (document.getElementById('tkb-adm-uid') || {}).textContent || '';
    return root.dataset.tkbAccess === 'authorized' || /UID:\s*\S+/i.test(uidText);
  }

  function requireAdmin(showFeedback) {
    if (window.tkbAdminAuth && typeof window.tkbAdminAuth.requireAdmin === 'function') {
      var ok = Boolean(window.tkbAdminAuth.requireAdmin());
      if (!ok && showFeedback) {
        setMsg('error', 'Phiên quản trị chưa sẵn sàng hoặc hết hạn. Vui lòng kiểm tra đăng nhập.');
      }
      return ok;
    }
    var okFallback = isAuthorized();
    if (!okFallback && showFeedback) {
      setMsg('error', 'Vui lòng đăng nhập Admin trước khi thực hiện.');
    }
    return okFallback;
  }

  function decodeEntities(v) {
    var str = String(v == null ? '' : v);
    if (str.indexOf('&') === -1) return str;
    var ta = document.createElement('textarea');
    for (var i = 0; i < 5; i++) {
      var next = str
        .replace(/&amp;(?=(?:#\d+|#x[0-9a-f]+|[a-z0-9]+);)/gi, '&')
        .replace(/&#8599;|&#x2197;/gi, '\u2197')
        .replace(/&#215;|&#x00d7;/gi, '\u00d7')
        .replace(/&#8363;|&#x20ab;/gi, '\u20ab');
      ta.innerHTML = next;
      if (ta.value === str) break;
      str = ta.value;
    }
    return str
      .replace(/&#8599;|&#x2197;/gi, '\u2197')
      .replace(/&#215;|&#x00d7;/gi, '\u00d7')
      .replace(/&#8363;|&#x20ab;/gi, '\u20ab');
  }

  function esc(v) {
    return decodeEntities(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escXml(v) {
    return decodeEntities(v == null ? '' : String(v))
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function setTextClean(node, text) {
    if (node) node.textContent = decodeEntities(text).replace(/&amp;#8363;|&#8363;/gi, '\u20ab');
  }

  function fmtDate(val) {
    if (!val) return '';
    var d = new Date(val);
    return isNaN(d.getTime()) ? decodeEntities(val) : d.toLocaleString('vi-VN');
  }

  function extractFeedId(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/(?:post|page|comment)-(\d+)/i);
    if (m) return m[1];
    var p = s.split(/[^0-9]+/).filter(Boolean);
    return p.length ? p[p.length - 1] : s;
  }

  function getTotalResults(feed, fallbackLen) {
    var raw = feed && feed['openSearch$totalResults'] && feed['openSearch$totalResults'].$t;
    var n = parseInt(raw, 10);
    return isFinite(n) && n > 0 ? n : fallbackLen;
  }

  function sanitizeUrl(raw) {
    var s = decodeEntities(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (s.charAt(0) === '/') return BLOG_BASE_URL + s;
    return '';
  }

  function setMsg(type, text, autoHideMs) {
    clearTimeout(msgTimer);
    if (!elMsg) return;
    elMsg.className = 'tkb-msg ' + (type || 'info');
    elMsg.textContent = '';
    var span = document.createElement('span');
    setTextClean(span, text);
    elMsg.appendChild(span);
    elMsg.hidden = false;
    var ttl = typeof autoHideMs === 'number' ? autoHideMs : MSG_AUTO_HIDE_MS;
    if (ttl > 0) msgTimer = setTimeout(function () { elMsg.hidden = true; }, ttl);
  }

  function copyText(value) {
    var text = String(value || '');
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text)
        .then(function () { return true; })
        .catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) return true;
    } catch (e) {}
    return Boolean(window.prompt('Sao chép giá trị:', text));
  }

  /* Blog Settings (Pagination, Language, Description, Robots) */
  function loadBlogSettings() {
    var defaults = {
      pageSize: FEED_PAGE_SIZE,
      locale: blogMeta.locale || 'vi',
      description: blogMeta.description || DEFAULT_BLOG_DESC,
      robotsMeta: 'index, follow',
      robotsTxt: DEFAULT_ROBOTS_TXT
    };
    try {
      var raw = localStorage.getItem(BLOG_SETTINGS_KEY);
      if (!raw) return defaults;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaults;
      var ps = parseInt(parsed.pageSize, 10);
      return {
        pageSize: isFinite(ps) && ps >= 5 && ps <= 100 ? ps : defaults.pageSize,
        locale: String(parsed.locale || defaults.locale).trim() || 'vi',
        description: String(parsed.description != null ? parsed.description : defaults.description).trim(),
        robotsMeta: String(parsed.robotsMeta || defaults.robotsMeta).trim() || 'index, follow',
        robotsTxt: String(parsed.robotsTxt != null ? parsed.robotsTxt : defaults.robotsTxt)
      };
    } catch (e) {
      return defaults;
    }
  }

  function saveBlogSettings(settings) {
    var ps = parseInt(settings && settings.pageSize, 10);
    var clean = {
      pageSize: isFinite(ps) && ps >= 5 && ps <= 100 ? ps : 20,
      locale: String((settings && settings.locale) || 'vi').trim() || 'vi',
      description: String((settings && settings.description) != null ? settings.description : '').trim() || DEFAULT_BLOG_DESC,
      robotsMeta: String((settings && settings.robotsMeta) || 'index, follow').trim() || 'index, follow',
      robotsTxt: String((settings && settings.robotsTxt) != null ? settings.robotsTxt : DEFAULT_ROBOTS_TXT)
    };
    try { localStorage.setItem(BLOG_SETTINGS_KEY, JSON.stringify(clean)); } catch (e) {}
    return clean;
  }

  function applyBlogSettings(settings) {
    var s = settings || loadBlogSettings();
    FEED_PAGE_SIZE = s.pageSize;
    Object.keys(feedState).forEach(function (key) {
      feedState[key].pageSize = s.pageSize;
      var sizeSel = document.getElementById(feedState[key].sizeId);
      if (sizeSel) sizeSel.value = String(s.pageSize);
    });
    labelState.pageSize = s.pageSize;
    var lblSizeSel = document.getElementById(labelState.sizeId);
    if (lblSizeSel) lblSizeSel.value = String(s.pageSize);

    if (s.locale) blogMeta.locale = s.locale;
    if (s.description) blogMeta.description = s.description;
    renderBlogFields();
  }

  /* Vietnamese translation map */
  function loadLabelViMap() {
    try {
      var raw = localStorage.getItem(LABEL_VI_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) { return {}; }
  }

  function saveLabelViMap(map) {
    try { localStorage.setItem(LABEL_VI_KEY, JSON.stringify(map || {})); } catch (e) {}
  }

  function getLabelVi(label) {
    var key = decodeEntities(label || '').trim();
    if (!key) return '';
    return String(loadLabelViMap()[key] || '');
  }

  function setLabelVi(label, viText) {
    var key = decodeEntities(label || '').trim();
    if (!key) return;
    var map = loadLabelViMap();
    var clean = String(viText || '').trim();
    if (clean) map[key] = clean;
    else delete map[key];
    saveLabelViMap(map);
  }

  /* Persistent draft labels (so new labels survive reload & cache resets) */
  function loadDraftLabels() {
    try {
      var raw = localStorage.getItem(DRAFT_LABELS_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) { return {}; }
  }

  function saveDraftLabels(map) {
    try { localStorage.setItem(DRAFT_LABELS_KEY, JSON.stringify(map || {})); } catch (e) {}
  }

  function addDraftLabel(labelName) {
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return;
    var drafts = loadDraftLabels();
    drafts[clean] = {
      label: clean,
      count: 0,
      latestPublished: new Date().toISOString(),
      url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean),
      isDraft: true
    };
    saveDraftLabels(drafts);
  }

  function removeDraftLabel(labelName) {
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return;
    var drafts = loadDraftLabels();
    if (drafts[clean]) {
      delete drafts[clean];
      saveDraftLabels(drafts);
    }
  }

  /* Shared blog info */
  function readSharedBlogInfoFromStorage() {
    try {
      var raw = sessionStorage.getItem(SHARED_BLOG_INFO_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || Date.now() - parsed.ts > SHARED_BLOG_INFO_TTL) {
        sessionStorage.removeItem(SHARED_BLOG_INFO_KEY);
        return null;
      }
      return parsed.data || null;
    } catch (e) { return null; }
  }

  function writeSharedBlogInfoToStorage(data) {
    try { sessionStorage.setItem(SHARED_BLOG_INFO_KEY, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) {}
  }

  function applySharedBlogInfo(info) {
    if (!info || typeof info !== 'object') return;
    var rawDesc = String(info.description || '').trim();
    var metaDesc = document.querySelector('meta[name="description"]');
    var fallbackDesc = (metaDesc && metaDesc.getAttribute('content')) || DEFAULT_BLOG_DESC;
    var desc = rawDesc || (blogMeta.description && blogMeta.description !== DEFAULT_BLOG_DESC ? blogMeta.description : fallbackDesc);

    var savedSettings = null;
    try {
      var sRaw = localStorage.getItem(BLOG_SETTINGS_KEY);
      if (sRaw) savedSettings = JSON.parse(sRaw);
    } catch (e) {}

    blogMeta = {
      id: info.id || BLOG_ID,
      title: info.name || info.title || blogMeta.title,
      description: (savedSettings && savedSettings.description) ? savedSettings.description : desc,
      url: info.url || blogMeta.url,
      locale: (savedSettings && savedSettings.locale) ? savedSettings.locale : (info.locale || blogMeta.locale),
      published: info.published ? fmtDate(info.published) : blogMeta.published,
      updated: info.updated || blogMeta.updated
    };
    if (typeof info.postsTotal === 'number' && !feedState.posts.total) feedState.posts.total = info.postsTotal;
    if (typeof info.pagesTotal === 'number' && !feedState.pages.total) feedState.pages.total = info.pagesTotal;
    if (typeof info.commentsTotal === 'number' && !feedState.comments.total) feedState.comments.total = info.commentsTotal;
  }

  function fetchBlogInfoFallbackForAdmin() {
    if (!BLOGGER_API_KEY) return Promise.resolve(null);
    return fetch('https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) + '?key=' + encodeURIComponent(BLOGGER_API_KEY))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data) return null;
        var loc = data.locale || {};
        var info = {
          id: String(data.id || BLOG_ID),
          name: data.name || '',
          description: String(data.description || '').trim(),
          url: data.url || (BLOG_BASE_URL + '/'),
          locale: [loc.language, loc.country].filter(Boolean).join('-') || 'vi',
          published: data.published || '',
          updated: data.updated || '',
          postsTotal: data.posts ? data.posts.totalItems : 0,
          pagesTotal: data.pages ? data.pages.totalItems : 0
        };
        if (info.description) writeSharedBlogInfoToStorage(info);
        return info;
      }).catch(function () { return null; });
  }

  function loadSharedBlogInfoForAdmin(force) {
    if (!isAuthorized() || sharedBlogInfoLoading) return Promise.resolve(null);
    if (!force) {
      if (window.tkbBlogInfo && String(window.tkbBlogInfo.description || '').trim()) {
        applySharedBlogInfo(window.tkbBlogInfo);
        return Promise.resolve(window.tkbBlogInfo);
      }
      var cached = readSharedBlogInfoFromStorage();
      if (cached && String(cached.description || '').trim()) {
        applySharedBlogInfo(cached);
        return Promise.resolve(cached);
      }
    }
    sharedBlogInfoLoading = true;
    var req = typeof window.tkbGetBlogInfo === 'function'
      ? window.tkbGetBlogInfo(Boolean(force)).then(function (info) {
          return (info && String(info.description || '').trim()) ? info : fetchBlogInfoFallbackForAdmin();
        })
      : fetchBlogInfoFallbackForAdmin();
    return req.then(function (info) {
      if (info && isAuthorized()) applySharedBlogInfo(info);
      return info;
    }).finally(function () { sharedBlogInfoLoading = false; });
  }

  function renderBlogFields() {
    var countsText = (feedState.posts.total || feedState.posts.items.length) + ' bài viết / ' + (feedState.pages.total || feedState.pages.items.length) + ' trang';
    root.querySelectorAll('[data-blog-field="id"]').forEach(function (n) { setTextClean(n, blogMeta.id || BLOG_ID); });
    root.querySelectorAll('[data-blog-field="name"]').forEach(function (n) { setTextClean(n, blogMeta.title); });
    root.querySelectorAll('[data-blog-field="description"]').forEach(function (n) { setTextClean(n, blogMeta.description || DEFAULT_BLOG_DESC); });
    root.querySelectorAll('[data-blog-field="url"]').forEach(function (n) { setTextClean(n, blogMeta.url); });
    root.querySelectorAll('[data-blog-field="locale"]').forEach(function (n) { setTextClean(n, blogMeta.locale || 'vi'); });
    root.querySelectorAll('[data-blog-field="published"]').forEach(function (n) { setTextClean(n, blogMeta.published || '--'); });
    root.querySelectorAll('[data-blog-field="counts"]').forEach(function (n) { setTextClean(n, countsText); });
    if (blogMeta.updated) {
      root.querySelectorAll('[data-blog-field="updated"]').forEach(function (n) { setTextClean(n, fmtDate(blogMeta.updated)); });
    }
  }

  /* Blog Data Export (JSON & XML) + Settings Panel */
  function buildBlogExportPayload() {
    var labelsData = getPostLabelsData({ sort: true });
    var settings = loadBlogSettings();
    return {
      exportedAt: new Date().toISOString(),
      blogId: BLOG_ID,
      blogMeta: {
        id: blogMeta.id,
        title: blogMeta.title,
        description: blogMeta.description,
        url: blogMeta.url,
        locale: blogMeta.locale,
        published: blogMeta.published,
        updated: blogMeta.updated
      },
      settings: settings,
      totals: {
        posts: feedState.posts.total || feedState.posts.items.length,
        pages: feedState.pages.total || feedState.pages.items.length,
        comments: feedState.comments.total || feedState.comments.items.length,
        labels: labelsData.counts.length
      },
      feeds: {
        posts: feedState.posts.items.slice(),
        pages: feedState.pages.items.slice(),
        comments: feedState.comments.items.slice()
      },
      labels: labelsData.counts,
      labelTranslationsVi: loadLabelViMap()
    };
  }

  function buildBlogExportXml(payload) {
    var p = payload || buildBlogExportPayload();
    var lines = [];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<blogExport exportedAt="' + escXml(p.exportedAt) + '" blogId="' + escXml(p.blogId) + '">');

    lines.push('  <blogMeta>');
    lines.push('    <id>' + escXml(p.blogMeta.id) + '</id>');
    lines.push('    <title>' + escXml(p.blogMeta.title) + '</title>');
    lines.push('    <description>' + escXml(p.blogMeta.description) + '</description>');
    lines.push('    <url>' + escXml(p.blogMeta.url) + '</url>');
    lines.push('    <locale>' + escXml(p.blogMeta.locale) + '</locale>');
    lines.push('    <published>' + escXml(p.blogMeta.published) + '</published>');
    lines.push('    <updated>' + escXml(p.blogMeta.updated) + '</updated>');
    lines.push('  </blogMeta>');

    lines.push('  <settings>');
    lines.push('    <pageSize>' + escXml(p.settings.pageSize) + '</pageSize>');
    lines.push('    <locale>' + escXml(p.settings.locale) + '</locale>');
    lines.push('    <description>' + escXml(p.settings.description) + '</description>');
    lines.push('    <robotsMeta>' + escXml(p.settings.robotsMeta) + '</robotsMeta>');
    lines.push('    <robotsTxt>' + escXml(p.settings.robotsTxt) + '</robotsTxt>');
    lines.push('  </settings>');

    lines.push('  <totals>');
    lines.push('    <posts>' + escXml(p.totals.posts) + '</posts>');
    lines.push('    <pages>' + escXml(p.totals.pages) + '</pages>');
    lines.push('    <comments>' + escXml(p.totals.comments) + '</comments>');
    lines.push('    <labels>' + escXml(p.totals.labels) + '</labels>');
    lines.push('  </totals>');

    lines.push('  <labels>');
    (p.labels || []).forEach(function (lbl) {
      var vi = (p.labelTranslationsVi && p.labelTranslationsVi[lbl.label]) || '';
      lines.push('    <label count="' + escXml(lbl.count) + '" draft="' + (lbl.isDraft ? 'true' : 'false') + '">');
      lines.push('      <name>' + escXml(lbl.label) + '</name>');
      lines.push('      <vi>' + escXml(vi) + '</vi>');
      lines.push('      <url>' + escXml(lbl.url) + '</url>');
      lines.push('      <latestPublished>' + escXml(lbl.latestPublished || '') + '</latestPublished>');
      lines.push('    </label>');
    });
    lines.push('  </labels>');

    lines.push('  <posts>');
    (p.feeds.posts || []).forEach(function (it) {
      lines.push('    <post id="' + escXml(it.id) + '">');
      lines.push('      <title>' + escXml(it.title) + '</title>');
      lines.push('      <author>' + escXml(it.author) + '</author>');
      lines.push('      <url>' + escXml(it.url) + '</url>');
      lines.push('      <published>' + escXml(it.published) + '</published>');
      lines.push('      <thumb>' + escXml(it.thumb || '') + '</thumb>');
      lines.push('      <summary>' + escXml(it.summary || '') + '</summary>');
      lines.push('      <categories>');
      (it.labels || []).forEach(function (c) {
        lines.push('        <category>' + escXml(c) + '</category>');
      });
      lines.push('      </categories>');
      lines.push('    </post>');
    });
    lines.push('  </posts>');

    lines.push('  <pages>');
    (p.feeds.pages || []).forEach(function (it) {
      lines.push('    <page id="' + escXml(it.id) + '">');
      lines.push('      <title>' + escXml(it.title) + '</title>');
      lines.push('      <url>' + escXml(it.url) + '</url>');
      lines.push('      <published>' + escXml(it.published) + '</published>');
      lines.push('      <summary>' + escXml(it.summary || '') + '</summary>');
      lines.push('    </page>');
    });
    lines.push('  </pages>');

    lines.push('  <comments>');
    (p.feeds.comments || []).forEach(function (it) {
      lines.push('    <comment id="' + escXml(it.id) + '">');
      lines.push('      <author>' + escXml(it.author) + '</author>');
      lines.push('      <url>' + escXml(it.url) + '</url>');
      lines.push('      <published>' + escXml(it.published) + '</published>');
      lines.push('      <summary>' + escXml(it.summary || '') + '</summary>');
      lines.push('    </comment>');
    });
    lines.push('  </comments>');

    lines.push('</blogExport>');
    return lines.join('\n');
  }

  function triggerFileDownload(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function downloadBlogDataJson() {
    if (!requireAdmin(true)) return;
    var payload = buildBlogExportPayload();
    var stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      'tkb-blog-data-' + BLOG_ID + '-' + stamp + '.json',
      'application/json;charset=utf-8'
    );
    setMsg('success', 'Đã tải file dữ liệu blog (.json).');
  }

  function downloadBlogDataXml() {
    if (!requireAdmin(true)) return;
    var payload = buildBlogExportPayload();
    var stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      buildBlogExportXml(payload),
      'tkb-blog-data-' + BLOG_ID + '-' + stamp + '.xml',
      'application/xml;charset=utf-8'
    );
    setMsg('success', 'Đã tải file dữ liệu blog (.xml).');
  }

  function injectBlogActionBar() {
    var sec = sections.blog;
    if (!sec) return;
    var card = sec.querySelector('.tkb-card') || sec;

    if (!document.getElementById('tkb-blog-action-bar')) {
      var bar = document.createElement('div');
      bar.id = 'tkb-blog-action-bar';
      bar.className = 'tkb-filters';
      bar.style.cssText = 'margin-bottom:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
      bar.innerHTML =
        '<button type="button" id="tkb-blog-reload-btn" class="tkb-btn tkb-btn-sm">Tải lại thông tin</button>' +
        '<button type="button" id="tkb-blog-load-feeds-btn" class="tkb-btn tkb-btn-sm">Tải đủ feed</button>' +
        '<button type="button" id="tkb-blog-download-btn" class="tkb-btn tkb-btn-primary tkb-btn-sm">Tải JSON (.json)</button>' +
        '<button type="button" id="tkb-blog-download-xml-btn" class="tkb-btn tkb-btn-primary tkb-btn-sm">Tải XML (.xml)</button>';

      card.insertBefore(bar, card.firstChild);

      var reloadBtn = document.getElementById('tkb-blog-reload-btn');
      var loadFeedsBtn = document.getElementById('tkb-blog-load-feeds-btn');
      var downloadBtn = document.getElementById('tkb-blog-download-btn');
      var downloadXmlBtn = document.getElementById('tkb-blog-download-xml-btn');

      if (reloadBtn) {
        reloadBtn.addEventListener('click', function () {
          if (!requireAdmin(true)) return;
          reloadBtn.disabled = true;
          reloadBtn.textContent = 'Đang tải...';
          loadSharedBlogInfoForAdmin(true).then(function () {
            if (isAuthorized()) renderBlogFields();
            setMsg('success', 'Đã cập nhật thông tin blog.');
          }).finally(function () {
            reloadBtn.disabled = false;
            reloadBtn.textContent = 'Tải lại thông tin';
          });
        });
      }

      if (loadFeedsBtn) {
        loadFeedsBtn.addEventListener('click', function () {
          if (!requireAdmin(true)) return;
          loadFeedsBtn.disabled = true;
          loadFeedsBtn.textContent = 'Đang tải feed...';
          Promise.all([
            fetchFeedBatch('posts', true),
            fetchFeedBatch('pages', true),
            fetchFeedBatch('comments', true)
          ]).then(function () {
            renderBlogFields();
            setMsg('success', 'Đã tải xong dữ liệu bài viết, trang và bình luận.');
          }).finally(function () {
            loadFeedsBtn.disabled = false;
            loadFeedsBtn.textContent = 'Tải đủ feed';
          });
        });
      }

      if (downloadBtn) {
        downloadBtn.addEventListener('click', function () {
          downloadBlogDataJson();
        });
      }
      if (downloadXmlBtn) {
        downloadXmlBtn.addEventListener('click', function () {
          downloadBlogDataXml();
        });
      }
    }

    if (!document.getElementById('tkb-blog-settings-card')) {
      var s = loadBlogSettings();
      var settingsCard = document.createElement('div');
      settingsCard.id = 'tkb-blog-settings-card';
      settingsCard.className = 'tkb-card';
      settingsCard.style.cssText = 'margin-top:14px;';
      settingsCard.innerHTML =
        '<h3 style="margin:0 0 12px;font-size:16px;">Cài đặt blog</h3>' +
        '<form id="tkb-blog-settings-form" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Phân trang mặc định (mục / trang)</span>' +
              '<select id="tkb-set-pagesize">' +
                '<option value="10">10</option>' +
                '<option value="20">20</option>' +
                '<option value="30">30</option>' +
                '<option value="50">50</option>' +
                '<option value="100">100</option>' +
              '</select>' +
            '</label>' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Ngôn ngữ (Locale)</span>' +
              '<select id="tkb-set-locale">' +
                '<option value="vi">Tiếng Việt (vi)</option>' +
                '<option value="vi-VN">Tiếng Việt - VN (vi-VN)</option>' +
                '<option value="en">English (en)</option>' +
                '<option value="en-US">English - US (en-US)</option>' +
              '</select>' +
            '</label>' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Meta Robots</span>' +
              '<select id="tkb-set-robots-meta">' +
                '<option value="index, follow">index, follow</option>' +
                '<option value="noindex, follow">noindex, follow</option>' +
                '<option value="index, nofollow">index, nofollow</option>' +
                '<option value="noindex, nofollow">noindex, nofollow</option>' +
              '</select>' +
            '</label>' +
          '</div>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
            '<span>Mô tả blog (Meta Description)</span>' +
            '<textarea id="tkb-set-desc" rows="2" placeholder="Nhập mô tả blog..." style="resize:vertical;"></textarea>' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
            '<span>Robots.txt tùy chỉnh</span>' +
            '<textarea id="tkb-set-robots-txt" rows="4" style="font-family:monospace;font-size:12px;resize:vertical;"></textarea>' +
          '</label>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
            '<button type="submit" class="tkb-btn tkb-btn-primary tkb-btn-sm">Lưu cài đặt</button>' +
            '<button type="button" id="tkb-set-reset-btn" class="tkb-btn tkb-btn-sm">Khôi phục mặc định</button>' +
          '</div>' +
        '</form>';
      sec.appendChild(settingsCard);

      var fillForm = function (cfg) {
        var psEl = document.getElementById('tkb-set-pagesize');
        var locEl = document.getElementById('tkb-set-locale');
        var rmEl = document.getElementById('tkb-set-robots-meta');
        var descEl = document.getElementById('tkb-set-desc');
        var rtEl = document.getElementById('tkb-set-robots-txt');
        if (psEl) psEl.value = String(cfg.pageSize || 20);
        if (locEl) locEl.value = cfg.locale || 'vi';
        if (rmEl) rmEl.value = cfg.robotsMeta || 'index, follow';
        if (descEl) descEl.value = cfg.description || DEFAULT_BLOG_DESC;
        if (rtEl) rtEl.value = cfg.robotsTxt || DEFAULT_ROBOTS_TXT;
      };
      fillForm(s);

      var form = document.getElementById('tkb-blog-settings-form');
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          if (!requireAdmin(true)) return;
          var saved = saveBlogSettings({
            pageSize: (document.getElementById('tkb-set-pagesize') || {}).value,
            locale: (document.getElementById('tkb-set-locale') || {}).value,
            robotsMeta: (document.getElementById('tkb-set-robots-meta') || {}).value,
            description: (document.getElementById('tkb-set-desc') || {}).value,
            robotsTxt: (document.getElementById('tkb-set-robots-txt') || {}).value
          });
          applyBlogSettings(saved);
          setMsg('success', 'Đã lưu cài đặt blog (phân trang, ngôn ngữ, mô tả, robots).');
        });
      }

      var resetBtn = document.getElementById('tkb-set-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          if (!requireAdmin(true)) return;
          try { localStorage.removeItem(BLOG_SETTINGS_KEY); } catch (e) {}
          var defaults = loadBlogSettings();
          fillForm(defaults);
          applyBlogSettings(defaults);
          setMsg('info', 'Đã khôi phục cài đặt blog mặc định.');
        });
      }
    }
  }

  function clearProtectedBlogData() {
    apiLabelsCache = null;
    Object.keys(feedState).forEach(function (key) {
      var st = feedState[key];
      st.items = []; st.total = 0; st.nextStart = 1; st.hasMore = false; st.loading = false; st.page = 1;
      setTextClean(document.getElementById(st.badgeId), 0);
      var tb = document.getElementById(st.tbodyId);
      if (tb) tb.innerHTML = '<tr><td colspan="' + st.colspan + '">' + esc(st.emptyText) + '</td></tr>';
      setTextClean(document.getElementById(st.metaId), '0 mục');
      setTextClean(document.getElementById(st.pageId), 'Trang 1 / 1');
      ['prevId', 'nextId', 'moreId'].forEach(function (k) {
        var b = document.getElementById(st[k]);
        if (b) b.disabled = true;
      });
    });
    labelState.page = 1;
    setTextClean(document.getElementById(labelState.badgeId), 0);
    var ltb = document.getElementById(labelState.tbodyId);
    if (ltb) ltb.innerHTML = '<tr><td colspan="' + labelState.colspan + '">' + esc(labelState.emptyText) + '</td></tr>';
    setTextClean(document.getElementById(labelState.metaId), '0 nhãn');
    setTextClean(document.getElementById(labelState.pageId), 'Trang 1 / 1');
    ['prevId', 'nextId', 'moreId'].forEach(function (k) {
      var b = document.getElementById(labelState[k]);
      if (b) b.disabled = true;
    });
    if (elPostLabel) elPostLabel.innerHTML = '<option value="">Tất cả nhãn</option>';
    blogMeta = {
      id: BLOG_ID, title: 'Thiết kế Blogspot', description: DEFAULT_BLOG_DESC,
      url: BLOG_BASE_URL + '/', locale: 'vi', published: '--', updated: ''
    };
    renderBlogFields();
    document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
  }

  function syncBlogInfoUI() {
    if (!isAuthorized()) {
      clearProtectedBlogData();
      return;
    }
    var cached = readSharedBlogInfoFromStorage();
    if (cached) applySharedBlogInfo(cached);
    renderBlogFields();
    if ((!cached || !String(cached.description || '').trim()) && !sharedBlogInfoLoading) {
      loadSharedBlogInfoForAdmin(false).then(function (info) {
        if (info && isAuthorized()) {
          renderBlogFields();
          document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
        }
      });
    }
  }

  /* Labels aggregation (Feed + Blogger API v3 + Persistent Drafts) */
  function getPostLabelsData(options) {
    var opts = options || {};
    var map = Object.create(null);
    var items = (feedState.posts && feedState.posts.items) || [];

    items.forEach(function (it) {
      var seen = Object.create(null);
      (it.labels || []).forEach(function (lbl) {
        var clean = decodeEntities(lbl || '').trim();
        if (!clean || seen[clean]) return;
        seen[clean] = true;
        if (!map[clean]) {
          map[clean] = {
            label: clean,
            count: 0,
            latestPublished: it.published || '',
            url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean),
            isDraft: false
          };
        }
        map[clean].count += 1;
        if (it.published && (!map[clean].latestPublished || it.published > map[clean].latestPublished)) {
          map[clean].latestPublished = it.published;
        }
      });
    });

    if (apiLabelsCache && typeof apiLabelsCache === 'object') {
      Object.keys(apiLabelsCache).forEach(function (k) {
        if (!map[k]) map[k] = Object.assign({ isDraft: false }, apiLabelsCache[k]);
      });
    }

    var drafts = loadDraftLabels();
    Object.keys(drafts).forEach(function (k) {
      if (!map[k]) {
        map[k] = Object.assign({ isDraft: true, count: 0 }, drafts[k]);
      } else if (map[k].count > 0) {
        removeDraftLabel(k);
      }
    });

    var list = Object.keys(map).map(function (k) { return map[k]; });
    if (opts.sort !== false) {
      list.sort(function (a, b) { return a.label.localeCompare(b.label, 'vi'); });
    }

    return {
      labels: list.map(function (x) { return x.label; }),
      counts: list,
      loadedPosts: items.length,
      totalPosts: feedState.posts.total || items.length,
      hasMore: Boolean(feedState.posts.hasMore)
    };
  }

  function collectPostLabels() {
    var data = getPostLabelsData({ sort: true });
    if (elPostLabel) {
      var cur = elPostLabel.value;
      elPostLabel.innerHTML = '<option value="">Tất cả nhãn</option>' + data.labels
        .map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; })
        .join('');
      if (cur && data.labels.indexOf(cur) !== -1) elPostLabel.value = cur;
    }
  }

  function fetchLabelsViaBloggerApi() {
    if (!BLOGGER_API_KEY) return Promise.resolve(null);
    var map = Object.create(null);
    function fetchPage(pageToken) {
      var url = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) +
        '/posts?key=' + encodeURIComponent(BLOGGER_API_KEY) +
        '&maxResults=500&fields=nextPageToken,items(id,published,labels)';
      if (pageToken) url += '&pageToken=' + encodeURIComponent(pageToken);
      return fetch(url).then(function (r) {
        if (!r.ok) return null;
        return r.json();
      }).then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        data.items.forEach(function (post) {
          var seen = Object.create(null);
          (post.labels || []).forEach(function (lbl) {
            var clean = decodeEntities(lbl || '').trim();
            if (!clean || seen[clean]) return;
            seen[clean] = true;
            if (!map[clean]) {
              map[clean] = {
                label: clean,
                count: 0,
                latestPublished: post.published || '',
                url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean),
                isDraft: false
              };
            }
            map[clean].count += 1;
            if (post.published && (!map[clean].latestPublished || post.published > map[clean].latestPublished)) {
              map[clean].latestPublished = post.published;
            }
          });
        });
        if (data.nextPageToken) return fetchPage(data.nextPageToken);
      }).catch(function () {});
    }
    return fetchPage('').then(function () {
      var keys = Object.keys(map);
      if (keys.length) {
        apiLabelsCache = map;
        collectPostLabels();
        renderLabelsPage();
      }
      return map;
    });
  }

  function loadAllPostLabels(forceReload) {
    if (!requireAdmin(true)) return Promise.resolve(getPostLabelsData());
    var start = forceReload
      ? fetchFeedBatch('posts', true)
      : ensureFeedLoaded('posts', false);

    return start.then(function step() {
      if (!isAuthorized()) return getPostLabelsData();
      if (!feedState.posts.hasMore) return getPostLabelsData();
      return fetchFeedBatch('posts', false).then(step);
    }).then(function (data) {
      if (!data.counts.length) {
        return fetchLabelsViaBloggerApi().then(function () { return getPostLabelsData(); });
      }
      return data;
    });
  }

  /* Blogger API v3 write helpers */
  var cachedBloggerToken = '';
  var cachedBloggerTokenExp = 0;
  var BLOGGER_TOKEN_CACHE_KEY = 'tkb_blogger_oauth_token_' + BLOG_ID;

  function readCachedBloggerToken() {
    var now = Date.now();
    if (cachedBloggerToken && now < cachedBloggerTokenExp - 30000) return cachedBloggerToken;
    try {
      var raw = sessionStorage.getItem(BLOGGER_TOKEN_CACHE_KEY);
      if (!raw) return '';
      var parsed = JSON.parse(raw);
      if (parsed && parsed.token && parsed.exp && now < parsed.exp - 30000) {
        cachedBloggerToken = parsed.token;
        cachedBloggerTokenExp = parsed.exp;
        return parsed.token;
      }
      sessionStorage.removeItem(BLOGGER_TOKEN_CACHE_KEY);
    } catch (e) {}
    return '';
  }

  function writeCachedBloggerToken(token, expiresInSec) {
    if (!token) return;
    var ttlMs = (Number(expiresInSec) > 0 ? Number(expiresInSec) : 3300) * 1000;
    cachedBloggerToken = token;
    cachedBloggerTokenExp = Date.now() + ttlMs;
    try {
      sessionStorage.setItem(BLOGGER_TOKEN_CACHE_KEY, JSON.stringify({
        token: token,
        exp: cachedBloggerTokenExp
      }));
    } catch (e) {}
  }

  function clearCachedBloggerToken() {
    cachedBloggerToken = '';
    cachedBloggerTokenExp = 0;
    try { sessionStorage.removeItem(BLOGGER_TOKEN_CACHE_KEY); } catch (e) {}
  }

  function getBloggerTokenForWrite(forceInteractive) {
    if (!forceInteractive) {
      var existing = readCachedBloggerToken();
      if (existing) return Promise.resolve(existing);
    }
    if (!window.tkbAdminAuth || typeof window.tkbAdminAuth.getBloggerToken !== 'function') {
      return Promise.reject(new Error('Chưa tích hợp getBloggerToken() trong tkbAdminAuth. Kiểm tra lại script Auth.'));
    }
    var req;
    try {
      req = window.tkbAdminAuth.getBloggerToken({ interactive: false, silent: true, prompt: 'none' });
    } catch (e) {
      req = null;
    }
    return Promise.resolve(req).then(function (res) {
      var token = typeof res === 'string' ? res : (res && res.access_token) || '';
      var expIn = (res && res.expires_in) || 3300;
      if (token) {
        writeCachedBloggerToken(token, expIn);
        return token;
      }
      if (forceInteractive) {
        return Promise.resolve(window.tkbAdminAuth.getBloggerToken({ interactive: true })).then(function (res2) {
          var t2 = typeof res2 === 'string' ? res2 : (res2 && res2.access_token) || '';
          var e2 = (res2 && res2.expires_in) || 3300;
          if (!t2) throw new Error('Không lấy được OAuth token Blogger.');
          writeCachedBloggerToken(t2, e2);
          return t2;
        });
      }
      return '';
    }).catch(function () {
      return '';
    });
  }

  function bloggerUpdatePostLabels(postId, token, transformFn) {
    var cleanId = extractFeedId(postId);
    if (!cleanId) return Promise.reject(new Error('Thiếu ID bài viết.'));
    var endpoint = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) + '/posts/' + encodeURIComponent(cleanId);

    return fetch(endpoint, {
      headers: { Authorization: 'Bearer ' + token }
    }).then(function (res) {
      if (!res.ok) throw new Error('Không đọc được bài ' + cleanId + ' (HTTP ' + res.status + ').');
      return res.json();
    }).then(function (post) {
      var currentLabels = Array.isArray(post.labels) ? post.labels.slice() : [];
      var nextLabels = transformFn(currentLabels);
      return fetch(endpoint, {
        method: 'PUT',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: post.id,
          blog: post.blog,
          title: post.title,
          content: post.content,
          labels: nextLabels
        })
      }).then(function (putRes) {
        if (!putRes.ok) {
          if (putRes.status === 401) clearCachedBloggerToken();
          throw new Error('Không cập nhật được bài ' + cleanId + ' (HTTP ' + putRes.status + ').');
        }
        return putRes.json();
      });
    });
  }

  function createLabel(labelName, viName) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return Promise.reject(new Error('Vui lòng nhập tên nhãn.'));
    addDraftLabel(clean);
    if (viName) setLabelVi(clean, String(viName).trim());
    labelState.page = 1;
    collectPostLabels();
    renderLabelsPage();
    document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
    return Promise.resolve({
      label: clean,
      count: 0,
      isDraft: true,
      url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean)
    });
  }

  function addLabelToPost(postId, labelName) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var cleanLabel = String(labelName || '').trim();
    var cleanId = extractFeedId(postId);
    if (!cleanId || !cleanLabel) return Promise.reject(new Error('Vui lòng nhập đủ ID bài viết và tên nhãn.'));

    return getBloggerTokenForWrite(true).then(function (token) {
      if (!token) throw new Error('Không lấy được OAuth token Blogger.');
      return bloggerUpdatePostLabels(cleanId, token, function (labels) {
        if (labels.indexOf(cleanLabel) === -1) labels.push(cleanLabel);
        return labels;
      });
    }).then(function (updated) {
      var local = feedState.posts.items.find(function (it) { return it.id === cleanId; });
      if (local && Array.isArray(updated.labels)) local.labels = updated.labels.slice();
      removeDraftLabel(cleanLabel);
      apiLabelsCache = null;
      collectPostLabels();
      renderLabelsPage();
      renderFeedPage('posts');
      document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
      return updated;
    });
  }

  function fetchAllPostsForLabelBatch(token) {
    var headers = token ? { Authorization: 'Bearer ' + token } : {};
    var posts = [];
    function page(pageToken) {
      var url = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) +
        '/posts?maxResults=500&fields=nextPageToken,items(id,title,published,labels)';
      if (!token) url += '&key=' + encodeURIComponent(BLOGGER_API_KEY);
      if (pageToken) url += '&pageToken=' + encodeURIComponent(pageToken);
      return fetch(url, { headers: headers }).then(function (r) {
        if (!r.ok) throw new Error('Không tải được danh sách bài viết (HTTP ' + r.status + ').');
        return r.json();
      }).then(function (data) {
        if (data && Array.isArray(data.items)) {
          data.items.forEach(function (p) {
            posts.push({
              id: String(p.id),
              title: decodeEntities(p.title || ''),
              published: p.published || '',
              labels: Array.isArray(p.labels) ? p.labels.slice() : []
            });
          });
        }
        if (data && data.nextPageToken) return page(data.nextPageToken);
        return posts;
      });
    }
    return page('');
  }

  function confirmDeleteLabelOnce(labelName) {
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return false;
    return Boolean(window.confirm('Xác nhận xóa nhãn "' + clean + '" khỏi các bài viết?'));
  }

  function batchUpdateLabel(oldLabel, newLabel) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var targetOld = String(oldLabel || '').trim();
    var targetNew = typeof newLabel === 'string' ? newLabel.trim() : null;
    if (!targetOld) return Promise.reject(new Error('Thiếu tên nhãn cần xử lý.'));
    if (targetNew !== null && !targetNew) return Promise.reject(new Error('Tên nhãn mới không được để trống.'));

    var drafts = loadDraftLabels();
    var liveMatch = (feedState.posts.items || []).some(function (p) {
      return Array.isArray(p.labels) && p.labels.indexOf(targetOld) !== -1;
    });
    if (drafts[targetOld] && !liveMatch) {
      if (targetNew === null) {
        if (!confirmDeleteLabelOnce(targetOld)) {
          return Promise.resolve({ count: 0, affected: [], cancelled: true });
        }
        removeDraftLabel(targetOld);
      } else {
        removeDraftLabel(targetOld);
        addDraftLabel(targetNew);
      }
      collectPostLabels();
      renderLabelsPage();
      document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
      return Promise.resolve({ count: 0, affected: [], draftOnly: true });
    }

    if (targetNew === null && !confirmDeleteLabelOnce(targetOld)) {
      setMsg('info', 'Đã hủy xóa nhãn "' + targetOld + '".');
      return Promise.resolve({ count: 0, affected: [], cancelled: true });
    }
    setMsg('info', targetNew === null ? 'Đang xử lý xóa nhãn...' : 'Đang lấy OAuth token & quét toàn bộ bài viết...', 0);
    return getBloggerTokenForWrite(targetNew !== null).then(function (token) {
      if (!token && targetNew === null) {
        var localAffected = (feedState.posts.items || []).filter(function (p) {
          return Array.isArray(p.labels) && p.labels.indexOf(targetOld) !== -1;
        });
        localAffected.forEach(function (p) {
          p.labels = (p.labels || []).filter(function (lbl) {
            var rawLbl = String(lbl || '');
            var decLbl = decodeEntities(rawLbl).trim();
            return !(rawLbl === targetOld || decLbl === targetOld || rawLbl.trim() === targetOld);
          });
        });
        removeDraftLabel(targetOld);
        if (apiLabelsCache && apiLabelsCache[targetOld]) delete apiLabelsCache[targetOld];
        collectPostLabels();
        renderLabelsPage();
        renderFeedPage('posts');
        document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
        return { count: localAffected.length, affected: localAffected, localOnly: true };
      }
      return fetchAllPostsForLabelBatch(token).then(function (allPosts) {
        var affected = allPosts.filter(function (p) {
          return Array.isArray(p.labels) && p.labels.indexOf(targetOld) !== -1;
        });
        if (!affected.length) {
          if (targetNew === null) removeDraftLabel(targetOld);
          setMsg('info', 'Không tìm thấy bài viết nào gắn nhãn "' + targetOld + '".');
          return { count: 0, affected: [] };
        }
        var doneCount = 0;
        var chain = Promise.resolve();
        affected.forEach(function (postItem) {
          chain = chain.then(function () {
            setMsg('info', (targetNew !== null ? 'Đang đổi nhãn ' : 'Đang xóa nhãn ') + '(' + (doneCount + 1) + '/' + affected.length + ')...', 0);
            return bloggerUpdatePostLabels(postItem.id, token, function (labels) {
              var out = [];
              var seen = Object.create(null);
              labels.forEach(function (lbl) {
                var rawLbl = String(lbl || '');
                var decLbl = decodeEntities(rawLbl).trim();
                var isMatch = (rawLbl === targetOld) || (decLbl === targetOld) || (rawLbl.trim() === targetOld);
                var mapped = isMatch ? targetNew : rawLbl;
                if (mapped && !seen[mapped]) {
                  seen[mapped] = true;
                  out.push(mapped);
                }
              });
              return out;
            }).then(function (updated) {
              var local = feedState.posts.items.find(function (it) { return it.id === postItem.id; });
              if (local && Array.isArray(updated.labels)) local.labels = updated.labels.slice();
              doneCount++;
            });
          });
        });
        return chain.then(function () {
          removeDraftLabel(targetOld);
          apiLabelsCache = null;
          return fetchLabelsViaBloggerApi().then(function () {
            collectPostLabels();
            renderLabelsPage();
            renderFeedPage('posts');
            document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
            return { count: doneCount, affected: affected };
          });
        });
      });
    });
  }

  function showInlineLabelActionBar(mode, labelName) {
    var sec = sections.labels;
    if (!sec) return;
    var card = sec.querySelector('.tkb-card');
    if (!card) return;
    var bar = document.getElementById('tkb-label-inline-action');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'tkb-label-inline-action';
      bar.className = 'tkb-filters';
      bar.style.cssText = 'margin-bottom:10px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;align-items:center;gap:8px;flex-wrap:wrap;';
      var quickBar = document.getElementById('tkb-label-write-bar');
      if (quickBar && quickBar.parentNode === card) {
        quickBar.insertAdjacentElement('afterend', bar);
      } else {
        card.insertBefore(bar, card.firstChild);
      }
    }
    var clean = decodeEntities(labelName || '').trim();
    if (mode === 'edit') {
      bar.innerHTML =
        '<span style="font-size:13px;font-weight:600;">Việt hóa "' + esc(clean) + '":</span>' +
        '<input id="tkb-inline-vi-input" type="text" value="' + esc(getLabelVi(clean)) + '" placeholder="Việt hóa (tùy chọn)..." style="min-width:200px;" />' +
        '<button type="button" id="tkb-inline-vi-confirm" class="tkb-btn tkb-btn-primary tkb-btn-sm">Lưu Việt hóa</button>' +
        '<button type="button" id="tkb-inline-cancel" class="tkb-btn tkb-btn-sm">Hủy</button>';
      bar.hidden = false;
      bar.querySelector('#tkb-inline-cancel').onclick = function () { bar.hidden = true; };
      bar.querySelector('#tkb-inline-vi-confirm').onclick = function () {
        var viVal = (bar.querySelector('#tkb-inline-vi-input').value || '').trim();
        setLabelVi(clean, viVal);
        renderLabelsPage();
        bar.hidden = true;
        setMsg('success', viVal ? 'Đã cập nhật Việt hóa cho "' + clean + '".' : 'Đã xóa Việt hóa của "' + clean + '".');
      };
    } else if (mode === 'delete') {
      bar.innerHTML =
        '<span style="font-size:13px;font-weight:600;color:#b91c1c;">Xóa nhãn "' + esc(clean) + '" khỏi toàn bộ bài viết?</span>' +
        '<label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;"><input id="tkb-inline-keep-vi" type="checkbox" checked /> Giữ Việt hóa</label>' +
        '<div style="display:grid;grid-template-columns:repeat(2,minmax(110px,1fr));gap:8px;">' +
          '<button type="button" id="tkb-inline-delete-confirm" class="tkb-btn tkb-btn-danger tkb-btn-sm" style="width:100%;min-height:34px;display:inline-flex;align-items:center;justify-content:center;">Xác nhận xóa</button>' +
          '<button type="button" id="tkb-inline-cancel" class="tkb-btn tkb-btn-sm" style="width:100%;min-height:34px;display:inline-flex;align-items:center;justify-content:center;">Hủy</button>' +
        '</div>';
      bar.hidden = false;
      bar.querySelector('#tkb-inline-cancel').onclick = function () { bar.hidden = true; };
      bar.querySelector('#tkb-inline-delete-confirm').onclick = function () {
        if (labelBusy) return;
        var keepVi = Boolean(bar.querySelector('#tkb-inline-keep-vi').checked);
        labelBusy = true;
        batchUpdateLabel(clean, null).then(function (res) {
          if (!keepVi) setLabelVi(clean, '');
          renderLabelsPage();
          bar.hidden = true;
          setMsg('success', res.draftOnly
            ? 'Đã xóa nhãn nháp "' + clean + '".'
            : 'Đã xóa nhãn "' + clean + '" khỏi ' + res.count + ' bài viết.');
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Xóa nhãn thất bại.');
        }).finally(function () { labelBusy = false; });
      };
    }
  }

  /* Modal Form CRUD for Labels */
  function ensureLabelModal() {
    var modal = document.getElementById('tkb-label-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'tkb-label-modal';
    modal.className = 'tkb-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.55);padding:16px;';
    modal.innerHTML =
      '<div class="tkb-modal-card" style="background:#fff;border-radius:12px;max-width:520px;width:100%;padding:20px;box-shadow:0 20px 50px rgba(15,23,42,.25);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">' +
          '<h3 id="tkb-lbl-modal-title" style="margin:0;font-size:17px;">Quản lý nhãn</h3>' +
          '<button type="button" id="tkb-lbl-modal-close" class="tkb-btn tkb-btn-sm" aria-label="Đóng">✕</button>' +
        '</div>' +
        '<form id="tkb-lbl-modal-form" style="display:flex;flex-direction:column;gap:12px;">' +
          '<div id="tkb-lbl-modal-view" style="display:none;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:13px;line-height:1.6;"></div>' +
          '<div id="tkb-lbl-modal-add-fields" style="display:none;flex-direction:column;gap:10px;">' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>ID hoặc link bài viết *</span>' +
              '<input id="tkb-lbl-m-postid" type="text" placeholder="Ví dụ: 1234567890123456789" />' +
            '</label>' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Tên nhãn *</span>' +
              '<input id="tkb-lbl-m-name" type="text" placeholder="Ví dụ: Phần mềm, WordPress..." />' +
            '</label>' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Việt hóa (tùy chọn)</span>' +
              '<input id="tkb-lbl-m-vi-add" type="text" placeholder="Tên hiển thị nội bộ" />' +
            '</label>' +
          '</div>' +
          '<div id="tkb-lbl-modal-edit-fields" style="display:none;flex-direction:column;gap:10px;">' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Tên nhãn gốc</span>' +
              '<input id="tkb-lbl-m-orig" type="text" readonly style="background:#f1f5f9;" />' +
            '</label>' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Tên nhãn mới (để đổi tên hàng loạt)</span>' +
              '<input id="tkb-lbl-m-new" type="text" placeholder="Giữ nguyên nếu chỉ sửa Việt hóa" />' +
            '</label>' +
            '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
              '<span>Việt hóa (hiển thị nội bộ)</span>' +
              '<input id="tkb-lbl-m-vi-edit" type="text" placeholder="Ví dụ: Giao diện, Thủ thuật..." />' +
            '</label>' +
          '</div>' +
          '<div id="tkb-lbl-modal-delete-fields" style="display:none;flex-direction:column;gap:10px;">' +
            '<div id="tkb-lbl-m-del-text" style="font-size:14px;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:12px;"></div>' +
            '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;">' +
              '<input id="tkb-lbl-m-keep-vi" type="checkbox" checked /> Giữ bản Việt hóa' +
            '</label>' +
          '</div>' +
          '<div id="tkb-lbl-modal-err" style="display:none;color:#b91c1c;font-size:13px;"></div>' +
          '<div id="tkb-lbl-modal-actions" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:6px;">' +
            '<button type="button" id="tkb-lbl-modal-cancel" class="tkb-btn" style="width:100%;min-height:38px;display:inline-flex;align-items:center;justify-content:center;">Đóng</button>' +
            '<button type="submit" id="tkb-lbl-modal-submit" class="tkb-btn tkb-btn-primary" style="width:100%;min-height:38px;display:inline-flex;align-items:center;justify-content:center;">Lưu</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    document.body.appendChild(modal);

    var closeModal = function () {
      if (labelBusy) return;
      modal.hidden = true;
      modal.dataset.mode = '';
      modal.dataset.label = '';
    };

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    modal.querySelector('#tkb-lbl-modal-close').addEventListener('click', closeModal);
    modal.querySelector('#tkb-lbl-modal-cancel').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });

    modal.querySelector('#tkb-lbl-modal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (labelBusy) return;
      var mode = modal.dataset.mode || 'add';
      var origLabel = modal.dataset.label || '';
      var errEl = modal.querySelector('#tkb-lbl-modal-err');
      var submitBtn = modal.querySelector('#tkb-lbl-modal-submit');

      var showErr = function (msg) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
      };
      errEl.style.display = 'none';

      if (mode === 'view') {
        modal.hidden = true;
        return;
      }

      if (!requireAdmin(true)) {
        showErr('Phiên quản trị chưa sẵn sàng hoặc hết hạn.');
        return;
      }

      labelBusy = true;
      submitBtn.disabled = true;

      if (mode === 'create') {
        var cName = (modal.querySelector('#tkb-lbl-m-name').value || '').trim();
        var cVi = (modal.querySelector('#tkb-lbl-m-vi-add').value || '').trim();
        if (!cName) {
          labelBusy = false;
          submitBtn.disabled = false;
          showErr('Vui lòng nhập tên nhãn.');
          return;
        }
        createLabel(cName, cVi).then(function () {
          setMsg('success', 'Đã tạo nhãn nháp "' + cName + '" (đã lưu trên trình duyệt).');
          modal.hidden = true;
        }).catch(function (err) {
          showErr(err && err.message ? err.message : 'Tạo nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Lưu';
        });
        return;
      }

      if (mode === 'add') {
        var pid = (modal.querySelector('#tkb-lbl-m-postid').value || '').trim();
        var lbl = (modal.querySelector('#tkb-lbl-m-name').value || '').trim();
        var viAdd = (modal.querySelector('#tkb-lbl-m-vi-add').value || '').trim();
        if (!pid || !lbl) {
          labelBusy = false;
          submitBtn.disabled = false;
          showErr('Vui lòng nhập đủ ID bài viết và tên nhãn.');
          return;
        }
        submitBtn.textContent = 'Đang thêm...';
        addLabelToPost(pid, lbl).then(function () {
          if (viAdd) setLabelVi(lbl, viAdd);
          renderLabelsPage();
          setMsg('success', 'Đã thêm nhãn "' + lbl + '" vào bài ' + extractFeedId(pid) + '.');
          modal.hidden = true;
        }).catch(function (err) {
          showErr(err && err.message ? err.message : 'Thêm nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Lưu';
        });
        return;
      }

      if (mode === 'edit') {
        var newEl = modal.querySelector('#tkb-lbl-m-new');
        var newLbl = ((newEl && newEl.value) ? newEl.value : origLabel).trim();
        var viEdit = (modal.querySelector('#tkb-lbl-m-vi-edit').value || '').trim();
        if (!newLbl) {
          labelBusy = false;
          submitBtn.disabled = false;
          showErr('Tên nhãn mới không được để trống.');
          return;
        }
        var oldVi = getLabelVi(origLabel);
        submitBtn.textContent = 'Đang lưu...';

        var task = (newLbl === origLabel)
          ? Promise.resolve({ count: 0 })
          : batchUpdateLabel(origLabel, newLbl);

        task.then(function (res) {
          if (newLbl !== origLabel) {
            if (viEdit) setLabelVi(newLbl, viEdit);
            else if (oldVi) setLabelVi(newLbl, oldVi);
            setLabelVi(origLabel, '');
          } else {
            setLabelVi(origLabel, viEdit);
          }
          renderLabelsPage();
          if (currentDetailLabel === origLabel) {
            currentDetailLabel = newLbl;
            renderLabelDetail(newLbl);
          }
          setMsg('success', newLbl === origLabel
            ? 'Đã cập nhật Việt hóa cho nhãn "' + origLabel + '".'
            : (res.draftOnly
              ? 'Đã đổi tên nhãn nháp "' + origLabel + '" → "' + newLbl + '".'
              : 'Đã đổi nhãn "' + origLabel + '" → "' + newLbl + '" trên ' + res.count + ' bài viết.'));
          modal.hidden = true;
        }).catch(function (err) {
          showErr(err && err.message ? err.message : 'Cập nhật nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Lưu';
        });
        return;
      }

      if (mode === 'delete') {
        var keepVi = Boolean(modal.querySelector('#tkb-lbl-m-keep-vi').checked);
        submitBtn.textContent = 'Đang xóa...';
        batchUpdateLabel(origLabel, null).then(function (res) {
          if (!keepVi) setLabelVi(origLabel, '');
          setMsg('success', res.draftOnly
            ? 'Đã xóa nhãn nháp "' + origLabel + '".'
            : 'Đã xóa nhãn "' + origLabel + '" khỏi ' + res.count + ' bài viết.');
          modal.hidden = true;
          if (activeSection === 'label-detail' && currentDetailLabel === origLabel) {
            showSectionView('labels', 'labels', true, 'labels');
            renderLabelsPage();
          }
        }).catch(function (err) {
          showErr(err && err.message ? err.message : 'Xóa nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Lưu';
        });
      }
    });

    return modal;
  }

  function openLabelFormModal(mode, labelName) {
    if (!requireAdmin(true)) return;
    var modal = ensureLabelModal();
    var clean = decodeEntities(labelName || '').trim();
    modal.dataset.mode = mode;
    modal.dataset.label = clean;

    var titleEl = modal.querySelector('#tkb-lbl-modal-title');
    var viewEl = modal.querySelector('#tkb-lbl-modal-view');
    var addEl = modal.querySelector('#tkb-lbl-modal-add-fields');
    var editEl = modal.querySelector('#tkb-lbl-modal-edit-fields');
    var delEl = modal.querySelector('#tkb-lbl-modal-delete-fields');
    var errEl = modal.querySelector('#tkb-lbl-modal-err');
    var submitBtn = modal.querySelector('#tkb-lbl-modal-submit');

    viewEl.style.display = 'none';
    addEl.style.display = 'none';
    editEl.style.display = 'none';
    delEl.style.display = 'none';
    errEl.style.display = 'none';
    submitBtn.className = 'tkb-btn tkb-btn-primary';
    submitBtn.style.display = '';

    if (mode === 'create') {
      titleEl.textContent = 'Tạo nhãn mới';
      addEl.style.display = 'flex';
      var pidWrap = modal.querySelector('#tkb-lbl-m-postid').closest('label');
      if (pidWrap) pidWrap.style.display = 'none';
      modal.querySelector('#tkb-lbl-m-postid').value = '';
      modal.querySelector('#tkb-lbl-m-name').value = clean;
      modal.querySelector('#tkb-lbl-m-vi-add').value = '';
      submitBtn.textContent = 'Tạo nhãn';
    } else if (mode === 'add') {
      titleEl.textContent = 'Gắn nhãn vào bài viết';
      addEl.style.display = 'flex';
      var pidWrap2 = modal.querySelector('#tkb-lbl-m-postid').closest('label');
      if (pidWrap2) pidWrap2.style.display = 'flex';
      modal.querySelector('#tkb-lbl-m-postid').value = '';
      modal.querySelector('#tkb-lbl-m-name').value = clean;
      modal.querySelector('#tkb-lbl-m-vi-add').value = '';
      submitBtn.textContent = 'Gắn nhãn';
    } else if (mode === 'edit') {
      titleEl.textContent = 'Sửa nhãn: ' + clean;
      editEl.style.display = 'flex';
      modal.querySelector('#tkb-lbl-m-orig').value = clean;
      modal.querySelector('#tkb-lbl-m-new').value = clean;
      modal.querySelector('#tkb-lbl-m-vi-edit').value = getLabelVi(clean);
      submitBtn.textContent = 'Lưu thay đổi';
    } else if (mode === 'delete') {
      titleEl.textContent = 'Xóa nhãn hàng loạt';
      delEl.style.display = 'flex';
      modal.querySelector('#tkb-lbl-m-del-text').textContent =
        'Bạn có chắc muốn gỡ nhãn "' + clean + '" khỏi toàn bộ bài viết trên Blogger không?';
      modal.querySelector('#tkb-lbl-m-keep-vi').checked = true;
      submitBtn.className = 'tkb-btn tkb-btn-danger';
      submitBtn.textContent = 'Xác nhận xóa';
    } else {
      var data = getPostLabelsData({ sort: false });
      var found = data.counts.find(function (x) { return x.label === clean; }) || { count: 0, latestPublished: '', url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean) };
      titleEl.textContent = 'Chi tiết nhãn';
      viewEl.style.display = 'block';
      viewEl.innerHTML =
        '<div><strong>Tên nhãn:</strong> ' + esc(clean) + (found.isDraft ? ' <span class="tkb-badge">Nháp</span>' : '') + '</div>' +
        '<div><strong>Việt hóa:</strong> ' + (esc(getLabelVi(clean)) || 'Chưa đặt') + '</div>' +
        '<div><strong>Số bài đã khớp:</strong> ' + found.count + ' bài</div>' +
        '<div><strong>Cập nhật mới nhất:</strong> ' + esc(fmtDate(found.latestPublished) || '--') + '</div>' +
        '<div><strong>URL:</strong> <a class="tkb-link-detail" href="' + esc(found.url) + '" target="_blank" rel="noopener noreferrer">' + esc(found.url) + '</a></div>';
      submitBtn.textContent = 'Đóng';
    }

    modal.hidden = false;
  }

  /* Label detail section */
  function ensureLabelDetailSection() {
    if (sections['label-detail'] && document.body.contains(sections['label-detail'])) {
      labelDetailSectionEl = sections['label-detail'];
      return labelDetailSectionEl;
    }
    var host = (sections.labels && sections.labels.parentNode) || root.querySelector('.tkb-main') || root;
    var sec = document.createElement('section');
    sec.id = 'tkb-sec-label-detail';
    sec.className = 'tkb-section';
    sec.hidden = true;
    sec.innerHTML =
      '<div class="tkb-card" style="margin-bottom:14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">' +
          '<div>' +
            '<h3 style="margin:0;">Chi tiết &amp; chỉnh sửa nhãn</h3>' +
            '<div class="tkb-detail" id="tkb-lbl-detail-subtitle" style="margin-top:4px;">--</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="tkb-btn" data-back="labels">← Quay lại danh sách nhãn</button>' +
            '<button type="button" class="tkb-btn" id="tkb-lbl-detail-scan">Quét đủ bài viết</button>' +
          '</div>' +
        '</div>' +
        '<div id="tkb-lbl-stats" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;"></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:12px;">' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
            '<span>Tên nhãn gốc (Blogger)</span>' +
            '<input id="tkb-lbl-orig-name" type="text" readonly />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
            '<span>Việt hóa nhãn (hiển thị nội bộ)</span>' +
            '<div style="display:flex;gap:6px;">' +
              '<input id="tkb-lbl-vi-input" type="text" placeholder="Ví dụ: Phần mềm, Giao diện..." style="flex:1;" />' +
              '<button type="button" class="tkb-btn tkb-btn-primary" id="tkb-lbl-vi-save">Lưu Việt hóa</button>' +
            '</div>' +
          '</label>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;padding-top:10px;border-top:1px solid #e2e8f0;">' +
          '<div>' +
            '<div style="font-weight:600;margin-bottom:6px;">Đổi tên nhãn hàng loạt</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<input id="tkb-lbl-rename-input" type="text" placeholder="Tên nhãn mới..." style="flex:1;min-width:160px;" />' +
              '<button type="button" class="tkb-btn tkb-btn-primary" id="tkb-lbl-rename-apply">Đổi tên hàng loạt</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div style="font-weight:600;margin-bottom:6px;">Gắn nhãn này hàng loạt cho nhiều bài</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<input id="tkb-lbl-bulk-ids" type="text" placeholder="ID hoặc link bài, cách nhau dấu phẩy..." style="flex:1;min-width:160px;" />' +
              '<button type="button" class="tkb-btn" id="tkb-lbl-bulk-add">Thêm hàng loạt</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div style="font-weight:600;margin-bottom:6px;">Xóa nhãn khỏi toàn bộ bài viết</div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<button type="button" class="tkb-btn tkb-btn-danger" id="tkb-lbl-delete-apply">Xóa nhãn hàng loạt</button>' +
              '<label style="display:inline-flex;align-items:center;gap:4px;font-size:12px;">' +
                '<input id="tkb-lbl-keep-vi" type="checkbox" checked /> Giữ bản Việt hóa' +
              '</label>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="tkb-card">' +
        '<h4 style="margin:0 0 10px;">Danh sách bài viết đang gắn nhãn (<span id="tkb-lbl-posts-count">0</span>)</h4>' +
        '<div class="tkb-table-wrap"><table class="tkb-table"><thead><tr><th>ID</th><th>Tiêu đề</th><th>Link</th><th>Ngày đăng</th></tr></thead><tbody id="tkb-lbl-posts-tbody"></tbody></table></div>' +
      '</div>';
    host.appendChild(sec);
    sections['label-detail'] = sec;
    labelDetailSectionEl = sec;
    bindLabelDetailEvents();
    return sec;
  }

  function renderLabelDetail(labelName) {
    var sec = ensureLabelDetailSection();
    var clean = decodeEntities(labelName || '').trim();
    currentDetailLabel = clean;

    var matching = feedState.posts.items.filter(function (it) {
      return Array.isArray(it.labels) && it.labels.indexOf(clean) !== -1;
    });
    var viText = getLabelVi(clean);
    var url = BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean);

    var subEl = sec.querySelector('#tkb-lbl-detail-subtitle');
    if (subEl) subEl.textContent = 'Nhãn: ' + clean + (viText ? ' · Việt hóa: ' + viText : '');

    var origEl = sec.querySelector('#tkb-lbl-orig-name');
    if (origEl) origEl.value = clean;

    var viInput = sec.querySelector('#tkb-lbl-vi-input');
    if (viInput) viInput.value = viText;

    var renameInput = sec.querySelector('#tkb-lbl-rename-input');
    if (renameInput) renameInput.value = clean;

    var statsEl = sec.querySelector('#tkb-lbl-stats');
    if (statsEl) {
      var loadedPosts = feedState.posts.items.length;
      var totalPosts = feedState.posts.total || loadedPosts;
      statsEl.innerHTML =
        '<div class="tkb-card" style="padding:10px;"><div class="tkb-detail">Số bài đã khớp</div><strong style="font-size:18px;">' + matching.length + ' bài</strong></div>' +
        '<div class="tkb-card" style="padding:10px;"><div class="tkb-detail">Phạm vi quét</div><strong>' + loadedPosts + ' / ' + totalPosts + ' bài</strong></div>' +
        '<div class="tkb-card" style="padding:10px;"><div class="tkb-detail">Việt hóa</div><strong>' + (esc(viText) || 'Chưa đặt') + '</strong></div>' +
        '<div class="tkb-card" style="padding:10px;"><div class="tkb-detail">URL nhãn</div><a class="tkb-link-detail" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">Mở trang nhãn ↗</a></div>';
    }

    var cntEl = sec.querySelector('#tkb-lbl-posts-count');
    if (cntEl) cntEl.textContent = String(matching.length);

    var tb = sec.querySelector('#tkb-lbl-posts-tbody');
    if (tb) {
      if (!matching.length) {
        tb.innerHTML = '<tr><td colspan="4">Chưa có bài viết nào khớp trong các bài đã tải (bạn có thể bấm "Quét đủ bài viết").</td></tr>';
      } else {
        tb.innerHTML = matching.map(function (it) {
          return '<tr>' +
            '<td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td>' +
            '<td><strong>' + esc(it.title) + '</strong></td>' +
            '<td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td>' +
            '<td>' + esc(fmtDate(it.published)) + '</td>' +
            '</tr>';
        }).join('');
      }
    }
  }

  function openLabelDetail(labelName, updateHash) {
    if (!requireAdmin(true)) return;
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return;
    ensureLabelDetailSection();
    showSectionView('label-detail', 'labels', updateHash !== false, 'label-detail?label=' + encodeURIComponent(clean));
    renderLabelDetail(clean);
  }

  function bindLabelDetailEvents() {
    var sec = labelDetailSectionEl;
    if (!sec || sec.dataset.bound === 'true') return;
    sec.dataset.bound = 'true';

    var scanBtn = sec.querySelector('#tkb-lbl-detail-scan');
    if (scanBtn) {
      scanBtn.addEventListener('click', function () {
        if (labelBusy || !requireAdmin(true)) return;
        labelBusy = true;
        scanBtn.disabled = true;
        scanBtn.textContent = 'Đang quét...';
        loadAllPostLabels(false).then(function () {
          renderLabelDetail(currentDetailLabel);
          setMsg('success', 'Đã quét xong danh sách bài viết cho nhãn "' + currentDetailLabel + '".');
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Quét bài viết thất bại.');
        }).finally(function () {
          labelBusy = false;
          scanBtn.disabled = false;
          scanBtn.textContent = 'Quét đủ bài viết';
        });
      });
    }

    var saveViBtn = sec.querySelector('#tkb-lbl-vi-save');
    if (saveViBtn) {
      saveViBtn.addEventListener('click', function () {
        if (!currentDetailLabel) return;
        var inp = sec.querySelector('#tkb-lbl-vi-input');
        var val = (inp && inp.value || '').trim();
        setLabelVi(currentDetailLabel, val);
        renderLabelsPage();
        renderLabelDetail(currentDetailLabel);
        setMsg('success', val ? 'Đã lưu Việt hóa "' + val + '" cho nhãn "' + currentDetailLabel + '".' : 'Đã xóa Việt hóa của nhãn "' + currentDetailLabel + '".');
      });
    }

    var renameBtn = sec.querySelector('#tkb-lbl-rename-apply');
    if (renameBtn) {
      renameBtn.addEventListener('click', function () {
        if (labelBusy || !requireAdmin(true) || !currentDetailLabel) return;
        var inp = sec.querySelector('#tkb-lbl-rename-input');
        var newLbl = (inp && inp.value || '').trim();
        if (!newLbl || newLbl === currentDetailLabel) {
          setMsg('info', 'Tên nhãn mới chưa thay đổi.');
          return;
        }
        var oldLbl = currentDetailLabel;
        var oldVi = getLabelVi(oldLbl);
        labelBusy = true;
        renameBtn.disabled = true;
        batchUpdateLabel(oldLbl, newLbl).then(function (res) {
          if (oldVi && !getLabelVi(newLbl)) setLabelVi(newLbl, oldVi);
          currentDetailLabel = newLbl;
          renderLabelDetail(newLbl);
          setMsg('success', res.draftOnly
            ? 'Đã đổi tên nhãn nháp "' + oldLbl + '" → "' + newLbl + '".'
            : 'Đã đổi nhãn "' + oldLbl + '" → "' + newLbl + '" trên ' + res.count + ' bài viết.');
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Đổi tên nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          renameBtn.disabled = false;
        });
      });
    }

    var bulkAddBtn = sec.querySelector('#tkb-lbl-bulk-add');
    if (bulkAddBtn) {
      bulkAddBtn.addEventListener('click', function () {
        if (labelBusy || !requireAdmin(true) || !currentDetailLabel) return;
        var inp = sec.querySelector('#tkb-lbl-bulk-ids');
        var raw = (inp && inp.value || '').trim();
        var ids = raw.split(/[\s,;\r?\n]+/).map(extractFeedId).filter(Boolean);
        var seen = Object.create(null);
        ids = ids.filter(function (id) { if (seen[id]) return false; seen[id] = true; return true; });
        if (!ids.length) {
          setMsg('error', 'Vui lòng nhập ít nhất 1 ID hoặc link bài viết.');
          return;
        }
        labelBusy = true;
        bulkAddBtn.disabled = true;
        var done = 0;
        var chain = Promise.resolve();
        ids.forEach(function (pid) {
          chain = chain.then(function () {
            setMsg('info', 'Đang gắn nhãn hàng loạt (' + (done + 1) + '/' + ids.length + ')...', 0);
            return addLabelToPost(pid, currentDetailLabel).then(function () { done++; });
          });
        });
        chain.then(function () {
          if (inp) inp.value = '';
          renderLabelDetail(currentDetailLabel);
          setMsg('success', 'Đã gắn nhãn "' + currentDetailLabel + '" cho ' + done + ' bài viết.');
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Gắn nhãn hàng loạt thất bại.');
        }).finally(function () {
          labelBusy = false;
          bulkAddBtn.disabled = false;
        });
      });
    }

    var delBtn = sec.querySelector('#tkb-lbl-delete-apply');
    if (delBtn) {
      delBtn.addEventListener('click', function () {
        if (labelBusy || !requireAdmin(true) || !currentDetailLabel) return;
        var delLbl = currentDetailLabel;
        var keepVi = Boolean((sec.querySelector('#tkb-lbl-keep-vi') || {}).checked);
        labelBusy = true;
        delBtn.disabled = true;
        batchUpdateLabel(delLbl, null).then(function (res) {
          if (!keepVi) setLabelVi(delLbl, '');
          setMsg('success', res.draftOnly
            ? 'Đã xóa nhãn nháp "' + delLbl + '".'
            : 'Đã xóa nhãn "' + delLbl + '" khỏi ' + res.count + ' bài viết.');
          showSectionView('labels', 'labels', true, 'labels');
          renderLabelsPage();
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Xóa nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          delBtn.disabled = false;
        });
      });
    }
  }

  function injectLabelQuickBar() {
    var sec = sections.labels;
    if (!sec || document.getElementById('tkb-label-write-bar')) return;
    var card = sec.querySelector('.tkb-card');
    if (!card) return;

    var bar = document.createElement('div');
    bar.id = 'tkb-label-write-bar';
    bar.className = 'tkb-filters';
    bar.style.cssText = 'margin-bottom:10px;display:grid;grid-template-columns:repeat(3,minmax(140px,1fr));gap:8px;max-width:560px;';
    bar.innerHTML =
      '<button type="button" id="tkb-label-open-create-modal" class="tkb-btn tkb-btn-primary" style="width:100%;min-height:36px;display:inline-flex;align-items:center;justify-content:center;">+ Tạo nhãn</button>' +
      '<button type="button" id="tkb-label-open-add-modal" class="tkb-btn" style="width:100%;min-height:36px;display:inline-flex;align-items:center;justify-content:center;">+ Gắn nhãn bài</button>' +
      '<button type="button" id="tkb-label-scan-api-btn" class="tkb-btn" style="width:100%;min-height:36px;display:inline-flex;align-items:center;justify-content:center;">Quét nhãn API</button>';

    card.insertBefore(bar, card.firstChild);

    var openCreateBtn = document.getElementById('tkb-label-open-create-modal');
    if (openCreateBtn) {
      openCreateBtn.addEventListener('click', function () {
        openLabelFormModal('create', '');
      });
    }
    var openAddBtn = document.getElementById('tkb-label-open-add-modal');
    if (openAddBtn) {
      openAddBtn.addEventListener('click', function () {
        openLabelFormModal('add', '');
      });
    }

    var scanApiBtn = document.getElementById('tkb-label-scan-api-btn');
    if (scanApiBtn) {
      scanApiBtn.addEventListener('click', function () {
        if (!requireAdmin(true)) return;
        scanApiBtn.disabled = true;
        scanApiBtn.textContent = 'Đang quét...';
        loadAllPostLabels(false).then(function (data) {
          setMsg('success', 'Đã tải ' + data.counts.length + ' nhãn.');
        }).finally(function () {
          scanApiBtn.disabled = false;
          scanApiBtn.textContent = 'Quét nhãn API';
        });
      });
    }
  }

  function renderLabelsPage() {
    var tb = document.getElementById(labelState.tbodyId);
    var data = getPostLabelsData({ sort: true });
    setTextClean(document.getElementById(labelState.badgeId), data.counts.length);

    if (!tb) return;
    if (!isAuthorized()) {
      tb.innerHTML = '<tr><td colspan="' + labelState.colspan + '">' + esc(labelState.emptyText) + '</td></tr>';
      setTextClean(document.getElementById(labelState.metaId), '0 nhãn');
      setTextClean(document.getElementById(labelState.pageId), 'Trang 1 / 1');
      return;
    }

    var q = ((document.getElementById(labelState.searchId) || {}).value || '').trim().toLowerCase();
    var list = data.counts.filter(function (row) {
      var vi = getLabelVi(row.label).toLowerCase();
      return !q || row.label.toLowerCase().indexOf(q) !== -1 || vi.indexOf(q) !== -1;
    });

    var size = labelState.pageSize || FEED_PAGE_SIZE;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (labelState.page > totalPages) labelState.page = totalPages;
    if (labelState.page < 1) labelState.page = 1;
    var slice = list.slice((labelState.page - 1) * size, labelState.page * size);

    if (!slice.length) {
      tb.innerHTML = '<tr><td colspan="' + labelState.colspan + '">Chưa có nhãn nào (thử bấm "Quét nhãn API" hoặc "+ Tạo nhãn").</td></tr>';
    } else {
      tb.innerHTML = slice.map(function (row) {
        var vi = getLabelVi(row.label);
        var draftBadge = row.isDraft ? ' <span class="tkb-badge" style="margin-left:4px;">Nháp</span>' : '';
        return '<tr>' +
          '<td>' +
            '<button type="button" class="tkb-id-pill" data-copy="' + esc(row.label) + '">' + esc(row.label) + '</button>' +
            draftBadge +
            (vi ? '<div class="tkb-detail" style="margin-top:4px;">VI: <strong>' + esc(vi) + '</strong></div>' : '<div class="tkb-detail" style="margin-top:4px;opacity:.7;">Chưa Việt hóa</div>') +
          '</td>' +
          '<td><strong>' + row.count + ' bài viết</strong></td>' +
          '<td><div style="display:flex;flex-direction:column;gap:4px;"><a class="tkb-link-detail" href="' + esc(row.url) + '" target="_blank" rel="noopener noreferrer" style="word-break:break-all;">' + esc(row.url) + '</a><button type="button" class="tkb-id-pill" data-copy="' + esc(row.url) + '" style="width:fit-content;">Copy URL</button></div></td>' +
          '<td>' +
            '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start;">' +
              '<span class="tkb-detail">' + esc(fmtDate(row.latestPublished) || '--') + '</span>' +
              '<div style="display:grid;grid-template-columns:repeat(4,minmax(62px,1fr));gap:6px;width:100%;max-width:300px;">' +
                '<button type="button" class="tkb-btn tkb-btn-sm" data-label-view="' + esc(row.label) + '" style="width:100%;min-height:30px;display:inline-flex;align-items:center;justify-content:center;">Xem</button>' +
                '<button type="button" class="tkb-btn tkb-btn-sm" data-label-edit="' + esc(row.label) + '" style="width:100%;min-height:30px;display:inline-flex;align-items:center;justify-content:center;">Sửa</button>' +
                '<button type="button" class="tkb-btn tkb-btn-sm" data-label-detail="' + esc(row.label) + '" style="width:100%;min-height:30px;display:inline-flex;align-items:center;justify-content:center;">Chi tiết</button>' +
                '<button type="button" class="tkb-btn tkb-btn-danger tkb-btn-sm" data-label-delete="' + esc(row.label) + '" style="width:100%;min-height:30px;display:inline-flex;align-items:center;justify-content:center;">Xóa</button>' +
              '</div>' +
            '</div>' +
          '</td>' +
          '</tr>';
      }).join('');
    }

    setTextClean(
      document.getElementById(labelState.metaId),
      'Hiển thị ' + slice.length + ' / ' + list.length + ' nhãn (từ ' + data.loadedPosts + (data.totalPosts ? ' / ' + data.totalPosts : '') + ' bài đã tải)'
    );
    setTextClean(document.getElementById(labelState.pageId), 'Trang ' + labelState.page + ' / ' + totalPages);

    var prevBtn = document.getElementById(labelState.prevId);
    var nextBtn = document.getElementById(labelState.nextId);
    var moreBtn = document.getElementById(labelState.moreId);
    var postsSt = feedState.posts;
    if (prevBtn) prevBtn.disabled = labelState.page <= 1;
    if (nextBtn) nextBtn.disabled = labelState.page >= totalPages;
    if (moreBtn) {
      moreBtn.disabled = postsSt.loading || !postsSt.hasMore;
      moreBtn.textContent = postsSt.loading ? 'Đang tải...' : postsSt.hasMore ? 'Tải thêm bài để gom nhãn' : 'Đã hết bài viết';
    }
  }

  /* Feed rendering & loading */
  function getFilteredFeedItems(key) {
    var st = feedState[key];
    var q = ((document.getElementById(st.searchId) || {}).value || '').trim().toLowerCase();
    var lbl = key === 'posts' && elPostLabel ? (elPostLabel.value || '') : '';
    return st.items.filter(function (it) {
      if (lbl && (!it.labels || it.labels.indexOf(lbl) === -1)) return false;
      if (!q) return true;
      return [it.id, it.title, it.author, it.summary, it.url, (it.labels || []).join(' ')].join(' ').toLowerCase().indexOf(q) !== -1;
    });
  }

  function renderFeedPage(key) {
    var st = feedState[key];
    var tb = document.getElementById(st.tbodyId);
    if (!tb) return;

    if (!isAuthorized()) {
      tb.innerHTML = '<tr><td colspan="' + st.colspan + '">' + esc(st.emptyText) + '</td></tr>';
      setTextClean(document.getElementById(st.metaId), '0 mục');
      setTextClean(document.getElementById(st.pageId), 'Trang 1 / 1');
      return;
    }

    var list = getFilteredFeedItems(key);
    var size = st.pageSize || FEED_PAGE_SIZE;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (st.page > totalPages) st.page = totalPages;
    if (st.page < 1) st.page = 1;
    var slice = list.slice((st.page - 1) * size, st.page * size);

    if (!slice.length) {
      tb.innerHTML = '<tr><td colspan="' + st.colspan + '">Không có dữ liệu phù hợp.</td></tr>';
    } else if (key === 'posts') {
      tb.innerHTML = slice.map(function (it) {
        var badges = (it.labels || []).map(function (l) { return '<span class="tkb-badge tkb-badge--new">' + esc(l) + '</span>'; }).join('');
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td>' +
          '<td><div class="tkb-post-cell">' + (it.thumb ? '<img class="tkb-thumb" src="' + esc(it.thumb) + '" alt="" loading="lazy" />' : '') +
          '<div><strong>' + esc(it.title) + '</strong>' + (badges ? '<div style="margin-top:4px;">' + badges + '</div>' : '') + '</div></div></td>' +
          '<td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td>' +
          '<td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    } else if (key === 'pages') {
      tb.innerHTML = slice.map(function (it) {
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td>' +
          '<td><strong>' + esc(it.title) + '</strong></td>' +
          '<td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td>' +
          '<td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    } else {
      tb.innerHTML = slice.map(function (it) {
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td>' +
          '<td><strong>' + esc(it.author) + '</strong><div class="tkb-detail" style="margin-top:4px;">' + esc(it.summary) + '</div></td>' +
          '<td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td>' +
          '<td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    }

    setTextClean(document.getElementById(st.metaId), 'Hiển thị ' + slice.length + ' / ' + list.length + ' mục (đã tải ' + st.items.length + (st.total ? ' / ' + st.total : '') + ')');
    setTextClean(document.getElementById(st.pageId), 'Trang ' + st.page + ' / ' + totalPages);

    var prevBtn = document.getElementById(st.prevId);
    var nextBtn = document.getElementById(st.nextId);
    var moreBtn = document.getElementById(st.moreId);
    if (prevBtn) prevBtn.disabled = st.page <= 1;
    if (nextBtn) nextBtn.disabled = st.page >= totalPages;
    if (moreBtn) {
      moreBtn.disabled = st.loading || !st.hasMore;
      moreBtn.textContent = st.loading ? 'Đang tải...' : st.hasMore ? 'Tải thêm feed' : 'Đã hết feed';
    }
  }

  function fetchFeedBatch(key, reset) {
    if (!isAuthorized()) return Promise.resolve();
    var st = feedState[key];
    if (st.loading) return Promise.resolve();
    if (reset) {
      st.items = []; st.nextStart = 1; st.hasMore = true; st.page = 1;
    }
    if (!st.hasMore) {
      renderFeedPage(key);
      if (key === 'posts') renderLabelsPage();
      return Promise.resolve();
    }

    st.loading = true;
    renderFeedPage(key);
    if (key === 'posts') renderLabelsPage();

    return new Promise(function (resolve) {
      var cbName = st.cbPrefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1e5);
      var done = false;
      var script = document.createElement('script');
      var timer = setTimeout(function () { finish(null); }, 12000);

      function finish(data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
        if (script && script.parentNode) script.parentNode.removeChild(script);
        st.loading = false;

        if (!isAuthorized()) { resolve(); return; }

        var feed = data && data.feed;
        var entries = feed && Array.isArray(feed.entry) ? feed.entry : [];
        if (feed && feed.title && feed.title.$t && key === 'posts') blogMeta.title = decodeEntities(feed.title.$t);
        if (feed && feed.updated && feed.updated.$t) blogMeta.updated = feed.updated.$t;

        var seen = {};
        st.items.forEach(function (x) { seen[x.id] = true; });

        entries.forEach(function (e) {
          var id = extractFeedId(e.id && e.id.$t);
          var links = Array.isArray(e.link) ? e.link : [];
          var alt = links.find(function (l) { return l.rel === 'alternate'; }) || links[0] || {};
          var item = {
            id: id,
            title: decodeEntities((e.title && e.title.$t) || '(Không tiêu đề)'),
            author: decodeEntities((e.author && e.author[0] && e.author[0].name && e.author[0].name.$t) || 'Ẩn danh'),
            summary: decodeEntities((e.content && e.content.$t) || (e.summary && e.summary.$t) || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
            url: sanitizeUrl(alt.href || ''),
            published: (e.published && e.published.$t) || '',
            thumb: (e['media$thumbnail'] && e['media$thumbnail'].url) || '',
            labels: Array.isArray(e.category) ? e.category.map(function (c) { return decodeEntities(c.term || ''); }).filter(Boolean) : []
          };
          if (!seen[item.id]) { seen[item.id] = true; st.items.push(item); }
        });

        st.total = getTotalResults(feed, st.items.length);
        st.nextStart += entries.length;
        st.hasMore = entries.length >= FEED_PAGE_SIZE && st.items.length < st.total;
        setTextClean(document.getElementById(st.badgeId), st.total || st.items.length);

        if (key === 'posts') {
          collectPostLabels();
          renderLabelsPage();
        }
        renderFeedPage(key);
        renderBlogFields();
        document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
        resolve();
      }

      window[cbName] = finish;
      script.src = BLOG_BASE_URL + st.path + '?alt=json-in-script&max-results=' + FEED_PAGE_SIZE + '&start-index=' + st.nextStart + '&callback=' + cbName;
      script.onerror = function () { finish(null); };
      document.body.appendChild(script);
    });
  }

  function ensureFeedLoaded(key, force) {
    if (!isAuthorized()) return Promise.resolve();
    var st = feedState[key];
    if (force || !st.items.length) {
      return fetchFeedBatch(key, true).then(function () {
        if (key === 'posts' && !feedState.posts.items.length) {
          return fetchLabelsViaBloggerApi();
        }
      });
    }
    renderFeedPage(key);
    if (key === 'posts') renderLabelsPage();
    return Promise.resolve();
  }

  /* Navigation & deep links */
  function showSectionView(sec, navKey, updateHash, hashValue) {
    if (!isAuthorized()) return;
    activeSection = sections[sec] ? sec : 'overview';
    Object.keys(sections).forEach(function (k) {
      if (sections[k]) sections[k].hidden = k !== activeSection;
    });
    var highlight = navKey || activeSection;
    if (elNav) {
      elNav.querySelectorAll('[data-section]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-section') === highlight);
      });
    }
    setTextClean(elPageTitle, sectionTitles[activeSection] || 'TRANG QUẢN TRỊ');
    root.classList.remove('is-drawer-open');
    if (updateHash !== false) {
      var nextHash = '#' + (hashValue || activeSection);
      try { history.replaceState(null, '', nextHash); } catch (e) { location.hash = nextHash; }
    }
  }

  function parseHashTarget(rawHash) {
    var raw = String(rawHash || '').replace(/^#/, '').trim();
    if (!raw) return { section: 'overview', params: {} };
    var parts = raw.split('?');
    var section = (parts[0] || 'overview').replace(/^\/+|\/+$/g, '') || 'overview';
    var params = {};
    if (parts[1]) new URLSearchParams(parts[1]).forEach(function (v, k) { params[k] = v; });
    return { section: section, params: params };
  }

  function applyDeepLink(target) {
    if (!target || !isAuthorized()) return;

    if (target.section === 'order' && target.params.code) {
      if (window.tkbAdminOrders && typeof window.tkbAdminOrders.hasOrders === 'function' && window.tkbAdminOrders.hasOrders()) {
        window.tkbAdminOrders.openOrder(target.params.code, false);
        pendingDeepLink = null;
      } else {
        pendingDeepLink = target;
        showSectionView('orders', 'orders', false, 'orders');
      }
      return;
    }

    if (target.section === 'customer' && target.params.key) {
      if (window.tkbAdminOrders && typeof window.tkbAdminOrders.hasOrders === 'function' && window.tkbAdminOrders.hasOrders()) {
        window.tkbAdminOrders.openCustomer(target.params.key, false);
        pendingDeepLink = null;
      } else {
        pendingDeepLink = target;
        showSectionView('customers', 'customers', false, 'customers');
      }
      return;
    }

    if (target.section === 'label-detail' && target.params.label) {
      openLabelDetail(decodeURIComponent(target.params.label), false);
      return;
    }

    var sec = sections[target.section] ? target.section : 'overview';
    showSectionView(sec, sec, false, sec);
    if (sec === 'blog') {
      injectBlogActionBar();
      loadSharedBlogInfoForAdmin(true).then(function () {
        if (isAuthorized()) renderBlogFields();
      });
    }
    if (sec === 'labels') {
      injectLabelQuickBar();
      ensureFeedLoaded('posts', false).then(function () {
        if (isAuthorized()) renderLabelsPage();
      });
    }
    if (sec === 'posts' || sec === 'pages' || sec === 'comments') ensureFeedLoaded(sec, false);
  }

  /* Toolbar normalization, sidebar, dropdown */
  function normalizeToolbarButtons() {
    var styleId = 'tkb-shell-toolbar-fix';
    if (!document.getElementById(styleId)) {
      var style = document.createElement('style');
      style.id = styleId;
      style.textContent =
        '#tkb-admin .tkb-toolbar,#tkb-admin .tkb-feed-toolbar,#tkb-admin .tkb-filter-bar{' +
          'display:flex;align-items:center;flex-wrap:wrap;gap:8px;' +
        '}' +
        '#tkb-admin .tkb-toolbar-btn{' +
          'display:inline-flex;align-items:center;justify-content:center;' +
          'align-self:center;margin-top:0!important;line-height:1.2;vertical-align:middle;' +
        '}';
      document.head.appendChild(style);
    }

    Object.keys(feedState).forEach(function (key) {
      var st = feedState[key];
      var reloadEl = document.getElementById(st.reloadId);
      if (reloadEl) {
        reloadEl.classList.add('tkb-toolbar-btn');
        reloadEl.style.marginTop = '0';
        reloadEl.style.alignSelf = 'center';
      }
    });
    var lblReload = document.getElementById(labelState.reloadId);
    if (lblReload) {
      lblReload.classList.add('tkb-toolbar-btn');
      lblReload.style.marginTop = '0';
      lblReload.style.alignSelf = 'center';
    }
  }

  function stripMiddleDots(container) {
    if (!container) return;
    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var current;
    while ((current = walker.nextNode())) {
      if (current.nodeValue && /[·•‧∙]/.test(current.nodeValue)) nodes.push(current);
    }
    nodes.forEach(function (node) { node.nodeValue = node.nodeValue.replace(/\s*[·•‧∙]\s*/g, ' '); });
  }

  function setCollapsedState(collapsed) {
    root.classList.toggle('is-collapsed', collapsed);
    if (elCollapseBtn) elCollapseBtn.setAttribute('aria-pressed', String(collapsed));
    try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); } catch (e) {}
  }

  function initMobileMenu() {
    if (root.dataset.mobileMenuInit === 'true') return;
    var toggle = root.querySelector('.tkb-mobile-toggle');
    var sidebar = root.querySelector('.tkb-sidebar');
    if (!toggle || !sidebar) return;
    root.dataset.mobileMenuInit = 'true';

    var isMobile = function () { return window.innerWidth <= 900; };
    var openMenu = function () {
      if (!isMobile()) return;
      root.classList.add('is-mobile-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Đóng menu quản trị');
    };
    var closeMenu = function () {
      root.classList.remove('is-mobile-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Mở menu quản trị');
    };

    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Mở menu quản trị');
    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (root.classList.contains('is-mobile-open')) closeMenu();
      else openMenu();
    });

    if (elBackdrop) {
      elBackdrop.addEventListener('click', function (e) {
        e.preventDefault();
        closeMenu();
        root.classList.remove('is-drawer-open');
      });
    }

    sidebar.addEventListener('click', function (e) {
      if (e.target.closest('.tkb-nav-item') && isMobile()) closeMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', function () {
      if (!isMobile()) closeMenu();
    });
  }

  function initUserDropdown() {
    initMobileMenu();
    var userTop = root.querySelector('.tkb-user-top');
    var logout = document.getElementById('tkb-adm-logout');
    if (!userTop || userTop.dataset.dropdownInit === 'true') return;
    userTop.dataset.dropdownInit = 'true';

    var wrap = document.createElement('div');
    wrap.className = 'tkb-user-dropdown';
    userTop.parentNode.insertBefore(wrap, userTop);
    wrap.appendChild(userTop);

    userTop.setAttribute('role', 'button');
    userTop.setAttribute('tabindex', '0');
    userTop.setAttribute('aria-expanded', 'false');
    userTop.setAttribute('aria-controls', 'tkb-user-menu');

    var arrow = document.createElement('span');
    arrow.className = 'tkb-user-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    var arrowIcon = document.createElement('span');
    arrowIcon.className = 'tkb-dropdown-arrow';
    arrow.appendChild(arrowIcon);
    userTop.appendChild(arrow);
    stripMiddleDots(userTop);

    var menu = document.createElement('div');
    menu.id = 'tkb-user-menu';
    menu.className = 'tkb-user-menu';
    menu.innerHTML =
      '<div class="tkb-user-menu-head">' +
        '<div class="tkb-user-menu-name"></div>' +
        '<div class="tkb-user-menu-email"></div>' +
        '<div class="tkb-user-menu-uid"></div>' +
      '</div>' +
      '<a class="tkb-user-menu-item" href="' + esc(ACCOUNT_PAGE_URL) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="tkb-menu-icon">&#128100;</span>' +
        '<span>Tài khoản của tôi</span>' +
      '</a>' +
      '<button type="button" class="tkb-user-menu-item tkb-copy-uid">' + COPY_DEFAULT_HTML + '</button>' +
      '<div class="tkb-user-menu-line"></div>';
    wrap.appendChild(menu);

    var nameEl = menu.querySelector('.tkb-user-menu-name');
    var emailEl = menu.querySelector('.tkb-user-menu-email');
    var uidEl = menu.querySelector('.tkb-user-menu-uid');
    var copyBtn = menu.querySelector('.tkb-copy-uid');
    var copyTimer = null;
    var syncingDots = false;

    var getText = function (id) {
      var el = document.getElementById(id);
      return el ? el.textContent.trim() : '';
    };
    var getCleanUid = function () {
      return getText('tkb-adm-uid').replace(/^UID:\s*/i, '').trim();
    };
    var syncUserInfo = function () {
      var uid = getCleanUid();
      nameEl.textContent = getText('tkb-adm-name') || 'Admin';
      emailEl.textContent = getText('tkb-adm-email');
      uidEl.textContent = uid ? 'UID: ' + uid : '';
      copyBtn.disabled = !uid;
      syncingDots = true;
      stripMiddleDots(userTop);
      stripMiddleDots(menu);
      syncingDots = false;
    };
    var setOpen = function (open) {
      if (open) syncUserInfo();
      wrap.classList.toggle('is-open', open);
      userTop.setAttribute('aria-expanded', String(open));
    };

    userTop.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setOpen(!wrap.classList.contains('is-open')); });
    userTop.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!wrap.classList.contains('is-open')); }
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) setOpen(false); });
    wrap.addEventListener('focusout', function () {
      requestAnimationFrame(function () { if (!wrap.contains(document.activeElement)) setOpen(false); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });

    copyBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var uid = getCleanUid();
      if (!uid) return;
      copyText(uid).then(function (ok) {
        if (!ok) return;
        copyBtn.innerHTML = COPY_DONE_HTML;
        copyBtn.classList.add('is-copied');
        setMsg('success', 'Đã sao chép UID.');
        clearTimeout(copyTimer);
        copyTimer = setTimeout(function () {
          copyBtn.innerHTML = COPY_DEFAULT_HTML;
          copyBtn.classList.remove('is-copied');
        }, 1800);
      });
    });

    if (logout) {
      logout.classList.add('tkb-user-menu-item', 'tkb-user-logout');
      menu.appendChild(logout);
      if (logout.dataset.authLogoutBound !== 'true' && logout.dataset.shellLogoutBound !== 'true') {
        logout.dataset.shellLogoutBound = 'true';
        logout.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (window.tkbAdminAuth && typeof window.tkbAdminAuth.logout === 'function') {
            window.tkbAdminAuth.logout();
            return;
          }
          logout.disabled = true;
          logout.textContent = 'Đang đăng xuất...';
          var fbAuth = window.firebase && window.firebase.apps && window.firebase.apps.length ? window.firebase.auth() : null;
          if (!fbAuth) {
            logout.disabled = false;
            logout.textContent = 'Đăng xuất';
            setMsg('error', 'Không tìm thấy Firebase Auth.');
            return;
          }
          fbAuth.signOut().then(function () {
            window.location.replace(LOGIN_PAGE_URL);
          }).catch(function () {
            logout.disabled = false;
            logout.textContent = 'Đăng xuất';
            setMsg('error', 'Không thể đăng xuất. Vui lòng thử lại.');
          });
        });
      }
    }

    if (typeof MutationObserver !== 'undefined') {
      var uidSource = document.getElementById('tkb-adm-uid');
      if (uidSource) {
        var obs1 = new MutationObserver(syncUserInfo);
        obs1.observe(uidSource, { childList: true, characterData: true, subtree: true });
        observers.push(obs1);
      }
      var obs2 = new MutationObserver(function () {
        if (syncingDots) return;
        syncingDots = true;
        stripMiddleDots(userTop);
        syncingDots = false;
      });
      obs2.observe(userTop, { childList: true, characterData: true, subtree: true });
      observers.push(obs2);
    }

    syncUserInfo();
  }

  /* Events */
  if (elNav) {
    elNav.addEventListener('click', function (e) {
      if (!requireAdmin(false)) return;
      var btn = e.target.closest('[data-section]');
      if (!btn) return;
      var sec = btn.getAttribute('data-section');
      showSectionView(sec, sec, true, sec);
      if (sec === 'blog') {
        injectBlogActionBar();
        syncBlogInfoUI();
        loadSharedBlogInfoForAdmin(true).then(function () {
          if (isAuthorized()) renderBlogFields();
        });
      }
      if ((sec === 'orders' || sec === 'customers') && window.tkbAdminOrders && !window.tkbAdminOrders.hasOrders()) {
        window.tkbAdminOrders.loadOrders(false);
      }
      if (sec === 'labels') {
        injectLabelQuickBar();
        normalizeToolbarButtons();
        ensureFeedLoaded('posts', false).then(function () {
          if (isAuthorized()) renderLabelsPage();
        });
      }
      if (sec === 'posts' || sec === 'pages' || sec === 'comments') {
        normalizeToolbarButtons();
        ensureFeedLoaded(sec, false);
      }
    });
  }

  root.addEventListener('click', function (e) {
    var viewBtn = e.target.closest('[data-label-view]');
    if (viewBtn) {
      e.preventDefault();
      openLabelFormModal('view', viewBtn.getAttribute('data-label-view') || '');
      return;
    }

    var editBtn = e.target.closest('[data-label-edit]');
    if (editBtn) {
      e.preventDefault();
      openLabelFormModal('edit', editBtn.getAttribute('data-label-edit') || '');
      return;
    }

    var detailBtn = e.target.closest('[data-label-detail]');
    if (detailBtn) {
      e.preventDefault();
      openLabelDetail(detailBtn.getAttribute('data-label-detail') || '', true);
      return;
    }

    var deleteBtn = e.target.closest('[data-label-delete]');
    if (deleteBtn) {
      e.preventDefault();
      showInlineLabelActionBar('delete', deleteBtn.getAttribute('data-label-delete') || '');
      return;
    }

    if (!requireAdmin(false)) return;
    var backBtn = e.target.closest('[data-back]');
    if (backBtn) {
      var b = backBtn.getAttribute('data-back');
      showSectionView(b, b, true, b);
      return;
    }
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      var val = copyBtn.getAttribute('data-copy') || '';
      copyText(val).then(function (ok) {
        if (!ok) return;
        copyBtn.classList.add('is-copied');
        setTimeout(function () { copyBtn.classList.remove('is-copied'); }, 1200);
        setMsg('success', 'Đã sao chép: ' + val);
      });
    }
  });

  var goOrders = document.getElementById('tkb-go-orders');
  if (goOrders) {
    goOrders.addEventListener('click', function () {
      if (!requireAdmin(false)) return;
      showSectionView('orders', 'orders', true, 'orders');
      if (window.tkbAdminOrders && !window.tkbAdminOrders.hasOrders()) window.tkbAdminOrders.loadOrders(false);
    });
  }

  if (elMobileToggle) {
    elMobileToggle.addEventListener('click', function () {
      if (requireAdmin(false)) root.classList.toggle('is-drawer-open');
    });
  }
  if (elCollapseBtn) {
    try {
      if (localStorage.getItem(COLLAPSE_KEY) === '1') setCollapsedState(true);
    } catch (e) {}
    elCollapseBtn.addEventListener('click', function () {
      if (requireAdmin(false)) setCollapsedState(!root.classList.contains('is-collapsed'));
    });
  }

  Object.keys(feedState).forEach(function (key) {
    var st = feedState[key];
    var searchEl = document.getElementById(st.searchId);
    var sizeEl = document.getElementById(st.sizeId);
    var reloadEl = document.getElementById(st.reloadId);
    var prevEl = document.getElementById(st.prevId);
    var nextEl = document.getElementById(st.nextId);
    var moreEl = document.getElementById(st.moreId);

    if (searchEl) searchEl.addEventListener('input', function () { if (requireAdmin(false)) { st.page = 1; renderFeedPage(key); } });
    if (sizeEl) sizeEl.addEventListener('change', function (e) { if (requireAdmin(false)) { st.pageSize = parseInt(e.target.value, 10) || FEED_PAGE_SIZE; st.page = 1; renderFeedPage(key); } });
    if (reloadEl) reloadEl.addEventListener('click', function () { if (requireAdmin(true)) fetchFeedBatch(key, true); });
    if (prevEl) prevEl.addEventListener('click', function () { if (requireAdmin(false) && st.page > 1) { st.page--; renderFeedPage(key); } });
    if (nextEl) nextEl.addEventListener('click', function () { if (requireAdmin(false)) { st.page++; renderFeedPage(key); } });
    if (moreEl) moreEl.addEventListener('click', function () { if (requireAdmin(true)) fetchFeedBatch(key, false); });
  });

  var lblSearch = document.getElementById(labelState.searchId);
  var lblSize = document.getElementById(labelState.sizeId);
  var lblReload = document.getElementById(labelState.reloadId);
  var lblPrev = document.getElementById(labelState.prevId);
  var lblNext = document.getElementById(labelState.nextId);
  var lblMore = document.getElementById(labelState.moreId);
  if (lblSearch) lblSearch.addEventListener('input', function () { if (requireAdmin(false)) { labelState.page = 1; renderLabelsPage(); } });
  if (lblSize) lblSize.addEventListener('change', function (e) { if (requireAdmin(false)) { labelState.pageSize = parseInt(e.target.value, 10) || FEED_PAGE_SIZE; labelState.page = 1; renderLabelsPage(); } });
  if (lblReload) lblReload.addEventListener('click', function () { if (requireAdmin(true)) { apiLabelsCache = null; fetchFeedBatch('posts', true).then(function () { if (!feedState.posts.items.length) fetchLabelsViaBloggerApi(); }); } });
  if (lblPrev) lblPrev.addEventListener('click', function () { if (requireAdmin(false) && labelState.page > 1) { labelState.page--; renderLabelsPage(); } });
  if (lblNext) lblNext.addEventListener('click', function () { if (requireAdmin(false)) { labelState.page++; renderLabelsPage(); } });
  if (lblMore) lblMore.addEventListener('click', function () { if (requireAdmin(true)) fetchFeedBatch('posts', false); });

  if (elPostLabel) {
    elPostLabel.addEventListener('change', function () {
      if (requireAdmin(false)) { feedState.posts.page = 1; renderFeedPage('posts'); }
    });
  }

  document.addEventListener('tkb:show-section', function (e) {
    var d = e.detail || {};
    showSectionView(d.section, d.navKey, d.updateHash, d.hashValue);
  });

  document.addEventListener('tkb:orders-loaded', function () {
    if (isAuthorized() && pendingDeepLink) applyDeepLink(pendingDeepLink);
  });

  document.addEventListener('tkb:admin-auth', function (e) {
    initUserDropdown();
    normalizeToolbarButtons();
    if (e.detail && e.detail.authorized) {
      injectBlogActionBar();
      injectLabelQuickBar();
      syncBlogInfoUI();
      ensureFeedLoaded('posts', false);
      ensureFeedLoaded('pages', false);
      ensureFeedLoaded('comments', false);
      if (pendingDeepLink) applyDeepLink(pendingDeepLink);
    } else {
      pendingDeepLink = null;
      clearProtectedBlogData();
    }
  });

  window.addEventListener('hashchange', function () {
    if (!isAuthorized()) return;
    applyDeepLink(parseHashTarget(location.hash));
  });

  window.tkbAdminShell = {
    showSection: function (sec, navKey, updateHash, hashValue) {
      if (!requireAdmin(true)) return;
      showSectionView(sec, navKey, updateHash, hashValue);
    },
    ensureFeedLoaded: ensureFeedLoaded,
    getLabels: function (options) { return getPostLabelsData(options); },
    loadAllLabels: function (forceReload) { return loadAllPostLabels(Boolean(forceReload)); },
    createLabel: createLabel,
    addLabelToPost: addLabelToPost,
    renameLabel: function (oldLabel, newLabel) { return batchUpdateLabel(oldLabel, newLabel); },
    deleteLabel: function (label) { return batchUpdateLabel(label, null); },
    openLabelDetail: openLabelDetail,
    openLabelFormModal: openLabelFormModal,
    renderLabels: renderLabelsPage,
    syncBlogInfo: syncBlogInfoUI,
    reloadBlogInfo: function () {
      return loadSharedBlogInfoForAdmin(true).then(function (info) {
        if (isAuthorized()) renderBlogFields();
        return info;
      });
    },
    getBlogSettings: loadBlogSettings,
    saveBlogSettings: function (cfg) {
      var saved = saveBlogSettings(cfg);
      applyBlogSettings(saved);
      return saved;
    },
    downloadBlogData: downloadBlogDataJson,
    downloadBlogDataJson: downloadBlogDataJson,
    downloadBlogDataXml: downloadBlogDataXml,
    setMsg: setMsg,
    destroy: function () {
      observers.forEach(function (obs) { obs.disconnect(); });
      observers = [];
      clearTimeout(msgTimer);
    }
  };

  pendingDeepLink = parseHashTarget(location.hash);
  applyBlogSettings(loadBlogSettings());
  renderBlogFields();
  initUserDropdown();
  normalizeToolbarButtons();
  injectBlogActionBar();
  injectLabelQuickBar();
  if (isAuthorized()) {
    syncBlogInfoUI();
    ensureFeedLoaded('posts', false);
    ensureFeedLoaded('pages', false);
    ensureFeedLoaded('comments', false);
    if (pendingDeepLink) applyDeepLink(pendingDeepLink);
  } else {
    clearProtectedBlogData();
  }
  window.addEventListener('load', function () {
    initUserDropdown();
    normalizeToolbarButtons();
    injectBlogActionBar();
    injectLabelQuickBar();
  });
})();
