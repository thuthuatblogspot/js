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
  var apiLabelsCache = null;

  var bloggerSettingsFilter = '';
  var bloggerSettingsEditingKey = '';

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
      ta.className = 'tkb-sr-copy';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) return true;
    } catch (e) {}
    return Boolean(window.prompt('Sao chép giá trị:', text));
  }

  /* Sidebar collapse & mobile drawer (compatible with CSS v3/v4) */
  function syncDrawerAria() {
    var isOpen = root.classList.contains('is-drawer-open');
    if (elMobileToggle) elMobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (elBackdrop) elBackdrop.hidden = !isOpen;
  }

  function setDrawerOpen(open) {
    root.classList.toggle('is-drawer-open', Boolean(open));
    syncDrawerAria();
  }

  function applySidebarCollapsed(collapsed) {
    var isCollapsed = Boolean(collapsed);
    root.classList.toggle('is-sidebar-collapsed', isCollapsed);
    if (elCollapseBtn) {
      elCollapseBtn.setAttribute('aria-pressed', isCollapsed ? 'true' : 'false');
      elCollapseBtn.setAttribute('aria-label', isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng');
    }
    try { localStorage.setItem(COLLAPSE_KEY, isCollapsed ? '1' : '0'); } catch (e) {}
  }

  function initSidebarControls() {
    var savedCollapse = false;
    try { savedCollapse = localStorage.getItem(COLLAPSE_KEY) === '1'; } catch (e) {}
    applySidebarCollapsed(savedCollapse);

    if (elMobileToggle) {
      elMobileToggle.addEventListener('click', function () {
        setDrawerOpen(!root.classList.contains('is-drawer-open'));
      });
    }
    if (elBackdrop) {
      elBackdrop.addEventListener('click', function () { setDrawerOpen(false); });
    }
    if (elCollapseBtn) {
      elCollapseBtn.addEventListener('click', function () {
        applySidebarCollapsed(!root.classList.contains('is-sidebar-collapsed'));
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('is-drawer-open')) {
        setDrawerOpen(false);
      }
    });
    syncDrawerAria();
  }

  /* Blog Settings (Pagination, Language, Description, Robots, HTTPS/Feed/Ads) */
  function loadBlogSettings() {
    var defaults = {
      pageSize: FEED_PAGE_SIZE,
      locale: blogMeta.locale || 'vi',
      description: blogMeta.description || DEFAULT_BLOG_DESC,
      robotsMeta: 'index, follow',
      robotsTxt: DEFAULT_ROBOTS_TXT,
      httpsRedirect: true,
      feedAccess: 'full',
      adsTxt: '',
      customRedirect: ''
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
        robotsTxt: String(parsed.robotsTxt != null ? parsed.robotsTxt : defaults.robotsTxt),
        httpsRedirect: parsed.httpsRedirect !== undefined ? Boolean(parsed.httpsRedirect) : defaults.httpsRedirect,
        feedAccess: String(parsed.feedAccess || defaults.feedAccess),
        adsTxt: String(parsed.adsTxt != null ? parsed.adsTxt : defaults.adsTxt),
        customRedirect: String(parsed.customRedirect != null ? parsed.customRedirect : defaults.customRedirect)
      };
    } catch (e) {
      return defaults;
    }
  }

  function saveBlogSettings(settings) {
    var prev = loadBlogSettings();
    var ps = parseInt(settings && settings.pageSize, 10);
    var clean = {
      pageSize: isFinite(ps) && ps >= 5 && ps <= 100 ? ps : prev.pageSize,
      locale: String((settings && settings.locale) || prev.locale || 'vi').trim() || 'vi',
      description: String((settings && settings.description) != null ? settings.description : prev.description).trim() || DEFAULT_BLOG_DESC,
      robotsMeta: String((settings && settings.robotsMeta) || prev.robotsMeta || 'index, follow').trim() || 'index, follow',
      robotsTxt: String((settings && settings.robotsTxt) != null ? settings.robotsTxt : prev.robotsTxt),
      httpsRedirect: (settings && settings.httpsRedirect !== undefined) ? Boolean(settings.httpsRedirect) : prev.httpsRedirect,
      feedAccess: String((settings && settings.feedAccess) || prev.feedAccess || 'full'),
      adsTxt: String((settings && settings.adsTxt) != null ? settings.adsTxt : prev.adsTxt),
      customRedirect: String((settings && settings.customRedirect) != null ? settings.customRedirect : prev.customRedirect)
    };
    try { localStorage.setItem(BLOG_SETTINGS_KEY, JSON.stringify(clean)); } catch (e) {}
    return clean;
  }

  function syncLegacySettingsForm(cfg) {
    var s = cfg || loadBlogSettings();
    var psEl = document.getElementById('tkb-set-pagesize');
    var locEl = document.getElementById('tkb-set-locale');
    var rmEl = document.getElementById('tkb-set-robots-meta');
    var descEl = document.getElementById('tkb-set-desc');
    var rtEl = document.getElementById('tkb-set-robots-txt');
    if (psEl) psEl.value = String(s.pageSize || 20);
    if (locEl) locEl.value = s.locale || 'vi';
    if (rmEl) rmEl.value = s.robotsMeta || 'index, follow';
    if (descEl) descEl.value = s.description || DEFAULT_BLOG_DESC;
    if (rtEl) rtEl.value = s.robotsTxt || DEFAULT_ROBOTS_TXT;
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
    syncLegacySettingsForm(s);
    renderBloggerSettingsPanel();
  }

  /* Chức năng kiểu Cài đặt Blogger (sử dụng CSS semantic classes) */
  var BLOGGER_SETTINGS_GROUPS = [
    {
      group: 'Cơ bản',
      items: [
        { k: 'id', label: 'ID blog', ro: true, copy: true, source: 'meta' },
        { k: 'url', label: 'Địa chỉ blog', ro: true, copy: true, source: 'meta' },
        { k: 'description', label: 'Mô tả blog', type: 'textarea', source: 'settings' },
        { k: 'locale', label: 'Ngôn ngữ', type: 'select', opts: ['vi', 'vi-VN', 'en', 'en-US'], source: 'settings' },
        { k: 'pageSize', label: 'Phân trang mặc định (mục / trang)', type: 'select', opts: ['10', '20', '30', '50', '100'], source: 'settings' }
      ]
    },
    {
      group: 'Xuất bản & Nguồn cấp',
      items: [
        { k: 'httpsRedirect', label: 'Chuyển hướng HTTPS', type: 'toggle', source: 'settings' },
        { k: 'feedAccess', label: 'Quyền truy cập feed', type: 'select', opts: ['full', 'short', 'none'], source: 'settings' },
        { k: 'published', label: 'Ngày tạo', ro: true, source: 'meta' },
        { k: 'updated', label: 'Cập nhật gần nhất', ro: true, source: 'meta' }
      ]
    },
    {
      group: 'Trình thu thập dữ liệu & Chuyển hướng',
      items: [
        { k: 'robotsMeta', label: 'Meta Robots', type: 'select', opts: ['index, follow', 'noindex, follow', 'index, nofollow', 'noindex, nofollow'], source: 'settings' },
        { k: 'robotsTxt', label: 'robots.txt tùy chỉnh', type: 'textarea', source: 'settings' },
        { k: 'adsTxt', label: 'ads.txt', type: 'textarea', source: 'settings' },
        { k: 'customRedirect', label: 'Chuyển hướng tùy chỉnh', type: 'text', source: 'settings' }
      ]
    }
  ];

  function getBloggerSettingValue(item, cfg) {
    if (item.source === 'meta') {
      if (item.k === 'id') return blogMeta.id || BLOG_ID;
      if (item.k === 'url') return blogMeta.url || (BLOG_BASE_URL + '/');
      if (item.k === 'published') return blogMeta.published || '--';
      if (item.k === 'updated') return blogMeta.updated ? fmtDate(blogMeta.updated) : '-';
    }
    return cfg[item.k];
  }

  function renderBloggerSettingsPanel() {
    var panel = document.getElementById('tkb-blogger-settings-panel');
    if (!panel) return;
    if (!isAuthorized()) {
      panel.innerHTML = '';
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    var cfg = loadBlogSettings();
    var q = bloggerSettingsFilter.trim().toLowerCase();

    var groupsHtml = BLOGGER_SETTINGS_GROUPS.map(function (g) {
      var rows = g.items.filter(function (it) {
        if (!q) return true;
        var v = String(getBloggerSettingValue(it, cfg) == null ? '' : getBloggerSettingValue(it, cfg));
        return it.label.toLowerCase().indexOf(q) !== -1 || v.toLowerCase().indexOf(q) !== -1;
      });
      if (!rows.length) return '';

      var rowsHtml = rows.map(function (it) {
        var val = getBloggerSettingValue(it, cfg);
        var isOpen = bloggerSettingsEditingKey === it.k;
        var display = it.type === 'toggle' ? (val ? 'Bật' : 'Tắt') : (val || '--');

        var editorHtml = '';
        if (isOpen && !it.ro && it.type !== 'toggle') {
          if (it.type === 'textarea') {
            editorHtml = '<textarea class="tkb-textarea tkb-bset-editor" data-bset-inp="' + esc(it.k) + '" rows="3">' + esc(val || '') + '</textarea>';
          } else if (it.type === 'select') {
            editorHtml = '<select class="tkb-select tkb-bset-editor" data-bset-inp="' + esc(it.k) + '">' +
              (it.opts || []).map(function (o) {
                return '<option value="' + esc(o) + '"' + (String(val) === o ? ' selected' : '') + '>' + esc(o) + '</option>';
              }).join('') + '</select>';
          } else {
            editorHtml = '<input class="tkb-input tkb-bset-editor" data-bset-inp="' + esc(it.k) + '" type="text" value="' + esc(val || '') + '" />';
          }
          editorHtml +=
            '<div class="tkb-bset-actions">' +
              '<button type="button" class="tkb-btn tkb-btn-primary tkb-btn-sm" data-bset-save="' + esc(it.k) + '">Lưu</button>' +
              '<button type="button" class="tkb-btn tkb-btn-sm" data-bset-cancel="1">Hủy</button>' +
            '</div>';
        }

        return (
          '<div class="tkb-bset-row">' +
            '<div class="tkb-bset-main">' +
              '<span class="tkb-bset-label">' + esc(it.label) + '</span>' +
              '<div class="tkb-bset-val"><strong>' + esc(display) + '</strong></div>' +
              editorHtml +
            '</div>' +
            '<div class="tkb-bset-side">' +
              (it.copy ? '<button type="button" class="tkb-btn tkb-btn-sm" data-copy="' + esc(val || '') + '">Copy</button>' : '') +
              (it.ro ? '' : '<button type="button" class="tkb-btn tkb-btn-sm" data-bset-edit="' + esc(it.k) + '">' + (it.type === 'toggle' ? 'Bật/Tắt' : 'Sửa') + '</button>') +
            '</div>' +
          '</div>'
        );
      }).join('');

      return (
        '<div class="tkb-info-box tkb-bset-group">' +
          '<strong class="tkb-bset-group-title">' + esc(g.group) + '</strong>' +
          rowsHtml +
        '</div>'
      );
    }).join('');

    panel.innerHTML =
      '<div class="tkb-bset-toolbar">' +
        '<h3 class="tkb-subcard-title">Cài đặt nâng cao (kiểu Blogger)</h3>' +
        '<div class="tkb-bset-controls">' +
          '<input id="tkb-bset-q" class="tkb-input tkb-input--compact" type="search" value="' + esc(bloggerSettingsFilter) + '" placeholder="Tìm mục cài đặt..." />' +
          '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-bset-export">Xuất JSON</button>' +
          '<button type="button" class="tkb-btn tkb-btn-sm" id="tkb-bset-import">Nhập JSON</button>' +
          '<button type="button" class="tkb-btn tkb-btn-danger tkb-btn-sm" id="tkb-bset-reset">Mặc định</button>' +
          '<input id="tkb-bset-file" type="file" accept="application/json" hidden />' +
        '</div>' +
      '</div>' +
      (groupsHtml || '<p class="tkb-muted">Không có mục cài đặt phù hợp.</p>');

    var qEl = panel.querySelector('#tkb-bset-q');
    if (qEl) {
      qEl.oninput = function (e) {
        bloggerSettingsFilter = e.target.value || '';
        renderBloggerSettingsPanel();
      };
    }

    var expBtn = panel.querySelector('#tkb-bset-export');
    if (expBtn) {
      expBtn.onclick = function () {
        if (!requireAdmin(true)) return;
        triggerFileDownload(
          JSON.stringify(loadBlogSettings(), null, 2),
          'blogger-settings-' + BLOG_ID + '.json',
          'application/json;charset=utf-8'
        );
        setMsg('success', 'Đã xuất cấu hình cài đặt blog (.json).');
      };
    }

    var fileInp = panel.querySelector('#tkb-bset-file');
    var impBtn = panel.querySelector('#tkb-bset-import');
    if (impBtn && fileInp) {
      impBtn.onclick = function () {
        if (!requireAdmin(true)) return;
        fileInp.click();
      };
      fileInp.onchange = function () {
        var f = fileInp.files && fileInp.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || '{}'));
            var saved = saveBlogSettings(parsed);
            bloggerSettingsEditingKey = '';
            applyBlogSettings(saved);
            if (typeof window.tkbOnBlogSettingsChange === 'function') window.tkbOnBlogSettingsChange(saved);
            setMsg('success', 'Đã nhập cài đặt blog từ JSON.');
          } catch (err) {
            setMsg('error', 'File JSON không hợp lệ.');
          }
        };
        reader.readAsText(f);
      };
    }

    var rstBtn = panel.querySelector('#tkb-bset-reset');
    if (rstBtn) {
      rstBtn.onclick = function () {
        if (!requireAdmin(true)) return;
        try { localStorage.removeItem(BLOG_SETTINGS_KEY); } catch (e) {}
        bloggerSettingsEditingKey = '';
        var defaults = loadBlogSettings();
        applyBlogSettings(defaults);
        if (typeof window.tkbOnBlogSettingsChange === 'function') window.tkbOnBlogSettingsChange(defaults);
        setMsg('info', 'Đã khôi phục cài đặt blog mặc định.');
      };
    }

    panel.onclick = function (e) {
      var copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) return;

      var editBtn = e.target.closest('[data-bset-edit]');
      if (editBtn) {
        if (!requireAdmin(true)) return;
        var k = editBtn.getAttribute('data-bset-edit');
        if (k === 'httpsRedirect') {
          var nextCfg = saveBlogSettings({ httpsRedirect: !cfg.httpsRedirect });
          applyBlogSettings(nextCfg);
          if (typeof window.tkbOnBlogSettingsChange === 'function') window.tkbOnBlogSettingsChange(nextCfg);
          setMsg('success', 'Đã ' + (nextCfg.httpsRedirect ? 'bật' : 'tắt') + ' chuyển hướng HTTPS.');
          return;
        }
        bloggerSettingsEditingKey = k;
        renderBloggerSettingsPanel();
        return;
      }

      if (e.target.closest('[data-bset-cancel]')) {
        bloggerSettingsEditingKey = '';
        renderBloggerSettingsPanel();
        return;
      }

      var saveBtn = e.target.closest('[data-bset-save]');
      if (saveBtn) {
        if (!requireAdmin(true)) return;
        var sk = saveBtn.getAttribute('data-bset-save');
        var inp = panel.querySelector('[data-bset-inp="' + sk + '"]');
        var patch = {};
        patch[sk] = inp ? (sk === 'pageSize' ? Number(inp.value) : inp.value) : '';
        var saved = saveBlogSettings(patch);
        bloggerSettingsEditingKey = '';
        applyBlogSettings(saved);
        if (typeof window.tkbOnBlogSettingsChange === 'function') window.tkbOnBlogSettingsChange(saved);
        setMsg('success', 'Đã lưu cài đặt "' + sk + '".');
      }
    };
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

  /* Persistent draft labels */
  function loadDraftLabels() {
    try {
      var raw = localStorage.getItem(DRAFT_LABELS_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) { return {}; }
  }

  function removeDraftLabel(labelName) {
    var clean = decodeEntities(labelName || '').trim();
    if (!clean) return;
    var drafts = loadDraftLabels();
    if (drafts[clean]) {
      delete drafts[clean];
      try { localStorage.setItem(DRAFT_LABELS_KEY, JSON.stringify(drafts)); } catch (e) {}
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
    lines.push('  <blogMeta><id>' + escXml(p.blogMeta.id) + '</id><title>' + escXml(p.blogMeta.title) + '</title><description>' + escXml(p.blogMeta.description) + '</description><url>' + escXml(p.blogMeta.url) + '</url><locale>' + escXml(p.blogMeta.locale) + '</locale><published>' + escXml(p.blogMeta.published) + '</published><updated>' + escXml(p.blogMeta.updated) + '</updated></blogMeta>');
    lines.push('  <settings><pageSize>' + escXml(p.settings.pageSize) + '</pageSize><locale>' + escXml(p.settings.locale) + '</locale><description>' + escXml(p.settings.description) + '</description><robotsMeta>' + escXml(p.settings.robotsMeta) + '</robotsMeta><robotsTxt>' + escXml(p.settings.robotsTxt) + '</robotsTxt></settings>');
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
    triggerFileDownload(JSON.stringify(payload, null, 2), 'tkb-blog-data-' + BLOG_ID + '-' + stamp + '.json', 'application/json;charset=utf-8');
    setMsg('success', 'Đã tải file dữ liệu blog (.json).');
  }

  function downloadBlogDataXml() {
    if (!requireAdmin(true)) return;
    var payload = buildBlogExportPayload();
    var stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(buildBlogExportXml(payload), 'tkb-blog-data-' + BLOG_ID + '-' + stamp + '.xml', 'application/xml;charset=utf-8');
    setMsg('success', 'Đã tải file dữ liệu blog (.xml).');
  }

  function injectBlogActionBar() {
    var sec = sections.blog;
    if (!sec) return;
    var card = sec.querySelector('.tkb-card') || sec;

    if (!document.getElementById('tkb-blog-action-bar')) {
      var bar = document.createElement('div');
      bar.id = 'tkb-blog-action-bar';
      bar.className = 'tkb-filters tkb-blog-actions';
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
            if (isAuthorized()) { renderBlogFields(); renderBloggerSettingsPanel(); }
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

      if (downloadBtn) downloadBtn.addEventListener('click', downloadBlogDataJson);
      if (downloadXmlBtn) downloadXmlBtn.addEventListener('click', downloadBlogDataXml);
    }

    if (!document.getElementById('tkb-blog-settings-card')) {
      var s = loadBlogSettings();
      var settingsCard = document.createElement('div');
      settingsCard.id = 'tkb-blog-settings-card';
      settingsCard.className = 'tkb-card tkb-subcard';
      settingsCard.innerHTML =
        '<h3 class="tkb-subcard-title">Cài đặt blog</h3>' +
        '<form id="tkb-blog-settings-form" class="tkb-settings-form">' +
          '<div class="tkb-settings-grid">' +
            '<label class="tkb-field"><span>Phân trang mặc định (mục / trang)</span><select id="tkb-set-pagesize" class="tkb-select"><option value="10">10</option><option value="20">20</option><option value="30">30</option><option value="50">50</option><option value="100">100</option></select></label>' +
            '<label class="tkb-field"><span>Ngôn ngữ (Locale)</span><select id="tkb-set-locale" class="tkb-select"><option value="vi">Tiếng Việt (vi)</option><option value="vi-VN">Tiếng Việt - VN (vi-VN)</option><option value="en">English (en)</option><option value="en-US">English - US (en-US)</option></select></label>' +
            '<label class="tkb-field"><span>Meta Robots</span><select id="tkb-set-robots-meta" class="tkb-select"><option value="index, follow">index, follow</option><option value="noindex, follow">noindex, follow</option><option value="index, nofollow">index, nofollow</option><option value="noindex, nofollow">noindex, nofollow</option></select></label>' +
          '</div>' +
          '<label class="tkb-field"><span>Mô tả blog (Meta Description)</span><textarea id="tkb-set-desc" class="tkb-textarea" rows="2" placeholder="Nhập mô tả blog..."></textarea></label>' +
          '<label class="tkb-field"><span>Robots.txt tùy chỉnh</span><textarea id="tkb-set-robots-txt" class="tkb-textarea tkb-code-area" rows="4"></textarea></label>' +
          '<div class="tkb-settings-actions"><button type="submit" class="tkb-btn tkb-btn-primary tkb-btn-sm">Lưu cài đặt</button><button type="button" id="tkb-set-reset-btn" class="tkb-btn tkb-btn-sm">Khôi phục mặc định</button></div>' +
        '</form>';
      sec.appendChild(settingsCard);
      syncLegacySettingsForm(s);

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
          if (typeof window.tkbOnBlogSettingsChange === 'function') window.tkbOnBlogSettingsChange(saved);
          setMsg('success', 'Đã lưu cài đặt blog (phân trang, ngôn ngữ, mô tả, robots).');
        });
      }

      var resetBtn = document.getElementById('tkb-set-reset-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          if (!requireAdmin(true)) return;
          try { localStorage.removeItem(BLOG_SETTINGS_KEY); } catch (e) {}
          var defaults = loadBlogSettings();
          applyBlogSettings(defaults);
          if (typeof window.tkbOnBlogSettingsChange === 'function') window.tkbOnBlogSettingsChange(defaults);
          setMsg('info', 'Đã khôi phục cài đặt blog mặc định.');
        });
      }
    }

    if (!document.getElementById('tkb-blogger-settings-panel')) {
      var panel = document.createElement('div');
      panel.id = 'tkb-blogger-settings-panel';
      panel.className = 'tkb-card tkb-subcard';
      sec.appendChild(panel);
    }
    renderBloggerSettingsPanel();
  }

  function clearProtectedBlogData() {
    apiLabelsCache = null;
    bloggerSettingsEditingKey = '';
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
    renderBloggerSettingsPanel();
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
    renderBloggerSettingsPanel();
    if ((!cached || !String(cached.description || '').trim()) && !sharedBlogInfoLoading) {
      loadSharedBlogInfoForAdmin(false).then(function (info) {
        if (info && isAuthorized()) {
          renderBlogFields();
          renderBloggerSettingsPanel();
          document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
        }
      });
    }
  }

  /* Labels, Feeds, Auth, Navigation */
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
          map[clean] = { label: clean, count: 0, latestPublished: it.published || '', url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean), isDraft: false };
        }
        map[clean].count += 1;
        if (it.published && (!map[clean].latestPublished || it.published > map[clean].latestPublished)) map[clean].latestPublished = it.published;
      });
    });
    if (apiLabelsCache) {
      Object.keys(apiLabelsCache).forEach(function (k) {
        if (!map[k]) map[k] = Object.assign({ isDraft: false }, apiLabelsCache[k]);
      });
    }
    var drafts = loadDraftLabels();
    Object.keys(drafts).forEach(function (k) {
      if (!map[k]) map[k] = Object.assign({ isDraft: true, count: 0 }, drafts[k]);
      else if (map[k].count > 0) removeDraftLabel(k);
    });
    var list = Object.keys(map).map(function (k) { return map[k]; });
    if (opts.sort !== false) list.sort(function (a, b) { return a.label.localeCompare(b.label, 'vi'); });
    return { labels: list.map(function (x) { return x.label; }), counts: list, loadedPosts: items.length, totalPosts: feedState.posts.total || items.length, hasMore: Boolean(feedState.posts.hasMore) };
  }

  function collectPostLabels() {
    var data = getPostLabelsData({ sort: true });
    if (elPostLabel) {
      var cur = elPostLabel.value;
      elPostLabel.innerHTML = '<option value="">Tất cả nhãn</option>' + data.labels.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; }).join('');
      if (cur && data.labels.indexOf(cur) !== -1) elPostLabel.value = cur;
    }
  }

  function fetchLabelsViaBloggerApi() {
    if (!BLOGGER_API_KEY) return Promise.resolve(null);
    var map = Object.create(null);
    function fetchPage(pageToken) {
      var url = 'https://www.googleapis.com/blogger/v3/blogs/' + encodeURIComponent(BLOG_ID) + '/posts?key=' + encodeURIComponent(BLOGGER_API_KEY) + '&maxResults=500&fields=nextPageToken,items(id,published,labels)';
      if (pageToken) url += '&pageToken=' + encodeURIComponent(pageToken);
      return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        data.items.forEach(function (post) {
          var seen = Object.create(null);
          (post.labels || []).forEach(function (lbl) {
            var clean = decodeEntities(lbl || '').trim();
            if (!clean || seen[clean]) return;
            seen[clean] = true;
            if (!map[clean]) map[clean] = { label: clean, count: 0, latestPublished: post.published || '', url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean), isDraft: false };
            map[clean].count += 1;
            if (post.published && (!map[clean].latestPublished || post.published > map[clean].latestPublished)) map[clean].latestPublished = post.published;
          });
        });
        if (data.nextPageToken) return fetchPage(data.nextPageToken);
      }).catch(function () {});
    }
    return fetchPage('').then(function () {
      if (Object.keys(map).length) { apiLabelsCache = map; collectPostLabels(); renderLabelsPage(); }
      return map;
    });
  }

  function loadAllPostLabels(forceReload) {
    if (!requireAdmin(true)) return Promise.resolve(getPostLabelsData());
    var start = forceReload ? fetchFeedBatch('posts', true) : ensureFeedLoaded('posts', false);
    return start.then(function step() {
      if (!isAuthorized() || !feedState.posts.hasMore) return getPostLabelsData();
      return fetchFeedBatch('posts', false).then(step);
    }).then(function (data) {
      if (!data.counts.length) return fetchLabelsViaBloggerApi().then(function () { return getPostLabelsData(); });
      return data;
    });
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
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td><td><div class="tkb-post-cell">' + (it.thumb ? '<img class="tkb-thumb" src="' + esc(it.thumb) + '" alt="" loading="lazy" />' : '') + '<div><strong>' + esc(it.title) + '</strong>' + (badges ? '<div class="tkb-label-tags">' + badges + '</div>' : '') + '</div></div></td><td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td><td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    } else if (key === 'pages') {
      tb.innerHTML = slice.map(function (it) {
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td><td><strong>' + esc(it.title) + '</strong></td><td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td><td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    } else {
      tb.innerHTML = slice.map(function (it) {
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td><td><strong>' + esc(it.author) + '</strong><div class="tkb-detail tkb-detail--spaced">' + esc(it.summary) + '</div></td><td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td><td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    }
    setTextClean(document.getElementById(st.metaId), 'Hiển thị ' + slice.length + ' / ' + list.length + ' mục (đã tải ' + st.items.length + (st.total ? ' / ' + st.total : '') + ')');
    setTextClean(document.getElementById(st.pageId), 'Trang ' + st.page + ' / ' + totalPages);
    var prevBtn = document.getElementById(st.prevId);
    var nextBtn = document.getElementById(st.nextId);
    var moreBtn = document.getElementById(st.moreId);
    if (prevBtn) prevBtn.disabled = st.page <= 1;
    if (nextBtn) nextBtn.disabled = st.page >= totalPages;
    if (moreBtn) { moreBtn.disabled = st.loading || !st.hasMore; moreBtn.textContent = st.loading ? 'Đang tải...' : st.hasMore ? 'Tải thêm feed' : 'Đã hết feed'; }
  }

  function renderLabelsPage() {
    var tb = document.getElementById(labelState.tbodyId);
    var data = getPostLabelsData({ sort: true });
    setTextClean(document.getElementById(labelState.badgeId), data.counts.length);
    if (!tb || !isAuthorized()) return;
    var q = ((document.getElementById(labelState.searchId) || {}).value || '').trim().toLowerCase();
    var list = data.counts.filter(function (row) { return !q || row.label.toLowerCase().indexOf(q) !== -1 || getLabelVi(row.label).toLowerCase().indexOf(q) !== -1; });
    var size = labelState.pageSize || FEED_PAGE_SIZE;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (labelState.page > totalPages) labelState.page = totalPages;
    var slice = list.slice((labelState.page - 1) * size, labelState.page * size);
    tb.innerHTML = slice.length ? slice.map(function (row) {
      var vi = getLabelVi(row.label);
      return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(row.label) + '">' + esc(row.label) + '</button>' + (vi ? '<div class="tkb-muted tkb-label-vi">' + esc(vi) + '</div>' : '') + '</td><td><strong>' + row.count + ' bài viết</strong></td><td><a class="tkb-link-detail" href="' + esc(row.url) + '" target="_blank" rel="noopener noreferrer">' + esc(row.url) + '</a></td><td>' + esc(fmtDate(row.latestPublished) || '--') + '</td></tr>';
    }).join('') : '<tr><td colspan="' + labelState.colspan + '">Chưa có nhãn nào.</td></tr>';
    setTextClean(document.getElementById(labelState.metaId), 'Hiển thị ' + slice.length + ' / ' + list.length + ' nhãn');
    setTextClean(document.getElementById(labelState.pageId), 'Trang ' + labelState.page + ' / ' + totalPages);
  }

  function fetchFeedBatch(key, reset) {
    if (!isAuthorized()) return Promise.resolve();
    var st = feedState[key];
    if (st.loading) return Promise.resolve();
    if (reset) { st.items = []; st.nextStart = 1; st.hasMore = true; st.page = 1; }
    if (!st.hasMore) { renderFeedPage(key); if (key === 'posts') renderLabelsPage(); return Promise.resolve(); }
    st.loading = true;
    return new Promise(function (resolve) {
      var cbName = st.cbPrefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1e5);
      var done = false;
      var script = document.createElement('script');
      var timer = setTimeout(function () { finish(null); }, 12000);
      function finish(data) {
        if (done) return; done = true; clearTimeout(timer);
        try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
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
        if (key === 'posts') { collectPostLabels(); renderLabelsPage(); }
        renderFeedPage(key);
        renderBlogFields();
        renderBloggerSettingsPanel();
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
    if (force || !st.items.length) return fetchFeedBatch(key, true);
    renderFeedPage(key);
    if (key === 'posts') renderLabelsPage();
    return Promise.resolve();
  }

  function showSectionView(sec, navKey, updateHash, hashValue) {
    if (!isAuthorized()) return;
    activeSection = sections[sec] ? sec : 'overview';
    Object.keys(sections).forEach(function (k) { if (sections[k]) sections[k].hidden = k !== activeSection; });
    if (elNav) {
      elNav.querySelectorAll('[data-section]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-section') === (navKey || activeSection));
      });
    }
    setTextClean(elPageTitle, sectionTitles[activeSection] || 'TRANG QUẢN TRỊ');
    setDrawerOpen(false);
    if (updateHash !== false) {
      var nextHash = '#' + (hashValue || activeSection);
      try { history.replaceState(null, '', nextHash); } catch (e) { location.hash = nextHash; }
    }
  }

  function parseHashTarget(rawHash) {
    var raw = String(rawHash || '').replace(/^#/, '').trim();
    if (!raw) return { section: 'overview', params: {} };
    var parts = raw.split('?');
    var params = {};
    if (parts[1]) new URLSearchParams(parts[1]).forEach(function (v, k) { params[k] = v; });
    return { section: (parts[0] || 'overview').replace(/^\/+|\/+$/g, '') || 'overview', params: params };
  }

  function applyDeepLink(target) {
    if (!target || !isAuthorized()) return;
    var sec = sections[target.section] ? target.section : 'overview';
    showSectionView(sec, sec, false, sec);
    if (sec === 'blog') {
      injectBlogActionBar();
      loadSharedBlogInfoForAdmin(true).then(function () {
        if (isAuthorized()) { renderBlogFields(); renderBloggerSettingsPanel(); }
      });
    }
    if (sec === 'posts' || sec === 'pages' || sec === 'comments') ensureFeedLoaded(sec, false);
    if (sec === 'labels') ensureFeedLoaded('posts', false).then(function () { if (isAuthorized()) renderLabelsPage(); });
  }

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
          if (isAuthorized()) { renderBlogFields(); renderBloggerSettingsPanel(); }
        });
      }
      if ((sec === 'orders' || sec === 'customers') && window.tkbAdminOrders && !window.tkbAdminOrders.hasOrders()) window.tkbAdminOrders.loadOrders(false);
      if (sec === 'labels') ensureFeedLoaded('posts', false).then(function () { if (isAuthorized()) renderLabelsPage(); });
      if (sec === 'posts' || sec === 'pages' || sec === 'comments') ensureFeedLoaded(sec, false);
    });
  }

  root.addEventListener('click', function (e) {
    if (!requireAdmin(false)) return;
    var backBtn = e.target.closest('[data-back]');
    if (backBtn) { var b = backBtn.getAttribute('data-back'); showSectionView(b, b, true, b); return; }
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

  if (elPostLabel) elPostLabel.addEventListener('change', function () { if (requireAdmin(false)) { feedState.posts.page = 1; renderFeedPage('posts'); } });

  document.addEventListener('tkb:admin-auth', function (e) {
    if (e.detail && e.detail.authorized) {
      injectBlogActionBar();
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
    showSection: function (sec, navKey, updateHash, hashValue) { if (requireAdmin(true)) showSectionView(sec, navKey, updateHash, hashValue); },
    ensureFeedLoaded: ensureFeedLoaded,
    getLabels: function (options) { return getPostLabelsData(options); },
    loadAllLabels: function (forceReload) { return loadAllPostLabels(Boolean(forceReload)); },
    renderLabels: renderLabelsPage,
    syncBlogInfo: syncBlogInfoUI,
    reloadBlogInfo: function () { return loadSharedBlogInfoForAdmin(true).then(function (info) { if (isAuthorized()) { renderBlogFields(); renderBloggerSettingsPanel(); } return info; }); },
    getBlogSettings: loadBlogSettings,
    saveBlogSettings: function (cfg) { var saved = saveBlogSettings(cfg); applyBlogSettings(saved); return saved; },
    downloadBlogData: downloadBlogDataJson,
    downloadBlogDataJson: downloadBlogDataJson,
    downloadBlogDataXml: downloadBlogDataXml,
    setMsg: setMsg,
    setDrawerOpen: setDrawerOpen,
    setSidebarCollapsed: applySidebarCollapsed,
    loginPageUrl: LOGIN_PAGE_URL,
    accountPageUrl: ACCOUNT_PAGE_URL,
    destroy: function () { observers.forEach(function (obs) { obs.disconnect(); }); observers = []; clearTimeout(msgTimer); }
  };

  initSidebarControls();
  pendingDeepLink = parseHashTarget(location.hash);
  applyBlogSettings(loadBlogSettings());
  renderBlogFields();
  injectBlogActionBar();
  if (isAuthorized()) {
    syncBlogInfoUI();
    ensureFeedLoaded('posts', false);
    ensureFeedLoaded('pages', false);
    ensureFeedLoaded('comments', false);
    if (pendingDeepLink) applyDeepLink(pendingDeepLink);
  } else {
    clearProtectedBlogData();
  }
})();
