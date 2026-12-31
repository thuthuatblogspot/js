(function () {
  'use strict';

  var root = document.getElementById('tkb-admin');
  if (!root || root.dataset.tkbOrdersInit === 'true') return;
  root.dataset.tkbOrdersInit = 'true';

  /* =========================================
     CONFIG
  ========================================= */
  var BLOG_ID = (window.tkbAdminAuth && window.tkbAdminAuth.blogId) || '1452417794068999357';
  var BLOG_BASE_URL = 'https://www.thietkeblogspot.com';
  var ADMIN_ORDERS_URL = BLOG_BASE_URL + '/p/admin.html#orders';
  var ADMIN_EMAILS = ['nguyenthanhdoan1992@gmail.com'];
  var ADMIN_UIDS = []; // Tùy chọn: thêm UID Firebase Admin nếu muốn siết chặt theo UID
  var SHOP_NAME = 'Thiết Kế Blogspot';
  var SHOP_SUBTITLE = BLOG_BASE_URL;

  var PRINT_FONT_STACK = "'Arial', 'Roboto', 'Helvetica Neue', Helvetica, sans-serif";
  var PRINT_FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&subset=vietnamese&display=swap';

  var ORDER_API_URL = 'https://script.google.com/macros/s/AKfycbzYhxircvpLbIcvYiZkMmo1DSUShKrb7YJmAcjJco-m-r_ppYWzN8z_34YGpEy8W79nKw/exec';

  var ORDERS_CACHE_KEY = 'tkb_admin_orders_' + BLOG_ID;
  var CUSTOMERS_CACHE_KEY = 'tkb_admin_customers_' + BLOG_ID;
  var ORDERS_CACHE_TTL = 60 * 1000;
  var DEFAULT_ORDERS_LIMIT = 300;
  var TOKEN_CACHE_TTL = 4 * 60 * 1000;
  var MSG_AUTO_HIDE_MS = 3500;
  var API_TIMEOUT_MS = 20000;

  const VIETNAM_PROVINCES = [
  'TP. Hồ Chí Minh',
  'TP. Hà Nội',
  'TP. Hải Phòng',
  'TP. Đà Nẵng',
  'TP. Huế',
  'TP. Cần Thơ',
  'An Giang',
  'Bắc Ninh',
  'Cà Mau',
  'Cao Bằng',
  'Đắk Lắk',
  'Điện Biên',
  'Đồng Nai',
  'Đồng Tháp',
  'Gia Lai',
  'Hà Tĩnh',
  'Hưng Yên',
  'Khánh Hòa',
  'Lai Châu',
  'Lâm Đồng',
  'Lạng Sơn',
  'Lào Cai',
  'Nghệ An',
  'Ninh Bình',
  'Phú Thọ',
  'Quảng Ngãi',
  'Quảng Ninh',
  'Quảng Trị',
  'Sơn La',
  'Tây Ninh',
  'Thái Nguyên',
  'Thanh Hóa',
  'Tuyên Quang',
  'Vĩnh Long'
];

const PROVINCE_ALIASES_34 = {
  'ha noi': 'TP. Hà Nội',
  'thanh pho ha noi': 'TP. Hà Nội',
  'tp ha noi': 'TP. Hà Nội',
  'hue': 'TP. Huế',
  'thua thien hue': 'TP. Huế',
  'thanh pho hue': 'TP. Huế',
  'tp hue': 'TP. Huế',
  'hai phong': 'TP. Hải Phòng',
  'thanh pho hai phong': 'TP. Hải Phòng',
  'tp hai phong': 'TP. Hải Phòng',
  'da nang': 'TP. Đà Nẵng',
  'thanh pho da nang': 'TP. Đà Nẵng',
  'tp da nang': 'TP. Đà Nẵng',
  'quang nam': 'TP. Đà Nẵng',
  'ho chi minh': 'TP. Hồ Chí Minh',
  'tp ho chi minh': 'TP. Hồ Chí Minh',
  'thanh pho ho chi minh': 'TP. Hồ Chí Minh',
  'tphcm': 'TP. Hồ Chí Minh',
  'hcm': 'TP. Hồ Chí Minh',
  'saigon': 'TP. Hồ Chí Minh',
  'sai gon': 'TP. Hồ Chí Minh',
  'binh duong': 'TP. Hồ Chí Minh',
  'ba ria vung tau': 'TP. Hồ Chí Minh',
  'can tho': 'TP. Cần Thơ',
  'thanh pho can tho': 'TP. Cần Thơ',
  'tp can tho': 'TP. Cần Thơ',
  'soc trang': 'TP. Cần Thơ',
  'hau giang': 'TP. Cần Thơ',
  'an giang': 'An Giang',
  'kien giang': 'An Giang',
  'bac ninh': 'Bắc Ninh',
  'bac giang': 'Bắc Ninh',
  'ca mau': 'Cà Mau',
  'bac lieu': 'Cà Mau',
  'cao bang': 'Cao Bằng',
  'dak lak': 'Đắk Lắk',
  'dac lak': 'Đắk Lắk',
  'phu yen': 'Đắk Lắk',
  'dien bien': 'Điện Biên',
  'dong nai': 'Đồng Nai',
  'binh phuoc': 'Đồng Nai',
  'dong thap': 'Đồng Tháp',
  'tien giang': 'Đồng Tháp',
  'gia lai': 'Gia Lai',
  'binh dinh': 'Gia Lai',
  'ha tinh': 'Hà Tĩnh',
  'hung yen': 'Hưng Yên',
  'thai binh': 'Hưng Yên',
  'khanh hoa': 'Khánh Hòa',
  'ninh thuan': 'Khánh Hòa',
  'lai chau': 'Lai Châu',
  'lam dong': 'Lâm Đồng',
  'dak nong': 'Lâm Đồng',
  'binh thuan': 'Lâm Đồng',
  'lang son': 'Lạng Sơn',
  'lao cai': 'Lào Cai',
  'yen bai': 'Lào Cai',
  'nghe an': 'Nghệ An',
  'ninh binh': 'Ninh Bình',
  'ha nam': 'Ninh Bình',
  'nam dinh': 'Ninh Bình',
  'phu tho': 'Phú Thọ',
  'vinh phuc': 'Phú Thọ',
  'hoa binh': 'Phú Thọ',
  'quang ngai': 'Quảng Ngãi',
  'kon tum': 'Quảng Ngãi',
  'quang ninh': 'Quảng Ninh',
  'quang tri': 'Quảng Trị',
  'quang binh': 'Quảng Trị',
  'son la': 'Sơn La',
  'tay ninh': 'Tây Ninh',
  'long an': 'Tây Ninh',
  'thai nguyen': 'Thái Nguyên',
  'bac kan': 'Thái Nguyên',
  'thanh hoa': 'Thanh Hóa',
  'tuyen quang': 'Tuyên Quang',
  'ha giang': 'Tuyên Quang',
  'vinh long': 'Vĩnh Long',
  'ben tre': 'Vĩnh Long',
  'tra vinh': 'Vĩnh Long'
};

  var STATUS_LABELS = {
    NEW: 'Mới tạo',
    CONFIRMED: 'Đã xác nhận',
    DELIVERING: 'Đang giao',
    DONE: 'Hoàn tất',
    CANCELLED: 'Đã hủy'
  };

  var STATUS_META = {
    NEW: { label: 'Mới tạo', desc: 'Chờ xác nhận', color: '#d97706', bg: '#fffbeb', border: '#f59e0b' },
    CONFIRMED: { label: 'Đã xác nhận', desc: 'Đã chốt đơn', color: '#4f46e5', bg: '#eef2ff', border: '#6366f1' },
    DELIVERING: { label: 'Đang giao', desc: 'Đang bàn giao', color: '#ea580c', bg: '#fff7ed', border: '#f97316' },
    DONE: { label: 'Hoàn tất', desc: 'Đã hoàn thành', color: '#059669', bg: '#ecfdf5', border: '#10b981' },
    CANCELLED: { label: 'Đã hủy', desc: 'Ngừng xử lý', color: '#dc2626', bg: '#fef2f2', border: '#ef4444' }
  };

  var STATUS_ORDER = ['NEW', 'CONFIRMED', 'DELIVERING', 'DONE', 'CANCELLED'];

  var PAY_METHOD_LABELS = {
    COD: 'COD',
    BANK: 'Chuyển khoản',
    MOMO: 'MoMo'
  };

  var PAY_STATUS_LABELS = {
    UNPAID: 'Chưa thu',
    PAID: 'Đã thu'
  };

  var SVG_ICONS = {
    view: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    csv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/></svg>',
    json: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
  };

  /* =========================================
     ENSURE FONT & UI STYLES
  ========================================= */
  function ensureAdminPrintFont() {
    if (!document.getElementById('tkb-roboto-font-css')) {
      var link = document.createElement('link');
      link.id = 'tkb-roboto-font-css';
      link.rel = 'stylesheet';
      link.href = PRINT_FONT_CSS_URL;
      document.head.appendChild(link);
    }

    if (!document.getElementById('tkb-orders-ui-css')) {
      var style = document.createElement('style');
      style.id = 'tkb-orders-ui-css';
      style.textContent =
        '@keyframes tkbSpin { to { transform: rotate(360deg); } }' +
        '#tkb-adm-tabs { display:none !important; }' +
        '#tkb-adm-tabs .tkb-tab {' +
          'display:inline-flex; align-items:center; gap:7px; padding:7px 13px;' +
          'border-radius:999px; font-size:12.5px; font-weight:700; cursor:pointer;' +
          'border:1.5px solid #cbd5e1; background:#f8fafc; color:#334155; transition:all .15s ease;' +
        '}' +
        '#tkb-adm-tabs .tkb-tab .tkb-dot { width:7px; height:7px; border-radius:999px; background:#2563eb; display:inline-block; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="NEW"] .tkb-dot { background:#d97706; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="CONFIRMED"] .tkb-dot { background:#4f46e5; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="DELIVERING"] .tkb-dot { background:#ea580c; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="DONE"] .tkb-dot { background:#059669; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="CANCELLED"] .tkb-dot { background:#dc2626; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="NEW"].is-active { background:#fffbeb; color:#b45309; border-color:#f59e0b; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="CONFIRMED"].is-active { background:#eef2ff; color:#4338ca; border-color:#6366f1; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="DELIVERING"].is-active { background:#fff7ed; color:#c2410c; border-color:#f97316; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="DONE"].is-active { background:#ecfdf5; color:#047857; border-color:#10b981; }' +
        '#tkb-adm-tabs .tkb-tab[data-status="CANCELLED"].is-active { background:#fef2f2; color:#b91c1c; border-color:#ef4444; }' +
        '#tkb-adm-tabs .tkb-tab[data-status=""].is-active { background:#185c98; color:#fff; border-color:#185c98; }' +
        '#tkb-adm-tabs .tkb-tab .tkb-count { padding:1px 7px; border-radius:999px; font-size:11px; background:rgba(15,23,42,.08); }' +
        '#tkb-adm-tabs .tkb-tab.is-active .tkb-count { background:rgba(255,255,255,.22); }' +

        '#tkb-adm-toolbar {' +
          'display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;' +
          'padding:10px 12px; border:1px solid #e2e8f0; border-radius:12px; background:#f8fafc; margin-bottom:8px;' +
        '}' +
        '#tkb-adm-filters { display:flex; align-items:center; flex-wrap:wrap; gap:8px; flex:1 1 auto; min-width:0; }' +
        '#tkb-adm-actions { display:inline-flex; align-items:center; gap:8px; flex-shrink:0; }' +
        '#tkb-adm-meta {' +
          'display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;' +
          'font-size:12px; color:#64748b; padding:0 2px 6px;' +
        '}' +
        '.tkb-date-group { display:inline-flex; align-items:center; gap:4px; font-size:12px; color:#64748b; }' +

        '#tkb-adm-search {' +
          'width:170px; min-width:150px; max-width:260px; height:34px;' +
          'padding:0 10px; font-size:12.5px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; box-sizing:border-box;' +
          'transition:width .18s ease, border-color .15s ease, box-shadow .15s ease;' +
        '}' +
        '#tkb-adm-search:focus, #tkb-adm-search.is-expanded {' +
          'width:240px; border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.12); outline:none;' +
        '}' +
        '#tkb-adm-status, #tkb-adm-sort {' +
          'height:34px; min-width:122px !important; padding:0 9px !important; font-size:12.5px !important;' +
          'border-radius:8px; border:1px solid #cbd5e1; background:#fff; box-sizing:border-box;' +
        '}' +
        '#tkb-adm-from, #tkb-adm-to {' +
          'height:34px; width:128px !important; min-width:118px !important; padding:0 8px !important; font-size:12px !important;' +
          'border-radius:8px; border:1px solid #cbd5e1; background:#fff; box-sizing:border-box;' +
        '}' +
        '#tkb-adm-clear-btn, #tkb-cus-clear-btn {' +
          'height:34px; background:#fff !important; color:#475569 !important; border:1px solid #cbd5e1 !important;' +
          'border-radius:8px; font-weight:700 !important; padding:0 11px !important; font-size:12px !important; white-space:nowrap !important;' +
        '}' +
        '#tkb-adm-refresh, .tkb-btn-refresh {' +
          'display:inline-flex !important; align-items:center !important; gap:6px !important; height:34px;' +
          'background:#eff6ff !important; color:#1d4ed8 !important; border:1.5px solid #93c5fd !important;' +
          'border-radius:8px; font-weight:700 !important; padding:0 12px !important; font-size:12.5px !important; white-space:nowrap !important;' +
        '}' +

        '.tkb-export-wrap { position:relative; display:inline-flex; }' +
        '#tkb-adm-export {' +
          'display:inline-flex !important; align-items:center !important; gap:6px !important; height:34px;' +
          'background:#ecfdf5 !important; color:#047857 !important; border:1.5px solid #6ee7b7 !important;' +
          'border-radius:8px; font-weight:700 !important; padding:0 12px !important; font-size:12.5px !important; white-space:nowrap !important; cursor:pointer;' +
        '}' +
        '.tkb-export-menu {' +
          'display:none; position:absolute; right:0; top:calc(100% + 5px); z-index:40;' +
          'min-width:170px; padding:5px; border-radius:10px; background:#fff; border:1px solid #cbd5e1;' +
          'box-shadow:0 10px 25px rgba(15,23,42,.14);' +
        '}' +
        '.tkb-export-wrap.is-open .tkb-export-menu { display:flex; flex-direction:column; gap:2px; }' +
        '.tkb-export-item {' +
          'display:flex; align-items:center; gap:8px; width:100%; padding:8px 10px; border:0; border-radius:7px;' +
          'background:transparent; color:#0f172a; font-size:12.5px; font-weight:600; text-align:left; cursor:pointer;' +
        '}' +
        '.tkb-export-item:hover { background:#f1f5f9; }' +
        '.tkb-export-item svg { width:15px; height:15px; color:#047857; flex-shrink:0; }' +
        '#tkb-adm-refresh svg, #tkb-adm-export svg, #tkb-bulk-bar button svg, #tkb-cus-ext-refresh svg, #tkb-cus-ext-delete svg, #tkb-cus-bulk-delete-btn svg { width:14px !important; height:14px !important; max-width:14px !important; max-height:14px !important; flex-shrink:0; display:block; }' +
        '.tkb-ico-spin { animation:tkbSpin .75s linear infinite; }' +

        '#tkb-bulk-bar {' +
          'display:none; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;' +
          'margin:8px 0 12px; padding:12px 16px; border-radius:12px;' +
          'background:#eff6ff; border:1.5px solid #60a5fa; color:#1e3a8a; font-size:13.5px; font-weight:700;' +
          'box-shadow:0 4px 14px rgba(37,99,235,.08);' +
        '}' +
        '#tkb-bulk-bar .tkb-bulk-left { display:inline-flex; align-items:center; gap:8px; font-size:14px; }' +
        '#tkb-bulk-bar .tkb-bulk-right { display:flex; align-items:center; gap:9px; flex-wrap:wrap; }' +
        '#tkb-bulk-bar select {' +
          'min-height:36px; padding:0 12px; border-radius:9px; font-size:13px; font-weight:700; cursor:pointer;' +
          'border:1.5px solid #60a5fa; background:#fff; color:#0f172a;' +
        '}' +
        '#tkb-bulk-bar button {' +
          'display:inline-flex; align-items:center; justify-content:center; gap:6px;' +
          'min-height:36px; padding:0 14px; border-radius:9px; font-size:13px; font-weight:700; cursor:pointer;' +
          'border:1.5px solid #93c5fd; background:#fff; color:#1d4ed8; white-space:nowrap; transition:all .15s ease;' +
        '}' +
        '#tkb-bulk-bar button:hover:not(:disabled) { transform:translateY(-1px); }' +
        '#tkb-bulk-bar button:disabled, #tkb-bulk-bar select:disabled { opacity:.55; cursor:not-allowed; }' +
        '#tkb-bulk-bar button.tkb-bulk-apply { background:#185c98; color:#fff; border-color:#185c98; }' +
        '#tkb-bulk-bar button.tkb-bulk-export { background:#ecfdf5; color:#047857; border-color:#34d399; }' +
        '#tkb-bulk-bar button.tkb-bulk-json { background:#f8fafc; color:#0f172a; border-color:#94a3b8; }' +
        '#tkb-bulk-bar button.tkb-bulk-delete { background:#dc2626; color:#fff; border-color:#b91c1c; }' +
        '#tkb-bulk-bar button.tkb-bulk-delete:hover:not(:disabled) { background:#b91c1c; }' +

        '#tkb-orders-pagination {' +
          'display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;' +
          'margin-top:12px; padding:10px 4px 2px; font-size:12.5px; color:#475569;' +
        '}' +
        '.tkb-pg-right { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }' +
        '.tkb-pg-btn {' +
          'min-width:30px; height:30px; padding:0 9px; border-radius:7px;' +
          'border:1px solid #cbd5e1; background:#fff; color:#334155; font-size:12px; font-weight:700; cursor:pointer;' +
        '}' +
        '.tkb-pg-btn:hover:not(:disabled) { border-color:#2563eb; color:#1d4ed8; }' +
        '.tkb-pg-btn.is-active { background:#185c98; color:#fff; border-color:#185c98; }' +
        '.tkb-pg-btn:disabled { opacity:.45; cursor:not-allowed; }' +
        '#tkb-pg-size { padding:5px 8px; border-radius:7px; border:1px solid #cbd5e1; font-size:12px; background:#fff; color:#334155; }' +

        '.tkb-table-wrap, .tkb-orders-table-wrap {' +
          'width:100%; max-width:100%; overflow-x:auto; overflow-y:visible;' +
          '-webkit-overflow-scrolling:touch; box-sizing:border-box;' +
        '}' +
        '.tkb-orders-table {' +
          'width:100%; min-width:980px; table-layout:fixed; border-collapse:collapse; box-sizing:border-box;' +
        '}' +
        '.tkb-orders-table th, .tkb-orders-table td {' +
          'padding:10px 8px; vertical-align:middle; box-sizing:border-box;' +
        '}' +

        'th[data-col-check="1"], td[data-col-check="1"] { width:44px; min-width:44px; max-width:44px; text-align:center; padding:10px 4px; }' +
        'th[data-col-check="1"] input, td[data-col-check="1"] input { width:18px; height:18px; cursor:pointer; accent-color:#185c98; margin:0; }' +

        'th[data-col-code="1"], td[data-col-code="1"] { width:132px; white-space:nowrap; overflow:hidden; }' +
        '.tkb-code-row { display:flex; align-items:center; gap:4px; white-space:nowrap; }' +
        '.tkb-code-link { font-size:12.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }' +

        'th[data-col-cus="1"], td[data-col-cus="1"] { width:142px; overflow:hidden; }' +
        '.tkb-cus-cell { display:flex; flex-direction:column; gap:2px; min-width:0; }' +
        '.tkb-cus-name { font-weight:700; color:#0f172a; font-size:12.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }' +
        '.tkb-cus-sub { font-size:11.5px; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }' +

        'th[data-col-items="1"], td[data-col-items="1"] { width:auto; overflow:hidden; }' +
        '.tkb-items-cell { display:flex; flex-direction:column; gap:4px; width:100%; min-width:0; }' +
        '.tkb-item-chip {' +
          'display:flex; align-items:center; justify-content:space-between; gap:6px;' +
          'background:#f8fafc; border:1px solid #e2e8f0; border-radius:7px; padding:5px 8px; font-size:12px; line-height:1.3; min-width:0;' +
        '}' +
        '.tkb-item-chip-name { flex:1 1 auto; min-width:0; font-weight:600; color:#1e293b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }' +
        '.tkb-qty-badge { background:#dbeafe; color:#1d4ed8; font-weight:800; font-size:10.5px; padding:1px 6px; border-radius:999px; flex-shrink:0; white-space:nowrap; }' +
        '.tkb-item-more-btn {' +
          'align-self:flex-start; background:none; border:0; padding:1px 2px;' +
          'font-size:11.5px; font-weight:700; color:#2563eb; cursor:pointer; text-decoration:underline; text-underline-offset:2px;' +
        '}' +
        '.tkb-item-more-btn:hover { color:#1d4ed8; }' +

        'th[data-col-total="1"], td[data-col-total="1"] { width:104px; white-space:nowrap; overflow:hidden; }' +
        '.tkb-money-cell { display:inline-block; font-size:13px; font-weight:800; color:#dc2626; white-space:nowrap; font-variant-numeric:tabular-nums; }' +

        'th[data-col-status="1"], td[data-col-status="1"] { width:112px; white-space:nowrap; overflow:hidden; }' +
        '.tkb-status-pill {' +
          'display:inline-flex; align-items:center; justify-content:center;' +
          'padding:4px 8px; border-radius:8px; font-size:11.5px; font-weight:700;' +
          'border:1.5px solid transparent; white-space:nowrap; max-width:100%;' +
        '}' +
        '.tkb-status-pill[data-st="NEW"] { background:#fffbeb; color:#b45309; border-color:#fcd34d; }' +
        '.tkb-status-pill[data-st="CONFIRMED"] { background:#eef2ff; color:#4338ca; border-color:#a5b4fc; }' +
        '.tkb-status-pill[data-st="DELIVERING"] { background:#fff7ed; color:#c2410c; border-color:#fdba74; }' +
        '.tkb-status-pill[data-st="DONE"] { background:#ecfdf5; color:#047857; border-color:#6ee7b7; }' +
        '.tkb-status-pill[data-st="CANCELLED"] { background:#fef2f2; color:#b91c1c; border-color:#fca5a5; }' +

        'th[data-col-time="1"], td[data-col-time="1"] { width:96px; white-space:nowrap; overflow:hidden; }' +
        '.tkb-time-cell { display:flex; flex-direction:column; gap:1px; white-space:nowrap; font-variant-numeric:tabular-nums; }' +
        '.tkb-time-date { font-size:11.5px; font-weight:700; color:#1e293b; }' +
        '.tkb-time-clock { font-size:11px; color:#64748b; }' +

        'th[data-col-actions="1"], td[data-col-actions="1"] {' +
          'width:116px; min-width:116px; max-width:116px; text-align:right; white-space:nowrap; overflow:hidden;' +
        '}' +
        '.tkb-row-actions { display:inline-flex; align-items:center; justify-content:flex-end; gap:5px; flex-wrap:nowrap; max-width:100%; }' +
        '.tkb-act-btn {' +
          'display:inline-flex; align-items:center; justify-content:center;' +
          'width:30px; height:30px; padding:0; border-radius:8px;' +
          'cursor:pointer; border:1.5px solid transparent; transition:all .15s ease; flex-shrink:0; box-sizing:border-box;' +
        '}' +
        '.tkb-act-btn svg { width:15px; height:15px; display:block; }' +
        '.tkb-act-btn:hover { transform:translateY(-1px); }' +
        '.tkb-act-view { background:#eff6ff; color:#1d4ed8; border-color:#93c5fd; }' +
        '.tkb-act-view:hover { background:#2563eb; color:#fff; border-color:#2563eb; }' +
        '.tkb-act-edit { background:#fffbeb; color:#b45309; border-color:#fcd34d; }' +
        '.tkb-act-edit:hover { background:#d97706; color:#fff; border-color:#d97706; }' +
        '.tkb-act-del { background:#fef2f2; color:#dc2626; border-color:#fca5a5; }' +
        '.tkb-act-del:hover { background:#dc2626; color:#fff; border-color:#dc2626; }' +

        /* Unified Order Form (View + Edit in 1 form) */
        '#tkb-od-unified-form {' +
          'display:flex; flex-direction:column; gap:14px; margin-top:14px;' +
          'padding:18px 20px; border:1.5px solid #cbd5e1; border-radius:14px;' +
          'background:#f8fafc; box-shadow:0 8px 24px rgba(15,23,42,.05);' +
        '}' +
        '#tkb-od-unified-form.is-editing { border-color:#93c5fd; background:#f0f7ff; }' +
        '#tkb-od-unified-form .tkb-em-meta-bar {' +
          'display:flex; flex-wrap:wrap; gap:16px; font-size:12.5px; color:#475569;' +
          'padding:8px 12px; border-radius:10px; background:#fff; border:1px solid #e2e8f0;' +
        '}' +
        '#tkb-od-unified-form .tkb-em-status-grid { display:grid; grid-template-columns:repeat(5,minmax(140px,1fr)); gap:10px; }' +
        '#tkb-od-unified-form .tkb-em-cus-grid { display:grid; grid-template-columns:repeat(3,minmax(180px,1fr)); gap:12px; margin-bottom:12px; }' +
        '#tkb-od-unified-form .tkb-em-pay-grid { display:grid; grid-template-columns:repeat(2,minmax(220px,1fr)) repeat(2,minmax(150px,1fr)); gap:12px; margin-bottom:12px; }' +
        '#tkb-od-unified-form .tkb-em-addr-grid { display:grid; grid-template-columns:minmax(220px,1fr) 2fr; gap:12px; margin-bottom:12px; }' +
        '#tkb-od-unified-form .tkb-em-note-grid { display:grid; grid-template-columns:1fr; gap:12px; }' +
        '#tkb-od-unified-form select {' +
          'appearance:none !important; -webkit-appearance:none !important; -moz-appearance:none !important;' +
          'display:block !important; width:100% !important; height:40px !important; min-height:40px !important;' +
          'padding:0 36px 0 12px !important; line-height:38px !important; font-size:13.5px !important; font-weight:600 !important;' +
          'color:#0f172a !important; background-color:#ffffff !important;' +
          'background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23334155\' stroke-width=\'2.2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'/%3E%3C/svg%3E") !important;' +
          'background-repeat:no-repeat !important; background-position:right 11px center !important; background-size:16px 16px !important;' +
          'border:1px solid #cbd5e1 !important; border-radius:8px !important; box-sizing:border-box !important; cursor:pointer !important;' +
        '}' +
        '#tkb-od-unified-form:not(.is-editing) [data-em-edit-only="1"] { display:none !important; }' +
        '#tkb-od-unified-form:not(.is-editing) input[readonly], #tkb-od-unified-form:not(.is-editing) textarea[readonly] {' +
          'background:#f8fafc !important; border-color:#e2e8f0 !important; color:#0f172a !important; cursor:default;' +
        '}' +
        '#tkb-od-unified-form .tkb-em-item-row {' +
          'display:grid; grid-template-columns:minmax(180px,2fr) 110px 64px minmax(150px,1.2fr) 136px 28px;' +
          'column-gap:10px; row-gap:8px; align-items:end; padding:12px 14px; background:#fff; border:1px solid #e2e8f0; border-radius:10px;' +
        '}' +
        '#tkb-od-unified-form:not(.is-editing) .tkb-em-item-row {' +
          'grid-template-columns:minmax(180px,2fr) 110px 64px minmax(150px,1.2fr) 136px;' +
        '}' +
        '#tkb-od-unified-form .tkb-em-item-row textarea[data-f="title"] {' +
          'resize:none; overflow:hidden; min-height:38px; line-height:1.4; white-space:pre-wrap; word-break:break-word; font-family:inherit;' +
        '}' +
        '#tkb-od-unified-form:not(.is-editing) .tkb-em-item-row textarea[readonly] {' +
          'background:#f8fafc !important; border-color:#e2e8f0 !important; color:#0f172a !important; cursor:default;' +
        '}' +
        /* Fix Customer Detail History header & items overflow (keep badge tight next to title) */
        '#tkb-sec-customer-detail h3, #tkb-sec-customer-detail h4, #tkb-sec-customer-detail .tkb-card-head, #tkb-sec-customer-detail .tkb-section-head {' +
          'display:flex !important; align-items:center !important; justify-content:flex-start !important; gap:8px !important; flex-wrap:wrap !important;' +
        '}' +
        '#tkb-cd-history-count {' +
          'display:inline-flex !important; align-items:center !important; justify-content:center !important;' +
          'width:auto !important; max-width:max-content !important; flex:0 0 auto !important; flex-grow:0 !important; flex-shrink:0 !important;' +
          'margin:0 0 0 4px !important; margin-right:auto !important;' +
          'padding:2px 10px !important; border-radius:999px !important;' +
          'background:#e0f2fe !important; color:#0369a1 !important; font-size:12px !important; font-weight:700 !important;' +
          'line-height:1.3 !important; white-space:nowrap !important; align-self:center !important;' +
        '}' +
        '#tkb-cd-history-tbody td { vertical-align:top !important; }' +
        '#tkb-cd-history-tbody .tkb-detail {' +
          'display:flex !important; flex-direction:column !important; gap:4px !important;' +
          'white-space:normal !important; overflow:visible !important; text-overflow:clip !important;' +
          'max-height:none !important; height:auto !important; line-height:1.4 !important;' +
          'background:transparent !important; border:0 !important; padding:0 !important;' +
        '}' +
        '#tkb-cd-history-tbody .tkb-cd-item-line {' +
          'display:flex; align-items:flex-start; justify-content:space-between; gap:8px;' +
          'background:#f8fafc; border:1px solid #e2e8f0; border-radius:7px; padding:5px 8px;' +
          'font-size:12px; color:#1e293b; word-break:break-word; white-space:normal;' +
        '}' +
        '@media (max-width: 1024px) {' +
          '#tkb-od-unified-form .tkb-em-status-grid { grid-template-columns:repeat(3,minmax(150px,1fr)); }' +
          '#tkb-od-unified-form .tkb-em-pay-grid { grid-template-columns:repeat(2,minmax(180px,1fr)); }' +
          '#tkb-od-unified-form .tkb-em-item-row { grid-template-columns:repeat(2,minmax(0,1fr)); }' +
        '}' +
        '@media (max-width: 680px) {' +
          '#tkb-od-unified-form .tkb-em-status-grid, #tkb-od-unified-form .tkb-em-cus-grid, #tkb-od-unified-form .tkb-em-pay-grid, #tkb-od-unified-form .tkb-em-addr-grid { grid-template-columns:1fr; }' +
          '#tkb-od-unified-form .tkb-em-item-row { grid-template-columns:1fr; }' +
        '}';
      document.head.appendChild(style);
    }
  }

  /* =========================================
     DOM
  ========================================= */
  function byId(id) {
    return document.getElementById(id);
  }

  var elMsg = byId('tkb-adm-msg');
  var elRefresh = byId('tkb-adm-refresh');
  var elExport = byId('tkb-adm-export');
  var elTabs = byId('tkb-adm-tabs');
  var elSearch = byId('tkb-adm-search');
  var elStatus = byId('tkb-adm-status');
  var elSort = byId('tkb-adm-sort');
  var elFrom = byId('tkb-adm-from');
  var elTo = byId('tkb-adm-to');
  var elClearBtn = byId('tkb-adm-clear-btn');
  var elTbody = byId('tkb-adm-tbody');

  var elCusSearch = byId('tkb-cus-search');
  var elCusSort = byId('tkb-cus-sort');
  var elCusClearBtn = byId('tkb-cus-clear-btn');
  var elCusTbody = byId('tkb-cus-tbody');

  var elOdCode = byId('tkb-od-code');
  var elOdStatus = byId('tkb-od-status');
  var elOdSave = byId('tkb-od-save');
  var elOdSaveMsg = byId('tkb-od-save-msg');
  var elOdTime = byId('tkb-od-time');
  var elOdTotal = byId('tkb-od-total');
  var elOdCustomer = byId('tkb-od-customer');
  var elOdPhone = byId('tkb-od-phone');
  var elOdEmail = byId('tkb-od-email');
  var elOdUid = byId('tkb-od-uid');
  var elOdNote = byId('tkb-od-note');
  var elOdItems = byId('tkb-od-items');

  var elCdName = byId('tkb-cd-name');
  var elCdRank = byId('tkb-cd-rank');
  var elCdOrders = byId('tkb-cd-orders');
  var elCdSpent = byId('tkb-cd-spent');
  var elCdPhone = byId('tkb-cd-phone');
  var elCdEmail = byId('tkb-cd-email');
  var elCdUid = byId('tkb-cd-uid');
  var elCdUserEmail = byId('tkb-cd-user-email');
  var elCdHistoryCount = byId('tkb-cd-history-count');
  var elCdHistoryTbody = byId('tkb-cd-history-tbody');

  var elBulkBar = null;
  var elPagination = null;

  function setButtonIconLabel(btn, iconKey, label, spinning, extraSvg) {
    if (!btn) return;
    var svg = SVG_ICONS[iconKey] || '';
    var sizeAttr = (btn && btn.id === 'tkb-cus-ext-refresh') ? ' style="width:14px;height:14px;"' : '';
    if (svg) svg = svg.replace('<svg ', '<svg' + (spinning ? ' class="tkb-ico-spin"' : '') + sizeAttr + ' ');
    btn.innerHTML = svg + '<span>' + label + '</span>' + (extraSvg || '');
    btn.disabled = Boolean(spinning);
  }

  function syncOrdersHash() {
    try {
      if (window.location.hash !== '#orders') {
        if (window.history && typeof window.history.replaceState === 'function') {
          window.history.replaceState(null, '', ADMIN_ORDERS_URL);
        } else {
          window.location.hash = 'orders';
        }
      }
    } catch (error) {}
  }

  function syncSearchExpand() {
    if (!elSearch) return;
    var val = (elSearch.value || '').trim();
    var focused = document.activeElement === elSearch;
    if (!val && !focused) {
      elSearch.classList.remove('is-expanded');
      elSearch.style.width = '170px';
      return;
    }
    elSearch.classList.add('is-expanded');
    var estimated = Math.max(210, Math.min(260, val.length * 8.5 + 48));
    elSearch.style.width = estimated + 'px';
  }

  function ensureExportDropdown() {
    if (!elExport || !elExport.parentElement) return;
    var wrap = elExport.closest('.tkb-export-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'tkb-export-wrap';
      elExport.parentNode.insertBefore(wrap, elExport);
      wrap.appendChild(elExport);
    }
    if (!wrap.querySelector('.tkb-export-menu')) {
      var menu = document.createElement('div');
      menu.className = 'tkb-export-menu';
      menu.innerHTML =
        '<button type="button" class="tkb-export-item" data-export-fmt="csv">' + SVG_ICONS.csv + '<span>Xuất CSV (UTF-8)</span></button>' +
        '<button type="button" class="tkb-export-item" data-export-fmt="json">' + SVG_ICONS.json + '<span>Tải JSON</span></button>';
      wrap.appendChild(menu);
    }
  }

  function closeExportDropdown() {
    document.querySelectorAll('.tkb-export-wrap.is-open').forEach(function (w) {
      w.classList.remove('is-open');
    });
  }

  function organizeOrdersToolbar() {
    var anchor = elSearch || elStatus || elSort || elFrom || elTo || elClearBtn;
    var host = anchor && anchor.parentElement;
    if (!host) return;

    var toolbar = byId('tkb-adm-toolbar');
    if (!toolbar) {
      toolbar = document.createElement('div');
      toolbar.id = 'tkb-adm-toolbar';
      var filters = document.createElement('div');
      filters.id = 'tkb-adm-filters';
      var actions = document.createElement('div');
      actions.id = 'tkb-adm-actions';
      toolbar.appendChild(filters);
      toolbar.appendChild(actions);
      host.insertBefore(toolbar, anchor);
    }

    var filterBox = byId('tkb-adm-filters');
    var actionBox = byId('tkb-adm-actions');

    if (elSearch) {
      elSearch.placeholder = 'Tìm mã đơn, tên, SĐT...';
      filterBox.appendChild(elSearch);
      syncSearchExpand();
    }
    if (elStatus) filterBox.appendChild(elStatus);
    if (elSort) filterBox.appendChild(elSort);

    if (elFrom || elTo) {
      var dateGroup = document.createElement('span');
      dateGroup.className = 'tkb-date-group';
      if (elFrom) dateGroup.appendChild(elFrom);
      dateGroup.appendChild(document.createTextNode('–'));
      if (elTo) dateGroup.appendChild(elTo);
      filterBox.appendChild(dateGroup);
    }
    if (elClearBtn) {
      elClearBtn.textContent = 'Xóa lọc';
      filterBox.appendChild(elClearBtn);
    }

    if (elRefresh) {
      setButtonIconLabel(elRefresh, 'refresh', 'Làm mới', false);
      actionBox.appendChild(elRefresh);
    }
    if (elExport) {
      setButtonIconLabel(elExport, 'csv', 'Xuất file', false, SVG_ICONS.chevron);
      ensureExportDropdown();
      actionBox.appendChild(elExport.closest('.tkb-export-wrap'));
    }

    if (!byId('tkb-adm-meta')) {
      var meta = document.createElement('div');
      meta.id = 'tkb-adm-meta';
      meta.innerHTML =
        '<span id="tkb-adm-result-count">Đang hiển thị <strong>0</strong> đơn hàng</span>' +
        '<span id="tkb-adm-filter-hint"></span>';
      toolbar.parentNode.insertBefore(meta, toolbar.nextSibling);
    }
  }

  function updateFilterMeta(filteredCount) {
    var countEl = byId('tkb-adm-result-count');
    var hintEl = byId('tkb-adm-filter-hint');
    if (countEl) {
      countEl.innerHTML = 'Đang hiển thị <strong>' + filteredCount + '</strong> / ' + allOrders.length + ' đơn hàng';
    }
    if (hintEl) {
      var parts = [];
      if (activeTab) parts.push('Trạng thái: ' + (STATUS_LABELS[activeTab] || activeTab));
      if (elFrom && elFrom.value) parts.push('Từ ' + elFrom.value);
      if (elTo && elTo.value) parts.push('Đến ' + elTo.value);
      hintEl.textContent = parts.length ? parts.join(' · ') : '';
    }
  }

  function ensureBulkAndPaginationUI() {
    if (!elTbody) return;
    var table = elTbody.closest('table');
    var wrap = table && table.parentElement;
    if (!wrap || !wrap.parentElement) return;

    if (!byId('tkb-bulk-bar')) {
      var bar = document.createElement('div');
      bar.id = 'tkb-bulk-bar';
      bar.innerHTML =
        '<div class="tkb-bulk-left"><span>Đã chọn <strong id="tkb-bulk-count">0</strong> đơn hàng</span></div>' +
        '<div class="tkb-bulk-right">' +
          '<select id="tkb-bulk-status">' +
            STATUS_ORDER.map(function (k) { return '<option value="' + k + '">' + esc(STATUS_LABELS[k]) + '</option>'; }).join('') +
          '</select>' +
          '<button type="button" class="tkb-bulk-apply" id="tkb-bulk-apply-btn">Đổi trạng thái</button>' +
          '<button type="button" class="tkb-bulk-export" id="tkb-bulk-export-btn">' + SVG_ICONS.csv + '<span>Xuất CSV đã chọn</span></button>' +
          '<button type="button" class="tkb-bulk-json" id="tkb-bulk-json-btn">' + SVG_ICONS.json + '<span>Tải JSON đã chọn</span></button>' +
          '<button type="button" class="tkb-bulk-delete" id="tkb-bulk-delete-btn">' + SVG_ICONS.del + '<span>Xóa đã chọn</span></button>' +
          '<button type="button" id="tkb-bulk-clear-btn">Bỏ chọn</button>' +
        '</div>';
      wrap.parentElement.insertBefore(bar, wrap);
      elBulkBar = bar;
    } else {
      elBulkBar = byId('tkb-bulk-bar');
    }

    if (!byId('tkb-orders-pagination')) {
      var pg = document.createElement('div');
      pg.id = 'tkb-orders-pagination';
      wrap.parentElement.insertBefore(pg, wrap.nextSibling);
      elPagination = pg;
    } else {
      elPagination = byId('tkb-orders-pagination');
    }
  }

  function ensureOrdersTableHeader() {
    if (!elTbody) return;
    var table = elTbody.closest('table');
    if (!table) return;
    table.classList.add('tkb-orders-table');

    var parent = table.parentElement;
    if (parent) {
      parent.style.width = '100%';
      parent.style.maxWidth = '100%';
      parent.style.overflowX = 'auto';
      parent.style.overflowY = 'visible';
      parent.style.boxSizing = 'border-box';
    }

    var tr = table.querySelector('thead tr');
    if (!tr) return;

    if (!tr.querySelector('[data-col-check="1"]')) {
      var thChk = document.createElement('th');
      thChk.setAttribute('data-col-check', '1');
      thChk.innerHTML = '<input type="checkbox" id="tkb-check-all" title="Chọn tất cả trang này" />';
      tr.insertBefore(thChk, tr.firstChild);
    }

    var ths = tr.querySelectorAll('th');
    ths.forEach(function (th) {
      var txt = (th.textContent || '').trim().toUpperCase();
      if (txt.indexOf('MÃ ĐƠN') !== -1) th.setAttribute('data-col-code', '1');
      if (txt.indexOf('KHÁCH HÀNG') !== -1) th.setAttribute('data-col-cus', '1');
      if (txt.indexOf('SẢN PHẨM') !== -1) th.setAttribute('data-col-items', '1');
      if (txt.indexOf('TỔNG TIỀN') !== -1) th.setAttribute('data-col-total', '1');
      if (txt.indexOf('TRẠNG THÁI') !== -1) th.setAttribute('data-col-status', '1');
      if (txt.indexOf('THỜI GIAN') !== -1) th.setAttribute('data-col-time', '1');
    });

    if (!tr.querySelector('[data-col-actions="1"]')) {
      var th = document.createElement('th');
      th.setAttribute('data-col-actions', '1');
      th.textContent = 'THAO TÁC';
      tr.appendChild(th);
    }

    ensureBulkAndPaginationUI();
  }
  ensureOrdersTableHeader();

  /* =========================================
     STATE
  ========================================= */
  var allOrders = [];
  var allCustomers = [];
  var savedCustomers = [];
  var customerLoadSeq = 0;
  var lastFiltered = [];
  var activeTab = '';
  var activeOrderCode = '';
  var isEditingOrderForm = false;
  var activeCustomerKey = '';
  var updatingOrderMap = {};
  var expandedItemsMap = {};
  var selectedMap = {};
  var cusSelectedMap = {};
  var cusBulkBusy = false;
  var bulkBusy = false;
  var currentPage = 1;
  var pageSize = 20;
  var printMode = 'a4';
  var ordersLoadingPromise = null;
  var cachedToken = '';
  var cachedTokenAt = 0;
  var msgTimer = null;
  var odSaveMsgTimer = null;
  var unifiedFormEl = null;
  var printModalEl = null;

  /* =========================================
     AUTH
  ========================================= */
  function getCurrentAdminIdentity() {
    var auth = window.tkbAdminAuth;
    if (!auth) return { email: '', uid: '' };
    var user = (typeof auth.getUser === 'function' ? auth.getUser() : null) || auth.currentUser || {};
    var email = String(user.email || auth.email || '').trim().toLowerCase();
    var uid = String(user.uid || auth.uid || '').trim();
    return { email: email, uid: uid };
  }

  function isAdminAccount(email, uid) {
    var em = String(email || '').trim().toLowerCase();
    var u = String(uid || '').trim();
    var emailMatch = em && ADMIN_EMAILS.indexOf(em) !== -1;
    var uidMatch = u && ADMIN_UIDS.indexOf(u) !== -1;
    if (ADMIN_UIDS.length) return Boolean(emailMatch && uidMatch);
    return Boolean(emailMatch);
  }

  function isAuthorized() {
    var auth = window.tkbAdminAuth;
    if (!auth || typeof auth.isAuthorized !== 'function' || !auth.isAuthorized()) return false;
    var id = getCurrentAdminIdentity();
    if (!id.email && !id.uid) return true;
    return isAdminAccount(id.email, id.uid) || !ADMIN_EMAILS.length;
  }

  function requireAdmin() {
    if (isAuthorized()) return true;
    setMsg('error', 'Phiên đăng nhập Admin chưa hợp lệ. Vui lòng đăng nhập lại.');
    return false;
  }

  /* =========================================
     HELPERS
  ========================================= */
  function normalizeCode(value) {
    return String(value == null ? '' : value).trim().toUpperCase();
  }

  function decodeEntities(value) {
    var str = String(value == null ? '' : value);
    if (str.indexOf('&') === -1) return str;
    var ta = document.createElement('textarea');
    for (var i = 0; i < 5; i++) {
      var old = str;
      ta.innerHTML = str;
      str = ta.value;
      if (str === old) break;
    }
    return str;
  }

  function esc(value) {
    return decodeEntities(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setTextClean(node, value) {
    if (!node) return;
    node.textContent = decodeEntities(value);
  }

  function formatPhone(value) {
    var digits = decodeEntities(value).replace(/\D/g, '');
    if (!digits) return '';
    if (/^84\d{9}$/.test(digits)) return '0' + digits.slice(2);
    if (/^[35789]\d{8}$/.test(digits)) return '0' + digits;
    return digits;
  }

  function parseMoney(value) {
    if (typeof value === 'number') return isFinite(value) ? value : 0;
    return parseInt(
      decodeEntities(value).replace(/[₫đ]/gi, '').replace(/[^\d-]/g, ''),
      10
    ) || 0;
  }

  function money(value) {
    return new Intl.NumberFormat('vi-VN').format(parseMoney(value)) + '₫';
  }

  function fmtDate(value) {
    if (!value) return '';
    var date = new Date(value);
    return isNaN(date.getTime()) ? decodeEntities(value) : date.toLocaleString('vi-VN');
  }

  function fmtDateParts(value) {
    if (!value) return { date: '--', time: '' };
    var d = new Date(value);
    if (isNaN(d.getTime())) return { date: decodeEntities(value), time: '' };
    return {
      date: ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(),
      time: ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2)
    };
  }

  function normalizeStatus(status) {
    var key = String(status || 'NEW').toUpperCase();
    return STATUS_LABELS[key] ? key : 'NEW';
  }

  function stripProvincePrefix(name) {
    return String(name || '')
      .replace(/^(tỉnh|thành phố|tp\.?|tp)\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  
function tkbResolveProvince34(raw) {
  if (!raw) return '';
  var s = String(raw).trim();
  if (!s) return '';
  if (VIETNAM_PROVINCES.indexOf(s) !== -1) return s;
  var key = s.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/^(tinh|thanh pho|tp\.?|t\.p\.?)\s+/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (PROVINCE_ALIASES_34[key]) return PROVINCE_ALIASES_34[key];
  for (var i = 0; i < VIETNAM_PROVINCES.length; i++) {
    var p = VIETNAM_PROVINCES[i];
    var pKey = p.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/^(tinh|thanh pho|tp\.?|t\.p\.?)\s+/i, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (pKey === key || key.indexOf(pKey) !== -1 || pKey.indexOf(key) !== -1) {
      return p;
    }
  }
  return s;
}

function matchProvinceName(candidate) {
    var raw = decodeEntities(candidate || '').trim();
    if (!raw) return '';
    var rawLow = raw.toLowerCase();
    var rawNorm = stripProvincePrefix(raw);
    for (var i = 0; i < VIETNAM_PROVINCES.length; i++) {
      var p = VIETNAM_PROVINCES[i];
      var pLow = p.toLowerCase();
      var pNorm = stripProvincePrefix(p);
      if (rawLow === pLow || (rawNorm && rawNorm === pNorm)) return p;
    }
    for (var j = 0; j < VIETNAM_PROVINCES.length; j++) {
      var p2 = VIETNAM_PROVINCES[j];
      var pNorm2 = stripProvincePrefix(p2);
      if (rawNorm && (rawNorm.indexOf(pNorm2) !== -1 || pNorm2.indexOf(rawNorm) !== -1)) return p2;
    }
    return raw;
  }

  function buildProvinceOptionsHtml(selectedValue) {
    var cur = decodeEntities(selectedValue || '').trim();
    var resolved = cur ? tkbResolveProvince34(cur) : '';
    var matchedVal = resolved ? matchProvinceName(resolved) : '';
    var opts = ['<option value="">-- Chọn tỉnh / thành phố --</option>'];
    var matched = false;
    VIETNAM_PROVINCES.forEach(function (p) {
      var isSel = matchedVal && matchedVal.toLowerCase() === p.toLowerCase();
      if (isSel) matched = true;
      opts.push('<option value="' + esc(p) + '"' + (isSel ? ' selected' : '') + '>' + esc(p) + '</option>');
    });
    if (cur && !matched) {
      opts.push('<option value="' + esc(cur) + '" selected>' + esc(cur) + '</option>');
    }
    return opts.join('');
  }

  function splitProvinceAndAddress(rawProvince, rawAddress) {
    var province = decodeEntities(rawProvince || '').trim();
    var address = decodeEntities(rawAddress || '').trim();
    if (province) province = matchProvinceName(province);
    if (!province && address) {
      var parts = address.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      if (parts.length > 1) {
        var last = parts[parts.length - 1];
        var found = VIETNAM_PROVINCES.find(function (p) {
          var pNorm = stripProvincePrefix(p);
          var lNorm = stripProvincePrefix(last);
          return (lNorm && (lNorm === pNorm || last.toLowerCase().indexOf(p.toLowerCase()) !== -1 || p.toLowerCase().indexOf(last.toLowerCase()) !== -1));
        });
        if (found) {
          province = found;
          address = parts.slice(0, -1).join(', ');
        }
      }
    }
    return { province: province, address: address };
  }

  function pickFirstNonEmpty(objs, keys) {
    for (var i = 0; i < objs.length; i++) {
      var obj = objs[i];
      if (!obj || typeof obj !== 'object') continue;
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        var v = obj[k];
        if (v != null && String(v).trim() !== '') {
          return decodeEntities(v).trim();
        }
      }
    }
    return '';
  }

  function extractOrderNoteAndAddress(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var orderObj = raw.order && typeof raw.order === 'object' ? raw.order : {};
    var customer = raw.customer && typeof raw.customer === 'object' ? raw.customer : {};
    var orderCustomer = orderObj.customer && typeof orderObj.customer === 'object' ? orderObj.customer : {};
    var shipping = raw.shipping && typeof raw.shipping === 'object' ? raw.shipping : {};
    var shippingInfo = raw.shippingInfo && typeof raw.shippingInfo === 'object' ? raw.shippingInfo : {};
    var delivery = raw.delivery && typeof raw.delivery === 'object' ? raw.delivery : {};

    // Ưu tiên địa chỉ / tỉnh của ĐƠN HÀNG (raw, order, shipping, shippingInfo, delivery) trước hồ sơ khách hàng (customer, orderCustomer)
    var orderSources = [raw, orderObj, shipping, shippingInfo, delivery];
    var customerSources = [customer, orderCustomer];

    var rawProvince = pickFirstNonEmpty(orderSources, [
      'province', 'provinceName', 'province_name', 'city', 'cityName', 'city_name',
      'tinhThanh', 'tinh_thanh', 'tinh', 'area', 'region', 'tinhThanhPho', 'tinh_thanh_pho',
      'shippingProvince', 'shipping_province', 'deliveryProvince', 'delivery_province'
    ]);

    var explicitOrderNote = pickFirstNonEmpty(orderSources, [
      'orderNote', 'order_note', 'customerNote', 'customer_note',
      'deliveryNote', 'delivery_note', 'shippingNote', 'shipping_note', 'ghiChu', 'ghi_chu'
    ]);

    var explicitAddress = pickFirstNonEmpty(orderSources, [
      'address', 'street', 'streetAddress', 'street_address',
      'fullAddress', 'full_address', 'shippingAddress', 'shipping_address',
      'deliveryAddress', 'delivery_address', 'diaChi', 'dia_chi'
    ]);

    // Chỉ dùng hồ sơ mặc định khi đơn không có địa chỉ riêng.
    // Không trộn tỉnh/địa chỉ mặc định vào địa chỉ giao hàng của đơn.
    var hasOrderLocation = Boolean(rawProvince || explicitAddress);
    if (!hasOrderLocation) {
      rawProvince = pickFirstNonEmpty(customerSources, [
        'province', 'provinceName', 'province_name', 'city', 'cityName', 'city_name',
        'tinhThanh', 'tinh_thanh', 'tinh', 'area', 'region'
      ]);
      explicitAddress = pickFirstNonEmpty(customerSources, [
        'address', 'street', 'streetAddress', 'street_address',
        'fullAddress', 'full_address', 'shippingAddress', 'shipping_address',
        'deliveryAddress', 'delivery_address', 'diaChi', 'dia_chi'
      ]);
    }

    var legacyNote = pickFirstNonEmpty([raw, orderObj], ['note']);
    if (!legacyNote && !explicitAddress && !explicitOrderNote) {
      legacyNote = pickFirstNonEmpty(customerSources, ['note']);
    }

    var orderNote = explicitOrderNote;
    var rawAddr = explicitAddress;

    // Hỗ trợ trường hợp backend gộp địa chỉ + ghi chú dạng "Địa chỉ | Ghi chú"
    if (!rawAddr && legacyNote && legacyNote.indexOf(' | ') !== -1) {
      var segs = legacyNote.split(' | ');
      rawAddr = segs[0].trim();
      if (!orderNote) orderNote = segs.slice(1).join(' | ').trim();
    } else if (!rawAddr && legacyNote) {
      if (explicitOrderNote) {
        rawAddr = '';
      } else {
        orderNote = legacyNote;
        rawAddr = '';
      }
    } else if (!orderNote && legacyNote && explicitAddress && legacyNote !== explicitAddress) {
      orderNote = legacyNote;
    }

    var split = splitProvinceAndAddress(rawProvince, rawAddr);
    var resolvedProvince = split.province ? tkbResolveProvince34(split.province) : '';
    return {
      province: resolvedProvince,
      address: split.address,
      orderNote: orderNote
    };
  }

  function combineFullAddress(province, address) {
    var p = decodeEntities(province || '').trim();
    var a = decodeEntities(address || '').trim();
    if (p && a) {
      if (a.toLowerCase().indexOf(p.toLowerCase()) !== -1) return a;
      return a + ', ' + p;
    }
    return a || p;
  }

  function buildItemsText(items) {
    if (!Array.isArray(items) || !items.length) return '';
    return items.map(function (item, index) {
      var title = decodeEntities(item.title || item.name || item.productName || 'Sản phẩm');
      var qty = Number(item.quantity || item.qty || 1);
      var total = parseMoney(item.lineTotal || item.total || (parseMoney(item.price) * qty));
      return (index + 1) + '. ' + title + ' x' + qty + ' (' + total.toLocaleString('vi-VN') + '₫)';
    }).join('\n');
  }

  function buildOrderItemsPreviewHtml(order) {
    var items = Array.isArray(order.items) ? order.items : [];
    if (!items.length) {
      var text = decodeEntities(order.itemsText || '').trim();
      return text
        ? '<div class="tkb-item-chip"><span class="tkb-item-chip-name">' + esc(text) + '</span></div>'
        : '<span style="color:#94a3b8;">--</span>';
    }

    var codeKey = normalizeCode(order.code);
    var isExpanded = Boolean(expandedItemsMap[codeKey]);
    var shown = isExpanded ? items : items.slice(0, 2);

    var html = shown.map(function (item) {
      var title = decodeEntities(item.title || item.name || item.productName || 'Sản phẩm');
      var qty = parseInt(item.quantity || item.qty || 1, 10) || 1;
      return '<div class="tkb-item-chip">' +
        '<span class="tkb-item-chip-name" title="' + esc(title) + '">' + esc(title) + '</span>' +
        '<span class="tkb-qty-badge">x' + qty + '</span>' +
      '</div>';
    }).join('');

    if (items.length > 2) {
      var remain = items.length - 2;
      html += '<button type="button" class="tkb-item-more-btn" data-toggle-items="' + esc(order.code) + '">' +
        (isExpanded ? 'Thu gọn' : ('+ ' + remain + ' sản phẩm khác...')) +
      '</button>';
    }
    return html;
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
    if (ttl > 0) {
      msgTimer = setTimeout(function () { elMsg.hidden = true; }, ttl);
    }
  }

  function setOdSaveMsg(text, tone, autoHideMs) {
    clearTimeout(odSaveMsgTimer);
    if (!elOdSaveMsg) return;
    setTextClean(elOdSaveMsg, text || '');
    elOdSaveMsg.dataset.tone = tone || 'info';
    elOdSaveMsg.style.color =
      tone === 'error' ? '#b91c1c' :
      tone === 'success' ? '#15803d' :
      '#1d4ed8';
    var ttl = typeof autoHideMs === 'number' ? autoHideMs : MSG_AUTO_HIDE_MS;
    if (ttl > 0 && text) {
      odSaveMsgTimer = setTimeout(function () {
        setTextClean(elOdSaveMsg, '');
        elOdSaveMsg.dataset.tone = '';
        elOdSaveMsg.style.color = '';
      }, ttl);
    }
  }

  /* =========================================
     NORMALIZE ORDER DATA
  ========================================= */
  function normalizeOrder(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var customer = raw.customer && typeof raw.customer === 'object' ? raw.customer : {};
    var items = Array.isArray(raw.items) ? raw.items : [];

    var normalizedItems = items.map(function (item) {
      item = item && typeof item === 'object' ? item : {};
      var qty = parseInt(item.quantity || item.qty || 1, 10) || 1;
      var price = parseMoney(item.price || item.unitPrice || 0);
      return Object.assign({}, item, {
        title: item.title || item.name || item.productName || 'Sản phẩm',
        name: item.name || item.title || item.productName || 'Sản phẩm',
        quantity: qty,
        qty: qty,
        price: price,
        lineTotal: parseMoney(item.lineTotal || item.total || (price * qty))
      });
    });

    var loc = extractOrderNoteAndAddress(raw);

    var order = Object.assign({}, raw);
    order.code = String(raw.code || raw.orderCode || raw.id || '').trim();
    order.customerName = raw.customerName || raw.name || customer.name || customer.customerName || '';
    order.phone = raw.phone || raw.customerPhone || customer.phone || customer.customerPhone || '';
    order.email = raw.email || raw.customerEmail || customer.email || customer.customerEmail || '';
    order._hasOwnOrderLoc = Boolean(
      pickFirstNonEmpty([raw, raw.order, raw.shipping, raw.shippingInfo, raw.delivery], [
        'province', 'provinceName', 'province_name', 'city', 'cityName', 'city_name',
        'tinhThanh', 'tinh_thanh', 'tinh', 'shippingProvince', 'shipping_province',
        'address', 'street', 'fullAddress', 'shippingAddress', 'deliveryAddress', 'diaChi', 'dia_chi'
      ])
    );
    order.province = loc.province;
    order.address = loc.address;
    order.note = loc.address;
    order.orderNote = loc.orderNote;
    order.uid = raw.uid || customer.uid || '';
    order.userEmail = raw.userEmail || customer.userEmail || '';
    order.items = normalizedItems;
    order.itemsText = raw.itemsText || buildItemsText(normalizedItems);
    order.shippingFee = parseMoney(raw.shippingFee || 0);
    order.discount = parseMoney(raw.discount || 0);
    order.paymentMethod = String(raw.paymentMethod || 'COD').toUpperCase();
    if (!PAY_METHOD_LABELS[order.paymentMethod]) order.paymentMethod = 'COD';
    order.paymentStatus = String(raw.paymentStatus || 'UNPAID').toUpperCase();
    if (!PAY_STATUS_LABELS[order.paymentStatus]) order.paymentStatus = 'UNPAID';
    order.total = parseMoney(raw.total != null ? raw.total : raw.subtotal);
    order.subtotal = parseMoney(raw.subtotal != null ? raw.subtotal : order.total);
    order.status = normalizeStatus(raw.status);
    order.createdAt = raw.createdAt || raw.orderDate || raw.timestamp || raw.date || '';

    var parsedDate = new Date(order.createdAt);
    order._ts = isNaN(parsedDate.getTime()) ? 0 : parsedDate.getTime();
    order._dateKey = order._ts
      ? (parsedDate.getFullYear() + '-' + ('0' + (parsedDate.getMonth() + 1)).slice(-2) + '-' + ('0' + parsedDate.getDate()).slice(-2))
      : String(order.createdAt || '').slice(0, 10);
    order._searchText = [
      order.code, order.customerName, order.phone, order.email,
      order.province, order.address, order.orderNote, order.uid, order.userEmail, order.itemsText
    ].join(' ').toLowerCase();
    return order;
  }

  /* =========================================
     STORAGE
  ========================================= */
  function clearOrdersCache() {
    try {
      sessionStorage.removeItem(ORDERS_CACHE_KEY);
      sessionStorage.removeItem(CUSTOMERS_CACHE_KEY);
    } catch (error) {}
  }

  function readCustomersFromStorage() {
    try {
      var raw = sessionStorage.getItem(CUSTOMERS_CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.customers)) return null;
      return parsed.customers;
    } catch (error) {
      return null;
    }
  }

  function writeCustomersToStorage(customers) {
    try {
      sessionStorage.setItem(CUSTOMERS_CACHE_KEY, JSON.stringify({ ts: Date.now(), customers: customers }));
    } catch (error) {}
  }

  function readOrdersFromStorage(allowStale) {
    try {
      var raw = sessionStorage.getItem(ORDERS_CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.orders)) return null;
      if (!allowStale && Date.now() - parsed.ts > ORDERS_CACHE_TTL) return null;
      return parsed.orders.map(normalizeOrder);
    } catch (error) {
      return null;
    }
  }

  function writeOrdersToStorage(orders) {
    try {
      sessionStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify({ ts: Date.now(), orders: orders }));
    } catch (error) {}
  }

  /* =========================================
     CUSTOMER DATA
  ========================================= */
  function findMatchingSavedCustomer(order) {
    if (!order || !Array.isArray(savedCustomers) || !savedCustomers.length) return null;
    var cid = String(order.customerId || '').trim();
    var uid = String(order.uid || '').trim();
    var phone = formatPhone(order.phone);
    var email = String(order.email || order.userEmail || '').trim().toLowerCase();

    if (cid) {
      var byId = savedCustomers.find(function (c) { return String(c.id || '').trim() === cid; });
      if (byId) return byId;
    }
    if (uid) {
      var byUid = savedCustomers.find(function (c) { return String(c.uid || '').trim() === uid; });
      if (byUid) return byUid;
    }
    if (email) {
      var byEmail = savedCustomers.find(function (c) {
        var cEm = String(c.email || c.userEmail || '').trim().toLowerCase();
        return cEm && cEm === email;
      });
      if (byEmail) return byEmail;
    }
    if (phone) {
      var byPhone = savedCustomers.find(function (c) { return formatPhone(c.phone) === phone; });
      if (byPhone) return byPhone;
    }
    return null;
  }

  function getOrderCustomerKey(order) {
    var matched = findMatchingSavedCustomer(order);
    if (matched && matched.id) return 'customer:' + matched.id;
    var id = String(order.customerId || '').trim();
    if (id) return 'customer:' + id;
    var uid = String(order.uid || '').trim();
    var phone = formatPhone(order.phone);
    return uid || String(order.userEmail || '').trim().toLowerCase() || phone ||
      String(order.email || '').trim().toLowerCase() || order.code;
  }

  function buildCustomers(orders) {
    var map = Object.create(null);
    var emailToKey = Object.create(null);
    var phoneToKey = Object.create(null);
    var uidToKey = Object.create(null);

    savedCustomers.forEach(function (c) {
      var key = 'customer:' + c.id;
      var splitC = splitProvinceAndAddress(c.province || c.city || '', c.address || '');
      map[key] = Object.assign({}, c, {
        key: key,
        province: splitC.province,
        address: splitC.address,
        orderCount: 0,
        spent: 0
      });
      var em = String(c.email || c.userEmail || '').trim().toLowerCase();
      var ph = formatPhone(c.phone);
      var u = String(c.uid || '').trim();
      if (em && !emailToKey[em]) emailToKey[em] = key;
      if (ph && !phoneToKey[ph]) phoneToKey[ph] = key;
      if (u && !uidToKey[u]) uidToKey[u] = key;
    });

    orders.forEach(function (order) {
      var key = getOrderCustomerKey(order);
      var em = String(order.email || order.userEmail || '').trim().toLowerCase();
      var ph = formatPhone(order.phone);
      var u = String(order.uid || '').trim();

      if (!map[key]) {
        var existingKey = (u && uidToKey[u]) || (em && emailToKey[em]) || (ph && phoneToKey[ph]);
        if (existingKey && map[existingKey]) {
          key = existingKey;
        }
      }

      if (!map[key]) {
        map[key] = {
          key: key,
          name: order.customerName || 'Khách lẻ',
          phone: ph,
          email: order.email || '',
          province: order.province || '',
          address: order.address || '',
          uid: u,
          userEmail: order.userEmail || '',
          orderCount: 0,
          spent: 0
        };
        if (em) emailToKey[em] = key;
        if (ph) phoneToKey[ph] = key;
        if (u) uidToKey[u] = key;
      } else {
        if (!map[key].uid && u) map[key].uid = u;
        if (!map[key].email && order.email) map[key].email = order.email;
        if (!map[key].phone && ph) map[key].phone = ph;
        if (!map[key].province && order.province) map[key].province = order.province;
        if (!map[key].address && order.address) map[key].address = order.address;
      }

      map[key].orderCount++;
      if (normalizeStatus(order.status) !== 'CANCELLED') map[key].spent += parseMoney(order.total);
    });

    return Object.keys(map).map(function (key) { return map[key]; });
  }

  function loadSavedCustomers(skipRefresh) {
    var seq = ++customerLoadSeq;
    return callOrderApi({ action: 'listCustomers' }).then(function (data) {
      if (!isAuthorized() || seq !== customerLoadSeq) return [];
      savedCustomers = Array.isArray(data.customers) ? data.customers : [];
      writeCustomersToStorage(savedCustomers);
      if (!skipRefresh) refreshDerivedOrderViews();
      return savedCustomers;
    }).catch(function (e) {
      if (isAuthorized()) setMsg('error', 'Không tải được khách hàng: ' + e.message);
      return savedCustomers;
    });
  }

  function findOrder(code) {
    var target = normalizeCode(code);
    if (!target) return null;
    return allOrders.find(function (order) { return normalizeCode(order.code) === target; }) || null;
  }

  function findCustomer(key) {
    return allCustomers.find(function (customer) {
      return String(customer.key || '').trim() === String(key || '').trim();
    }) || null;
  }

  /* =========================================
     DETAIL ACTION BUTTONS
  ========================================= */
  function styleDetailButton(btn, palette) {
    if (!btn) return;
    var s = btn.style;
    s.setProperty('display', 'inline-flex', 'important');
    s.setProperty('align-items', 'center', 'important');
    s.setProperty('justify-content', 'center', 'important');
    s.setProperty('gap', '6px', 'important');
    s.setProperty('padding', '7px 14px', 'important');
    s.setProperty('border-radius', '8px', 'important');
    s.setProperty('font-size', '12.5px', 'important');
    s.setProperty('font-weight', '700', 'important');
    s.setProperty('line-height', '1.2', 'important');
    s.setProperty('cursor', 'pointer', 'important');
    s.setProperty('text-decoration', 'none', 'important');
    s.setProperty('font-family', PRINT_FONT_STACK, 'important');
    s.setProperty('background-image', 'none', 'important');
    s.setProperty('background', palette.bg, 'important');
    s.setProperty('color', palette.color, 'important');
    s.setProperty('border', '1.5px solid ' + palette.border, 'important');
    s.setProperty('box-shadow', palette.shadow || 'none', 'important');
    s.setProperty('text-transform', 'none', 'important');
  }

  function ensureDetailActionButtons() {
    var section = byId('tkb-sec-order-detail');
    var head = section && section.querySelector('.tkb-detail-head');
    var actions = head && head.querySelector('.tkb-detail-actions');

    var print = byId('tkb-od-print');
    if (print && print.tagName === 'A') {
      var replacement = document.createElement('button');
      replacement.type = 'button';
      replacement.id = 'tkb-od-print';
      replacement.className = print.className || 'tkb-btn tkb-btn-sm';
      replacement.textContent = print.textContent || 'In đơn hàng';
      print.parentNode.replaceChild(replacement, print);
      print = replacement;
    }

    if (!print && actions) {
      print = document.createElement('button');
      print.type = 'button';
      print.id = 'tkb-od-print';
      print.className = 'tkb-btn tkb-btn-sm';
      print.textContent = 'In đơn hàng';
      actions.insertBefore(print, actions.firstChild);
    }

    var edit = byId('tkb-od-edit');
    if (!edit && actions) {
      edit = document.createElement('button');
      edit.type = 'button';
      edit.id = 'tkb-od-edit';
      edit.className = 'tkb-btn tkb-btn-sm';
      edit.textContent = 'Sửa đơn';
      actions.insertBefore(edit, print ? print.nextSibling : actions.firstChild);
    }

    var del = byId('tkb-od-delete');
    if (!del && actions) {
      del = document.createElement('button');
      del.type = 'button';
      del.id = 'tkb-od-delete';
      del.className = 'tkb-btn tkb-btn-sm';
      del.textContent = 'Xóa đơn';
      actions.insertBefore(del, edit ? edit.nextSibling : actions.firstChild);
    }

    styleDetailButton(print, { bg: '#ecfeff', color: '#0e7490', border: '#67e8f9' });
    styleDetailButton(edit, { bg: '#f59e0b', color: '#ffffff', border: '#d97706', shadow: '0 2px 6px rgba(217,119,6,.25)' });
    styleDetailButton(del, { bg: '#fef2f2', color: '#dc2626', border: '#fca5a5' });

    if (elOdSave) {
      styleDetailButton(elOdSave, { bg: '#185c98', color: '#ffffff', border: '#185c98', shadow: '0 2px 6px rgba(24,92,152,.22)' });
    }

    return { print: print, edit: edit, del: del };
  }

  var detailBtns = ensureDetailActionButtons();
  var elOdPrint = detailBtns.print;
  var elOdEdit = detailBtns.edit;
  var elOdDelete = detailBtns.del;

  /* =========================================
     TABS
  ========================================= */
  function renderTabCounts() {
    var counts = { '': allOrders.length, NEW: 0, CONFIRMED: 0, DELIVERING: 0, DONE: 0, CANCELLED: 0 };
    allOrders.forEach(function (order) {
      var status = normalizeStatus(order.status);
      if (counts[status] !== undefined) counts[status]++;
    });

    if (elTabs) {
      elTabs.style.display = 'none';
      elTabs.innerHTML = '';
    }

    setTextClean(byId('tkb-nav-cnt-orders'), allOrders.length);
    setTextClean(byId('tkb-nav-cnt-customers'), allCustomers.length);
  }

  /* =========================================
     OVERVIEW
  ========================================= */
  function syncOverview() {
    var active = isAuthorized();
    var revenue = 0;
    var newCount = 0;

    allOrders.forEach(function (order) {
      var status = normalizeStatus(order.status);
      if (status !== 'CANCELLED') revenue += parseMoney(order.total);
      if (status === 'NEW') newCount++;
    });

    setTextClean(byId('tkb-ov-revenue'), active ? money(revenue) : '0₫');
    setTextClean(byId('tkb-ov-new'), active ? newCount : 0);
    setTextClean(byId('tkb-ov-customers'), active ? allCustomers.length : 0);

    var postsCnt = (byId('tkb-nav-cnt-posts') || {}).textContent || '0';
    var commentsCnt = (byId('tkb-nav-cnt-comments') || {}).textContent || '0';
    setTextClean(byId('tkb-ov-content'), active ? postsCnt + ' / ' + commentsCnt : '0 / 0');

    var days = [];
    var dayMap = {};
    for (var i = 6; i >= 0; i--) {
      var date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);
      var key = date.getFullYear() + '-' + ('0' + (date.getMonth() + 1)).slice(-2) + '-' + ('0' + date.getDate()).slice(-2);
      var item = { key: key, label: ('0' + date.getDate()).slice(-2) + '/' + (date.getMonth() + 1), sum: 0 };
      days.push(item);
      dayMap[key] = item;
    }

    if (active) {
      allOrders.forEach(function (order) {
        if (normalizeStatus(order.status) === 'CANCELLED') return;
        var key = order._dateKey || String(order.createdAt || '').slice(0, 10);
        if (dayMap[key]) dayMap[key].sum += parseMoney(order.total);
      });
    }

    var maxSum = Math.max.apply(null, days.map(function (day) { return day.sum; }).concat([1]));
    var gridLines = [0, 0.5, 1].map(function (p) {
      var y = Math.round(145 - p * 120);
      return '<line x1="16" y1="' + y + '" x2="600" y2="' + y + '" stroke="#e2e8f0" stroke-dasharray="' + (p === 0 ? '' : '4 4') + '" stroke-width="1" />';
    }).join('');

    var bars = days.map(function (day, index) {
      var h = Math.round((day.sum / maxSum) * 120);
      var x = 28 + index * 84;
      var y = 145 - h;
      var label = day.sum > 0 ? (day.sum >= 1000000 ? (day.sum / 1000000).toFixed(1) + 'M' : Math.round(day.sum / 1000) + 'k') : '';
      return (label ? '<text x="' + (x + 22) + '" y="' + Math.max(y - 6, 14) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#1e293b">' + esc(label) + '</text>' : '') +
        '<rect x="' + x + '" y="' + y + '" width="44" height="' + Math.max(h, 3) + '" rx="7" fill="url(#tkbBarGrad)" />' +
        '<text x="' + (x + 22) + '" y="166" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">' + esc(day.label) + '</text>';
    }).join('');

    var chartRev = byId('tkb-chart-rev');
    if (chartRev) {
      chartRev.innerHTML =
        '<svg class="tkb-chart-svg" viewBox="0 0 615 180">' +
        '<defs><linearGradient id="tkbBarGrad" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#2563eb"/><stop offset="100%" stop-color="#185c98"/>' +
        '</linearGradient></defs>' + gridLines + bars + '</svg>';
    }

    var stMap = {};
    var stList = STATUS_ORDER.map(function (key) {
      var meta = STATUS_META[key] || STATUS_META.NEW;
      var item = { key: key, label: STATUS_LABELS[key], color: meta.color, count: 0 };
      stMap[key] = item;
      return item;
    });

    if (active) {
      allOrders.forEach(function (order) {
        var key = normalizeStatus(order.status);
        if (stMap[key]) stMap[key].count++;
      });
    }

    var total = (active ? allOrders.length : 0) || 1;
    var radius = 48;
    var circumference = 2 * Math.PI * radius;
    var offset = 0;

    var circles = stList.map(function (item) {
      var len = (item.count / total) * circumference;
      var html = '<circle cx="68" cy="68" r="' + radius + '" fill="none" stroke="' + item.color +
        '" stroke-width="16" stroke-dasharray="' + len.toFixed(1) + ' ' + circumference.toFixed(1) +
        '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 68 68)" />';
      offset += len;
      return html;
    }).join('');

    var legend = stList.map(function (item) {
      return '<span class="tkb-legend-item"><i class="tkb-legend-dot" style="background:' + item.color + '"></i>' +
        esc(item.label) + ': <strong>' + item.count + '</strong></span>';
    }).join('');

    var chartStatus = byId('tkb-chart-status');
    if (chartStatus) {
      chartStatus.innerHTML =
        '<div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap;">' +
        '<svg width="136" height="136" viewBox="0 0 136 136">' +
        '<circle cx="68" cy="68" r="' + radius + '" fill="none" stroke="#f1f5f9" stroke-width="16" />' + circles +
        '<text x="68" y="65" text-anchor="middle" font-size="20" font-weight="900" fill="#0f172a">' + (active ? allOrders.length : 0) +
        '</text><text x="68" y="82" text-anchor="middle" font-size="10" font-weight="700" fill="#64748b">ĐƠN</text>' +
        '</svg><div class="tkb-legend">' + legend + '</div></div>';
    }

    var ovTb = byId('tkb-ov-pending-tbody');
    if (!ovTb) return;
    if (!active) {
      ovTb.innerHTML = '<tr><td colspan="4">Đăng nhập Admin để xem danh sách đơn mới.</td></tr>';
      return;
    }

    var pending = allOrders.filter(function (order) { return normalizeStatus(order.status) === 'NEW'; }).slice(0, 5);
    ovTb.innerHTML = pending.length
      ? pending.map(function (order) {
          return '<tr><td><button type="button" class="tkb-code-link" data-open-order="' + esc(order.code) + '">' + esc(order.code) +
            '</button></td><td><strong>' + esc(order.customerName || 'Khách lẻ') +
            '</strong></td><td><span class="tkb-money">' + esc(money(order.total)) +
            '</span></td><td>' + esc(fmtDate(order.createdAt)) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="4">Không có đơn mới chờ xử lý.</td></tr>';
  }

  /* =========================================
     BULK BAR & PAGINATION HELPERS
  ========================================= */
  function getSelectedCodes() {
    return Object.keys(selectedMap).filter(function (k) { return selectedMap[k] && findOrder(k); });
  }

  function setBulkBusy(busy) {
    bulkBusy = Boolean(busy);
    if (!elBulkBar) return;
    elBulkBar.querySelectorAll('button, select').forEach(function (el) {
      el.disabled = bulkBusy;
    });
  }

  function syncBulkBar(pageList) {
    if (!elBulkBar) return;
    var selected = getSelectedCodes();
    var countEl = byId('tkb-bulk-count');
    if (countEl) countEl.textContent = selected.length;
    elBulkBar.style.display = selected.length ? 'flex' : 'none';

    var chkAll = byId('tkb-check-all');
    if (chkAll && Array.isArray(pageList)) {
      chkAll.checked = pageList.length > 0 && pageList.every(function (o) { return Boolean(selectedMap[normalizeCode(o.code)]); });
    }
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (!elPagination) return;
    if (totalItems === 0) {
      elPagination.innerHTML = '';
      return;
    }
    var btns = '';
    btns += '<button type="button" class="tkb-pg-btn" data-pg="' + (currentPage - 1) + '"' + (currentPage <= 1 ? ' disabled' : '') + '>‹</button>';
    for (var p = 1; p <= totalPages; p++) {
      if (totalPages > 7 && p !== 1 && p !== totalPages && Math.abs(p - currentPage) > 1) {
        if (p === 2 || p === totalPages - 1) btns += '<span style="padding:0 3px;">…</span>';
        continue;
      }
      btns += '<button type="button" class="tkb-pg-btn' + (p === currentPage ? ' is-active' : '') + '" data-pg="' + p + '">' + p + '</button>';
    }
    btns += '<button type="button" class="tkb-pg-btn" data-pg="' + (currentPage + 1) + '"' + (currentPage >= totalPages ? ' disabled' : '') + '>›</button>';

    elPagination.innerHTML =
      '<div>Hiển thị <strong>' + (startIdx + 1) + '–' + endIdx + '</strong> / <strong>' + totalItems + '</strong> đơn</div>' +
      '<div class="tkb-pg-right">' +
        '<select id="tkb-pg-size" title="Số đơn mỗi trang">' +
          [10, 20, 50, 100].map(function (n) { return '<option value="' + n + '"' + (pageSize === n ? ' selected' : '') + '>' + n + '/trang</option>'; }).join('') +
        '</select>' +
        btns +
      '</div>';
  }

  /* =========================================
     ORDER TABLE
  ========================================= */
  function renderTable() {
    if (!isAuthorized() || !elTbody) return;
    ensureOrdersTableHeader();

    var q = elSearch ? elSearch.value.trim().toLowerCase() : '';
    var stFilter = elStatus ? (elStatus.value || activeTab || '').toUpperCase() : activeTab;
    var sort = elSort ? elSort.value : 'newest';
    var from = elFrom ? elFrom.value : '';
    var to = elTo ? elTo.value : '';

    var list = allOrders.filter(function (order) {
      var status = normalizeStatus(order.status);
      if (stFilter && status !== stFilter) return false;
      var date = order._dateKey || String(order.createdAt || '').slice(0, 10);
      if (from && date && date < from) return false;
      if (to && date && date > to) return false;
      if (q && (order._searchText || '').indexOf(q) === -1) return false;
      return true;
    });

    list.sort(function (a, b) {
      if (sort === 'oldest') return (a._ts || 0) - (b._ts || 0);
      if (sort === 'total_desc') return parseMoney(b.total) - parseMoney(a.total);
      if (sort === 'total_asc') return parseMoney(a.total) - parseMoney(b.total);
      return (b._ts || 0) - (a._ts || 0);
    });

    lastFiltered = list;
    updateFilterMeta(list.length);

    var totalItems = list.length;
    var totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    var startIdx = (currentPage - 1) * pageSize;
    var endIdx = Math.min(totalItems, startIdx + pageSize);
    var pageList = list.slice(startIdx, endIdx);

    elTbody.innerHTML = pageList.length
      ? pageList.map(function (order) {
          var codeKey = normalizeCode(order.code);
          var status = normalizeStatus(order.status);
          var dt = fmtDateParts(order.createdAt);
          var phoneText = formatPhone(order.phone);
          var checked = selectedMap[codeKey] ? ' checked' : '';

          return '<tr>' +
            '<td data-col-check="1"><input type="checkbox" data-row-check="' + esc(order.code) + '"' + checked + ' /></td>' +
            '<td data-col-code="1"><div class="tkb-code-row"><button type="button" class="tkb-code-link" data-open-order="' + esc(order.code) + '">' + esc(order.code) + '</button></div></td>' +
            '<td data-col-cus="1"><div class="tkb-cus-cell">' +
              '<span class="tkb-cus-name">' + esc(order.customerName || 'Khách lẻ') + '</span>' +
              (phoneText ? '<span class="tkb-cus-sub">' + esc(phoneText) + '</span>' : '') +
            '</div></td>' +
            '<td data-col-items="1"><div class="tkb-items-cell">' + buildOrderItemsPreviewHtml(order) + '</div></td>' +
            '<td data-col-total="1"><span class="tkb-money-cell">' + esc(money(order.total)) + '</span></td>' +
            '<td data-col-status="1"><span class="tkb-status-pill" data-st="' + status + '">' + esc(STATUS_LABELS[status] || status) + '</span></td>' +
            '<td data-col-time="1"><div class="tkb-time-cell"><span class="tkb-time-date">' + esc(dt.date) + '</span><span class="tkb-time-clock">' + esc(dt.time) + '</span></div></td>' +
            '<td data-col-actions="1"><div class="tkb-row-actions">' +
              '<button type="button" class="tkb-act-btn tkb-act-view" data-open-order="' + esc(order.code) + '" title="Xem chi tiết" aria-label="Xem chi tiết">' + SVG_ICONS.view + '</button>' +
              '<button type="button" class="tkb-act-btn tkb-act-edit" data-row-edit="' + esc(order.code) + '" title="Mở form sửa đơn" aria-label="Mở form sửa đơn">' + SVG_ICONS.edit + '</button>' +
              '<button type="button" class="tkb-act-btn tkb-act-del" data-row-del="' + esc(order.code) + '" title="Xóa đơn" aria-label="Xóa đơn">' + SVG_ICONS.del + '</button>' +
            '</div></td>' +
          '</tr>';
        }).join('')
      : '<tr><td colspan="8" style="text-align:center;color:#64748b;padding:24px;">Không có đơn hàng phù hợp.</td></tr>';

    syncBulkBar(pageList);
    renderPagination(totalItems, totalPages, startIdx, endIdx);
  }

  /* =========================================
     CUSTOMER TABLE
  ========================================= */
  function ensureCustomerActionsAndBulkBar() {
    if (!elCusTbody) return;
    var table = elCusTbody.closest('table');
    var wrap = table && table.parentElement;
    if (!wrap || !wrap.parentElement) return;
    var sec = byId('tkb-sec-customers') || wrap.parentElement;

    var tr = table.querySelector('thead tr');
    if (tr && !tr.querySelector('[data-cus-check-all-th="1"]')) {
      var th = document.createElement('th');
      th.setAttribute('data-cus-check-all-th', '1');
      th.style.cssText = 'width:42px;text-align:center;';
      th.innerHTML = '<input type="checkbox" id="tkb-cus-check-all" title="Chọn tất cả khách hàng" style="width:17px;height:17px;cursor:pointer;accent-color:#185c98;" />';
      tr.insertBefore(th, tr.firstChild);
    }

    var topBar = byId('tkb-customers-external-actions');
    if (!topBar) {
      topBar = document.createElement('div');
      topBar.id = 'tkb-customers-external-actions';
      topBar.style.cssText = 'display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px auto;';
      topBar.innerHTML =
        '<button type="button" id="tkb-cus-ext-refresh" style="display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:8px;border:1.5px solid #93c5fd;background:#eff6ff;color:#1d4ed8;font-size:12.5px;font-weight:700;cursor:pointer;">' + SVG_ICONS.refresh.replace('<svg ', '<svg style="width:14px;height:14px;" ') + '<span>Làm mới</span></button>' +
        '<button type="button" id="tkb-cus-ext-delete" style="display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:8px;border:1.5px solid #fca5a5;background:#fef2f2;color:#dc2626;font-size:12.5px;font-weight:700;cursor:pointer;">' + SVG_ICONS.del + '<span>Xóa</span></button>' +
        '<button type="button" id="tkb-cus-ext-add" class="tkb-manual-trigger" style="display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 13px;border-radius:8px;">+ Thêm mới</button>';
      sec.insertBefore(topBar, sec.firstChild);

      topBar.querySelector('#tkb-cus-ext-refresh').addEventListener('click', function (e) {
        e.preventDefault();
        if (!requireAdmin()) return;
        var btn = this;
        setButtonIconLabel(btn, 'refresh', 'Đang làm mới...', true);
        clearOrdersCache();
        loadOrders(true).then(function () {
          if (isAuthorized()) setMsg('success', 'Đã cập nhật danh sách khách hàng.', 2500);
        }).finally(function () {
          setButtonIconLabel(btn, 'refresh', 'Làm mới', false);
        });
      });
      topBar.querySelector('#tkb-cus-ext-add').addEventListener('click', function (e) {
        e.preventDefault();
        if (!requireAdmin()) return;
        try { openCreateCustomerForm(); }
        catch (err) { setMsg('error', 'Không mở được form thêm khách hàng: ' + (err && err.message || err)); }
      });
      topBar.querySelector('#tkb-cus-ext-delete').addEventListener('click', function () {
        applyBulkDeleteCustomers();
      });
    }

    var bulkBar = byId('tkb-cus-bulk-bar');
    if (!bulkBar) {
      bulkBar = document.createElement('div');
      bulkBar.id = 'tkb-cus-bulk-bar';
      bulkBar.style.cssText = 'display:none;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin:8px 0 10px;padding:10px 14px;border-radius:10px;background:#fef2f2;border:1.5px solid #fca5a5;color:#991b1b;font-size:13px;font-weight:700;';
      bulkBar.innerHTML =
        '<span>Đã chọn <strong id="tkb-cus-bulk-count">0</strong> khách hàng</span>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="tkb-cus-bulk-delete-btn" style="display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:8px;border:1.5px solid #b91c1c;background:#dc2626;color:#fff;font-weight:700;cursor:pointer;">' + SVG_ICONS.del + '<span>Xóa đã chọn</span></button>' +
          '<button type="button" id="tkb-cus-bulk-clear-btn" style="height:34px;padding:0 12px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#334155;font-weight:700;cursor:pointer;">Bỏ chọn</button>' +
        '</div>';
      wrap.parentElement.insertBefore(bulkBar, wrap);
    }
  }

  function getSelectedCustomerKeys() {
    return Object.keys(cusSelectedMap).filter(function (k) { return cusSelectedMap[k] && findCustomer(k); });
  }

  function syncCustomerBulkBar(list) {
    var keys = getSelectedCustomerKeys();
    var bar = byId('tkb-cus-bulk-bar');
    var cnt = byId('tkb-cus-bulk-count');
    if (cnt) cnt.textContent = keys.length;
    if (bar) bar.style.display = keys.length ? 'flex' : 'none';

    var extDel = byId('tkb-cus-ext-delete');
    if (extDel) {
      extDel.disabled = cusBulkBusy;
      extDel.style.opacity = cusBulkBusy ? '0.6' : '1';
      extDel.title = keys.length ? ('Xóa ' + keys.length + ' khách hàng đã chọn') : 'Chọn khách hàng để xóa hàng loạt';
    }

    var chkAll = byId('tkb-cus-check-all');
    if (chkAll && Array.isArray(list)) {
      chkAll.checked = list.length > 0 && list.every(function (c) { return Boolean(cusSelectedMap[c.key]); });
    }
  }

  function applyBulkDeleteCustomers() {
    if (!requireAdmin() || cusBulkBusy) return;
    var keys = getSelectedCustomerKeys();
    if (!keys.length) {
      setMsg('info', 'Vui lòng tick chọn ít nhất 1 khách hàng để xóa.');
      return;
    }
    var targets = keys.map(findCustomer).filter(Boolean);
    if (!window.confirm('Xóa ' + targets.length + ' khách hàng đã chọn khỏi danh bạ?')) return;

    cusBulkBusy = true;
    syncCustomerBulkBar([]);
    setMsg('info', 'Đang xóa ' + targets.length + ' khách hàng...', 0);

    var deleted = 0;
    var failed = [];
    var chain = Promise.resolve();
    targets.forEach(function (c) {
      chain = chain.then(function () {
        return deleteCustomerApi(c).then(function () {
          deleted++;
          delete cusSelectedMap[c.key];
          if (c.id) {
            savedCustomers = savedCustomers.filter(function (sc) { return String(sc.id) !== String(c.id); });
          }
        }).catch(function () {
          failed.push(c.name || c.id || c.key);
        });
      });
    });

    chain.finally(function () {
      cusBulkBusy = false;
      clearOrdersCache();
      loadOrders(true).then(function () {
        if (failed.length) {
          setMsg('error', 'Đã xóa ' + deleted + ' khách hàng. Lỗi tại: ' + failed.join(', '), 6000);
        } else {
          setMsg('success', 'Đã xóa ' + deleted + ' khách hàng.', 3500);
        }
      });
    });
  }

  function getCustomerRankMeta(customer) {
    var orderCount = parseInt((customer && customer.orderCount) || 0, 10) || 0;
    var spent = parseMoney((customer && customer.spent) || 0);
    if (orderCount >= 10 || spent >= 10000000) {
      return { key: 'vip', label: 'VIP', badgeClass: 'tkb-badge--vip', desc: '10+ đơn hoặc ≥ 10M₫' };
    }
    if (orderCount >= 5 || spent >= 5000000) {
      return { key: 'pro', label: 'Pro', badgeClass: 'tkb-badge--pro', desc: '5+ đơn hoặc ≥ 5M₫' };
    }
    if (orderCount > 1) {
      return { key: 'repeat', label: 'Quay lại', badgeClass: 'tkb-badge--repeat', desc: 'Từ 2 đơn trở lên' };
    }
    return { key: 'new', label: 'Mới', badgeClass: 'tkb-badge--new', desc: '0–1 đơn' };
  }

  function renderCustomerRankBadge(customer) {
    var meta = getCustomerRankMeta(customer);
    var extraStyle = meta.key === 'pro'
      ? ' style="background:#eef2ff;color:#4338ca;border:1px solid #a5b4fc;"'
      : '';
    return '<span class="tkb-badge ' + meta.badgeClass + '"' + extraStyle + ' title="' + esc(meta.desc) + '">' + esc(meta.label) + '</span>';
  }

  function renderCustomers() {
    if (!isAuthorized() || !elCusTbody) return;
    ensureCustomerActionsAndBulkBar();
    var q = elCusSearch ? elCusSearch.value.trim().toLowerCase() : '';
    var sort = elCusSort ? elCusSort.value : 'spent_desc';

    var list = allCustomers.filter(function (customer) {
      var text = [customer.name, customer.phone, customer.email, customer.province, customer.address, customer.uid, customer.userEmail].join(' ').toLowerCase();
      return !q || text.indexOf(q) !== -1;
    });

    list.sort(function (a, b) {
      if (sort === 'orders_desc') return b.orderCount - a.orderCount;
      if (sort === 'name_asc') return a.name.localeCompare(b.name, 'vi');
      return b.spent - a.spent;
    });

    elCusTbody.innerHTML = list.length
      ? list.map(function (customer) {
          var badge = renderCustomerRankBadge(customer);
          var checked = cusSelectedMap[customer.key] ? ' checked' : '';
          return '<tr>' +
            '<td style="text-align:center;"><input type="checkbox" data-cus-check="' + esc(customer.key) + '"' + checked + ' style="width:17px;height:17px;cursor:pointer;accent-color:#185c98;" /></td>' +
            '<td><button type="button" class="tkb-code-link" data-open-customer="' + esc(customer.key) + '">' + esc(customer.name) +
            '</button></td><td>' + esc([customer.phone, customer.email].filter(Boolean).join(' · ') || '--') +
            '</td><td>' + badge + '</td><td>' + customer.orderCount +
            '</td><td><span class="tkb-money">' + esc(money(customer.spent)) + '</span></td></tr>';
        }).join('')
      : '<tr><td colspan="6">Không có khách hàng phù hợp.</td></tr>';

    syncCustomerBulkBar(list);
  }

  /* =========================================
     DETAIL CONTROLS & SECTION SWITCH
  ========================================= */
  function syncOrderDetailControls(code, status) {
    var key = normalizeCode(code);
    var busy = Boolean(updatingOrderMap[key]);
    var normalized = normalizeStatus(status);
    if (elOdStatus) {
      elOdStatus.value = normalized;
      elOdStatus.dataset.st = normalized;
      elOdStatus.disabled = busy;
    }
    if (elOdSave) {
      elOdSave.disabled = busy;
      elOdSave.textContent = busy ? 'Đang lưu...' : 'Lưu trạng thái';
      styleDetailButton(elOdSave, { bg: '#185c98', color: '#ffffff', border: '#185c98', shadow: '0 2px 6px rgba(24,92,152,.22)' });
    }
    if (elOdEdit) {
      elOdEdit.disabled = busy;
      elOdEdit.textContent = isEditingOrderForm ? 'Đang sửa' : 'Sửa đơn';
    }
    if (elOdDelete) elOdDelete.disabled = busy;
  }

  function emitShowSection(section, navKey, updateHash, hashValue) {
    document.dispatchEvent(new CustomEvent('tkb:show-section', {
      detail: { section: section, navKey: navKey, updateHash: updateHash, hashValue: hashValue }
    }));
  }

  /* =========================================
     FORM ĐƠN HÀNG DUY NHẤT (XEM + SỬA CHUNG)
  ========================================= */
  function hideDuplicateDetailCards() {
    var section = byId('tkb-sec-order-detail');
    if (!section) return;
    var oldEditor = byId('tkb-od-inline-editor');
    if (oldEditor) oldEditor.style.setProperty('display', 'none', 'important');

    var anchors = [elOdTime, elOdTotal, elOdCustomer, elOdPhone, elOdEmail, elOdUid, elOdNote, elOdItems];
    anchors.forEach(function (el) {
      if (!el) return;
      var card = el.closest('.tkb-card, .tkb-detail-card, .tkb-info-card, .tkb-od-grid, .tkb-meta-grid, [class*="card"], [class*="grid"]');
      if (card && card !== section && !card.contains(unifiedFormEl)) {
        card.style.setProperty('display', 'none', 'important');
      } else {
        var box = el.parentElement;
        while (box && box !== section && box.children.length <= 2) {
          box = box.parentElement;
        }
        if (box && box !== section && !box.contains(unifiedFormEl)) {
          box.style.setProperty('display', 'none', 'important');
        }
      }
    });
  }

  function paintUnifiedStatusCards(selectedStatus) {
    if (!unifiedFormEl) return;
    var active = normalizeStatus(selectedStatus);
    unifiedFormEl.querySelectorAll('[data-em-status-card]').forEach(function (card) {
      var key = normalizeStatus(card.getAttribute('data-em-status-card'));
      var meta = STATUS_META[key] || STATUS_META.NEW;
      var checked = key === active;
      var input = card.querySelector('input[type="radio"]');
      var tick = card.querySelector('[data-em-tick]');
      if (input) input.checked = checked;
      card.style.background = checked ? meta.bg : '#ffffff';
      card.style.borderColor = checked ? meta.border : '#e2e8f0';
      card.style.boxShadow = checked ? '0 0 0 2px ' + meta.bg : 'none';
      if (tick) {
        tick.style.background = checked ? meta.color : '#ffffff';
        tick.style.borderColor = checked ? meta.color : '#cbd5e1';
        tick.style.color = checked ? '#ffffff' : 'transparent';
      }
    });
  }

  function getUnifiedStatus() {
    if (!unifiedFormEl) return 'NEW';
    var checked = unifiedFormEl.querySelector('input[name="tkb-od-status-radio"]:checked');
    return normalizeStatus(checked ? checked.value : 'NEW');
  }

  function setUnifiedFormEditable(editable) {
    isEditingOrderForm = Boolean(editable);
    if (!unifiedFormEl) return;
    unifiedFormEl.classList.toggle('is-editing', isEditingOrderForm);

    ['tkb-od-edit-name', 'tkb-od-edit-phone', 'tkb-od-edit-email', 'tkb-od-edit-note', 'tkb-od-edit-order-note', 'tkb-od-edit-ship', 'tkb-od-edit-discount'].forEach(function (id) {
      var inp = byId(id);
      if (inp) inp.readOnly = !isEditingOrderForm;
    });
    ['tkb-od-edit-province', 'tkb-od-edit-pay-method', 'tkb-od-edit-pay-status'].forEach(function (id) {
      var sel = byId(id);
      if (sel) sel.disabled = !isEditingOrderForm;
    });
    unifiedFormEl.querySelectorAll('input[name="tkb-od-status-radio"]').forEach(function (r) {
      r.disabled = !isEditingOrderForm;
    });
    unifiedFormEl.querySelectorAll('#tkb-od-edit-items input, #tkb-od-edit-items textarea').forEach(function (inp) {
      inp.readOnly = !isEditingOrderForm;
    });

    var modeBadge = byId('tkb-od-form-mode');
    if (modeBadge) {
      modeBadge.textContent = isEditingOrderForm ? 'Đang chỉnh sửa' : 'Chế độ xem';
      modeBadge.style.background = isEditingOrderForm ? '#dbeafe' : '#e2e8f0';
      modeBadge.style.color = isEditingOrderForm ? '#1d4ed8' : '#475569';
    }

    var editBtns = ['tkb-od-form-edit', 'tkb-od-form-edit-bottom'].map(byId).filter(Boolean);
    var cancelBtns = ['tkb-od-inline-cancel', 'tkb-od-inline-cancel-bottom'].map(byId).filter(Boolean);
    var saveBtns = ['tkb-od-inline-save', 'tkb-od-inline-save-bottom'].map(byId).filter(Boolean);

    editBtns.forEach(function (b) { b.style.display = isEditingOrderForm ? 'none' : 'inline-flex'; });
    cancelBtns.forEach(function (b) { b.style.display = isEditingOrderForm ? 'inline-flex' : 'none'; });
    saveBtns.forEach(function (b) { b.style.display = isEditingOrderForm ? 'inline-flex' : 'none'; });

    if (activeOrderCode) {
      var order = findOrder(activeOrderCode);
      if (order) syncOrderDetailControls(order.code, order.status);
    }
  }

  function ensureUnifiedOrderForm() {
    var existing = byId('tkb-od-unified-form');
    if (existing) { unifiedFormEl = existing; return existing; }

    var section = byId('tkb-sec-order-detail');
    if (!section) return null;

    var statusCardsHtml = STATUS_ORDER.map(function (key) {
      var meta = STATUS_META[key] || STATUS_META.NEW;
      return '<label data-em-status-card="' + key + '" style="position:relative;display:flex;align-items:center;gap:10px;padding:10px 12px;border:1.5px solid #e2e8f0;border-radius:10px;background:#fff;cursor:pointer;transition:all .15s ease;user-select:none;">' +
        '<input type="radio" name="tkb-od-status-radio" value="' + key + '" style="position:absolute;opacity:0;pointer-events:none;" />' +
        '<span data-em-tick="1" style="width:18px;height:18px;border-radius:5px;border:1.5px solid #cbd5e1;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">✓</span>' +
        '<span style="display:flex;flex-direction:column;line-height:1.25;min-width:0;">' +
          '<span style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#0f172a;"><i style="width:8px;height:8px;border-radius:999px;background:' + meta.color + ';display:inline-block;"></i>' + esc(meta.label) + '</span>' +
          '<span style="font-size:11.5px;color:#64748b;margin-top:2px;">' + esc(meta.desc) + '</span>' +
        '</span></label>';
    }).join('');

    var controlStyle = 'width:100%;min-width:0;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font-size:13.5px;color:#0f172a;font-family:' + PRINT_FONT_STACK + ';box-sizing:border-box;';

    var wrap = document.createElement('div');
    wrap.id = 'tkb-od-unified-form';
    wrap.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid #cbd5e1;padding-bottom:12px;">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<h3 style="margin:0;font-size:17px;font-weight:700;color:#0f172a;">Đơn hàng <span id="tkb-od-edit-code"></span></h3>' +
          '<span id="tkb-od-form-mode" style="padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700;background:#e2e8f0;color:#475569;">Chế độ xem</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span id="tkb-od-inline-msg" style="font-size:13px;font-weight:700;"></span>' +
          '<button type="button" id="tkb-od-form-edit" style="padding:8px 15px;border:1.5px solid #d97706;background:#f59e0b;color:#fff;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;">Sửa đơn</button>' +
          '<button type="button" id="tkb-od-inline-cancel" style="display:none;padding:8px 14px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;">Hủy sửa</button>' +
          '<button type="button" id="tkb-od-inline-save" style="display:none;padding:8px 18px;border:0;background:#185c98;color:#fff;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 3px 10px rgba(24,92,152,.22);">Lưu đơn</button>' +
        '</div>' +
      '</div>' +

      '<div class="tkb-em-meta-bar">' +
        '<span><strong>Thời gian:</strong> <span id="tkb-od-meta-time">--</span></span>' +
        '<span><strong>Tài khoản / UID:</strong> <span id="tkb-od-meta-uid">--</span></span>' +
      '</div>' +

      '<section style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;">' +
        '<div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#185c98;margin-bottom:10px;">1. Tình trạng đơn hàng</div>' +
        '<div class="tkb-em-status-grid" id="tkb-od-status-grid">' + statusCardsHtml + '</div>' +
      '</section>' +

      '<section style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;">' +
        '<div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#185c98;margin-bottom:10px;">2. Thông tin khách hàng & Thanh toán</div>' +
        '<div class="tkb-em-cus-grid">' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Tên khách hàng *<input id="tkb-od-edit-name" type="text" style="' + controlStyle + '" /></label>' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Số điện thoại *<input id="tkb-od-edit-phone" type="text" style="' + controlStyle + '" /></label>' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Email liên hệ<input id="tkb-od-edit-email" type="email" style="' + controlStyle + '" /></label>' +
        '</div>' +
        '<div class="tkb-em-pay-grid">' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Hình thức TT<select id="tkb-od-edit-pay-method"><option value="COD">COD</option><option value="BANK">Chuyển khoản</option><option value="MOMO">MoMo</option></select></label>' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Trạng thái TT<select id="tkb-od-edit-pay-status"><option value="UNPAID">Chưa thu</option><option value="PAID">Đã thu</option></select></label>' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Phí ship (₫)<input id="tkb-od-edit-ship" type="number" min="0" step="1000" value="0" style="' + controlStyle + '" /></label>' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Giảm giá (₫)<input id="tkb-od-edit-discount" type="number" min="0" step="1000" value="0" style="' + controlStyle + '" /></label>' +
        '</div>' +
        '<div class="tkb-em-addr-grid">' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Tỉnh / Thành phố<select id="tkb-od-edit-province">' + buildProvinceOptionsHtml('') + '</select></label>' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Địa chỉ chi tiết (số nhà, đường, phường/xã)<textarea id="tkb-od-edit-note" rows="2" style="' + controlStyle + 'resize:vertical;"></textarea></label>' +
        '</div>' +
        '<div class="tkb-em-note-grid">' +
          '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Ghi chú đơn hàng<textarea id="tkb-od-edit-order-note" rows="2" placeholder="Ghi chú giao hàng, yêu cầu đặc biệt..." style="' + controlStyle + 'resize:vertical;"></textarea></label>' +
        '</div>' +
      '</section>' +

      '<section style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap;">' +
          '<div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#185c98;">3. Sản phẩm / Dịch vụ</div>' +
          '<button type="button" data-em-edit-only="1" id="tkb-od-edit-add-item" style="padding:7px 14px;border:1px solid #2563eb;background:#eff6ff;color:#1d4ed8;border-radius:8px;font-size:12.5px;font-weight:700;cursor:pointer;">+ Thêm sản phẩm</button>' +
        '</div>' +
        '<div id="tkb-od-edit-items" style="display:flex;flex-direction:column;gap:8px;"></div>' +
      '</section>' +

      '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding-top:4px;">' +
        '<div style="display:flex;align-items:baseline;gap:10px;font-variant-numeric:tabular-nums;">' +
          '<span style="font-size:13.5px;color:#475569;font-weight:700;">Tổng cộng:</span>' +
          '<strong id="tkb-od-edit-total" style="color:#185c98;font-size:20px;font-weight:700;">0₫</strong>' +
          '<span id="tkb-od-edit-qty-summary" style="font-size:12.5px;color:#64748b;"></span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<button type="button" id="tkb-od-form-edit-bottom" style="padding:9px 18px;border:1.5px solid #d97706;background:#f59e0b;color:#fff;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;">Sửa đơn</button>' +
          '<button type="button" id="tkb-od-inline-cancel-bottom" style="display:none;padding:9px 16px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;">Hủy sửa</button>' +
          '<button type="button" id="tkb-od-inline-save-bottom" style="display:none;padding:9px 22px;border:0;background:#185c98;color:#fff;border-radius:9px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 12px rgba(24,92,152,.22);">Lưu đơn</button>' +
        '</div>' +
      '</div>';

    section.appendChild(wrap);
    unifiedFormEl = wrap;

    var detailNav = document.createElement('div');
    detailNav.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px;';
    var backButton = document.createElement('button');
    backButton.type = 'button';
    backButton.textContent = '← Quay lại danh sách';
    styleDetailButton(backButton, { bg: '#f8fafc', color: '#334155', border: '#cbd5e1' });
    backButton.addEventListener('click', function () {
      if (isEditingOrderForm && !window.confirm('Bạn muốn thoát và bỏ các thay đổi chưa lưu?')) return;
      isEditingOrderForm = false;
      syncOrdersHash();
      emitShowSection('orders', 'orders', true, 'orders');
    });
    var printButton = document.createElement('button');
    printButton.type = 'button';
    printButton.textContent = 'In đơn hàng';
    styleDetailButton(printButton, { bg: '#ecfeff', color: '#0e7490', border: '#67e8f9' });
    printButton.addEventListener('click', function () {
      if (isEditingOrderForm && !window.confirm('In dữ liệu đã lưu? Các thay đổi chưa lưu sẽ không có trên bản in.')) return;
      openPrintOrderModal(activeOrderCode);
    });
    detailNav.appendChild(backButton);
    detailNav.appendChild(printButton);
    wrap.insertBefore(detailNav, wrap.firstChild);

    hideDuplicateDetailCards();

    wrap.querySelector('#tkb-od-status-grid').addEventListener('change', function (event) {
      if (!isEditingOrderForm) return;
      var radio = event.target.closest('input[name="tkb-od-status-radio"]');
      if (radio) paintUnifiedStatusCards(radio.value);
    });
    wrap.querySelector('#tkb-od-edit-add-item').addEventListener('click', function () {
      if (!isEditingOrderForm) return;
      appendUnifiedItemRow({ id: '', title: '', url: '', image: '', price: 0, quantity: 1 });
      recalcUnifiedTotal();
    });
    wrap.querySelector('#tkb-od-edit-items').addEventListener('input', recalcUnifiedTotal);
    wrap.querySelector('#tkb-od-edit-ship').addEventListener('input', recalcUnifiedTotal);
    wrap.querySelector('#tkb-od-edit-discount').addEventListener('input', recalcUnifiedTotal);
    wrap.querySelector('#tkb-od-edit-items').addEventListener('click', function (event) {
      if (!isEditingOrderForm) return;
      var removeButton = event.target.closest('[data-em-remove]');
      if (!removeButton) return;
      var row = removeButton.closest('.tkb-em-item-row');
      if (row) row.remove();
      recalcUnifiedTotal();
    });
    wrap.querySelector('#tkb-od-form-edit').addEventListener('click', function () { setUnifiedFormEditable(true); });
    wrap.querySelector('#tkb-od-form-edit-bottom').addEventListener('click', function () { setUnifiedFormEditable(true); });
    function handleUnifiedCancel() {
      if (isCreatingOrderForm) {
        isCreatingOrderForm = false;
        isEditingOrderForm = false;
        syncOrdersHash();
        emitShowSection('orders', 'orders', true, 'orders');
        return;
      }
      var ord = findOrder(activeOrderCode);
      if (ord) populateUnifiedForm(ord, false);
    }
    wrap.querySelector('#tkb-od-inline-cancel').addEventListener('click', handleUnifiedCancel);
    wrap.querySelector('#tkb-od-inline-cancel-bottom').addEventListener('click', handleUnifiedCancel);
    function handleUnifiedSave() {
      if (isCreatingOrderForm || (unifiedFormEl && unifiedFormEl.dataset.mode === 'create')) {
        submitCreateUnifiedOrder();
      } else {
        submitUnifiedOrder();
      }
    }
    wrap.querySelector('#tkb-od-inline-save').addEventListener('click', handleUnifiedSave);
    wrap.querySelector('#tkb-od-inline-save-bottom').addEventListener('click', handleUnifiedSave);

    return wrap;
  }

  function appendUnifiedItemRow(item) {
    var box = byId('tkb-od-edit-items');
    if (!box) return;
    var qty = parseInt(item.quantity || item.qty || 1, 10) || 1;
    var price = parseMoney(item.price) || 0;
    var row = document.createElement('div');
    row.className = 'tkb-em-item-row';
    row.dataset.id = item.id || '';
    row.dataset.image = item.image || '';
    var inputStyle = 'width:100%;min-width:0;height:38px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:7px;font-size:13.5px;color:#0f172a;box-sizing:border-box;margin:0;';
    var titleStyle = 'width:100%;min-width:0;min-height:38px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:7px;font-size:13.5px;color:#0f172a;box-sizing:border-box;margin:0;line-height:1.4;resize:none;overflow:hidden;font-family:inherit;white-space:pre-wrap;word-break:break-word;';
    row.innerHTML =
      '<label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#64748b;min-width:0;margin:0;">Tên sản phẩm<textarea data-f="title" rows="1" style="' + titleStyle + '">' + esc(item.title || item.name || '') + '</textarea></label>' +
      '<label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#64748b;min-width:0;margin:0;">Đơn giá<input data-f="price" type="number" min="0" step="1000" value="' + price + '" style="' + inputStyle + '" /></label>' +
      '<label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#64748b;min-width:0;margin:0;">SL<input data-f="quantity" type="number" min="1" step="1" value="' + qty + '" style="' + inputStyle + '" /></label>' +
      '<label style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#64748b;min-width:0;margin:0;">Link SP<input data-f="url" type="text" value="' + esc(item.url || item.link || '') + '" style="' + inputStyle + '" /></label>' +
      '<div style="display:flex;flex-direction:column;gap:4px;font-size:11.5px;font-weight:700;color:#64748b;min-width:0;margin:0;">Thành tiền<div data-em-line-total="1" style="' + inputStyle + 'display:flex;align-items:center;justify-content:flex-end;background:#f8fafc;border-color:#e2e8f0;color:#185c98;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;">' + esc(money(price * qty)) + '</div></div>' +
      '<button type="button" data-em-remove="1" data-em-edit-only="1" title="Xóa dòng" style="display:inline-flex;align-items:center;justify-content:center;height:38px;width:28px;align-self:end;justify-self:center;border:0;background:transparent;color:#dc2626;font-size:16px;font-weight:700;line-height:1;padding:0;margin:0;cursor:pointer;">✕</button>';
    box.appendChild(row);
    var titleEl = row.querySelector('textarea[data-f="title"]');
    if (titleEl) {
      var fitTitle = function () { titleEl.style.height = 'auto'; titleEl.style.height = Math.max(38, titleEl.scrollHeight) + 'px'; };
      titleEl.addEventListener('input', fitTitle);
      setTimeout(fitTitle, 0);
    }
  }

  function collectUnifiedItems() {
    var box = byId('tkb-od-edit-items');
    if (!box) return [];
    var list = [];
    box.querySelectorAll('.tkb-em-item-row').forEach(function (row) {
      var title = ((row.querySelector('[data-f="title"]') || {}).value || '').trim();
      var price = Math.max(0, parseMoney((row.querySelector('[data-f="price"]') || {}).value));
      var qtyRaw = parseInt((row.querySelector('[data-f="quantity"]') || {}).value, 10) || 0;
      var url = ((row.querySelector('[data-f="url"]') || {}).value || '').trim();
      var lt = row.querySelector('[data-em-line-total]');
      if (lt) lt.textContent = money(price * Math.max(1, qtyRaw));
      if (!title && qtyRaw <= 0) return;
      var qty = Math.max(1, qtyRaw);
      list.push({ id: row.dataset.id || '', title: title || 'Sản phẩm', name: title || 'Sản phẩm', url: url, image: row.dataset.image || '', price: price, quantity: qty, qty: qty, lineTotal: price * qty });
    });
    return list;
  }

  function recalcUnifiedTotal() {
    var items = collectUnifiedItems();
    var subtotal = items.reduce(function (sum, item) { return sum + item.lineTotal; }, 0);
    var ship = Math.max(0, parseMoney((byId('tkb-od-edit-ship') || {}).value));
    var discount = Math.max(0, parseMoney((byId('tkb-od-edit-discount') || {}).value));
    var total = Math.max(0, subtotal + ship - discount);
    var totalQty = items.reduce(function (sum, item) { return sum + item.quantity; }, 0);
    setTextClean(byId('tkb-od-edit-total'), money(total));
    setTextClean(byId('tkb-od-edit-qty-summary'), items.length ? '(' + items.length + ' dòng · ' + totalQty + ' SL)' : '');
    return { subtotal: subtotal, ship: ship, discount: discount, total: total, totalQty: totalQty };
  }

  function populateUnifiedForm(order, editable) {
    var wrap = ensureUnifiedOrderForm();
    if (!wrap || !order) return;

    isCreatingOrderForm = false;
    wrap.dataset.mode = 'detail';
    var pickBox = byId('tkb-od-create-customer-picker');
    if (pickBox) pickBox.style.display = 'none';
    wrap.dataset.code = order.code;
    setTextClean(byId('tkb-od-edit-code'), order.code);
    setTextClean(byId('tkb-od-meta-time'), fmtDate(order.createdAt) || '--');
    setTextClean(byId('tkb-od-meta-uid'), [order.uid, order.userEmail].filter(Boolean).join(' · ') || '--');

    var loc = extractOrderNoteAndAddress(order);
    if (!order._hasOwnOrderLoc && !loc.province && !loc.address) {
      var matchedCus = findMatchingSavedCustomer(order) || findCustomer(getOrderCustomerKey(order));
      if (matchedCus) {
        var cusSplit = splitProvinceAndAddress(matchedCus.province || matchedCus.city || '', matchedCus.address || '');
        if (cusSplit.province) loc.province = tkbResolveProvince34(cusSplit.province);
        if (cusSplit.address) loc.address = cusSplit.address;
      }
    }
    byId('tkb-od-edit-name').value = decodeEntities(order.customerName || '');
    byId('tkb-od-edit-phone').value = formatPhone(order.phone || '');
    byId('tkb-od-edit-email').value = decodeEntities(order.email || '');
    var provSel = byId('tkb-od-edit-province');
    if (provSel) provSel.innerHTML = buildProvinceOptionsHtml(loc.province);
    byId('tkb-od-edit-note').value = loc.address;
    var ordNoteEl = byId('tkb-od-edit-order-note');
    if (ordNoteEl) ordNoteEl.value = loc.orderNote;
    byId('tkb-od-edit-pay-method').value = order.paymentMethod || 'COD';
    byId('tkb-od-edit-pay-status').value = order.paymentStatus || 'UNPAID';
    byId('tkb-od-edit-ship').value = parseMoney(order.shippingFee || 0);
    byId('tkb-od-edit-discount').value = parseMoney(order.discount || 0);
    paintUnifiedStatusCards(order.status);

    var msgEl = byId('tkb-od-inline-msg');
    if (msgEl) { msgEl.style.color = ''; setTextClean(msgEl, ''); }

    ['tkb-od-inline-save', 'tkb-od-inline-save-bottom'].forEach(function (id) {
      var btn = byId(id);
      if (btn) { btn.disabled = false; btn.textContent = 'Lưu đơn'; }
    });

    var box = byId('tkb-od-edit-items');
    box.innerHTML = '';
    var items = Array.isArray(order.items) && order.items.length
      ? order.items
      : [{ id: '', title: decodeEntities(order.itemsText || 'Sản phẩm'), url: '', image: '', price: parseMoney(order.total), quantity: 1 }];
    items.forEach(appendUnifiedItemRow);
    recalcUnifiedTotal();

    setUnifiedFormEditable(Boolean(editable));
  }

  function renderOrderDetail(code, updateHash, openEditInline) {
    if (!requireAdmin()) return;
    var order = findOrder(code);
    if (!order) {
      setMsg('error', 'Không tìm thấy đơn hàng ' + code + '.');
      syncOrdersHash();
      emitShowSection('orders', 'orders', false, 'orders');
      return;
    }
    var prevCode = normalizeCode(activeOrderCode);
    activeOrderCode = order.code;
    var editable = prevCode === normalizeCode(order.code) ? (openEditInline != null ? Boolean(openEditInline) : isEditingOrderForm) : Boolean(openEditInline);

    setTextClean(elOdCode, order.code);
    syncOrderDetailControls(order.code, order.status);
    if (elOdPrint) elOdPrint.title = 'Xem trước và in đơn hàng ' + order.code;

    populateUnifiedForm(order, editable);

    emitShowSection('order-detail', 'orders', updateHash !== false, 'order?code=' + encodeURIComponent(order.code));

    if (openEditInline && unifiedFormEl) {
      try { unifiedFormEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
    }
  }

  var isCreatingOrderForm = false;

  function openCreateOrderForm() {
    if (!requireAdmin()) return;
    var wrap = ensureUnifiedOrderForm();
    if (!wrap) return;

    isCreatingOrderForm = true;
    activeOrderCode = '';
    wrap.dataset.code = '';
    wrap.dataset.mode = 'create';

    var draftCode = 'DH' + new Date().toISOString().replace(/[-:T.Z]/g, '').slice(2, 12);
    setTextClean(byId('tkb-od-code'), 'Tạo đơn mới');
    setTextClean(byId('tkb-od-edit-code'), '(Thủ công · ' + draftCode + ')');
    setTextClean(byId('tkb-od-meta-time'), fmtDate(new Date().toISOString()) || 'Ngay bây giờ');
    setTextClean(byId('tkb-od-meta-uid'), 'Tạo thủ công bởi Admin');

    var pickerPool = [];
    (function () {
      var seen = Object.create(null);
      function pushCus(c, isSaved) {
        if (!c) return;
        var ph = formatPhone(c.phone || '');
        var em = String(c.email || '').trim().toLowerCase();
        var nm = String(c.name || '').trim().toLowerCase();
        var dedupKey = c.id ? ('id:' + c.id) : (ph ? ('ph:' + ph) : (em ? ('em:' + em) : ('nm:' + nm)));
        if (!dedupKey || seen[dedupKey]) return;
        seen[dedupKey] = true;
        pickerPool.push({
          id: c.id || '',
          _pickKey: c.id || dedupKey,
          name: c.name || 'Khách lẻ',
          phone: ph,
          email: c.email || '',
          province: c.province || '',
          address: c.address || '',
          note: c.note || '',
          isSaved: Boolean(isSaved)
        });
      }
      (savedCustomers || []).forEach(function (c) { pushCus(c, true); });
      (allCustomers || []).forEach(function (c) { pushCus(c, false); });
    })();

    var pickBox = byId('tkb-od-create-customer-picker');
    if (!pickBox) {
      var cusSection = wrap.querySelector('section:nth-of-type(2)');
      if (cusSection) {
        pickBox = document.createElement('div');
        pickBox.id = 'tkb-od-create-customer-picker';
        pickBox.style.cssText = 'display:grid;grid-template-columns:auto minmax(140px,180px) 118px minmax(190px,1fr);align-items:center;gap:8px;margin-bottom:10px;padding:7px 10px;border-radius:8px;background:#f8fafc;border:1px dashed #cbd5e1;';
        pickBox.innerHTML =
          '<span style="font-size:12px;font-weight:700;color:#334155;white-space:nowrap;">Khách cũ:</span>' +
          '<input id="tkb-od-pick-customer-search" type="search" placeholder="Lọc tên / SĐT / email..." style="width:100%;height:34px;border:1px solid #cbd5e1;border-radius:7px;padding:0 9px;background:#fff;font-size:12.5px;box-sizing:border-box;" />' +
          '<select id="tkb-od-pick-customer-sort" style="width:100%;height:34px;border:1px solid #cbd5e1;border-radius:7px;padding:0 6px;background:#fff;font-size:12px;box-sizing:border-box;">' +
            '<option value="name_asc">A → Z</option>' +
            '<option value="name_desc">Z → A</option>' +
            '<option value="recent">Mới lưu</option>' +
          '</select>' +
          '<select id="tkb-od-pick-customer" style="width:100%;height:34px;border:1px solid #cbd5e1;border-radius:7px;padding:0 9px;background:#fff;font-size:12.5px;box-sizing:border-box;"></select>';
        var grid = cusSection.querySelector('.tkb-em-cus-grid');
        if (grid) cusSection.insertBefore(pickBox, grid);

        var searchInp = pickBox.querySelector('#tkb-od-pick-customer-search');
        var sortSel = pickBox.querySelector('#tkb-od-pick-customer-sort');
        var sel = pickBox.querySelector('#tkb-od-pick-customer');

        pickBox.style.position = 'relative';
        var suggestBox = pickBox.querySelector('#tkb-od-customer-suggest');
        if (!suggestBox) {
          suggestBox = document.createElement('div');
          suggestBox.id = 'tkb-od-customer-suggest';
          suggestBox.style.cssText =
            'display:none;position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:60;' +
            'max-height:260px;overflow-y:auto;background:#fff;border:1.5px solid #2563eb;' +
            'border-radius:10px;box-shadow:0 12px 28px rgba(15,23,42,.18);padding:4px;';
          pickBox.appendChild(suggestBox);
        }

        var activeSuggestIdx = -1;
        var currentSuggestMatches = [];

        function applyPickedCustomer(found) {
          if (!found) return;
          if (sel) sel.value = String(found._pickKey);
          byId('tkb-od-edit-name').value = decodeEntities(found.name || '');
          byId('tkb-od-edit-phone').value = formatPhone(found.phone || '');
          byId('tkb-od-edit-email').value = decodeEntities(found.email || '');
          var splitAddr = splitProvinceAndAddress(found.province || '', found.address || '');
          var provSel = byId('tkb-od-edit-province');
          if (provSel) provSel.innerHTML = buildProvinceOptionsHtml(splitAddr.province);
          byId('tkb-od-edit-note').value = splitAddr.address;
          hideCustomerSuggest();
        }

        function hideCustomerSuggest() {
          activeSuggestIdx = -1;
          currentSuggestMatches = [];
          if (suggestBox) {
            suggestBox.style.display = 'none';
            suggestBox.innerHTML = '';
          }
        }

        function renderCustomerSuggest(matches, rawQuery) {
          if (!suggestBox) return;
          var q = String(rawQuery || '').trim();
          var digits = q.replace(/\D/g, '');
          var shouldShow = q.length >= 3 || digits.length >= 3;
          if (!shouldShow) {
            hideCustomerSuggest();
            return;
          }
          currentSuggestMatches = matches.slice(0, 12);
          activeSuggestIdx = currentSuggestMatches.length ? 0 : -1;

          if (!currentSuggestMatches.length) {
            suggestBox.innerHTML = '<div style="padding:10px 12px;font-size:12.5px;color:#64748b;">Không tìm thấy khách hàng khớp "' + esc(q) + '".</div>';
            suggestBox.style.display = 'block';
            return;
          }

          suggestBox.innerHTML = currentSuggestMatches.map(function (c, idx) {
            var tag = c.isSaved ? 'Danh bạ' : 'Đơn cũ';
            var sub = [formatPhone(c.phone), c.email].filter(Boolean).join(' · ') || 'Không có SĐT';
            var activeBg = idx === activeSuggestIdx ? 'background:#eff6ff;border-color:#93c5fd;' : 'background:#fff;border-color:transparent;';
            return '<button type="button" data-suggest-idx="' + idx + '" style="' + activeBg + 'display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;padding:8px 10px;border:1px solid transparent;border-radius:8px;cursor:pointer;">' +
              '<span style="display:flex;flex-direction:column;min-width:0;">' +
                '<strong style="font-size:13px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(c.name || 'Khách lẻ') + '</strong>' +
                '<span style="font-size:11.5px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(sub) + '</span>' +
              '</span>' +
              '<span style="flex-shrink:0;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:' + (c.isSaved ? '#dbeafe;color:#1d4ed8' : '#f1f5f9;color:#475569') + ';">' + tag + '</span>' +
            '</button>';
          }).join('');
          suggestBox.style.display = 'block';
        }

        function rebuildCustomerPickerOptions() {
          if (!sel) return;
          var pool = pickBox._pool || pickerPool;
          var currentVal = sel.value;
          var rawQ = (searchInp && searchInp.value || '').trim();
          var q = rawQ.toLowerCase();
          var qDigits = rawQ.replace(/\D/g, '');
          var mode = sortSel ? sortSel.value : 'name_asc';

          var matches = pool.slice().filter(function (c) {
            if (!q) return true;
            var hay = [c.name, c.phone, c.email, c.id].join(' ').toLowerCase();
            var phoneDigits = String(c.phone || '').replace(/\D/g, '');
            var textHit = hay.indexOf(q) !== -1;
            var digitHit = qDigits.length >= 1 && phoneDigits.indexOf(qDigits) !== -1;
            return textHit || digitHit;
          });

          matches.sort(function (a, b) {
            if (mode === 'name_desc') return String(b.name || '').localeCompare(String(a.name || ''), 'vi');
            if (mode === 'recent') return String(b._pickKey || '').localeCompare(String(a._pickKey || ''));
            return String(a.name || '').localeCompare(String(b.name || ''), 'vi');
          });

          var list = matches.slice();
          if (currentVal && !list.some(function (c) { return String(c._pickKey) === String(currentVal); })) {
            var selectedObj = pool.find(function (c) { return String(c._pickKey) === String(currentVal); });
            if (selectedObj) list.unshift(selectedObj);
          }

          sel.innerHTML = '<option value="">-- Khách mới (nhập bên dưới) hoặc chọn khách cũ (' + matches.length + ') --</option>' +
            list.map(function (c) {
              var tag = c.isSaved ? '' : ' [từ đơn cũ]';
              return '<option value="' + esc(c._pickKey) + '">' + esc((c.name || '') + (c.phone ? ' · ' + c.phone : '') + tag) + '</option>';
            }).join('');
          if (currentVal) sel.value = currentVal;

          renderCustomerSuggest(matches, rawQ);
        }

        if (searchInp) {
          searchInp.addEventListener('input', rebuildCustomerPickerOptions);
          searchInp.addEventListener('focus', function () {
            var rawQ = (searchInp.value || '').trim();
            if (rawQ.length >= 3 || rawQ.replace(/\D/g, '').length >= 3) rebuildCustomerPickerOptions();
          });
          searchInp.addEventListener('keydown', function (e) {
            if (!suggestBox || suggestBox.style.display === 'none' || !currentSuggestMatches.length) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              activeSuggestIdx = (activeSuggestIdx + 1) % currentSuggestMatches.length;
              renderCustomerSuggest(currentSuggestMatches, searchInp.value);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              activeSuggestIdx = (activeSuggestIdx - 1 + currentSuggestMatches.length) % currentSuggestMatches.length;
              renderCustomerSuggest(currentSuggestMatches, searchInp.value);
            } else if (e.key === 'Enter' && activeSuggestIdx >= 0) {
              e.preventDefault();
              applyPickedCustomer(currentSuggestMatches[activeSuggestIdx]);
            } else if (e.key === 'Escape') {
              hideCustomerSuggest();
            }
          });
        }
        suggestBox.addEventListener('mousedown', function (e) {
          var btn = e.target.closest('[data-suggest-idx]');
          if (!btn) return;
          e.preventDefault();
          var idx = parseInt(btn.getAttribute('data-suggest-idx'), 10);
          if (currentSuggestMatches[idx]) applyPickedCustomer(currentSuggestMatches[idx]);
        });
        document.addEventListener('click', function (e) {
          if (!pickBox.contains(e.target)) hideCustomerSuggest();
        });
        if (sortSel) sortSel.addEventListener('change', rebuildCustomerPickerOptions);
        if (sel) {
          sel.addEventListener('change', function () {
            var pool = pickBox._pool || pickerPool;
            var found = pool.find(function (c) { return String(c._pickKey) === String(sel.value); });
            if (found) applyPickedCustomer(found);
          });
        }
        pickBox._rebuild = rebuildCustomerPickerOptions;
        pickBox._hideSuggest = hideCustomerSuggest;
      }
    }
    if (pickBox) {
      pickBox._pool = pickerPool;
      pickBox.style.display = 'grid';
      if (typeof pickBox._hideSuggest === 'function') pickBox._hideSuggest();
      if (typeof pickBox._rebuild === 'function') pickBox._rebuild();
    }

    byId('tkb-od-edit-name').value = '';
    byId('tkb-od-edit-phone').value = '';
    byId('tkb-od-edit-email').value = '';
    var provSel = byId('tkb-od-edit-province');
    if (provSel) provSel.innerHTML = buildProvinceOptionsHtml('');
    byId('tkb-od-edit-note').value = '';
    var ordNoteEl = byId('tkb-od-edit-order-note');
    if (ordNoteEl) ordNoteEl.value = '';
    byId('tkb-od-edit-pay-method').value = 'COD';
    byId('tkb-od-edit-pay-status').value = 'UNPAID';
    byId('tkb-od-edit-ship').value = 0;
    byId('tkb-od-edit-discount').value = 0;
    paintUnifiedStatusCards('NEW');

    var msgEl = byId('tkb-od-inline-msg');
    if (msgEl) { msgEl.style.color = ''; setTextClean(msgEl, ''); }

    var box = byId('tkb-od-edit-items');
    box.innerHTML = '';
    appendUnifiedItemRow({ id: '', title: '', url: '', image: '', price: 0, quantity: 1 });
    recalcUnifiedTotal();

    setUnifiedFormEditable(true);
    ['tkb-od-form-edit', 'tkb-od-form-edit-bottom'].forEach(function (id) {
      var b = byId(id);
      if (b) b.style.display = 'none';
    });
    ['tkb-od-inline-save', 'tkb-od-inline-save-bottom'].forEach(function (id) {
      var b = byId(id);
      if (b) { b.style.display = 'inline-flex'; b.disabled = false; b.textContent = 'Tạo đơn'; }
    });
    ['tkb-od-inline-cancel', 'tkb-od-inline-cancel-bottom'].forEach(function (id) {
      var b = byId(id);
      if (b) { b.style.display = 'inline-flex'; b.textContent = 'Hủy tạo'; }
    });

    emitShowSection('order-detail', 'orders', false, 'orders');
    try { wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }

  function submitCreateUnifiedOrder() {
    if (!requireAdmin() || !unifiedFormEl) return;
    var customerName = (byId('tkb-od-edit-name') || {}).value.trim();
    var phone = (byId('tkb-od-edit-phone') || {}).value.trim();
    var email = (byId('tkb-od-edit-email') || {}).value.trim();
    var province = ((byId('tkb-od-edit-province') || {}).value || '').trim();
    var address = (byId('tkb-od-edit-note') || {}).value.trim();
    var orderNote = ((byId('tkb-od-edit-order-note') || {}).value || '').trim();
    var fullAddress = combineFullAddress(province, address);
    var paymentMethod = (byId('tkb-od-edit-pay-method') || {}).value || 'COD';
    var paymentStatus = (byId('tkb-od-edit-pay-status') || {}).value || 'UNPAID';
    var status = getUnifiedStatus();
    var items = collectUnifiedItems();
    var calc = recalcUnifiedTotal();
    var msgEl = byId('tkb-od-inline-msg');
    var saveBtns = ['tkb-od-inline-save', 'tkb-od-inline-save-bottom'].map(byId).filter(Boolean);
    var pickSel = byId('tkb-od-pick-customer');
    var rawPickedKey = pickSel ? pickSel.value : '';
    var pickedObj = (byId('tkb-od-create-customer-picker') && byId('tkb-od-create-customer-picker')._pool || []).find(function (c) { return String(c._pickKey) === String(rawPickedKey); });
    var customerId = (pickedObj && pickedObj.id) ? pickedObj.id : '';

    if (!customerName || !phone) {
      if (msgEl) { msgEl.style.color = '#b91c1c'; setTextClean(msgEl, 'Vui lòng nhập tên và số điện thoại.'); }
      return;
    }
    if (!items.length || items.some(function (p) { return !p.title || p.price < 0 || p.quantity < 1; })) {
      if (msgEl) { msgEl.style.color = '#b91c1c'; setTextClean(msgEl, 'Kiểm tra tên, giá và số lượng sản phẩm.'); }
      return;
    }

    saveBtns.forEach(function (btn) { btn.disabled = true; btn.textContent = 'Đang tạo...'; });
    if (msgEl) { msgEl.style.color = '#1d4ed8'; setTextClean(msgEl, 'Đang tạo đơn hàng...'); }

    var customerPromise = customerId
      ? Promise.resolve(customerId)
      : callOrderApi({
          action: 'saveCustomer',
          customer: {
            name: customerName,
            phone: phone,
            email: email,
            province: province,
            address: fullAddress
          }
        }).then(function (cusRes) {
          var createdId = (cusRes && (cusRes.customerId || cusRes.id || (cusRes.customer && cusRes.customer.id))) || '';
          if (!createdId) {
            throw new Error('Không tạo được hồ sơ khách hàng mới.');
          }
          return loadSavedCustomers().then(function () {
            var sel = byId('tkb-od-pick-customer');
            if (sel) sel.value = createdId;
            return createdId;
          });
        });

    customerPromise.then(function (resolvedCustomerId) {
      var payload = {
        action: 'createManualOrder',
        order: {
          customerId: resolvedCustomerId,
          customerName: customerName,
          phone: phone,
          email: email,
          province: province,
          address: fullAddress,
          orderNote: orderNote,
          note: orderNote,
          paymentMethod: paymentMethod,
          paymentStatus: paymentStatus,
          shippingFee: calc.ship,
          discount: calc.discount,
          status: status,
          subtotal: calc.subtotal,
          total: calc.total,
          totalQuantity: calc.totalQty,
          items: items,
          customer: { id: resolvedCustomerId, name: customerName, phone: phone, email: email, province: province, address: fullAddress }
        }
      };
      return callOrderApi(payload);
    }).then(function (res) {
      if (!isAuthorized()) return;
      saveBtns.forEach(function (btn) { btn.disabled = false; btn.textContent = 'Tạo đơn'; });
      isCreatingOrderForm = false;
      isEditingOrderForm = false;
      var createdCode = (res && (res.code || res.orderCode)) || '';
      setMsg('success', 'Đã tạo đơn hàng ' + (createdCode || 'thủ công') + '.', 3500);
      clearOrdersCache();
      return loadOrders(true).then(function () {
        if (createdCode && findOrder(createdCode)) {
          renderOrderDetail(createdCode, true, false);
        } else {
          syncOrdersHash();
          emitShowSection('orders', 'orders', true, 'orders');
        }
      });
    }).catch(function (err) {
      saveBtns.forEach(function (btn) { btn.disabled = false; btn.textContent = 'Tạo đơn'; });
      if (msgEl) { msgEl.style.color = '#b91c1c'; setTextClean(msgEl, 'Lỗi: ' + (err.message || 'Không thể tạo đơn.')); }
      setMsg('error', 'Không thể tạo đơn: ' + (err.message || 'Lỗi không xác định'), 6000);
    });
  }

  function submitUnifiedOrder() {
    if (!requireAdmin() || !unifiedFormEl) return;
    var key = normalizeCode(unifiedFormEl.dataset.code || activeOrderCode || '');
    var targetOrder = findOrder(key);
    if (!targetOrder || updatingOrderMap[key]) return;

    var customerName = (byId('tkb-od-edit-name') || {}).value.trim();
    var phone = (byId('tkb-od-edit-phone') || {}).value.trim();
    var email = (byId('tkb-od-edit-email') || {}).value.trim();
    var province = ((byId('tkb-od-edit-province') || {}).value || '').trim();
    var address = (byId('tkb-od-edit-note') || {}).value.trim();
    var orderNote = ((byId('tkb-od-edit-order-note') || {}).value || '').trim();
    var fullAddress = combineFullAddress(province, address);
    var paymentMethod = (byId('tkb-od-edit-pay-method') || {}).value || 'COD';
    var paymentStatus = (byId('tkb-od-edit-pay-status') || {}).value || 'UNPAID';
    var status = getUnifiedStatus();
    var items = collectUnifiedItems();
    var calc = recalcUnifiedTotal();
    var msgEl = byId('tkb-od-inline-msg');
    var saveBtns = ['tkb-od-inline-save', 'tkb-od-inline-save-bottom'].map(byId).filter(Boolean);

    if (!customerName || !phone) {
      if (msgEl) { msgEl.style.color = '#b91c1c'; setTextClean(msgEl, 'Vui lòng nhập tên và số điện thoại.'); }
      return;
    }
    if (!items.length) {
      if (msgEl) { msgEl.style.color = '#b91c1c'; setTextClean(msgEl, 'Đơn hàng phải có ít nhất 1 sản phẩm.'); }
      return;
    }

    updatingOrderMap[key] = true;
    saveBtns.forEach(function (btn) { btn.disabled = true; btn.textContent = 'Đang lưu...'; });
    if (msgEl) { msgEl.style.color = '#1d4ed8'; setTextClean(msgEl, 'Đang cập nhật...'); }

    callOrderApi({
      action: 'updateOrder',
      code: targetOrder.code,
      orderCode: targetOrder.code,
      customerName: customerName,
      phone: phone,
      email: email,
      province: province,
      address: fullAddress,
      orderNote: orderNote,
      note: orderNote,
      paymentMethod: paymentMethod,
      paymentStatus: paymentStatus,
      shippingFee: calc.ship,
      discount: calc.discount,
      status: status,
      subtotal: calc.subtotal,
      total: calc.total,
      totalQuantity: calc.totalQty,
      items: items,
      order: {
        customer: { name: customerName, phone: phone, email: email, province: province, address: fullAddress },
        province: province,
        address: fullAddress,
        orderNote: orderNote,
        note: orderNote,
        paymentMethod: paymentMethod,
        paymentStatus: paymentStatus,
        shippingFee: calc.ship,
        discount: calc.discount,
        status: status,
        subtotal: calc.subtotal,
        total: calc.total,
        totalQuantity: calc.totalQty,
        items: items
      }
    }).then(function (data) {
      if (!isAuthorized()) return;
      delete updatingOrderMap[key];
      saveBtns.forEach(function (btn) { btn.disabled = false; btn.textContent = 'Lưu đơn'; });

      targetOrder.customerName = customerName;
      targetOrder.phone = phone;
      targetOrder.email = email;
      targetOrder.province = province;
      targetOrder.address = address;
      targetOrder.note = address;
      targetOrder.orderNote = orderNote;
      targetOrder.paymentMethod = paymentMethod;
      targetOrder.paymentStatus = paymentStatus;
      targetOrder.shippingFee = calc.ship;
      targetOrder.discount = calc.discount;
      targetOrder.status = status;
      targetOrder.subtotal = calc.subtotal;
      targetOrder.total = calc.total;
      targetOrder.totalQuantity = calc.totalQty;
      targetOrder.items = items;
      targetOrder.itemsText = buildItemsText(items);
      targetOrder._searchText = [
        targetOrder.code, targetOrder.customerName, targetOrder.phone, targetOrder.email,
        targetOrder.province, targetOrder.address, targetOrder.orderNote, targetOrder.uid, targetOrder.userEmail, targetOrder.itemsText
      ].join(' ').toLowerCase();
      targetOrder.updatedAt = data.updatedAt || new Date().toISOString();
      targetOrder.customer = { name: customerName, phone: phone, email: email, province: province, address: fullAddress };

      isEditingOrderForm = false;
      window.__tkbStayOnOrderCode = targetOrder.code;
      window.__tkbStayOnOrderUntil = Date.now() + 2500;
      allCustomers = buildCustomers(allOrders);
      writeOrdersToStorage(allOrders);
      renderTabCounts();
      renderTable();
      renderCustomers();
      syncOverview();
      if (unifiedFormEl && unifiedFormEl.dataset) unifiedFormEl.dataset.code = targetOrder.code;
      populateUnifiedForm(targetOrder, false);
      emitShowSection('order-detail', 'orders', false, 'order?code=' + encodeURIComponent(targetOrder.code));
      setOdSaveMsg('✓ Đã lưu chỉnh sửa đơn ' + targetOrder.code, 'success', 3500);
      setMsg('success', 'Đã cập nhật đơn hàng ' + targetOrder.code + '.', 3500);
    }).catch(function (error) {
      delete updatingOrderMap[key];
      saveBtns.forEach(function (btn) { btn.disabled = false; btn.textContent = 'Lưu đơn'; });
      if (msgEl) { msgEl.style.color = '#b91c1c'; setTextClean(msgEl, 'Lỗi: ' + (error.message || 'Không thể cập nhật.')); }
      setMsg('error', 'Không thể sửa đơn ' + targetOrder.code + ': ' + (error.message || 'Lỗi không xác định'), 6000);
    });
  }

  /* =========================================
     IN ĐƠN HÀNG (HỖ TRỢ A4, A5 & K80)
  ========================================= */
  function buildPrintInvoiceHtml(order, forIframe, mode) {
    var activeMode = mode || printMode;
    var isK80 = activeMode === 'k80';
    var isA5 = activeMode === 'a5';
    var items = Array.isArray(order.items) && order.items.length
      ? order.items
      : [{ title: decodeEntities(order.itemsText || 'Sản phẩm'), quantity: 1, price: parseMoney(order.total), lineTotal: parseMoney(order.total) }];

    var totalQty = 0;
    var statusLabel = STATUS_LABELS[normalizeStatus(order.status)] || order.status;
    var payInfo = (PAY_METHOD_LABELS[order.paymentMethod] || 'COD') + ' · ' + (PAY_STATUS_LABELS[order.paymentStatus] || 'Chưa thu');
    var loc = extractOrderNoteAndAddress(order);
    var fullAddress = combineFullAddress(loc.province, loc.address);
    var orderNote = loc.orderNote;

    var bodyContent = '';
    if (isK80) {
      var kRows = items.map(function (item) {
        var name = esc(item.title || item.name || 'Sản phẩm');
        var qty = parseInt(item.quantity || item.qty || 1, 10) || 1;
        var price = parseMoney(item.price || item.unitPrice || 0);
        var lt = parseMoney(item.lineTotal || item.total || (price * qty));
        totalQty += qty;
        return '<div style="border-bottom:1px dashed #94a3b8;padding:4px 0;">' +
          '<div style="font-weight:700;">' + name + '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:11px;"><span>' + qty + ' × ' + esc(money(price)) + '</span><strong>' + esc(money(lt)) + '</strong></div>' +
        '</div>';
      }).join('');

      bodyContent =
        '<div style="width:72mm;max-width:100%;margin:0 auto;font-family:' + PRINT_FONT_STACK + ';color:#000;font-size:11.5px;line-height:1.35;">' +
          '<div style="text-align:center;border-bottom:1px dashed #000;padding:6px 0;margin-bottom:6px;">' +
            '<div style="font-size:14px;font-weight:700;">' + esc(SHOP_NAME) + '</div>' +
            '<div style="font-size:10px;">' + esc(SHOP_SUBTITLE) + '</div>' +
          '</div>' +
          '<div style="text-align:center;font-weight:700;font-size:12.5px;margin-bottom:4px;">PHIẾU ĐƠN HÀNG</div>' +
          '<div>Mã: <strong>' + esc(order.code) + '</strong></div>' +
          '<div>Ngày: ' + esc(fmtDate(order.createdAt) || '--') + '</div>' +
          '<div>Khách: ' + esc(order.customerName || 'Khách lẻ') + '</div>' +
          '<div>SĐT: ' + esc(formatPhone(order.phone) || '--') + '</div>' +
          (fullAddress ? '<div>Đ/C: ' + esc(fullAddress) + '</div>' : '') +
          (orderNote ? '<div>Ghi chú: ' + esc(orderNote) + '</div>' : '') +
          '<div>TT: ' + esc(payInfo) + '</div>' +
          '<div style="border-top:1px dashed #000;margin:6px 0 4px;">' + kRows + '</div>' +
          '<div style="display:flex;justify-content:space-between;"><span>Tổng SL:</span><strong>' + totalQty + '</strong></div>' +
          (order.shippingFee ? '<div style="display:flex;justify-content:space-between;"><span>Phí ship:</span><span>' + esc(money(order.shippingFee)) + '</span></div>' : '') +
          (order.discount ? '<div style="display:flex;justify-content:space-between;"><span>Giảm giá:</span><span>-' + esc(money(order.discount)) + '</span></div>' : '') +
          '<div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;border-top:1px solid #000;padding-top:4px;margin-top:4px;"><span>TỔNG CỘNG:</span><span>' + esc(money(order.total)) + '</span></div>' +
          '<div style="text-align:center;font-size:10px;margin-top:10px;">Trạng thái: ' + esc(statusLabel) + '</div>' +
          '<div style="text-align:center;font-size:10px;margin-top:4px;">Cảm ơn quý khách!</div>' +
        '</div>';
    } else {
      var rowsHtml = items.map(function (item, idx) {
        var name = esc(item.title || item.name || 'Sản phẩm');
        var qty = parseInt(item.quantity || item.qty || 1, 10) || 1;
        var price = parseMoney(item.price || item.unitPrice || 0);
        var lineTotal = parseMoney(item.lineTotal || item.total || (price * qty));
        totalQty += qty;
        return '<tr>' +
          '<td style="text-align:center;border:1px solid #cbd5e1;padding:7px 8px;font-variant-numeric:tabular-nums;">' + (idx + 1) + '</td>' +
          '<td style="border:1px solid #cbd5e1;padding:7px 8px;">' + name + '</td>' +
          '<td style="text-align:center;border:1px solid #cbd5e1;padding:7px 8px;font-variant-numeric:tabular-nums;">' + qty + '</td>' +
          '<td style="text-align:right;border:1px solid #cbd5e1;padding:7px 8px;white-space:nowrap;font-variant-numeric:tabular-nums;">' + esc(money(price)) + '</td>' +
          '<td style="text-align:right;border:1px solid #cbd5e1;padding:7px 8px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums;">' + esc(money(lineTotal)) + '</td>' +
        '</tr>';
      }).join('');

      bodyContent =
        '<div style="font-family:' + PRINT_FONT_STACK + ';color:#0f172a;font-size:12.5px;line-height:1.45;width:100%;">' +
          '<table style="width:100%;border-collapse:collapse;border-bottom:2px solid #185c98;margin-bottom:14px;">' +
            '<tr><td style="vertical-align:top;padding-bottom:10px;"><div style="font-size:19px;font-weight:700;color:#185c98;">' + esc(SHOP_NAME) + '</div><div style="font-size:11.5px;color:#475569;">' + esc(SHOP_SUBTITLE) + '</div></td>' +
            '<td style="text-align:right;vertical-align:top;padding-bottom:10px;"><div style="font-size:17px;font-weight:700;">PHIẾU ĐƠN HÀNG</div><div>Mã đơn: <strong>' + esc(order.code) + '</strong></div><div>Ngày đặt: ' + esc(fmtDate(order.createdAt) || '--') + '</div><div>Trạng thái: <strong>' + esc(statusLabel) + '</strong></div></td></tr>' +
          '</table>' +
          '<table style="width:100%;border-collapse:collapse;background:#f8fafc;border:1px solid #cbd5e1;margin-bottom:14px;">' +
            '<tr><td style="padding:10px 12px;"><div style="font-weight:700;color:#185c98;font-size:11.5px;margin-bottom:4px;">THÔNG TIN KHÁCH HÀNG</div><div><strong>Họ tên:</strong> ' + esc(order.customerName || 'Khách lẻ') + '</div><div><strong>Điện thoại:</strong> ' + esc(formatPhone(order.phone) || '--') + '</div>' + (order.email ? '<div><strong>Email:</strong> ' + esc(order.email) + '</div>' : '') + '<div><strong>Thanh toán:</strong> ' + esc(payInfo) + '</div><div><strong>Địa chỉ:</strong> ' + esc(fullAddress || '--') + '</div>' + (orderNote ? '<div><strong>Ghi chú đơn hàng:</strong> ' + esc(orderNote) + '</div>' : '') + '</td></tr>' +
          '</table>' +
          '<table style="width:100%;border-collapse:collapse;margin-bottom:12px;font-size:12.5px;"><thead><tr style="background:#f1f5f9;"><th style="border:1px solid #cbd5e1;padding:7px 8px;width:44px;">STT</th><th style="border:1px solid #cbd5e1;padding:7px 8px;text-align:left;">Sản phẩm / Dịch vụ</th><th style="border:1px solid #cbd5e1;padding:7px 8px;width:54px;">SL</th><th style="border:1px solid #cbd5e1;padding:7px 8px;text-align:right;width:110px;">Đơn giá</th><th style="border:1px solid #cbd5e1;padding:7px 8px;text-align:right;width:120px;">Thành tiền</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
          '<table style="width:100%;border-collapse:collapse;margin-bottom:22px;"><tr><td style="width:55%;"></td><td style="width:45%;border:1px solid #cbd5e1;background:#f8fafc;padding:8px 12px;font-variant-numeric:tabular-nums;"><table style="width:100%;border-collapse:collapse;"><tr><td style="padding:3px 0;">Tổng số lượng:</td><td style="text-align:right;font-weight:700;padding:3px 0;">' + totalQty + '</td></tr>' +
            (order.shippingFee ? '<tr><td style="padding:3px 0;">Phí ship:</td><td style="text-align:right;padding:3px 0;">' + esc(money(order.shippingFee)) + '</td></tr>' : '') +
            (order.discount ? '<tr><td style="padding:3px 0;">Giảm giá:</td><td style="text-align:right;padding:3px 0;">-' + esc(money(order.discount)) + '</td></tr>' : '') +
            '<tr><td style="padding:6px 0 2px;border-top:1px solid #cbd5e1;font-size:14px;font-weight:700;color:#185c98;">Tổng cộng:</td><td style="padding:6px 0 2px;border-top:1px solid #cbd5e1;text-align:right;font-size:15px;font-weight:700;color:#185c98;">' + esc(money(order.total)) + '</td></tr></table></td></tr></table>' +
          '<table style="width:100%;border-collapse:collapse;margin-top:24px;text-align:center;font-size:12px;"><tr><td style="width:50%;vertical-align:top;"><strong>Khách hàng</strong><div style="color:#64748b;font-size:11px;">(Ký, ghi rõ họ tên)</div><div style="height:56px;"></div></td><td style="width:50%;vertical-align:top;"><strong>Người lập phiếu</strong><div style="color:#64748b;font-size:11px;">(Ký, ghi rõ họ tên)</div><div style="height:56px;"></div></td></tr></table>' +
          '<div style="text-align:center;font-size:11px;color:#64748b;border-top:1px dashed #cbd5e1;padding-top:10px;margin-top:10px;">Cảm ơn quý khách đã tin tưởng và sử dụng dịch vụ của ' + esc(SHOP_NAME) + '!</div>' +
        '</div>';
    }

    if (!forIframe) return bodyContent;
    var pageRule = isK80 ? '@page{size:80mm auto;margin:3mm;}' : (isA5 ? '@page{size:A5 portrait;margin:8mm;}' : '@page{size:A4 portrait;margin:12mm;}');
    return '<!doctype html><html lang="vi"><head><meta charset="utf-8" /><title>Đơn hàng ' + esc(order.code) + '</title><link rel="stylesheet" href="' + PRINT_FONT_CSS_URL + '" /><style>' + pageRule + '@media print{html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}*{box-sizing:border-box;}body{margin:0;padding:0;background:#fff;font-family:' + PRINT_FONT_STACK + ';}</style></head><body>' + bodyContent + '</body></html>';
  }

  function printOrderViaIframe(order) {
    ensureAdminPrintFont();
    var oldFrame = byId('tkb-print-iframe');
    if (oldFrame) oldFrame.remove();

    var iframe = document.createElement('iframe');
    iframe.id = 'tkb-print-iframe';
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;';
    document.body.appendChild(iframe);

    var win = iframe.contentWindow;
    var doc = win.document;
    doc.open();
    doc.write(buildPrintInvoiceHtml(order, true, printMode));
    doc.close();

    var triggerPrint = function () {
      try { win.focus(); win.print(); } catch (err) { setMsg('error', 'Không thể mở hộp thoại in: ' + (err.message || 'Lỗi trình duyệt')); }
      setTimeout(function () { if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe); }, 2000);
    };
    var fontsReady = (doc.fonts && doc.fonts.ready) ? doc.fonts.ready : Promise.resolve();
    fontsReady.then(function () { setTimeout(triggerPrint, 250); }).catch(function () { setTimeout(triggerPrint, 350); });
  }

  function ensurePrintModal() {
    ensureAdminPrintFont();
    var existing = byId('tkb-print-order-modal');
    if (existing) { printModalEl = existing; return existing; }

    var wrap = document.createElement('div');
    wrap.id = 'tkb-print-order-modal';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(15,23,42,.58);display:none;align-items:center;justify-content:center;padding:16px;';
    wrap.innerHTML =
      '<div style="background:#fff;width:100%;max-width:860px;max-height:92vh;display:flex;flex-direction:column;border-radius:14px;box-shadow:0 20px 50px rgba(15,23,42,.28);overflow:hidden;font-family:' + PRINT_FONT_STACK + ';">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 20px;border-bottom:1px solid #e2e8f0;background:#f8fafc;flex-wrap:wrap;">' +
          '<strong style="font-size:16px;color:#185c98;">Xem trước in đơn hàng <span id="tkb-pm-code"></span></strong>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" id="tkb-pm-mode-a4" class="tkb-btn tkb-btn-sm">Khổ A4</button>' +
            '<button type="button" id="tkb-pm-mode-a5" class="tkb-btn tkb-btn-sm">Khổ A5</button>' +
            '<button type="button" id="tkb-pm-mode-k80" class="tkb-btn tkb-btn-sm">Khổ K80</button>' +
            '<button type="button" id="tkb-pm-print-now" class="tkb-btn tkb-btn-primary tkb-btn-sm">🖨 In ngay</button>' +
            '<button type="button" id="tkb-pm-close" class="tkb-btn tkb-btn-sm">Đóng ✕</button>' +
          '</div>' +
        '</div>' +
        '<div id="tkb-pm-body" style="padding:24px;overflow:auto;background:#fff;"></div>' +
      '</div>';

    document.body.appendChild(wrap);
    printModalEl = wrap;
    function refreshPreview() {
      var order = findOrder(wrap.dataset.code || activeOrderCode);
      if (order) byId('tkb-pm-body').innerHTML = buildPrintInvoiceHtml(order, false, printMode);
      styleDetailButton(byId('tkb-pm-mode-a4'), printMode === 'a4' ? { bg: '#185c98', color: '#fff', border: '#185c98' } : { bg: '#f8fafc', color: '#334155', border: '#cbd5e1' });
      styleDetailButton(byId('tkb-pm-mode-a5'), printMode === 'a5' ? { bg: '#185c98', color: '#fff', border: '#185c98' } : { bg: '#f8fafc', color: '#334155', border: '#cbd5e1' });
      styleDetailButton(byId('tkb-pm-mode-k80'), printMode === 'k80' ? { bg: '#185c98', color: '#fff', border: '#185c98' } : { bg: '#f8fafc', color: '#334155', border: '#cbd5e1' });
      styleDetailButton(byId('tkb-pm-print-now'), { bg: '#dc2626', color: '#ffffff', border: '#b91c1c', shadow: '0 3px 10px rgba(220,38,38,.32)' });
    }
    wrap.querySelector('#tkb-pm-mode-a4').addEventListener('click', function () { printMode = 'a4'; refreshPreview(); });
    wrap.querySelector('#tkb-pm-mode-a5').addEventListener('click', function () { printMode = 'a5'; refreshPreview(); });
    wrap.querySelector('#tkb-pm-mode-k80').addEventListener('click', function () { printMode = 'k80'; refreshPreview(); });
    wrap.querySelector('#tkb-pm-close').addEventListener('click', function () { wrap.style.setProperty('display', 'none', 'important'); });
    wrap.addEventListener('click', function (event) { if (event.target === wrap) wrap.style.setProperty('display', 'none', 'important'); });
    wrap.querySelector('#tkb-pm-print-now').addEventListener('click', function () {
      var order = findOrder(wrap.dataset.code || activeOrderCode);
      if (order) printOrderViaIframe(order);
    });
    return wrap;
  }

  function openPrintOrderModal(code) {
    if (!requireAdmin()) return;
    var rawCode = code || activeOrderCode || (elOdCode && elOdCode.textContent) || '';
    var order = findOrder(rawCode);
    if (!order) { setMsg('error', 'Không tìm thấy đơn hàng để in (' + String(rawCode).trim() + ').'); return; }
    var wrap = ensurePrintModal();
    wrap.dataset.code = order.code;
    setTextClean(byId('tkb-pm-code'), order.code);
    byId('tkb-pm-body').innerHTML = buildPrintInvoiceHtml(order, false, printMode);
    styleDetailButton(byId('tkb-pm-mode-a4'), printMode === 'a4' ? { bg: '#185c98', color: '#fff', border: '#185c98' } : { bg: '#f8fafc', color: '#334155', border: '#cbd5e1' });
    styleDetailButton(byId('tkb-pm-mode-a5'), printMode === 'a5' ? { bg: '#185c98', color: '#fff', border: '#185c98' } : { bg: '#f8fafc', color: '#334155', border: '#cbd5e1' });
    styleDetailButton(byId('tkb-pm-mode-k80'), printMode === 'k80' ? { bg: '#185c98', color: '#fff', border: '#185c98' } : { bg: '#f8fafc', color: '#334155', border: '#cbd5e1' });
    styleDetailButton(byId('tkb-pm-print-now'), { bg: '#dc2626', color: '#ffffff', border: '#b91c1c', shadow: '0 3px 10px rgba(220,38,38,.32)' });
    wrap.style.setProperty('display', 'flex', 'important');
  }

  /* =========================================
     CUSTOMER DETAIL
  ========================================= */
  function renderCustomerDetail(key, updateHash) {
    if (!requireAdmin()) return;
    var customer = findCustomer(key);
    if (!customer) {
      setMsg('error', 'Không tìm thấy khách hàng.');
      emitShowSection('customers', 'customers', true, 'customers');
      return;
    }
    activeCustomerKey = customer.key;
    setTextClean(elCdName, customer.name || 'Khách lẻ');
    var oldTools = byId('tkb-customer-tools');
    if (oldTools) oldTools.remove();
    var oldForm = byId('tkb-cd-inline-form');
    if (oldForm) oldForm.remove();
    renderCustomerUnifiedForm(customer, false);
    if (elCdRank) {
      elCdRank.innerHTML = renderCustomerRankBadge(customer);
    }
    setTextClean(elCdOrders, customer.orderCount);
    setTextClean(elCdSpent, money(customer.spent));
    setTextClean(elCdPhone, customer.phone || '--');
    setTextClean(elCdEmail, customer.email || '--');
    setTextClean(elCdUid, customer.uid || '--');
    setTextClean(elCdUserEmail, customer.userEmail || '--');

    var history = allOrders.filter(function (order) { return getOrderCustomerKey(order) === customer.key; });
    if (elCdHistoryCount) {
      var histHead = elCdHistoryCount.parentElement;
      if (histHead && histHead !== byId('tkb-sec-customer-detail')) {
        histHead.style.setProperty('display', 'flex', 'important');
        histHead.style.setProperty('align-items', 'center', 'important');
        histHead.style.setProperty('justify-content', 'flex-start', 'important');
        histHead.style.setProperty('gap', '8px', 'important');
        histHead.style.setProperty('flex-wrap', 'wrap', 'important');
      }
      elCdHistoryCount.style.cssText = 'display:inline-flex !important;align-items:center !important;justify-content:center !important;width:auto !important;max-width:max-content !important;flex:0 0 auto !important;margin:0 0 0 4px !important;margin-right:auto !important;padding:2px 10px !important;border-radius:999px !important;background:#e0f2fe !important;color:#0369a1 !important;font-size:12px !important;font-weight:700 !important;line-height:1.3 !important;white-space:nowrap !important;vertical-align:middle !important;';
      setTextClean(elCdHistoryCount, history.length + ' đơn');
    }
    if (elCdHistoryTbody) {
      elCdHistoryTbody.innerHTML = history.length
        ? history.map(function (order) {
            var status = normalizeStatus(order.status);
            var itemsHtml = '';
            if (Array.isArray(order.items) && order.items.length) {
              itemsHtml = order.items.map(function (it, idx) {
                var t = decodeEntities(it.title || it.name || it.productName || 'Sản phẩm');
                var q = parseInt(it.quantity || it.qty || 1, 10) || 1;
                var lt = parseMoney(it.lineTotal || it.total || (parseMoney(it.price) * q));
                return '<div class="tkb-cd-item-line">' +
                  '<span style="flex:1 1 auto;min-width:0;">' + (idx + 1) + '. ' + esc(t) + '</span>' +
                  '<span style="flex-shrink:0;white-space:nowrap;font-weight:700;color:#185c98;">x' + q + ' (' + esc(money(lt)) + ')</span>' +
                '</div>';
              }).join('');
            } else {
              itemsHtml = '<div class="tkb-cd-item-line">' + esc(order.itemsText || '--') + '</div>';
            }
            return '<tr><td><button type="button" class="tkb-code-link" data-open-order="' + esc(order.code) + '">' + esc(order.code) +
              '</button></td><td style="white-space:nowrap;">' + esc(fmtDate(order.createdAt)) +
              '</td><td><div class="tkb-detail">' + itemsHtml +
              '</div></td><td style="white-space:nowrap;"><span class="tkb-money">' + esc(money(order.total)) +
              '</span></td><td style="white-space:nowrap;">' + esc(STATUS_LABELS[status] || status) + '</td></tr>';
          }).join('')
        : '<tr><td colspan="5">Chưa có lịch sử đơn hàng.</td></tr>';
    }
    emitShowSection('customer-detail', 'customers', updateHash !== false, 'customer?key=' + encodeURIComponent(customer.key));
  }

  /* =========================================
     FIREBASE TOKEN & API
  ========================================= */
  function getFirebaseToken(forceRefresh) {
    var auth = window.tkbAdminAuth;
    if (!auth) return Promise.reject(new Error('Không tìm thấy Firebase Auth. Vui lòng tải lại trang.'));
    if (!forceRefresh && cachedToken && (Date.now() - cachedTokenAt < TOKEN_CACHE_TTL)) {
      return Promise.resolve(cachedToken);
    }

    var promise;
    if (typeof auth.getToken === 'function') {
      promise = Promise.resolve(auth.getToken(Boolean(forceRefresh)))
        .catch(function () { return auth.getToken(true); })
        .then(function (token) { return token || auth.getToken(true); });
    } else {
      var user = (typeof auth.getUser === 'function' ? auth.getUser() : null) || auth.currentUser;
      var getToken = user && typeof user.getIdToken === 'function' ? user.getIdToken : (typeof auth.getIdToken === 'function' ? auth.getIdToken : null);
      var tokenContext = user && typeof user.getIdToken === 'function' ? user : auth;
      if (!getToken) return Promise.reject(new Error('Không tìm thấy hàm lấy Firebase ID Token.'));
      promise = Promise.resolve(getToken.call(tokenContext, Boolean(forceRefresh)))
        .catch(function () { return Promise.resolve(getToken.call(tokenContext, true)); })
        .then(function (token) { return token || Promise.resolve(getToken.call(tokenContext, true)); });
    }

    return promise.then(function (token) {
      if (!token || typeof token !== 'string') throw new Error('Không lấy được Firebase ID Token. Vui lòng đăng nhập lại.');
      cachedToken = token;
      cachedTokenAt = Date.now();
      return token;
    });
  }

  function callOrderApi(payload) {
    if (!requireAdmin()) return Promise.reject(new Error('Không có quyền Admin.'));
    var body = Object.assign({ blogId: BLOG_ID }, payload || {});
    return getFirebaseToken(false).then(function (token) {
      if (!isAuthorized()) throw new Error('Phiên Admin đã hết hạn. Vui lòng đăng nhập lại.');
      body.blogId = BLOG_ID;
      body.idToken = token;

      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, API_TIMEOUT_MS) : null;

      return fetch(ORDER_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined
      }).then(function (response) {
        return response.text().then(function (responseText) {
          var text = String(responseText || '').trim();
          if (!text) throw new Error('Google Apps Script trả về dữ liệu rỗng.');
          var data;
          try { data = JSON.parse(text); } catch (error) { throw new Error('Google Apps Script không trả về JSON hợp lệ.'); }
          if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Phản hồi từ máy chủ không đúng định dạng.');
          if (!response.ok) throw new Error(data.message || data.error || ('Lỗi HTTP ' + response.status));
          if (data.ok === false || data.success === false || data.error) throw new Error(typeof (data.message || data.error) === 'string' ? (data.message || data.error) : 'Google Apps Script từ chối yêu cầu.');
          return data;
        });
      }).catch(function (error) {
        if (error && error.name === 'AbortError') throw new Error('Yêu cầu quá thời gian chờ. Vui lòng thử lại.');
        if (error && error.message) throw error;
        throw new Error('Không thể kết nối Google Apps Script.');
      }).finally(function () { if (timer) clearTimeout(timer); });
    });
  }

  /* =========================================
     CLEAR / APPLY / LOAD (FAST + #orders)
  ========================================= */
  function clearProtectedOrderData() {
    allOrders = [];
    savedCustomers = [];
    customerLoadSeq++;
    allCustomers = [];
    lastFiltered = [];
    activeOrderCode = '';
    isEditingOrderForm = false;
    activeCustomerKey = '';
    updatingOrderMap = {};
    expandedItemsMap = {};
    selectedMap = {};
    cusSelectedMap = {};
    cusBulkBusy = false;
    bulkBusy = false;
    cachedToken = '';
    cachedTokenAt = 0;
    currentPage = 1;
    if (elTbody) elTbody.innerHTML = '';
    if (elCusTbody) elCusTbody.innerHTML = '';
    if (elCdHistoryTbody) elCdHistoryTbody.innerHTML = '';
    renderTabCounts();
    syncOverview();
    syncBulkBar([]);
    renderPagination(0, 1, 0, 0);
    updateFilterMeta(0);
  }

  function applyOrdersData(orders) {
    if (!isAuthorized()) return;
    allOrders = (Array.isArray(orders) ? orders : []).map(normalizeOrder).filter(function (order) { return Boolean(order.code); });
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
    if (activeOrderCode) {
      var detailSection = byId('tkb-sec-order-detail');
      if (findOrder(activeOrderCode) && detailSection && !detailSection.hidden) renderOrderDetail(activeOrderCode, false, isEditingOrderForm);
    }
    if (activeCustomerKey) {
      var customerSection = byId('tkb-sec-customer-detail');
      if (customerSection && !customerSection.hidden) renderCustomerDetail(activeCustomerKey, false);
    }
  }

  function fetchOrdersFromApi() {
    if (ordersLoadingPromise) return ordersLoadingPromise;
    var pOrders = callOrderApi({ action: 'listOrders', limit: DEFAULT_ORDERS_LIMIT }).then(function (data) {
      return Array.isArray(data.orders) ? data.orders : (Array.isArray(data.data) ? data.data : []);
    });
    var pCustomers = loadSavedCustomers(true);

    ordersLoadingPromise = Promise.all([pOrders, pCustomers]).then(function (results) {
      if (!isAuthorized()) return [];
      applyOrdersData(results[0] || []);
      return allOrders;
    }).finally(function () { ordersLoadingPromise = null; });
    return ordersLoadingPromise;
  }

  function loadOrders(force) {
    if (!isAuthorized()) { clearProtectedOrderData(); return Promise.resolve([]); }

    var cachedCus = readCustomersFromStorage();
    if (cachedCus && cachedCus.length && !savedCustomers.length) {
      savedCustomers = cachedCus;
    }

    var freshCached = !force ? readOrdersFromStorage(false) : null;
    if (freshCached) {
      applyOrdersData(freshCached);
      if (savedCustomers.length) return Promise.resolve(allOrders);
      return loadSavedCustomers(false).then(function () { return allOrders; });
    }

    var staleCached = readOrdersFromStorage(true);
    if (staleCached && staleCached.length) {
      applyOrdersData(staleCached);
    } else if (elTbody && !allOrders.length) {
      elTbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px;">Đang tải danh sách đơn hàng...</td></tr>';
    }

    if (force) setButtonIconLabel(elRefresh, 'refresh', 'Làm mới', true);

    return fetchOrdersFromApi().catch(function (error) {
      if (isAuthorized()) {
        setMsg('error', 'Không tải được đơn hàng: ' + (error.message || 'Lỗi không xác định'), 6000);
        if (elTbody && !allOrders.length) {
          elTbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:20px;color:#dc2626;">Lỗi tải đơn hàng. Vui lòng thử tải lại.</td></tr>';
        }
      }
      return allOrders;
    }).finally(function () {
      if (force) setButtonIconLabel(elRefresh, 'refresh', 'Làm mới', false);
    });
  }

  function refreshOrdersAtCurrentUrl() {
    if (!requireAdmin()) return Promise.resolve([]);
    syncOrdersHash();
    activeOrderCode = '';
    isEditingOrderForm = false;
    emitShowSection('orders', 'orders', false, 'orders');
    clearOrdersCache();
    setMsg('info', 'Đang làm mới danh sách đơn hàng...', 2500);
    document.dispatchEvent(new CustomEvent('tkb:orders-refresh', { detail: { url: ADMIN_ORDERS_URL } }));
    return loadOrders(true).then(function (list) {
      if (isAuthorized()) setMsg('success', 'Đã làm mới ' + (list ? list.length : allOrders.length) + ' đơn hàng.', 2500);
      return list;
    });
  }

  /* =========================================
     UPDATE ORDER STATUS (+ REASON FOR CANCEL)
  ========================================= */
  function updateOrderStatus(code, newStatus, sourceEl, skipPrompt) {
    if (!requireAdmin()) return Promise.resolve();
    var key = normalizeCode(code);
    var order = findOrder(key);
    if (!order) return Promise.resolve();
    var nextStatus = normalizeStatus(newStatus);
    var previousStatus = normalizeStatus(order.status);
    if (nextStatus === previousStatus) { setOdSaveMsg('Trạng thái đã là ' + STATUS_LABELS[nextStatus] + '.', 'info', 2200); return Promise.resolve(); }
    if (updatingOrderMap[key]) return Promise.resolve();

    var cancelReason = '';
    if (nextStatus === 'CANCELLED' && !skipPrompt) {
      cancelReason = window.prompt('Nhập lý do hủy đơn ' + order.code + ' (có thể để trống):', '');
      if (cancelReason === null) {
        if (sourceEl) { sourceEl.value = previousStatus; sourceEl.dataset.st = previousStatus; }
        return Promise.resolve();
      }
      cancelReason = cancelReason.trim();
    }

    updatingOrderMap[key] = true;
    order.status = nextStatus;
    if (cancelReason) {
      order.orderNote = (order.orderNote ? order.orderNote + '\n' : '') + '[Lý do hủy]: ' + cancelReason;
    }
    refreshDerivedOrderViews();
    if (normalizeCode(activeOrderCode) === key) syncOrderDetailControls(key, nextStatus);
    if (sourceEl) { sourceEl.value = nextStatus; sourceEl.dataset.st = nextStatus; sourceEl.disabled = true; }

    var label = STATUS_LABELS[nextStatus];
    setOdSaveMsg('Đang đồng bộ "' + label + '"...', 'info', 0);
    setMsg('info', 'Đang cập nhật đơn ' + order.code + '...', 0);

    return callOrderApi({ action: 'updateOrderStatus', code: order.code, orderCode: order.code, status: nextStatus, orderNote: order.orderNote, note: order.orderNote }).then(function () {
      if (!isAuthorized()) return;
      delete updatingOrderMap[key];
      refreshDerivedOrderViews();
      if (normalizeCode(activeOrderCode) === key) syncOrderDetailControls(key, nextStatus);
      setOdSaveMsg('✓ Đã cập nhật: ' + label, 'success', 3500);
      setMsg('success', 'Đã cập nhật đơn ' + order.code + ' sang "' + label + '".', 3500);
    }).catch(function (error) {
      delete updatingOrderMap[key];
      order.status = previousStatus;
      refreshDerivedOrderViews();
      if (normalizeCode(activeOrderCode) === key) syncOrderDetailControls(key, previousStatus);
      if (sourceEl) { sourceEl.value = previousStatus; sourceEl.dataset.st = previousStatus; sourceEl.disabled = false; }
      var errorText = 'Cập nhật đơn ' + order.code + ' thất bại: ' + (error.message || 'Lỗi không xác định');
      setOdSaveMsg('✕ ' + errorText, 'error', 5000);
      setMsg('error', errorText, 5000);
    });
  }

  function applyBulkStatus() {
    if (!requireAdmin() || bulkBusy) return;
    var codes = getSelectedCodes();
    var sel = byId('tkb-bulk-status');
    if (!codes.length || !sel) return;
    var nextStatus = normalizeStatus(sel.value);
    var label = STATUS_LABELS[nextStatus];
    if (!window.confirm('Đổi trạng thái ' + codes.length + ' đơn đã chọn sang "' + label + '"?')) return;

    setBulkBusy(true);
    setMsg('info', 'Đang cập nhật hàng loạt ' + codes.length + ' đơn...', 0);
    var chain = Promise.resolve();
    codes.forEach(function (code) {
      chain = chain.then(function () { return updateOrderStatus(code, nextStatus, null, true); });
    });
    chain.finally(function () {
      setBulkBusy(false);
      selectedMap = {};
      renderTable();
      setMsg('success', 'Đã cập nhật ' + codes.length + ' đơn sang "' + label + '".', 3500);
    });
  }

  /* =========================================
     DELETE ORDER & EXPORT FILES (CSV / JSON)
  ========================================= */
  function deleteOrderRequest(code) {
    var key = normalizeCode(code);
    var order = findOrder(key);
    var displayCode = order ? order.code : String(code || '').trim();
    if (!key || updatingOrderMap[key]) return Promise.resolve({ ok: false, code: displayCode });

    updatingOrderMap[key] = true;
    return callOrderApi({ action: 'deleteOrder', code: displayCode, orderCode: displayCode }).then(function () {
      delete updatingOrderMap[key];
      delete selectedMap[key];
      allOrders = allOrders.filter(function (item) { return normalizeCode(item.code) !== key; });
      if (normalizeCode(activeOrderCode) === key) {
        activeOrderCode = '';
        isEditingOrderForm = false;
      }
      return { ok: true, code: displayCode };
    }).catch(function (error) {
      delete updatingOrderMap[key];
      return { ok: false, code: displayCode, error: error };
    });
  }

  function deleteOrderByCode(code) {
    if (!requireAdmin()) return;
    var key = normalizeCode(code);
    var order = findOrder(key);
    var displayCode = order ? order.code : String(code || '').trim();
    if (!key || updatingOrderMap[key]) return;
    if (!window.confirm('Bạn có chắc muốn XÓA VĨNH VIỄN đơn hàng ' + displayCode + '?')) return;

    syncOrderDetailControls(key, (order || {}).status);
    setOdSaveMsg('Đang xóa đơn ' + displayCode + '...', 'info', 0);
    setMsg('info', 'Đang xóa đơn hàng ' + displayCode + '...', 0);

    deleteOrderRequest(displayCode).then(function (res) {
      if (!isAuthorized()) return;
      if (!res.ok) {
        syncOrderDetailControls(key, (findOrder(key) || {}).status);
        var errorText = 'Xóa đơn ' + displayCode + ' thất bại: ' + ((res.error && res.error.message) || 'Lỗi không xác định');
        setOdSaveMsg('✕ ' + errorText, 'error', 5000);
        setMsg('error', errorText, 5000);
        return;
      }
      refreshDerivedOrderViews();
      setMsg('success', 'Đã xóa đơn hàng ' + displayCode + '.', 3500);
      syncOrdersHash();
      emitShowSection('orders', 'orders', false, 'orders');
    });
  }

  function applyBulkDelete() {
    if (!requireAdmin() || bulkBusy) return;
    var codes = getSelectedCodes();
    if (!codes.length) return;
    if (!window.confirm('Bạn có chắc muốn XÓA VĨNH VIỄN ' + codes.length + ' đơn hàng đã chọn?')) return;

    setBulkBusy(true);
    setMsg('info', 'Đang xóa ' + codes.length + ' đơn hàng đã chọn...', 0);
    var deleted = 0;
    var failed = [];
    var chain = Promise.resolve();
    codes.forEach(function (code) {
      chain = chain.then(function () {
        return deleteOrderRequest(code).then(function (res) {
          if (res.ok) deleted++;
          else failed.push(res.code);
        });
      });
    });
    chain.finally(function () {
      setBulkBusy(false);
      if (!isAuthorized()) return;
      refreshDerivedOrderViews();
      syncOrdersHash();
      if (failed.length) {
        setMsg('error', 'Đã xóa ' + deleted + ' đơn. Lỗi tại: ' + failed.join(', '), 6000);
      } else {
        setMsg('success', 'Đã xóa ' + deleted + ' đơn hàng.', 3500);
      }
    });
  }

  function downloadFile(content, mime, ext, prefix) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = (prefix || 'don-hang-tkb') + '-' + new Date().toISOString().slice(0, 10) + '.' + ext;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function getExportSource(onlySelected) {
    if (!onlySelected) return lastFiltered;
    return getSelectedCodes().map(findOrder).filter(Boolean);
  }

  function exportCsv(onlySelected) {
    if (!requireAdmin()) return;
    var source = getExportSource(onlySelected);
    var rows = [['Mã đơn', 'Khách hàng', 'SĐT', 'Email', 'Tỉnh / Thành phố', 'Địa chỉ', 'Ghi chú đơn hàng', 'Phí ship', 'Giảm giá', 'Tổng tiền', 'Trạng thái', 'Hình thức TT', 'Trạng thái TT', 'Thời gian', 'Chi tiết']];
    source.forEach(function (order) {
      var st = normalizeStatus(order.status);
      rows.push([
        order.code,
        order.customerName || '',
        formatPhone(order.phone),
        order.email || '',
        order.province || '',
        order.address || order.note || '',
        order.orderNote || '',
        parseMoney(order.shippingFee || 0),
        parseMoney(order.discount || 0),
        parseMoney(order.total),
        STATUS_LABELS[st] || st,
        PAY_METHOD_LABELS[order.paymentMethod] || 'COD',
        PAY_STATUS_LABELS[order.paymentStatus] || 'Chưa thu',
        fmtDate(order.createdAt) || '',
        decodeEntities(order.itemsText || '').replace(/\n+/g, ' | ')
      ]);
    });
    var csv = '\uFEFF' + rows.map(function (row) {
      return row.map(function (value) { return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    downloadFile(csv, 'text/csv;charset=utf-8;', 'csv', onlySelected ? 'don-hang-chon' : 'don-hang-tkb');
  }

  function exportJson(onlySelected) {
    if (!requireAdmin()) return;
    var source = getExportSource(onlySelected).map(function (order) {
      return {
        code: order.code,
        customerName: order.customerName || '',
        phone: formatPhone(order.phone),
        email: order.email || '',
        province: order.province || '',
        address: combineFullAddress(order.province || '', order.address || order.note || ''),
        orderNote: order.orderNote || '',
        shippingFee: parseMoney(order.shippingFee || 0),
        discount: parseMoney(order.discount || 0),
        total: parseMoney(order.total),
        status: normalizeStatus(order.status),
        paymentMethod: order.paymentMethod || 'COD',
        paymentStatus: order.paymentStatus || 'UNPAID',
        createdAt: order.createdAt || '',
        items: order.items || []
      };
    });
    downloadFile(JSON.stringify(source, null, 2), 'application/json;charset=utf-8;', 'json', onlySelected ? 'don-hang-chon' : 'don-hang-tkb');
  }

  /* =========================================
     DOM EVENTS
  ========================================= */
  root.addEventListener('change', function (event) {
    if (event.target && event.target.id === 'tkb-check-all') {
      var checked = event.target.checked;
      var startIdx = (currentPage - 1) * pageSize;
      var pageList = lastFiltered.slice(startIdx, startIdx + pageSize);
      pageList.forEach(function (o) {
        var k = normalizeCode(o.code);
        if (checked) selectedMap[k] = true;
        else delete selectedMap[k];
      });
      renderTable();
      return;
    }

    if (event.target && event.target.id === 'tkb-cus-check-all') {
      var cAll = event.target.checked;
      var qC = elCusSearch ? elCusSearch.value.trim().toLowerCase() : '';
      var curCus = allCustomers.filter(function (c) {
        var t = [c.name, c.phone, c.email, c.province, c.address, c.uid, c.userEmail].join(' ').toLowerCase();
        return !qC || t.indexOf(qC) !== -1;
      });
      curCus.forEach(function (c) {
        if (cAll) cusSelectedMap[c.key] = true;
        else delete cusSelectedMap[c.key];
      });
      renderCustomers();
      return;
    }

    var cusChk = event.target && event.target.closest('[data-cus-check]');
    if (cusChk) {
      var ck = cusChk.getAttribute('data-cus-check');
      if (cusChk.checked) cusSelectedMap[ck] = true;
      else delete cusSelectedMap[ck];
      syncCustomerBulkBar(allCustomers);
      return;
    }

    var rowChk = event.target && event.target.closest('[data-row-check]');
    if (rowChk) {
      var k = normalizeCode(rowChk.getAttribute('data-row-check'));
      if (rowChk.checked) selectedMap[k] = true;
      else delete selectedMap[k];
      var sIdx = (currentPage - 1) * pageSize;
      syncBulkBar(lastFiltered.slice(sIdx, sIdx + pageSize));
      return;
    }

    if (event.target && event.target.id === 'tkb-pg-size') {
      pageSize = parseInt(event.target.value, 10) || 20;
      currentPage = 1;
      renderTable();
    }
  });

  root.addEventListener('click', function (event) {
    var pgBtn = event.target.closest('[data-pg]');
    if (pgBtn && !pgBtn.disabled) {
      currentPage = parseInt(pgBtn.getAttribute('data-pg'), 10) || 1;
      renderTable();
      return;
    }

    if (event.target.closest('#tkb-bulk-apply-btn')) { applyBulkStatus(); return; }
    if (event.target.closest('#tkb-bulk-export-btn')) { exportCsv(true); return; }
    if (event.target.closest('#tkb-bulk-json-btn')) { exportJson(true); return; }
    if (event.target.closest('#tkb-cus-bulk-delete-btn')) { applyBulkDeleteCustomers(); return; }
    if (event.target.closest('#tkb-cus-bulk-clear-btn')) { cusSelectedMap = {}; renderCustomers(); return; }
    if (event.target.closest('#tkb-bulk-delete-btn')) { applyBulkDelete(); return; }
    if (event.target.closest('#tkb-bulk-clear-btn')) { selectedMap = {}; renderTable(); return; }

    var toggleItems = event.target.closest('[data-toggle-items]');
    if (toggleItems) {
      if (!requireAdmin()) return;
      var codeKey = normalizeCode(toggleItems.getAttribute('data-toggle-items'));
      expandedItemsMap[codeKey] = !expandedItemsMap[codeKey];
      renderTable();
      return;
    }

    var rowEdit = event.target.closest('[data-row-edit]');
    if (rowEdit) {
      if (requireAdmin()) renderOrderDetail(rowEdit.getAttribute('data-row-edit'), true, true);
      return;
    }

    var rowDel = event.target.closest('[data-row-del]');
    if (rowDel) {
      if (requireAdmin()) deleteOrderByCode(rowDel.getAttribute('data-row-del'));
      return;
    }

    var openOrderButton = event.target.closest('[data-open-order]');
    if (openOrderButton) {
      renderOrderDetail(openOrderButton.getAttribute('data-open-order'), true, false);
      return;
    }

    var openCustomerButton = event.target.closest('[data-open-customer]');
    if (openCustomerButton) {
      renderCustomerDetail(openCustomerButton.getAttribute('data-open-customer'), true);
    }
  });

  document.addEventListener('click', function (event) {
    var expBtn = event.target.closest('#tkb-adm-export');
    if (expBtn) {
      event.preventDefault();
      var wrap = expBtn.closest('.tkb-export-wrap');
      if (wrap) wrap.classList.toggle('is-open');
      return;
    }

    var expItem = event.target.closest('[data-export-fmt]');
    if (expItem) {
      var fmt = expItem.getAttribute('data-export-fmt');
      closeExportDropdown();
      if (fmt === 'json') exportJson(false);
      else exportCsv(false);
      return;
    }

    if (!event.target.closest('.tkb-export-wrap')) {
      closeExportDropdown();
    }

    var printBtn = event.target.closest('#tkb-od-print');
    if (printBtn) {
      event.preventDefault();
      var printCode = activeOrderCode || (elOdCode && elOdCode.textContent && elOdCode.textContent.trim());
      if (requireAdmin() && printCode) openPrintOrderModal(printCode);
      return;
    }
    var editBtn = event.target.closest('#tkb-od-edit');
    if (editBtn) {
      event.preventDefault();
      var editCode = activeOrderCode || (elOdCode && elOdCode.textContent && elOdCode.textContent.trim());
      if (requireAdmin() && editCode) {
        renderOrderDetail(editCode, false, !isEditingOrderForm);
      }
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    closeExportDropdown();
    if (isEditingOrderForm) {
      var ord = findOrder(activeOrderCode);
      if (ord) populateUnifiedForm(ord, false);
    }
    if (printModalEl && printModalEl.style.display !== 'none') printModalEl.style.setProperty('display', 'none', 'important');
  });

  if (elRefresh) elRefresh.addEventListener('click', function () { refreshOrdersAtCurrentUrl(); });
  if (elOdSave) elOdSave.addEventListener('click', function () { if (requireAdmin() && activeOrderCode && elOdStatus) updateOrderStatus(activeOrderCode, elOdStatus.value, elOdStatus); });
  if (elOdDelete) elOdDelete.addEventListener('click', function () { if (requireAdmin() && activeOrderCode) deleteOrderByCode(activeOrderCode); });
  if (elOdStatus) elOdStatus.addEventListener('change', function () { if (requireAdmin()) elOdStatus.dataset.st = normalizeStatus(elOdStatus.value); });

  if (elTabs) {
    elTabs.addEventListener('click', function (event) {
      if (!requireAdmin()) return;
      var tab = event.target.closest('.tkb-tab');
      if (!tab) return;
      activeTab = tab.getAttribute('data-status') || '';
      currentPage = 1;
      if (elStatus) elStatus.value = activeTab;
      renderTabCounts();
      renderTable();
    });
  }

  if (elSearch) {
    elSearch.addEventListener('focus', syncSearchExpand);
    elSearch.addEventListener('blur', syncSearchExpand);
  }

  [elSearch, elFrom, elTo].forEach(function (element) {
    if (!element) return;
    element.addEventListener('input', function () {
      if (element === elSearch) syncSearchExpand();
      currentPage = 1;
      if (requireAdmin()) renderTable();
    });
    element.addEventListener('change', function () {
      if (element === elSearch) syncSearchExpand();
      currentPage = 1;
      if (requireAdmin()) renderTable();
    });
  });

  if (elStatus) {
    elStatus.addEventListener('change', function () {
      if (!requireAdmin()) return;
      activeTab = elStatus.value || '';
      currentPage = 1;
      renderTabCounts();
      renderTable();
    });
  }

  if (elSort) elSort.addEventListener('change', function () { if (requireAdmin()) { currentPage = 1; renderTable(); } });
  if (elClearBtn) {
    elClearBtn.addEventListener('click', function () {
      if (!requireAdmin()) return;
      activeTab = '';
      currentPage = 1;
      if (elSearch) { elSearch.value = ''; syncSearchExpand(); }
      if (elStatus) elStatus.value = '';
      if (elSort) elSort.value = 'newest';
      if (elFrom) elFrom.value = '';
      if (elTo) elTo.value = '';
      renderTabCounts();
      renderTable();
    });
  }

  [elCusSearch, elCusSort].forEach(function (element) {
    if (!element) return;
    element.addEventListener('input', function () { if (requireAdmin()) renderCustomers(); });
    element.addEventListener('change', function () { if (requireAdmin()) renderCustomers(); });
  });

  if (elCusClearBtn) {
    elCusClearBtn.addEventListener('click', function () {
      if (!requireAdmin()) return;
      if (elCusSearch) elCusSearch.value = '';
      if (elCusSort) elCusSort.value = 'spent_desc';
      renderCustomers();
    });
  }

  document.addEventListener('tkb:show-section', function (event) {
    var detail = event && event.detail;
    if (!detail || !window.__tkbStayOnOrderCode) return;
    if (Date.now() > (window.__tkbStayOnOrderUntil || 0)) {
      window.__tkbStayOnOrderCode = '';
      return;
    }
    if (detail.section !== 'order-detail') {
      var codeToKeep = window.__tkbStayOnOrderCode;
      setTimeout(function () {
        if (Date.now() <= (window.__tkbStayOnOrderUntil || 0) && findOrder(codeToKeep)) {
          renderOrderDetail(codeToKeep, false, false);
        }
      }, 0);
    }
  });

  document.addEventListener('tkb:admin-auth', function (event) {
    var authorized = event.detail && event.detail.authorized;
    if (authorized) {
      setMsg('success', 'Đã xác thực bạn có quyền truy cập khu vực Admin.');
      loadOrders(false);
    } else {
      clearProtectedOrderData();
      closeExportDropdown();
      if (printModalEl) printModalEl.style.setProperty('display', 'none', 'important');
    }
  });

  document.addEventListener('tkb:feeds-updated', syncOverview);

  /* MANUAL ORDERS & CUSTOMER DIRECTORY - API V4.2 */
  var manualModal = null;
  function installManualUI() {
    if (byId('tkb-manual-modal')) return;
    var style = document.createElement('style');
    style.textContent = '#tkb-manual-modal{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:none;align-items:center;justify-content:center;padding:12px;box-sizing:border-box}'+
      '#tkb-manual-modal .tm-panel{background:white;color:#172033;border-radius:14px;width:min(720px,100%);max-height:92vh;overflow:auto;padding:20px;box-sizing:border-box;box-shadow:0 15px 50px #0003}'+
      '#tkb-manual-modal h2{margin:0 0 14px;font-size:21px} #tkb-manual-modal label{display:block;font-size:13px;font-weight:600;margin:8px 0}'+
      '#tkb-manual-modal input,#tkb-manual-modal select,#tkb-manual-modal textarea{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:7px;padding:9px;background:white;color:#172033;font:inherit}'+
      '#tkb-manual-modal button,.tkb-manual-trigger{border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;cursor:pointer;background:#fff;color:#17365d;font-weight:600}'+
      '#tkb-manual-modal .tm-primary,.tkb-manual-trigger{background:#185c98;color:white;border-color:#185c98}'+
      '#tkb-manual-modal .tm-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px} #tkb-manual-modal .tm-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}'+
      '#tkb-manual-modal .tm-item{border:1px solid #e2e8f0;padding:10px;border-radius:8px;margin:8px 0} #tkb-manual-modal .tm-error{color:#b91c1c;white-space:pre-wrap}'+
      '@media(max-width:500px){#tkb-manual-modal .tm-grid{grid-template-columns:1fr}}';
    document.head.appendChild(style);
    manualModal = document.createElement('div'); manualModal.id='tkb-manual-modal';
    manualModal.setAttribute('role','dialog'); manualModal.setAttribute('aria-modal','true');
    document.body.appendChild(manualModal);
    manualModal.addEventListener('click',function(e){if(e.target===manualModal) closeManual();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape' && manualModal.style.display==='flex') closeManual();});
    var host=byId('tkb-adm-actions');
    if(host){var btn=document.createElement('button');btn.type='button';btn.className='tkb-manual-trigger';btn.textContent='+ Tạo đơn';btn.onclick=function(){openCreateOrderForm();};host.appendChild(btn);}
    if(elCusSearch && elCusSearch.parentElement){ensureCustomerActionsAndBulkBar();}
  }
  function closeManual(){ if(manualModal){manualModal.style.setProperty('display','none','important');manualModal.innerHTML='';} }
  function modalShell(title,html){
    manualModal.innerHTML='<div class="tm-panel"><h2>'+esc(title)+'</h2>'+html+'<p class="tm-error" role="alert"></p></div>';
    manualModal.style.setProperty('display','flex','important');
    manualModal.style.setProperty('z-index','2147483647','important');
    manualModal.style.setProperty('visibility','visible','important');
    manualModal.style.setProperty('opacity','1','important');
  }
  function modalError(e){var el=manualModal.querySelector('.tm-error');if(el)el.textContent=e.message||String(e);}
  function field(label,name,value,type){return '<label>'+esc(label)+'<input name="'+name+'" type="'+(type||'text')+'" value="'+esc(value||'')+'"></label>';}
  function ensureManualModal() {
    if (!manualModal) {
      manualModal = byId('tkb-manual-modal');
    }
    if (!manualModal || !manualModal.parentNode) {
      installManualUI();
    } else if (manualModal.parentNode !== document.body) {
      document.body.appendChild(manualModal);
    }
    return manualModal;
  }

  function openCustomerEditor(customer,done){
    if(!requireAdmin())return;
    ensureManualModal();
    var c=customer||{};
    var splitAddr = splitProvinceAndAddress(c.province || '', c.address || '');
    modalShell(c.id?'Sửa khách hàng':'Thêm khách hàng',
      field('Họ tên *','name',c.name)+
      field('Số điện thoại *','phone',c.phone,'tel')+
      field('Email','email',c.email,'email')+
      '<label>Tỉnh / Thành phố<select name="province">'+buildProvinceOptionsHtml(splitAddr.province)+'</select></label>'+
      field('Địa chỉ chi tiết','address',splitAddr.address)+
      field('Ghi chú','note',c.note)+
      '<div class="tm-actions"><button type="button" class="tm-primary" data-save>Lưu khách hàng</button><button type="button" data-close>Hủy</button></div>');
    try { var firstInp = manualModal.querySelector('[name="name"]'); if (firstInp) firstInp.focus(); } catch (e) {}
    manualModal.querySelector('[data-close]').onclick=function(){if(done)done(null);else closeManual();};
    manualModal.querySelector('[data-save]').onclick=function(){
      var btn=this, data={id:c.id||''};
      ['name','phone','email','province','address','note'].forEach(function(k){data[k]=manualModal.querySelector('[name="'+k+'"]').value.trim();});
      data.address = combineFullAddress(data.province, data.address);
      if(!data.name||!data.phone){modalError(new Error('Nhập họ tên và số điện thoại.'));return;}
      btn.disabled=true;
      callOrderApi({action:'saveCustomer',customer:data}).then(function(res){return loadSavedCustomers().then(function(){return res;});}).then(function(res){
        if(!isAuthorized())return;
        setMsg('success','Đã lưu khách hàng.');
        if(done)done(res.customerId || res.id || '');else closeManual();
      }).catch(function(e){modalError(e);btn.disabled=false;});
    };
  }

  /* V4.5: place Làm mới / Xuất file / + Tạo đơn outside order list on the far right. */
  function compactOrdersHeader() {
    var tabs = byId('tkb-adm-tabs');
    var actions = byId('tkb-adm-actions');
    if (!tabs || !actions || !tabs.parentNode) return;
    var head = byId('tkb-orders-head-v44');
    if (!head) {
      head = document.createElement('div');
      head.id = 'tkb-orders-head-v44';
      tabs.parentNode.insertBefore(head, tabs);
    }
    head.appendChild(tabs);
    var ordersSection = byId('tkb-sec-orders') || tabs.closest('section') || head.parentNode;
    var rightBar = byId('tkb-orders-external-actions');
    if (!rightBar && ordersSection) {
      rightBar = document.createElement('div');
      rightBar.id = 'tkb-orders-external-actions';
      rightBar.style.cssText = 'display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px auto;';
      ordersSection.insertBefore(rightBar, ordersSection.firstChild);
    }
    if (rightBar) rightBar.appendChild(actions);
    var style = document.createElement('style');
    style.id = 'tkb-orders-compact-v44';
    style.textContent = `
      #tkb-admin #tkb-orders-head-v44 {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px}
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-tabs {display:none !important;}
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-tabs .tkb-tab {padding:5px 10px;gap:5px;font-size:12px;min-height:30px;white-space:nowrap}
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-tabs .tkb-count {padding:1px 6px;font-size:10.5px}
      #tkb-admin #tkb-adm-toolbar {padding:8px 10px;gap:6px}

      #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions {
        display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-left:auto;
      }
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions > button,
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions .tkb-export-wrap > button,
      #tkb-admin .tkb-manual-trigger {
        display:inline-flex !important; align-items:center !important; justify-content:center !important;
        gap:6px !important; height:34px !important; min-width:104px !important;
        padding:0 13px !important; border-radius:8px !important;
        font-size:12.5px !important; font-weight:700 !important; line-height:1 !important;
        white-space:nowrap !important; box-sizing:border-box !important; cursor:pointer !important;
        transition:all .15s ease !important; text-decoration:none !important;
      }
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions > button:hover,
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions .tkb-export-wrap > button:hover,
      #tkb-admin .tkb-manual-trigger:hover {
        transform:translateY(-1px);
      }
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions .tkb-manual-trigger {
        background:#185c98 !important; color:#ffffff !important; border:1.5px solid #185c98 !important;
        box-shadow:0 2px 6px rgba(24,92,152,.22) !important;
      }
      #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions .tkb-manual-trigger:hover {
        background:#13497a !important; border-color:#13497a !important;
      }
      #tkb-admin #tkb-adm-toolbar button {
        height:34px !important; border-radius:8px !important; font-size:12.5px !important;
        font-weight:700 !important; white-space:nowrap !important; box-sizing:border-box !important;
      }
      #tkb-admin #tkb-od-unified-form .tkb-form-btn {
        display:inline-flex; align-items:center; justify-content:center; gap:6px;
        height:36px; min-width:106px; padding:0 15px; border-radius:8px;
        font-size:13px; font-weight:700; line-height:1; white-space:nowrap;
        cursor:pointer; box-sizing:border-box; transition:all .15s ease;
      }

      @media(max-width:700px){
        #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions {margin-left:0;width:100%}
        #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions > button,
        #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions .tkb-export-wrap > button,
        #tkb-admin #tkb-orders-head-v44 #tkb-adm-actions .tkb-export-wrap {flex:1 1 auto}
      }
    `;
    document.head.appendChild(style);
    var btn = actions.querySelector('.tkb-manual-trigger');
    if (btn) {
      btn.type = 'button';
      btn.textContent = '+ Tạo đơn';
      btn.onclick = function(e) {
        e.preventDefault();
        if (!requireAdmin()) return;
        try { openCreateOrderForm(); }
        catch (err) { setMsg('error', 'Không mở được form tạo đơn: ' + err.message); }
      };
    }
  }

  function hideDuplicateCustomerDetailCards() {
    var sec = byId('tkb-sec-customer-detail');
    if (!sec) return;
    var keep = byId('tkb-cd-unified-form');
    var nodes = [elCdName, elCdRank, elCdOrders, elCdSpent, elCdPhone, elCdEmail, elCdUid, elCdUserEmail];
    nodes.forEach(function (el) {
      if (!el) return;
      var card = el.closest('.tkb-card, .tkb-detail-card, .tkb-info-card, .tkb-cus-grid, .tkb-meta-grid, [class*="card"], [class*="grid"]');
      if (card && card !== sec && (!keep || !card.contains(keep))) {
        card.style.setProperty('display', 'none', 'important');
      }
    });
  }

  function deleteCustomerApi(customer) {
    var payload = {
      action: 'deleteCustomer',
      customerId: customer.id || '',
      id: customer.id || '',
      key: customer.key || '',
      uid: customer.uid || '',
      phone: formatPhone(customer.phone || '')
    };
    return callOrderApi(payload).catch(function (err) {
      var msg = String((err && err.message) || '');
      if (/unknown action|invalid action|unsupported/i.test(msg)) {
        return callOrderApi(Object.assign({}, payload, { action: 'removeCustomer' }));
      }
      throw err;
    });
  }

  function renderCustomerUnifiedForm(customer, editable) {
    var sec = byId('tkb-sec-customer-detail');
    if (!sec || !customer) return;
    var box = byId('tkb-cd-unified-form');
    if (!box) {
      box = document.createElement('div');
      box.id = 'tkb-cd-unified-form';
      box.style.cssText = 'margin-top:14px;padding:18px 20px;border:1.5px solid #cbd5e1;border-radius:14px;background:#f8fafc;box-shadow:0 8px 24px rgba(15,23,42,.05);';
      var histWrap = elCdHistoryTbody && elCdHistoryTbody.closest('section, .tkb-card, div');
      if (histWrap && histWrap.parentNode === sec) sec.insertBefore(box, histWrap);
      else sec.insertBefore(box, sec.firstChild);
    }

    var isCreate = Boolean(customer._isCreate);
    var isEdit = Boolean(editable) || isCreate;
    var inpStyle = 'width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font-size:13.5px;box-sizing:border-box;';
    var roStyle = 'background:#f1f5f9 !important;border-color:#e2e8f0 !important;color:#0f172a;';
    var canDelete = !isCreate && Boolean(customer.id || customer.uid || customer.phone);
    var splitAddr = splitProvinceAndAddress(customer.province || '', customer.address || '');

    box.style.borderColor = isEdit ? '#93c5fd' : '#cbd5e1';
    box.style.background = isEdit ? '#f0f7ff' : '#f8fafc';

    box.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid #cbd5e1;padding-bottom:12px;margin-bottom:14px;">' +
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<button type="button" id="tkb-cd-back-btn" style="padding:7px 12px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:8px;font-weight:700;cursor:pointer;">← Danh sách</button>' +
          '<strong style="font-size:16px;color:#0f172a;">' + esc(isCreate ? 'Thêm khách hàng mới' : (customer.name || 'Khách lẻ')) + '</strong>' +
          '<span style="padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700;background:' + (isEdit ? '#dbeafe;color:#1d4ed8' : '#e2e8f0;color:#475569') + ';">' + (isCreate ? 'Tạo mới' : (isEdit ? 'Đang sửa' : 'Chi tiết khách hàng')) + '</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span id="tkb-cd-form-msg" style="font-size:12.5px;font-weight:700;"></span>' +
          (!isEdit
            ? '<button type="button" id="tkb-cd-toggle-edit" style="padding:8px 14px;border:1.5px solid #d97706;background:#f59e0b;color:#fff;border-radius:8px;font-weight:700;cursor:pointer;">' + (customer.id ? 'Sửa khách hàng' : 'Lưu vào danh bạ') + '</button>'
            : '<button type="button" id="tkb-cd-cancel-edit" style="padding:8px 14px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:8px;font-weight:700;cursor:pointer;">Hủy</button>' +
              '<button type="button" id="tkb-cd-save-edit" style="padding:8px 18px;border:0;background:#185c98;color:#fff;border-radius:8px;font-weight:700;cursor:pointer;">Lưu thay đổi</button>'
          ) +
          (canDelete
            ? '<button type="button" id="tkb-cd-delete-btn" style="padding:8px 12px;border-radius:8px;border:1.5px solid #fca5a5;background:#fef2f2;color:#dc2626;font-weight:700;cursor:pointer;">Xóa khách</button>'
            : '') +
        '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,minmax(120px,1fr));gap:10px;margin-bottom:14px;">' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;"><div style="font-size:11px;color:#64748b;font-weight:700;">HẠNG KHÁCH</div><div style="margin-top:4px;">' + renderCustomerRankBadge(customer) + '</div></div>' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;"><div style="font-size:11px;color:#64748b;font-weight:700;">SỐ ĐƠN HÀNG</div><div style="font-size:17px;font-weight:800;color:#0f172a;margin-top:2px;">' + (customer.orderCount || 0) + '</div></div>' +
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;"><div style="font-size:11px;color:#64748b;font-weight:700;">TỔNG CHI TIÊU</div><div style="font-size:17px;font-weight:800;color:#dc2626;margin-top:2px;">' + esc(money(customer.spent || 0)) + '</div></div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;">' +
        '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Họ tên *<input id="tkb-cd-f-name" type="text" value="' + esc(customer.name || '') + '"' + (isEdit ? '' : ' readonly') + ' style="' + inpStyle + (isEdit ? '' : roStyle) + '" /></label>' +
        '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Số điện thoại *<input id="tkb-cd-f-phone" type="text" value="' + esc(formatPhone(customer.phone || '')) + '"' + (isEdit ? '' : ' readonly') + ' style="' + inpStyle + (isEdit ? '' : roStyle) + '" /></label>' +
        '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Email<input id="tkb-cd-f-email" type="email" value="' + esc(customer.email || '') + '"' + (isEdit ? '' : ' readonly') + ' style="' + inpStyle + (isEdit ? '' : roStyle) + '" /></label>' +
        '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;">Tỉnh / Thành phố<select id="tkb-cd-f-province"' + (isEdit ? '' : ' disabled') + ' style="' + inpStyle + (isEdit ? '' : roStyle) + '">' + buildProvinceOptionsHtml(splitAddr.province) + '</select></label>' +
        '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;grid-column:span 2;">Địa chỉ chi tiết<input id="tkb-cd-f-address" type="text" value="' + esc(splitAddr.address) + '"' + (isEdit ? '' : ' readonly') + ' style="' + inpStyle + (isEdit ? '' : roStyle) + '" /></label>' +
        '<label style="display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;grid-column:1/-1;">Ghi chú<textarea id="tkb-cd-f-note" rows="2"' + (isEdit ? '' : ' readonly') + ' style="' + inpStyle + 'resize:vertical;' + (isEdit ? '' : roStyle) + '">' + esc(customer.note || '') + '</textarea></label>' +
      '</div>';

hideDuplicateCustomerDetailCards();

    /* ===== SỔ ĐỊA CHỈ KHÁCH HÀNG (TỐI ĐA 9) ===== */
    if (!isCreate) {
      var addrPanel = document.createElement('div');
      addrPanel.id = 'tkb-cd-addr-panel';
      addrPanel.style.cssText = 'margin-top:16px;padding-top:14px;border-top:1px dashed #cbd5e1;';
      addrPanel.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<strong style="font-size:13.5px;color:#185c98;">Sổ địa chỉ nhận hàng (<span id="tkb-cd-addr-cnt">0</span>/9)</strong>' +
          '<button type="button" id="tkb-cd-addr-add" style="padding:6px 11px;border:1px solid #2563eb;background:#eff6ff;color:#1d4ed8;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;">+ Thêm địa chỉ</button>' +
        '</div>' +
        '<div id="tkb-cd-addr-list" style="display:flex;flex-direction:column;gap:7px;"></div>' +
        '<div id="tkb-cd-addr-msg" style="font-size:12px;font-weight:700;margin-top:6px;"></div>';
      box.appendChild(addrPanel);

      var cOwner = { customerId: customer.id || '', uid: customer.uid || '' };
      var cAddrs = [];
      var editingId = '';
      var listBox = addrPanel.querySelector('#tkb-cd-addr-list');
      var cntEl = addrPanel.querySelector('#tkb-cd-addr-cnt');
      var mEl = addrPanel.querySelector('#tkb-cd-addr-msg');
      var addBtn = addrPanel.querySelector('#tkb-cd-addr-add');

      function setCustomerFormEditState(enabled) {
        ['tkb-cd-f-name', 'tkb-cd-f-phone', 'tkb-cd-f-email', 'tkb-cd-f-address', 'tkb-cd-f-note'].forEach(function (id) {
          var el = byId(id);
          if (!el) return;
          el.readOnly = !enabled;
          el.style.background = enabled ? '#fff' : '#f1f5f9';
          el.style.borderColor = enabled ? '#cbd5e1' : '#e2e8f0';
        });
        var prov = byId('tkb-cd-f-province');
        if (prov) {
          prov.disabled = !enabled;
          prov.style.background = enabled ? '#fff' : '#f1f5f9';
          prov.style.borderColor = enabled ? '#cbd5e1' : '#e2e8f0';
        }
      }

      function renderAdminAddrs() {
        cntEl.textContent = cAddrs.length;
        if (!cAddrs.length) {
          listBox.innerHTML = '<div style="font-size:12px;color:#64748b;">Chưa có địa chỉ nào trong sổ địa chỉ.</div>';
          return;
        }
        listBox.innerHTML = cAddrs.map(function (a) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;background:#fff;border:1px solid ' + (a.isDefault ? '#2563eb' : '#e2e8f0') + ';border-radius:8px;flex-wrap:wrap;">' +
            '<div style="flex:1 1 200px;min-width:0;"><strong style="font-size:12.5px;color:#0f172a;">' + esc(a.name) + ' · ' + esc(a.phone) + (a.isDefault ? ' <span style="font-size:10.5px;padding:1px 7px;border-radius:999px;background:#dbeafe;color:#1d4ed8;">Mặc định</span>' : '') + '</strong><div style="font-size:12px;color:#475569;">' + esc(combineFullAddress(a.province, a.address)) + '</div></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (!a.isDefault ? '<button type="button" data-ad-def="' + esc(a.id) + '" style="padding:4px 8px;font-size:11.5px;font-weight:700;border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;border-radius:6px;cursor:pointer;">Đặt mặc định</button>' : '') +
              '<button type="button" data-ad-edit="' + esc(a.id) + '" style="padding:4px 8px;font-size:11.5px;font-weight:700;border:1px solid #fcd34d;background:#fffbeb;color:#b45309;border-radius:6px;cursor:pointer;">Sửa</button>' +
              '<button type="button" data-ad-del="' + esc(a.id) + '" style="padding:4px 8px;font-size:11.5px;font-weight:700;border:1px solid #fca5a5;background:#fef2f2;color:#dc2626;border-radius:6px;cursor:pointer;">Xóa</button>' +
            '</div></div>';
        }).join('');
      }

      function loadAdminAddrs() {
        callOrderApi(Object.assign({ action: 'listCustomerAddresses' }, cOwner)).then(function (r) {
          cAddrs = r.addresses || [];
          renderAdminAddrs();
        }).catch(function (err) {
          mEl.style.color = '#b91c1c'; mEl.textContent = err.message;
        });
      }

      addBtn.onclick = function () {
        if (!editingId && cAddrs.length >= 9) {
          mEl.style.color = '#b91c1c';
          mEl.textContent = 'Mỗi khách hàng chỉ được lưu tối đa 9 địa chỉ nhận hàng. Vui lòng xóa hoặc sửa địa chỉ cũ.';
          return;
        }
        var nameVal = (byId('tkb-cd-f-name') ? byId('tkb-cd-f-name').value : '').trim();
        var phoneVal = (byId('tkb-cd-f-phone') ? byId('tkb-cd-f-phone').value : '').trim();
        var provVal = (byId('tkb-cd-f-province') ? byId('tkb-cd-f-province').value : '').trim();
        var addrVal = (byId('tkb-cd-f-address') ? byId('tkb-cd-f-address').value : '').trim();
        if (!nameVal || !phoneVal || !addrVal) {
          mEl.style.color = '#b91c1c';
          mEl.textContent = 'Vui lòng nhập đầy đủ họ tên, SĐT và địa chỉ chi tiết.';
          return;
        }
        var payload = {
          id: editingId || '',
          name: nameVal,
          phone: phoneVal,
          province: provVal,
          address: addrVal,
          isDefault: cAddrs.length === 0
        };
        addBtn.disabled = true;
        callOrderApi(Object.assign({ action: 'saveCustomerAddress', address: payload }, cOwner)).then(function (r) {
          cAddrs = r.addresses || [];
          var wasEdit = !!editingId;
          editingId = '';
          addBtn.textContent = '+ Thêm địa chỉ';
          mEl.style.color = '#15803d';
          mEl.textContent = wasEdit ? 'Đã cập nhật địa chỉ.' : 'Đã thêm địa chỉ mới.';
          renderAdminAddrs();
        }).catch(function (err) {
          mEl.style.color = '#b91c1c'; mEl.textContent = err.message;
        }).finally(function () {
          addBtn.disabled = false;
        });
      };

      listBox.onclick = function (e) {
        var dBtn = e.target.closest('[data-ad-def]');
        var eBtn = e.target.closest('[data-ad-edit]');
        var xBtn = e.target.closest('[data-ad-del]');
        if (dBtn) {
          callOrderApi(Object.assign({ action: 'setDefaultCustomerAddress', addressId: dBtn.getAttribute('data-ad-def') }, cOwner)).then(function (r) {
            cAddrs = r.addresses || [];
            mEl.style.color = '#15803d'; mEl.textContent = 'Đã đặt mặc định.';
            renderAdminAddrs();
          }).catch(function (err) { mEl.style.color = '#b91c1c'; mEl.textContent = err.message; });
        } else if (eBtn) {
          var found = cAddrs.find(function (a) { return a.id === eBtn.getAttribute('data-ad-edit'); });
          if (found) {
            setCustomerFormEditState(true);
            var splitA = splitProvinceAndAddress(found.province || '', found.address || '');
            if (byId('tkb-cd-f-name')) byId('tkb-cd-f-name').value = found.name || '';
            if (byId('tkb-cd-f-phone')) byId('tkb-cd-f-phone').value = formatPhone(found.phone || '');
            if (byId('tkb-cd-f-province')) byId('tkb-cd-f-province').innerHTML = buildProvinceOptionsHtml(splitA.province);
            if (byId('tkb-cd-f-address')) byId('tkb-cd-f-address').value = splitA.address;
            editingId = found.id;
            addBtn.textContent = 'Lưu sửa địa chỉ';
            mEl.style.color = '#1d4ed8';
            mEl.textContent = 'Đang sửa địa chỉ — chỉnh trên form khách hàng rồi nhấn "Lưu sửa địa chỉ".';
          }
        } else if (xBtn) {
          if (!window.confirm('Xóa địa chỉ này?')) return;
          callOrderApi(Object.assign({ action: 'deleteCustomerAddress', addressId: xBtn.getAttribute('data-ad-del') }, cOwner)).then(function (r) {
            cAddrs = r.addresses || [];
            if (editingId === xBtn.getAttribute('data-ad-del')) {
              editingId = '';
              addBtn.textContent = '+ Thêm địa chỉ';
            }
            mEl.style.color = '#15803d'; mEl.textContent = 'Đã xóa địa chỉ.';
            renderAdminAddrs();
          }).catch(function (err) { mEl.style.color = '#b91c1c'; mEl.textContent = err.message; });
        }
      };

      loadAdminAddrs();
    }

    box.querySelector('#tkb-cd-back-btn').onclick = function () {
      emitShowSection('customers', 'customers', true, 'customers');
    };

    var toggleBtn = box.querySelector('#tkb-cd-toggle-edit');
    if (toggleBtn) toggleBtn.onclick = function () { renderCustomerUnifiedForm(customer, true); };

    var cancelBtn = box.querySelector('#tkb-cd-cancel-edit');
    if (cancelBtn) cancelBtn.onclick = function () {
      if (isCreate) emitShowSection('customers', 'customers', true, 'customers');
      else renderCustomerUnifiedForm(customer, false);
    };

    var delBtn = box.querySelector('#tkb-cd-delete-btn');
    if (delBtn) delBtn.onclick = function () {
      if (!window.confirm('Xóa khách hàng "' + (customer.name || customer.id) + '" khỏi danh bạ?')) return;
      delBtn.disabled = true;
      deleteCustomerApi(customer).then(function () {
        delete cusSelectedMap[customer.key];
        if (customer.id) {
          savedCustomers = savedCustomers.filter(function (sc) { return String(sc.id) !== String(customer.id); });
        }
        clearOrdersCache();
        setMsg('success', 'Đã xóa khách hàng.', 3500);
        return loadOrders(true).then(function () {
          emitShowSection('customers', 'customers', true, 'customers');
        });
      }).catch(function (err) {
        delBtn.disabled = false;
        var m = box.querySelector('#tkb-cd-form-msg');
        if (m) { m.style.color = '#b91c1c'; m.textContent = 'Lỗi: ' + (err && err.message || err); }
      });
    };

    var saveBtn = box.querySelector('#tkb-cd-save-edit');
    if (saveBtn) saveBtn.onclick = function () {
      var provinceVal = (byId('tkb-cd-f-province').value || '').trim();
      var addrDetail = byId('tkb-cd-f-address').value.trim();
      var payload = {
        id: customer.id || '',
        name: byId('tkb-cd-f-name').value.trim(),
        phone: byId('tkb-cd-f-phone').value.trim(),
        email: byId('tkb-cd-f-email').value.trim(),
        province: provinceVal,
        address: combineFullAddress(provinceVal, addrDetail),
        note: byId('tkb-cd-f-note').value.trim()
      };
      var m = box.querySelector('#tkb-cd-form-msg');
      if (!payload.name || !payload.phone) {
        if (m) { m.style.color = '#b91c1c'; m.textContent = 'Vui lòng nhập họ tên và số điện thoại.'; }
        return;
      }
      saveBtn.disabled = true;
      if (m) { m.style.color = '#1d4ed8'; m.textContent = 'Đang lưu...'; }
      callOrderApi({ action: 'saveCustomer', customer: payload }).then(function (res) {
        var savedId = (res && (res.customerId || res.id)) || customer.id || '';
        return loadSavedCustomers(true).then(function () {
          clearOrdersCache();
          return loadOrders(true).then(function () {
            var nextKey = savedId ? ('customer:' + savedId) : customer.key;
            var updated = findCustomer(nextKey) || Object.assign({}, customer, payload, { id: savedId, key: nextKey });
            renderCustomerDetail(updated.key, false);
            var m2 = byId('tkb-cd-form-msg');
            if (m2) { m2.style.color = '#15803d'; m2.textContent = '✓ Đã lưu khách hàng'; }
            setMsg('success', 'Đã lưu khách hàng.', 3500);
          });
        });
      }).catch(function (err) {
        saveBtn.disabled = false;
        if (m) { m.style.color = '#b91c1c'; m.textContent = 'Lỗi: ' + (err && err.message || err); }
      });
    };
  }

  function openCreateCustomerForm() {
    if (!requireAdmin()) return;
    var draft = { key: 'draft:new', name: 'Khách hàng mới', phone: '', email: '', province: '', address: '', note: '', orderCount: 0, spent: 0, _isCreate: true };
    activeCustomerKey = draft.key;
    setTextClean(elCdName, draft.name);
    if (elCdRank) elCdRank.innerHTML = renderCustomerRankBadge(draft);
    setTextClean(elCdOrders, '0');
    setTextClean(elCdSpent, money(0));
    setTextClean(elCdPhone, '--');
    setTextClean(elCdEmail, '--');
    setTextClean(elCdUid, '--');
    setTextClean(elCdUserEmail, '--');
    if (elCdHistoryCount) setTextClean(elCdHistoryCount, '0 đơn');
    if (elCdHistoryTbody) elCdHistoryTbody.innerHTML = '<tr><td colspan="5">Chưa có lịch sử đơn hàng.</td></tr>';
    renderCustomerUnifiedForm(draft, true);
    emitShowSection('customer-detail', 'customers', false, 'customer');
  }

  function patchCustomerUI() {
    compactOrdersHeader();
    hideDuplicateCustomerDetailCards();
    var sec = byId('tkb-sec-customer-detail');
    if (sec && !sec.hidden && activeCustomerKey && !byId('tkb-cd-unified-form')) {
      var c = findCustomer(activeCustomerKey);
      if (c) renderCustomerUnifiedForm(c, false);
    }
  }

  var _origRenderCustomerDetail = renderCustomerDetail;
  renderCustomerDetail = function (key, updateHash) {
    _origRenderCustomerDetail(key, updateHash);
    patchCustomerUI();
  };

  /* =========================================
     INIT
  ========================================= */
  ensureAdminPrintFont();
  organizeOrdersToolbar();
  ensureBulkAndPaginationUI();
  syncOrdersHash();
  installManualUI();
  compactOrdersHeader();
  ensureCustomerActionsAndBulkBar();
  ensureUnifiedOrderForm();
  renderTabCounts();
  syncOverview();
  updateFilterMeta(0);

  if (isAuthorized()) {
    loadOrders(false);
  } else {
    clearProtectedOrderData();
  }
})();
