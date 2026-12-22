(function () {
  'use strict';

  var root = document.getElementById('tkb-admin');
  if (!root || root.dataset.tkbOrdersInit === 'true') return;
  root.dataset.tkbOrdersInit = 'true';

  var BLOG_ID = (window.tkbAdminAuth && window.tkbAdminAuth.blogId) || '1452417794068999357';
  var BLOG_BASE_URL = 'https://www.thietkeblogspot.com';
  var ORDER_PRINT_PATH = '/p/chi-tiet-don-hang.html';
  var ORDER_API_URL = 'https://script.google.com/macros/s/AKfycbw-kYxcGFqorLizfS3FndMdHuEZn2KeZNzacBKu3Xs5K3cZZLJxaINohx6F2a0PNkHqog/exec';
  var ORDERS_CACHE_KEY = 'tkb_admin_orders_' + BLOG_ID;
  var ORDERS_CACHE_TTL = 60 * 1000;
  var MSG_AUTO_HIDE_MS = 3500;
  var STATUS_API_TIMEOUT_MS = 15000;

  var STATUS_LABELS = {
    NEW: 'Mới tạo',
    CONFIRMED: 'Đã xác nhận',
    DELIVERING: 'Đang giao',
    DONE: 'Hoàn tất',
    CANCELLED: 'Đã hủy'
  };

  var STATUS_ORDER = ['NEW', 'CONFIRMED', 'DELIVERING', 'DONE', 'CANCELLED'];

  var elMsg = document.getElementById('tkb-adm-msg');
  var elRefresh = document.getElementById('tkb-adm-refresh');
  var elExport = document.getElementById('tkb-adm-export');
  var elTabs = document.getElementById('tkb-adm-tabs');
  var elSearch = document.getElementById('tkb-adm-search');
  var elStatus = document.getElementById('tkb-adm-status');
  var elSort = document.getElementById('tkb-adm-sort');
  var elFrom = document.getElementById('tkb-adm-from');
  var elTo = document.getElementById('tkb-adm-to');
  var elClearBtn = document.getElementById('tkb-adm-clear-btn');
  var elTbody = document.getElementById('tkb-adm-tbody');

  var elCusSearch = document.getElementById('tkb-cus-search');
  var elCusSort = document.getElementById('tkb-cus-sort');
  var elCusClearBtn = document.getElementById('tkb-cus-clear-btn');
  var elCusTbody = document.getElementById('tkb-cus-tbody');

  var elOdCode = document.getElementById('tkb-od-code');
  var elOdStatus = document.getElementById('tkb-od-status');
  var elOdSave = document.getElementById('tkb-od-save');
  var elOdSaveMsg = document.getElementById('tkb-od-save-msg');
  var elOdTime = document.getElementById('tkb-od-time');
  var elOdTotal = document.getElementById('tkb-od-total');
  var elOdCustomer = document.getElementById('tkb-od-customer');
  var elOdPhone = document.getElementById('tkb-od-phone');
  var elOdEmail = document.getElementById('tkb-od-email');
  var elOdUid = document.getElementById('tkb-od-uid');
  var elOdNote = document.getElementById('tkb-od-note');
  var elOdItems = document.getElementById('tkb-od-items');

  var elCdName = document.getElementById('tkb-cd-name');
  var elCdRank = document.getElementById('tkb-cd-rank');
  var elCdOrders = document.getElementById('tkb-cd-orders');
  var elCdSpent = document.getElementById('tkb-cd-spent');
  var elCdPhone = document.getElementById('tkb-cd-phone');
  var elCdEmail = document.getElementById('tkb-cd-email');
  var elCdUid = document.getElementById('tkb-cd-uid');
  var elCdUserEmail = document.getElementById('tkb-cd-user-email');
  var elCdHistoryCount = document.getElementById('tkb-cd-history-count');
  var elCdHistoryTbody = document.getElementById('tkb-cd-history-tbody');

  var allOrders = [];
  var allCustomers = [];
  var lastFiltered = [];
  var activeTab = '';
  var activeOrderCode = '';
  var activeCustomerKey = '';
  var updatingOrderMap = {};
  var ordersLoadingPromise = null;
  var msgTimer = null;
  var odSaveMsgTimer = null;

  /* =========================================
     TẠO CÁC NÚT THAO TÁC (IN / SỬA / XÓA)
  ========================================= */
  function getOrderDetailActions() {
    var sec = document.getElementById('tkb-sec-order-detail');
    var head = sec && sec.querySelector('.tkb-detail-head');
    return head && head.querySelector('.tkb-detail-actions');
  }

  function ensureDetailActionButtons() {
    var actions = getOrderDetailActions();
    if (!actions) return { print: null, edit: null, del: null };

    var btnPrint = document.getElementById('tkb-od-print');
    if (!btnPrint) {
      btnPrint = document.createElement('a');
      btnPrint.id = 'tkb-od-print';
      btnPrint.className = 'tkb-btn tkb-btn-sm';
      btnPrint.target = '_blank';
      btnPrint.rel = 'noopener noreferrer';
      btnPrint.textContent = 'In đơn hàng';
      actions.insertBefore(btnPrint, actions.firstChild);
    }

    var btnEdit = document.getElementById('tkb-od-edit');
    if (!btnEdit) {
      btnEdit = document.createElement('button');
      btnEdit.type = 'button';
      btnEdit.id = 'tkb-od-edit';
      btnEdit.className = 'tkb-btn tkb-btn-primary tkb-btn-sm';
      btnEdit.textContent = 'Sửa đơn';
      actions.insertBefore(btnEdit, btnPrint.nextSibling);
    }

    var btnDel = document.getElementById('tkb-od-delete');
    if (!btnDel) {
      btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.id = 'tkb-od-delete';
      btnDel.className = 'tkb-btn tkb-btn-danger tkb-btn-sm';
      btnDel.textContent = 'Xóa đơn';
      actions.insertBefore(btnDel, btnEdit.nextSibling);
    }

    return { print: btnPrint, edit: btnEdit, del: btnDel };
  }

  var detailBtns = ensureDetailActionButtons();
  var elOdPrint = detailBtns.print;
  var elOdEdit = detailBtns.edit;
  var elOdDelete = detailBtns.del;

  /* =========================================
     HELPERS
  ========================================= */
  function isAuthorized() {
    return Boolean(window.tkbAdminAuth && window.tkbAdminAuth.isAuthorized());
  }

  function requireAdmin() {
    return Boolean(window.tkbAdminAuth && window.tkbAdminAuth.requireAdmin());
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

  function formatPhone(v) {
    var d = decodeEntities(v).replace(/\D/g, '');
    if (!d) return '';
    if (/^84\d{9}$/.test(d)) return '0' + d.slice(2);
    if (/^[35789]\d{8}$/.test(d)) return '0' + d;
    return d;
  }

  function parseMoney(n) {
    if (typeof n === 'number') return isFinite(n) ? n : 0;
    return parseInt(decodeEntities(n).replace(/\u20ab|₫/g, '').replace(/[^\d-]/g, ''), 10) || 0;
  }

  function money(n) {
    return decodeEntities(new Intl.NumberFormat('vi-VN').format(parseMoney(n)) + '\u20ab');
  }

  function setTextClean(node, text) {
    if (node) node.textContent = decodeEntities(text).replace(/&amp;#8363;|&#8363;/gi, '\u20ab');
  }

  function fmtDate(val) {
    if (!val) return '';
    var d = new Date(val);
    return isNaN(d.getTime()) ? decodeEntities(val) : d.toLocaleString('vi-VN');
  }

  function normalizeStatus(st) {
    var k = String(st || 'NEW').toUpperCase();
    return STATUS_LABELS[k] ? k : 'NEW';
  }

  function sanitizeUrl(raw) {
    var s = decodeEntities(raw || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (s.charAt(0) === '/') return BLOG_BASE_URL + s;
    return '';
  }

  function buildOrderPrintUrl(code) {
    return ORDER_PRINT_PATH + '?order=' + encodeURIComponent(String(code || '').trim());
  }

  function buildItemsText(items) {
    if (!Array.isArray(items) || !items.length) return '';
    return items.map(function (p, idx) {
      var title = decodeEntities(p.title || p.name || 'Sản phẩm');
      var qty = Number(p.quantity || p.qty || 1);
      var lineTotal = Number(p.lineTotal || (Number(p.price || 0) * qty));
      return (idx + 1) + '. ' + title + ' x' + qty + ' (' + lineTotal.toLocaleString('vi-VN') + '₫)';
    }).join('\n');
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

  function setOdSaveMsg(text, tone, autoHideMs) {
    clearTimeout(odSaveMsgTimer);
    if (!elOdSaveMsg) return;
    setTextClean(elOdSaveMsg, text || '');
    elOdSaveMsg.dataset.tone = tone || 'info';
    elOdSaveMsg.style.color = tone === 'error' ? '#b91c1c' : tone === 'success' ? '#15803d' : '#1d4ed8';
    var ttl = typeof autoHideMs === 'number' ? autoHideMs : MSG_AUTO_HIDE_MS;
    if (ttl > 0 && text) {
      odSaveMsgTimer = setTimeout(function () {
        setTextClean(elOdSaveMsg, '');
        elOdSaveMsg.dataset.tone = '';
        elOdSaveMsg.style.color = '';
      }, ttl);
    }
  }

  function readOrdersFromStorage() {
    try {
      var raw = sessionStorage.getItem(ORDERS_CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || Date.now() - parsed.ts > ORDERS_CACHE_TTL || !Array.isArray(parsed.orders)) return null;
      return parsed.orders;
    } catch (e) { return null; }
  }

  function writeOrdersToStorage(orders) {
    try {
      sessionStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify({ ts: Date.now(), orders: orders }));
    } catch (e) {}
  }

  function getOrderCustomerKey(o) {
    var phone = formatPhone(o.phone);
    return String(o.uid || '').trim() || String(o.userEmail || '').trim().toLowerCase() || phone || String(o.email || '').trim().toLowerCase() || o.code;
  }

  function buildCustomers(orders) {
    var map = {};
    orders.forEach(function (o) {
      var k = getOrderCustomerKey(o);
      if (!map[k]) {
        map[k] = {
          key: k,
          name: o.customerName || 'Khách lẻ',
          phone: formatPhone(o.phone),
          email: o.email || '',
          uid: o.uid || '',
          userEmail: o.userEmail || '',
          orderCount: 0,
          spent: 0
        };
      }
      map[k].orderCount++;
      if (normalizeStatus(o.status) !== 'CANCELLED') map[k].spent += parseMoney(o.total);
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function findOrder(code) {
    return allOrders.find(function (o) { return String(o.code || '').trim() === String(code || '').trim(); }) || null;
  }

  function findCustomer(key) {
    return allCustomers.find(function (c) { return String(c.key || '').trim() === String(key || '').trim(); }) || null;
  }

  /* =========================================
     RENDER TABS / OVERVIEW / TABLES
  ========================================= */
  function renderTabCounts() {
    var counts = { '': allOrders.length, NEW: 0, CONFIRMED: 0, DELIVERING: 0, DONE: 0, CANCELLED: 0 };
    allOrders.forEach(function (o) {
      var st = normalizeStatus(o.status);
      if (counts[st] !== undefined) counts[st]++;
    });
    var defs = [
      ['', 'Tất cả'],
      ['NEW', 'Mới tạo'],
      ['CONFIRMED', 'Đã xác nhận'],
      ['DELIVERING', 'Đang giao'],
      ['DONE', 'Hoàn tất'],
      ['CANCELLED', 'Đã hủy']
    ];
    if (elTabs) {
      elTabs.innerHTML = defs.map(function (d) {
        return '<button type="button" class="tkb-tab' + (activeTab === d[0] ? ' is-active' : '') + '" data-status="' + d[0] + '">' + d[1] + ' <span class="tkb-count">' + counts[d[0]] + '</span></button>';
      }).join('');
    }
    setTextClean(document.getElementById('tkb-nav-cnt-orders'), allOrders.length);
    setTextClean(document.getElementById('tkb-nav-cnt-customers'), allCustomers.length);
  }

  function syncOverview() {
    var active = isAuthorized();
    var revenue = 0;
    var newCount = 0;
    allOrders.forEach(function (o) {
      var st = normalizeStatus(o.status);
      if (st !== 'CANCELLED') revenue += parseMoney(o.total);
      if (st === 'NEW') newCount++;
    });

    setTextClean(document.getElementById('tkb-ov-revenue'), active ? money(revenue) : '0₫');
    setTextClean(document.getElementById('tkb-ov-new'), active ? newCount : 0);
    setTextClean(document.getElementById('tkb-ov-customers'), active ? allCustomers.length : 0);

    var postsCnt = (document.getElementById('tkb-nav-cnt-posts') || {}).textContent || '0';
    var commentsCnt = (document.getElementById('tkb-nav-cnt-comments') || {}).textContent || '0';
    setTextClean(document.getElementById('tkb-ov-content'), active ? (postsCnt + ' / ' + commentsCnt) : '0 / 0');

    var days = [];
    var dayMap = {};
    for (var i = 6; i >= 0; i--) {
      var dt = new Date();
      dt.setHours(0, 0, 0, 0);
      dt.setDate(dt.getDate() - i);
      var dObj = {
        key: dt.toISOString().slice(0, 10),
        label: (dt.getDate() < 10 ? '0' : '') + dt.getDate() + '/' + (dt.getMonth() + 1),
        sum: 0
      };
      days.push(dObj);
      dayMap[dObj.key] = dObj;
    }

    if (active) {
      allOrders.forEach(function (o) {
        if (normalizeStatus(o.status) === 'CANCELLED') return;
        var k = String(o.createdAt || '').slice(0, 10);
        if (dayMap[k]) dayMap[k].sum += parseMoney(o.total);
      });
    }

    var maxSum = Math.max.apply(null, days.map(function (d) { return d.sum; }).concat([1]));
    var gridLines = [0, 0.5, 1].map(function (p) {
      var y = Math.round(145 - p * 120);
      return '<line x1="16" y1="' + y + '" x2="600" y2="' + y + '" stroke="#e2e8f0" stroke-dasharray="' + (p === 0 ? '' : '4 4') + '" stroke-width="1" />';
    }).join('');

    var bars = days.map(function (d, idx) {
      var h = Math.round((d.sum / maxSum) * 120);
      var x = 28 + idx * 84;
      var y = 145 - h;
      var valLbl = d.sum > 0 ? (d.sum >= 1000000 ? (d.sum / 1000000).toFixed(1) + 'M' : Math.round(d.sum / 1000) + 'k') : '';
      return '<defs><linearGradient id="tkbBar' + idx + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#185c98"/></linearGradient></defs>' +
        (valLbl ? '<text x="' + (x + 22) + '" y="' + Math.max(y - 6, 14) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#1e293b">' + esc(valLbl) + '</text>' : '') +
        '<rect x="' + x + '" y="' + y + '" width="44" height="' + Math.max(h, 3) + '" rx="7" fill="url(#tkbBar' + idx + ')" />' +
        '<text x="' + (x + 22) + '" y="166" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">' + esc(d.label) + '</text>';
    }).join('');

    var chartRev = document.getElementById('tkb-chart-rev');
    if (chartRev) chartRev.innerHTML = '<svg class="tkb-chart-svg" viewBox="0 0 615 180">' + gridLines + bars + '</svg>';

    var stMap = {};
    var stList = STATUS_ORDER.map(function (k) {
      var color = k === 'NEW' ? '#f59e0b' : k === 'CONFIRMED' ? '#6366f1' : k === 'DELIVERING' ? '#ea580c' : k === 'DONE' ? '#10b981' : '#ef4444';
      var item = { k: k, label: STATUS_LABELS[k], color: color, cnt: 0 };
      stMap[k] = item;
      return item;
    });

    if (active) {
      allOrders.forEach(function (o) {
        var k = normalizeStatus(o.status);
        if (stMap[k]) stMap[k].cnt++;
      });
    }

    var totalSt = (active ? allOrders.length : 0) || 1;
    var r = 48;
    var c = 2 * Math.PI * r;
    var offset = 0;

    var circles = stList.map(function (s) {
      var len = (s.cnt / totalSt) * c;
      var seg = '<circle cx="68" cy="68" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="16" stroke-dasharray="' + len.toFixed(1) + ' ' + c.toFixed(1) + '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 68 68)" />';
      offset += len;
      return seg;
    }).join('');

    var legend = stList.map(function (s) {
      return '<span class="tkb-legend-item"><i class="tkb-legend-dot" style="background:' + s.color + '"></i>' + esc(s.label) + ': <strong>' + s.cnt + '</strong></span>';
    }).join('');

    var chartStatus = document.getElementById('tkb-chart-status');
    if (chartStatus) {
      chartStatus.innerHTML = '<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;"><svg width="136" height="136" viewBox="0 0 136 136"><circle cx="68" cy="68" r="' + r + '" fill="none" stroke="#f1f5f9" stroke-width="16" />' + circles + '<text x="68" y="65" text-anchor="middle" font-size="20" font-weight="900" fill="#0f172a">' + (active ? allOrders.length : 0) + '</text><text x="68" y="82" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b">ĐƠN</text></svg><div class="tkb-legend">' + legend + '</div></div>';
    }

    var ovTb = document.getElementById('tkb-ov-pending-tbody');
    if (!ovTb) return;
    if (!active) {
      ovTb.innerHTML = '<tr><td colspan="4">Đăng nhập Admin để xem danh sách đơn mới.</td></tr>';
      return;
    }
    var pending = allOrders.filter(function (o) { return normalizeStatus(o.status) === 'NEW'; }).slice(0, 5);
    ovTb.innerHTML = pending.length
      ? pending.map(function (o) {
          return '<tr><td><button type="button" class="tkb-code-link" data-open-order="' + esc(o.code) + '">' + esc(o.code) + '</button></td><td><strong>' + esc(o.customerName || 'Khách lẻ') + '</strong></td><td><span class="tkb-money">' + esc(money(o.total)) + '</span></td><td>' + esc(fmtDate(o.createdAt)) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="4">Không có đơn mới chờ xử lý.</td></tr>';
  }

  function renderTable() {
    if (!isAuthorized() || !elTbody) return;
    var q = (elSearch.value || '').trim().toLowerCase();
    var stFilter = (elStatus.value || activeTab || '').toUpperCase();
    var sort = elSort.value || 'newest';
    var from = elFrom.value;
    var to = elTo.value;

    var list = allOrders.filter(function (o) {
      var st = normalizeStatus(o.status);
      if (stFilter && st !== stFilter) return false;
      if (from && String(o.createdAt || '').slice(0, 10) < from) return false;
      if (to && String(o.createdAt || '').slice(0, 10) > to) return false;
      if (q && [o.code, o.customerName, o.phone, o.email, decodeEntities(o.itemsText || '')].join(' ').toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    list.sort(function (a, b) {
      if (sort === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      if (sort === 'total_desc') return parseMoney(b.total) - parseMoney(a.total);
      if (sort === 'total_asc') return parseMoney(a.total) - parseMoney(b.total);
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    lastFiltered = list;
    elTbody.innerHTML = list.length
      ? list.map(function (o) {
          var st = normalizeStatus(o.status);
          var busy = Boolean(updatingOrderMap[String(o.code || '').trim()]);
          var opts = STATUS_ORDER.map(function (s) {
            return '<option value="' + s + '"' + (s === st ? ' selected' : '') + '>' + STATUS_LABELS[s] + '</option>';
          }).join('');
          return '<tr><td><div class="tkb-code-row"><button type="button" class="tkb-code-link" data-open-order="' + esc(o.code) + '">' + esc(o.code) + '</button></div></td>' +
            '<td><strong>' + esc(o.customerName || 'Khách lẻ') + '</strong></td>' +
            '<td><div class="tkb-detail">' + esc(o.itemsText || '') + '</div></td>' +
            '<td><span class="tkb-money">' + esc(money(o.total)) + '</span></td>' +
            '<td><select class="tkb-status-select" data-st="' + st + '" data-order-code="' + esc(o.code) + '"' + (busy ? ' disabled' : '') + '>' + opts + '</select></td>' +
            '<td>' + esc(fmtDate(o.createdAt)) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="6">Không có đơn hàng phù hợp.</td></tr>';
  }

  function renderCustomers() {
    if (!isAuthorized() || !elCusTbody) return;
    var q = (elCusSearch.value || '').trim().toLowerCase();
    var sort = elCusSort.value || 'spent_desc';
    var list = allCustomers.filter(function (c) {
      return !q || [c.name, c.phone, c.email, c.uid, c.userEmail].join(' ').toLowerCase().indexOf(q) !== -1;
    });
    list.sort(function (a, b) {
      if (sort === 'orders_desc') return b.orderCount - a.orderCount;
      if (sort === 'name_asc') return a.name.localeCompare(b.name, 'vi');
      return b.spent - a.spent;
    });
    elCusTbody.innerHTML = list.length
      ? list.map(function (c) {
          var badge = c.spent >= 5000000 ? '<span class="tkb-badge tkb-badge--vip">VIP</span>'
            : c.orderCount > 1 ? '<span class="tkb-badge tkb-badge--repeat">Quay lại</span>'
            : '<span class="tkb-badge tkb-badge--new">Mới</span>';
          return '<tr><td><button type="button" class="tkb-code-link" data-open-customer="' + esc(c.key) + '">' + esc(c.name) + '</button></td><td>' + esc([c.phone, c.email].filter(Boolean).join(' · ') || '--') + '</td><td>' + badge + '</td><td>' + c.orderCount + '</td><td><span class="tkb-money">' + esc(money(c.spent)) + '</span></td></tr>';
        }).join('')
      : '<tr><td colspan="5">Không có khách hàng phù hợp.</td></tr>';
  }

  function renderOrderItems(items) {
    if (!Array.isArray(items) || !items.length) return [];
    return items.map(function (it) {
      if (!it || typeof it !== 'object') return null;
      var name = decodeEntities(it.name || it.title || it.productName || it.code || 'Sản phẩm');
      var qty = parseInt(it.qty || it.quantity || 1, 10) || 1;
      var price = parseMoney(it.price || it.unitPrice || 0);
      var lineTotal = parseMoney(it.total || it.lineTotal || (price * qty));
      var url = sanitizeUrl(it.url || it.link || it.productUrl || it.href || '');
      var row = document.createElement('div');
      row.className = 'tkb-item-row';
      var left = document.createElement('div');
      if (url) {
        var a = document.createElement('a');
        a.className = 'tkb-item-link';
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        setTextClean(a, name);
        left.appendChild(a);
        var ext = document.createElement('span');
        ext.className = 'tkb-item-ext';
        ext.textContent = '\u2197';
        left.appendChild(ext);
      } else {
        var sp = document.createElement('strong');
        setTextClean(sp, name);
        left.appendChild(sp);
      }
      var meta = document.createElement('div');
      var parts = ['SL: ' + qty];
      if (price) parts.push(money(price));
      var totalText = lineTotal ? money(lineTotal) : '';
      meta.textContent = parts.join(' \u00d7 ') + (totalText ? ' = ' + totalText : '');
      row.appendChild(left);
      row.appendChild(meta);
      return row;
    }).filter(Boolean);
  }

  function syncOrderDetailControls(code, status) {
    var key = String(code || '').trim();
    var busy = Boolean(updatingOrderMap[key]);
    var st = normalizeStatus(status);
    if (elOdStatus) {
      elOdStatus.value = st;
      elOdStatus.dataset.st = st;
      elOdStatus.disabled = busy;
    }
    if (elOdSave) {
      elOdSave.disabled = busy;
      elOdSave.textContent = busy ? 'Đang lưu...' : 'Lưu trạng thái';
    }
    if (elOdEdit) elOdEdit.disabled = busy;
    if (elOdDelete) elOdDelete.disabled = busy;
  }

  function emitShowSection(sec, navKey, updateHash, hashValue) {
    document.dispatchEvent(new CustomEvent('tkb:show-section', {
      detail: { section: sec, navKey: navKey, updateHash: updateHash, hashValue: hashValue }
    }));
  }

  function renderOrderDetail(code, updateHash) {
    if (!requireAdmin()) return;
    var o = findOrder(code);
    if (!o) {
      setMsg('error', 'Không tìm thấy đơn hàng ' + code + '.');
      emitShowSection('orders', 'orders', true, 'orders');
      return;
    }
    activeOrderCode = o.code;
    setTextClean(elOdCode, o.code);
    syncOrderDetailControls(o.code, o.status);
    if (elOdPrint) {
      elOdPrint.href = buildOrderPrintUrl(o.code);
      elOdPrint.title = 'Mở trang in đơn hàng ' + o.code;
    }
    setTextClean(elOdTime, fmtDate(o.createdAt) || '--');
    setTextClean(elOdTotal, money(o.total));
    setTextClean(elOdCustomer, o.customerName || 'Khách lẻ');
    setTextClean(elOdPhone, formatPhone(o.phone) || '--');
    setTextClean(elOdEmail, o.email || '--');
    setTextClean(elOdUid, [o.uid, o.userEmail].filter(Boolean).join(' · ') || '--');
    setTextClean(elOdNote, o.note || o.address || '--');
    elOdItems.innerHTML = '';
    var rows = renderOrderItems(o.items);
    if (rows.length) rows.forEach(function (r) { elOdItems.appendChild(r); });
    else setTextClean(elOdItems, o.itemsText || '--');
    emitShowSection('order-detail', 'orders', updateHash !== false, 'order?code=' + encodeURIComponent(o.code));
  }

  function renderCustomerDetail(key, updateHash) {
    if (!requireAdmin()) return;
    var c = findCustomer(key);
    if (!c) {
      setMsg('error', 'Không tìm thấy khách hàng.');
      emitShowSection('customers', 'customers', true, 'customers');
      return;
    }
    activeCustomerKey = c.key;
    setTextClean(elCdName, c.name || 'Khách lẻ');
    elCdRank.innerHTML = c.spent >= 5000000 ? '<span class="tkb-badge tkb-badge--vip">VIP</span>'
      : c.orderCount > 1 ? '<span class="tkb-badge tkb-badge--repeat">Quay lại</span>'
      : '<span class="tkb-badge tkb-badge--new">Mới</span>';
    setTextClean(elCdOrders, c.orderCount);
    setTextClean(elCdSpent, money(c.spent));
    setTextClean(elCdPhone, c.phone || '--');
    setTextClean(elCdEmail, c.email || '--');
    setTextClean(elCdUid, c.uid || '--');
    setTextClean(elCdUserEmail, c.userEmail || '--');
    var hist = allOrders.filter(function (o) { return getOrderCustomerKey(o) === c.key; });
    setTextClean(elCdHistoryCount, hist.length);
    elCdHistoryTbody.innerHTML = hist.length
      ? hist.map(function (o) {
          var st = normalizeStatus(o.status);
          return '<tr><td><button type="button" class="tkb-code-link" data-open-order="' + esc(o.code) + '">' + esc(o.code) + '</button></td><td>' + esc(fmtDate(o.createdAt)) + '</td><td><div class="tkb-detail">' + esc(o.itemsText || '') + '</div></td><td><span class="tkb-money">' + esc(money(o.total)) + '</span></td><td>' + esc(STATUS_LABELS[st] || st) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="5">Chưa có lịch sử đơn hàng.</td></tr>';
    emitShowSection('customer-detail', 'customers', updateHash !== false, 'customer?key=' + encodeURIComponent(c.key));
  }

  /* =========================================
     API CALL
  ========================================= */
  function callOrderApi(payload) {
    if (!requireAdmin()) return Promise.reject(new Error('Không có quyền Admin.'));
    var body = Object.assign({ blogId: BLOG_ID }, payload || {});
    return window.tkbAdminAuth.getIdToken(false).then(function (token) {
      if (!token) throw new Error('Không lấy được Firebase ID Token.');
      body.idToken = token;
      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, STATUS_API_TIMEOUT_MS) : null;
      return fetch(ORDER_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined
      }).finally(function () { if (timer) clearTimeout(timer); });
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = {};
        try { data = JSON.parse(txt); } catch (e) {}
        if (!res.ok || data.ok === false || data.success === false) {
          throw new Error(data.message || data.error || ('HTTP ' + res.status));
        }
        return data;
      });
    });
  }

  function clearProtectedOrderData() {
    allOrders = [];
    allCustomers = [];
    lastFiltered = [];
    activeOrderCode = '';
    activeCustomerKey = '';
    updatingOrderMap = {};
    if (elTbody) elTbody.innerHTML = '';
    if (elCusTbody) elCusTbody.innerHTML = '';
    if (elCdHistoryTbody) elCdHistoryTbody.innerHTML = '';
    renderTabCounts();
    syncOverview();
  }

  function applyOrdersData(orders) {
    if (!isAuthorized()) return;
    allOrders = orders;
    allCustomers = buildCustomers(allOrders);
    writeOrdersToStorage(allOrders);
    renderTabCounts();
    renderTable();
    renderCustomers();
    syncOverview();
    document.dispatchEvent(new CustomEvent('tkb:orders-loaded', { detail: { count: allOrders.length } }));
  }

  function refreshDerivedOrderViews() {
    if (!isAuthorized()) return;
    allCustomers = buildCustomers(allOrders);
    writeOrdersToStorage(allOrders);
    renderTabCounts();
    renderTable();
    renderCustomers();
    syncOverview();
    if (activeCustomerKey) {
      var cusSec = document.getElementById('tkb-sec-customer-detail');
      if (cusSec && !cusSec.hidden) renderCustomerDetail(activeCustomerKey, false);
    }
  }

  function loadOrders(force) {
    if (!isAuthorized()) {
      clearProtectedOrderData();
      return Promise.resolve([]);
    }
    if (!force) {
      var cached = readOrdersFromStorage();
      if (cached) {
        applyOrdersData(cached);
        return Promise.resolve(cached);
      }
    }
    if (ordersLoadingPromise && !force) return ordersLoadingPromise;
    if (elTbody) elTbody.innerHTML = '<tr><td colspan="6">Đang tải danh sách đơn hàng...</td></tr>';

    ordersLoadingPromise = callOrderApi({ action: 'listOrders', limit: 500 })
      .then(function (data) {
        if (!isAuthorized()) return [];
        var list = Array.isArray(data.orders) ? data.orders : [];
        applyOrdersData(list);
        return list;
      })
      .catch(function (err) {
        if (isAuthorized()) {
          setMsg('error', 'Không tải được đơn hàng: ' + err.message);
          if (elTbody) elTbody.innerHTML = '<tr><td colspan="6">Lỗi tải đơn hàng.</td></tr>';
        }
        return [];
      })
      .finally(function () { ordersLoadingPromise = null; });

    return ordersLoadingPromise;
  }

  function updateOrderStatus(code, newStatus, sourceEl) {
    if (!requireAdmin()) return;
    var key = String(code || '').trim();
    var targetOrder = findOrder(key);
    if (!targetOrder) return;
    var nextSt = normalizeStatus(newStatus);
    var prevSt = normalizeStatus(targetOrder.status);
    if (nextSt === prevSt) {
      setOdSaveMsg('Trạng thái đã là ' + STATUS_LABELS[nextSt] + '.', 'info', 2200);
      return;
    }
    if (updatingOrderMap[key]) return;
    updatingOrderMap[key] = true;
    targetOrder.status = nextSt;
    refreshDerivedOrderViews();
    if (activeOrderCode === key) syncOrderDetailControls(key, nextSt);
    if (sourceEl) {
      sourceEl.value = nextSt;
      sourceEl.dataset.st = nextSt;
      sourceEl.disabled = true;
    }

    var lbl = STATUS_LABELS[nextSt] || nextSt;
    setOdSaveMsg('Đang đồng bộ "' + lbl + '"...', 'info', 0);
    setMsg('info', 'Đang cập nhật đơn ' + key + ' \u2192 ' + lbl + '...', 0);

    callOrderApi({ action: 'updateOrderStatus', code: key, status: nextSt })
      .then(function () {
        if (!isAuthorized()) return;
        delete updatingOrderMap[key];
        if (activeOrderCode === key) syncOrderDetailControls(key, nextSt);
        renderTable();
        setOdSaveMsg('\u2713 Đã cập nhật: ' + lbl, 'success', 3500);
        setMsg('success', 'Đã cập nhật đơn ' + key + ' sang "' + lbl + '".', 3000);
      })
      .catch(function (err) {
        delete updatingOrderMap[key];
        targetOrder.status = prevSt;
        refreshDerivedOrderViews();
        if (activeOrderCode === key) syncOrderDetailControls(key, prevSt);
        if (sourceEl) {
          sourceEl.value = prevSt;
          sourceEl.dataset.st = prevSt;
          sourceEl.disabled = false;
        }
        var errText = 'Cập nhật đơn ' + key + ' thất bại: ' + (err && err.message ? err.message : 'Lỗi không xác định');
        setOdSaveMsg('\u2715 ' + errText, 'error', 5000);
        setMsg('error', errText, 5000);
      });
  }

  /* =========================================
     MODAL SỬA ĐƠN HÀNG (updateOrder)
  ========================================= */
  var editModalEl = null;

  function ensureEditModal() {
    if (editModalEl) return editModalEl;

    var wrap = document.createElement('div');
    wrap.id = 'tkb-edit-order-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:none;align-items:center;justify-content:center;padding:16px;';

    wrap.innerHTML =
      '<div style="background:#fff;width:100%;max-width:760px;max-height:92vh;overflow:auto;border-radius:14px;box-shadow:0 20px 50px rgba(15,23,42,.25);padding:20px;font-family:inherit;color:#0f172a;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;border-bottom:1px solid #e2e8f0;padding-bottom:10px;">' +
          '<h3 style="margin:0;font-size:17px;color:#185c98;">Sửa đơn hàng <span id="tkb-em-code"></span></h3>' +
          '<button type="button" id="tkb-em-close" class="tkb-btn tkb-btn-sm">Đóng ✕</button>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px;">' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;">Tên khách hàng' +
            '<input id="tkb-em-name" type="text" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;" />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;">Số điện thoại' +
            '<input id="tkb-em-phone" type="text" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;" />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;">Email liên hệ' +
            '<input id="tkb-em-email" type="email" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;" />' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;">Trạng thái' +
            '<select id="tkb-em-status" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;">' +
              STATUS_ORDER.map(function (s) { return '<option value="' + s + '">' + STATUS_LABELS[s] + '</option>'; }).join('') +
            '</select>' +
          '</label>' +
        '</div>' +
        '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;margin-bottom:14px;">Địa chỉ / Ghi chú' +
          '<textarea id="tkb-em-note" rows="2" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;resize:vertical;"></textarea>' +
        '</label>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
          '<strong style="font-size:14px;">Danh sách sản phẩm</strong>' +
          '<button type="button" id="tkb-em-add-item" class="tkb-btn tkb-btn-sm">+ Thêm sản phẩm</button>' +
        '</div>' +
        '<div id="tkb-em-items" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;"></div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;border-top:1px solid #e2e8f0;padding-top:12px;">' +
          '<div style="font-size:14px;">Tổng cộng: <strong id="tkb-em-total" style="color:#185c98;font-size:16px;">0₫</strong></div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<span id="tkb-em-msg" style="font-size:13px;"></span>' +
            '<button type="button" id="tkb-em-cancel" class="tkb-btn tkb-btn-sm">Hủy</button>' +
            '<button type="button" id="tkb-em-submit" class="tkb-btn tkb-btn-primary tkb-btn-sm">Lưu thay đổi</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap);
    editModalEl = wrap;

    var closeModal = function () { wrap.style.display = 'none'; };
    wrap.querySelector('#tkb-em-close').addEventListener('click', closeModal);
    wrap.querySelector('#tkb-em-cancel').addEventListener('click', closeModal);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) closeModal(); });

    wrap.querySelector('#tkb-em-add-item').addEventListener('click', function () {
      appendEditItemRow({ id: '', title: '', url: '', image: '', price: 0, quantity: 1 });
      recalcEditModalTotal();
    });

    wrap.querySelector('#tkb-em-items').addEventListener('input', recalcEditModalTotal);
    wrap.querySelector('#tkb-em-items').addEventListener('click', function (e) {
      var rm = e.target.closest('[data-em-remove]');
      if (!rm) return;
      var row = rm.closest('.tkb-em-item-row');
      if (row) row.remove();
      recalcEditModalTotal();
    });

    wrap.querySelector('#tkb-em-submit').addEventListener('click', submitEditOrder);
    return wrap;
  }

  function appendEditItemRow(item) {
    var box = document.getElementById('tkb-em-items');
    if (!box) return;
    var row = document.createElement('div');
    row.className = 'tkb-em-item-row';
    row.style.cssText = 'display:grid;grid-template-columns:2fr 1fr 70px 1.4fr auto;gap:6px;align-items:center;padding:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;';
    row.dataset.id = item.id || '';
    row.dataset.image = item.image || '';

    row.innerHTML =
      '<input data-f="title" type="text" placeholder="Tên sản phẩm" value="' + esc(item.title || item.name || '') + '" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;" />' +
      '<input data-f="price" type="number" min="0" step="1000" placeholder="Đơn giá" value="' + (parseMoney(item.price) || 0) + '" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;" />' +
      '<input data-f="quantity" type="number" min="1" step="1" placeholder="SL" value="' + (parseInt(item.quantity || item.qty || 1, 10) || 1) + '" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;" />' +
      '<input data-f="url" type="text" placeholder="Link SP (tùy chọn)" value="' + esc(item.url || '') + '" style="padding:6px 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;" />' +
      '<button type="button" data-em-remove="1" class="tkb-btn tkb-btn-danger tkb-btn-sm" title="Xóa dòng">✕</button>';
    box.appendChild(row);
  }

  function collectEditModalItems() {
    var box = document.getElementById('tkb-em-items');
    if (!box) return [];
    var rows = box.querySelectorAll('.tkb-em-item-row');
    var list = [];
    rows.forEach(function (row) {
      var title = (row.querySelector('[data-f="title"]').value || '').trim();
      var price = parseMoney(row.querySelector('[data-f="price"]').value);
      var qty = parseInt(row.querySelector('[data-f="quantity"]').value, 10) || 0;
      var url = (row.querySelector('[data-f="url"]').value || '').trim();
      if (!title && qty <= 0) return;
      list.push({
        id: row.dataset.id || '',
        title: title || 'Sản phẩm',
        url: url,
        image: row.dataset.image || '',
        price: Math.max(0, price),
        quantity: Math.max(1, qty),
        lineTotal: Math.max(0, price) * Math.max(1, qty)
      });
    });
    return list;
  }

  function recalcEditModalTotal() {
    var items = collectEditModalItems();
    var sum = items.reduce(function (s, it) { return s + it.lineTotal; }, 0);
    setTextClean(document.getElementById('tkb-em-total'), money(sum));
    return sum;
  }

  function openEditOrderModal(code) {
    if (!requireAdmin()) return;
    var o = findOrder(code);
    if (!o) return;
    var wrap = ensureEditModal();
    wrap.dataset.code = o.code;

    setTextClean(document.getElementById('tkb-em-code'), o.code);
    document.getElementById('tkb-em-name').value = decodeEntities(o.customerName || '');
    document.getElementById('tkb-em-phone').value = formatPhone(o.phone || '');
    document.getElementById('tkb-em-email').value = decodeEntities(o.email || '');
    document.getElementById('tkb-em-note').value = decodeEntities(o.note || o.address || '');
    document.getElementById('tkb-em-status').value = normalizeStatus(o.status);
    setTextClean(document.getElementById('tkb-em-msg'), '');

    var box = document.getElementById('tkb-em-items');
    box.innerHTML = '';
    var items = Array.isArray(o.items) && o.items.length ? o.items : [{ id: '', title: decodeEntities(o.itemsText || 'Sản phẩm'), url: '', image: '', price: parseMoney(o.total), quantity: 1 }];
    items.forEach(appendEditItemRow);
    recalcEditModalTotal();

    wrap.style.display = 'flex';
  }

  function submitEditOrder() {
    if (!requireAdmin() || !editModalEl) return;
    var code = editModalEl.dataset.code;
    var targetOrder = findOrder(code);
    if (!targetOrder || updatingOrderMap[code]) return;

    var customerName = (document.getElementById('tkb-em-name').value || '').trim();
    var phone = (document.getElementById('tkb-em-phone').value || '').trim();
    var email = (document.getElementById('tkb-em-email').value || '').trim();
    var note = (document.getElementById('tkb-em-note').value || '').trim();
    var status = normalizeStatus(document.getElementById('tkb-em-status').value);
    var items = collectEditModalItems();
    var msgEl = document.getElementById('tkb-em-msg');
    var submitBtn = document.getElementById('tkb-em-submit');

    if (!customerName || !phone) {
      msgEl.style.color = '#b91c1c';
      setTextClean(msgEl, 'Vui lòng nhập tên và số điện thoại.');
      return;
    }
    if (!items.length) {
      msgEl.style.color = '#b91c1c';
      setTextClean(msgEl, 'Đơn hàng phải có ít nhất 1 sản phẩm.');
      return;
    }

    var subtotal = items.reduce(function (s, it) { return s + it.lineTotal; }, 0);
    var totalQuantity = items.reduce(function (s, it) { return s + it.quantity; }, 0);

    updatingOrderMap[code] = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang lưu...';
    msgEl.style.color = '#1d4ed8';
    setTextClean(msgEl, 'Đang cập nhật...');

    callOrderApi({
      action: 'updateOrder',
      code: code,
      order: {
        customerName: customerName,
        phone: phone,
        email: email,
        note: note,
        status: status,
        subtotal: subtotal,
        total: subtotal,
        items: items
      }
    }).then(function (data) {
      delete updatingOrderMap[code];
      submitBtn.disabled = false;
      submitBtn.textContent = 'Lưu thay đổi';

      targetOrder.customerName = customerName;
      targetOrder.phone = phone;
      targetOrder.email = email;
      targetOrder.note = note;
      targetOrder.status = status;
      targetOrder.subtotal = subtotal;
      targetOrder.total = subtotal;
      targetOrder.totalQuantity = totalQuantity;
      targetOrder.items = items;
      targetOrder.itemsText = buildItemsText(items);
      targetOrder.updatedAt = data.updatedAt || new Date().toISOString();

      refreshDerivedOrderViews();
      if (activeOrderCode === code) renderOrderDetail(code, false);

      editModalEl.style.display = 'none';
      setOdSaveMsg('\u2713 Đã lưu chỉnh sửa đơn ' + code, 'success', 3500);
      setMsg('success', 'Đã cập nhật đơn hàng ' + code + '.', 3500);
    }).catch(function (err) {
      delete updatingOrderMap[code];
      submitBtn.disabled = false;
      submitBtn.textContent = 'Lưu thay đổi';
      msgEl.style.color = '#b91c1c';
      setTextClean(msgEl, 'Lỗi: ' + (err && err.message ? err.message : 'Không thể cập nhật.'));
    });
  }

  /* =========================================
     XÓA ĐƠN HÀNG (deleteOrder)
  ========================================= */
  function deleteOrderByCode(code) {
    if (!requireAdmin()) return;
    var key = String(code || '').trim();
    if (!key || updatingOrderMap[key]) return;
    var ok = window.confirm('Bạn có chắc muốn XÓA VĨNH VIỄN đơn hàng ' + key + '?\nDữ liệu sẽ bị xóa khỏi cả DonHang và ChiTietDonHang.');
    if (!ok) return;

    updatingOrderMap[key] = true;
    syncOrderDetailControls(key, (findOrder(key) || {}).status);
    setOdSaveMsg('Đang xóa đơn ' + key + '...', 'info', 0);
    setMsg('info', 'Đang xóa đơn hàng ' + key + '...', 0);

    callOrderApi({ action: 'deleteOrder', code: key })
      .then(function () {
        delete updatingOrderMap[key];
        allOrders = allOrders.filter(function (o) { return String(o.code || '').trim() !== key; });
        if (activeOrderCode === key) activeOrderCode = '';
        refreshDerivedOrderViews();
        setMsg('success', 'Đã xóa đơn hàng ' + key + '.', 3500);
        emitShowSection('orders', 'orders', true, 'orders');
      })
      .catch(function (err) {
        delete updatingOrderMap[key];
        syncOrderDetailControls(key, (findOrder(key) || {}).status);
        var errText = 'Xóa đơn ' + key + ' thất bại: ' + (err && err.message ? err.message : 'Lỗi không xác định');
        setOdSaveMsg('\u2715 ' + errText, 'error', 5000);
        setMsg('error', errText, 5000);
      });
  }

  /* =========================================
     XUẤT CSV
  ========================================= */
  function exportCsv() {
    if (!requireAdmin()) return;
    var rows = [['Mã đơn', 'Khách hàng', 'SĐT', 'Email', 'Tổng tiền', 'Trạng thái', 'Thời gian', 'Chi tiết']];
    lastFiltered.forEach(function (o) {
      rows.push([
        o.code,
        o.customerName || '',
        formatPhone(o.phone),
        o.email || '',
        parseMoney(o.total),
        o.status || 'NEW',
        o.createdAt || '',
        decodeEntities(o.itemsText || '').replace(/\n+/g, ' | ')
      ]);
    });
    var csv = '\uFEFF' + rows.map(function (r) {
      return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'don-hang-tkb-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* =========================================
     SỰ KIỆN DOM
  ========================================= */
  root.addEventListener('click', function (e) {
    var openOrd = e.target.closest('[data-open-order]');
    if (openOrd) { renderOrderDetail(openOrd.getAttribute('data-open-order'), true); return; }
    var openCus = e.target.closest('[data-open-customer]');
    if (openCus) { renderCustomerDetail(openCus.getAttribute('data-open-customer'), true); }
  });

  if (elRefresh) elRefresh.addEventListener('click', function () { if (requireAdmin()) loadOrders(true); });
  if (elExport) elExport.addEventListener('click', exportCsv);
  if (elOdSave) elOdSave.addEventListener('click', function () { if (requireAdmin() && activeOrderCode) updateOrderStatus(activeOrderCode, elOdStatus.value, elOdStatus); });
  if (elOdEdit) elOdEdit.addEventListener('click', function () { if (requireAdmin() && activeOrderCode) openEditOrderModal(activeOrderCode); });
  if (elOdDelete) elOdDelete.addEventListener('click', function () { if (requireAdmin() && activeOrderCode) deleteOrderByCode(activeOrderCode); });
  if (elOdStatus) elOdStatus.addEventListener('change', function () { if (requireAdmin()) elOdStatus.dataset.st = normalizeStatus(elOdStatus.value); });

  if (elTabs) elTabs.addEventListener('click', function (e) {
    if (!requireAdmin()) return;
    var t = e.target.closest('.tkb-tab');
    if (!t) return;
    activeTab = t.getAttribute('data-status') || '';
    if (elStatus) elStatus.value = activeTab;
    renderTabCounts();
    renderTable();
  });

  [elSearch, elFrom, elTo].forEach(function (n) {
    if (!n) return;
    n.addEventListener('input', function () { if (requireAdmin()) renderTable(); });
    n.addEventListener('change', function () { if (requireAdmin()) renderTable(); });
  });
  if (elStatus) elStatus.addEventListener('change', function () { if (!requireAdmin()) return; activeTab = elStatus.value || ''; renderTabCounts(); renderTable(); });
  if (elSort) elSort.addEventListener('change', function () { if (requireAdmin()) renderTable(); });
  if (elClearBtn) elClearBtn.addEventListener('click', function () {
    if (!requireAdmin()) return;
    activeTab = '';
    if (elSearch) elSearch.value = '';
    if (elStatus) elStatus.value = '';
    if (elSort) elSort.value = 'newest';
    if (elFrom) elFrom.value = '';
    if (elTo) elTo.value = '';
    renderTabCounts();
    renderTable();
  });
  if (elTbody) elTbody.addEventListener('change', function (e) {
    if (!requireAdmin()) return;
    var s = e.target.closest('.tkb-status-select');
    if (s) updateOrderStatus(s.getAttribute('data-order-code'), s.value, s);
  });

  [elCusSearch, elCusSort].forEach(function (n) {
    if (!n) return;
    n.addEventListener('input', function () { if (requireAdmin()) renderCustomers(); });
    n.addEventListener('change', function () { if (requireAdmin()) renderCustomers(); });
  });
  if (elCusClearBtn) elCusClearBtn.addEventListener('click', function () {
    if (!requireAdmin()) return;
    if (elCusSearch) elCusSearch.value = '';
    if (elCusSort) elCusSort.value = 'spent_desc';
    renderCustomers();
  });

  document.addEventListener('tkb:admin-auth', function (e) {
    var authorized = e.detail && e.detail.authorized;
    if (authorized) {
      setMsg('success', 'Đã xác thực bạn có quyền truy cập khu vực Admin.');
      loadOrders(false);
    } else {
      clearProtectedOrderData();
    }
  });

  document.addEventListener('tkb:feeds-updated', syncOverview);

  window.tkbAdminOrders = {
    loadOrders: loadOrders,
    openOrder: function (code, updateHash) { renderOrderDetail(code, updateHash); },
    editOrder: function (code) { openEditOrderModal(code); },
    deleteOrder: function (code) { deleteOrderByCode(code); },
    openCustomer: function (key, updateHash) { renderCustomerDetail(key, updateHash); },
    hasOrders: function () { return allOrders.length > 0; },
    syncOverview: syncOverview
  };

  renderTabCounts();
  syncOverview();
  if (isAuthorized()) loadOrders(false);
})();
