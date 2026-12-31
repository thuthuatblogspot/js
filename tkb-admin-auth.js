(function () {
  'use strict';

  var root = document.getElementById('tkb-admin');
  if (!root || root.dataset.authInitialized === 'true') return;
  root.dataset.authInitialized = 'true';

  var CONFIG = {
    blogId: '1452417794068999357',
    baseUrl: 'https://www.thietkeblogspot.com',
    loginPath: '/p/login.html',
    accountPath: '/p/tai-khoan.html',
    sdkVersion: '10.14.1',
    sdkTimeout: 8000,
    redirectDelay: 1800,
    authTimeout: 9000,
    hintTtlMs: 1800000,
    googleClientId: '988319737382-ih7mbjp8rh0u12he1saleri2ou8e5pin.apps.googleusercontent.com',
    bloggerScope: 'https://www.googleapis.com/auth/blogger',
    gisSrc: 'https://accounts.google.com/gsi/client'
  };

  var firebaseConfig = {
    apiKey: 'AIzaSyC02FR2SONneONqhAr3A2GgE7kDebd8kjc',
    authDomain: 'thietkeblogspot-1afe8.firebaseapp.com',
    projectId: 'thietkeblogspot-1afe8',
    storageBucket: 'thietkeblogspot-1afe8.firebasestorage.app',
    messagingSenderId: '80386983873',
    appId: '1:80386983873:web:029c25081b862cdddf1140'
  };

  var LOGIN_URL = CONFIG.baseUrl + CONFIG.loginPath;
  var ACCOUNT_URL = CONFIG.baseUrl + CONFIG.accountPath;
  var HINT_KEY = 'tkb_adm_hint_' + firebaseConfig.projectId;

  var auth = null;
  var currentUser = null;
  var authorized = false;
  var signingOut = false;
  var redirecting = false;
  var authVersion = 0;
  var authTimer = null;
  var redirectTimer = null;
  var redirectInterval = null;
  var observer = null;
  var unsubscribe = null;
  var sdkPromises = Object.create(null);

  var byId = function (id) { return document.getElementById(id); };
  var elMsg = byId('tkb-adm-msg');
  var elLoading = byId('tkb-adm-loading');
  var elOut = byId('tkb-adm-signed-out');
  var elIn = byId('tkb-adm-signed-in');
  var elAccountLink = byId('tkb-adm-account-link');
  var elLogout = byId('tkb-adm-logout');

  document.documentElement.classList.add('tkb-admin-lock');
  if (root.parentElement !== document.body) document.body.appendChild(root);

  function clearTimers() {
    clearTimeout(authTimer); clearTimeout(redirectTimer); clearInterval(redirectInterval);
    authTimer = redirectTimer = redirectInterval = null;
  }

  function readHint() {
    try {
      var raw = sessionStorage.getItem(HINT_KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || !d.exp || Date.now() > d.exp) { sessionStorage.removeItem(HINT_KEY); return null; }
      return d;
    } catch (e) { return null; }
  }

  function writeHint(user) {
    try {
      if (user && user.uid) sessionStorage.setItem(HINT_KEY, JSON.stringify({ uid: user.uid, exp: Date.now() + CONFIG.hintTtlMs }));
    } catch (e) {}
  }

  function clearHint() { try { sessionStorage.removeItem(HINT_KEY); } catch (e) {} }

  function lockPage() {
    root.style.visibility = 'hidden';
    root.style.pointerEvents = 'none';
    root.setAttribute('aria-hidden', 'true');
    root.dataset.tkbAccess = 'locked';
    root.setAttribute('inert', '');
  }

  function unlockPage() {
    if (!currentUser || !authorized || signingOut) return;
    clearTimers();
    root.style.visibility = '';
    root.style.pointerEvents = '';
    root.removeAttribute('inert');
    root.setAttribute('aria-hidden', 'false');
    root.dataset.tkbAccess = 'authorized';
    hideNotice();
    if (elMsg) elMsg.hidden = true;
    if (elOut) elOut.hidden = true;
    if (elLoading) elLoading.hidden = true;
  }

  lockPage();

  function hideChromeElement(el) {
    if (!el || el.nodeType !== 1 || el === root || el.id === 'tkb-adm-notice') return;
    if (['SCRIPT', 'STYLE', 'LINK', 'IFRAME', 'NOSCRIPT'].indexOf(el.tagName) !== -1) return;
    el.classList.add('tkb-hidden-by-admin');
  }

  Array.prototype.forEach.call(document.body.children, hideChromeElement);
  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(function (records) {
      records.forEach(function (r) { Array.prototype.forEach.call(r.addedNodes, hideChromeElement); });
    });
    observer.observe(document.body, { childList: true });
  }

  var notice = byId('tkb-adm-notice');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'tkb-adm-notice';
    notice.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.96);color:#f8fafc;font:500 15px/1.5 system-ui,sans-serif;';
    var card = document.createElement('div');
    card.style.cssText = 'box-sizing:border-box;max-width:420px;width:100%;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.35);';
    var barWrap = document.createElement('div');
    barWrap.style.cssText = 'height:3px;width:100%;background:#0f172a;border-radius:999px;overflow:hidden;margin:0 0 14px;';
    barWrap.innerHTML = '<div style="height:100%;width:45%;background:linear-gradient(90deg,#2563eb,#38bdf8);border-radius:999px;animation:tkbAuthBar 1.05s ease-in-out infinite;"></div>';
    if (!document.getElementById('tkb-auth-bar-anim')) {
      var stAnim = document.createElement('style');
      stAnim.id = 'tkb-auth-bar-anim';
      stAnim.textContent = '@keyframes tkbAuthBar{0%{transform:translateX(-100%)}50%{transform:translateX(140%)}100%{transform:translateX(260%)}}';
      document.head.appendChild(stAnim);
    }
    card.appendChild(barWrap);
    card.innerHTML += '<div id="tkb-adm-notice-title" style="font-weight:700;font-size:18px;margin-bottom:8px;">Xác thực quản trị</div><div id="tkb-adm-notice-desc" style="color:#cbd5e1;font-size:14px;margin-bottom:16px;white-space:pre-line;"></div><div id="tkb-adm-notice-actions" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;"></div>';
    notice.appendChild(card);
    document.body.appendChild(notice);
  }

  function setNotice(desc, buttons) {
    notice.style.display = 'flex';
    var d = byId('tkb-adm-notice-desc');
    var a = byId('tkb-adm-notice-actions');
    if (d) d.textContent = desc || '';
    if (a) {
      a.textContent = '';
      (buttons || []).forEach(function (item) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = item.label;
        b.style.cssText = 'padding:10px 16px;border:0;border-radius:8px;cursor:pointer;font-weight:600;font-size:14px;' + (item.primary ? 'background:#2563eb;color:#fff;' : 'background:#334155;color:#fff;');
        b.addEventListener('click', item.onClick);
        a.appendChild(b);
      });
    }
  }

  function hideNotice() { notice.style.display = 'none'; }

  function loadScript(src) {
    if (sdkPromises[src]) return sdkPromises[src];
    sdkPromises[src] = new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing && existing.dataset.tkbLoaded === 'true') return resolve();
      var script = existing || document.createElement('script');
      script.src = src;
      script.async = true;
      var timer = setTimeout(function () { reject(new Error('Timeout')); }, CONFIG.sdkTimeout);
      script.addEventListener('load', function () { clearTimeout(timer); script.dataset.tkbLoaded = 'true'; resolve(); });
      script.addEventListener('error', function () { clearTimeout(timer); reject(new Error('Load error')); });
      if (!existing) document.head.appendChild(script);
    });
    return sdkPromises[src];
  }

  function ensureFirebaseAuth() {
    if (window.firebase && typeof window.firebase.auth === 'function') return Promise.resolve();
    var base = 'https://www.gstatic.com/firebasejs/' + CONFIG.sdkVersion + '/';
    var appReady = window.firebase && typeof window.firebase.initializeApp === 'function';
    return (appReady ? Promise.resolve() : loadScript(base + 'firebase-app-compat.js'))
      .then(function () { return loadScript(base + 'firebase-auth-compat.js'); });
  }

  function getFirebaseAuth() {
    var fb = window.firebase;
    var app = fb.apps.find(function (a) { return a.options.projectId === firebaseConfig.projectId; }) || fb.initializeApp(firebaseConfig);
    return app.auth();
  }

  function resolveIsAdmin(user) {
    if (!user || !user.emailVerified) return Promise.resolve(false);
    return user.getIdTokenResult(false).then(function (r) {
      var c = r.claims || {};
      if (c.admin === true || c.role === 'admin') return true;
      return user.getIdTokenResult(true).then(function (r2) {
        var c2 = r2.claims || {};
        return c2.admin === true || c2.role === 'admin';
      });
    });
  }

  function emitAuthEvent(reason) {
    document.dispatchEvent(new CustomEvent('tkb:admin-auth', {
      detail: { authorized: Boolean(authorized && currentUser && !signingOut), user: authorized ? currentUser : null, reason: reason }
    }));
  }

  function setUserUi(user) {
    if (elOut) elOut.hidden = true;
    if (elIn) elIn.hidden = false;
    if (elAccountLink) elAccountLink.hidden = true;
    var avatar = byId('tkb-adm-avatar');
    var name = byId('tkb-adm-name');
    var email = byId('tkb-adm-email');
    var uid = byId('tkb-adm-uid');
    if (avatar && user.photoURL && /^https:/i.test(user.photoURL)) { avatar.src = user.photoURL; avatar.hidden = false; }
    if (name) name.textContent = user.displayName || 'Admin';
    if (email) email.textContent = user.email || '';
    if (uid) uid.textContent = 'UID: ' + user.uid;
  }

  function showLoginRequired() {
    clearHint(); lockPage(); clearTimers();
    var secondsLeft = Math.max(1, Math.ceil(CONFIG.redirectDelay / 1000));
    var render = function () { setNotice('Vui lòng đăng nhập để truy cập trang quản trị.\nĐang chuyển hướng sau ' + secondsLeft + ' giây...', []); };
    render();
    redirectInterval = setInterval(function () {
      if (authorized || signingOut || redirecting) return clearTimers();
      secondsLeft = Math.max(1, secondsLeft - 1);
      render();
    }, 1000);
    redirectTimer = setTimeout(function () {
      if (!authorized && !signingOut && !redirecting) { redirecting = true; location.replace(LOGIN_URL); }
    }, CONFIG.redirectDelay);
  }

  function applyAuthState(user) {
    if (signingOut) return;
    var version = ++authVersion;
    authorized = false;
    currentUser = null;
    lockPage();
    if (!user) { emitAuthEvent('signed-out'); showLoginRequired(); return; }
    var hint = readHint();
    if (!(hint && hint.uid === user.uid)) setNotice('Đang kiểm tra quyền quản trị...');
    resolveIsAdmin(user).then(function (allowed) {
      if (version !== authVersion || signingOut) return;
      if (!allowed) {
        clearHint(); emitAuthEvent('forbidden');
        if (elAccountLink) elAccountLink.hidden = false;
        setNotice('Tài khoản chưa được cấp quyền quản trị.', [{ label: 'Về tài khoản', primary: true, onClick: function () { location.replace(ACCOUNT_URL); } }]);
        return;
      }
      currentUser = user; authorized = true; writeHint(user);
      setUserUi(user); unlockPage(); emitAuthEvent('authorized');
    }).catch(function () {
      setNotice('Không thể xác minh quyền quản trị.', [{ label: 'Thử lại', primary: true, onClick: function () { location.reload(); } }]);
    });
  }

  function logout() {
    if (signingOut) return;
    signingOut = true; clearHint(); lockPage();
    setNotice('Đang đóng phiên quản trị...');
    (auth ? auth.signOut() : Promise.resolve()).finally(function () { location.replace(LOGIN_URL); });
  }

  window.tkbAdminAuth = {
    blogId: CONFIG.blogId,
    loginPageUrl: LOGIN_URL,
    isAuthorized: function () { return Boolean(authorized && currentUser && !signingOut); },
    getUser: function () { return authorized ? currentUser : null; },
    requireAdmin: function () { if (this.isAuthorized()) return true; showLoginRequired(); return false; },
    logout: logout,
    destroy: function () { clearTimers(); if (observer) observer.disconnect(); if (typeof unsubscribe === 'function') unsubscribe(); }
  };

  if (elLogout) elLogout.addEventListener('click', function (e) { e.preventDefault(); logout(); });

  if (!readHint()) setNotice('Đang kết nối hệ thống xác thực...');
  authTimer = setTimeout(function () {
    if (authorized || signingOut) return;
    setNotice('Kết nối quá thời gian.', [{ label: 'Thử lại', primary: true, onClick: function () { location.reload(); } }]);
  }, CONFIG.authTimeout);

  ensureFirebaseAuth().then(function () {
    auth = getFirebaseAuth();
    unsubscribe = auth.onAuthStateChanged(applyAuthState, function () {
      setNotice('Không thể kiểm tra phiên đăng nhập.', [{ label: 'Thử lại', primary: true, onClick: function () { location.reload(); } }]);
    });
  }).catch(function () {
    setNotice('Không tải được Firebase Auth.', [{ label: 'Thử lại', primary: true, onClick: function () { location.reload(); } }]);
  });
})();
