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
// Tiers (Wesley 2026-12-15): bronze < silver < gold < platinum < mod.
// Everyone starts at bronze, no passkey/profile file required to access
// the site. Uploading/loading a profile JSON grants at least silver;
// a higher tier in the file (premiumCodeHash) or a tier code wins.
// Format (premium-users.json at repo root):
//   {"users":[{"name":"Bronze","tier":"bronze","codeHash":"<sha256 hex>"}]}
// Codes are exactly 16 characters, case-sensitive as entered
// (input is trimmed only).
(function (root) {
  'use strict';
  var KEY = 'sa-premium';
  var PREVIEW_KEY = 'sa-tier-preview'; // mod-only tier preview (view as another tier)
  var TIERS = ['bronze', 'silver', 'gold', 'platinum', 'mod'];
  var TIER_LABEL = { bronze: 'BRONZE', silver: 'SILVER', gold: 'GOLD', platinum: 'PLATINUM', mod: 'MOD' };
  var TIER_COLOR = { bronze: '#cd7f32', silver: '#c0c0c0', gold: '#ffd60a', platinum: '#7fd4ff', mod: '#ff2e63' };
  var TIER_INK = { bronze: '#1a1208', silver: '#111318', gold: '#111318', platinum: '#0b2233', mod: '#ffffff' };
  function normTier(t) { t = String(t || '').toLowerCase(); return TIERS.indexOf(t) >= 0 ? t : null; }
  function tierRank(t) { return TIERS.indexOf(normTier(t) || 'bronze'); }
  // Building site (Wesley 2026-12-15): Test Model pages (test-models.html,
  // test-model-*.html — incl. future registry pages) or body.sa-building.
  // Same Mod gradient style, teal instead of pink/purple, building pages only.
  function isBuildingSite() {
    try {
      if (typeof document !== 'undefined' && document.body && document.body.classList.contains('sa-building')) return true;
      return /(^|\/)test-models?(-|\.html)/.test(String((typeof location !== 'undefined' && location.pathname) || '')) || /\/robinhood-fees\//.test(String((typeof location !== 'undefined' && location.pathname) || '')) || /(^|\/)strategies\.html$/.test(String((typeof location !== 'undefined' && location.pathname) || '')) || /(^|\/)information\.html$/.test(String((typeof location !== 'undefined' && location.pathname) || ''));
    } catch (e) { return false; }
  }
  function stored() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function realTier() {
    var v = stored();
    if (v && v.unlocked) {
      return normTier(v.tier) || (v.name === 'Wesley Hon' ? 'mod' : 'gold'); // legacy unlocks
    }
    return 'bronze'; // everyone starts at bronze
  }
  // Mod-only preview: view the site as another tier (gates, background,
  // badge) without losing mod. Honored only while the real tier is mod.
  function previewTier() {
    if (realTier() !== 'mod') return null;
    try { return normTier(localStorage.getItem(PREVIEW_KEY)); } catch (e) { return null; }
  }
  function premiumTier() { return previewTier() || realTier(); } // effective tier
  function setPreviewTier(t) {
    if (realTier() !== 'mod') return premiumTier();
    t = normTier(t);
    try {
      if (!t || t === 'mod') localStorage.removeItem(PREVIEW_KEY);
      else localStorage.setItem(PREVIEW_KEY, t);
    } catch (e) {}
    refreshBadge(); applyPageGate();
    return premiumTier();
  }
  function exitPreview() { return setPreviewTier(null); }
  var USERS_URL = 'premium-users.json';
  // Resolve relative to this script so mobile pages (m/) fetch repo-root JSON.
  try {
    var _src = typeof document !== 'undefined' && document.currentScript && document.currentScript.src;
    if (_src && /js\/core\/premium\.js/.test(_src)) {
      USERS_URL = _src.replace(/js\/core\/premium\.js.*$/, 'premium-users.json');
    }
  } catch (e) {}

  function isPremium(minTier) {
    // Bronze is the default for everyone; isPremium() = above bronze.
    // isPremium('gold') = gold or higher, etc.
    return tierRank(premiumTier()) >= tierRank(minTier || 'silver');
  }
  function premiumUser() {
    var v = stored();
    return v && v.unlocked ? v.name : null;
  }
  function setTier(name, tier, via) {
    tier = normTier(tier) || 'bronze';
    // Codes only upgrade; entering a lower-tier code never downgrades.
    if (tierRank(tier) < tierRank(realTier())) tier = realTier();
    try {
      localStorage.setItem(KEY, JSON.stringify({
        unlocked: true, name: name || TIER_LABEL[tier], tier: tier, at: Date.now(), via: via || 'code'
      }));
    } catch (e) {}
    refreshBadge();
    return tier;
  }
  function lockPremium() {
    // Note: if the bet file / cached profile carries a matching premium
    // hash, the next load auto-unlocks again (that is the point).
    try { localStorage.removeItem(KEY); localStorage.removeItem(PREVIEW_KEY); } catch (e) {}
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
        var tier = setTier(user.name || 'premium', user.tier, 'code');
        return { ok: true, name: user.name || 'premium', tier: tier };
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
  // Loading a profile JSON (sports-algo-bets.json / passkey / folder)
  // automatically grants at least Silver. Higher tiers still win:
  // setTier only upgrades, and a matching premiumCodeHash below can
  // raise it further (Wesley's file -> mod).
  function grantProfileTier(data) {
    var name = (data && (data.premiumName || (data.owner && data.owner.name) || data.name)) || premiumUser() || 'Silver';
    var tier = setTier(name, 'silver', 'profile-file');
    return { ok: true, name: name, tier: tier, via: 'profile-file' };
  }
  function autoUnlockFromBets(data, usersUrl) {
    var bp = betsPremium(data);
    if (!bp) return Promise.resolve(grantProfileTier(data));
    return fetch(usersUrl || USERS_URL, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('Could not load premium users (' + r.status + ').');
        return r.json();
      })
      .then(function (j) {
        var user = ((j && j.users) || []).filter(function (u) {
          return u && u.codeHash && String(u.codeHash).toLowerCase() === bp.hash;
        })[0];
        if (!user) return grantProfileTier(data); // profile loaded: at least silver
        var name = user.name || bp.name || 'premium';
        var tier = setTier(name, user.tier, 'bets-file');
        return { ok: true, name: name, tier: tier, via: 'bets-file' };
      })
      .catch(function () { return grantProfileTier(data); });
  }
  // Cached copy: profile/bets data already in this browser may carry the
  // hash (sa-profile after a bet-file load; scan other cached objects too).
  function autoUnlockFromCache(usersUrl) {
    if (realTier() === 'mod') { refreshBadge(); return Promise.resolve({ ok: true, name: premiumUser(), tier: 'mod' }); }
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
    if (found) return autoUnlockFromBets({ premiumCodeHash: found.hash, premiumName: found.name }, usersUrl);
    // A cached profile means a profile JSON was loaded before: silver min.
    try {
      var prof = JSON.parse(localStorage.getItem('sa-profile') || 'null');
      if (prof && (prof.name || prof.id)) return Promise.resolve(grantProfileTier(prof));
    } catch (e) {}
    return Promise.resolve({ ok: false, error: 'No cached profile.' });
  }
  // Gate an element: if not premium, replace its content with an
  // unlock prompt; on success, reload so gated content renders.
  // Usage: Premium.requirePremium(document.getElementById('premiumBox'))
  function requirePremium(el, minTier) {
    if (!el) return isPremium(minTier);
    if (isPremium(minTier)) { el.hidden = false; return true; }
    el.hidden = false;
    el.innerHTML =
      '<div class="premium-gate">' +
      '<p><b>' + TIER_LABEL[premiumTier()] + '</b> — enter a 16-character tier passcode to upgrade.</p>' +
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
      el.innerHTML = '<p class="cap">' + TIER_LABEL[premiumTier()] + ' unlocked as <b></b>. ' +
        '<button type="button" data-premium-lock>Reset to bronze</button></p>';
      el.querySelector('b').textContent = premiumUser();
      el.querySelector('[data-premium-lock]').addEventListener('click', function () {
        lockPremium(); location.reload();
      });
      return;
    }
    requirePremium(el);
  }



  // --- Tier gating: locked cards opaque/blurred + tier badge/color, NO lock icon anywhere ---
  // Usage: Premium.gate(el,'platinum','The Straddle') or data-tier="gold"
  // data-tier-label="Live Picks" in HTML. Mod sees all. Click opens unlock.
  function gate(el, minTier, label) {
    if (!el) return false;
    minTier = normTier(minTier) || 'silver';
    el.dataset.tier = minTier;
    if (label) el.dataset.tierLabel = label;
    return applyGate(el);
  }
  // NO lock icon on anything (buttons, cards, full-page gates):
  // tier border/tint + tier badge/label only.
  function sizeGate(el) {
    if (!el || !el.classList.contains('sa-locked')) return;
    var r = el.getBoundingClientRect ? el.getBoundingClientRect() : {height:0,width:0};
    var h = r.height || el.offsetHeight || 0, w = r.width || el.offsetWidth || 0;
    // Header/nav/pill/link/button gates are ALWAYS compact no-lock,
    // regardless of measured height (layout may not be settled at gate
    // time, which previously left the big lock+badge clipped in pills).
    var force = false;
    try {
      force = /^(A|BUTTON)$/.test(el.tagName || '') ||
        !!(el.closest && el.closest('header,nav,.top,.hnav,#menu,.mm-pages,.ph-top'));
    } catch (e) {}
    var compact = force || h < 84;
    el.classList.toggle('sa-gate-compact', compact);
    el.classList.add('sa-gate-nolock');
    el.classList.toggle('sa-gate-tiny', compact && w > 0 && w < 170);
  }
  function applyGate(el) {
    var minTier = normTier(el && el.dataset && el.dataset.tier);
    if (!el || !minTier) return true;
    injectPremiumStyle();
    el.classList.add('sa-gate');
    var unlocked = tierRank(premiumTier()) >= tierRank(minTier);
    var overlay = el.querySelector(':scope > .sa-lock-overlay');
    if (unlocked) {
      el.classList.remove('sa-locked','sa-gate-compact','sa-gate-nolock','sa-gate-tiny');
      TIERS.forEach(function (t) { el.classList.remove('sa-gate-' + t); });
      el.style.removeProperty('--sa-gate-color'); el.style.removeProperty('--sa-gate-ink'); el.style.removeProperty('border-color'); el.style.removeProperty('box-shadow');
      el.removeAttribute('aria-disabled');
      if (overlay) overlay.remove();
      return true;
    }
    TIERS.forEach(function (t) { el.classList.remove('sa-gate-' + t); });
    el.classList.add('sa-locked', 'sa-gate-' + minTier);
    el.style.setProperty('--sa-gate-color', TIER_COLOR[minTier], 'important');
    el.style.setProperty('--sa-gate-ink', TIER_INK[minTier], 'important');
    el.style.setProperty('border-color', TIER_COLOR[minTier], 'important');
    el.style.setProperty('box-shadow', '0 0 0 1px '+TIER_COLOR[minTier]+',0 0 14px '+TIER_COLOR[minTier]+'55', 'important');
    el.setAttribute('aria-disabled', 'true');
    el.title = (el.dataset.tierLabel || 'This feature') + ' requires ' + TIER_LABEL[minTier];
    if (!overlay) {
      overlay = document.createElement('span');
      overlay.className = 'sa-lock-overlay';
      overlay.setAttribute('role', 'button');
      overlay.setAttribute('aria-label', el.title + '.');
      el.appendChild(overlay);
    }
    overlay.innerHTML = '<span class="sa-lock-tier">\u2605 ' + TIER_LABEL[minTier] + '</span>' +
      '<span class="sa-lock-label">' + (el.dataset.tierLabel ? '' : '') + 'Locked \u2014 click to unlock</span>';
    if (el.dataset.tierLabel) overlay.lastChild.textContent = el.dataset.tierLabel;
    sizeGate(el);
    if (window.requestAnimationFrame) requestAnimationFrame(function(){ sizeGate(el); });
    setTimeout(function(){ sizeGate(el); }, 350);
    if (!el.dataset.saGateBound) {
      el.dataset.saGateBound = '1';
      el.addEventListener('click', function (e) {
        if (!el.classList.contains('sa-locked')) return;
        e.preventDefault(); e.stopPropagation();
        var now = Date.now();
        if (el.dataset.saLockArmed && now - (+el.dataset.saLockArmed) < 4000) {
          delete el.dataset.saLockArmed;
          showLockedPopup(el);
        } else {
          el.dataset.saLockArmed = String(now);
          el.classList.remove('sa-lock-shake'); void el.offsetWidth;
          el.classList.add('sa-lock-shake');
          setTimeout(function(){ el.classList.remove('sa-lock-shake'); }, 600);
        }
      }, true);
    }
    return false;
  }

  function wirePopupClose(wrap, card, input, go) {
    var prevFocus = document.activeElement;
    function close(){ wrap.remove(); document.removeEventListener('keydown', onKey, true); if(prevFocus&&prevFocus.focus)prevFocus.focus(); }
    function onKey(e){
      if(e.key==='Escape'){ e.preventDefault(); close(); }
      else if(e.key==='Enter' && go && document.activeElement===input){ go(); }
      else if(e.key==='Tab'){
        var f=card.querySelectorAll('button,input,[tabindex]'); if(!f.length)return;
        var first=f[0], last=f[f.length-1];
        if(e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
        else if(!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
      }
    }
    wrap.addEventListener('click', function(e){ if(e.target===wrap) close(); });
    card.querySelectorAll('[data-popup-close]').forEach(function(b){ b.addEventListener('click', close); });
    var startY=null;
    card.addEventListener('touchstart', function(e){ startY=e.touches[0].clientY; }, {passive:true});
    card.addEventListener('touchend', function(e){ if(startY!==null && e.changedTouches[0].clientY-startY>80) close(); startY=null; }, {passive:true});
    document.addEventListener('keydown', onKey, true);
    return close;
  }
  function showTierPanel() {
    injectPremiumStyle();
    var old=document.querySelector('.sa-locked-popup'); if(old) old.remove();
    var tier=premiumTier(), real=realTier(), preview=previewTier();
    var wrap=document.createElement('div');
    wrap.className='sa-locked-popup sa-tier-panel sa-gate-'+tier; wrap.style.setProperty('--sa-gate-color',TIER_COLOR[tier],'important'); wrap.style.setProperty('--sa-gate-ink',TIER_INK[tier],'important');
    wrap.setAttribute('role','dialog'); wrap.setAttribute('aria-modal','true'); wrap.setAttribute('aria-label','Tier status and upgrade');
    wrap.innerHTML='<div class="sa-locked-card">'+
      '<button type="button" class="sa-locked-close" data-popup-close aria-label="Close">&times;</button>'+
      '<div class="sa-locked-ic" aria-hidden="true">&#9733;</div>'+
      '<h2>Your tier</h2>'+
      '<p><span class="sa-lock-tier">&#9733; '+TIER_LABEL[tier]+'</span></p>'+
      '<p class="sa-locked-cur">'+(premiumUser()?'Unlocked as <b class="sa-tier-user"></b>. ':'Everyone starts at bronze. ')+(real==='mod'?(preview?'Previewing '+TIER_LABEL[preview]+' — your real tier is still MOD.':'Highest tier — all access, including Test Models.'):'Enter the 16-character code the mod gave you to upgrade.')+'</p>'+
      (real==='mod'?'<p class="sa-locked-cur"><b>Preview as tier</b> (mod only)</p><div class="sa-preview-row">'+TIERS.map(function(t){return '<button type="button" class="sa-preview-btn'+(tier===t?' on':'')+'" data-preview="'+t+'">'+TIER_LABEL[t]+'</button>'}).join('')+'</div>'+(preview?'<button type="button" class="sa-locked-unlock" data-exit-preview>Exit preview — back to MOD</button>':'')
        :'<input type="text" maxlength="16" autocomplete="off" placeholder="16-character tier code" aria-label="16-character tier code">'+
      '<button type="button" class="sa-locked-unlock">Upgrade tier</button>')+
      (real!=='mod'&&tier!=='bronze'?'<button type="button" class="sa-popup-closebtn" data-reset>Reset to bronze</button>':'')+
      '<button type="button" class="sa-popup-closebtn" data-popup-close>Close</button>' + '<span aria-live="polite"></span></div>';
    var ub=wrap.querySelector('.sa-tier-user'); if(ub) ub.textContent=premiumUser();
    var card=wrap.querySelector('.sa-locked-card'), input=wrap.querySelector('input'), msg=wrap.querySelector('span[aria-live]');
    function go(){ msg.textContent='Checking\u2026';
      unlockPremium(input.value).then(function(r){
        if(r.ok){ msg.textContent=TIER_LABEL[r.tier]+' unlocked. Reloading\u2026'; location.reload(); }
        else msg.textContent=r.error;
      }); }
    var ub2=wrap.querySelector('.sa-locked-unlock:not([data-exit-preview])'); if(ub2&&input) ub2.addEventListener('click', go);
    wrap.querySelectorAll('[data-preview]').forEach(function(b){ b.addEventListener('click', function(){ setPreviewTier(b.dataset.preview); location.reload(); }); });
    var ex=wrap.querySelector('[data-exit-preview]'); if(ex) ex.addEventListener('click', function(){ exitPreview(); location.reload(); });
    var rb=wrap.querySelector('[data-reset]'); if(rb) rb.addEventListener('click', function(){ lockPremium(); location.reload(); });
    wirePopupClose(wrap, card, input, go);
    document.body.appendChild(wrap);
    if(input) setTimeout(function(){ input.focus(); },0);
    return wrap;
  }

  function showLockedPopup(el) {
    injectPremiumStyle();
    var old = document.querySelector('.sa-locked-popup'); if (old) old.remove();
    var minTier = normTier(el && el.dataset && el.dataset.tier) || 'silver';
    var label = (el && el.dataset && el.dataset.tierLabel) || 'This feature';
    var cur = premiumTier();
    // Bronze -> Silver is not a tier-code upgrade: Silver comes with an
    // account, so prompt for the passkey JSON / account creation instead.
    var silverFromBronze = minTier === 'silver' && cur === 'bronze';
    var wrap = document.createElement('div');
    wrap.className = 'sa-locked-popup sa-gate-' + minTier; wrap.style.setProperty('--sa-gate-color', TIER_COLOR[minTier], 'important'); wrap.style.setProperty('--sa-gate-ink', TIER_INK[minTier], 'important');
    wrap.setAttribute('role','dialog'); wrap.setAttribute('aria-modal','true');
    wrap.innerHTML = '<div class="sa-locked-card">' +
       '<button type="button" class="sa-locked-close" data-popup-close aria-label="Close">\u00d7</button>' +
      '<div class="sa-locked-ic" aria-hidden="true">\u2605</div>' +
      '<h2>You can\u2019t access this yet</h2>' +
      '<p class="sa-locked-label"></p>' +
      '<p>Requires <span class="sa-lock-tier">\u2605 ' + TIER_LABEL[minTier] + '</span></p>' +
      (silverFromBronze
        ? '<p class="sa-locked-cur">You are currently <b>\u2605 ' + TIER_LABEL[cur] + '</b>. ' +
          TIER_LABEL[minTier] + ' comes with an account \u2014 upload your passkey JSON or create an account. No tier code needed.</p>' +
          '<button type="button" class="sa-locked-unlock" data-silver-upload>Upload passkey JSON</button>' +
          '<button type="button" class="sa-popup-closebtn" data-silver-create>Create account</button>' +
          '<input type="file" accept=".json,application/json" hidden>'
        : '<p class="sa-locked-cur">You are currently <b>\u2605 ' + TIER_LABEL[cur] + '</b>. Enter the code the mod gave you:</p>' +
          '<input type="text" maxlength="16" autocomplete="off" placeholder="16-character tier code">' +
          '<button type="button" class="sa-locked-unlock">Unlock ' + TIER_LABEL[minTier] + '</button>') +
      '<button type="button" class="sa-popup-closebtn" data-popup-close>Close</button>' + '<span aria-live="polite"></span></div>';
    wrap.querySelector('.sa-locked-label').textContent = label;
    var card = wrap.querySelector('.sa-locked-card'), msg = wrap.querySelector('span[aria-live]');
    document.body.appendChild(wrap);
    if (silverFromBronze) {
      var closePopup = wirePopupClose(wrap, card, null, null);
      var fileInput = wrap.querySelector('input[type=file]');
      // Hand off to the profile/passkey dialog when it is on the page;
      // otherwise upload the JSON right here (loading it grants Silver).
      var openAccount = function (mode) {
        if (typeof PCHIP !== 'undefined' && PCHIP && typeof PCHIP.ask === 'function') {
          closePopup(); PCHIP.ask(false, mode); return true;
        }
        return false;
      };
      wrap.querySelector('[data-silver-upload]').addEventListener('click', function () {
        if (!openAccount('upload')) fileInput.click();
      });
      wrap.querySelector('[data-silver-create]').addEventListener('click', function () {
        if (!openAccount('create')) msg.textContent = 'Open the home page and tap Load profile to create an account.';
      });
      fileInput.addEventListener('change', function () {
        var f = fileInput.files && fileInput.files[0]; fileInput.value = '';
        if (!f) return;
        msg.textContent = 'Loading passkey\u2026';
        f.text().then(function (t) { return autoUnlockFromBets(JSON.parse(t)); }).then(function (r) {
          if (r && r.ok) { msg.textContent = TIER_LABEL[r.tier] + ' unlocked. Reloading\u2026'; location.reload(); }
          else msg.textContent = (r && r.error) || 'That file could not be loaded.';
        }).catch(function () { msg.textContent = "That file isn't valid passkey JSON."; });
      });
      setTimeout(function(){ wrap.querySelector('[data-silver-upload]').focus(); },0);
      return wrap;
    }
    var input = wrap.querySelector('input');
    function go(){ msg.textContent='Checking\u2026';
      unlockPremium(input.value).then(function(r){
        if(r.ok && tierRank(r.tier) >= tierRank(minTier)){ msg.textContent=TIER_LABEL[r.tier]+' unlocked. Reloading\u2026'; location.reload(); }
        else if(r.ok){ msg.textContent='That code is '+TIER_LABEL[r.tier]+' \u2014 still below '+TIER_LABEL[minTier]+'.'; }
        else msg.textContent=r.error;
      }); }
    wrap.querySelector('.sa-locked-unlock').addEventListener('click', go);
    wirePopupClose(wrap, card, input, go);
    setTimeout(function(){ input.focus(); },0);
    return wrap;
  }

  // Bronze = random user, public info only (games/standings). Silver = bronze +
  // league guides, live Lab (no recommended bets), brackets, team schedules/
  // roster/schedule page. Betting guide + YouTube videos are higher (gold).
  // Platinum = all access except model testing; own bets can be logged
  // (profile/bet tracker platinum). Mod = everything incl. Test Models.
  var PAGE_TIERS = { 'lab.html':['silver','The Lab'], 'profile.html':['platinum','Profile & bet logging'],
    'bracket.html':['silver','Bracket viewing'], 'team.html':['silver','Team schedule & roster'],
    'cbb.html':['silver','League guides'], 'cfb.html':['silver','League guides'],
    'nfl.html':['silver','League guides'], 'nba.html':['silver','League guides'],
    'nhl.html':['silver','League guides'],
    'betting.html':['gold','Sports Betting Guide'], 'videos.html':['gold','YouTube Videos & Resources'],
    'picks.html':['gold','Live Picks'], 'model.html':['gold','Model'],
    'analysts.html':['mod','Analysts (mod only)'], 'test-models.html':['mod','Test Models (mod only)'], 'test-model-bet-outside.html':['mod','The Straddle (mod only)'], 'test-model-quarter-pace.html':['mod','Quarter Pace (mod only)'], 'test-model-mod-recommended.html':['mod','Mod Recommended Bets (mod only)'],
    'strategies.html':['mod','Strategies (mod only)'], 'information.html':['mod','Information (mod only)'],
    'game.html':['silver','Live game model'] };
  function applyPageGate() {
    if (typeof document === 'undefined' || !document.body) return;
    var page = (location.pathname.split('/').pop() || 'index.html');
    var spec = /\/robinhood-fees\//.test(location.pathname) ? ['mod','Robinhood Fees (mod only)'] : PAGE_TIERS[page]; if (!spec) return;
    var old = document.getElementById('sa-page-lock'); if (old) old.remove();
    if (tierRank(premiumTier()) >= tierRank(spec[0])) return;
    var d = document.createElement('div'); d.id = 'sa-page-lock';
    d.setAttribute('style','position:fixed;inset:0;z-index:9998;background:rgba(5,5,10,.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;cursor:pointer');
    d.innerHTML = '<div style="text-align:center;color:#fff;font-family:system-ui"><div style="font-size:56px">\u2605</div><h2>'+spec[1]+'</h2><p>Requires \u2605 '+TIER_LABEL[spec[0]]+' tier</p><p style="opacity:.8">Tap to enter your upgrade code</p></div>';
    d.addEventListener('click', function(){ var fake=document.createElement('div'); fake.dataset.tier=spec[0]; fake.dataset.tierLabel=spec[1]; showLockedPopup(fake); });
    document.body.appendChild(d);
  }
  // Parlays are Platinum everywhere (builder, recommended parlays, cards,
  // Add-to-parlay buttons) on desktop + mobile, incl. dynamic content.
  // Logging a parlay is also Platinum (bet logging).
  function tagParlays(scope) {
    try {
      scope.querySelectorAll('[id*="parlay" i],[class*="parlay" i]').forEach(function (el) {
        if ((!el.dataset.tier || (el.dataset.tier==='gold' && /parlay/i.test(el.dataset.tierLabel||''))) && !/log/i.test(el.id || '')) { el.dataset.tier = 'platinum'; el.dataset.tierLabel = el.dataset.tierLabel || 'Parlays'; }
      });
      scope.querySelectorAll('button,a').forEach(function (el) {
        var t = (el.textContent || '').trim();
        if (/parlay/i.test(t) && !/^log/i.test(t) && !el.dataset.tier && !el.closest('[data-tier="platinum"],[data-tier="mod"]')) {
          el.dataset.tier = 'platinum'; el.dataset.tierLabel = 'Parlays';
        }
      });
      scope.querySelectorAll('h2,h3,h4').forEach(function (h) {
        if (/^\s*(recommended\s+)?parlays?\b/i.test(h.textContent || '')) {
          var card = h.closest('.card,.sec,section,article,li') || h.parentElement;
          if (card && !card.dataset.tier) { card.dataset.tier = 'platinum'; card.dataset.tierLabel = 'Parlays'; }
        }
      });
    } catch (e) {}
  }
  // F1 season results/standings/calendar/driver archive are Silver.
  // Basic next-race hero stays Bronze. Safety net for dynamic/cached F1 DOM.
  function tagF1(scope) {
    try {
      scope.querySelectorAll('#champ,#cal,.f1p-sec,.f1p-bar').forEach(function (el) {
        if (!el.dataset.tier) { el.dataset.tier = 'silver'; el.dataset.tierLabel = el.id === 'cal' ? 'F1 season results & calendar' : el.id === 'champ' ? 'F1 championship standings' : 'F1 season archive'; }
      });
    } catch (e) {}
  }
  function applyGates(rootEl) {
    if (typeof document === 'undefined') return;
    var scope = rootEl && rootEl.querySelectorAll ? rootEl : document;
    tagParlays(scope === document ? document : scope); tagF1(scope === document ? document : scope);
    if (scope !== document && scope.dataset && scope.dataset.tier) applyGate(scope);
    scope.querySelectorAll('[data-tier]').forEach(applyGate);
    if (typeof window !== 'undefined' && !window.__saGateResize) {
      window.__saGateResize = 1;
      var rt = null;
      window.addEventListener('resize', function () {
        clearTimeout(rt);
        rt = setTimeout(function () {
          document.querySelectorAll('.sa-locked').forEach(sizeGate);
        }, 120);
      });
    }
  }
  var gateObserver = null;
  function watchGates() {
    if (gateObserver || typeof MutationObserver === 'undefined' || !document.body) return;
    gateObserver = new MutationObserver(function (muts) {
      var need = false;
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType === 1 && !n.classList.contains('sa-lock-overlay') &&
              (n.dataset && n.dataset.tier || /(parlay|f1p|champ|cal)/i.test((n.id||'')+' '+(n.className||'')+' '+(n.textContent||'').slice(0,120)) || n.querySelector && n.querySelector('[data-tier],#menu,.pf-hero'))) need = true;
        });
      });
      if (need) { mountBadge(); applyGates(); }
    });
    gateObserver.observe(document.body, { childList: true, subtree: true });
  }

  // --- Premium status badge (auto-mounted in header/nav on every page) ---
  function injectPremiumStyle() {
    if (document.getElementById('sa-premium-style')) return;
    var st = document.createElement('style');
    st.id = 'sa-premium-style';
    st.textContent =
      '.sa-premium-badge{cursor:pointer;font:700 11px/1 system-ui,sans-serif;letter-spacing:.08em;' +
      'padding:6px 10px;border-radius:999px;border:1px solid #cd7f32;background:linear-gradient(135deg,#e8a56b,#cd7f32);' +
      'color:#1a1208;white-space:nowrap;flex:none}' +
      '.sa-premium-badge.tier-silver{border-color:#e8e8e8;background:linear-gradient(135deg,#ffffff,#c0c0c0 55%,#8f9aa6);color:#15181d;box-shadow:0 0 8px rgba(192,192,192,.55)}' +
      '.sa-premium-badge.tier-gold{border-color:#ffd60a;background:linear-gradient(135deg,#ffe45c,#ffb300);color:#111318;box-shadow:0 0 10px rgba(255,214,10,.65)}' +
      '.sa-premium-badge.tier-platinum{border-color:#bfefff;background:linear-gradient(135deg,#ffffff,#bfefff 45%,#7fd4ff);color:#0b2233;box-shadow:0 0 12px rgba(127,212,255,.75)}' +
      '.sa-premium-badge.tier-mod{border-color:#ff4d6d;background:linear-gradient(135deg,#7b2ff7,#ff2e63);color:#fff;box-shadow:0 0 14px rgba(255,46,99,.8)}' +
      'header.top,.ph-top{position:sticky;top:0;z-index:60;background-color:#0d0f14;backdrop-filter:blur(14px) saturate(1.25);-webkit-backdrop-filter:blur(14px) saturate(1.25)}' +
      'body.sa-tier-bronze header.top,body.sa-tier-bronze .ph-top{background:linear-gradient(90deg,#3a2413,#171a21 55%,#10131a);border-bottom:2px solid #cd7f32}' +
      'body.sa-tier-silver header.top,body.sa-tier-silver .ph-top{background:linear-gradient(90deg,#4a5058,#22262e 55%,#10131a);border-bottom:2px solid #c0c0c0;box-shadow:0 2px 14px rgba(192,192,192,.35)}' +
      'body.sa-tier-gold header.top,body.sa-tier-gold .ph-top{background:linear-gradient(90deg,#4d3d05,#2b2410 50%,#10131a);border-bottom:2px solid #ffd60a;box-shadow:0 2px 14px rgba(255,214,10,.35)}' +
      'body.sa-tier-platinum header.top,body.sa-tier-platinum .ph-top{background:linear-gradient(90deg,#17445c,#16242f 55%,#10131a);border-bottom:2px solid #bfefff;box-shadow:0 2px 16px rgba(127,212,255,.45)}' +
      'body.sa-tier-mod header.top,body.sa-tier-mod .ph-top{background:linear-gradient(90deg,#3d1478,#5c1236 55%,#1c0f2e);border-bottom:2px solid #ff2e63;box-shadow:0 2px 18px rgba(255,46,99,.5)}' +
      'html{background:#0d0f14}' +
      'body.sa-tier-bronze,body.sa-tier-silver,body.sa-tier-gold,body.sa-tier-platinum,body.sa-tier-mod{background-color:#0d0f14;background-attachment:fixed;min-height:100vh}' +
      'body.sa-tier-bronze{background-image:radial-gradient(1100px 520px at 50% -120px,rgba(205,127,50,.38),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(160,90,35,.26),transparent 65%)}' +
      'body.sa-tier-silver{background-image:radial-gradient(1100px 520px at 50% -120px,rgba(192,192,192,.30),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(150,160,180,.22),transparent 65%)}' +
      'body.sa-tier-gold{background-image:radial-gradient(1100px 520px at 50% -120px,rgba(255,214,10,.32),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(255,150,0,.20),transparent 65%)}' +
      'body.sa-tier-platinum{background-image:radial-gradient(1100px 520px at 50% -120px,rgba(127,212,255,.36),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(90,160,220,.24),transparent 65%)}' +
      'body.sa-tier-mod{background-image:radial-gradient(1100px 540px at 18% -120px,rgba(123,47,247,.42),transparent 65%),radial-gradient(900px 460px at 92% -80px,rgba(255,46,99,.30),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(255,46,99,.18),transparent 65%)}' +
      'body.sa-tier-bronze{background-color:#1d130b}body.sa-tier-silver{background-color:#171a20}body.sa-tier-gold{background-color:#1d1807}body.sa-tier-platinum{background-color:#0e1a24}body.sa-tier-mod{background-color:#1c0f2e}' +
      'body.sa-tier-bronze .pf-hero{border:1px solid rgba(205,127,50,.7)}' + 
      'body.sa-tier-silver .pf-hero{background:linear-gradient(135deg,rgba(255,255,255,.24),rgba(192,192,192,.12) 45%,rgba(23,26,33,.92) 78%);border:1px solid #c0c0c0;box-shadow:0 0 22px rgba(192,192,192,.35)}' +
      'body.sa-tier-gold .pf-hero{background:linear-gradient(135deg,rgba(255,228,92,.28),rgba(255,179,0,.14) 42%,rgba(23,26,33,.92) 78%);border:1px solid rgba(255,214,10,.75);box-shadow:0 0 24px rgba(255,214,10,.35)}' +
      'body.sa-tier-platinum .pf-hero{background:linear-gradient(135deg,rgba(255,255,255,.34),rgba(127,212,255,.18) 45%,rgba(23,26,33,.92) 80%);border:1px solid #bfefff;box-shadow:0 0 26px rgba(127,212,255,.5)}' +
      'body.sa-tier-mod .pf-hero{background:linear-gradient(135deg,rgba(123,47,247,.42),rgba(255,46,99,.24) 48%,rgba(23,26,33,.92) 82%);border:1px solid #ff2e63;box-shadow:0 0 28px rgba(255,46,99,.55)}' +
      'body.sa-tier-bronze .pf-av{box-shadow:0 0 0 3px #cd7f32}' +
      'body.sa-tier-silver .pf-av{box-shadow:0 0 0 3px #c0c0c0,0 0 16px rgba(192,192,192,.8)}' +
      'body.sa-tier-gold .pf-av{box-shadow:0 0 0 3px #ffd60a,0 0 18px rgba(255,214,10,.8)}' +
      'body.sa-tier-platinum .pf-av{box-shadow:0 0 0 3px #bfefff,0 0 20px rgba(127,212,255,.9)}' +
      'body.sa-tier-mod .pf-av{box-shadow:0 0 0 3px #ff2e63,0 0 22px rgba(255,46,99,.95)}' +
      '.sa-premium-hero-badge{margin:6px 0}' +
      '.sa-gate{position:relative!important}' +
      '.sa-locked{cursor:pointer!important;overflow:hidden!important;box-sizing:border-box!important;border:2px solid var(--sa-gate-color,#c0c0c0)!important;box-shadow:0 0 0 1px var(--sa-gate-color,#c0c0c0),0 0 18px color-mix(in srgb,var(--sa-gate-color,#c0c0c0) 45%,transparent)!important}' +
      '.sa-locked>*:not(.sa-lock-overlay){opacity:.38!important;filter:blur(3px) saturate(.6)!important;pointer-events:none!important;user-select:none!important}' +
      '.sa-lock-overlay{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:10px;box-sizing:border-box;overflow:hidden;border-radius:inherit;background:color-mix(in srgb,var(--sa-gate-color,#c0c0c0) 16%,rgba(10,12,16,.55));color:#fff;font:700 13px/1.25 system-ui,sans-serif;letter-spacing:.04em}' +
      '.sa-lock-ic{display:none!important}' +
      '.sa-lock-overlay .sa-lock-tier{flex:none;max-width:100%;box-sizing:border-box;padding:4px 10px;border-radius:999px;background:var(--sa-gate-color,#c0c0c0);color:var(--sa-gate-ink,#111318);font-size:11px;line-height:1.2;letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.sa-lock-overlay .sa-lock-label{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      /* Compact: small buttons/pills/links (header Live Picks etc.) — one row, fits inside */ +
      '.sa-gate-compact .sa-lock-overlay{flex-direction:row;justify-content:flex-end;gap:0;padding:2px 6px;background:color-mix(in srgb,var(--sa-gate-color,#c0c0c0) 12%,transparent)}' +
      '.sa-gate-compact .sa-lock-ic{display:none}' +
      '.sa-gate-compact .sa-lock-tier{padding:2px 7px;font-size:9.5px;letter-spacing:.06em}' +
      '.sa-gate-compact .sa-lock-label{display:none}' +
      '.sa-locked.sa-gate-compact>*:not(.sa-lock-overlay){opacity:.62!important;filter:none!important}' +
      '.sa-gate-tiny .sa-lock-overlay{padding:1px 4px}' +
      '.sa-gate-tiny .sa-lock-tier{padding:1px 5px;font-size:8.5px;letter-spacing:.03em}' +
      /* Belt-and-braces: header/nav/pill/link/button gates never show the
         big lock, even if sizing ran before layout. Badge fits inside. */
      '.sa-locked{position:relative}' +
      'header .sa-locked .sa-lock-ic,nav .sa-locked .sa-lock-ic,.hnav .sa-locked .sa-lock-ic,#menu .sa-locked .sa-lock-ic,a.sa-locked .sa-lock-ic,button.sa-locked .sa-lock-ic,.sa-gate-nolock .sa-lock-ic{display:none!important}' +
      'header .sa-locked .sa-lock-label,nav .sa-locked .sa-lock-label,.hnav .sa-locked .sa-lock-label,#menu .sa-locked .sa-lock-label,a.sa-locked .sa-lock-label,button.sa-locked .sa-lock-label,.sa-gate-nolock .sa-lock-label{display:none!important}' +
      'header .sa-lock-overlay,nav .sa-lock-overlay,.hnav .sa-lock-overlay,#menu .sa-lock-overlay,a.sa-locked .sa-lock-overlay,button.sa-locked .sa-lock-overlay,.sa-gate-nolock .sa-lock-overlay{flex-direction:row!important;align-items:center!important;justify-content:flex-end!important;gap:0!important;padding:2px 6px!important;overflow:hidden!important}' +
      'header .sa-lock-tier,nav .sa-lock-tier,.hnav .sa-lock-tier,#menu .sa-lock-tier,a.sa-locked .sa-lock-tier,button.sa-locked .sa-lock-tier,.sa-gate-nolock .sa-lock-tier{flex:none!important;max-height:calc(100% - 2px);padding:1px 6px!important;font-size:9px!important;line-height:1.15!important}' +
      /* Menu/page rows: keep badge inside row height */ +
      '#menu .sa-lock-overlay,.mm-pages .sa-lock-overlay{padding:4px 8px}' +
      '.sa-gate-bronze{--sa-gate-color:#cd7f32!important;--sa-gate-ink:#1a1208!important}.sa-gate-silver{--sa-gate-color:#c0c0c0!important;--sa-gate-ink:#111318!important}.sa-gate-gold{--sa-gate-color:#ffd60a!important;--sa-gate-ink:#111318!important}.sa-gate-platinum{--sa-gate-color:#7fd4ff!important;--sa-gate-ink:#0b2233!important}.sa-gate-mod{--sa-gate-color:#ff2e63!important;--sa-gate-ink:#ffffff!important}' +
      '@keyframes sa-lock-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}' +
      '.sa-lock-shake{animation:sa-lock-shake .5s ease}.sa-lock-shake .sa-lock-tier{transform:scale(1.12)}' +
      '.sa-locked-popup{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(5,7,10,.78);backdrop-filter:blur(8px);--sa-gate-color:#ffd60a}' +
      '.sa-locked-popup.sa-gate-bronze{--sa-gate-color:#cd7f32!important;--sa-gate-ink:#1a1208!important}.sa-locked-popup.sa-gate-silver{--sa-gate-color:#c0c0c0!important;--sa-gate-ink:#111318!important}.sa-locked-popup.sa-gate-gold{--sa-gate-color:#ffd60a!important;--sa-gate-ink:#111318!important}.sa-locked-popup.sa-gate-platinum{--sa-gate-color:#7fd4ff!important;--sa-gate-ink:#0b2233!important}.sa-locked-popup.sa-gate-mod{--sa-gate-color:#ff2e63!important;--sa-gate-ink:#ffffff!important}' +
      '.sa-locked-card button,.sa-locked-card input{transition:background-color .18s ease,border-color .18s ease,color .18s ease,box-shadow .18s ease}' +
      '.sa-locked-card button:hover,.sa-locked-card button:focus-visible,.sa-locked-card input:hover,.sa-locked-card input:focus-visible{background:var(--sa-gate-color)!important;border-color:var(--sa-gate-color)!important;color:var(--sa-gate-ink,#111318)!important;box-shadow:0 0 18px color-mix(in srgb,var(--sa-gate-color) 65%,transparent);outline:none}' +
      '.sa-locked-card input:hover::placeholder,.sa-locked-card input:focus-visible::placeholder{color:var(--sa-gate-ink,#111318);opacity:.75}' +
      '.sa-locked-card{position:relative;width:min(420px,94vw);max-height:92svh;overflow-y:auto;display:flex;flex-direction:column;align-items:stretch;gap:12px;text-align:center;color:#f5f7fa;background:linear-gradient(160deg,color-mix(in srgb,var(--sa-gate-color) 24%,#171a21),#10131a 62%);border:2px solid var(--sa-gate-color);border-radius:24px;padding:38px 30px 30px;box-shadow:0 24px 80px rgba(0,0,0,.65),0 0 42px color-mix(in srgb,var(--sa-gate-color) 55%,transparent);font:15px/1.45 system-ui,sans-serif}' +
      '.sa-locked-card h2{margin:0;font-size:27px;line-height:1.15}.sa-locked-card p{margin:0;line-height:1.5;overflow-wrap:anywhere}.sa-locked-ic{font-size:52px;line-height:1}.sa-locked-label{font-weight:700;color:var(--sa-gate-color)}' +
      '.sa-locked-card .sa-lock-tier{display:inline-block;padding:5px 12px;margin:2px 0;border-radius:999px;background:var(--sa-gate-color);color:var(--sa-gate-ink,#111318);font-weight:800;letter-spacing:.08em;line-height:1.2;white-space:nowrap}' +
      '.sa-locked-cur{opacity:.82}.sa-locked-card input{width:100%;box-sizing:border-box;padding:12px;margin:2px 0 0;border-radius:12px;border:1px solid #555;background:#0b0e13;color:#fff;text-align:center;letter-spacing:.12em}' +
      'header.top,.top{flex-wrap:wrap!important}header.top .hnav,.ph-top{flex-wrap:wrap;min-width:0;max-width:100%}header.top .sb{min-width:0;overflow:hidden}.sa-premium-badge{max-width:100%;overflow:hidden;text-overflow:ellipsis}' +
      '.sa-locked-unlock{width:100%;cursor:pointer;padding:12px;border:0;border-radius:12px;background:var(--sa-gate-color);color:var(--sa-gate-ink,#111318);font-weight:800}' +
      '.sa-locked-close{position:absolute;top:8px;right:8px;width:48px;height:48px;cursor:pointer;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:32px;line-height:1}' + '.sa-locked-close:hover{background:rgba(255,255,255,.25)}' + '.sa-popup-closebtn{width:100%;cursor:pointer;padding:12px;margin-top:10px;border:1px solid #555;border-radius:12px;background:transparent;color:#f5f7fa;font-weight:700}' + '.sa-premium-menu-badge{display:block;margin:8px 0;width:100%;padding:10px;font-size:13px}' +
      '.sa-locked-card span[aria-live]{display:block;margin-top:10px;min-height:1em}' +
      '.sa-premium-panel{position:fixed;top:56px;right:12px;z-index:9999;max-width:min(320px,92vw);' +
      'background:#171a21;color:#f2f2f2;border:1px solid #cd7f32;border-radius:12px;padding:14px;' +
      'box-shadow:0 8px 30px rgba(0,0,0,.5);font:14px system-ui,sans-serif}' +
      '.sa-premium-panel input{width:100%;box-sizing:border-box;padding:8px;margin:8px 0;' +
      'border-radius:8px;border:1px solid #555;background:#0f1116;color:#fff}' +
      '.sa-preview-row{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}' +
      '.sa-preview-btn{cursor:pointer;padding:8px 10px;border-radius:999px;border:1px solid #555;background:transparent;color:#f5f7fa;font:700 11px system-ui,sans-serif;letter-spacing:.06em}' +
      '.sa-preview-btn.on{background:var(--sa-gate-color);border-color:var(--sa-gate-color);color:var(--sa-gate-ink,#111318)}' +
      '.sa-preview-banner{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:9999;display:flex;align-items:center;gap:10px;max-width:94vw;padding:8px 8px 8px 14px;border-radius:999px;background:#171a21;color:#fff;border:2px solid var(--sa-gate-color,#ff2e63);box-shadow:0 10px 34px rgba(0,0,0,.6);font:700 13px system-ui,sans-serif;white-space:nowrap}' +
      '.sa-preview-banner button{cursor:pointer;padding:7px 12px;border:0;border-radius:999px;background:#ff2e63;color:#fff;font-weight:800}' +
      '.sa-premium-panel button{cursor:pointer;padding:7px 12px;border-radius:8px;border:0;' +
      'background:linear-gradient(135deg,#e8a56b,#cd7f32);color:#111318;font-weight:700}' +
      /* Light mode (html[data-mode=light] from header switch; tokens flip via color-scheme):
         tier tint over a light base, dark ink, readable header/cards/popups. Dark rules above unchanged. */
      ':root[data-mode=light]{background:#f7f5f2}' +
      ':root[data-mode=light] body.sa-tier-bronze{background-color:#faf3ea;background-image:radial-gradient(1100px 520px at 50% -120px,rgba(205,127,50,.34),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(160,90,35,.20),transparent 65%)}' +
      ':root[data-mode=light] body.sa-tier-silver{background-color:#f2f4f7;background-image:radial-gradient(1100px 520px at 50% -120px,rgba(120,135,155,.30),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(150,160,180,.22),transparent 65%)}' +
      ':root[data-mode=light] body.sa-tier-gold{background-color:#fdf8e3;background-image:radial-gradient(1100px 520px at 50% -120px,rgba(255,190,0,.34),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(255,150,0,.20),transparent 65%)}' +
      ':root[data-mode=light] body.sa-tier-platinum{background-color:#edf7fd;background-image:radial-gradient(1100px 520px at 50% -120px,rgba(70,170,230,.32),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(90,160,220,.22),transparent 65%)}' +
      ':root[data-mode=light] body.sa-tier-mod{background-color:#faf0f7;background-image:radial-gradient(1100px 540px at 18% -120px,rgba(123,47,247,.28),transparent 65%),radial-gradient(900px 460px at 92% -80px,rgba(255,46,99,.24),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(255,46,99,.14),transparent 65%)}' +
      ':root[data-mode=light] .pf-hero{color:#111318}' +
      ':root[data-mode=light] body.sa-tier-silver .pf-hero{background:linear-gradient(135deg,rgba(255,255,255,.9),rgba(192,192,192,.28) 45%,rgba(255,255,255,.94) 78%)}' +
      ':root[data-mode=light] body.sa-tier-gold .pf-hero{background:linear-gradient(135deg,rgba(255,240,170,.9),rgba(255,200,40,.28) 42%,rgba(255,255,255,.94) 78%)}' +
      ':root[data-mode=light] body.sa-tier-platinum .pf-hero{background:linear-gradient(135deg,rgba(255,255,255,.92),rgba(127,212,255,.30) 45%,rgba(255,255,255,.95) 80%)}' +
      ':root[data-mode=light] body.sa-tier-mod .pf-hero{background:linear-gradient(135deg,rgba(210,170,255,.55),rgba(255,150,190,.34) 48%,rgba(255,255,255,.94) 82%)}' +
      ':root[data-mode=light] .sa-lock-overlay{background:color-mix(in srgb,var(--sa-gate-color,#c0c0c0) 18%,rgba(255,255,255,.62));color:#111318}' +
      ':root[data-mode=light] .sa-gate-compact .sa-lock-overlay{background:color-mix(in srgb,var(--sa-gate-color,#c0c0c0) 14%,transparent)}' +
      ':root[data-mode=light] .sa-locked-popup{background:rgba(240,242,245,.72)}' +
      ':root[data-mode=light] .sa-locked-card{color:#111318;background:linear-gradient(160deg,color-mix(in srgb,var(--sa-gate-color) 26%,#ffffff),#ffffff 62%);box-shadow:0 24px 80px rgba(20,24,32,.28),0 0 42px color-mix(in srgb,var(--sa-gate-color) 45%,transparent)}' +
      ':root[data-mode=light] .sa-locked-card input{border-color:#b9c0ca;background:#ffffff;color:#111318}' +
      ':root[data-mode=light] .sa-locked-close{background:rgba(17,19,24,.08);color:#111318}' +
      ':root[data-mode=light] .sa-popup-closebtn{border-color:#b9c0ca;color:#111318}' +
      ':root[data-mode=light] .sa-premium-panel{background:#ffffff;color:#111318;box-shadow:0 8px 30px rgba(20,24,32,.22)}' +
      ':root[data-mode=light] .sa-premium-panel input{border-color:#b9c0ca;background:#ffffff;color:#111318}' +
      ':root[data-mode=light] .sa-preview-btn{border-color:#b9c0ca;color:#111318}' +
      ':root[data-mode=light] .sa-preview-banner{background:#ffffff;color:#111318;box-shadow:0 10px 34px rgba(20,24,32,.25)}' +
      '.sa-locked[data-tier=bronze],.sa-locked.sa-gate-bronze{--sa-gate-color:#cd7f32!important;--sa-gate-ink:#1a1208!important;border-color:#cd7f32!important;box-shadow:0 0 0 1px #cd7f32,0 0 14px #cd7f3255!important}' +
      '.sa-locked[data-tier=bronze]>.sa-lock-overlay,.sa-locked.sa-gate-bronze>.sa-lock-overlay{background:rgba(205,127,50,.14)!important}' +
      '.sa-locked[data-tier=bronze] .sa-lock-tier,.sa-locked.sa-gate-bronze .sa-lock-tier{background:#cd7f32!important;color:#1a1208!important}' +
      '.sa-locked[data-tier=silver],.sa-locked.sa-gate-silver{--sa-gate-color:#c0c0c0!important;--sa-gate-ink:#111318!important;border-color:#c0c0c0!important;box-shadow:0 0 0 1px #c0c0c0,0 0 14px #c0c0c055!important}' +
      '.sa-locked[data-tier=silver]>.sa-lock-overlay,.sa-locked.sa-gate-silver>.sa-lock-overlay{background:rgba(192,192,192,.14)!important}' +
      '.sa-locked[data-tier=silver] .sa-lock-tier,.sa-locked.sa-gate-silver .sa-lock-tier{background:#c0c0c0!important;color:#111318!important}' +
      '.sa-locked[data-tier=gold],.sa-locked.sa-gate-gold{--sa-gate-color:#ffd60a!important;--sa-gate-ink:#111318!important;border-color:#ffd60a!important;box-shadow:0 0 0 1px #ffd60a,0 0 14px #ffd60a55!important}' +
      '.sa-locked[data-tier=gold]>.sa-lock-overlay,.sa-locked.sa-gate-gold>.sa-lock-overlay{background:rgba(255,214,10,.14)!important}' +
      '.sa-locked[data-tier=gold] .sa-lock-tier,.sa-locked.sa-gate-gold .sa-lock-tier{background:#ffd60a!important;color:#111318!important}' +
      '.sa-locked[data-tier=platinum],.sa-locked.sa-gate-platinum{--sa-gate-color:#7fd4ff!important;--sa-gate-ink:#0b2233!important;border-color:#7fd4ff!important;box-shadow:0 0 0 1px #7fd4ff,0 0 14px #7fd4ff55!important}' +
      '.sa-locked[data-tier=platinum]>.sa-lock-overlay,.sa-locked.sa-gate-platinum>.sa-lock-overlay{background:rgba(127,212,255,.14)!important}' +
      '.sa-locked[data-tier=platinum] .sa-lock-tier,.sa-locked.sa-gate-platinum .sa-lock-tier{background:#7fd4ff!important;color:#0b2233!important}' +
      '.sa-locked[data-tier=mod],.sa-locked.sa-gate-mod{--sa-gate-color:#ff2e63!important;--sa-gate-ink:#ffffff!important;border-color:#ff2e63!important;box-shadow:0 0 0 1px #ff2e63,0 0 14px #ff2e6355!important}' +
      '.sa-locked[data-tier=mod]>.sa-lock-overlay,.sa-locked.sa-gate-mod>.sa-lock-overlay{background:rgba(255,46,99,.14)!important}' +
      '.sa-locked[data-tier=mod] .sa-lock-tier,.sa-locked.sa-gate-mod .sa-lock-tier{background:#ff2e63!important;color:#ffffff!important}' +
      /* Building site: Mod gradient same style, teal (building/test pages only) */
      'body.sa-building.sa-tier-mod header.top,body.sa-building.sa-tier-mod .ph-top{background:linear-gradient(90deg,#03211e,#04302b 55%,#02181a)!important;border-bottom:2px solid #0d9488!important;box-shadow:0 2px 12px rgba(13,148,136,.25)!important}' +
      'body.sa-building .sa-premium-badge.tier-mod{border-color:#14b8a6!important;background:linear-gradient(135deg,#0b4f47,#0d9488)!important;color:#fff!important;box-shadow:0 0 8px rgba(13,148,136,.35)!important}' +
      'body.sa-building.sa-tier-mod{background-color:#041614;background-image:radial-gradient(1100px 540px at 18% -120px,rgba(13,148,136,.16),transparent 65%),radial-gradient(900px 460px at 92% -80px,rgba(45,212,191,.10),transparent 65%),radial-gradient(800px 420px at 100% 110%,rgba(20,184,166,.07),transparent 65%)}' +
      ':root[data-mode=light] body.sa-building.sa-tier-mod{background-color:#f2f7f6;background-image:radial-gradient(1100px 540px at 18% -120px,rgba(13,148,136,.10),transparent 65%),radial-gradient(900px 460px at 92% -80px,rgba(45,212,191,.08),transparent 65%)}' +
      'body.sa-building .sa-locked[data-tier=mod],body.sa-building .sa-locked.sa-gate-mod{--sa-gate-color:#14b8a6!important;border-color:#14b8a6!important;box-shadow:0 0 0 1px #14b8a6,0 0 14px rgba(20,184,166,.35)!important}' +
      'body.sa-building .sa-locked[data-tier=mod] .sa-lock-tier,body.sa-building .sa-locked.sa-gate-mod .sa-lock-tier{background:#14b8a6!important;color:#04211d!important}';
    document.head.appendChild(st);
  }
  function makeBadge(on, extra) {
    var tier = premiumTier();
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sa-premium-badge tier-' + tier + (extra ? ' ' + extra : '');
    b.textContent = '\u2605 ' + TIER_LABEL[tier] + (previewTier() ? ' \u00b7 PREVIEW' : '');
    b.title = TIER_LABEL[tier] + (premiumUser() ? (' — ' + premiumUser()) : ' — click to upgrade');
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); showTierPanel(); });
    return b;
  }
  function refreshBadge() {
    if (typeof document === 'undefined' || !document.body) return;
    document.querySelectorAll('.sa-premium-badge').forEach(function (b) { b.remove(); });
    mountBadge(); applyGates();
  }
  function mountBadge() {
    if (typeof document === 'undefined' || !document.body) return;
    injectPremiumStyle();
    var on = isPremium();
    var tier = premiumTier();
    document.body.classList.toggle('sa-building', isBuildingSite());
    document.body.classList.toggle('sa-premium-on', on);
    TIERS.forEach(function (t) { document.body.classList.toggle('sa-tier-' + t, t === tier); });
    document.documentElement.dataset.premium = tier;
    document.documentElement.dataset.realPremium = realTier();
    mountPreviewBanner();
    var host = document.querySelector('header.top .hnav') ||
               document.querySelector('.ph-top') ||
               document.querySelector('header nav, header, nav');
    if (host && !host.querySelector(':scope > .sa-premium-badge')) {
      var b = makeBadge(on);
      if (host.classList.contains('hnav')) host.insertBefore(b, host.firstChild);
      else host.appendChild(b);
    }
    // Menu: tier status where users look for it, clickable to upgrade.
    var menuHost = document.querySelector('#menu .mm-left') || document.querySelector('#menu');
    if (menuHost && !menuHost.querySelector('.sa-premium-menu-badge')) {
      var mb2 = makeBadge(on, 'sa-premium-menu-badge');
      var prof = menuHost.querySelector('#mmProf');
      if (prof && prof.parentNode === menuHost) menuHost.insertBefore(mb2, prof.nextSibling);
      else menuHost.insertBefore(mb2, menuHost.firstChild);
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
  function mountPreviewBanner() {
    var old = document.querySelector('.sa-preview-banner'); if (old) old.remove();
    var pv = previewTier(); if (!pv || pv === 'mod') return;
    var bar = document.createElement('div');
    bar.className = 'sa-preview-banner sa-gate-' + pv;
    bar.innerHTML = '<span>Previewing \u2605 ' + TIER_LABEL[pv] + ' (real: MOD)</span><button type="button">Exit preview</button>';
    bar.querySelector('button').addEventListener('click', function () { exitPreview(); location.reload(); });
    document.body.appendChild(bar);
  }
  function togglePanel() { showTierPanel(); }
  if (typeof document !== 'undefined') {
    var boot = function () { mountBadge(); applyGates(); applyPageGate(); watchGates(); autoUnlockFromCache(); };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else boot();
  }

  var api = {
    isPremium: isPremium, premiumUser: premiumUser, premiumTier: premiumTier, realTier: realTier, previewTier: previewTier, setPreviewTier: setPreviewTier, exitPreview: exitPreview, TIERS: TIERS.slice(),
    unlockPremium: unlockPremium, lockPremium: lockPremium,
    requirePremium: requirePremium, mountUnlock: mountUnlock, gate: gate, applyGates: applyGates, showLockedPopup: showLockedPopup, showTierPanel: showTierPanel, togglePanel: togglePanel, mountBadge: mountBadge, refreshBadge: refreshBadge,
    autoUnlockFromBets: autoUnlockFromBets, autoUnlockFromCache: autoUnlockFromCache, grantProfileTier: grantProfileTier,
    sha256Hex: sha256Hex
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Premium = api;
})(typeof window !== 'undefined' ? window : globalThis);
