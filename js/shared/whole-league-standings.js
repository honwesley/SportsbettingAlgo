// Whole-league NBA standings: one concatenated 1-30 list sorted by wins,
// no Eastern/Western split. Toggle button injected into the standings
// section (#standings, rendered by js/shared/standings.js on index/team).
// Works off the rendered tables, so it does not depend on standings.js
// internals: collect every team row, parse W-L, sort, render one table.
// Toggling back restores the exact original conference markup. If
// standings.js re-renders (league switch / refresh), the button is
// re-injected and the view resets to by-conference.
(function () {
  'use strict';

  // ---- pure logic (unit-tested in test/whole-league.test.js) ----
  function parseRec(rec) {
    var m = String(rec == null ? '' : rec).match(/(\d+)\s*[-–]\s*(\d+)/);
    return m ? { w: +m[1], l: +m[2] } : { w: 0, l: 0 };
  }
  // rows: [{name, rec, ...}] -> sorted copy, wins desc, then fewer losses,
  // then win% desc, then name. Adds .w/.l/.gb (games behind #1).
  function sortWholeLeague(rows) {
    var out = rows.map(function (r) {
      var p = parseRec(r.rec);
      return Object.assign({}, r, { w: p.w, l: p.l });
    });
    out.sort(function (a, b) {
      if (b.w !== a.w) return b.w - a.w;
      if (a.l !== b.l) return a.l - b.l;
      var pa = a.w + a.l ? a.w / (a.w + a.l) : 0;
      var pb = b.w + b.l ? b.w / (b.w + b.l) : 0;
      if (pb !== pa) return pb - pa;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
    var top = out[0];
    out.forEach(function (r) {
      r.gb = top ? ((top.w - r.w) + (r.l - top.l)) / 2 : 0;
    });
    return out;
  }
  // groups: [{name, rows:[...]}] (East/West) -> one sorted 1..N list
  function flattenGroups(groups) {
    var all = [];
    (groups || []).forEach(function (g) {
      (g.rows || []).forEach(function (r) { all.push(r); });
    });
    return sortWholeLeague(all);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseRec: parseRec, sortWholeLeague: sortWholeLeague, flattenGroups: flattenGroups };
    return;
  }

  // ---- desktop DOM enhancer ----
  var whole = false;
  var savedHTML = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isNBA(sec) {
    // standings.js marks the active league in the hash (#standings=nba)
    // and/or an active tab; default view is NBA on the home page.
    var h = location.hash || '';
    if (/standings=/.test(h)) return /standings=nba\b/.test(h);
    var act = sec.querySelector('[aria-pressed="true"],.is-on,.active,[data-on="1"]');
    if (act) return /nba/i.test(act.textContent || act.dataset.k || '');
    return true;
  }
  function collectRows(sec) {
    var rows = [];
    sec.querySelectorAll('table tbody tr').forEach(function (tr) {
      var cells = tr.querySelectorAll('td');
      if (cells.length < 2) return;
      var rec = '';
      cells.forEach(function (td) {
        if (!rec && /^\s*\d+\s*[-–]\s*\d+\s*$/.test(td.textContent)) rec = td.textContent.trim();
      });
      if (!rec) return;
      var link = tr.querySelector('a');
      var img = tr.querySelector('img');
      rows.push({
        name: (link ? link.textContent : cells[1].textContent).trim(),
        href: link ? link.getAttribute('href') : '',
        logo: img ? img.getAttribute('src') : '',
        rec: rec,
        strk: cells[cells.length - 1].textContent.trim(),
        clinch: tr.classList.contains('is-cl')
      });
    });
    // de-dupe by name (in case a summary table repeats teams)
    var seen = {}, uniq = [];
    rows.forEach(function (r) { if (!seen[r.name]) { seen[r.name] = 1; uniq.push(r); } });
    return uniq;
  }
  function renderWhole(sec) {
    var rows = sortWholeLeague(collectRows(sec));
    if (rows.length < 20) return false; // not a full NBA table yet
    var body = rows.map(function (r, i) {
      var team = (r.logo ? '<img src="' + esc(r.logo) + '" alt="" width="22" height="22" loading="lazy" onerror="this.remove()"> ' : '') +
        '<b>' + esc(r.name) + '</b>';
      if (r.href) team = '<a href="' + esc(r.href) + '">' + team + '</a>';
      return '<tr' + (r.clinch ? ' class="is-cl"' : '') + '><td>' + (i + 1) + '</td><td>' + team +
        '</td><td>' + esc(r.rec) + '</td><td>' + (r.gb ? r.gb : '—') + '</td><td>' + esc(r.strk) + '</td></tr>';
    }).join('');
    var host = sec.querySelector('[data-whole-host]');
    if (!host) return false;
    host.innerHTML = '<h3>NBA — whole league (by wins)</h3>' +
      '<table><thead><tr><th></th><th>Team</th><th>W-L</th><th>GB</th><th>Strk</th></tr></thead>' +
      '<tbody>' + body + '</tbody></table>';
    return true;
  }
  function ensureButton(sec) {
    if (!sec || sec.querySelector('[data-whole-btn]')) return;
    if (!isNBA(sec) || collectRows(sec).length < 20) return;
    // wrap everything after the section header so toggle can swap it
    var host = document.createElement('div');
    host.setAttribute('data-whole-host', '1');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn sm';
    btn.setAttribute('data-whole-btn', '1');
    btn.textContent = 'Whole league (by wins)';
    btn.setAttribute('aria-pressed', 'false');
    btn.style.margin = '6px 0';
    // move existing group tables/headings into host, keep controls above
    var kids = Array.prototype.slice.call(sec.children);
    var firstTable = kids.findIndex(function (el) {
      return el.tagName === 'TABLE' || el.querySelector && el.querySelector('table');
    });
    if (firstTable < 0) return;
    sec.insertBefore(btn, kids[firstTable]);
    sec.insertBefore(host, kids[firstTable]);
    kids.slice(firstTable).forEach(function (el) { host.appendChild(el); });
    savedHTML = host.innerHTML;
    whole = false;
    btn.addEventListener('click', function () {
      if (!whole) {
        if (!renderWhole(sec)) return;
        whole = true;
        btn.textContent = 'By conference';
      } else {
        host.innerHTML = savedHTML;
        whole = false;
        btn.textContent = 'Whole league (by wins)';
      }
      btn.setAttribute('aria-pressed', String(whole));
    });
  }
  function init() {
    var sec = document.getElementById('standings');
    if (!sec) return;
    ensureButton(sec);
    // standings.js re-renders on league switch: re-inject, reset view
    new MutationObserver(function () {
      if (!sec.querySelector('[data-whole-btn]')) { whole = false; savedHTML = null; ensureButton(sec); }
    }).observe(sec, { childList: true });
    window.addEventListener('hashchange', function () { setTimeout(function () { ensureButton(sec); }, 300); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
