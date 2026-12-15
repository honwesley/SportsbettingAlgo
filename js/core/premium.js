// Premium passcode gate (Wesley 2026-12-15).
//
// SECURITY WARNING: This site is static (GitHub Pages). premium-users.json
// is PUBLIC — anyone can fetch and read it. HASH ONLY: entries store
// `codeHash` (SHA-256 hex of the 16-char code), never plain codes.
// Plain `code` entries are ignored/rejected. Entering the hash itself
// does not work (it gets hashed again). Even so, a determined visitor
// can bypass client-side checks in devtools. Real premium needs a
// server that checks the code and only then serves premium content.
// Auto-unlock: a bet file carrying premiumCodeHash matching premium-users.json unlocks on load.
// Generate codes with: node tools/premium-code.js "Name"
//
// Format (premium-users.json at repo root):
//   {"users":[{"name":"example","codeHash":"<sha256 hex>"}]}
// Codes are exactly 16 characters, case-sensitive as entered
// (input is trimmed only).
(function (root) {
  'use strict';
  var KEY = 'sa-premium';
  var USERS_URL = 'premium-users.json';
  // Resolve relative to this script so mobile pages (m/) fetch repo-root JSON.
  try {
    var _src = typeof document !== 'undefined' && document.currentScript && document.currentScript.src;
    if (_src && /js\/core\/premium\.js/.test(_src)) {
      USERS_URL = _src.replace(/js\/core\/premium\.js.*$/, 'premium-users.json');
    }
  } catch (e) {}

  function isPremium() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return !!(v && v.unlocked && v.name);
    } catch (e) { return false; }
  }
  function premiumUser() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return v && v.unlocked ? v.name : null;
    } catch (e) { return null; }
  }
  function lockPremium() {
    // Note: if the bet file / cached profile carries a matching premium
    // hash, the next load auto-unlocks again (that is the point).
    try { localStorage.removeItem(KEY); } catch (e) {}
    refreshBadge();
  }
  function sha256Hex(text) {
    if (!(root.crypto && root.crypto.subtle && root.TextEncoder)) {
      return Promise.reject(new Error('crypto.subtle unavailable'));
    }
    return root.crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(text))
      .then(function (buf) {
        return Array.from(new Uint8Array(buf))
          .map(function (b) { return b.toString(16).padStart(2, '0'); })
          .join('');
      });
  }
  // Check a code against premium-users.json.
  // Resolves {ok:true,name} or {ok:false,error}.
  function unlockPremium(code, usersUrl) {
    code = String(code == null ? '' : code).trim();
    if (code.length !== 16) {
      return Promise.resolve({ ok: false, error: 'Code must be 16 characters.' });
    }
    return fetch(usersUrl || USERS_URL, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('Could not load premium users (' + r.status + ').');
        return r.json();
      })
      .then(function (j) {
        var users = (j && j.users) || [];
        // Hash only: plain `code` entries are never accepted.
        var hashed = users.filter(function (u) { return u && u.codeHash; });
        if (!hashed.length) return null;
        return sha256Hex(code).then(function (h) {
          return hashed.filter(function (u) {
            return String(u.codeHash).toLowerCase() === h;
          })[0] || null;
        }).catch(function () { return null; });
      })
      .then(function (user) {
        if (!user) return { ok: false, error: 'Code not recognized.' };
        try {
          localStorage.setItem(KEY, JSON.stringify({
            unlocked: true, name: user.name || 'premium', at: Date.now()
          }));
        } catch (e) {}
        return { ok: true, name: user.name || 'premium' };
      })
      .catch(function (e) {
        return { ok: false, error: e.message || 'Unlock failed.' };
      });
  }

  // Auto-unlock from the bet file: sports-algo-bets.json carries
  // premiumCodeHash + premiumName (hash only, never the plain code).
  // If that hash matches a codeHash in premium-users.json, unlock.
  function betsPremium(data) {
    if (!data || typeof data !== 'object') return null;
    var hash = data.premiumCodeHash || (data.owner && data.owner.premiumCodeHash);
    var name = data.premiumName || (data.owner && data.owner.premiumName) ||
               (data.owner && data.owner.name) || null;
    hash = String(hash || '').trim().toLowerCase();
    return /^[0-9a-f]{64}$/.test(hash) ? { hash: hash, name: name } : null;
  }
  function autoUnlockFromBets(data, usersUrl) {
    var bp = betsPremium(data);
    if (!bp) return Promise.resolve({ ok: false, error: 'No premium hash in bet data.' });
    if (isPremium()) { refreshBadge(); return Promise.resolve({ ok: true, name: premiumUser(), already: true }); }
    return fetch(usersUrl || USERS_URL, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('Could not load premium users (' + r.status + ').');
        return r.json();
      })
      .then(function (j) {
        var user = ((j && j.users) || []).filter(function (u) {
          return u && u.codeHash && String(u.codeHash).toLowerCase() === bp.hash;
        })[0];
        if (!user) return { ok: false, error: 'Bet-file premium hash not recognized.' };
        var name = user.name || bp.name || 'premium';
        try {
          localStorage.setItem(KEY, JSON.stringify({
            unlocked: true, name: name, at: Date.now(), via: 'bets-file'
          }));
        } catch (e) {}
        refreshBadge();
        return { ok: true, name: name, via: 'bets-file' };
      })
      .catch(function (e) { return { ok: false, error: e.message || 'Auto-unlock failed.' }; });
  }
  // Cached copy: profile/bets data already in this browser may carry the
  // hash (sa-profile after a bet-file load; scan other cached objects too).
  function autoUnlockFromCache(usersUrl) {
    if (isPremium()) { refreshBadge(); return Promise.resolve({ ok: isPremium(), name: premiumUser() }); }
    var found = null;
    try {
      var keys = [];
      if (typeof localStorage !== 'undefined') {
        for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      }
      // Known keys first, then any other cached JSON object.
      keys.sort(function (a, b) {
        var rank = function (k) { return k === 'sa-profile' ? 0 : k === 'sa-bets' ? 1 : 2; };
        return rank(a) - rank(b);
      });
      for (var j = 0; j < keys.length && !found; j++) {
        if (!keys[j] || keys[j] === KEY) continue;
        try { found = betsPremium(JSON.parse(localStorage.getItem(keys[j]) || 'null')); } catch (e) {}
      }
    } catch (e) {}
    return found
      ? autoUnlockFromBets({ premiumCodeHash: found.hash, premiumName: found.name }, usersUrl)
      : Promise.resolve({ ok: false, error: 'No cached premium hash.' });
  }
  // Gate an element: if not premium, replace its content with an
  // unlock prompt; on success, reload so gated content renders.
  // Usage: Premium.requirePremium(document.getElementById('premiumBox'))
  function requirePremium(el) {
    if (!el) return isPremium();
    if (isPremium()) { el.hidden = false; return true; }
    el.hidden = false;
    el.innerHTML =
      '<div class="premium-gate">' +
      '<p><b>Premium</b> — enter your 16-character passcode.</p>' +
      '<input type="text" maxlength="16" autocomplete="off" ' +
      'placeholder="16-character code" data-premium-input style="width:16em"> ' +
      '<button type="button" data-premium-unlock>Unlock</button> ' +
      '<span data-premium-msg aria-live="polite"></span></div>';
    var input = el.querySelector('[data-premium-input]');
    var btn = el.querySelector('[data-premium-unlock]');
    var msg = el.querySelector('[data-premium-msg]');
    function go() {
      msg.textContent = 'Checking…';
      unlockPremium(input.value).then(function (r) {
        if (r.ok) { msg.textContent = 'Unlocked. Reloading…'; location.reload(); }
        else msg.textContent = r.error;
      });
    }
    btn.addEventListener('click', go);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') go();
    });
    return false;
  }
  // Minimal standalone unlock widget (for pages with no gated section yet).
  function mountUnlock(el) {
    if (!el) return;
    if (isPremium()) {
      el.innerHTML = '<p class="cap">Premium unlocked as <b></b>. ' +
        '<button type="button" data-premium-lock>Lock</button></p>';
      el.querySelector('b').textContent = premiumUser();
      el.querySelector('[data-premium-lock]').addEventListener('click', function () {
        lockPremium(); location.reload();
      });
      return;
    }
    requirePremium(el);
  }


  // --- Premium status badge (auto-mounted in header/nav on every page) ---
  function injectPremiumStyle() {
    if (document.getElementById('sa-premium-style')) return;
    var st = document.createElement('style');
    st.id = 'sa-premium-style';
    st.textContent =
      '.sa-premium-badge{cursor:pointer;font:700 11px/1 system-ui,sans-serif;letter-spacing:.08em;' +
      'padding:6px 10px;border-radius:999px;border:1px solid rgba(255,214,10,.55);' +
      'background:transparent;color:#c9a227;white-space:nowrap;flex:none}' +
      '.sa-premium-badge.on{background:linear-gradient(135deg,#ffe45c,#ffb300);color:#111318;' +
      'border-color:#ffd60a;box-shadow:0 0 10px rgba(255,214,10,.65)}' +
      'body.sa-premium-on header.top,body.sa-premium-on .ph-top{' +
      'background:linear-gradient(90deg,rgba(255,214,10,.22),rgba(255,179,0,.08) 45%,transparent);' +
      'border-bottom:2px solid #ffd60a;box-shadow:0 2px 14px rgba(255,214,10,.35)}' +
      'body.sa-premium-on .pf-hero{background:linear-gradient(135deg,rgba(255,228,92,.28),rgba(255,179,0,.14) 42%,rgba(23,26,33,.92) 78%);' +
      'border:1px solid rgba(255,214,10,.75);box-shadow:0 0 24px rgba(255,214,10,.35),inset 0 1px 0 rgba(255,228,92,.5)}' +
      'body.sa-premium-on .pf-av{box-shadow:0 0 0 3px #ffd60a,0 0 18px rgba(255,214,10,.8)}' +
      '.sa-premium-hero-badge{margin:6px 0}' +
      '.sa-premium-panel{position:fixed;top:56px;right:12px;z-index:9999;max-width:min(320px,92vw);' +
      'background:#171a21;color:#f2f2f2;border:1px solid #ffd60a;border-radius:12px;padding:14px;' +
      'box-shadow:0 8px 30px rgba(0,0,0,.5);font:14px system-ui,sans-serif}' +
      '.sa-premium-panel input{width:100%;box-sizing:border-box;padding:8px;margin:8px 0;' +
      'border-radius:8px;border:1px solid #555;background:#0f1116;color:#fff}' +
      '.sa-premium-panel button{cursor:pointer;padding:7px 12px;border-radius:8px;border:0;' +
      'background:linear-gradient(135deg,#ffe45c,#ffb300);color:#111318;font-weight:700}';
    document.head.appendChild(st);
  }
  function makeBadge(on, extra) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sa-premium-badge' + (on ? ' on' : '') + (extra ? ' ' + extra : '');
    b.textContent = on ? '\u2605 PREMIUM' : 'Premium';
    b.title = on ? ('Premium unlocked as ' + premiumUser()) : 'Unlock premium';
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', function () { togglePanel(b); });
    return b;
  }
  function refreshBadge() {
    if (typeof document === 'undefined' || !document.body) return;
    document.querySelectorAll('.sa-premium-badge').forEach(function (b) { b.remove(); });
    mountBadge();
  }
  function mountBadge() {
    if (typeof document === 'undefined' || !document.body) return;
    injectPremiumStyle();
    var on = isPremium();
    document.body.classList.toggle('sa-premium-on', on);
    document.documentElement.dataset.premium = on ? 'on' : 'off';
    var host = document.querySelector('header.top .hnav') ||
               document.querySelector('.ph-top') ||
               document.querySelector('header nav, header, nav');
    if (host && !host.querySelector(':scope > .sa-premium-badge')) {
      var b = makeBadge(on);
      if (host.classList.contains('hnav')) host.insertBefore(b, host.firstChild);
      else host.appendChild(b);
    }
    // Profile hero: header badge scrolls off, so badge + gradient live here too.
    var hero = document.querySelector('.pf-hero .pf-who') || document.querySelector('.pf-hero');
    if (hero && !hero.querySelector('.sa-premium-hero-badge')) {
      var hb = makeBadge(on, 'sa-premium-hero-badge');
      var since = hero.querySelector('.pf-since');
      if (since && since.parentNode === hero) hero.insertBefore(hb, since.nextSibling);
      else hero.appendChild(hb);
    }
  }
  function togglePanel(anchor) {
    var old = document.querySelector('.sa-premium-panel');
    if (old) { old.remove(); return; }
    var panel = document.createElement('div');
    panel.className = 'sa-premium-panel';
    if (isPremium()) {
      panel.innerHTML = '<b style="color:#ffd60a">\u2605 PREMIUM</b><p>Unlocked as <b></b></p>' +
        '<button type="button" data-lock>Lock premium</button>';
      panel.querySelector('p b').textContent = premiumUser();
      panel.querySelector('[data-lock]').addEventListener('click', function () {
        lockPremium(); location.reload();
      });
    } else {
      panel.innerHTML = '<b style="color:#ffd60a">Premium</b>' +
        '<p>Enter your 16-character passcode.</p>' +
        '<input type="text" maxlength="16" autocomplete="off" placeholder="16-character code">' +
        '<button type="button" data-unlock>Unlock</button> <span aria-live="polite"></span>';
      var input = panel.querySelector('input'), msg = panel.querySelector('span');
      function go() {
        msg.textContent = 'Checking\u2026';
        unlockPremium(input.value).then(function (r) {
          if (r.ok) { msg.textContent = 'Unlocked. Reloading\u2026'; location.reload(); }
          else msg.textContent = r.error;
        });
      }
      panel.querySelector('[data-unlock]').addEventListener('click', go);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      setTimeout(function () { input.focus(); }, 0);
    }
    document.body.appendChild(panel);
  }
  if (typeof document !== 'undefined') {
    var boot = function () { mountBadge(); autoUnlockFromCache(); };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else boot();
  }

  var api = {
    isPremium: isPremium, premiumUser: premiumUser,
    unlockPremium: unlockPremium, lockPremium: lockPremium,
    requirePremium: requirePremium, mountUnlock: mountUnlock, mountBadge: mountBadge, refreshBadge: refreshBadge,
    autoUnlockFromBets: autoUnlockFromBets, autoUnlockFromCache: autoUnlockFromCache,
    sha256Hex: sha256Hex
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Premium = api;
})(typeof window !== 'undefined' ? window : globalThis);
