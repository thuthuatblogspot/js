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