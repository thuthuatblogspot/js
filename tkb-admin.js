/* =====================================
   PART 1: TKB ADMIN AUTH (from login.txt)
   ===================================== */
(function () {
  'use strict';

  var root = document.getElementById('tkb-admin');
  if (!root || root.dataset.authInitialized === 'true') return;
  root.dataset.authInitialized = 'true';

  /* =====================================
1. CONFIGURATION
  ===================================== */

  var CONFIG = {
    blogId: '1452417794068999357',
    baseUrl: 'https://www.thietkeblogspot.com',
    loginPath: '/p/login.html',
    accountPath: '/p/tai-khoan.html',
    sdkVersion: '10.14.1',
    sdkTimeout: 15000,
    redirectDelay: 3500,
    authTimeout: 20000,
    hintTtlMs: 900000,
    googleClientId: '988319737382-ih7mbjp8rh0u12he1saleri2ou8e5pin.apps.googleusercontent.com',
    bloggerScope: 'https://www.googleapis.com/auth/blogger',
    gisSrc: 'https://accounts.google.com/gsi/client'
  };

  var AUTH_NOTICE_TITLE = 'Xác thực quản trị';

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
  var tokenPromise = null;
  var bloggerTokenState = { token: '', exp: 0, uid: '' };
  var bloggerTokenPromise = null;
  var authTimer = null;
  var redirectTimer = null;
  var redirectInterval = null;
  var observer = null;
  var unsubscribe = null;

  var byId = function (id) {
    return document.getElementById(id);
  };

  var elMsg = byId('tkb-adm-msg');
  var elLoading = byId('tkb-adm-loading');
  var elOut = byId('tkb-adm-signed-out');
  var elIn = byId('tkb-adm-signed-in');
  var elLogin = byId('tkb-adm-login');
  var elAccountLink = byId('tkb-adm-account-link');
  var elLogout = byId('tkb-adm-logout');

  document.documentElement.classList.add('tkb-admin-lock');

  if (root.parentElement !== document.body) {
    document.body.appendChild(root);
  }

  function normalizePath(path) {
    var p = String(path || '/').replace(/\/+$/, '');
    return p || '/';
  }

  function clearTimers() {
    if (authTimer) {
      clearTimeout(authTimer);
      authTimer = null;
    }
    if (redirectTimer) {
      clearTimeout(redirectTimer);
      redirectTimer = null;
    }
    if (redirectInterval) {
      clearInterval(redirectInterval);
      redirectInterval = null;
    }
  }

  function clearBloggerToken() {
    bloggerTokenState = { token: '', exp: 0, uid: '' };
    bloggerTokenPromise = null;
  }

  /* =====================================
1B. UX HINT (NON-AUTHORITATIVE)
  ===================================== */

  function readHint() {
    try {
      var raw = sessionStorage.getItem(HINT_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !data.exp || Date.now() > data.exp) {
        sessionStorage.removeItem(HINT_KEY);
        return null;
      }
      return data;
    } catch (e) {
      return null;
    }
  }

  function writeHint(user) {
    try {
      if (!user || !user.uid) return;
      sessionStorage.setItem(HINT_KEY, JSON.stringify({
        uid: user.uid,
        exp: Date.now() + CONFIG.hintTtlMs
      }));
    } catch (e) {}
  }

  function clearHint() {
    try {
      sessionStorage.removeItem(HINT_KEY);
    } catch (e) {}
  }

  var initialHint = readHint();

  /* =====================================
2. LOCK / UNLOCK
  ===================================== */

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

  /* =====================================
3. HIDE BLOGGER THEME
  ===================================== */

  function hideChromeElement(el) {
    if (!el || el.nodeType !== 1) return;
    if (el === root || el.id === 'tkb-adm-notice') return;

    var tag = el.tagName;

    if (
      tag === 'SCRIPT' ||
      tag === 'STYLE' ||
      tag === 'LINK' ||
      tag === 'IFRAME' ||
      tag === 'NOSCRIPT'
    ) return;

    el.classList.add('tkb-hidden-by-admin');
  }

  function hideChrome() {
    Array.prototype.forEach.call(
      document.body.children,
      hideChromeElement
    );
  }

  hideChrome();

  if (typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        Array.prototype.forEach.call(
          record.addedNodes,
          hideChromeElement
        );
      });
    });

    observer.observe(document.body, {
      childList: true
    });
  }

  /* =====================================
4. NOTICE / STATUS UI
  ===================================== */

  var notice = byId('tkb-adm-notice');

  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'tkb-adm-notice';
    notice.setAttribute('role', 'status');
    notice.setAttribute('aria-live', 'polite');

    notice.style.cssText =
      'position:fixed;inset:0;z-index:2147483647;' +
      'display:none;align-items:center;justify-content:center;' +
      'padding:24px;background:rgba(15,23,42,.96);' +
      'color:#f8fafc;font:500 15px/1.5 system-ui,sans-serif;';

    var card = document.createElement('div');

    card.style.cssText =
      'box-sizing:border-box;max-width:420px;width:100%;' +
      'background:#1e293b;border:1px solid #334155;' +
      'border-radius:16px;padding:24px;text-align:center;' +
      'box-shadow:0 20px 50px rgba(0,0,0,.35);';

    var title = document.createElement('div');
    title.id = 'tkb-adm-notice-title';
    title.style.cssText =
      'font-weight:700;font-size:18px;margin-bottom:8px;text-align:center;';

    var desc = document.createElement('div');
    desc.id = 'tkb-adm-notice-desc';
    desc.style.cssText =
      'color:#cbd5e1;font-size:14px;margin-bottom:16px;white-space:pre-line;text-align:center;';

    var actions = document.createElement('div');
    actions.id = 'tkb-adm-notice-actions';
    actions.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;justify-content:center;';

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(actions);
    notice.appendChild(card);
    document.body.appendChild(notice);
  }

  var noticeTitle = byId('tkb-adm-notice-title');
  var noticeDesc = byId('tkb-adm-notice-desc');
  var noticeActions = byId('tkb-adm-notice-actions');

  function setNotice(desc, buttons) {
    notice.style.display = 'flex';

    if (noticeTitle) {
      noticeTitle.style.textAlign = 'center';
      noticeTitle.textContent = AUTH_NOTICE_TITLE;
    }
    if (noticeDesc) {
      noticeDesc.style.whiteSpace = 'pre-line';
      noticeDesc.style.textAlign = 'center';
      noticeDesc.textContent = desc || '';
    }

    if (!noticeActions) return;

    noticeActions.textContent = '';

    (buttons || []).forEach(function (item) {
      var btn = document.createElement('button');

      btn.type = 'button';
      btn.textContent = item.label;

      btn.style.cssText =
        'padding:10px 16px;border:0;border-radius:8px;' +
        'cursor:pointer;font-weight:600;font-size:14px;' +
        (item.primary
          ? 'background:#2563eb;color:#fff;'
          : 'background:#334155;color:#fff;');

      btn.addEventListener('click', item.onClick);
      noticeActions.appendChild(btn);
    });
  }

  function hideNotice() {
    notice.style.display = 'none';
  }

  function showMsg(message, type) {
    if (!elMsg) return;

    elMsg.textContent = message;
    elMsg.className = 'tkb-msg ' + (type || 'info');
    elMsg.hidden = false;
  }

  function retryButton() {
    return {
      label: 'Thử lại',
      primary: true,
      onClick: function () {
        location.reload();
      }
    };
  }

  /* =====================================
5. SAFE REDIRECT
  ===================================== */

  function buildLoginUrl() {
    var baseOrigin = new URL(CONFIG.baseUrl).origin;
    var target = new URL(LOGIN_URL);

    var returnUrl = new URL(
      location.pathname + location.search,
      CONFIG.baseUrl
    );

    if (
      returnUrl.origin === baseOrigin &&
      normalizePath(returnUrl.pathname) !== normalizePath(CONFIG.loginPath)
    ) {
      target.searchParams.set('redirect', returnUrl.href);
    }

    return target.href;
  }

  function redirectToLogin(withReturn) {
    if (redirecting) return;

    if (normalizePath(location.pathname) === normalizePath(CONFIG.loginPath)) {
      return;
    }

    clearHint();
    clearTimers();
    redirecting = true;

    location.replace(
      withReturn ? buildLoginUrl() : LOGIN_URL
    );
  }

  function showLoginRequired() {
    clearHint();
    lockPage();

    if (elIn) elIn.hidden = true;
    if (elOut) elOut.hidden = true;
    if (elLoading) elLoading.hidden = true;

    clearTimers();

    var delay = Math.max(0, Number(CONFIG.redirectDelay) || 0);
    var secondsLeft = Math.max(1, Math.ceil(delay / 1000));

    var renderCountdown = function () {
      setNotice(
        'Vui lòng đăng nhập để truy cập trang quản trị.\nĐang chuyển hướng sau ' +
          secondsLeft +
          ' giây...',
        []
      );
    };

    renderCountdown();

    if (delay <= 0) {
      if (!authorized && !signingOut) {
        redirectToLogin(true);
      }
      return;
    }

    redirectInterval = setInterval(function () {
      if (authorized || signingOut || redirecting) {
        clearTimers();
        return;
      }

      secondsLeft = Math.max(1, secondsLeft - 1);
      renderCountdown();
    }, 1000);

    redirectTimer = setTimeout(function () {
      if (!authorized && !signingOut) {
        redirectToLogin(true);
      }
    }, delay);
  }

  /* =====================================
6. FIREBASE & GIS SDK LOADER
  ===================================== */

  var sdkPromises = {};

  function loadScript(src) {
    if (sdkPromises[src]) return sdkPromises[src];

    sdkPromises[src] = new Promise(function (resolve, reject) {
      var scripts = document.getElementsByTagName('script');
      var script = null;
      var timer = null;
      var finished = false;

      function finish(error) {
        if (finished) return;
        finished = true;

        clearTimeout(timer);

        if (script) {
          script.removeEventListener('load', onLoad);
          script.removeEventListener('error', onError);
        }

        if (error) reject(error);
        else resolve();
      }

      function onLoad() {
        if (script) script.dataset.tkbLoaded = 'true';
        finish();
      }

      function onError() {
        finish(new Error('Không tải được SDK.'));
      }

      for (var i = 0; i < scripts.length; i++) {
        if (scripts[i].src === src) {
          script = scripts[i];
          break;
        }
      }

      if (script && script.dataset.tkbLoaded === 'true') {
        resolve();
        return;
      }

      var isNew = !script;

      if (isNew) {
        script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.referrerPolicy = 'no-referrer';
      }

      script.addEventListener('load', onLoad);
      script.addEventListener('error', onError);

      timer = setTimeout(function () {
        finish(new Error('Quá thời gian tải SDK.'));
      }, CONFIG.sdkTimeout);

      if (isNew) {
        document.head.appendChild(script);
      }
    });

    return sdkPromises[src];
  }

  function ensureFirebaseAuth() {
    if (
      window.firebase &&
      typeof window.firebase.auth === 'function'
    ) {
      return Promise.resolve();
    }

    var base =
      'https://www.gstatic.com/firebasejs/' +
      CONFIG.sdkVersion + '/';

    var appReady = window.firebase &&
      typeof window.firebase.initializeApp === 'function';

    return (appReady
      ? Promise.resolve()
      : loadScript(base + 'firebase-app-compat.js')
    ).then(function () {
      return loadScript(base + 'firebase-auth-compat.js');
    }).then(function () {
      if (
        !window.firebase ||
        typeof window.firebase.auth !== 'function'
      ) {
        throw new Error('Firebase Auth không khả dụng.');
      }
    });
  }

  function ensureGisClient() {
    if (
      window.google &&
      window.google.accounts &&
      window.google.accounts.oauth2 &&
      typeof window.google.accounts.oauth2.initTokenClient === 'function'
    ) {
      return Promise.resolve();
    }

    return loadScript(CONFIG.gisSrc).then(function () {
      if (
        !window.google ||
        !window.google.accounts ||
        !window.google.accounts.oauth2
      ) {
        throw new Error('Google Identity Services không khả dụng.');
      }
    });
  }

  window.tkbEnsureFirebaseAuth = function (done) {
    ensureFirebaseAuth().then(function () {
      done(null);
    }).catch(function (error) {
      done(error);
    });
  };

  /* =====================================
7. FIREBASE PROJECT VALIDATION
  ===================================== */

  function getFirebaseAuth() {
    var fb = window.firebase;
    var app = null;

    for (var i = 0; i < fb.apps.length; i++) {
      if (
        fb.apps[i].options.projectId ===
        firebaseConfig.projectId
      ) {
        app = fb.apps[i];
        break;
      }
    }

    if (!app) {
      app = fb.initializeApp(firebaseConfig);
    }

    return app.auth();
  }

  /* =====================================
8. ADMIN PERMISSION
  ===================================== */

  function resolveIsAdmin(user) {
    if (!user || !user.emailVerified) {
      return Promise.resolve(false);
    }

    return user.getIdTokenResult(true)
      .then(function (result) {
        var claims = result.claims || {};

        return (
          claims.admin === true ||
          claims.role === 'admin'
        );
      });
  }

  /* =====================================
9. AUTH EVENT
  ===================================== */

  function emitAuthEvent(reason) {
    document.dispatchEvent(
      new CustomEvent('tkb:admin-auth', {
        detail: {
          authorized: Boolean(
            authorized && currentUser && !signingOut
          ),
          user: authorized ? currentUser : null,
          reason: reason || 'change'
        }
      })
    );
  }

  /* =====================================
10. USER PROFILE
  ===================================== */

  function isSafePhotoUrl(value) {
    try {
      var url = new URL(value);
      return url.protocol === 'https:';
    } catch (error) {
      return false;
    }
  }

  function setUserUi(user) {
    var avatar = byId('tkb-adm-avatar');
    var name = byId('tkb-adm-name');
    var email = byId('tkb-adm-email');
    var uid = byId('tkb-adm-uid');

    if (elOut) elOut.hidden = true;
    if (elIn) elIn.hidden = false;
    if (elAccountLink) elAccountLink.hidden = true;

    if (avatar) {
      if (isSafePhotoUrl(user.photoURL)) {
        avatar.src = user.photoURL;
        avatar.hidden = false;
      } else {
        avatar.removeAttribute('src');
        avatar.hidden = true;
      }
    }

    if (name) name.textContent = user.displayName || 'Admin';
    if (email) email.textContent = user.email || '';
    if (uid) uid.textContent = 'UID: ' + user.uid;
  }

  /* =====================================
11. RESET SESSION
  ===================================== */

  function resetAuthState(reason) {
    authVersion++;
    currentUser = null;
    authorized = false;
    tokenPromise = null;
    clearBloggerToken();

    if (
      reason === 'signed-out' ||
      reason === 'forbidden' ||
      reason === 'logout'
    ) {
      clearHint();
    }

    clearTimers();
    lockPage();

    if (elIn) elIn.hidden = true;
    if (elOut) elOut.hidden = true;
    if (elLoading) elLoading.hidden = true;

    var avatar = byId('tkb-adm-avatar');
    if (avatar) {
      avatar.removeAttribute('src');
      avatar.hidden = true;
    }

    ['tkb-adm-name', 'tkb-adm-email', 'tkb-adm-uid']
      .forEach(function (id) {
        var el = byId(id);
        if (el) el.textContent = '';
      });

    emitAuthEvent(reason);
  }

  /* =====================================
12. AUTH STATE HANDLER
  ===================================== */

  function applyAuthState(user) {
    if (signingOut) return;

    var version = ++authVersion;

    if (redirectTimer) {
      clearTimeout(redirectTimer);
      redirectTimer = null;
    }
    if (redirectInterval) {
      clearInterval(redirectInterval);
      redirectInterval = null;
    }

    authorized = false;
    currentUser = null;
    tokenPromise = null;
    clearBloggerToken();

    lockPage();

    if (elIn) elIn.hidden = true;
    if (elOut) elOut.hidden = true;
    if (elLoading) elLoading.hidden = false;

    if (!user) {
      resetAuthState('signed-out');
      showLoginRequired();
      return;
    }

    var hint = readHint();
    var matchesHint = Boolean(hint && hint.uid === user.uid);

    if (!matchesHint) {
      setNotice(
        'Đang kiểm tra quyền quản trị. Vui lòng đợi trong giây lát.'
      );
    }

    resolveIsAdmin(user).then(function (allowed) {
      if (version !== authVersion || signingOut) return;

      if (
        !auth ||
        !auth.currentUser ||
        auth.currentUser.uid !== user.uid
      ) return;

      if (!allowed) {
        resetAuthState('forbidden');

        if (elAccountLink) elAccountLink.hidden = false;

        showMsg('Tài khoản không có quyền Admin.', 'error');

        setNotice(
          'Tài khoản hiện tại chưa được cấp quyền quản trị.',
          [{
            label: 'Đổi tài khoản',
            primary: true,
            onClick: logout
          }, {
            label: 'Về tài khoản',
            onClick: function () {
              location.replace(ACCOUNT_URL);
            }
          }]
        );

        return;
      }

      currentUser = user;
      authorized = true;
      writeHint(user);

      setUserUi(user);
      unlockPage();
      emitAuthEvent('authorized');

    }).catch(function () {
      if (version !== authVersion || signingOut) return;

      resetAuthState('verify-error');

      setNotice(
        'Không thể xác minh quyền quản trị. Vui lòng thử lại.',
        [retryButton()]
      );
    });
  }

  /* =====================================
13. TOKEN MANAGEMENT
  ===================================== */

  function getIdToken(forceRefresh) {
    if (
      !authorized ||
      !currentUser ||
      !auth ||
      signingOut ||
      !auth.currentUser ||
      auth.currentUser.uid !== currentUser.uid
    ) {
      return Promise.resolve('');
    }

    var user = currentUser;
    var version = authVersion;

    if (tokenPromise && !forceRefresh) {
      return tokenPromise;
    }

    var request = user.getIdToken(Boolean(forceRefresh))
      .then(function (token) {
        if (
          version !== authVersion ||
          !authorized ||
          signingOut ||
          !auth ||
          !auth.currentUser ||
          auth.currentUser.uid !== user.uid
        ) {
          return '';
        }

        return token || '';
      })
      .catch(function () {
        return '';
      });

    tokenPromise = request;

    request.then(function () {
      if (tokenPromise === request) {
        tokenPromise = null;
      }
    });

    return request;
  }

  function requestBloggerToken(options) {
    var opts = options || {};
    var interactive = opts.interactive !== false;
    var forceRefresh = Boolean(opts.forceRefresh);

    if (
      !authorized ||
      !currentUser ||
      !auth ||
      signingOut ||
      !auth.currentUser ||
      auth.currentUser.uid !== currentUser.uid
    ) {
      return Promise.resolve('');
    }

    if (!CONFIG.googleClientId) {
      return Promise.reject(new Error('Chưa cấu hình googleClientId.'));
    }

    var uid = currentUser.uid;
    var now = Date.now();

    if (
      !forceRefresh &&
      bloggerTokenState.token &&
      bloggerTokenState.uid === uid &&
      now < bloggerTokenState.exp - 60000
    ) {
      return Promise.resolve(bloggerTokenState.token);
    }

    if (bloggerTokenPromise && !forceRefresh) {
      return bloggerTokenPromise;
    }

    var emailHint = currentUser.email || '';

    bloggerTokenPromise = ensureGisClient().then(function () {
      return new Promise(function (resolve, reject) {
        var settled = false;
        var client = window.google.accounts.oauth2.initTokenClient({
          client_id: CONFIG.googleClientId,
          scope: CONFIG.bloggerScope,
          hint: emailHint,
          callback: function (resp) {
            if (settled) return;
            settled = true;

            if (!resp || resp.error || !resp.access_token) {
              reject(new Error((resp && resp.error) || 'Không lấy được token Blogger.'));
              return;
            }

            var ttlMs = (Number(resp.expires_in) || 3600) * 1000;
            bloggerTokenState = {
              token: resp.access_token,
              exp: Date.now() + ttlMs,
              uid: uid
            };
            resolve(resp.access_token);
          },
          error_callback: function (err) {
            if (settled) return;
            settled = true;
            reject(new Error((err && err.message) || 'Hủy cấp quyền Blogger.'));
          }
        });

        client.requestAccessToken({ prompt: interactive ? '' : 'none' });
      });
    }).finally(function () {
      bloggerTokenPromise = null;
    });

    return bloggerTokenPromise;
  }

  /* =====================================
14. SECURE LOGOUT
  ===================================== */

  function logout() {
    if (signingOut) return;

    signingOut = true;
    clearHint();
    resetAuthState('logout');

    setNotice(
      'Đang đóng phiên quản trị.'
    );

    if (elLogout) {
      elLogout.disabled = true;
      elLogout.textContent = 'Đang đăng xuất...';
    }

    var task = auth
      ? auth.signOut()
      : Promise.resolve();

    task.then(function () {
      redirectToLogin(false);
    }).catch(function () {
      signingOut = false;

      if (elLogout) {
        elLogout.disabled = false;
        elLogout.textContent = 'Đăng xuất';
      }

      setNotice(
        'Đăng xuất chưa hoàn tất. Vui lòng thử lại.',
        [{
          label: 'Thử đăng xuất lại',
          primary: true,
          onClick: logout
        }]
      );
    });
  }

  /* =====================================
15. PUBLIC ADMIN API
  ===================================== */

  window.tkbAdminAuth = {
    blogId: CONFIG.blogId,
    loginPageUrl: LOGIN_URL,

    isAuthorized: function () {
      return Boolean(
        authorized &&
        currentUser &&
        !signingOut &&
        auth &&
        auth.currentUser &&
        auth.currentUser.uid === currentUser.uid
      );
    },

    getUser: function () {
      return authorized ? currentUser : null;
    },

    requireAdmin: function () {
      if (this.isAuthorized()) return true;

      if (!auth || !auth.currentUser) {
        showLoginRequired();
      }

      return false;
    },

    getIdToken: getIdToken,
    getBloggerToken: requestBloggerToken,
    clearBloggerToken: clearBloggerToken,

    logout: logout,

    destroy: function () {
      clearTimers();
      clearBloggerToken();
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (typeof unsubscribe === 'function') {
        unsubscribe();
        unsubscribe = null;
      }
    }
  };

  /* =====================================
16. BUTTON EVENTS
  ===================================== */

  if (elLogin && elLogin.dataset.authLoginBound !== 'true') {
    elLogin.dataset.authLoginBound = 'true';

    elLogin.addEventListener('click', function (event) {
      event.preventDefault();
      redirectToLogin(true);
    });
  }

  if (elLogout && elLogout.dataset.authLogoutBound !== 'true') {
    elLogout.dataset.authLogoutBound = 'true';

    elLogout.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      logout();
    });
  }

  /* =====================================
17. INITIALIZATION
  ===================================== */

  function init() {
    if (!initialHint) {
      setNotice(
        'Đang kết nối hệ thống xác thực Firebase.'
      );
    }

    authTimer = setTimeout(function () {
      if (authorized || signingOut) return;

      lockPage();

      setNotice(
        'Kết nối quá thời gian. Vui lòng kiểm tra mạng và thử lại.',
        [retryButton()]
      );
    }, CONFIG.authTimeout);

    ensureFirebaseAuth().then(function () {
      auth = getFirebaseAuth();

      unsubscribe = auth.onAuthStateChanged(
        applyAuthState,
        function () {
          clearTimers();
          resetAuthState('auth-error');

          setNotice(
            'Không thể kiểm tra phiên đăng nhập.',
            [retryButton()]
          );
        }
      );

    }).catch(function () {
      clearTimers();
      resetAuthState('sdk-error');

      setNotice(
        'Không tải được Firebase Auth. Vui lòng kiểm tra kết nối mạng hoặc trình chặn quảng cáo.',
        [retryButton()]
      );
    });
  }

  init();

})();

/* =====================================
   PART 2: TKB ADMIN SHELL & LABEL CRUD
   ===================================== */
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

  var SHARED_BLOG_INFO_KEY = 'tkb_shared_blog_info_' + BLOG_ID;
  var SHARED_BLOG_INFO_TTL = 5 * 60 * 1000;
  var DEFAULT_BLOG_DESC = 'Thiết kế Blogspot - Chia sẻ giao diện, thủ thuật và giải pháp web';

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

  var labelBusy = false;
  var LABEL_VI_KEY = 'tkb_adm_label_vi_' + BLOG_ID;
  var currentDetailLabel = '';
  var labelDetailSectionEl = null;

  function loadLabelViMap() {
    try {
      var raw = localStorage.getItem(LABEL_VI_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function saveLabelViMap(map) {
    try {
      localStorage.setItem(LABEL_VI_KEY, JSON.stringify(map || {}));
    } catch (e) {}
  }

  function getLabelVi(label) {
    var key = decodeEntities(label || '').trim();
    if (!key) return '';
    var map = loadLabelViMap();
    return String(map[key] || '');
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
        if (!window.confirm('Đổi tên nhãn "' + currentDetailLabel + '" → "' + newLbl + '" trên tất cả bài viết?')) return;
        var oldLbl = currentDetailLabel;
        var oldVi = getLabelVi(oldLbl);
        labelBusy = true;
        renameBtn.disabled = true;
        batchUpdateLabel(oldLbl, newLbl).then(function (res) {
          if (oldVi && !getLabelVi(newLbl)) setLabelVi(newLbl, oldVi);
          currentDetailLabel = newLbl;
          renderLabelDetail(newLbl);
          setMsg('success', 'Đã đổi nhãn "' + oldLbl + '" → "' + newLbl + '" trên ' + res.count + ' bài viết.');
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
        var ids = raw.split(/[\s,;
]+/).map(extractFeedId).filter(Boolean);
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
        if (!window.confirm('Xóa nhãn "' + delLbl + '" khỏi toàn bộ bài viết?')) return;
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
    try {
      sessionStorage.setItem(SHARED_BLOG_INFO_KEY, JSON.stringify({ ts: Date.now(), data: data }));
    } catch (e) {}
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

  function collectPostLabels() {
    if (!elPostLabel) return;
    var set = {};
    feedState.posts.items.forEach(function (it) {
      (it.labels || []).forEach(function (l) { if (l) set[l] = true; });
    });
    var cur = elPostLabel.value;
    elPostLabel.innerHTML = '<option value="">Tất cả nhãn</option>' + Object.keys(set)
      .sort(function (a, b) { return a.localeCompare(b, 'vi'); })
      .map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; })
      .join('');
    if (cur && set[cur]) elPostLabel.value = cur;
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
            latestPublished: it.published || '',
            url: BLOG_BASE_URL + '/search/label/' + encodeURIComponent(clean)
          };
        }
        map[clean].count += 1;
        if (it.published && (!map[clean].latestPublished || it.published > map[clean].latestPublished)) {
          map[clean].latestPublished = it.published;
        }
      });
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

  function loadAllPostLabels(forceReload) {
    if (!requireAdmin(true)) return Promise.resolve(getPostLabelsData());
    var start = forceReload
      ? fetchFeedBatch('posts', true)
      : ensureFeedLoaded('posts', false);

    return start.then(function step() {
      if (!isAuthorized()) return getPostLabelsData();
      if (!feedState.posts.hasMore) return getPostLabelsData();
      return fetchFeedBatch('posts', false).then(step);
    });
  }

  /* =====================================
     BLOGGER API V3 - GHI / SỬA / XÓA NHÃN
  ===================================== */

  function getBloggerTokenForWrite() {
    var auth = window.tkbAdminAuth;
    if (auth && typeof auth.getBloggerToken === 'function') {
      return auth.getBloggerToken({ interactive: true }).then(function (token) {
        if (!token) throw new Error('Không lấy được OAuth token Blogger. Kiểm tra popup hoặc Test users trên Google Cloud.');
        return token;
      });
    }
    if (auth && typeof auth.getAccessToken === 'function') {
      return auth.getAccessToken({ interactive: true }).then(function (token) {
        if (!token) throw new Error('Không lấy được OAuth access token.');
        return token;
      });
    }
    if (window.google && window.google.accounts && window.google.accounts.oauth2 && typeof window.google.accounts.oauth2.initTokenClient === 'function') {
      var clientId = (auth && auth.googleClientId) || '988319737382-ih7mbjp8rh0u12he1saleri2ou8e5pin.apps.googleusercontent.com';
      var scope = (auth && auth.bloggerScope) || 'https://www.googleapis.com/auth/blogger';
      return new Promise(function (resolve, reject) {
        var client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: scope,
          callback: function (resp) {
            if (!resp || resp.error || !resp.access_token) {
              reject(new Error((resp && resp.error) || 'Không cấp được OAuth token Blogger.'));
              return;
            }
            resolve(resp.access_token);
          }
        });
        client.requestAccessToken({ prompt: '' });
      });
    }
    return Promise.reject(new Error('Chưa tích hợp getBloggerToken() trong tkbAdminAuth hoặc GIS OAuth.'));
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
        if (!putRes.ok) throw new Error('Không cập nhật được bài ' + cleanId + ' (HTTP ' + putRes.status + ').');
        return putRes.json();
      });
    });
  }

  function addLabelToPost(postId, labelName) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var cleanLabel = String(labelName || '').trim();
    var cleanId = extractFeedId(postId);
    if (!cleanId || !cleanLabel) return Promise.reject(new Error('Vui lòng nhập đủ ID bài viết và tên nhãn.'));

    return getBloggerTokenForWrite().then(function (token) {
      return bloggerUpdatePostLabels(cleanId, token, function (labels) {
        if (labels.indexOf(cleanLabel) === -1) labels.push(cleanLabel);
        return labels;
      });
    }).then(function (updated) {
      var local = feedState.posts.items.find(function (it) { return it.id === cleanId; });
      if (local && Array.isArray(updated.labels)) local.labels = updated.labels.slice();
      collectPostLabels();
      renderLabelsPage();
      renderFeedPage('posts');
      document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
      return updated;
    });
  }

  function batchUpdateLabel(oldLabel, newLabel) {
    if (!requireAdmin(true)) return Promise.reject(new Error('Không có quyền Admin.'));
    var targetOld = String(oldLabel || '').trim();
    var targetNew = typeof newLabel === 'string' ? newLabel.trim() : null;
    if (!targetOld) return Promise.reject(new Error('Thiếu tên nhãn cần xử lý.'));
    if (targetNew !== null && !targetNew) return Promise.reject(new Error('Tên nhãn mới không được để trống.'));

    return loadAllPostLabels(false).then(function () {
      var affected = feedState.posts.items.filter(function (it) {
        return Array.isArray(it.labels) && it.labels.indexOf(targetOld) !== -1;
      });
      if (!affected.length) return { count: 0, affected: [] };

      return getBloggerTokenForWrite().then(function (token) {
        var doneCount = 0;
        var chain = Promise.resolve();
        affected.forEach(function (postItem) {
          chain = chain.then(function () {
            setMsg('info', (targetNew ? 'Đang đổi nhãn ' : 'Đang xóa nhãn ') + '(' + (doneCount + 1) + '/' + affected.length + ')...', 0);
            return bloggerUpdatePostLabels(postItem.id, token, function (labels) {
              var out = [];
              var seen = Object.create(null);
              labels.forEach(function (lbl) {
                var mapped = lbl === targetOld ? targetNew : lbl;
                if (mapped && !seen[mapped]) {
                  seen[mapped] = true;
                  out.push(mapped);
                }
              });
              return out;
            }).then(function (updated) {
              postItem.labels = Array.isArray(updated.labels) ? updated.labels.slice() : [];
              doneCount++;
            });
          });
        });
        return chain.then(function () {
          collectPostLabels();
          renderLabelsPage();
          renderFeedPage('posts');
          document.dispatchEvent(new CustomEvent('tkb:feeds-updated'));
          return { count: doneCount, affected: affected };
        });
      });
    });
  }

  /* =====================================
     MODAL THÊM / SỬA / XÓA NHÃN (GIỐNG KHÁCH HÀNG)
  ===================================== */
  var labelModalEl = null;
  var labelModalResolver = null;

  function ensureLabelModal() {
    if (labelModalEl && document.body.contains(labelModalEl)) return labelModalEl;
    if (!document.getElementById('tkb-lbl-modal-style')) {
      var st = document.createElement('style');
      st.id = 'tkb-lbl-modal-style';
      st.textContent =
        '#tkb-lbl-modal{position:fixed;inset:0;z-index:2147483647;background:rgba(15,23,42,.56);display:none;align-items:center;justify-content:center;padding:16px;}' +
        '#tkb-lbl-modal.is-open{display:flex;}' +
        '#tkb-lbl-modal .tlm-panel{width:min(560px,100%);max-height:90vh;overflow:auto;background:#fff;color:#0f172a;border-radius:14px;padding:20px;box-shadow:0 20px 50px rgba(15,23,42,.28);border:1px solid #e2e8f0;}' +
        '#tkb-lbl-modal .tlm-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;}' +
        '#tkb-lbl-modal .tlm-title{margin:0;font-size:18px;font-weight:700;}' +
        '#tkb-lbl-modal .tlm-field{display:flex;flex-direction:column;gap:5px;margin-bottom:12px;font-size:13px;font-weight:600;}' +
        '#tkb-lbl-modal .tlm-field input,#tkb-lbl-modal .tlm-field select{width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:8px;font-size:13.5px;}' +
        '#tkb-lbl-modal .tlm-note{font-size:12px;color:#64748b;margin:-4px 0 12px;}' +
        '#tkb-lbl-modal .tlm-err{color:#b91c1c;font-size:12.5px;min-height:18px;margin-bottom:8px;}' +
        '#tkb-lbl-modal .tlm-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px;}';
      document.head.appendChild(st);
    }
    var wrap = document.createElement('div');
    wrap.id = 'tkb-lbl-modal';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = '<div class="tlm-panel"></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) closeLabelModal(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.classList.contains('is-open')) closeLabelModal(null);
    });
    labelModalEl = wrap;
    return wrap;
  }

  function closeLabelModal(result) {
    var wrap = labelModalEl;
    if (wrap) {
      wrap.classList.remove('is-open');
      wrap.querySelector('.tlm-panel').innerHTML = '';
    }
    if (labelModalResolver) {
      var fn = labelModalResolver;
      labelModalResolver = null;
      fn(result);
    }
  }

  function openLabelFormModal(opts) {
    var cfg = opts || {};
    var mode = cfg.mode || 'add'; // 'view' | 'add' | 'edit' | 'delete'
    var wrap = ensureLabelModal();
    var panel = wrap.querySelector('.tlm-panel');

    if (mode === 'view') {
      var vLbl = cfg.label || '';
      var vVi = getLabelVi(vLbl);
      var vUrl = BLOG_BASE_URL + '/search/label/' + encodeURIComponent(vLbl);
      var vMatches = (feedState.posts.items || []).filter(function (it) {
        return Array.isArray(it.labels) && it.labels.indexOf(vLbl) !== -1;
      });
      var vRows = vMatches.length
        ? vMatches.slice(0, 30).map(function (it) {
            return '<tr><td>' + esc(it.id) + '</td><td>' + esc(it.title) + '</td><td>' + esc(fmtDate(it.published)) + '</td></tr>';
          }).join('')
        : '<tr><td colspan="3">Chưa có bài viết khớp trong các bài đã tải.</td></tr>';

      panel.innerHTML =
        '<div class="tlm-head"><h3 class="tlm-title">Chi tiết nhãn</h3><button type="button" class="tkb-btn tkb-btn-sm" data-close>✕</button></div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:12px;">' +
          '<div class="tkb-card" style="padding:10px;"><div class="tkb-detail">Nhãn gốc</div><strong>' + esc(vLbl) + '</strong></div>' +
          '<div class="tkb-card" style="padding:10px;"><div class="tkb-detail">Việt hóa</div><strong>' + (esc(vVi) || 'Chưa đặt') + '</strong></div>' +
          '<div class="tkb-card" style="padding:10px;"><div class="tkb-detail">Số bài đã khớp</div><strong>' + vMatches.length + ' bài</strong></div>' +
        '</div>' +
        '<div class="tlm-note">URL: <a class="tkb-link-detail" href="' + esc(vUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(vUrl) + '</a></div>' +
        '<div class="tkb-table-wrap" style="max-height:240px;overflow:auto;margin-bottom:12px;"><table class="tkb-table"><thead><tr><th>ID</th><th>Tiêu đề</th><th>Ngày đăng</th></tr></thead><tbody>' + vRows + '</tbody></table></div>' +
        '<div class="tlm-actions">' +
          '<button type="button" class="tkb-btn" data-open-page>Mở trang chi tiết</button>' +
          '<button type="button" class="tkb-btn tkb-btn-primary" data-switch-edit>Sửa nhãn</button>' +
          '<button type="button" class="tkb-btn tkb-btn-danger" data-switch-delete>Xóa nhãn</button>' +
          '<button type="button" class="tkb-btn" data-close>Đóng</button>' +
        '</div>';
      return new Promise(function (resolve) {
        labelModalResolver = resolve;
        panel.querySelector('[data-close]').onclick = function () { closeLabelModal(null); };
        panel.querySelector('[data-open-page]').onclick = function () { closeLabelModal({ action: 'page', label: vLbl }); };
        panel.querySelector('[data-switch-edit]').onclick = function () { closeLabelModal({ action: 'edit', label: vLbl }); };
        panel.querySelector('[data-switch-delete]').onclick = function () { closeLabelModal({ action: 'delete', label: vLbl }); };
        wrap.classList.add('is-open');
      });
    }

    if (mode === 'delete') {
      var lbl = cfg.label || '';
      var vi = getLabelVi(lbl);
      panel.innerHTML =
        '<div class="tlm-head"><h3 class="tlm-title">Xóa nhãn</h3><button type="button" class="tkb-btn tkb-btn-sm" data-close>✕</button></div>' +
        '<p style="margin:0 0 10px;">Gỡ nhãn <strong>' + esc(lbl) + '</strong> khỏi toàn bộ bài viết trên blog?</p>' +
        (vi ? '<div class="tlm-note">Bản Việt hóa hiện tại: <strong>' + esc(vi) + '</strong></div>' : '') +
        '<label style="display:flex;align-items:center;gap:6px;font-size:13px;margin-bottom:10px;">' +
          '<input type="checkbox" data-keep-vi checked /> Giữ bản Việt hóa nội bộ' +
        '</label>' +
        '<div class="tlm-err" role="alert"></div>' +
        '<div class="tlm-actions">' +
          '<button type="button" class="tkb-btn" data-close>Hủy</button>' +
          '<button type="button" class="tkb-btn tkb-btn-danger" data-confirm>Xác nhận xóa nhãn</button>' +
        '</div>';
      return new Promise(function (resolve) {
        labelModalResolver = resolve;
        panel.querySelector('[data-close]').onclick = function () { closeLabelModal(null); };
        panel.querySelector('[data-confirm]').onclick = function () {
          closeLabelModal({ confirmed: true, label: lbl, keepVi: Boolean(panel.querySelector('[data-keep-vi]').checked) });
        };
        wrap.classList.add('is-open');
      });
    }

    var isEdit = mode === 'edit';
    var origLabel = cfg.label || '';
    var viVal = getLabelVi(origLabel);
    var postOptions = (feedState.posts.items || []).slice(0, 100).map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.id + ' — ' + p.title) + '</option>';
    }).join('');

    panel.innerHTML =
      '<div class="tlm-head"><h3 class="tlm-title">' + (isEdit ? 'Sửa nhãn' : 'Thêm nhãn mới') + '</h3><button type="button" class="tkb-btn tkb-btn-sm" data-close>✕</button></div>' +
      (isEdit
        ? '<label class="tlm-field"><span>Tên nhãn gốc (Blogger)</span><input type="text" data-orig value="' + esc(origLabel) + '" readonly /></label>' +
          '<label class="tlm-field"><span>Tên nhãn mới (đổi hàng loạt trên bài viết)</span><input type="text" data-name value="' + esc(origLabel) + '" placeholder="Nhập tên nhãn mới..." /></label>'
        : '<label class="tlm-field"><span>Chọn bài viết có sẵn (hoặc nhập ID/link bên dưới)</span><select data-post-select><option value="">-- Chọn bài viết --</option>' + postOptions + '</select></label>' +
          '<label class="tlm-field"><span>ID hoặc link bài viết</span><input type="text" data-post-id placeholder="VD: 1234567890123456789" /></label>' +
          '<label class="tlm-field"><span>Tên nhãn</span><input type="text" data-name placeholder="Nhập tên nhãn..." /></label>') +
      '<label class="tlm-field"><span>Việt hóa nhãn (nội bộ)</span><input type="text" data-vi value="' + esc(viVal) + '" placeholder="Ví dụ: Giao diện, Thủ thuật..." /></label>' +
      '<div class="tlm-note">Lưu thay đổi sẽ đồng bộ lên Blogger (nếu đổi tên/gắn bài) và lưu Việt hóa cục bộ.</div>' +
      '<div class="tlm-err" role="alert"></div>' +
      '<div class="tlm-actions">' +
        '<button type="button" class="tkb-btn" data-close>Hủy</button>' +
        '<button type="button" class="tkb-btn tkb-btn-primary" data-save>' + (isEdit ? 'Lưu nhãn' : 'Thêm nhãn') + '</button>' +
      '</div>';

    return new Promise(function (resolve) {
      labelModalResolver = resolve;
      var sel = panel.querySelector('[data-post-select]');
      var pidInp = panel.querySelector('[data-post-id]');
      if (sel && pidInp) {
        sel.addEventListener('change', function () {
          if (sel.value) pidInp.value = sel.value;
        });
      }
      panel.querySelector('[data-close]').onclick = function () { closeLabelModal(null); };
      panel.querySelector('[data-save]').onclick = function () {
        var errEl = panel.querySelector('.tlm-err');
        var name = (panel.querySelector('[data-name]').value || '').trim();
        var vi = (panel.querySelector('[data-vi]').value || '').trim();
        if (!name) {
          if (errEl) errEl.textContent = 'Vui lòng nhập tên nhãn.';
          return;
        }
        if (isEdit) {
          closeLabelModal({ origLabel: origLabel, newLabel: name, vi: vi });
        } else {
          var pid = extractFeedId((pidInp && pidInp.value) || (sel && sel.value) || '');
          if (!pid) {
            if (errEl) errEl.textContent = 'Vui lòng chọn hoặc nhập ID bài viết.';
            return;
          }
          closeLabelModal({ postId: pid, label: name, vi: vi });
        }
      };
      wrap.classList.add('is-open');
      var first = panel.querySelector('[data-post-id]') || panel.querySelector('[data-name]');
      if (first) first.focus();
    });
  }

  function injectLabelQuickBar() {
    var sec = sections.labels;
    if (!sec || document.getElementById('tkb-label-write-bar')) return;
    var card = sec.querySelector('.tkb-card');
    if (!card) return;

    var bar = document.createElement('div');
    bar.id = 'tkb-label-write-bar';
    bar.className = 'tkb-filters';
    bar.style.marginBottom = '10px';
    bar.innerHTML =
      '<button type="button" id="tkb-label-modal-add-btn" class="tkb-btn tkb-btn-primary">+ Thêm nhãn</button>' +
      '<input id="tkb-label-add-postid" type="text" placeholder="ID bài viết cần thêm nhãn..." />' +
      '<input id="tkb-label-add-name" type="text" placeholder="Tên nhãn mới cần thêm..." />' +
      '<button type="button" id="tkb-label-add-btn" class="tkb-btn">Gắn nhanh</button>';

    card.insertBefore(bar, card.firstChild);

    var modalAddBtn = document.getElementById('tkb-label-modal-add-btn');
    if (modalAddBtn) {
      modalAddBtn.addEventListener('click', function () {
        if (labelBusy || !requireAdmin(true)) return;
        openLabelFormModal({ mode: 'add' }).then(function (res) {
          if (!res) return;
          labelBusy = true;
          modalAddBtn.disabled = true;
          addLabelToPost(res.postId, res.label).then(function () {
            if (res.vi) setLabelVi(res.label, res.vi);
            renderLabelsPage();
            setMsg('success', 'Đã thêm nhãn "' + res.label + '" vào bài ' + res.postId + '.');
          }).catch(function (err) {
            setMsg('error', err && err.message ? err.message : 'Thêm nhãn thất bại.');
          }).finally(function () {
            labelBusy = false;
            modalAddBtn.disabled = false;
          });
        });
      });
    }
    var addBtn = document.getElementById('tkb-label-add-btn');
    var postIdEl = document.getElementById('tkb-label-add-postid');
    var nameEl = document.getElementById('tkb-label-add-name');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        if (labelBusy) return;
        if (!requireAdmin(true)) return;
        var pid = (postIdEl && postIdEl.value || '').trim();
        var lbl = (nameEl && nameEl.value || '').trim();
        if (!pid || !lbl) {
          setMsg('error', 'Vui lòng nhập đủ ID bài viết và tên nhãn.');
          return;
        }
        labelBusy = true;
        addBtn.disabled = true;
        addBtn.textContent = 'Đang thêm...';
        addLabelToPost(pid, lbl).then(function () {
          setMsg('success', 'Đã thêm nhãn "' + lbl + '" vào bài ' + pid + '.');
          if (nameEl) nameEl.value = '';
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Thêm nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          addBtn.disabled = false;
          addBtn.textContent = '+ Thêm nhãn vào bài';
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
      return !q || row.label.toLowerCase().indexOf(q) !== -1;
    });

    var size = labelState.pageSize || FEED_PAGE_SIZE;
    var totalPages = Math.max(1, Math.ceil(list.length / size));
    if (labelState.page > totalPages) labelState.page = totalPages;
    if (labelState.page < 1) labelState.page = 1;
    var slice = list.slice((labelState.page - 1) * size, labelState.page * size);

    if (!slice.length) {
      tb.innerHTML = '<tr><td colspan="' + labelState.colspan + '">Không có nhãn phù hợp.</td></tr>';
    } else {
      tb.innerHTML = slice.map(function (row) {
        var vi = getLabelVi(row.label);
        return '<tr>' +
          '<td>' +
            '<button type="button" class="tkb-id-pill" data-copy="' + esc(row.label) + '">' + esc(row.label) + '</button>' +
            (vi ? '<div class="tkb-detail" style="margin-top:4px;">VI: <strong>' + esc(vi) + '</strong></div>' : '<div class="tkb-detail" style="margin-top:4px;opacity:.7;">Chưa Việt hóa</div>') +
          '</td>' +
          '<td><strong>' + row.count + ' bài viết</strong></td>' +
          '<td><a class="tkb-link-detail" href="' + esc(row.url) + '" target="_blank" rel="noopener noreferrer">' + esc(row.url) + '</a></td>' +
          '<td>' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
              '<span>' + esc(fmtDate(row.latestPublished) || '--') + '</span>' +
              '<button type="button" class="tkb-btn tkb-btn-sm" data-label-view="' + esc(row.label) + '">Xem</button>' +
              '<button type="button" class="tkb-btn tkb-btn-sm" data-label-detail="' + esc(row.label) + '">Trang</button>' +
              '<button type="button" class="tkb-btn tkb-btn-sm" data-label-rename="' + esc(row.label) + '">Đổi tên</button>' +
              '<button type="button" class="tkb-btn tkb-btn-danger tkb-btn-sm" data-label-delete="' + esc(row.label) + '">Xóa</button>' +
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
    if (force || !st.items.length) return fetchFeedBatch(key, true);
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
      openLabelDetail(decodeURIComponent(target.params.label), false);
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

  /* Sự kiện điều hướng & feed */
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

  root.addEventListener('click', function (e) {
    var viewBtn = e.target.closest('[data-label-view]');
    if (viewBtn) {
      e.preventDefault();
      var vLbl = viewBtn.getAttribute('data-label-view') || '';
      openLabelFormModal({ mode: 'view', label: vLbl }).then(function (res) {
        if (!res) return;
        if (res.action === 'page') {
          openLabelDetail(vLbl, true);
        } else if (res.action === 'edit') {
          var editTrigger = root.querySelector('[data-label-rename="' + vLbl.replace(/"/g, '&quot;') + '"]');
          if (editTrigger) editTrigger.click();
        } else if (res.action === 'delete') {
          var delTrigger = root.querySelector('[data-label-delete="' + vLbl.replace(/"/g, '&quot;') + '"]');
          if (delTrigger) delTrigger.click();
        }
      });
      return;
    }

    var detailBtn = e.target.closest('[data-label-detail]');
    if (detailBtn) {
      e.preventDefault();
      openLabelDetail(detailBtn.getAttribute('data-label-detail') || '', true);
      return;
    }

    var renameBtn = e.target.closest('[data-label-rename]');
    if (renameBtn) {
      e.preventDefault();
      if (labelBusy || !requireAdmin(true)) return;
      var oldLbl = renameBtn.getAttribute('data-label-rename') || '';
      openLabelFormModal({ mode: 'edit', label: oldLbl }).then(function (res) {
        if (!res) return;
        var oldVi = getLabelVi(oldLbl);
        if (typeof res.vi === 'string') {
          setLabelVi(res.newLabel || oldLbl, res.vi);
        }
        if (!res.newLabel || res.newLabel === oldLbl) {
          renderLabelsPage();
          setMsg('success', 'Đã cập nhật Việt hóa cho nhãn "' + oldLbl + '".');
          return;
        }
        labelBusy = true;
        renameBtn.disabled = true;
        batchUpdateLabel(oldLbl, res.newLabel).then(function (out) {
          if (oldVi && !res.vi && !getLabelVi(res.newLabel)) setLabelVi(res.newLabel, oldVi);
          setMsg('success', 'Đã đổi nhãn "' + oldLbl + '" → "' + res.newLabel + '" trên ' + out.count + ' bài viết.');
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Đổi tên nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          renameBtn.disabled = false;
        });
      });
      return;
    }

    var deleteBtn = e.target.closest('[data-label-delete]');
    if (deleteBtn) {
      e.preventDefault();
      if (labelBusy || !requireAdmin(true)) return;
      var delLbl = deleteBtn.getAttribute('data-label-delete') || '';
      openLabelFormModal({ mode: 'delete', label: delLbl }).then(function (res) {
        if (!res || !res.confirmed) return;
        labelBusy = true;
        deleteBtn.disabled = true;
        batchUpdateLabel(delLbl, null).then(function (out) {
          if (!res.keepVi) setLabelVi(delLbl, '');
          setMsg('success', 'Đã xóa nhãn "' + delLbl + '" khỏi ' + out.count + ' bài viết.');
        }).catch(function (err) {
          setMsg('error', err && err.message ? err.message : 'Xóa nhãn thất bại.');
        }).finally(function () {
          labelBusy = false;
          deleteBtn.disabled = false;
        });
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
  if (lblReload) lblReload.addEventListener('click', function () { if (requireAdmin(true)) fetchFeedBatch('posts', true); });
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
    getLabels: function (options) {
      return getPostLabelsData(options);
    },
    loadAllLabels: function (forceReload) {
      return loadAllPostLabels(Boolean(forceReload));
    },
    addLabelToPost: addLabelToPost,
    renameLabel: function (oldLabel, newLabel) {
      return batchUpdateLabel(oldLabel, newLabel);
    },
    deleteLabel: function (label) {
      return batchUpdateLabel(label, null);
    },
    openLabelDetail: openLabelDetail,
    renderLabels: renderLabelsPage,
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
