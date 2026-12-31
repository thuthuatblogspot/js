(function () {
  'use strict';

  var root = document.getElementById('tkb-admin');
  if (!root || root.dataset.tkbShellInit === 'true') return;
  root.dataset.tkbShellInit = 'true';

  var BLOG_ID = (window.tkbAdminAuth && window.tkbAdminAuth.blogId) || '1452417794068999357';
  var BLOG_BASE_URL = 'https://www.thietkeblogspot.com';
  var BLOGGER_API_KEY = 'AIzaSyAvhka1h4zAy7kIDiDTH_bbW7vjrXa5JsY';
  var FEED_PAGE_SIZE = 20;
  var FEED_CACHE_TTL_MS = 3 * 60 * 1000;
  var MSG_AUTO_HIDE_MS = 3200;
  var BLOG_SETTINGS_KEY = 'tkb_adm_blog_settings_' + BLOG_ID;
  var LABEL_VI_KEY = 'tkb_adm_label_vi_' + BLOG_ID;
  var DRAFT_LABELS_KEY = 'tkb_adm_draft_labels_' + BLOG_ID;
  var SHARED_BLOG_INFO_KEY = 'tkb_shared_blog_info_' + BLOG_ID;
  var SHARED_BLOG_INFO_TTL = 5 * 60 * 1000;
  var DEFAULT_BLOG_DESC = 'Thiết kế Blogspot - Chia sẻ giao diện, thủ thuật và giải pháp web';

  var sectionTitles = {
    overview: 'TRANG QUẢN TRỊ · TỔNG QUAN',
    orders: 'TRANG QUẢN TRỊ · ĐƠN HÀNG',
    customers: 'TRANG QUẢN TRỊ · KHÁCH HÀNG',
    posts: 'TRANG QUẢN TRỊ · BÀI VIẾT',
    labels: 'TRANG QUẢN TRỊ · NHÃN',
    pages: 'TRANG QUẢN TRỊ · TRANG',
    comments: 'TRANG QUẢN TRỊ · BÌNH LUẬN',
    blog: 'TRANG QUẢN TRỊ · THÔNG TIN BLOG'
  };

  var sections = {};
  Object.keys(sectionTitles).forEach(function (k) {
    sections[k] = document.getElementById('tkb-sec-' + k);
  });

  var elNav = document.getElementById('tkb-adm-nav');
  var elPageTitle = document.getElementById('tkb-page-title');
  var elMsg = document.getElementById('tkb-adm-msg');
  var elPostLabel = document.getElementById('tkb-posts-label');

  var activeSection = 'overview';
  var msgTimer = null;
  var activeFeedRequests = 0;
  var inflightFeedPromises = Object.create(null);
  var progressEl = null;
  var apiLabelsCache = null;

  var feedState = {
    posts: { path: '/feeds/posts/default', cbPrefix: 'tkbPostsCb', tbodyId: 'tkb-posts-tbody', searchId: 'tkb-posts-search', sizeId: 'tkb-posts-size', reloadId: 'tkb-posts-reload', prevId: 'tkb-posts-prev', nextId: 'tkb-posts-next', moreId: 'tkb-posts-more', pageId: 'tkb-posts-page', metaId: 'tkb-posts-meta', badgeId: 'tkb-nav-cnt-posts', items: [], total: 0, nextStart: 1, hasMore: true, loading: false, page: 1, pageSize: 20, colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem bài viết.' },
    pages: { path: '/feeds/pages/default', cbPrefix: 'tkbPagesCb', tbodyId: 'tkb-pages-tbody', searchId: 'tkb-pages-search', sizeId: 'tkb-pages-size', reloadId: 'tkb-pages-reload', prevId: 'tkb-pages-prev', nextId: 'tkb-pages-next', moreId: 'tkb-pages-more', pageId: 'tkb-pages-page', metaId: 'tkb-pages-meta', badgeId: 'tkb-nav-cnt-pages', items: [], total: 0, nextStart: 1, hasMore: true, loading: false, page: 1, pageSize: 20, colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem trang.' },
    comments: { path: '/feeds/comments/default', cbPrefix: 'tkbCommentsCb', tbodyId: 'tkb-comments-tbody', searchId: 'tkb-comments-search', sizeId: 'tkb-comments-size', reloadId: 'tkb-comments-reload', prevId: 'tkb-comments-prev', nextId: 'tkb-comments-next', moreId: 'tkb-comments-more', pageId: 'tkb-comments-page', metaId: 'tkb-comments-meta', badgeId: 'tkb-nav-cnt-comments', items: [], total: 0, nextStart: 1, hasMore: true, loading: false, page: 1, pageSize: 20, colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem bình luận.' }
  };

  var labelState = { tbodyId: 'tkb-labels-tbody', searchId: 'tkb-labels-search', sizeId: 'tkb-labels-size', reloadId: 'tkb-labels-reload', prevId: 'tkb-labels-prev', nextId: 'tkb-labels-next', moreId: 'tkb-labels-more', pageId: 'tkb-labels-page', metaId: 'tkb-labels-meta', badgeId: 'tkb-nav-cnt-labels', page: 1, pageSize: 20, colspan: 4, emptyText: 'Vui lòng đăng nhập Admin để xem nhãn.' };

  var blogMeta = { id: BLOG_ID, title: 'Thiết kế Blogspot', description: DEFAULT_BLOG_DESC, url: BLOG_BASE_URL + '/', locale: 'vi', published: '--', updated: '' };

  function ensureTopProgress() {
    if (progressEl) return;
    progressEl = document.createElement('div');
    progressEl.className = 'tkb-top-progress';
    progressEl.innerHTML = '<div class="tkb-top-progress-bar"></div>';
    root.appendChild(progressEl);
  }

  function setGlobalLoading(delta) {
    ensureTopProgress();
    activeFeedRequests = Math.max(0, activeFeedRequests + delta);
    root.classList.toggle('is-loading', activeFeedRequests > 0);
  }

  function renderSkeletonRows(tbody, colspan, rows) {
    if (!tbody) return;
    var html = '';
    for (var i = 0; i < (rows || 5); i++) {
      html += '<tr class="tkb-skeleton-row">';
      for (var c = 0; c < colspan; c++) {
        var cls = c === 0 ? 'tkb-skel tkb-skel--sm' : (c === 1 ? 'tkb-skel tkb-skel--lg' : 'tkb-skel tkb-skel--md');
        html += '<td><span class="' + cls + '"></span></td>';
      }
      html += '</tr>';
    }
    tbody.innerHTML = html;
  }

  function isAuthorized() {
    if (window.tkbAdminAuth && typeof window.tkbAdminAuth.isAuthorized === 'function') return Boolean(window.tkbAdminAuth.isAuthorized());
    return root.dataset.tkbAccess === 'authorized';
  }

  function requireAdmin(showFeedback) {
    if (window.tkbAdminAuth && typeof window.tkbAdminAuth.requireAdmin === 'function') {
      var ok = Boolean(window.tkbAdminAuth.requireAdmin());
      if (!ok && showFeedback) setMsg('error', 'Phiên quản trị chưa sẵn sàng.');
      return ok;
    }
    return isAuthorized();
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function setTextClean(node, text) { if (node) node.textContent = String(text == null ? '' : text); }

  function fmtDate(val) {
    if (!val) return '';
    var d = new Date(val);
    return isNaN(d.getTime()) ? String(val) : d.toLocaleString('vi-VN');
  }

  function extractFeedId(raw) {
    var m = String(raw || '').match(/(?:post|page|comment)-(\d+)/i);
    if (m) return m[1];
    var p = String(raw || '').split(/[^0-9]+/).filter(Boolean);
    return p.length ? p[p.length - 1] : String(raw || '');
  }

  function setMsg(type, text) {
    clearTimeout(msgTimer);
    if (!elMsg) return;
    elMsg.className = 'tkb-msg ' + (type || 'info');
    elMsg.textContent = text;
    elMsg.hidden = false;
    msgTimer = setTimeout(function () { elMsg.hidden = true; }, MSG_AUTO_HIDE_MS);
  }

  function readFeedCache(key) {
    try {
      var raw = sessionStorage.getItem('tkb_feed_cache_' + BLOG_ID + '_' + key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || Date.now() - parsed.ts > FEED_CACHE_TTL_MS) return null;
      return parsed.data || null;
    } catch (e) { return null; }
  }

  function writeFeedCache(key, st) {
    try {
      sessionStorage.setItem('tkb_feed_cache_' + BLOG_ID + '_' + key, JSON.stringify({
        ts: Date.now(),
        data: { items: st.items.slice(0, 120), total: st.total, nextStart: st.nextStart, hasMore: st.hasMore }
      }));
    } catch (e) {}
  }

  function hydrateFeedFromCache(key) {
    var st = feedState[key];
    var cached = readFeedCache(key);
    if (!cached || !Array.isArray(cached.items) || !cached.items.length) return false;
    st.items = cached.items;
    st.total = cached.total || cached.items.length;
    st.nextStart = cached.nextStart || (cached.items.length + 1);
    st.hasMore = Boolean(cached.hasMore);
    setTextClean(document.getElementById(st.badgeId), st.total || st.items.length);
    renderFeedPage(key);
    return true;
  }

  function getPostLabelsData() {
    var map = Object.create(null);
    feedState.posts.items.forEach(function (it) {
      (it.labels || []).forEach(function (lbl) {
        if (!map[lbl]) map[lbl] = { label: lbl, count: 0, latestPublished: it.published || '', url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(lbl) };
        map[lbl].count += 1;
      });
    });
    var list = Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return a.label.localeCompare(b.label, 'vi'); });
    return { labels: list.map(function (x) { return x.label; }), counts: list };
  }

  function collectPostLabels() {
    if (!elPostLabel) return;
    var data = getPostLabelsData();
    var cur = elPostLabel.value;
    elPostLabel.innerHTML = '<option value="">Tất cả nhãn</option>' + data.labels.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; }).join('');
    if (cur && data.labels.indexOf(cur) !== -1) elPostLabel.value = cur;
  }

  function renderFeedPage(key) {
    var st = feedState[key];
    var tb = document.getElementById(st.tbodyId);
    if (!tb) return;
    if (!isAuthorized()) {
      tb.innerHTML = '<tr><td colspan="' + st.colspan + '">' + esc(st.emptyText) + '</td></tr>';
      return;
    }
    var q = ((document.getElementById(st.searchId) || {}).value || '').trim().toLowerCase();
    var lbl = key === 'posts' && elPostLabel ? (elPostLabel.value || '') : '';
    var list = st.items.filter(function (it) {
      if (lbl && (!it.labels || it.labels.indexOf(lbl) === -1)) return false;
      if (!q) return true;
      return [it.id, it.title, it.author, it.summary, it.url].join(' ').toLowerCase().indexOf(q) !== -1;
    });
    var size = st.pageSize || FEED_PAGE_SIZE;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (st.page > totalPages) st.page = totalPages;
    var slice = list.slice((st.page - 1) * size, st.page * size);
    if (!slice.length) {
      tb.innerHTML = '<tr><td colspan="' + st.colspan + '">Không có dữ liệu phù hợp.</td></tr>';
    } else if (key === 'posts') {
      tb.innerHTML = slice.map(function (it) {
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td><td><div class="tkb-post-cell">' + (it.thumb ? '<img class="tkb-thumb" src="' + esc(it.thumb) + '" alt="" loading="lazy" decoding="async" />' : '') + '<div><strong>' + esc(it.title) + '</strong></div></div></td><td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td><td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    } else {
      tb.innerHTML = slice.map(function (it) {
        return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(it.id) + '">' + esc(it.id) + '</button></td><td><strong>' + esc(it.title || it.author) + '</strong></td><td>' + (it.url ? '<a class="tkb-link-detail" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.url) + '</a>' : '--') + '</td><td>' + esc(fmtDate(it.published)) + '</td></tr>';
      }).join('');
    }
    setTextClean(document.getElementById(st.metaId), 'Hiển thị ' + slice.length + ' / ' + list.length + ' mục');
    setTextClean(document.getElementById(st.pageId), 'Trang ' + st.page + ' / ' + totalPages);
    var prevBtn = document.getElementById(st.prevId);
    var nextBtn = document.getElementById(st.nextId);
    var moreBtn = document.getElementById(st.moreId);
    if (prevBtn) prevBtn.disabled = st.page <= 1;
    if (nextBtn) nextBtn.disabled = st.page >= totalPages;
    if (moreBtn) { moreBtn.disabled = st.loading || !st.hasMore; moreBtn.textContent = st.loading ? 'Đang tải...' : (st.hasMore ? 'Tải thêm feed' : 'Đã hết feed'); }
  }

  function renderLabelsPage() {
    var tb = document.getElementById(labelState.tbodyId);
    var data = getPostLabelsData();
    setTextClean(document.getElementById(labelState.badgeId), data.counts.length);
    if (!tb || !isAuthorized()) return;
    tb.innerHTML = data.counts.length ? data.counts.map(function (row) {
      return '<tr><td><button type="button" class="tkb-id-pill" data-copy="' + esc(row.label) + '">' + esc(row.label) + '</button></td><td><strong>' + row.count + ' bài viết</strong></td><td><a class="tkb-link-detail" href="' + esc(row.url) + '" target="_blank" rel="noopener noreferrer">' + esc(row.url) + '</a></td><td>' + esc(fmtDate(row.latestPublished) || '--') + '</td></tr>';
    }).join('') : '<tr><td colspan="4">Chưa có nhãn nào.</td></tr>';
  }

  function fetchFeedBatch(key, reset) {
    if (!isAuthorized()) return Promise.resolve();
    var st = feedState[key];
    var inflightKey = key + ':' + (reset ? 'reset' : 'next');
    if (inflightFeedPromises[inflightKey]) return inflightFeedPromises[inflightKey];
    if (st.loading) return Promise.resolve();
    if (reset) { st.items = []; st.nextStart = 1; st.hasMore = true; st.page = 1; }
    if (!st.hasMore) { renderFeedPage(key); return Promise.resolve(); }

    st.loading = true;
    setGlobalLoading(1);
    var tbEl = document.getElementById(st.tbodyId);
    if (!st.items.length) renderSkeletonRows(tbEl, st.colspan, 5);

    var p = new Promise(function (resolve) {
      var cbName = st.cbPrefix + '_' + Date.now() + '_' + Math.floor(Math.random() * 1e5);
      var done = false;
      var script = document.createElement('script');
      var timer = setTimeout(function () { finish(null); }, 7500);

      function finish(data) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
        st.loading = false;
        setGlobalLoading(-1);

        var feed = data && data.feed;
        var entries = feed && Array.isArray(feed.entry) ? feed.entry : [];
        var seen = Object.create(null);
        st.items.forEach(function (x) { seen[x.id] = true; });
        entries.forEach(function (e) {
          var id = extractFeedId(e.id && e.id.$t);
          var links = Array.isArray(e.link) ? e.link : [];
          var alt = links.find(function (l) { return l.rel === 'alternate'; }) || links[0] || {};
          if (!seen[id]) {
            seen[id] = true;
            st.items.push({
              id: id,
              title: (e.title && e.title.$t) || '(Không tiêu đề)',
              author: (e.author && e.author[0] && e.author[0].name && e.author[0].name.$t) || 'Ẩn danh',
              summary: ((e.content && e.content.$t) || '').replace(/<[^>]+>/g, ' ').trim(),
              url: alt.href || '',
              published: (e.published && e.published.$t) || '',
              thumb: (e['media$thumbnail'] && e['media$thumbnail'].url) || '',
              labels: Array.isArray(e.category) ? e.category.map(function (c) { return c.term || ''; }).filter(Boolean) : []
            });
          }
        });
        var rawTotal = feed && feed['openSearch$totalResults'] && feed['openSearch$totalResults'].$t;
        st.total = parseInt(rawTotal, 10) || st.items.length;
        st.nextStart += entries.length;
        st.hasMore = entries.length >= FEED_PAGE_SIZE && st.items.length < st.total;
        setTextClean(document.getElementById(st.badgeId), st.total || st.items.length);
        if (key === 'posts') { collectPostLabels(); renderLabelsPage(); }
        renderFeedPage(key);
        if (st.items.length) writeFeedCache(key, st);
        document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
        resolve();
      }

      window[cbName] = finish;
      script.async = true;
      script.src = BLOG_BASE_URL + st.path + '?alt=json-in-script&max-results=' + FEED_PAGE_SIZE + '&start-index=' + st.nextStart + '&callback=' + cbName;
      script.onerror = function () { finish(null); };
      document.body.appendChild(script);
    });

    inflightFeedPromises[inflightKey] = p;
    p.finally(function () { delete inflightFeedPromises[inflightKey]; });
    return p;
  }

  function ensureFeedLoaded(key, force) {
    if (!isAuthorized()) return Promise.resolve();
    var st = feedState[key];
    if (!force && (st.items.length || hydrateFeedFromCache(key))) {
      renderFeedPage(key);
      return Promise.resolve();
    }
    return fetchFeedBatch(key, true);
  }

  function showSectionView(sec, updateHash) {
    if (!isAuthorized()) return;
    activeSection = sections[sec] ? sec : 'overview';
    Object.keys(sections).forEach(function (k) { if (sections[k]) sections[k].hidden = k !== activeSection; });
    if (elNav) {
      elNav.querySelectorAll('[data-section]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-section') === activeSection);
      });
    }
    setTextClean(elPageTitle, sectionTitles[activeSection] || 'TRANG QUẢN TRỊ');
    root.classList.remove('is-mobile-open');
    if (updateHash !== false) {
      try { history.replaceState(null, '', '#' + activeSection); } catch (e) { location.hash = '#' + activeSection; }
    }
  }

  if (elNav) {
    elNav.addEventListener('click', function (e) {
      if (!requireAdmin(false)) return;
      var btn = e.target.closest('[data-section]');
      if (!btn) return;
      var sec = btn.getAttribute('data-section');
      showSectionView(sec, true);
      if (sec === 'posts' || sec === 'pages' || sec === 'comments') ensureFeedLoaded(sec, false);
      if (sec === 'labels') ensureFeedLoaded('posts', false).then(renderLabelsPage);
      if ((sec === 'orders' || sec === 'customers') && window.tkbAdminOrders && !window.tkbAdminOrders.hasOrders()) {
        window.tkbAdminOrders.loadOrders(false);
      }
    });
  }

  var mobileToggle = document.getElementById('tkb-mobile-toggle');
  var backdrop = document.getElementById('tkb-backdrop');
  if (mobileToggle) mobileToggle.addEventListener('click', function () { root.classList.toggle('is-mobile-open'); });
  if (backdrop) backdrop.addEventListener('click', function () { root.classList.remove('is-mobile-open'); });

  var collapseBtn = document.getElementById('tkb-collapse-btn');
  if (collapseBtn) collapseBtn.addEventListener('click', function () { root.classList.toggle('is-collapsed'); });

  Object.keys(feedState).forEach(function (key) {
    var st = feedState[key];
    var searchEl = document.getElementById(st.searchId);
    var sizeEl = document.getElementById(st.sizeId);
    var reloadEl = document.getElementById(st.reloadId);
    var prevEl = document.getElementById(st.prevId);
    var nextEl = document.getElementById(st.nextId);
    var moreEl = document.getElementById(st.moreId);
    if (searchEl) searchEl.addEventListener('input', function () { st.page = 1; renderFeedPage(key); });
    if (sizeEl) sizeEl.addEventListener('change', function (e) { st.pageSize = parseInt(e.target.value, 10) || FEED_PAGE_SIZE; st.page = 1; renderFeedPage(key); });
    if (reloadEl) reloadEl.addEventListener('click', function () { if (requireAdmin(true)) fetchFeedBatch(key, true); });
    if (prevEl) prevEl.addEventListener('click', function () { if (st.page > 1) { st.page--; renderFeedPage(key); } });
    if (nextEl) nextEl.addEventListener('click', function () { st.page++; renderFeedPage(key); });
    if (moreEl) moreEl.addEventListener('click', function () { if (requireAdmin(true)) fetchFeedBatch(key, false); });
  });

  if (elPostLabel) elPostLabel.addEventListener('change', function () { feedState.posts.page = 1; renderFeedPage('posts'); });

  document.addEventListener('tkb:admin-auth', function (e) {
    if (e.detail && e.detail.authorized) {
      ['posts', 'pages', 'comments'].forEach(function (k) {
        hydrateFeedFromCache(k);
        ensureFeedLoaded(k, false);
      });
    }
  });

  window.tkbAdminShell = {
    showSection: function (sec) { if (requireAdmin(true)) showSectionView(sec, true); },
    ensureFeedLoaded: ensureFeedLoaded,
    setMsg: setMsg
  };

  ensureTopProgress();
  if (isAuthorized()) {
    ['posts', 'pages', 'comments'].forEach(function (k) {
      hydrateFeedFromCache(k);
      ensureFeedLoaded(k, false);
    });
  }
})();
