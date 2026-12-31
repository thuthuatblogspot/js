(function () {
  'use strict';

  var root = document.getElementById('tkb-admin');
  if (!root || root.dataset.tkbShellInit === 'true') return;
  root.dataset.tkbShellInit = 'true';

  var BLOG_ID = (window.tkbAdminAuth && window.tkbAdminAuth.blogId) || '1452417794068999357';
  var BLOG_BASE_URL = 'https://www.thietkeblogspot.com';
  var LOGIN_PAGE_URL = (window.tkbAdminAuth && window.tkbAdminAuth.loginPageUrl) || (BLOG_BASE_URL + '/p/login.html');
  var ACCOUNT_PAGE_URL = BLOG_BASE_URL + '/p/tai-khoan.html';
  var BLOGGER_OAUTH_CLIENT_ID = (window.tkbAdminAuth && window.tkbAdminAuth.bloggerClientId) || '988319737382-ih7mbjp8rh0u12he1saleri2ou8e5pin.apps.googleusercontent.com';
  var BLOGGER_OAUTH_SCOPE = 'https://www.googleapis.com/auth/blogger';
  var BLOGGER_API_KEY = (window.tkbAdminAuth && window.tkbAdminAuth.bloggerApiKey) || '';
  var FEED_PAGE_SIZE = 20;
  var MSG_AUTO_HIDE_MS = 3500;
  var COLLAPSE_KEY = 'tkb_adm_sidebar_collapsed_' + BLOG_ID;
  var LABEL_VI_KEY = 'tkb_adm_label_vi_' + BLOG_ID;
  var LABEL_COLS_KEY = 'tkb_adm_label_cols_' + BLOG_ID;
  // Dán URL Web App Google Apps Script vào đây (hoặc truyền qua window.tkbAdminAuth.labelViSheetUrl)
  var UPLOAD_PAGE_BLOG_ID = '1452417794068999357';
  var UPLOAD_PAGE_ID = '5955610379946228997';
  var UPLOAD_PAGE_EDIT_URL = 'https://www.blogger.com/blog/page/edit/' + UPLOAD_PAGE_BLOG_ID + '/' + UPLOAD_PAGE_ID;
  var UPLOAD_PAGE_DEFAULT_URL = BLOG_BASE_URL + '/p/upload-anh.html';
  var UPLOAD_IMAGE_MSG_KEY = 'tkb_upload_image_url_' + BLOG_ID;
  var LABEL_VI_SHEET_URL = (window.tkbAdminAuth && window.tkbAdminAuth.labelViSheetUrl) || '';

  var SHARED_BLOG_INFO_KEY = 'tkb_shared_blog_info_' + BLOG_ID;
  var SHARED_BLOG_INFO_TTL = 5 * 60 * 1000;
  var DEFAULT_BLOG_DESC = 'Thiết kế Blogspot - Chia sẻ giao diện, thủ thuật và giải pháp web';

  var COPY_DEFAULT_HTML = '&#128203; Sao chép UID';
  var COPY_DONE_HTML = '&#10003; Đã sao chép UID';

  var SVG_ICONS = {
    view: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    del: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
    detail: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>'
  };

  var LABEL_OPTIONAL_COLS = [
    { key: 'vi', label: 'Việt hóa' },
    { key: 'updated', label: 'Cập nhật' }
  ];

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
  var apiLabelsCache = null;
  var selectedLabels = Object.create(null);
  var labelViFilter = 'all';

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
      prevId: 'tkb-pages-prev', nextId: 'tkb-comments-next', moreId: 'tkb-comments-more',
      pageId: 'tkb-comments-page', metaId: 'tkb-comments-meta', badgeId: 'tkb-nav-cnt-comments',
      items: [], total: 0, nextStart: 1, hasMore: true, loading: false, page: 1, pageSize: 20,
      colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem bình luận.'
    }
  };
  feedState.comments.prevId = 'tkb-comments-prev';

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
    colspan: 7,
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

  function slugifyVi(str) {
    return decodeEntities(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function buildDefaultLabelUrl(labelName) {
    var clean = decodeEntities(labelName || '').trim();
    return clean ? (BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean)) : '';
  }

  function buildDefaultLabelCanonical(slugOrLabel) {
    var s = String(slugOrLabel || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    var cleanPath = s.replace(/^\/+/, '');
    if (cleanPath.indexOf('search/label/') === 0) return BLOG_BASE_URL + '/' + cleanPath;
    var slug = slugifyVi(cleanPath);
    return slug ? (BLOG_BASE_URL + '/search/label/' + slug) : '';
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

  function loadLabelCols() {
    try {
      var raw = localStorage.getItem(LABEL_COLS_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === 'object') {
        return {
          vi: parsed.vi !== false,
          updated: parsed.updated !== false
        };
      }
    } catch (e) {}
    return { vi: true, updated: true };
  }

  function saveLabelCols(cols) {
    try { localStorage.setItem(LABEL_COLS_KEY, JSON.stringify(cols || {})); } catch (e) {}
  }

  var labelCols = loadLabelCols();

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

  var LABEL_META_KEY = 'tkb_adm_label_meta_' + BLOG_ID;

  function loadLabelMetaMap() {
    try {
      var raw = localStorage.getItem(LABEL_META_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) { return {}; }
  }

  function saveLabelMetaMap(map) {
    try { localStorage.setItem(LABEL_META_KEY, JSON.stringify(map || {})); } catch (e) {}
  }

  function getLabelMeta(label) {
    var key = decodeEntities(label || '').trim();
    if (!key) return {};
    var meta = loadLabelMetaMap()[key];
    return (meta && typeof meta === 'object') ? meta : {};
  }

  function setLabelMeta(label, patch, skipSheetSync) {
    var key = decodeEntities(label || '').trim();
    if (!key) return;
    var map = loadLabelMetaMap();
    var now = new Date().toISOString();
    var cur = (map[key] && typeof map[key] === 'object') ? map[key] : {};
    var nextVi = (patch && patch.vi !== undefined) ? String(patch.vi || '').trim() : (cur.vi || getLabelVi(key) || '');
    var nextSlug = (patch && patch.slug !== undefined)
      ? slugifyVi(patch.slug || nextVi || key)
      : (cur.slug || slugifyVi(nextVi || key));
    var nextUrl = buildDefaultLabelUrl(key);
    var nextCanonical = (patch && patch.canonicalUrl !== undefined)
      ? String(patch.canonicalUrl || '').trim()
      : (cur.canonicalUrl || buildDefaultLabelCanonical(nextSlug || key));
    var next = {
      id: cur.id || ('lbl_' + Date.now()),
      label: key,
      vi: nextVi,
      slug: nextSlug,
      url: nextUrl,
      canonicalUrl: nextCanonical,
      published: (patch && patch.published) || cur.published || now,
      updated: now,
      description: (patch && patch.description !== undefined) ? String(patch.description || '').trim() : (cur.description || ''),
      imageUrl: (patch && patch.imageUrl !== undefined) ? String(patch.imageUrl || '').trim() : (cur.imageUrl || ''),
      seoTitle: (patch && patch.seoTitle !== undefined) ? String(patch.seoTitle || '').trim() : (cur.seoTitle || ''),
      seoDesc: (patch && patch.seoDesc !== undefined) ? String(patch.seoDesc || '').trim() : (cur.seoDesc || ''),
      longDescription: (patch && patch.longDescription !== undefined) ? String(patch.longDescription || '') : (cur.longDescription || ''),
      keywords: (patch && patch.keywords !== undefined) ? String(patch.keywords || '').trim() : (cur.keywords || ''),
      seedPostId: (patch && patch.seedPostId !== undefined) ? String(patch.seedPostId || '').trim() : (cur.seedPostId || '')
    };
    if (patch && patch.id) next.id = String(patch.id).trim();
    map[key] = next;
    saveLabelMetaMap(map);

    var viMap = loadLabelViMap();
    if (next.vi) viMap[key] = next.vi;
    else delete viMap[key];
    saveLabelViMap(viMap);

    if (!skipSheetSync && LABEL_VI_SHEET_URL) {
      syncLabelMetaToSheet('save', key, '', next);
    }
    return next;
  }

  function deleteLabelMeta(label, skipSheetSync) {
    var key = decodeEntities(label || '').trim();
    if (!key) return;
    var map = loadLabelMetaMap();
    delete map[key];
    saveLabelMetaMap(map);
    var viMap = loadLabelViMap();
    delete viMap[key];
    saveLabelViMap(viMap);
    if (!skipSheetSync && LABEL_VI_SHEET_URL) {
      syncLabelMetaToSheet('delete', key, '', null);
    }
  }

  function setLabelVi(label, viText, skipSheetSync) {
    setLabelMeta(label, { vi: String(viText || '').trim() }, skipSheetSync);
  }

  function loadLabelViFromSheet() {
    if (!LABEL_VI_SHEET_URL) return Promise.resolve(null);
    var sep = LABEL_VI_SHEET_URL.indexOf('?') === -1 ? '?' : '&';
    var url = LABEL_VI_SHEET_URL + sep + 'action=list&blogId=' + encodeURIComponent(BLOG_ID) + '&t=' + Date.now();
    return fetch(url, { method: 'GET' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.ok) return null;
        var mergedMeta = loadLabelMetaMap();
        var mergedVi = loadLabelViMap();

        if (Array.isArray(data.items)) {
          data.items.forEach(function (it) {
            var cleanK = decodeEntities(it.label || '').trim();
            if (!cleanK) return;
            var prev = (mergedMeta[cleanK] && typeof mergedMeta[cleanK] === 'object') ? mergedMeta[cleanK] : {};
            var itVi = String(it.vi || '').trim();
            var itSlug = slugifyVi(it.slug || itVi || cleanK);
            mergedMeta[cleanK] = {
              id: String(it.id || '').trim(),
              label: cleanK,
              vi: itVi,
              slug: itSlug,
              url: String(it.url || '').trim() || buildDefaultLabelUrl(cleanK),
              canonicalUrl: String(it.canonicalUrl || it.canonical || '').trim() || buildDefaultLabelCanonical(itSlug || cleanK),
              published: String(it.published || '').trim(),
              updated: String(it.updated || '').trim(),
              description: String(it.description || '').trim(),
              imageUrl: String(it.imageUrl || it.image_url || it.labelImage || '').trim(),
              seoTitle: String(it.seoTitle || '').trim(),
              seoDesc: String(it.seoDesc || '').trim(),
              longDescription: String(it.longDescription || it.long_description || '').trim(),
              keywords: String(it.keywords || '').trim(),
              seedPostId: String(it.seedPostId || it.draftPostId || prev.seedPostId || '').trim()
            };
            if (it.vi) mergedVi[cleanK] = String(it.vi).trim();
            else delete mergedVi[cleanK];
          });
        } else if (data.map && typeof data.map === 'object') {
          Object.keys(data.map).forEach(function (k) {
            var cleanK = decodeEntities(k || '').trim();
            var cleanV = String(data.map[k] || '').trim();
            if (!cleanK) return;
            if (cleanV) mergedVi[cleanK] = cleanV;
            else delete mergedVi[cleanK];
          });
        }
        saveLabelMetaMap(mergedMeta);
        saveLabelViMap(mergedVi);
        if (typeof renderLabelsPage === 'function' && activeSection === 'labels') renderLabelsPage();
        if (typeof renderLabelDetail === 'function' && activeSection === 'label-detail' && currentDetailLabel) {
          renderLabelDetail(currentDetailLabel, false);
        }
        return mergedMeta;
      })
      .catch(function () { return null; });
  }

  function syncLabelMetaToSheet(action, label, newLabel, meta) {
    if (!LABEL_VI_SHEET_URL) return Promise.resolve(null);
    var m = meta || getLabelMeta(newLabel || label);
    var payload = {
      action: action || 'save',
      blogId: BLOG_ID,
      id: m.id || '',
      label: decodeEntities(label || '').trim(),
      newLabel: decodeEntities(newLabel || '').trim(),
      vi: String(m.vi || '').trim(),
      slug: slugifyVi(m.slug || m.vi || decodeEntities(newLabel || label || '').trim()),
      url: String(m.url || '').trim() || buildDefaultLabelUrl(newLabel || label),
      canonicalUrl: String(m.canonicalUrl || '').trim(),
      published: m.published || new Date().toISOString(),
      updated: m.updated || new Date().toISOString(),
      description: String(m.description || '').trim(),
      imageUrl: String(m.imageUrl || '').trim(),
      seoTitle: String(m.seoTitle || '').trim(),
      seoDesc: String(m.seoDesc || '').trim(),
      longDescription: String(m.longDescription || ''),
      keywords: String(m.keywords || '').trim(),
      seedPostId: String(m.seedPostId || '').trim()
    };
    return fetch(LABEL_VI_SHEET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; });
  }

  function syncLabelViToSheet(action, label, newLabel, viText) {
    return syncLabelMetaToSheet(action, label, newLabel, { vi: viText });
  }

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

    blogMeta = {
      id: info.id || BLOG_ID,
      title: info.name || info.title || blogMeta.title,
      description: desc,
      url: info.url || blogMeta.url,
      locale: info.locale || blogMeta.locale,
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

  function clearProtectedBlogData() {
    apiLabelsCache = null;
    selectedLabels = Object.create(null);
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
    if (ltb) ltb.innerHTML = '<tr><td colspan="' + getLabelColspan() + '">' + esc(labelState.emptyText) + '</td></tr>';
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
            latestPostId: it.id || '',
            latestPublished: it.published || '',
            url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean)
          };
        }
        map[clean].count += 1;
        if (it.published && (!map[clean].latestPublished || it.published > map[clean].latestPublished)) {
          map[clean].latestPublished = it.published;
          if (it.id) map[clean].latestPostId = it.id;
        } else if (!map[clean].latestPostId && it.id) {
          map[clean].latestPostId = it.id;
        }
      });
    });

    if (apiLabelsCache && typeof apiLabelsCache === 'object') {
      Object.keys(apiLabelsCache).forEach(function (k) {
        if (!map[k]) map[k] = apiLabelsCache[k];
      });
    }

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
                latestPostId: post.id ? String(post.id) : '',
                latestPublished: post.published || '',
                url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean)
              };
            }
            map[clean].count += 1;
            if (post.published && (!map[clean].latestPublished || post.published > map[clean].latestPublished)) {
              map[clean].latestPublished = post.published;
              if (post.id) map[clean].latestPostId = String(post.id);
            } else if (!map[clean].latestPostId && post.id) {
              map[clean].latestPostId = String(post.id);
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

  function extractTokenString(res) {
    if (!res) return '';
    if (typeof res === 'string') return res.trim();
    if (res.access_token) return String(res.access_token).trim();
    if (res.token) return String(res.token).trim();
    if (res.credential) return String(res.credential).trim();
    return '';
  }

  var gisTokenClient = null;
  var gisPendingResolve = null;
  var gisPendingReject = null;

  function ensureGisScriptLoaded() {
    if (window.google && window.google.accounts && window.google.accounts.oauth2) {
      return Promise.resolve(true);
    }
    return new Promise(function (resolve) {
      var existing = document.querySelector('script[data-tkb-gis="1"]');
      if (existing) {
        existing.addEventListener('load', function () { resolve(Boolean(window.google && window.google.accounts && window.google.accounts.oauth2)); });
        existing.addEventListener('error', function () { resolve(false); });
        return;
      }
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.dataset.tkbGis = '1';
      s.onload = function () { resolve(Boolean(window.google && window.google.accounts && window.google.accounts.oauth2)); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  function requestGisBloggerToken(forceInteractive) {
    if (!BLOGGER_OAUTH_CLIENT_ID) {
      return Promise.reject(new Error('Thiếu BLOGGER_OAUTH_CLIENT_ID.'));
    }
    return ensureGisScriptLoaded().then(function (loaded) {
      if (!loaded) {
        throw new Error('Không tải được Google Identity Services (GIS). Kiểm tra chặn script/adblock.');
      }
      return new Promise(function (resolve, reject) {
        if (!gisTokenClient) {
          gisTokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: BLOGGER_OAUTH_CLIENT_ID,
            scope: BLOGGER_OAUTH_SCOPE,
            callback: function (resp) {
              var resFn = gisPendingResolve;
              var rejFn = gisPendingReject;
              gisPendingResolve = null;
              gisPendingReject = null;
              if (!resp || resp.error) {
                if (rejFn) rejFn(new Error((resp && (resp.error_description || resp.error)) || 'Bị từ chối cấp quyền Blogger OAuth.'));
                return;
              }
              if (!resp.access_token) {
                if (rejFn) rejFn(new Error('Không nhận được access_token từ Google OAuth.'));
                return;
              }
              writeCachedBloggerToken(resp.access_token, resp.expires_in || 3300);
              if (resFn) resFn(resp.access_token);
            }
          });
        }
        gisPendingResolve = resolve;
        gisPendingReject = reject;
        try {
          gisTokenClient.requestAccessToken({
            prompt: forceInteractive ? 'consent' : ''
          });
        } catch (err) {
          gisPendingResolve = null;
          gisPendingReject = null;
          reject(err);
        }
      });
    });
  }

  function getBloggerTokenForWrite(forceInteractive) {
    if (!forceInteractive) {
      var existing = readCachedBloggerToken();
      if (existing) return Promise.resolve(existing);
    }
    var authObj = window.tkbAdminAuth;
    var fn = authObj && (
      typeof authObj.getBloggerToken === 'function' ? authObj.getBloggerToken.bind(authObj) :
      typeof authObj.getAccessToken === 'function' ? authObj.getAccessToken.bind(authObj) :
      typeof authObj.getToken === 'function' ? authObj.getToken.bind(authObj) : null
    );

    var tryCall = function (opts) {
      if (!fn) return Promise.reject(new Error('NO_AUTH_FN'));
      try {
        return Promise.resolve(fn(opts));
      } catch (e) {
        return Promise.reject(e);
      }
    };

    return tryCall({ interactive: false, silent: true, prompt: 'none' })
      .catch(function () { return tryCall(false); })
      .then(function (res) {
        var token = extractTokenString(res);
        var expIn = (res && res.expires_in) || 3300;
        if (token) {
          writeCachedBloggerToken(token, expIn);
          return token;
        }
        if (!forceInteractive) return '';
        return tryCall({ interactive: true, prompt: 'consent' })
          .catch(function () { return tryCall(true); })
          .then(function (res2) {
            var t2 = extractTokenString(res2);
            var e2 = (res2 && res2.expires_in) || 3300;
            if (t2) {
              writeCachedBloggerToken(t2, e2);
              return t2;
            }
            return requestGisBloggerToken(true);
          });
      })
      .catch(function (err) {
        if (!forceInteractive) return '';
        if (err && err.message === 'NO_AUTH_FN') {
          return requestGisBloggerToken(true);
        }
        return requestGisBloggerToken(true).catch(function () { throw err; });
      });
  }

  function bloggerUpdatePostLabels(postId, token, transformFn) {
    var cleanId = extractFeedId(postId);
    if (!cleanId) return Promise.reject(new Error('Thiếu ID bài viết.'));
    var endpoint = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) + '/posts/' + encodeURIComponent(cleanId);

    return fetch(endpoint, {
      headers: { Authorization: 'Bearer ' + token }
    }).then(function (res) {
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) clearCachedBloggerToken();
        throw new Error('Không đọc được bài ' + cleanId + ' (HTTP ' + res.status + ').');
      }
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
          if (putRes.status === 401 || putRes.status === 403) clearCachedBloggerToken();
          throw new Error('Không cập nhật được bài ' + cleanId + ' (HTTP ' + putRes.status + ').');
        }
        return putRes.json();
      });
    });
  }

  /* Tạo bài nháp ẩn trên Blogger API v3 để giữ nhãn tồn tại */
  function createDraftSeedPostForLabel(labelName, viName) {
    var clean = decodeEntities(labelName || '').trim();
    var vi = String(viName || '').trim();
    var endpoint = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) + '/posts?isDraft=true';
    var titleText = '[Auto Label] ' + (vi ? (clean + ' - ' + vi) : clean);
    var contentHtml = '<p>Bài nháp tự động tạo để giữ nhãn <strong>' + esc(clean) + '</strong> trên Blogger.</p>';

    var attemptCreate = function (token, allowRetry) {
      return fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          kind: 'blogger#post',
          blog: { id: String(BLOG_ID) },
          title: titleText,
          content: contentHtml,
          labels: [clean]
        })
      }).then(function (res) {
        if (res.status === 401 && allowRetry) {
          clearCachedBloggerToken();
          return getBloggerTokenForWrite(true).then(function (freshToken) {
            if (!freshToken) throw new Error('Không có OAuth token Blogger để tạo bài nháp giữ nhãn.');
            return attemptCreate(freshToken, false);
          });
        }
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) clearCachedBloggerToken();
          throw new Error('Không tạo được bài nháp giữ nhãn (HTTP ' + res.status + ').');
        }
        return res.json();
      });
    };

    return getBloggerTokenForWrite(false).then(function (cached) {
      if (cached) return attemptCreate(cached, true);
      return getBloggerTokenForWrite(false).then(function (t) { return t || getBloggerTokenForWrite(true); }).then(function (token) {
        if (!token) throw new Error('Không có OAuth token Blogger để tạo bài nháp giữ nhãn.');
        return attemptCreate(token, false);
      });
    });
  }

  function createLabel(labelName, viName, options) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return Promise.reject(new Error('Vui lòng nhập tên nhãn.'));
    var opts = options || {};
    var createDraft = Boolean(opts.createDraft);

    var finalizeLocal = function (draftPost) {
      var seedId = draftPost && draftPost.id ? String(draftPost.id) : '';
      if (!apiLabelsCache || typeof apiLabelsCache !== 'object') apiLabelsCache = Object.create(null);
      if (!apiLabelsCache[clean]) {
        apiLabelsCache[clean] = {
          label: clean,
          count: seedId ? 1 : 0,
          latestPostId: seedId,
          latestPublished: (draftPost && draftPost.published) || new Date().toISOString(),
          url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean)
        };
      } else if (seedId) {
        apiLabelsCache[clean].latestPostId = seedId;
        apiLabelsCache[clean].count = Math.max(1, Number(apiLabelsCache[clean].count || 0));
      }

      var patch = {};
      if (viName) patch.vi = String(viName).trim();
      if (seedId) patch.seedPostId = seedId;
      if (Object.keys(patch).length) setLabelMeta(clean, patch);

      collectPostLabels();
      renderLabelsPage();
      document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
      return {
        label: clean,
        seedPostId: seedId,
        draftPost: draftPost || null
      };
    };

    if (!createDraft) {
      return Promise.resolve(finalizeLocal(null));
    }

    return createDraftSeedPostForLabel(clean, viName).then(function (draftPost) {
      return finalizeLocal(draftPost);
    });
  }

  function addLabelToPost(postId, labelName) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var cleanLabel = String(labelName || '').trim();
    var cleanId = extractFeedId(postId);
    if (!cleanId || !cleanLabel) return Promise.reject(new Error('Vui lòng nhập đủ ID bài viết và tên nhãn.'));

    return getBloggerTokenForWrite(false).then(function (t) { return t || getBloggerTokenForWrite(true); }).then(function (token) {
      if (!token) throw new Error('Không có OAuth token Blogger để cập nhật bài viết.');
      return bloggerUpdatePostLabels(cleanId, token, function (labels) {
        if (labels.indexOf(cleanLabel) === -1) labels.push(cleanLabel);
        return labels;
      });
    }).then(function (updated) {
      var local = feedState.posts.items.find(function (it) { return it.id === cleanId; });
      if (local && Array.isArray(updated.labels)) local.labels = updated.labels.slice();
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
    var seenIds = Object.create(null);
    var posts = [];
    function fetchStatus(status, pageToken) {
      var url = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) +
        '/posts?maxResults=500&fields=nextPageToken,items(id,title,published,labels,status)';
      if (token && status) url += '&status=' + encodeURIComponent(status);
      if (!token) url += '&key=' + encodeURIComponent(BLOGGER_API_KEY);
      if (pageToken) url += '&pageToken=' + encodeURIComponent(pageToken);
      return fetch(url, { headers: headers }).then(function (r) {
        if (!r.ok) {
          if (r.status === 401 || r.status === 403) clearCachedBloggerToken();
          throw new Error('Không tải được danh sách bài viết (HTTP ' + r.status + ').');
        }
        return r.json();
      }).then(function (data) {
        if (data && Array.isArray(data.items)) {
          data.items.forEach(function (p) {
            var pid = String(p.id);
            if (seenIds[pid]) return;
            seenIds[pid] = true;
            posts.push({
              id: pid,
              title: decodeEntities(p.title || ''),
              published: p.published || '',
              status: p.status || 'LIVE',
              labels: Array.isArray(p.labels) ? p.labels.slice() : []
            });
          });
        }
        if (data && data.nextPageToken) return fetchStatus(status, data.nextPageToken);
      });
    }
    if (!token) return fetchStatus('', '').then(function () { return posts; });
    return fetchStatus('LIVE', '')
      .then(function () { return fetchStatus('DRAFT', ''); })
      .then(function () { return posts; });
  }

  function isLabelMatch(rawLbl, targetOld) {
    var raw = String(rawLbl || '');
    var dec = decodeEntities(raw).trim();
    var tgt = decodeEntities(targetOld).trim();
    return raw === targetOld || raw.trim() === targetOld || dec === tgt || raw.toLowerCase() === tgt.toLowerCase();
  }

  function bloggerDeletePost(postId, token) {
    var cleanId = extractFeedId(postId);
    if (!cleanId) return Promise.resolve(false);
    var endpoint = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) + '/posts/' + encodeURIComponent(cleanId);
    return fetch(endpoint, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + token }
    }).then(function (res) {
      if (res.status === 404) return true;
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) clearCachedBloggerToken();
        throw new Error('Không xóa được bài nháp ' + cleanId + ' (HTTP ' + res.status + ').');
      }
      return true;
    });
  }

  function isAutoLabelSeedPost(post, targetLabel) {
    var title = String((post && post.title) || '');
    var status = String((post && post.status) || '').toUpperCase();
    var meta = getLabelMeta(targetLabel);
    if (meta && meta.seedPostId && String(meta.seedPostId) === String(post.id)) return true;
    return status === 'DRAFT' && title.indexOf('[Auto Label]') === 0 &&
      Array.isArray(post.labels) && post.labels.some(function (l) { return isLabelMatch(l, targetLabel); });
  }

  function batchUpdateLabel(oldLabel, newLabel) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var targetOld = String(oldLabel || '').trim();
    var targetNew = typeof newLabel === 'string' ? newLabel.trim() : null;
    if (!targetOld) return Promise.reject(new Error('Thiếu tên nhãn cần xử lý.'));
    if (targetNew !== null && !targetNew) return Promise.reject(new Error('Tên nhãn mới không được để trống.'));

    setMsg('info', targetNew === null ? 'Đang xử lý xóa nhãn...' : 'Đang lấy OAuth token & quét toàn bộ bài viết...', 0);
    return getBloggerTokenForWrite(false).then(function (t) { return t || getBloggerTokenForWrite(true); }).then(function (token) {
      if (!token && targetNew === null) {
        var localAffected = (feedState.posts.items || []).filter(function (p) {
          return Array.isArray(p.labels) && p.labels.some(function (l) { return isLabelMatch(l, targetOld); });
        });
        localAffected.forEach(function (p) {
          p.labels = (p.labels || []).filter(function (lbl) { return !isLabelMatch(lbl, targetOld); });
        });
        if (apiLabelsCache && apiLabelsCache[targetOld]) delete apiLabelsCache[targetOld];
        delete selectedLabels[targetOld];
        collectPostLabels();
        renderLabelsPage();
        renderFeedPage('posts');
        document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
        return { count: localAffected.length, affected: localAffected, localOnly: true };
      }
      if (!token) throw new Error('Không có OAuth token Blogger để sửa nhãn hàng loạt.');
      return fetchAllPostsForLabelBatch(token).then(function (allPosts) {
        var affected = allPosts.filter(function (p) {
          return Array.isArray(p.labels) && p.labels.some(function (l) { return isLabelMatch(l, targetOld); });
        });
        if (!affected.length) {
          if (apiLabelsCache && apiLabelsCache[targetOld] && targetNew === null) {
            delete apiLabelsCache[targetOld];
            delete selectedLabels[targetOld];
            collectPostLabels();
            renderLabelsPage();
          }
          setMsg('info', 'Không tìm thấy bài viết nào gắn nhãn "' + targetOld + '".');
          return { count: 0, affected: [] };
        }
        var doneCount = 0;
        var chain = Promise.resolve();
        var deletedDrafts = 0;
        affected.forEach(function (postItem) {
          chain = chain.then(function () {
            if (targetNew === null && isAutoLabelSeedPost(postItem, targetOld)) {
              setMsg('info', 'Đang xóa bài nháp giữ nhãn (' + (doneCount + 1) + '/' + affected.length + ')...', 0);
              return bloggerDeletePost(postItem.id, token).then(function () {
                deletedDrafts++;
                doneCount++;
              });
            }
            setMsg('info', (targetNew !== null ? 'Đang đổi nhãn ' : 'Đang xóa nhãn ') + '(' + (doneCount + 1) + '/' + affected.length + ')...', 0);
            return bloggerUpdatePostLabels(postItem.id, token, function (labels) {
              var out = [];
              var seen = Object.create(null);
              labels.forEach(function (lbl) {
                var rawLbl = String(lbl || '');
                var mapped = isLabelMatch(rawLbl, targetOld) ? targetNew : rawLbl;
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
          if (targetNew === null) {
            var meta = getLabelMeta(targetOld);
            var seedId = meta && meta.seedPostId ? extractFeedId(meta.seedPostId) : '';
            var cleanupPromise = seedId
              ? bloggerDeletePost(seedId, token).catch(function () { return false; })
              : Promise.resolve(false);
            return cleanupPromise.then(function () {
              deleteLabelMeta(targetOld, true);
              apiLabelsCache = null;
              delete selectedLabels[targetOld];
              feedState.posts.items = (feedState.posts.items || []).filter(function (it) {
                return !isAutoLabelSeedPost(it, targetOld) && (!seedId || extractFeedId(it.id) !== seedId);
              });
              return fetchLabelsViaBloggerApi().then(function () {
                collectPostLabels();
                renderLabelsPage();
                renderFeedPage('posts');
                document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
                return { count: doneCount, deletedDrafts: deletedDrafts, affected: affected };
              });
            });
          }
          apiLabelsCache = null;
          delete selectedLabels[targetOld];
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

  function exportLabelsCsv() {
    var data = getPostLabelsData({ sort: true });
    var rows = [['Label', 'Vietnamese', 'PostCount', 'SeedPostId', 'LatestPublished', 'URL']];
    data.counts.forEach(function (row) {
      var meta = getLabelMeta(row.label);
      rows.push([
        row.label,
        meta.vi || getLabelVi(row.label),
        String(row.count),
        meta.seedPostId || '',
        row.latestPublished || '',
        row.url || ''
      ]);
    });
    var csv = '\uFEFF' + rows.map(function (r) {
      return r.map(function (c) {
        return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'tkb-labels-' + BLOG_ID + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setMsg('success', 'Đã xuất ' + data.counts.length + ' nhãn ra file CSV.');
  }

  function getSelectedLabelNames() {
    return Object.keys(selectedLabels).filter(function (k) { return Boolean(selectedLabels[k]); });
  }

  function updateBatchActionBar() {
    var bar = document.getElementById('tkb-label-batch-bar');
    if (!bar) return;
    var names = getSelectedLabelNames();
    var countEl = bar.querySelector('#tkb-label-batch-count');
    if (countEl) countEl.textContent = String(names.length);
    bar.hidden = names.length === 0;
  }

  function buildDraftSeedPreview(labelName, viName) {
    var clean = decodeEntities(labelName || '').trim() || '<ten-nhan>';
    var vi = String(viName || '').trim();
    var title = '[Auto Label] ' + (vi ? (clean + ' - ' + vi) : clean);
    var labelUrl = buildDefaultLabelUrl(clean) || (BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean));
    var draftManageUrl = 'https://www.blogger.com/blog/posts/' + encodeURIComponent(BLOG_ID) + '?q=status:draft';
    return {
      title: title,
      labelUrl: labelUrl,
      draftManageUrl: draftManageUrl
    };
  }

  /* Inline Form Panel for Create / Add Label (có tùy chọn tạo kèm bài nháp giữ nhãn) */
  function ensureLabelInlineForm() {
    var sec = sections.labels;
    if (!sec) return null;
    var panel = document.getElementById('tkb-label-inline-form');
    if (panel) return panel;

    var card = sec.querySelector('.tkb-card');
    if (!card) return null;

    panel = document.createElement('div');
    panel.id = 'tkb-label-inline-form';
    panel.hidden = true;
    panel.style.cssText = 'margin-bottom:12px;padding:14px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;';
    panel.innerHTML =
      '<form id="tkb-lbl-inline-form-el" style="display:flex;flex-direction:column;gap:10px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
          '<strong id="tkb-lbl-inline-title" style="font-size:14px;color:#0f172a;">Tạo nhãn mới</strong>' +
          '<button type="button" id="tkb-lbl-inline-close" class="tkb-btn tkb-btn-sm">Đóng</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;">' +
          '<label id="tkb-lbl-inline-postid-wrap" style="display:none;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;">' +
            '<span>ID hoặc link bài viết *</span>' +
            '<input id="tkb-lbl-inline-postid" type="text" placeholder="Ví dụ: 1234567890123456789" />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;">' +
            '<span>Tên nhãn *</span>' +
            '<input id="tkb-lbl-inline-name" type="text" placeholder="Ví dụ: Phần mềm, WordPress..." />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:600;">' +
            '<span>Việt hóa (tùy chọn)</span>' +
            '<input id="tkb-lbl-inline-vi" type="text" placeholder="Tên hiển thị nội bộ" />' +
          '</label>' +
        '</div>' +
        '<label id="tkb-lbl-inline-draft-wrap" style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:500;color:#334155;cursor:pointer;width:fit-content;">' +
          '<input id="tkb-lbl-inline-create-draft" type="checkbox" checked />' +
          '<span>Tạo kèm bài nháp giữ nhãn trên Blogger (khuyên dùng để nhãn xuất hiện thật)</span>' +
        '</label>' +
        '<div id="tkb-lbl-inline-preview" style="padding:10px 12px;border-radius:8px;border:1px dashed #94a3b8;background:#ffffff;font-size:12.5px;color:#334155;display:flex;flex-direction:column;gap:4px;">' +
          '<div><strong>Xem trước tên bài nháp:</strong> <code id="tkb-lbl-preview-title" style="color:#0f172a;"></code></div>' +
          '<div><strong>Link nhãn dự kiến:</strong> <a id="tkb-lbl-preview-label-url" href="#" target="_blank" rel="noopener noreferrer" style="color:#185c98;word-break:break-all;"></a></div>' +
          '<div><strong>Quản lý nháp Blogger:</strong> <a id="tkb-lbl-preview-draft-url" href="#" target="_blank" rel="noopener noreferrer" style="color:#475569;word-break:break-all;"></a></div>' +
        '</div>' +
        '<div id="tkb-lbl-inline-err" style="display:none;color:#b91c1c;font-size:12.5px;"></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="submit" id="tkb-lbl-inline-submit" class="tkb-btn tkb-btn-primary tkb-btn-sm">Lưu</button>' +
          '<button type="button" id="tkb-lbl-inline-cancel" class="tkb-btn tkb-btn-sm">Hủy</button>' +
        '</div>' +
      '</form>';

    var batchBar = document.getElementById('tkb-label-batch-bar');
    if (batchBar && batchBar.parentNode === card) {
      card.insertBefore(panel, batchBar);
    } else {
      card.insertBefore(panel, card.firstChild);
    }

    var closeInline = function () {
      if (labelBusy) return;
      panel.hidden = true;
      panel.dataset.mode = '';
    };

    panel.querySelector('#tkb-lbl-inline-close').addEventListener('click', closeInline);
    panel.querySelector('#tkb-lbl-inline-cancel').addEventListener('click', closeInline);

    var updateInlinePreview = function () {
      var previewBox = panel.querySelector('#tkb-lbl-inline-preview');
      if (!previewBox) return;
      var mode = panel.dataset.mode || 'create';
      var draftCb = panel.querySelector('#tkb-lbl-inline-create-draft');
      var showBox = mode !== 'add' && (!draftCb || draftCb.checked);
      previewBox.hidden = !showBox;
      if (!showBox) return;
      var nameVal = (panel.querySelector('#tkb-lbl-inline-name').value || '').trim();
      var viVal = (panel.querySelector('#tkb-lbl-inline-vi').value || '').trim();
      var info = buildDraftSeedPreview(nameVal, viVal);
      var titleEl = panel.querySelector('#tkb-lbl-preview-title');
      var lblUrlEl = panel.querySelector('#tkb-lbl-preview-label-url');
      var draftUrlEl = panel.querySelector('#tkb-lbl-preview-draft-url');
      if (titleEl) titleEl.textContent = info.title;
      if (lblUrlEl) {
        lblUrlEl.textContent = info.labelUrl;
        lblUrlEl.href = info.labelUrl;
      }
      if (draftUrlEl) {
        draftUrlEl.textContent = info.draftManageUrl;
        draftUrlEl.href = info.draftManageUrl;
      }
    };

    panel.querySelector('#tkb-lbl-inline-name').addEventListener('input', updateInlinePreview);
    panel.querySelector('#tkb-lbl-inline-vi').addEventListener('input', updateInlinePreview);
    panel.querySelector('#tkb-lbl-inline-create-draft').addEventListener('change', updateInlinePreview);

    panel.querySelector('#tkb-lbl-inline-form-el').addEventListener('submit', function (e) {
      e.preventDefault();
      if (labelBusy || !requireAdmin(true)) return;
      var mode = panel.dataset.mode || 'create';
      var nameVal = (panel.querySelector('#tkb-lbl-inline-name').value || '').trim();
      var viVal = (panel.querySelector('#tkb-lbl-inline-vi').value || '').trim();
      var postIdVal = (panel.querySelector('#tkb-lbl-inline-postid').value || '').trim();
      var createDraft = Boolean((panel.querySelector('#tkb-lbl-inline-create-draft') || {}).checked);
      var errEl = panel.querySelector('#tkb-lbl-inline-err');
      var submitBtn = panel.querySelector('#tkb-lbl-inline-submit');

      errEl.style.display = 'none';
      if (!nameVal || (mode === 'add' && !postIdVal)) {
        errEl.textContent = mode === 'add' ? 'Vui lòng nhập đủ ID bài viết và tên nhãn.' : 'Vui lòng nhập tên nhãn.';
        errEl.style.display = 'block';
        return;
      }

      labelBusy = true;
      submitBtn.disabled = true;
      if (mode !== 'add' && createDraft) {
        setMsg('info', 'Đang tạo bài nháp giữ nhãn "' + nameVal + '" trên Blogger...', 0);
      }

      var promise = mode === 'add'
        ? addLabelToPost(postIdVal, nameVal).then(function () {
            if (viVal) setLabelVi(nameVal, viVal);
            renderLabelsPage();
            setMsg('success', 'Đã gắn nhãn "' + nameVal + '" vào bài ' + extractFeedId(postIdVal) + '.');
          })
        : createLabel(nameVal, viVal, { createDraft: createDraft }).then(function (res) {
            if (res && res.seedPostId) {
              setMsg('success', 'Đã tạo nhãn "' + nameVal + '" kèm bài nháp giữ nhãn (ID: ' + res.seedPostId + ').');
            } else {
              setMsg('success', 'Đã tạo nhãn "' + nameVal + '" (metadata cục bộ/Sheet).');
            }
          });

      promise.then(function () {
        panel.hidden = true;
      }).catch(function (err) {
        errEl.textContent = err && err.message ? err.message : 'Thao tác thất bại.';
        errEl.style.display = 'block';
      }).finally(function () {
        labelBusy = false;
        submitBtn.disabled = false;
      });
    });

    return panel;
  }

  function openLabelInlineForm(mode, presetName) {
    if (!requireAdmin(true)) return;
    var panel = ensureLabelInlineForm();
    if (!panel) return;
    var isAdd = mode === 'add';
    panel.dataset.mode = isAdd ? 'add' : 'create';
    panel.querySelector('#tkb-lbl-inline-title').textContent = isAdd ? 'Gắn nhãn vào bài viết' : 'Tạo nhãn mới';
    panel.querySelector('#tkb-lbl-inline-postid-wrap').style.display = isAdd ? 'flex' : 'none';
    panel.querySelector('#tkb-lbl-inline-draft-wrap').style.display = isAdd ? 'none' : 'inline-flex';
    var draftCb = panel.querySelector('#tkb-lbl-inline-create-draft');
    if (draftCb) draftCb.checked = true;
    panel.querySelector('#tkb-lbl-inline-postid').value = '';
    panel.querySelector('#tkb-lbl-inline-name').value = presetName || '';
    panel.querySelector('#tkb-lbl-inline-vi').value = presetName ? getLabelVi(presetName) : '';
    panel.querySelector('#tkb-lbl-inline-err').style.display = 'none';
    panel.querySelector('#tkb-lbl-inline-submit').textContent = isAdd ? 'Gắn nhãn' : 'Tạo nhãn';
    panel.hidden = false;
    var focusEl = isAdd ? panel.querySelector('#tkb-lbl-inline-postid') : panel.querySelector('#tkb-lbl-inline-name');
    if (focusEl) focusEl.focus();
    var nameInp = panel.querySelector('#tkb-lbl-inline-name');
    if (nameInp) nameInp.dispatchEvent(new Event('input'));
  }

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
            '<h3 style="margin:0;">Chi tiết &amp; form chỉnh sửa nhãn</h3>' +
            '<div id="tkb-lbl-seed-post-info" style="margin-top:4px;font-size:12.5px;color:#475569;"></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="tkb-btn" data-back="labels">← Quay lại danh sách nhãn</button>' +
            '<button type="button" class="tkb-btn" id="tkb-lbl-detail-scan">Quét đủ bài viết</button>' +
          '</div>' +
        '</div>' +
        '<form id="tkb-lbl-edit-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-bottom:12px;padding:12px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc;">' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
            '<span>Tên nhãn (nhập để đổi hàng loạt trên Blogger)</span>' +
            '<input id="tkb-lbl-rename-input" type="text" placeholder="Tên nhãn..." />' +
            '<input id="tkb-lbl-orig-name" type="hidden" />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">' +
            '<span>Tên Việt hóa (hiển thị nội bộ)</span>' +
            '<input id="tkb-lbl-vi-input" type="text" placeholder="Ví dụ: Phần mềm, Giao diện..." />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;grid-column:1/-1;">' +
            '<span>URL gốc Blogger (tự sinh theo tên nhãn, chỉ đọc)</span>' +
            '<input id="tkb-lbl-url-input" type="url" readonly aria-readonly="true" style="background:#e2e8f0;color:#475569;cursor:not-allowed;" placeholder="https://www.thietkeblogspot.com/search/label/..." />' +
          '</label>' +
          '<div style="display:flex;flex-direction:column;gap:6px;font-size:13px;grid-column:1/-1;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<label for="tkb-lbl-image-url-input" style="font-weight:600;margin:0;">URL ảnh nhãn (lưu Sheet · Page ID: ' + UPLOAD_PAGE_ID + ')</label>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-lbl-upload-embed-toggle">Nhúng trang upload</button>' +
                '<a class="tkb-btn tkb-btn-sm" id="tkb-lbl-upload-open-link" href="' + esc(UPLOAD_PAGE_DEFAULT_URL) + '" target="_blank" rel="noopener noreferrer">Mở trang upload</a>' +
                '<a class="tkb-btn tkb-btn-sm" href="' + esc(UPLOAD_PAGE_EDIT_URL) + '" target="_blank" rel="noopener noreferrer">Sửa Page trên Blogger</a>' +
              '</div>' +
            '</div>' +
            '<input id="tkb-lbl-image-url-input" type="url" placeholder="https://.../anh-nhan.jpg" />' +
            '<div id="tkb-lbl-upload-embed-wrap" hidden style="border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;background:#fff;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 10px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;font-size:12px;">' +
                '<span>Khung nhúng trang upload (nhận link qua postMessage / localStorage)</span>' +
                '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-lbl-upload-insert-longdesc">Chèn URL hiện tại vào mô tả dài</button>' +
              '</div>' +
              '<iframe id="tkb-lbl-upload-iframe" src="about:blank" loading="lazy" style="width:100%;height:340px;border:0;display:block;"></iframe>' +
            '</div>' +
          '</div>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;grid-column:1/-1;">' +
            '<span>Mô tả nhãn</span>' +
            '<textarea id="tkb-lbl-desc-input" rows="3" placeholder="Mô tả ngắn gọn về chuyên mục / nhãn này..."></textarea>' +
          '</label>' +
          '<div style="display:flex;flex-direction:column;gap:6px;font-size:13px;grid-column:1/-1;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span style="font-weight:600;">Mô tả nhãn dài (CKEditor · Hỗ trợ HTML, CSS, JS, lưu Sheet)</span>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-lbl-longdesc-insert-img">Chèn URL ảnh</button>' +
                '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-lbl-longdesc-mode-editor">Soạn thảo CKEditor</button>' +
                '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-lbl-longdesc-mode-code">Code HTML/CSS/JS</button>' +
              '</div>' +
            '</div>' +
            '<div id="tkb-lbl-longdesc-img-bar" hidden style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:8px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:8px;">' +
              '<input id="tkb-lbl-longdesc-img-url" type="url" placeholder="Dán URL ảnh để chèn vào mô tả dài..." style="flex:1;min-width:220px;" />' +
              '<button type="button" class="tkb-btn tkb-btn-primary tkb-btn-sm" id="tkb-lbl-longdesc-img-apply">Chèn ảnh</button>' +
              '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-lbl-longdesc-img-cancel">Hủy</button>' +
            '</div>' +
            '<div id="tkb-lbl-longdesc-editor-wrap" style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">' +
              '<div id="tkb-lbl-longdesc-editor"></div>' +
            '</div>' +
            '<textarea id="tkb-lbl-longdesc-code" rows="16" hidden spellcheck="false" style="min-height:380px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12.5px;line-height:1.5;background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;" placeholder="&lt;style&gt;...&lt;/style&gt;&#10;&lt;div class=&quot;box&quot;&gt;Nội dung HTML...&lt;/div&gt;&#10;&lt;script&gt;...&lt;/script&gt;"></textarea>' +
          '</div>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;grid-column:1/-1;">' +
            '<span>SEO Title</span>' +
            '<input id="tkb-lbl-seo-title-input" type="text" placeholder="Tiêu đề SEO cho trang nhãn..." />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;grid-column:1/-1;">' +
            '<span>SEO Mô tả nhãn</span>' +
            '<textarea id="tkb-lbl-seo-desc-input" rows="3" placeholder="Thẻ meta description cho trang nhãn..."></textarea>' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;grid-column:1/-1;">' +
            '<span>Keywords (từ khóa SEO)</span>' +
            '<input id="tkb-lbl-keywords-input" type="text" placeholder="Từ khóa cách nhau dấu phẩy..." />' +
          '</label>' +
          '<div style="grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="submit" class="tkb-btn tkb-btn-primary" id="tkb-lbl-form-save">Lưu thay đổi</button>' +
          '</div>' +
        '</form>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;padding-top:10px;border-top:1px solid #e2e8f0;">' +
          '<div>' +
            '<div style="font-weight:600;margin-bottom:6px;">Gắn nhãn này hàng loạt cho nhiều bài</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              '<input id="tkb-lbl-bulk-ids" type="text" placeholder="ID hoặc link bài, cách nhau dấu phẩy..." style="flex:1;min-width:160px;" />' +
              '<button type="button" class="tkb-btn" id="tkb-lbl-bulk-add">Thêm hàng loạt</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<div style="font-weight:600;margin-bottom:6px;">Xóa nhãn khỏi toàn bộ bài viết</div>' +
            '<div class="tkb-lbl-delete-row">' +
              '<button type="button" class="tkb-btn tkb-btn-danger tkb-lbl-btn-sm" id="tkb-lbl-delete-apply">Xóa nhãn hàng loạt</button>' +
              '<label class="tkb-lbl-keep-vi-label" for="tkb-lbl-keep-vi">' +
                '<input id="tkb-lbl-keep-vi" type="checkbox" checked />' +
                '<span>Giữ bản Việt hóa</span>' +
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

  var lblCkEditorInstance = null;
  var lblCkEditorLoading = null;
  var lblLongDescMode = 'editor';

  function loadCkEditorScript() {
    if (window.ClassicEditor) return Promise.resolve(window.ClassicEditor);
    if (lblCkEditorLoading) return lblCkEditorLoading;
    lblCkEditorLoading = new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-tkb-ckeditor="1"]');
      if (existing) {
        existing.addEventListener('load', function () { resolve(window.ClassicEditor || null); });
        existing.addEventListener('error', reject);
        return;
      }
      var s = document.createElement('script');
      s.src = 'https://cdn.ckeditor.com/ckeditor5/41.4.2/classic/ckeditor.js';
      s.async = true;
      s.dataset.tkbCkeditor = '1';
      s.onload = function () { resolve(window.ClassicEditor || null); };
      s.onerror = function () { reject(new Error('Không tải được CKEditor 5.')); };
      document.head.appendChild(s);
    });
    return lblCkEditorLoading;
  }

  function setLongDescMode(mode, secEl) {
    var sec = secEl || labelDetailSectionEl;
    if (!sec) return;
    lblLongDescMode = mode === 'code' ? 'code' : 'editor';
    var editorWrap = sec.querySelector('#tkb-lbl-longdesc-editor-wrap');
    var codeTa = sec.querySelector('#tkb-lbl-longdesc-code');
    var btnEditor = sec.querySelector('#tkb-lbl-longdesc-mode-editor');
    var btnCode = sec.querySelector('#tkb-lbl-longdesc-mode-code');

    if (lblLongDescMode === 'code') {
      if (lblCkEditorInstance && codeTa) {
        codeTa.value = lblCkEditorInstance.getData();
      }
      if (editorWrap) editorWrap.hidden = true;
      if (codeTa) codeTa.hidden = false;
      if (btnEditor) btnEditor.classList.remove('tkb-btn-primary');
      if (btnCode) btnCode.classList.add('tkb-btn-primary');
    } else {
      var htmlVal = codeTa ? codeTa.value : '';
      if (editorWrap) editorWrap.hidden = false;
      if (codeTa) codeTa.hidden = true;
      if (btnEditor) btnEditor.classList.add('tkb-btn-primary');
      if (btnCode) btnCode.classList.remove('tkb-btn-primary');
      initLongDescCkEditor(htmlVal, sec);
    }
  }

  function initLongDescCkEditor(initialHtml, secEl) {
    var sec = secEl || labelDetailSectionEl;
    if (!sec) return;
    var host = sec.querySelector('#tkb-lbl-longdesc-editor');
    var codeTa = sec.querySelector('#tkb-lbl-longdesc-code');
    if (!host) return;

    if (lblCkEditorInstance) {
      if (typeof initialHtml === 'string') lblCkEditorInstance.setData(initialHtml);
      return;
    }

    loadCkEditorScript().then(function (ClassicEditor) {
      if (!ClassicEditor || lblCkEditorInstance || !document.body.contains(host)) return;
      return ClassicEditor.create(host, {
        htmlSupport: {
          allow: [
            { name: /.*/, attributes: true, classes: true, styles: true }
          ]
        }
      }).then(function (editor) {
        lblCkEditorInstance = editor;
        var seed = typeof initialHtml === 'string' ? initialHtml : (codeTa ? codeTa.value : '');
        if (seed) editor.setData(seed);
        editor.model.document.on('change:data', function () {
          if (codeTa && lblLongDescMode === 'editor') {
            codeTa.value = editor.getData();
          }
        });
      });
    }).catch(function () {
      if (codeTa) {
        codeTa.hidden = false;
      }
    });
  }

  function getLongDescValue(secEl) {
    var sec = secEl || labelDetailSectionEl;
    if (!sec) return '';
    var codeTa = sec.querySelector('#tkb-lbl-longdesc-code');
    if (lblLongDescMode === 'code') {
      return codeTa ? codeTa.value : '';
    }
    if (lblCkEditorInstance) {
      return lblCkEditorInstance.getData();
    }
    return codeTa ? codeTa.value : '';
  }

  function setLongDescValue(val, secEl) {
    var sec = secEl || labelDetailSectionEl;
    if (!sec) return;
    var html = String(val == null ? '' : val);
    var codeTa = sec.querySelector('#tkb-lbl-longdesc-code');
    if (codeTa) codeTa.value = html;
    if (lblCkEditorInstance) {
      lblCkEditorInstance.setData(html);
    } else {
      initLongDescCkEditor(html, sec);
    }
  }

  function resolveUploadPageUrl() {
    var pages = (feedState && feedState.pages && feedState.pages.items) || [];
    var matched = pages.find(function (p) {
      return String(p.id || '').trim() === UPLOAD_PAGE_ID ||
        String(p.url || '').indexOf(UPLOAD_PAGE_ID) !== -1;
    });
    if (matched && matched.url) return matched.url;
    var custom = (window.tkbAdminAuth && window.tkbAdminAuth.uploadPageUrl) || '';
    return sanitizeUrl(custom) || UPLOAD_PAGE_DEFAULT_URL;
  }

  function applyUploadedImageUrl(rawUrl, targetMode, secEl) {
    var sec = secEl || labelDetailSectionEl;
    if (!sec) return;
    var clean = sanitizeUrl(rawUrl) || String(rawUrl || '').trim();
    if (!clean) return;
    var imgInp = sec.querySelector('#tkb-lbl-image-url-input');
    if (imgInp) imgInp.value = clean;
    if (targetMode === 'longdesc') {
      insertImageUrlIntoLongDesc(clean, sec);
      setMsg('success', 'Đã nhận URL ảnh từ trang upload và chèn vào Mô tả nhãn dài.');
    } else {
      setMsg('success', 'Đã nhận URL ảnh từ trang upload vào URL ảnh nhãn.');
    }
  }

  function insertImageUrlIntoLongDesc(imgUrl, secEl) {
    var sec = secEl || labelDetailSectionEl;
    if (!sec) return;
    var cleanUrl = sanitizeUrl(imgUrl) || String(imgUrl || '').trim();
    if (!cleanUrl) return;
    var imgTag = '<img src="' + esc(cleanUrl) + '" alt="" style="max-width:100%;height:auto;" />';
    var codeTa = sec.querySelector('#tkb-lbl-longdesc-code');
    if (lblLongDescMode === 'code' && codeTa) {
      var start = codeTa.selectionStart || 0;
      var end = codeTa.selectionEnd || 0;
      var cur = codeTa.value || '';
      codeTa.value = cur.slice(0, start) + imgTag + cur.slice(end);
      codeTa.focus();
      return;
    }
    if (lblCkEditorInstance) {
      lblCkEditorInstance.model.change(function (writer) {
        var viewFragment = lblCkEditorInstance.data.processor.toView(imgTag);
        var modelFragment = lblCkEditorInstance.data.toModel(viewFragment);
        lblCkEditorInstance.model.insertContent(modelFragment);
      });
      if (codeTa) codeTa.value = lblCkEditorInstance.getData();
    } else if (codeTa) {
      codeTa.value = (codeTa.value || '') + imgTag;
    }
  }

  function renderLabelDetail(labelName, focusEdit) {
    var sec = ensureLabelDetailSection();
    var clean = decodeEntities(labelName || '').trim();
    currentDetailLabel = clean;

    var matching = feedState.posts.items.filter(function (it) {
      return Array.isArray(it.labels) && it.labels.indexOf(clean) !== -1;
    });
    var meta = getLabelMeta(clean);
    var viText = meta.vi || getLabelVi(clean);
    var url = meta.url || (BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean));

    var seedInfoEl = sec.querySelector('#tkb-lbl-seed-post-info');
    if (seedInfoEl) {
      var infoParts = [];
      if (meta.id) {
        infoParts.push('ID nhãn: <button type="button" class="tkb-id-pill" data-copy="' + esc(meta.id) + '">' + esc(meta.id) + '</button>');
      }
      if (meta.seedPostId) {
        infoParts.push('Bài nháp giữ nhãn: <button type="button" class="tkb-id-pill" data-copy="' + esc(meta.seedPostId) + '">' + esc(meta.seedPostId) + '</button>');
      }
      seedInfoEl.innerHTML = infoParts.join(' · ');
    }

    var origEl = sec.querySelector('#tkb-lbl-orig-name');
    if (origEl) origEl.value = clean;

    var viInput = sec.querySelector('#tkb-lbl-vi-input');
    if (viInput) viInput.value = viText;

    var urlInput = sec.querySelector('#tkb-lbl-url-input');
    if (urlInput) urlInput.value = buildDefaultLabelUrl(clean) || url;

    var imageUrlInput = sec.querySelector('#tkb-lbl-image-url-input');
    if (imageUrlInput) imageUrlInput.value = meta.imageUrl || '';

    var uploadLink = sec.querySelector('#tkb-lbl-upload-open-link');
    if (uploadLink) uploadLink.href = resolveUploadPageUrl();

    var descInput = sec.querySelector('#tkb-lbl-desc-input');
    if (descInput) descInput.value = meta.description || '';

    setLongDescValue(meta.longDescription || '', sec);

    var seoTitleInput = sec.querySelector('#tkb-lbl-seo-title-input');
    if (seoTitleInput) seoTitleInput.value = meta.seoTitle || '';

    var seoDescInput = sec.querySelector('#tkb-lbl-seo-desc-input');
    if (seoDescInput) seoDescInput.value = meta.seoDesc || '';

    var keywordsInput = sec.querySelector('#tkb-lbl-keywords-input');
    if (keywordsInput) keywordsInput.value = meta.keywords || '';

    var renameInput = sec.querySelector('#tkb-lbl-rename-input');
    if (renameInput) {
      renameInput.value = clean;
      if (focusEdit) {
        setTimeout(function () {
          renameInput.focus();
          renameInput.select();
        }, 0);
      }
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

  function openLabelDetail(labelName, updateHash, focusEdit) {
    if (!requireAdmin(true)) return;
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return;
    ensureLabelDetailSection();
    showSectionView('label-detail', 'labels', updateHash !== false, 'label-detail?label=' + encodeURIComponent(clean));
    renderLabelDetail(clean, Boolean(focusEdit));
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

    var renameInpLive = sec.querySelector('#tkb-lbl-rename-input');
    var urlInpLive = sec.querySelector('#tkb-lbl-url-input');
    var modeEditorBtn = sec.querySelector('#tkb-lbl-longdesc-mode-editor');
    var modeCodeBtn = sec.querySelector('#tkb-lbl-longdesc-mode-code');
    var insertImgBtn = sec.querySelector('#tkb-lbl-longdesc-insert-img');
    var imgBar = sec.querySelector('#tkb-lbl-longdesc-img-bar');
    var imgUrlInp = sec.querySelector('#tkb-lbl-longdesc-img-url');
    var imgApplyBtn = sec.querySelector('#tkb-lbl-longdesc-img-apply');
    var imgCancelBtn = sec.querySelector('#tkb-lbl-longdesc-img-cancel');

    if (insertImgBtn && imgBar) {
      insertImgBtn.addEventListener('click', function () {
        imgBar.hidden = !imgBar.hidden;
        if (!imgBar.hidden && imgUrlInp) {
          imgUrlInp.value = ((sec.querySelector('#tkb-lbl-image-url-input') || {}).value || '').trim();
          imgUrlInp.focus();
        }
      });
    }
    if (imgApplyBtn && imgUrlInp && imgBar) {
      imgApplyBtn.addEventListener('click', function () {
        var u = (imgUrlInp.value || '').trim();
        if (!u) {
          setMsg('error', 'Vui lòng nhập URL ảnh.');
          return;
        }
        insertImageUrlIntoLongDesc(u, sec);
        imgBar.hidden = true;
        setMsg('success', 'Đã chèn ảnh vào Mô tả nhãn dài.');
      });
    }
    if (imgCancelBtn && imgBar) {
      imgCancelBtn.addEventListener('click', function () {
        imgBar.hidden = true;
      });
    }

    var uploadToggleBtn = sec.querySelector('#tkb-lbl-upload-embed-toggle');
    var uploadWrap = sec.querySelector('#tkb-lbl-upload-embed-wrap');
    var uploadIframe = sec.querySelector('#tkb-lbl-upload-iframe');
    var uploadInsertLongBtn = sec.querySelector('#tkb-lbl-upload-insert-longdesc');

    if (uploadToggleBtn && uploadWrap && uploadIframe) {
      uploadToggleBtn.addEventListener('click', function () {
        var nextHidden = !uploadWrap.hidden;
        uploadWrap.hidden = nextHidden;
        uploadToggleBtn.textContent = nextHidden ? 'Nhúng trang upload' : 'Ẩn khung upload';
        if (!nextHidden) {
          var targetUrl = resolveUploadPageUrl();
          if (uploadIframe.getAttribute('src') !== targetUrl) {
            uploadIframe.setAttribute('src', targetUrl);
          }
        }
      });
    }

    if (uploadInsertLongBtn) {
      uploadInsertLongBtn.addEventListener('click', function () {
        var curImg = ((sec.querySelector('#tkb-lbl-image-url-input') || {}).value || '').trim();
        if (!curImg) {
          setMsg('error', 'Chưa có URL ảnh nhãn để chèn.');
          return;
        }
        insertImageUrlIntoLongDesc(curImg, sec);
        setMsg('success', 'Đã chèn URL ảnh nhãn vào Mô tả nhãn dài.');
      });
    }

    if (sec.dataset.uploadBridgeBound !== 'true') {
      sec.dataset.uploadBridgeBound = 'true';
      window.addEventListener('message', function (ev) {
        if (ev.origin && ev.origin !== window.location.origin) return;
        var d = ev.data;
        if (!d || typeof d !== 'object') return;
        if (d.type === 'tkb-upload-image-url' || d.tkbUploadImageUrl) {
          var u = d.url || d.imageUrl || d.tkbUploadImageUrl || '';
          if (u) applyUploadedImageUrl(u, d.target || 'image', sec);
        }
      });
      window.addEventListener('storage', function (ev) {
        if (ev.key === UPLOAD_IMAGE_MSG_KEY && ev.newValue) {
          applyUploadedImageUrl(ev.newValue, 'image', sec);
        }
      });
    }

    if (modeEditorBtn) {
      modeEditorBtn.classList.add('tkb-btn-primary');
      modeEditorBtn.addEventListener('click', function () { setLongDescMode('editor', sec); });
    }
    if (modeCodeBtn) {
      modeCodeBtn.addEventListener('click', function () { setLongDescMode('code', sec); });
    }

    if (renameInpLive && urlInpLive && renameInpLive.dataset.urlSyncBound !== 'true') {
      renameInpLive.dataset.urlSyncBound = 'true';
      renameInpLive.addEventListener('input', function () {
        var val = (renameInpLive.value || '').trim();
        if (val) {
          urlInpLive.value = buildDefaultLabelUrl(val);
        }
      });
    }

    var readDetailMetaPatch = function () {
      var lblName = ((sec.querySelector('#tkb-lbl-rename-input') || {}).value || currentDetailLabel || '').trim();
      var viVal = ((sec.querySelector('#tkb-lbl-vi-input') || {}).value || '').trim();
      var slugVal = slugifyVi(viVal || lblName);
      return {
        vi: viVal,
        slug: slugVal,
        url: buildDefaultLabelUrl(lblName),
        canonicalUrl: buildDefaultLabelCanonical(slugVal || lblName),
        imageUrl: ((sec.querySelector('#tkb-lbl-image-url-input') || {}).value || '').trim(),
        description: ((sec.querySelector('#tkb-lbl-desc-input') || {}).value || '').trim(),
        longDescription: getLongDescValue(sec),
        seoTitle: ((sec.querySelector('#tkb-lbl-seo-title-input') || {}).value || '').trim(),
        keywords: ((sec.querySelector('#tkb-lbl-keywords-input') || {}).value || '').trim(),
        seoDesc: ((sec.querySelector('#tkb-lbl-seo-desc-input') || {}).value || '').trim()
      };
    };

    var editForm = sec.querySelector('#tkb-lbl-edit-form');
    if (editForm) {
      editForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (labelBusy || !requireAdmin(true) || !currentDetailLabel) return;
        var inp = sec.querySelector('#tkb-lbl-rename-input');
        var newLbl = (inp && inp.value || '').trim();
        var patch = readDetailMetaPatch();
        if (!newLbl) {
          setMsg('error', 'Tên nhãn không được để trống.');
          return;
        }
        var oldLbl = currentDetailLabel;
        var oldMeta = getLabelMeta(oldLbl);
        var labelChanged = newLbl !== oldLbl;
        var saveBtn = sec.querySelector('#tkb-lbl-form-save');
        labelBusy = true;
        if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Đang lưu...'; }

        var task = labelChanged
          ? batchUpdateLabel(oldLbl, newLbl)
          : Promise.resolve({ count: 0 });

        task.then(function (res) {
          if (labelChanged) {
            patch.id = oldMeta.id || '';
            patch.published = oldMeta.published || '';
            patch.seedPostId = oldMeta.seedPostId || '';
            setLabelMeta(newLbl, patch);
            deleteLabelMeta(oldLbl);
          } else {
            setLabelMeta(oldLbl, patch);
          }
          currentDetailLabel = newLbl;
          renderLabelsPage();
          renderLabelDetail(newLbl);
          setMsg('success', labelChanged
            ? 'Đã đổi nhãn "' + oldLbl + '" → "' + newLbl + '" trên ' + res.count + ' bài viết & lưu metadata/Sheet.'
            : 'Đã lưu metadata & đồng bộ Sheet cho nhãn "' + oldLbl + '".');
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Lưu thay đổi thất bại.');
        }).finally(function () {
          labelBusy = false;
          if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Lưu thay đổi'; }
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
          setMsg('success', 'Đã xóa nhãn "' + delLbl + '" khỏi ' + res.count + ' bài viết.');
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

  function ensureLabelTableStyles() {
    if (document.getElementById('tkb-label-table-css')) return;
    var st = document.createElement('style');
    st.id = 'tkb-label-table-css';
    st.textContent =
      '#tkb-sec-labels .tkb-table-wrap{overflow-x:auto;}' +
      '#tkb-sec-labels .tkb-table{width:max-content;min-width:100%;}' +
      '#tkb-sec-labels .tkb-table th,#tkb-sec-labels .tkb-table td{white-space:nowrap;vertical-align:middle;}' +
      '#tkb-sec-labels .tkb-col-check{width:34px;min-width:34px;text-align:center;padding-left:6px!important;padding-right:6px!important;}' +
      '#tkb-sec-labels input[type="checkbox"]{width:13px;height:13px;min-width:13px;min-height:13px;margin:0;padding:0;accent-color:#2563eb;cursor:pointer;vertical-align:middle;}' +
      '#tkb-sec-labels .tkb-icon-actions{display:inline-flex;align-items:center;gap:5px;}' +
      '#tkb-sec-labels .tkb-icon-btn{width:28px;height:28px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;}' +
      '#tkb-sec-labels .tkb-col-label-name{background:#eff6ff;font-weight:600;color:#1e3a8a;}' +
      '#tkb-sec-labels thead th.tkb-col-label-name{background:#dbeafe;color:#1e40af;}' +
      '#tkb-sec-labels .tkb-col-vi{min-width:190px;white-space:normal;}' +
      '#tkb-sec-labels .tkb-col-vi .tkb-badge{white-space:nowrap;}' +
      '#tkb-sec-labels .tkb-label-right-tools{display:inline-flex;align-items:center;gap:8px;flex-wrap:nowrap;flex:0 0 auto;}' +
      '#tkb-sec-labels #tkb-label-vi-filter{width:auto!important;min-width:155px;max-width:200px;flex:0 0 auto;margin:0!important;}' +
      '#tkb-sec-labels #tkb-label-col-toggle{width:auto!important;flex:0 0 auto;white-space:nowrap;margin:0!important;}' +
      '#tkb-sec-labels .tkb-col-popover{position:relative;display:inline-flex;flex:0 0 auto;}' +
      '#tkb-sec-labels .tkb-col-menu{position:absolute;right:0;top:calc(100% + 6px);z-index:50;min-width:190px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 12px 28px rgba(15,23,42,.16);padding:8px;display:flex;flex-direction:column;gap:4px;}' +
      '#tkb-sec-labels .tkb-col-menu label{display:flex;align-items:center;gap:8px;padding:5px 6px;font-size:13px;cursor:pointer;border-radius:6px;}' +
      '#tkb-sec-labels .tkb-col-menu label:hover{background:#f1f5f9;}' +
      '#tkb-sec-label-detail .tkb-lbl-delete-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-height:38px;}' +
      '#tkb-sec-label-detail .tkb-lbl-btn-sm{height:36px;padding:0 14px;font-size:12.5px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;margin:0;}' +
      '#tkb-sec-label-detail .tkb-lbl-keep-vi-label{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:500;color:#334155;white-space:nowrap;cursor:pointer;margin:0;}' +
      '#tkb-sec-label-detail #tkb-lbl-keep-vi{width:15px!important;height:15px!important;min-width:15px!important;min-height:15px!important;max-width:15px!important;max-height:15px!important;margin:0!important;padding:0!important;accent-color:#2563eb;cursor:pointer;flex:0 0 15px;}' +
      '#tkb-sec-label-detail #tkb-lbl-longdesc-editor-wrap .ck-editor__editable{min-height:380px;}';
    document.head.appendChild(st);
  }

  function buildLabelHeaderHtml() {
    var html = '<th class="tkb-col-check"><input type="checkbox" id="tkb-label-select-all" aria-label="Chọn tất cả nhãn trên trang" /></th>' +
      '<th class="tkb-col-label-name">Tên nhãn</th>' +
      '<th>Số bài</th>';
    if (labelCols.vi) html += '<th class="tkb-col-vi">Việt hóa</th>';
    if (labelCols.updated) html += '<th>Cập nhật</th>';
    html += '<th>Thao tác</th>';
    return html;
  }

  function getLabelColspan() {
    var n = 4;
    if (labelCols.vi) n++;
    if (labelCols.updated) n++;
    labelState.colspan = n;
    return n;
  }

  function injectLabelQuickBar() {
    var sec = sections.labels;
    if (!sec) return;
    ensureLabelTableStyles();

    var card = sec.querySelector('.tkb-card');
    if (!card) return;

    if (!document.getElementById('tkb-label-write-bar')) {
      var bar = document.createElement('div');
      bar.id = 'tkb-label-write-bar';
      bar.className = 'tkb-filters';
      bar.style.cssText = 'margin-bottom:10px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;';
      bar.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          '<button type="button" id="tkb-label-open-create-form" class="tkb-btn tkb-btn-primary">+ Tạo nhãn</button>' +
          '<button type="button" id="tkb-label-open-add-form" class="tkb-btn">+ Gắn nhãn bài</button>' +
          '<button type="button" id="tkb-label-scan-api-btn" class="tkb-btn">Quét nhãn API</button>' +
          '<button type="button" id="tkb-label-export-csv-btn" class="tkb-btn">Xuất CSV</button>' +
        '</div>' +
        '<div class="tkb-label-right-tools">' +
          '<select id="tkb-label-vi-filter" aria-label="Lọc tình trạng Việt hóa">' +
            '<option value="all">Tình trạng Việt hóa</option>' +
            '<option value="translated">Đã Việt hóa</option>' +
            '<option value="untranslated">Chưa Việt hóa</option>' +
          '</select>' +
          '<div class="tkb-col-popover">' +
            '<button type="button" id="tkb-label-col-toggle" class="tkb-btn" aria-expanded="false">Hiển thị</button>' +
            '<div id="tkb-label-col-menu" class="tkb-col-menu" hidden>' +
              LABEL_OPTIONAL_COLS.map(function (c) {
                return '<label><input type="checkbox" data-label-col="' + c.key + '"' + (labelCols[c.key] ? ' checked' : '') + ' /> ' + esc(c.label) + '</label>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>';

      var batchBar = document.createElement('div');
      batchBar.id = 'tkb-label-batch-bar';
      batchBar.hidden = true;
      batchBar.style.cssText = 'margin-bottom:10px;padding:10px 12px;border-radius:10px;border:1px solid #bfdbfe;background:#eff6ff;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
      batchBar.innerHTML =
        '<span style="font-size:13px;font-weight:600;color:#1e3a8a;">Đã chọn <span id="tkb-label-batch-count">0</span> nhãn</span>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="tkb-label-batch-delete" class="tkb-btn tkb-btn-danger tkb-btn-sm">Xóa hàng loạt</button>' +
          '<button type="button" id="tkb-label-batch-clear" class="tkb-btn tkb-btn-sm">Bỏ chọn</button>' +
        '</div>';

      card.insertBefore(batchBar, card.firstChild);
      card.insertBefore(bar, card.firstChild);

      document.getElementById('tkb-label-open-create-form').addEventListener('click', function () {
        openLabelInlineForm('create', '');
      });
      document.getElementById('tkb-label-open-add-form').addEventListener('click', function () {
        openLabelInlineForm('add', '');
      });
      document.getElementById('tkb-label-export-csv-btn').addEventListener('click', exportLabelsCsv);
      document.getElementById('tkb-label-vi-filter').addEventListener('change', function (e) {
        labelViFilter = e.target.value || 'all';
        labelState.page = 1;
        renderLabelsPage();
      });

      var colToggle = document.getElementById('tkb-label-col-toggle');
      var colMenu = document.getElementById('tkb-label-col-menu');
      colToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        var nextOpen = colMenu.hidden;
        colMenu.hidden = !nextOpen;
        colToggle.setAttribute('aria-expanded', String(nextOpen));
      });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.tkb-col-popover')) {
          colMenu.hidden = true;
          colToggle.setAttribute('aria-expanded', 'false');
        }
      });
      colMenu.addEventListener('change', function (e) {
        var cb = e.target.closest('[data-label-col]');
        if (!cb) return;
        var key = cb.getAttribute('data-label-col');
        labelCols[key] = Boolean(cb.checked);
        saveLabelCols(labelCols);
        renderLabelsPage();
      });

      var scanApiBtn = document.getElementById('tkb-label-scan-api-btn');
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

      document.getElementById('tkb-label-batch-clear').addEventListener('click', function () {
        selectedLabels = Object.create(null);
        renderLabelsPage();
        updateBatchActionBar();
      });

      document.getElementById('tkb-label-batch-delete').addEventListener('click', function () {
        if (labelBusy || !requireAdmin(true)) return;
        var names = getSelectedLabelNames();
        if (!names.length) return;
        if (!window.confirm('Xác nhận gỡ ' + names.length + ' nhãn đã chọn khỏi toàn bộ bài viết?')) return;

        labelBusy = true;
        var idx = 0;
        var step = function () {
          if (idx >= names.length) {
            setMsg('success', 'Đã xử lý xóa ' + names.length + ' nhãn.');
            labelBusy = false;
            updateBatchActionBar();
            return;
          }
          var lbl = names[idx++];
          batchUpdateLabel(lbl, null).then(step).catch(function (err) {
            setMsg('error', err && err.message ? err.message : 'Xóa hàng loạt thất bại.');
            labelBusy = false;
            updateBatchActionBar();
          });
        };
        step();
      });
    }

    var theadTr = sec.querySelector('table thead tr');
    if (theadTr) {
      theadTr.innerHTML = buildLabelHeaderHtml();
      var selectAll = theadTr.querySelector('#tkb-label-select-all');
      if (selectAll) {
        selectAll.addEventListener('change', function (e) {
          var checked = Boolean(e.target.checked);
          var tb = document.getElementById(labelState.tbodyId);
          if (!tb) return;
          tb.querySelectorAll('[data-label-check]').forEach(function (cb) {
            var name = cb.getAttribute('data-label-check') || '';
            cb.checked = checked;
            if (checked) selectedLabels[name] = true;
            else delete selectedLabels[name];
          });
          updateBatchActionBar();
        });
      }
    }
  }

  function renderLabelsPage() {
    injectLabelQuickBar();
    var colspan = getLabelColspan();
    var tb = document.getElementById(labelState.tbodyId);
    var data = getPostLabelsData({ sort: true });
    setTextClean(document.getElementById(labelState.badgeId), data.counts.length);

    if (!tb) return;
    if (!isAuthorized()) {
      tb.innerHTML = '<tr><td colspan="' + colspan + '">' + esc(labelState.emptyText) + '</td></tr>';
      setTextClean(document.getElementById(labelState.metaId), '0 nhãn');
      setTextClean(document.getElementById(labelState.pageId), 'Trang 1 / 1');
      updateBatchActionBar();
      return;
    }

    var q = ((document.getElementById(labelState.searchId) || {}).value || '').trim().toLowerCase();
    var list = data.counts.filter(function (row) {
      var vi = getLabelVi(row.label);
      if (labelViFilter === 'translated' && !vi) return false;
      if (labelViFilter === 'untranslated' && vi) return false;
      return !q || row.label.toLowerCase().indexOf(q) !== -1 || vi.toLowerCase().indexOf(q) !== -1;
    });

    var size = labelState.pageSize || FEED_PAGE_SIZE;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (labelState.page > totalPages) labelState.page = totalPages;
    if (labelState.page < 1) labelState.page = 1;
    var slice = list.slice((labelState.page - 1) * size, labelState.page * size);

    if (!slice.length) {
      tb.innerHTML = '<tr><td colspan="' + colspan + '">Chưa có nhãn nào phù hợp bộ lọc.</td></tr>';
    } else {
      tb.innerHTML = slice.map(function (row) {
        var vi = getLabelVi(row.label);
        var checked = selectedLabels[row.label] ? ' checked' : '';
        var rowHtml = '<tr>' +
          '<td class="tkb-col-check"><input type="checkbox" data-label-check="' + esc(row.label) + '"' + checked + ' aria-label="Chọn nhãn ' + esc(row.label) + '" /></td>' +
          '<td class="tkb-col-label-name"><button type="button" class="tkb-id-pill" data-label-edit="' + esc(row.label) + '" title="Mở chi tiết &amp; sửa nhãn ' + esc(row.label) + '">' + esc(row.label) + '</button></td>' +
          '<td><strong>' + row.count + '</strong></td>';

        if (labelCols.vi) {
          rowHtml += '<td class="tkb-col-vi">' + (vi ? '<span class="tkb-badge tkb-badge--new">' + esc(vi) + '</span>' : '<span class="tkb-detail">--</span>') + '</td>';
        }
        if (labelCols.updated) {
          rowHtml += '<td><span class="tkb-detail">' + esc(fmtDate(row.latestPublished) || '--') + '</span></td>';
        }

        rowHtml += '<td>' +
          '<div class="tkb-icon-actions">' +
            '<a class="tkb-btn tkb-btn-sm tkb-icon-btn" href="' + esc(row.url) + '" target="_blank" rel="noopener noreferrer" title="Mở URL nhãn ' + esc(row.label) + '" aria-label="Mở URL nhãn ' + esc(row.label) + '">' + SVG_ICONS.view + '</a>' +
            '<button type="button" class="tkb-btn tkb-btn-sm tkb-icon-btn" data-label-edit="' + esc(row.label) + '" title="Sửa nhãn (form)" aria-label="Sửa nhãn ' + esc(row.label) + '">' + SVG_ICONS.edit + '</button>' +
            '<button type="button" class="tkb-btn tkb-btn-danger tkb-btn-sm tkb-icon-btn" data-label-delete="' + esc(row.label) + '" title="Xóa nhãn" aria-label="Xóa nhãn ' + esc(row.label) + '">' + SVG_ICONS.del + '</button>' +
            '<button type="button" class="tkb-btn tkb-btn-sm tkb-icon-btn" data-label-detail="' + esc(row.label) + '" title="Chi tiết nhãn" aria-label="Chi tiết nhãn ' + esc(row.label) + '">' + SVG_ICONS.detail + '</button>' +
          '</div>' +
        '</td></tr>';
        return rowHtml;
      }).join('');
    }

    var selectAll = document.getElementById('tkb-label-select-all');
    if (selectAll) {
      selectAll.checked = slice.length > 0 && slice.every(function (r) { return Boolean(selectedLabels[r.label]); });
    }
    updateBatchActionBar();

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
      openLabelDetail(decodeURIComponent(target.params.label), false, false);
      return;
    }

    var sec = sections[target.section] ? target.section : 'overview';
    showSectionView(sec, sec, false, sec);
    if (sec === 'blog') {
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

  if (elNav) {
    elNav.addEventListener('click', function (e) {
      if (!requireAdmin(false)) return;
      var btn = e.target.closest('[data-section]');
      if (!btn) return;
      var sec = btn.getAttribute('data-section');
      showSectionView(sec, sec, true, sec);
      if (sec === 'blog') {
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

  root.addEventListener('change', function (e) {
    var cb = e.target.closest('[data-label-check]');
    if (!cb) return;
    var name = cb.getAttribute('data-label-check') || '';
    if (cb.checked) selectedLabels[name] = true;
    else delete selectedLabels[name];
    updateBatchActionBar();
  });

  root.addEventListener('click', function (e) {
    var viewBtn = e.target.closest('[data-label-view]');
    if (viewBtn) {
      e.preventDefault();
      openLabelDetail(viewBtn.getAttribute('data-label-view') || '', true, false);
      return;
    }

    var editBtn = e.target.closest('[data-label-edit]');
    if (editBtn) {
      e.preventDefault();
      openLabelDetail(editBtn.getAttribute('data-label-edit') || '', true, true);
      return;
    }

    var detailBtn = e.target.closest('[data-label-detail]');
    if (detailBtn) {
      e.preventDefault();
      openLabelDetail(detailBtn.getAttribute('data-label-detail') || '', true, false);
      return;
    }

    var deleteBtn = e.target.closest('[data-label-delete]');
    if (deleteBtn) {
      e.preventDefault();
      if (labelBusy || !requireAdmin(true)) return;
      var delName = deleteBtn.getAttribute('data-label-delete') || '';
      if (!delName) return;
      if (!window.confirm('Xác nhận gỡ nhãn "' + delName + '" khỏi toàn bộ bài viết trên Blogger?')) return;
      labelBusy = true;
      batchUpdateLabel(delName, null).then(function (res) {
        setMsg('success', 'Đã xóa nhãn "' + delName + '" khỏi ' + res.count + ' bài viết.');
        if (activeSection === 'label-detail' && currentDetailLabel === delName) {
          showSectionView('labels', 'labels', true, 'labels');
          renderLabelsPage();
        }
      }).catch(function (err) {
        setMsg('error', err && err.message ? err.message : 'Xóa nhãn thất bại.');
      }).finally(function () {
        labelBusy = false;
      });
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
      injectLabelQuickBar();
      syncBlogInfoUI();
      loadLabelViFromSheet();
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
    createDraftSeedPostForLabel: createDraftSeedPostForLabel,
    addLabelToPost: addLabelToPost,
    renameLabel: function (oldLabel, newLabel) { return batchUpdateLabel(oldLabel, newLabel); },
    deleteLabel: function (label) { return batchUpdateLabel(label, null); },
    openLabelDetail: openLabelDetail,
    openLabelInlineForm: openLabelInlineForm,
    loadLabelViFromSheet: loadLabelViFromSheet,
    syncLabelViToSheet: syncLabelViToSheet,
    renderLabels: renderLabelsPage,
    getBloggerAccessToken: function (force) { return getBloggerTokenForWrite(Boolean(force)); },
    clearBloggerAccessToken: clearCachedBloggerToken,
    syncBlogInfo: syncBlogInfoUI,
    reloadBlogInfo: function () {
      return loadSharedBlogInfoForAdmin(true).then(function (info) {
        if (isAuthorized()) renderBlogFields();
        return info;
      });
    },
    setMsg: setMsg,
    destroy: function () {
      observers.forEach(function (obs) { obs.disconnect(); });
      observers = [];
      clearTimeout(msgTimer);
    }
  };

  pendingDeepLink = parseHashTarget(location.hash);
  renderBlogFields();
  initUserDropdown();
  normalizeToolbarButtons();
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
    injectLabelQuickBar();
  });
})();
