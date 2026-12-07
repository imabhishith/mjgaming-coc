// MJ_BACKEND_OK  (loaded by the Apps Script loader; do not paste this file into Apps Script)
// MJ GAMING CoC Tournament: backend (Google Apps Script, free)
// Registrations + live knockout bracket + admin results.
// Paste into: your Google Sheet > Extensions > Apps Script, then Deploy > New deployment > Web app
// (Execute as: Me, Who has access: Anyone). After any edit here: Deploy > Manage deployments > Edit > New version.

// ===== ADMINS: change names and PINs before deploying (PIN = password for the admin page) =====
const ADMINS = MJ_ADMINS;   // PINs live in the Apps Script loader, not in this public file
// =================================================================================================

// ===== EMAIL SETTINGS =====
const SITE_URL = 'https://imabhishith.github.io/mjgaming-coc';            // your website address after hosting, e.g. 'https://mjgaming-coc.netlify.app' (used for the logo and buttons in emails)
const YOUTUBE_URL = 'https://www.youtube.com/@Mariya-MALU';
const SEND_EMAILS = true;       // set to false to stop all automatic emails
const REG_CLOSE = '2026-12-06T20:00:00+05:30';   // registration closes for every Town Hall (Dec 6, 8 PM IST)
const DEFAULT_CLAN = MJ_CLAN;   // set in the Apps Script loader
const MATCH_TIME = '8 PM - 11 PM IST';
// Army rules for Round of 16 to Semi-final (the Final is free: favourite army + Hard Mode)
const MJ_R_ = (function () {   // challenge text, encrypted (key = admin PINs in the loader)
  const k = Object.keys(MJ_ADMINS).sort().join(''), b = Utilities.base64Decode('ShFVEQtsFnpYFGtDQVlTSxwTW1oZdVtYXxNxUkJDWFEXQEpdW0hEGF9BFUZJU1tVQh8SXV4XZ11SU10SeVlUUFldUBkZWFgZcl9dXVQXZ0RSWFQQGBp6WUgTBhVWUBdcUFBaE0VFW1tHFExLRF0VFBJ+VE0ZAhddQ1JVXF9EFF1ZFExdQFlbGBh3R1ReWVkVEXZeVlJDRlsXcEpTU1dZFBB3R1ReWVkZY1pWVkMbFH1ZUl1AWlcXfEJSUlpXGhdqRENXQRFzRlVQW1YbFmUbGlMRD04bBwEbC0gQUVBZFg4VZ01CUUoXYVVHXBcVFF5NVF5BEQtsFnleRkpdRhhWSl1KFR1rBwEZXl1eShgNFEdWWV0SQEpYV0BAFVRXUhdRVEFdVkIXUltFFFpdQFAXSFxSTFBLRRsZUEFfShFbXVpcFEtaVUpSXBBRTBVNXlIZUFdfWl9EGBRERF1eWEsXWUJWFUxWQ0UZUltdWlJSFhgVeVlKFAwXS0BWWVlKFh9bRFpeVxFOW0FFFFdFWhhWSl1KHBcVFHlWEXdTQVoXcVheTFFAFExFV19DRhdkSxsbAAQQCUoVVlVZFgIQcEpWX19dFWdQUlJLEx8QWkVSWUcVDmMQelcXfFFBXhVKRlJVXUAQHxN4WlhOFAoSXF1FV1VAFxkbeFgZWVZTX1hZUxQfWlcSfF1WVFVBRhkZWFgZeVZTXxFkRFFbWBEQaUUbGgELFw9CFFVYXxEIEWVfRltAUUoQGBpeTFVeRhcDbRV0UEsSBRFDRltYRBhGTUhSSxIfF3tWFmRMQVZAE0VFW1tHRxoeFnZYGHZBUFBDUxdqQVZeXxNqSRgVBQEQDkMVWlFdFw8bZFhWRRNgWlVSRhYbFlFGUVVEGgpoF3tWFnJJWFASVkBCXURaUVZGFhQVf0JcQFtdFlhXXUoSG19YFFVeRhhGRldYSEMaFxkbeVlcEUBCVl1bFEBORF0SW1ZbQRAbVFlVFkRJVF9eQBFaQUdDFFpXFExfXRBAVFhcFkRJVF9eGhNqSUlK');
  const o = b.map(function (x, i) { const v = (x & 255) ^ k.charCodeAt(i % k.length); return v > 127 ? v - 256 : v; });
  return JSON.parse(Utilities.newBlob(o).getDataAsString('UTF-8'));
})();
const GENERAL_RULES = MJ_R_.g;
const DEFAULT_CHAL = MJ_R_.c;

function chalOf_(raw, t) {            // saved challenge settings, or the defaults
  const c = jget_(raw, 'chal_' + t, null) || {}, def = DEFAULT_CHAL[t] || { ban: '', items: [] };
  const items = (c.items || []).filter(String).length ? c.items : def.items;
  return { lvl: Math.max(0, Math.min(3, Number(c.lvl) || 0)), title: c.title || '', items: items, ban: c.ban != null && c.ban !== '' ? c.ban : def.ban };
}
// ==========================

function regOpen_() { return Date.now() < new Date(REG_CLOSE).getTime(); }
function clanOr_(v, th, kind) {   // saved clan details, or the default tournament clan
  if (v && v.clanName && v.clanTag) return v;
  return { th: String(th), clanName: DEFAULT_CLAN.clanName, clanTag: DEFAULT_CLAN.clanTag,
           when: kind === 'pre' ? '' : (TH_DAY_[th] || '') + ' · ' + MATCH_TIME, note: '' };
}
const FINAL_SIZE = 16;   // players in the knockout bracket (registration itself is unlimited)
const THS = ['19', '18', '17', '16'];
const ROUNDS = ['R16', 'QF', 'SF', 'F'];
const REG = 'Registrations';
const MAT = 'Matches';
const SET = 'Settings';
const TIX = 'Tickets';
const LOG = 'Log';
const LOG_HEADERS = ['Time', 'By', 'Type', 'Action', 'TH', 'Details'];
const TIX_HEADERS = ['Ticket', 'Created', 'Name', 'Email', 'In-game name', 'Town Hall', 'Topic', 'Message', 'Status', 'Replies', 'Last replied by', 'Last replied at'];
const REG_HEADERS = ['Timestamp', 'Name', 'In-game name', 'Player tag', 'Town Hall', 'WhatsApp', 'Email',
                     'YouTube', 'Instagram/Discord', 'Subscribed', 'Agreed', 'Qualified', 'Welcome mail', 'Clan mail', 'Check-in', 'Pre-knockout invite', 'IP address', 'Device ID', 'Base check', 'Result mail', 'Rush check'];
const MAT_HEADERS = ['Key', 'TH', 'Round', 'Match', 'P1 Tag', 'P1 Name', 'P2 Tag', 'P2 Name',
                     'P1 Stars', 'P1 %', 'P1 Time (s)', 'P2 Stars', 'P2 %', 'P2 Time (s)',
                     'Winner', 'Note', 'Updated by', 'Updated at', 'Status', 'Time', 'Reminded', 'Called'];

// ---------- admins ----------
const OWNER = 'ABHISHITH';            // only this admin can add or remove other admins
function admins_() {                  // fixed admins (from the loader) + admins added from the admin panel
  return Object.assign({}, jget_(settings_(), 'admins_extra', {}), ADMINS);
}
function adminList_() {
  const extra = jget_(settings_(), 'admins_extra', {});
  return Object.keys(ADMINS).map(p => ({ pin: p, name: ADMINS[p], fixed: true }))
    .concat(Object.keys(extra).filter(p => !ADMINS[p]).map(p => ({ pin: p, name: extra[p], fixed: false })));
}

// ---------- activity log (all admins can see it) ----------
let ACTOR_ = 'Website', LOGBUF_ = [];
function log_(type, action, th, details) { LOGBUF_.push([new Date(), ACTOR_, type, action, th ? 'TH' + String(th).replace(/\D/g, '') : '', String(details || '').slice(0, 500)]); }
function flushLog_() {
  if (!LOGBUF_.length) return;
  try { const s = sh_(LOG, LOG_HEADERS); s.getRange(s.getLastRow() + 1, 1, LOGBUF_.length, LOG_HEADERS.length).setValues(LOGBUF_); } catch (e) {}
  LOGBUF_ = [];
}
const ACT_LABEL_ = { delete: 'Deleted registration', editplayer: 'Edited player', resend: 'Resent welcome mail', clanmail: 'Emailed clan details', ticketReply: 'Replied to ticket',
  ticketStatus: 'Changed ticket status', ticketDelete: 'Deleted ticket', clanSave: 'Saved clan details', preInvite: 'Sent pre-knockout invites', announce: 'Updated website banner',
  chal: 'Updated challenges', checkinOpen: 'Check-in open/close', checkinMail: 'Emailed check-in links', checkinSet: 'Check-in (by admin)', time: 'Set match time',
  autotime: 'Auto-filled match times', remind: 'Sent match reminders', autoRemind: 'Automatic reminders on/off', qualify: 'Final 16 tick', basecheck: 'Base check tick',
  draw: 'Drew the bracket', thReg: 'Registration open/close', cocKey: 'Saved CoC API key', heroCaps: 'Updated hero caps', rushcheck: 'Checked rushed bases', kick: 'Kicked player (rushed base)', slot: 'Changed a bracket slot', link: 'Set live link', status: 'Changed match status', attack: 'Saved attack', result: 'Declared winner',
  clear: 'Cleared match result', call: 'Called attack', adminAdd: 'Added admin', adminRemove: 'Removed admin', resultMail: 'Sent not-selected / thank-you emails' };
function logAdmin_(d, o) {
  const bits = [], tagName = {};
  if (d.tag) { try { regRows_().forEach(r => { tagName[String(r[3]).toUpperCase()] = r[2]; }); } catch (e) {} bits.push((tagName[String(d.tag).toUpperCase()] || '') + ' ' + d.tag); }
  if (d.key) bits.push('match ' + d.key);
  if (d.action === 'adminAdd') bits.push(String(o.name || d.name || ''));
  if (d.action === 'adminRemove') bits.push('admin removed');
  if (d.action === 'chal') bits.push('reveal level ' + (Number(d.lvl) || 0) + (d.ban ? ' · ban ' + d.ban : ''));
  if (d.action === 'resultMail') bits.push('reason: ' + (OUT_REASONS_[d.reason] || d.reason));
  if (d.action === 'announce') bits.push((d.on ? 'shown: ' : 'hidden: ') + String(d.text || '').slice(0, 80));
  if (d.action === 'link') bits.push(d.url ? String(d.url) : 'removed');
  if (d.action === 'status') bits.push(String(d.status || 'upcoming'));
  if (d.action === 'call') bits.push(String(d.side || '').toUpperCase() + (d.on ? ' called (2 min timer)' : ' call undone'));
  if (d.action === 'time') bits.push(String(d.time || 'cleared'));
  if (d.action === 'clanSave' || d.action === 'clanmail') bits.push(String(d.clanName || '') + ' ' + String(d.clanTag || '') + (d.audience ? ' · to ' + d.audience : ''));
  if (d.action === 'ticketReply' || d.action === 'ticketStatus' || d.action === 'ticketDelete') bits.push('ticket ' + d.id + (d.status ? ' · ' + d.status : ''));
  if ('on' in d && ['qualify', 'basecheck', 'checkinSet', 'checkinOpen', 'autoRemind'].includes(d.action)) bits.push(d.on ? 'ON' : 'OFF');
  if (d.action === 'attack') bits.push(String(d.side || '').toUpperCase() + ': ' + d.s + '★ ' + (d.p === undefined ? '' : d.p + '% ') + (d.t ? d.t + 's' : ''));
  if (d.action === 'result') { try { const m = byKey_(matAll_())[d.key]; if (m && m.winner) bits.push(m.p1.name + ' vs ' + m.p2.name + ' · winner ' + (m.winner == 1 ? m.p1.name : m.p2.name) + (m.note ? ' (' + m.note + ')' : '')); } catch (e) {} }
  if (d.action === 'rushcheck') bits.push('checked ' + (o.checked || 0) + ', rushed ' + (o.rushed || 0) + (o.result ? ' · ' + String(o.result).split(' · ').slice(0, 2).join(' ') : ''));
  if (d.action === 'thReg') bits.push(d.closed ? 'registration CLOSED' : 'registration reopened');
  if (d.action === 'kick') bits.push('email: ' + String(o.mail || ''));
  if (o && o.sent != null) bits.push('sent ' + o.sent + (o.failed ? ', failed ' + o.failed : ''));
  log_('Admin', ACT_LABEL_[d.action] || d.action, d.th, bits.filter(String).join(' · '));
}

// ---------- rushed-base check (official Clash of Clans API through the free RoyaleAPI proxy) ----------
// Heroes are compared with the max levels of the PREVIOUS Town Hall. Admins can correct these caps in the Site tab.
const HERO_CAPS_DEFAULT = {
  '15': { 'Barbarian King': 90, 'Archer Queen': 90, 'Minion Prince': 70, 'Grand Warden': 65, 'Royal Champion': 40, 'Dragon Duke': 10 },
  '16': { 'Barbarian King': 95, 'Archer Queen': 95, 'Minion Prince': 80, 'Grand Warden': 70, 'Royal Champion': 45, 'Dragon Duke': 15 },
  '17': { 'Barbarian King': 100, 'Archer Queen': 100, 'Minion Prince': 90, 'Grand Warden': 80, 'Royal Champion': 50, 'Dragon Duke': 20 },
  '18': { 'Barbarian King': 110, 'Archer Queen': 110, 'Minion Prince': 95, 'Grand Warden': 85, 'Royal Champion': 55, 'Dragon Duke': 25 } };
const HERO_SHORT_ = { 'Barbarian King': 'BK', 'Archer Queen': 'AQ', 'Minion Prince': 'MP', 'Grand Warden': 'GW', 'Royal Champion': 'RC', 'Dragon Duke': 'DD' };
function heroCaps_(raw) { return jget_(raw || settings_(), 'hero_caps', HERO_CAPS_DEFAULT); }
function rushFetch_(tags, raw) {          // tag -> result text for the "Rush check" column
  raw = raw || settings_();
  const key = raw['coc_key']; if (!key) return null;
  const caps = heroCaps_(raw), out = {};
  const reqs = tags.map(t => ({ url: 'https://cocproxy.royaleapi.dev/v1/players/' + encodeURIComponent('#' + String(t).replace(/^#/, '').toUpperCase()),
    headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' }, muteHttpExceptions: true }));
  const res = UrlFetchApp.fetchAll(reqs);
  res.forEach((r, i) => { out[String(tags[i]).toUpperCase()] = rushText_(r, caps); });
  return out;
}
function rushText_(r, caps) {
  const at = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM HH:mm');
  const code = r.getResponseCode();
  if (code === 404) return 'ERROR · tag not found · ' + at;
  if (code === 403) return 'ERROR · API key / IP not allowed · ' + at;
  if (code !== 200) return 'ERROR · API ' + code + ' · ' + at;
  const p = JSON.parse(r.getContentText()), th = Number(p.townHallLevel) || 0, cap = caps[String(th - 1)] || {};
  const hs = (p.heroes || []).filter(h => h.village === 'home'), lv = {}; hs.forEach(h => lv[h.name] = h.level);
  let sum = 0, n = 0; const parts = [];
  Object.keys(cap).forEach(name => { const c = cap[name]; if (!c) return; const l = lv[name] || 0; sum += Math.min(l / c, 1); n++; parts.push((HERO_SHORT_[name] || name) + ' ' + l + '/' + c); });
  const pct = n ? Math.round(sum / n * 100) : 0;
  const verdict = pct >= 95 ? 'OK' : pct >= 80 ? 'BORDERLINE' : 'RUSHED';
  return verdict + ' · ' + pct + '% · TH' + th + ' · ' + parts.join(' ') + ' · war stars ' + (p.warStars || 0) + ' · ' + at;
}

// ---------- sheet helpers ----------
function sh_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.appendRow(headers); s.setFrozenRows(1);
    s.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  } else if (s.getLastColumn() < headers.length) {         // new columns added in an update: write their headers
    s.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  }
  return s;
}
function regRows_() {
  const s = sh_(REG, REG_HEADERS), n = s.getLastRow();
  return n < 2 ? [] : s.getRange(2, 1, n - 1, REG_HEADERS.length).getValues();
}
function counts_(rows) {
  const c = { 16: 0, 17: 0, 18: 0, 19: 0 };
  rows.forEach(r => { const t = String(r[4]).replace(/\D/g, ''); if (t in c) c[t]++; });
  return c;
}
function qualified_(rows) {
  const q = { 16: [], 17: [], 18: [], 19: [] };
  rows.forEach(r => { const t = String(r[4]).replace(/\D/g, ''); if (t in q && r[11] === 'Yes') q[t].push(r[2]); });
  return q;
}
function matSheet_() { return sh_(MAT, MAT_HEADERS); }
const TH_DATE = { '19': '2026-12-07', '18': '2026-12-08', '17': '2026-12-10', '16': '2026-12-11' };
function fmtHM_(v) {                    // sheet may turn '19:00' into a Date; normalise to HH:MM
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Kolkata', 'HH:mm');
  const m = String(v).replace(/^'/, '').match(/^(\d{1,2}):(\d{2})/); return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}
function settings_() {                  // all Settings rows as {key: value}
  const s = sh_(SET, ['Key', 'Value']), n = s.getLastRow(), o = {};
  if (n >= 2) s.getRange(2, 1, n - 1, 2).getValues().forEach(r => { o[String(r[0])] = r[1]; });
  return o;
}
function setSet_(key, val) {
  const s = sh_(SET, ['Key', 'Value']), n = s.getLastRow();
  const keys = n >= 2 ? s.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : [];
  const i = keys.indexOf(key);
  if (i >= 0) s.getRange(i + 2, 2).setValue(val); else s.appendRow([key, val]);
}
function jget_(o, k, def) { try { return o[k] ? JSON.parse(o[k]) : def; } catch (e) { return def; } }
function secret_() {
  const p = PropertiesService.getScriptProperties(); let k = p.getProperty('secret');
  if (!k) { k = Utilities.getUuid(); p.setProperty('secret', k); }
  return k;
}
function token_(tag) {                  // check-in link token per player
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(tag).toUpperCase() + '|' + secret_());
  return b.slice(0, 6).map(x => ('0' + ((x + 256) % 256).toString(16)).slice(-2)).join('');
}
function matchDate_(th, hm) { return hm ? new Date(TH_DATE[th] + 'T' + hm + ':00+05:30') : null; }
function links_() {                      // YouTube live link per Town Hall
  const s = sh_(SET, ['Key', 'Value']), n = s.getLastRow(), o = {};
  if (n >= 2) s.getRange(2, 1, n - 1, 2).getValues().forEach(r => { if (String(r[0]).indexOf('live_') === 0) o[String(r[0]).slice(5)] = r[1]; });
  return o;
}
function setLink_(th, url) {
  const s = sh_(SET, ['Key', 'Value']), n = s.getLastRow(), key = 'live_' + th;
  const keys = n >= 2 ? s.getRange(2, 1, n - 1, 1).getValues().map(r => r[0]) : [];
  const i = keys.indexOf(key);
  if (i >= 0) s.getRange(i + 2, 2).setValue(url); else s.appendRow([key, url]);
}
function matAll_() {
  const s = matSheet_(), n = s.getLastRow();
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, MAT_HEADERS.length).getValues().map((r, i) => ({
    row: i + 2, key: r[0], th: String(r[1]), round: r[2], m: Number(r[3]),
    p1: { tag: r[4], name: r[5], s: r[8], p: r[9], t: r[10] },
    p2: { tag: r[6], name: r[7], s: r[11], p: r[12], t: r[13] },
    winner: r[14] === '' ? 0 : Number(r[14]), note: r[15], by: r[16],
    at: r[17] ? new Date(r[17]).toISOString() : '', status: r[18] || '', time: fmtHM_(r[19]), reminded: r[20] || '', called: (function () { try { return r[21] ? JSON.parse(r[21]) : {}; } catch (e) { return {}; } })(),
  }));
}
function writeMatch_(m) {
  matSheet_().getRange(m.row, 1, 1, MAT_HEADERS.length).setValues([[
    m.key, m.th, m.round, m.m, m.p1.tag, m.p1.name, m.p2.tag, m.p2.name,
    m.p1.s, m.p1.p, m.p1.t, m.p2.s, m.p2.p, m.p2.t, m.winner || '', m.note || '', m.by || '', m.at ? new Date(m.at) : '', m.status || '', m.time ? "'" + m.time : '', m.reminded || '', m.called && Object.keys(m.called).length ? JSON.stringify(m.called) : '']]);
}
function ensureBracket_(th) {
  const all = matAll_();
  if (all.some(m => m.th === th)) return;
  const rows = [];
  ROUNDS.forEach((r, ri) => {
    for (let i = 1; i <= 8 >> ri; i++) rows.push([th + '-' + r + '-' + i, th, r, i, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '']);
  });
  const s = matSheet_();
  s.getRange(s.getLastRow() + 1, 1, rows.length, MAT_HEADERS.length).setValues(rows);
}
function site_() { const u = String(SITE_URL || '').replace(/\/+$/, ''); return { url: u, youtube: YOUTUBE_URL, logo: u ? u + '/logo.png' : '' }; }
function sendMail_(to, m) {
  const r = sendMailRaw_(to, m);
  log_('Email', m.subject, (String(m.subject).match(/TH(\d\d)/) || [])[1] || '', to + ' · ' + r);
  return r;
}
function sendMailRaw_(to, m) {
  if (!SEND_EMAILS) return 'Off';
  try { MailApp.sendEmail({ to: to, subject: m.subject, htmlBody: m.html, body: m.text, name: 'MJ GAMING' }); return 'Sent ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM HH:mm'); }
  catch (e) { return 'Failed: ' + String(e).slice(0, 60); }
}
function thread_(v, by, at) {          // admin replies stored as JSON in the Reply column
  if (!v) return [];
  try { const a = JSON.parse(v); if (Array.isArray(a)) return a; } catch (e) {}
  return [{ by: by || 'Admin', at: at ? new Date(at).toISOString() : '', text: String(v) }];
}
function quota_() { try { return MailApp.getRemainingDailyQuota(); } catch (e) { return -1; } }
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
// WhatsApp number -> full international digits. India without code (10 digits) gets 91 added.
// Other countries must include their code (e.g. +966 5xxxxxxxx). Returns '' when not valid.
function phone_(v) {
  let d = String(v || '').replace(/\D/g, '').replace(/^00/, '');
  if (d.length === 10 && d[0] !== '0') d = '91' + d;
  else if (d.length === 11 && d.startsWith('0') && /^0[6-9]/.test(d)) d = '91' + d.slice(1);   // 098xxxxxxxx (India)
  return d.length >= 11 && d.length <= 15 && d[0] !== '0' ? d : '';
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, max) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'").trim().slice(0, max); }
function num_(v, lo, hi) { if (v === '' || v == null) return ''; const n = Number(v); return isNaN(n) ? '' : Math.max(lo, Math.min(hi, n)); }

// ---------- tie-break rule ----------
// More stars wins. Equal 3 stars: faster time wins. Equal stars below 3: higher % wins, then faster time.
const WALKOVER_SECONDS = 120;           // a player who does not attack within 2 minutes of being called loses by walkover
function statBad_(s, p, t) {            // Clash of Clans star rules: 1★ = 50% or Town Hall, 2★ = 50% + Town Hall, 3★ = 100%
  if (s === '' || s == null) return '';
  s = Number(s); p = p === '' || p == null ? null : Number(p); t = t === '' || t == null ? null : Number(t);
  if (p != null) {
    if (p === 100 && s !== 3) return 'stat_100';
    if (s === 3 && p !== 100) return 'stat_3';
    if (s === 2 && p < 50) return 'stat_2';
    if (s === 0 && p >= 50) return 'stat_0';
  }
  if (t != null && (t < 1 || t > 180)) return 'stat_time';
  return '';
}
function decide_(a, b) {
  if (a.s === '' || b.s === '') return { w: 0, why: '' };
  if (a.s !== b.s) return { w: a.s > b.s ? 1 : 2, why: 'More stars' };
  if (a.s === 3) {
    if (a.t !== '' && b.t !== '' && a.t !== b.t) return { w: a.t < b.t ? 1 : 2, why: '3 stars, faster time' };
    return { w: 0, why: 'Tie' };
  }
  if (a.p !== '' && b.p !== '' && a.p !== b.p) return { w: a.p > b.p ? 1 : 2, why: 'Higher destruction %' };
  if (a.t !== '' && b.t !== '' && a.t !== b.t) return { w: a.t < b.t ? 1 : 2, why: 'Same %, faster time' };
  return { w: 0, why: 'Tie' };
}

// ---------- advancing ----------
function next_(m) {
  const ri = ROUNDS.indexOf(m.round);
  if (ri >= 3) return null;
  return { key: m.th + '-' + ROUNDS[ri + 1] + '-' + Math.ceil(m.m / 2), side: m.m % 2 ? 'p1' : 'p2' };
}
function byKey_(all) { const o = {}; all.forEach(m => o[m.key] = m); return o; }
function clearResult_(m, idx) {
  ['p1', 'p2'].forEach(k => { m[k].s = ''; m[k].p = ''; m[k].t = ''; });
  m.winner = 0; m.note = ''; m.status = ''; writeMatch_(m);
  advance_(m, '', '', idx);
}
function advance_(m, tag, name, idx) {
  const nx = next_(m); if (!nx) return;
  const n = idx[nx.key]; if (!n) return;
  if (n[nx.side].tag === tag && n[nx.side].name === name) return;
  n[nx.side].tag = tag; n[nx.side].name = name;
  if (n.winner) { clearResult_(n, idx); }
  else { ['p1', 'p2'].forEach(k => { n[k].s = ''; n[k].p = ''; n[k].t = ''; }); n.status = ''; writeMatch_(n); }
  // a bye: one side filled in R16 only is handled at draw time
}
function setWinner_(m, w, note, by, idx) {
  m.winner = w; m.note = note; m.by = by; m.at = new Date().toISOString(); m.status = w ? 'done' : '';
  writeMatch_(m);
  const p = w === 1 ? m.p1 : w === 2 ? m.p2 : { tag: '', name: '' };
  advance_(m, p.tag, p.name, idx);
}

// ---------- public ----------
function publicState_() {
  const rows = regRows_(), c = counts_(rows);
  const ci = {}; rows.forEach(r => { if (r[14]) ci[String(r[3]).toUpperCase()] = true; });
  const matches = matAll_().map(m => ({
    key: m.key, th: m.th, round: m.round, m: m.m, winner: m.winner, note: m.note, status: m.status, time: m.time, at: m.at, called: m.called || {},
    p1: { name: m.p1.name, s: m.p1.s, p: m.p1.p, t: m.p1.t, ci: !!ci[String(m.p1.tag).toUpperCase()] },
    p2: { name: m.p2.name, s: m.p2.s, p: m.p2.p, t: m.p2.t, ci: !!ci[String(m.p2.tag).toUpperCase()] },
  }));
  const st = settings_(), chal = {}, checkin = {};
  THS.forEach(t => {
    const c2 = chalOf_(st, t);
    // challenges stack up: R16 = challenge 1, QF = 1+2, SF = 1+2+3, Final = favourite army + esports mode.
    // Locked challenges still unlock automatically, round by round, as soon as a match of that round starts.
    const items = c2.items || [];
    let reached = -1;
    matches.forEach(m => { if (m.th === t && (m.status === 'live' || m.status === 'ended' || (m.winner && m.note !== 'Bye'))) reached = Math.max(reached, ROUNDS.indexOf(m.round)); });
    const shown = Math.min(items.length, Math.max(reached + 1, c2.lvl));   // admins can also reveal the next round early, one at a time
    chal[t] = { on: shown >= items.length && items.length > 0, title: c2.title || '', items: items.slice(0, shown), total: items.length, reached: reached };
    if (shown > 0) { chal[t].ban = c2.ban; chal[t].rules = GENERAL_RULES; }   // general rules + banned troop go public with the challenges
    checkin[t] = st['checkin_' + t] === 'open';
  });
  const ann = jget_(st, 'announce', { on: false });
  return { ok: true, counts: c, finalSize: FINAL_SIZE, qualified: qualified_(rows), links: links_(), matches: matches,
           announce: ann.on ? ann : { on: false }, chal: chal, checkin: checkin, regClose: REG_CLOSE, regOpen: regOpen_(), thClosed: jget_(st, 'th_closed', {}), now: new Date().toISOString() };
}
function doGet(e) {                   // cached for 5 s so many viewers refreshing at once stay fast
  const cache = CacheService.getScriptCache();
  let out = cache.get('state');
  if (!out) { out = JSON.stringify(publicState_()); if (out.length < 90000) cache.put('state', out, 5); }
  const cb = String((e && e.parameter && e.parameter.callback) || '');
  if (/^[A-Za-z_$][\w$]{0,40}$/.test(cb))   // JSONP for the OBS overlay (works even where fetch is blocked)
    return ContentService.createTextOutput(cb + '(' + out + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}
function bust_() { try { CacheService.getScriptCache().remove('state'); } catch (e) {} }

// ---------- POST ----------
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad' }); }
  try {
    if (d.action === 'ticket') return ticket_(d);
    if (d.action === 'lookup' || d.action === 'checkin') return player_(d);
    if (d.action && d.action !== 'register') return admin_(d);
    return register_(d);
  } finally { flushLog_(); }
}

function register_(d) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return json_({ ok: false, error: 'busy' });   // many sign-ups at once: ask to retry
  let sheet, row, rec, email, c;
  try {
    if (!regOpen_()) return json_({ ok: false, error: 'closed' });
    const th = String(d.th);
    let tag = String(d.tag || '').toUpperCase().replace(/\s/g, '').replace(/O/g, '0');
    if (tag && tag[0] !== '#') tag = '#' + tag;
    if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
    if (jget_(settings_(), 'th_closed', {})[th]) return json_({ ok: false, error: 'th_closed' });   // admins closed this TH
    if (!/^#[0289PYLQGRJCUV]{3,12}$/.test(tag)) return json_({ ok: false, error: 'tag' });
    if (!d.name || !d.ign || !d.phone) return json_({ ok: false, error: 'missing' });
    email = String(d.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return json_({ ok: false, error: 'email' });
    const rows = regRows_(); c = counts_(rows);
    if (rows.some(r => String(r[3]).toUpperCase() === tag)) return json_({ ok: false, error: 'duplicate', counts: c });
    // one player = one account: the same WhatsApp number cannot register again (any Town Hall)
    const ph = phone_(d.phone);
    if (!ph) return json_({ ok: false, error: 'phone' });
    if (rows.some(r => phone_(r[5]) === ph)) return json_({ ok: false, error: 'phone_used', counts: c });
    if (rows.some(r => String(r[6]).trim().toLowerCase() === email)) return json_({ ok: false, error: 'email_used', counts: c });
    sheet = sh_(REG, REG_HEADERS);
    rec = { name: clean_(d.name, 60), ign: clean_(d.ign, 30), tag: tag, th: th };
    sheet.appendRow([new Date(), rec.name, rec.ign, tag, 'TH' + th,
      "'+" + ph, clean_(email, 80), clean_(d.yt, 60), clean_(d.social, 60),
      d.sub === 'Yes' ? 'Yes' : 'No', 'Yes', '', '', '', '', '',
      clean_(String(d.ip || '').replace(/[^0-9a-fA-F:.]/g, ''), 45) || 'unknown', clean_(String(d.dev || '').replace(/[^a-z0-9]/gi, ''), 24)]);
    SpreadsheetApp.flush();
    row = sheet.getLastRow();
    c[th]++; bust_();
  } catch (err) { return json_({ ok: false, error: 'server' }); }
  finally { lock.releaseLock(); }
  // saved: send the confirmation email outside the lock so other sign-ups don't wait
  let mail = '';
  try { mail = sendMail_(email, emailWelcome_(rec, site_())); sheet.getRange(row, 13).setValue(mail); } catch (e) {}
  try { const rc = rushFetch_([rec.tag]); if (rc) sheet.getRange(row, 21).setValue(rc[String(rec.tag).toUpperCase()]); } catch (e) {}   // automatic rushed-base check
  return json_({ ok: true, counts: c, mailed: String(mail).indexOf('Sent') === 0 });
}

function boot_(who) {               // everything the admin panel needs, all Town Halls, in one request
      const all = matAll_();
      if (THS.some(t => !all.some(m => m.th === t))) {
        const l2 = LockService.getScriptLock();
        if (l2.tryLock(10000)) { try { THS.forEach(ensureBracket_); } finally { l2.releaseLock(); } }
      }
      const st = publicState_();
      st.matches = matAll_().map(m => { const o = Object.assign({}, m); delete o.row; return o; });
      const raw = settings_(), chalAll = {}, clanAll = {}, players = {};
      THS.forEach(t => { chalAll[t] = chalOf_(raw, t);
        clanAll[t] = { main: clanOr_(jget_(raw, 'clan' + t, null), t, 'main'), pre: clanOr_(jget_(raw, 'pre' + t, null), t, 'pre') }; });
      const rows = regRows_();
      THS.forEach(t => { players[t] = rows.filter(r => String(r[4]) === 'TH' + t).map(r => ({
        name: r[1], ign: r[2], tag: r[3], phone: r[5], email: r[6], yt: r[7], social: r[8], q: r[11] === 'Yes', mail: r[12], clan: r[13], ci: r[14] ? String(r[14]) : '', pre: r[15] ? String(r[15]) : '', ip: r[16] ? String(r[16]) : '', dev: r[17] ? String(r[17]) : '', base: r[18] ? String(r[18]) : '', out: r[19] ? String(r[19]) : '', rush: r[20] ? String(r[20]) : '', at: r[0] ? new Date(r[0]).toISOString() : '' })); });
      const ts = sh_(TIX, TIX_HEADERS), tn = ts.getLastRow();
      const tickets = tn < 2 ? [] : ts.getRange(2, 1, tn - 1, TIX_HEADERS.length).getValues().map(r => ({
        id: r[0], at: r[1] ? new Date(r[1]).toISOString() : '', name: r[2], email: r[3], ign: r[4], th: r[5], topic: r[6], message: r[7],
        status: r[8], thread: thread_(r[9], r[10], r[11]), by: r[10], repliedAt: r[11] ? new Date(r[11]).toISOString() : '' })).reverse();
      return (Object.assign(st, { name: who, chalAll: chalAll, clanAll: clanAll, announceAll: jget_(raw, 'announce', { on: false, text: '', style: 'info' }),
        autoRemind: raw['auto_remind'] === 'on', players: players, tickets: tickets,
        owner: who === OWNER, admins: who === OWNER ? adminList_() : [], cocKey: !!raw['coc_key'], heroCaps: heroCaps_(raw) }));
}

// admin requests: after any change, send back fresh panel data in the same reply (no second request)
function admin_(d) {
  const out = adminCore_(d);
  const READ = ['login', 'state', 'players', 'tickets', 'boot', 'quota', 'log'];
  if (!READ.includes(d.action) && !d.preview) {
    try { const o = typeof out.getContent === 'function' ? JSON.parse(out.getContent()) : out; if (o.ok) logAdmin_(d, o); } catch (e) {}
  }
  if (!d.boot || READ.includes(d.action)) return out;
  try {
    const o = typeof out.getContent === 'function' ? JSON.parse(out.getContent()) : out;
    const who = admins_()[String(d.pin || '')];
    if (who) o.boot = boot_(who);
    return json_(o);
  } catch (e) { return out; }
}
function adminCore_(d) {
  // brute-force guard: 6 wrong PINs locks admin access for 10 minutes
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails') || 0);
  if (fails >= 6) return json_({ ok: false, error: 'locked' });
  const who = admins_()[String(d.pin || '')];
  if (!who) { cache.put('fails', String(fails + 1), 600); return json_({ ok: false, error: 'pin' }); }

  // read-only actions skip the lock, so several admin requests run at the same time (fast tab switching)
  ACTOR_ = who;
  const READ = ['login', 'state', 'players', 'tickets', 'boot', 'quota', 'log'];
  const lock = READ.includes(d.action) ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(25000);
  try {
    const th = String(d.th || '');
    if (d.action === 'login') return json_({ ok: true, name: who });
    if (d.action === 'log') {                // activity log, newest first
      const s = sh_(LOG, LOG_HEADERS), n = s.getLastRow(), k = Math.min(Math.max(n - 1, 0), 1500);
      const rows = k ? s.getRange(n - k + 1, 1, k, LOG_HEADERS.length).getValues().reverse().map(r => ({ at: r[0] ? new Date(r[0]).toISOString() : '', by: r[1], type: r[2], action: r[3], th: r[4], details: r[5] })) : [];
      return json_({ ok: true, rows: rows, total: Math.max(n - 1, 0) });
    }

    if (d.action === 'boot') return json_(boot_(who));

    if (d.action === 'state') {
      THS.forEach(ensureBracket_);
      const st = publicState_();
      st.matches = matAll_().map(m => { const o = Object.assign({}, m); delete o.row; return o; });
      const raw = settings_(), chalAll = {}; THS.forEach(t => { chalAll[t] = chalOf_(raw, t); });
      const clanAll = {}; THS.forEach(t => { clanAll[t] = { main: clanOr_(jget_(raw, 'clan' + t, null), t, 'main'), pre: clanOr_(jget_(raw, 'pre' + t, null), t, 'pre') }; });
      return json_(Object.assign(st, { name: who, chalAll: chalAll, clanAll: clanAll, announceAll: jget_(raw, 'announce', { on: false, text: '', style: 'info' }), autoRemind: raw['auto_remind'] === 'on' }));
    }

    if (d.action === 'players') {
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      const list = regRows_().filter(r => String(r[4]) === 'TH' + th).map(r => ({
        name: r[1], ign: r[2], tag: r[3], phone: r[5], email: r[6], yt: r[7], social: r[8], q: r[11] === 'Yes', mail: r[12], clan: r[13], ci: r[14] ? String(r[14]) : '', pre: r[15] ? String(r[15]) : '', ip: r[16] ? String(r[16]) : '', dev: r[17] ? String(r[17]) : '', base: r[18] ? String(r[18]) : '', out: r[19] ? String(r[19]) : '', at: r[0] ? new Date(r[0]).toISOString() : '' }));
      return json_({ ok: true, players: list });
    }

    if (d.action === 'delete') {             // delete a registration
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const tg = String(d.tag || '').toUpperCase();
      const i = rows.findIndex(r => String(r[3]).toUpperCase() === tg);
      if (i < 0) return json_({ ok: false, error: 'player' });
      if (matAll_().some(m => String(m.p1.tag).toUpperCase() === tg || String(m.p2.tag).toUpperCase() === tg))
        return json_({ ok: false, error: 'in_bracket' });
      s.deleteRow(i + 2);
      return json_({ ok: true });
    }

    if (d.action === 'editplayer') {         // fix a player's registration details
      const s = sh_(REG, REG_HEADERS), rows = regRows_(), p = d.p || {};
      const old = String(d.tag || '').toUpperCase();
      const i = rows.findIndex(r => String(r[3]).toUpperCase() === old);
      if (i < 0) return json_({ ok: false, error: 'player' });
      let tag = String(p.tag || '').toUpperCase().replace(/\s/g, '').replace(/O/g, '0');
      if (tag && tag[0] !== '#') tag = '#' + tag;
      const nth = String(p.th || '').replace(/\D/g, ''), oth = String(rows[i][4]).replace(/\D/g, '');
      const ph = phone_(p.phone), email = String(p.email || '').trim().toLowerCase();
      if (!clean_(p.name, 60) || !clean_(p.ign, 30)) return json_({ ok: false, error: 'missing' });
      if (!/^#[0289PYLQGRJCUV]{3,12}$/.test(tag)) return json_({ ok: false, error: 'tag' });
      if (!THS.includes(nth)) return json_({ ok: false, error: 'th' });
      if (!ph) return json_({ ok: false, error: 'phone' });
      if (!EMAIL_RE.test(email)) return json_({ ok: false, error: 'email' });
      const others = rows.filter((r, k) => k !== i);
      if (others.some(r => String(r[3]).toUpperCase() === tag)) return json_({ ok: false, error: 'duplicate' });
      if (others.some(r => phone_(r[5]) === ph)) return json_({ ok: false, error: 'phone_used' });
      if (others.some(r => String(r[6]).trim().toLowerCase() === email)) return json_({ ok: false, error: 'email_used' });
      const inB = matAll_().filter(m => String(m.p1.tag).toUpperCase() === old || String(m.p2.tag).toUpperCase() === old);
      if (nth !== oth && inB.length) return json_({ ok: false, error: 'in_bracket' });
      s.getRange(i + 2, 2, 1, 8).setValues([[clean_(p.name, 60), clean_(p.ign, 30), tag, 'TH' + nth, "'+" + ph, clean_(email, 80), clean_(p.yt, 60), clean_(p.social, 60)]]);
      inB.forEach(m => {                       // keep the bracket in step with the new tag / in-game name
        ['p1', 'p2'].forEach(k => { if (String(m[k].tag).toUpperCase() === old) { m[k].tag = tag; m[k].name = clean_(p.ign, 30); } });
        writeMatch_(m);
      });
      return json_({ ok: true });
    }

    if (d.action === 'resend') {             // resend the welcome email
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const i = rows.findIndex(r => String(r[3]).toUpperCase() === String(d.tag || '').toUpperCase());
      if (i < 0) return json_({ ok: false, error: 'player' });
      const r = rows[i];
      const res = sendMail_(r[6], emailWelcome_({ name: r[1], ign: r[2], tag: r[3], th: String(r[4]).replace(/\D/g, '') }, site_()));
      s.getRange(i + 2, 13).setValue(res);
      return json_({ ok: res.indexOf('Sent') === 0, error: res.indexOf('Sent') === 0 ? '' : 'mail', detail: res });
    }

    if (d.action === 'quota') return json_({ ok: true, quota: quota_() });

    if (d.action === 'adminAdd' || d.action === 'adminRemove') {   // owner only: manage the admin team
      if (who !== OWNER) return json_({ ok: false, error: 'owner' });
      const extra = jget_(settings_(), 'admins_extra', {});
      if (d.action === 'adminAdd') {
        const name = clean_(d.name, 24).toUpperCase().replace(/[^A-Z0-9 _.-]/g, '').trim();
        if (!name) return json_({ ok: false, error: 'name' });
        let pin = String(d.newPin || '').trim();
        if (!pin) { do { pin = String(100000 + Math.floor(Math.random() * 900000)); } while (ADMINS[pin] || extra[pin]); }
        if (!/^\d{6}$/.test(pin)) return json_({ ok: false, error: 'pin_bad' });
        if (ADMINS[pin] || extra[pin]) return json_({ ok: false, error: 'pin_taken' });
        extra[pin] = name; setSet_('admins_extra', JSON.stringify(extra));
        return json_({ ok: true, pin: pin, name: name });
      }
      const p = String(d.target || '');
      if (ADMINS[p]) return json_({ ok: false, error: 'fixed_admin' });
      if (!extra[p]) return json_({ ok: false, error: 'not_found' });
      delete extra[p]; setSet_('admins_extra', JSON.stringify(extra));
      return json_({ ok: true });
    }

    if (d.action === 'resultMail') {         // "not selected" / "knocked out, thank you" emails
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      if (!OUT_REASONS_[d.reason]) return json_({ ok: false, error: 'reason' });
      const tags = (d.tags || []).map(t => String(t).toUpperCase());
      const s = sh_(REG, REG_HEADERS), rows = regRows_(), lost = lostRound_(th);
      const list = rows.map((r, i) => ({ r: r, row: i + 2 })).filter(x => String(x.r[4]) === 'TH' + th && tags.includes(String(x.r[3]).toUpperCase()) && EMAIL_RE.test(String(x.r[6]).trim()));
      const note = clean_(d.note, 500);
      const mk = x => emailOut_({ th: th, name: x.r[1], ign: x.r[2], reason: d.reason, round: lost[String(x.r[3]).toUpperCase()] || '', note: note }, site_());
      if (d.preview) return json_({ ok: true, count: list.length, quota: quota_(), html: mk(list[0] || { r: ['', 'Player', 'Player', ''] }).html });
      if (!list.length) return json_({ ok: false, error: 'no_selected' });
      const q = quota_();
      if (q >= 0 && q < list.length) return json_({ ok: false, error: 'quota', quota: q, count: list.length });
      let sent = 0, failed = 0;
      list.forEach(x => {
        const res = sendMail_(String(x.r[6]).trim(), mk(x));
        s.getRange(x.row, 20).setValue(OUT_REASONS_[d.reason] + ' · ' + res + ' · ' + who);
        if (res.indexOf('Sent') === 0) sent++; else failed++;
      });
      return json_({ ok: true, sent: sent, failed: failed, quota: quota_() });
    }

    if (d.action === 'clanmail') {           // send clan details to the final 16 or everyone registered for a TH
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      if (!d.clanName || !d.clanTag) { const sv = clanOr_(jget_(settings_(), 'clan' + th, null), th, 'main'); if (sv) { d.clanName = d.clanName || sv.clanName; d.clanTag = d.clanTag || sv.clanTag; d.when = d.when || sv.when; d.note = d.note || sv.note; } }
      if (!d.clanName || !d.clanTag) return json_({ ok: false, error: 'clan' });
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const list = rows.map((r, i) => ({ r: r, row: i + 2 })).filter(x => String(x.r[4]) === 'TH' + th && (d.audience === 'all' || x.r[11] === 'Yes') && EMAIL_RE.test(String(x.r[6]).trim()));
      const info = { th: th, clanName: clean_(d.clanName, 40), clanTag: clean_(String(d.clanTag).toUpperCase(), 14), when: clean_(d.when, 60), note: clean_(d.note, 400), live: links_()[th] || '' };
      if (d.preview) return json_({ ok: true, count: list.length, quota: quota_(), html: emailClan_(Object.assign({ ign: list[0] ? list[0].r[2] : 'Player' }, info), site_()).html });
      if (!list.length) return json_({ ok: false, error: 'no_recipients' });
      const q = quota_();
      if (q >= 0 && q < list.length) return json_({ ok: false, error: 'quota', quota: q, count: list.length });
      let sent = 0, failed = 0;
      list.forEach(x => {
        const res = sendMail_(String(x.r[6]).trim(), emailClan_(Object.assign({ name: x.r[1], ign: x.r[2] }, info), site_()));
        s.getRange(x.row, 14).setValue(res);
        if (res.indexOf('Sent') === 0) sent++; else failed++;
      });
      setSet_('clan' + th, JSON.stringify(info));
      return json_({ ok: true, sent: sent, failed: failed, quota: quota_() });
    }

    if (d.action === 'tickets') {
      const s = sh_(TIX, TIX_HEADERS), n = s.getLastRow();
      const list = n < 2 ? [] : s.getRange(2, 1, n - 1, TIX_HEADERS.length).getValues().map(r => ({
        id: r[0], at: r[1] ? new Date(r[1]).toISOString() : '', name: r[2], email: r[3], ign: r[4], th: r[5], topic: r[6], message: r[7],
        status: r[8], thread: thread_(r[9], r[10], r[11]), by: r[10], repliedAt: r[11] ? new Date(r[11]).toISOString() : '' })).reverse();
      return json_({ ok: true, tickets: list });
    }

    if (d.action === 'ticketReply' || d.action === 'ticketStatus' || d.action === 'ticketDelete') {
      const s = sh_(TIX, TIX_HEADERS), n = s.getLastRow();
      const ids = n < 2 ? [] : s.getRange(2, 1, n - 1, 1).getValues().map(r => r[0]);
      const i = ids.indexOf(d.id);
      if (i < 0) return json_({ ok: false, error: 'ticket' });
      const row = i + 2;
      if (d.action === 'ticketDelete') { s.deleteRow(row); return json_({ ok: true }); }
      if (d.action === 'ticketStatus') { s.getRange(row, 9).setValue(d.status === 'Resolved' ? 'Resolved' : 'Open'); return json_({ ok: true }); }
      const r = s.getRange(row, 1, 1, TIX_HEADERS.length).getValues()[0];
      const reply = clean_(d.reply, 2000);
      if (!reply) return json_({ ok: false, error: 'reply' });
      const history = thread_(r[9], r[10], r[11]);
      const res = sendMail_(r[3], emailReply_({ id: r[0], name: r[2], topic: r[6], message: r[7] }, reply, who, site_(), history));
      if (res.indexOf('Sent') !== 0 && res !== 'Off') return json_({ ok: false, error: 'mail', detail: res });
      history.push({ by: who, at: new Date().toISOString(), text: reply });
      s.getRange(row, 9, 1, 4).setValues([[d.resolve ? 'Resolved' : 'Replied', JSON.stringify(history), who, new Date()]]);
      return json_({ ok: true });
    }

    if (d.action === 'clanSave') {           // save clan details for the main tournament or the pre-knockout
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      if (!d.clanName || !d.clanTag) return json_({ ok: false, error: 'clan' });
      const info = { th: th, clanName: clean_(d.clanName, 40), clanTag: clean_(String(d.clanTag).toUpperCase(), 14), when: clean_(d.when, 60), note: clean_(d.note, 400) };
      setSet_((d.kind === 'pre' ? 'pre' : 'clan') + th, JSON.stringify(info));
      return json_({ ok: true });
    }

    if (d.action === 'preInvite') {          // pre-knockout invitation: only to the players the admin selected
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      const pre = clanOr_(jget_(settings_(), 'pre' + th, null), th, 'pre');
      if (!pre || !pre.clanName || !pre.clanTag) return json_({ ok: false, error: 'pre_clan' });
      const want = {}; (d.tags || []).forEach(t => { want[String(t).toUpperCase()] = true; });
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const list = rows.map((r, i) => ({ r: r, row: i + 2 })).filter(x => String(x.r[4]) === 'TH' + th && want[String(x.r[3]).toUpperCase()] && EMAIL_RE.test(String(x.r[6]).trim()));
      const info = Object.assign({}, pre, { live: links_()[th] || '' });
      if (d.preview) return json_({ ok: true, count: list.length, quota: quota_(), html: emailPreInvite_(Object.assign({ ign: list[0] ? list[0].r[2] : 'Player' }, info), site_()).html });
      if (!list.length) return json_({ ok: false, error: 'no_selected' });
      const q = quota_(); if (q >= 0 && q < list.length) return json_({ ok: false, error: 'quota', quota: q, count: list.length });
      let sent = 0, failed = 0;
      list.forEach(x => {
        const res = sendMail_(String(x.r[6]).trim(), emailPreInvite_(Object.assign({ name: x.r[1], ign: x.r[2] }, info), site_()));
        s.getRange(x.row, 16).setValue(res);
        if (res.indexOf('Sent') === 0) sent++; else failed++;
      });
      return json_({ ok: true, sent: sent, failed: failed, quota: quota_() });
    }

    if (d.action === 'announce') {           // banner at the top of the website
      setSet_('announce', JSON.stringify({ on: !!d.on, text: clean_(d.text, 200), style: ['info', 'alert', 'success'].includes(d.style) ? d.style : 'info' }));
      return json_({ ok: true });
    }

    if (d.action === 'chal') {               // challenge text + manual reveal level (0 = automatic by round) per Town Hall
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      const items = (Array.isArray(d.items) ? d.items : String(d.items || '').split('\n')).map(x => clean_(x, 160)).filter(Boolean).slice(0, 12);
      setSet_('chal_' + th, JSON.stringify({ lvl: Math.max(0, Math.min(3, Number(d.lvl) || 0)), title: clean_(d.title, 60), items: items, ban: clean_(d.ban, 60) }));
      return json_({ ok: true });
    }

    if (d.action === 'checkinOpen') {
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      setSet_('checkin_' + th, d.on ? 'open' : '');
      return json_({ ok: true });
    }

    if (d.action === 'checkinMail') {        // email the check-in link to the final 16
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      if (!SITE_URL) return json_({ ok: false, error: 'site_url' });
      const list = regRows_().filter(r => String(r[4]) === 'TH' + th && r[11] === 'Yes' && !r[14] && EMAIL_RE.test(String(r[6]).trim()));
      if (!list.length) return json_({ ok: false, error: 'no_recipients' });
      const q = quota_(); if (q >= 0 && q < list.length) return json_({ ok: false, error: 'quota' });
      let sent = 0;
      list.forEach(r => {
        const link = site_().url + '/?checkin=' + encodeURIComponent(String(r[3]).replace('#', '')) + '&k=' + token_(r[3]) + '#status';
        if (sendMail_(String(r[6]).trim(), emailCheckin_({ th: th, ign: r[2], name: r[1] }, link, site_())).indexOf('Sent') === 0) sent++;
      });
      return json_({ ok: true, sent: sent });
    }

    if (d.action === 'checkinSet') {         // admin marks / unmarks check-in by hand
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const i = rows.findIndex(r => String(r[3]).toUpperCase() === String(d.tag || '').toUpperCase());
      if (i < 0) return json_({ ok: false, error: 'player' });
      s.getRange(i + 2, 15).setValue(d.on ? 'By ' + who + ' ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM HH:mm') : '');
      return json_({ ok: true });
    }

    if (d.action === 'time') {               // set one match time (HH:MM, India time)
      const m = byKey_(matAll_())[d.key];
      if (!m) return json_({ ok: false, error: 'key' });
      const hm = fmtHM_(d.time);
      if (d.time && !hm) return json_({ ok: false, error: 'time' });
      m.time = hm; m.reminded = ''; writeMatch_(m);
      return json_({ ok: true });
    }

    if (d.action === 'autotime') {           // fill all match times from a start time and a gap
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      const st0 = fmtHM_(d.start), gap = Math.max(5, Math.min(120, Number(d.gap) || 20)), brk = Math.max(0, Math.min(120, Number(d.brk) || 0));
      if (!st0) return json_({ ok: false, error: 'time' });
      ensureBracket_(th);
      let t = Number(st0.slice(0, 2)) * 60 + Number(st0.slice(3));
      const all = matAll_().filter(m => m.th === th);
      ROUNDS.forEach((r, ri) => {
        all.filter(m => m.round === r).sort((a, b) => a.m - b.m).forEach(m => {
          if (m.note === 'Bye') { m.time = ''; writeMatch_(m); return; }
          m.time = ('0' + Math.floor(t / 60) % 24).slice(-2) + ':' + ('0' + t % 60).slice(-2); m.reminded = ''; writeMatch_(m); t += gap;
        });
        t += brk;
      });
      return json_({ ok: true });
    }

    if (d.action === 'remind') {             // email reminders now for matches that have both players and a time
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      return json_(Object.assign({ ok: true }, remindRun_(th, d.all ? 1e9 : 90)));
    }

    if (d.action === 'autoRemind') {         // turn automatic reminders (every 10 minutes) on or off
      ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'autoRemind').forEach(t => ScriptApp.deleteTrigger(t));
      if (d.on) ScriptApp.newTrigger('autoRemind').timeBased().everyMinutes(10).create();
      setSet_('auto_remind', d.on ? 'on' : '');
      return json_({ ok: true });
    }

    if (d.action === 'qualify') {            // mark / unmark a player as one of the final 16
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const i = rows.findIndex(r => String(r[3]).toUpperCase() === String(d.tag || '').toUpperCase());
      if (i < 0) return json_({ ok: false, error: 'player' });
      const t = String(rows[i][4]).replace(/\D/g, '');
      if (d.on && rows[i][11] !== 'Yes' && qualified_(rows)[t].length >= FINAL_SIZE) return json_({ ok: false, error: 'final_full' });
      s.getRange(i + 2, 12).setValue(d.on ? 'Yes' : '');
      return json_({ ok: true });
    }

    if (d.action === 'thReg') {              // close or reopen registration for one Town Hall
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      const cl = jget_(settings_(), 'th_closed', {});
      if (d.closed) cl[th] = true; else delete cl[th];
      setSet_('th_closed', JSON.stringify(cl)); return json_({ ok: true });
    }
    if (d.action === 'cocKey') {             // owner saves the Clash of Clans API key (kept in the private sheet)
      if (who !== OWNER) return json_({ ok: false, error: 'owner' });
      setSet_('coc_key', String(d.key || '').trim()); return json_({ ok: true });
    }
    if (d.action === 'heroCaps') {
      const caps = {}; ['15', '16', '17', '18'].forEach(t => { caps[t] = {}; Object.keys(HERO_CAPS_DEFAULT[t]).forEach(n => { caps[t][n] = Math.max(0, Math.min(200, Number(((d.caps || {})[t] || {})[n]) || 0)); }); });
      setSet_('hero_caps', JSON.stringify(caps)); return json_({ ok: true });
    }
    if (d.action === 'rushcheck') {          // check one player (tag) or every player of a TH
      const raw = settings_(); if (!raw['coc_key']) return json_({ ok: false, error: 'no_key' });
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const list = rows.map((r, i) => ({ r: r, row: i + 2 })).filter(x => d.tag ? String(x.r[3]).toUpperCase() === String(d.tag).toUpperCase() : String(x.r[4]) === 'TH' + th);
      if (!list.length) return json_({ ok: false, error: 'player' });
      let rushed = 0, done = 0;
      for (let k = 0; k < list.length; k += 30) {
        const part = list.slice(k, k + 30), res = rushFetch_(part.map(x => x.r[3]), raw);
        part.forEach(x => { const v = res[String(x.r[3]).toUpperCase()]; s.getRange(x.row, 21).setValue(v); done++; if (/^RUSHED/.test(v)) rushed++; });
      }
      return json_({ ok: true, checked: done, rushed: rushed, result: list.length === 1 ? s.getRange(list[0].row, 21).getValue() : '' });
    }
    if (d.action === 'kick') {               // remove a player from the final 16 for a rushed base and email them
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const i = rows.findIndex(r => String(r[3]).toUpperCase() === String(d.tag || '').toUpperCase());
      if (i < 0) return json_({ ok: false, error: 'player' });
      const r = rows[i], row = i + 2, tg = String(r[3]).toUpperCase();
      if (matAll_().some(m => !m.winner && (String(m.p1.tag).toUpperCase() === tg || String(m.p2.tag).toUpperCase() === tg))) return json_({ ok: false, error: 'kick_bracket' });
      s.getRange(row, 12).setValue(''); s.getRange(row, 19).setValue('Kicked: rushed base · ' + who);
      let res = 'No email';
      if (EMAIL_RE.test(String(r[6]).trim())) res = sendMail_(String(r[6]).trim(), emailOut_({ th: String(r[4]).replace(/\D/g, ''), name: r[1], ign: r[2], reason: 'rushed', note: clean_(d.note, 500) }, site_()));
      s.getRange(row, 20).setValue(OUT_REASONS_.rushed + ' · ' + res + ' · ' + who);
      return json_({ ok: true, mail: res });
    }

    if (d.action === 'basecheck') {          // admins only: base looks genuine for the TH (not rushed)
      const s = sh_(REG, REG_HEADERS), rows = regRows_();
      const i = rows.findIndex(r => String(r[3]).toUpperCase() === String(d.tag || '').toUpperCase());
      if (i < 0) return json_({ ok: false, error: 'player' });
      s.getRange(i + 2, 19).setValue(d.on ? 'Yes · ' + who : '');
      return json_({ ok: true });
    }

    if (d.action === 'draw') {               // random draw of the qualified final 16 into Round of 16
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      ensureBracket_(th);
      const all = matAll_(), idx = byKey_(all);
      const mine = all.filter(m => m.th === th);
      if (mine.some(m => m.winner && m.note !== 'Bye') && !d.force) return json_({ ok: false, error: 'has_results' });
      const players = regRows_().filter(r => String(r[4]) === 'TH' + th && r[11] === 'Yes').map(r => ({ tag: r[3], name: r[2] }));
      if (players.length < 2) return json_({ ok: false, error: 'no_qualified' });
      for (let i = players.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [players[i], players[j]] = [players[j], players[i]]; }
      // spread byes: fill p1 of every match first, then p2
      const slots = []; for (let i = 1; i <= 8; i++) slots.push([i, 'p1']); for (let i = 1; i <= 8; i++) slots.push([i, 'p2']);
      mine.forEach(m => { if (m.round !== 'R16') { m.p1 = { tag: '', name: '', s: '', p: '', t: '' }; m.p2 = { tag: '', name: '', s: '', p: '', t: '' }; m.winner = 0; m.note = ''; m.status = ''; writeMatch_(m); } });
      mine.filter(m => m.round === 'R16').forEach(m => { m.p1 = { tag: '', name: '', s: '', p: '', t: '' }; m.p2 = { tag: '', name: '', s: '', p: '', t: '' }; m.winner = 0; m.note = ''; m.status = ''; });
      players.forEach((p, i) => { const [mi, side] = slots[i]; const m = idx[th + '-R16-' + mi]; m[side].tag = p.tag; m[side].name = p.name; });
      for (let i = 1; i <= 8; i++) {
        const m = idx[th + '-R16-' + i]; writeMatch_(m);
        if (m.p1.tag && !m.p2.tag) setWinner_(m, 1, 'Bye', who, idx);
      }
      return json_({ ok: true });
    }

    if (d.action === 'slot') {               // manually set a Round of 16 slot
      const m = byKey_(matAll_())[d.key];
      if (!m || m.round !== 'R16') return json_({ ok: false, error: 'key' });
      const idx = byKey_(matAll_()), mm = idx[d.key];
      let name = '';
      if (d.tag) {
        const r = regRows_().find(r => String(r[3]).toUpperCase() === String(d.tag).toUpperCase());
        if (!r) return json_({ ok: false, error: 'player' });
        name = r[2];
      }
      mm[d.side] = { tag: d.tag || '', name: name, s: '', p: '', t: '' };
      const other = d.side === 'p1' ? 'p2' : 'p1'; mm[other].s = ''; mm[other].p = ''; mm[other].t = '';
      mm.status = '';
      if (mm.winner) { mm.winner = 0; mm.note = ''; writeMatch_(mm); advance_(mm, '', '', idx); } else writeMatch_(mm);
      return json_({ ok: true });
    }

    if (d.action === 'link') {               // set / remove the YouTube live link for a Town Hall
      if (!THS.includes(th)) return json_({ ok: false, error: 'th' });
      const url = String(d.url || '').trim();
      if (url && !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(url)) return json_({ ok: false, error: 'url' });
      setLink_(th, url.slice(0, 200));
      return json_({ ok: true });
    }

    if (d.action === 'status') {             // '' upcoming, 'live' ongoing, 'ended' waiting for result
      const m = byKey_(matAll_())[d.key];
      if (!m) return json_({ ok: false, error: 'key' });
      if (!m.p1.tag || !m.p2.tag) return json_({ ok: false, error: 'players' });
      if (m.winner) return json_({ ok: false, error: 'done' });
      if (!['', 'live', 'ended'].includes(d.status)) return json_({ ok: false, error: 'status' });
      m.status = d.status; m.by = who; m.at = new Date().toISOString(); writeMatch_(m);
      return json_({ ok: true });
    }

    if (d.action === 'call') {               // admin calls a player to attack: 2-minute walkover timer starts
      const m = byKey_(matAll_())[d.key];
      if (!m) return json_({ ok: false, error: 'key' });
      if (m.winner) return json_({ ok: false, error: 'done' });
      if (d.side !== 'p1' && d.side !== 'p2') return json_({ ok: false, error: 'side' });
      if (!m.p1.tag || !m.p2.tag) return json_({ ok: false, error: 'players' });
      m.called = m.called || {};
      if (d.on) m.called[d.side] = new Date().toISOString(); else delete m.called[d.side];
      if (!m.status) m.status = 'live';
      m.by = who; m.at = new Date().toISOString(); writeMatch_(m);
      return json_({ ok: true, at: m.called[d.side] || '' });
    }

    if (d.action === 'attack') {             // save one player's attack (players attack one at a time)
      const m = byKey_(matAll_())[d.key];
      if (!m) return json_({ ok: false, error: 'key' });
      if (m.winner) return json_({ ok: false, error: 'done' });
      if (d.side !== 'p1' && d.side !== 'p2') return json_({ ok: false, error: 'side' });
      if (!m[d.side].tag) return json_({ ok: false, error: 'players' });
      const s = num_(d.s, 0, 3);
      if (s === '') return json_({ ok: false, error: 'stars' });
      const pv = s === 3 ? 100 : num_(d.p, 0, 100), tv = num_(d.t, 0, 600), bad = statBad_(s, pv, tv);
      if (bad) return json_({ ok: false, error: bad });
      m[d.side].s = s; m[d.side].p = pv; m[d.side].t = tv;
      if (!m.status) m.status = 'live';
      m.by = who; m.at = new Date().toISOString(); writeMatch_(m);
      return json_({ ok: true });
    }

    if (d.action === 'result') {             // declare the winner from the saved attacks
      const idx = byKey_(matAll_()), m = idx[d.key];
      if (!m) return json_({ ok: false, error: 'key' });
      if (!m.p1.tag || !m.p2.tag) return json_({ ok: false, error: 'players' });
      if (d.s1 !== undefined) { m.p1.s = num_(d.s1, 0, 3); m.p1.p = num_(d.p1, 0, 100); m.p1.t = num_(d.t1, 0, 600); }
      if (d.s2 !== undefined) { m.p2.s = num_(d.s2, 0, 3); m.p2.p = num_(d.p2, 0, 100); m.p2.t = num_(d.t2, 0, 600); }
      if (m.p1.s === 3) m.p1.p = 100; if (m.p2.s === 3) m.p2.p = 100;
      if (!(d.override === 1 || d.override === 2)) { const bad = statBad_(m.p1.s, m.p1.p, m.p1.t) || statBad_(m.p2.s, m.p2.p, m.p2.t); if (bad) return json_({ ok: false, error: bad }); }
      let w, why;
      if (d.override === 1 || d.override === 2) { w = d.override; why = clean_(d.note || 'Decided by admin', 40); }
      else { const r = decide_(m.p1, m.p2); w = r.w; why = r.why; }
      if (!w) return json_({ ok: false, error: 'tie' });
      setWinner_(m, w, why, who, idx);
      return json_({ ok: true, winner: w, why: why });
    }

    if (d.action === 'clear') {
      const idx = byKey_(matAll_()), m = idx[d.key];
      if (!m) return json_({ ok: false, error: 'key' });
      m.by = who; m.at = new Date().toISOString();
      clearResult_(m, idx);
      return json_({ ok: true });
    }

    return json_({ ok: false, error: 'action' });
  } catch (err) { return json_({ ok: false, error: 'server', detail: String(err) }); }
  finally { if (!['login', 'state', 'players', 'tickets', 'boot', 'quota', 'resend', 'remind', 'checkinMail', 'preInvite'].includes(d.action)) bust_(); if (lock) lock.releaseLock(); }
}

// ---------- support tickets (public) ----------
function ticket_(d) {
  if (d.website) return json_({ ok: true, id: 'MJ-0000' });          // spam bot honeypot
  const email = String(d.email || '').trim().toLowerCase();
  const name = clean_(d.name, 60), msg = clean_(d.message, 2000), topic = clean_(d.topic || 'Other', 40);
  if (name.length < 2 || !EMAIL_RE.test(email) || msg.length < 5) return json_({ ok: false, error: 'ticket_fields' });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const s = sh_(TIX, TIX_HEADERS), n = s.getLastRow();
    const recent = n < 2 ? [] : s.getRange(2, 1, n - 1, 4).getValues().filter(r => String(r[3]).toLowerCase() === email && r[1] && (Date.now() - new Date(r[1]).getTime()) < 864e5);
    if (recent.length >= 5) return json_({ ok: false, error: 'ticket_limit' });
    const id = 'MJ-' + String(1000 + n);
    const t = { id: id, name: name, email: email, ign: clean_(d.ign, 30), th: clean_(d.th, 6), topic: topic, message: msg };
    s.appendRow([id, new Date(), name, email, t.ign, t.th ? 'TH' + String(t.th).replace(/\D/g, '') : '', topic, msg, 'Open', '', '', '']);
    sendMail_(email, emailTicket_(t, site_()));
    return json_({ ok: true, id: id });
  } catch (e) { return json_({ ok: false, error: 'server' }); }
  finally { lock.releaseLock(); }
}

// ---------- player status + check-in (public) ----------
function player_(d) {
  const tag0 = String(d.tag || '').toUpperCase().replace(/\s/g, '').replace(/O/g, '0');
  const tag = tag0 && tag0[0] !== '#' ? '#' + tag0 : tag0;
  const rows = regRows_();
  const i = rows.findIndex(r => String(r[3]).toUpperCase() === tag);
  const email = String(d.email || '').trim().toLowerCase();
  const byLink = d.k && i >= 0 && d.k === token_(tag);
  if (i < 0 || (!byLink && String(rows[i][6]).trim().toLowerCase() !== email)) return json_({ ok: false, error: 'notfound' });
  const r = rows[i], th = String(r[4]).replace(/\D/g, ''), st = settings_();
  const open = st['checkin_' + th] === 'open', q = r[11] === 'Yes';
  if (d.action === 'checkin') {
    if (!q) return json_({ ok: false, error: 'not_qualified' });
    if (!open) return json_({ ok: false, error: 'checkin_closed' });
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { if (!r[14]) sh_(REG, REG_HEADERS).getRange(i + 2, 15).setValue('Self ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM HH:mm')); bust_(); }
    finally { lock.releaseLock(); }
    r[14] = 'yes';
  }
  const mine = matAll_().filter(m => m.th === th && (String(m.p1.tag).toUpperCase() === tag || String(m.p2.tag).toUpperCase() === tag))
    .map(m => { const me = String(m.p1.tag).toUpperCase() === tag ? 'p1' : 'p2', op = me === 'p1' ? 'p2' : 'p1';
      return { round: m.round, m: m.m, time: m.time, status: m.winner ? 'done' : m.status, opponent: m[op].name || (m.note === 'Bye' ? 'BYE' : 'TBD'),
               me: { s: m[me].s, p: m[me].p, t: m[me].t }, op: { s: m[op].s, p: m[op].p, t: m[op].t },
               result: m.winner ? ((m.winner === 1) === (me === 'p1') ? 'won' : 'lost') : '', note: m.note }; });
  const clan = q ? clanOr_(jget_(st, 'clan' + th, null), th, 'main') : null, pre = clanOr_(jget_(st, 'pre' + th, null), th, 'pre'), invited = String(r[15] || '').indexOf('Sent') === 0;
  return json_({ ok: true, ign: r[2], th: th, qualified: q, finalSet: qualified_(rows)[th].length > 0, checkedIn: !!r[14], checkinOpen: open,
    welcome: String(r[12] || '').indexOf('Sent') === 0, clan: clan && String(r[13] || '').indexOf('Sent') === 0 ? { name: clan.clanName, tag: clan.clanTag, when: clan.when } : null,
    pre: invited && pre ? { name: pre.clanName, tag: pre.clanTag, when: pre.when } : null, invited: invited,
    matches: mine, checkedNow: d.action === 'checkin' });
}

// ---------- reminders ----------
function remindRun_(th, windowMin) {
  const now = Date.now(), all = matAll_().filter(m => m.th === th), st = settings_(), clan = clanOr_(jget_(st, 'clan' + th, null), th, 'main');
  const reg = {}; regRows_().forEach(r => { reg[String(r[3]).toUpperCase()] = r; });
  let sent = 0, matches = 0;
  all.forEach(m => {
    if (m.winner || !m.time || m.reminded || !m.p1.tag || !m.p2.tag) return;
    const at = matchDate_(th, m.time); if (!at) return;
    const mins = (at.getTime() - now) / 60000;
    if (mins < -5 || mins > windowMin) return;
    matches++;
    [['p1', 'p2'], ['p2', 'p1']].forEach(([a, b]) => {
      const r = reg[String(m[a].tag).toUpperCase()]; if (!r || !EMAIL_RE.test(String(r[6]).trim())) return;
      const res = sendMail_(String(r[6]).trim(), emailReminder_({ th: th, ign: r[2], round: m.round, m: m.m, time: m.time, opponent: m[b].name,
        clan: clan ? { name: clan.clanName, tag: clan.clanTag } : null, live: links_()[th] || '' }, site_()));
      if (res.indexOf('Sent') === 0) sent++;
    });
    m.reminded = 'Sent ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM HH:mm'); writeMatch_(m);
  });
  return { sent: sent, matches: matches };
}
function autoRemind() {                 // runs every 10 minutes when automatic reminders are on: reminds matches starting within 30 minutes
  const lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  ACTOR_ = 'Auto reminder';
  try { THS.forEach(th => remindRun_(th, 30)); } finally { flushLog_(); lock.releaseLock(); }
}

// ---------- email templates (shared by backend and admin preview) ----------
function esc_(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var TH_DAY_ = { '19': 'Monday, 7 December', '18': 'Tuesday, 8 December', '17': 'Thursday, 10 December', '16': 'Friday, 11 December' };
var TH_COLOR_ = { '19': '#e83e34', '18': '#9654e6', '17': '#1ea5e6', '16': '#34be60' };

function mailShell_(o, site) {
  // o: {preheader, accent, kicker, title, intro, body, cta:[{label,url,primary}], footnote}
  var logo = site.logo ? '<img src="' + esc_(site.logo) + '" width="120" alt="MJ GAMING" style="display:block;margin:0 auto 6px;border:0;outline:none;width:120px;height:auto">'
                       : '<div style="font:900 30px Arial,sans-serif;color:#ffc428;letter-spacing:2px">MJ GAMING</div>';
  var ctas = (o.cta || []).filter(function (c) { return c.url; }).map(function (c) {
    return '<a href="' + esc_(c.url) + '" style="display:inline-block;margin:6px 4px;padding:13px 26px;font:800 15px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;text-decoration:none;'
      + (c.primary ? 'background:#ffc428;color:#111111' : 'background:#e8202a;color:#ffffff') + '">' + esc_(c.label) + '</a>';
  }).join('');
  return '<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"></head>'
    + '<body style="margin:0;padding:0;background:#07080c">'
    + '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + esc_(o.preheader || '') + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#07080c"><tr><td align="center" style="padding:24px 12px">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#12141c;border:1px solid #262a38">'
    + '<tr><td style="height:6px;background:' + (o.accent || '#ffc428') + ';font-size:0;line-height:0">&nbsp;</td></tr>'
    + '<tr><td align="center" style="padding:28px 28px 8px;background:#0d0f15;background-image:linear-gradient(160deg,#1b1e2a,#0d0f15)">' + logo
    + '<div style="font:700 12px Arial,sans-serif;letter-spacing:4px;color:#ffc428;margin-top:6px">' + esc_(o.kicker || 'ANNIVERSARY CoC TOURNAMENT') + '</div>'
    + '<div style="font:900 30px Arial,sans-serif;line-height:1.15;color:#ffffff;margin:10px 0 18px;text-transform:uppercase">' + o.title + '</div></td></tr>'
    + '<tr><td style="padding:22px 30px 6px;font:16px/1.6 Arial,sans-serif;color:#d6d9e4">' + o.intro + '</td></tr>'
    + '<tr><td style="padding:6px 30px 10px">' + (o.body || '') + '</td></tr>'
    + (ctas ? '<tr><td align="center" style="padding:10px 24px 26px">' + ctas + '</td></tr>' : '')
    + '<tr><td style="padding:18px 30px;border-top:1px solid #262a38;font:12px/1.6 Arial,sans-serif;color:#7d8399;text-align:center">'
    + (o.footnote ? esc_(o.footnote) + '<br>' : '')
    + 'MJ GAMING · Anniversary Clash of Clans Tournament · Dec 7 – 11<br>'
    + 'Fan-run community tournament. Not affiliated with or endorsed by Supercell.</td></tr>'
    + '</table></td></tr></table></body></html>';
}
function rows_html_(pairs, accent) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0d0f15;border:1px solid #262a38;border-left:4px solid ' + (accent || '#ffc428') + '">'
    + pairs.map(function (p, i) {
      return '<tr><td style="padding:11px 16px;font:700 11px Arial,sans-serif;letter-spacing:2px;color:#7d8399;text-transform:uppercase;' + (i ? 'border-top:1px solid #1f2330;' : '') + 'width:42%">' + esc_(p[0]) + '</td>'
        + '<td style="padding:11px 16px;font:700 16px Arial,sans-serif;color:#ffffff;' + (i ? 'border-top:1px solid #1f2330;' : '') + '">' + p[1] + '</td></tr>';
    }).join('') + '</table>';
}
function steps_html_(steps) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px">' + steps.map(function (s, i) {
    return '<tr><td width="40" valign="top" style="padding:8px 0"><div style="width:30px;height:30px;line-height:30px;text-align:center;background:#ffc428;color:#111;font:900 15px Arial,sans-serif">' + (i + 1) + '</div></td>'
      + '<td style="padding:8px 0 8px 8px;font:15px/1.5 Arial,sans-serif;color:#d6d9e4"><b style="color:#fff">' + esc_(s[0]) + '</b><br>' + esc_(s[1]) + '</td></tr>';
  }).join('') + '</table>';
}

function emailWelcome_(d, site) {
  var th = String(d.th), acc = TH_COLOR_[th] || '#ffc428';
  var html = mailShell_({
    preheader: 'Registration successful: TH' + th + ' tournament. The admins will email you the clan details separately.',
    accent: acc, kicker: 'REGISTRATION SUCCESSFUL',
    title: 'Thanks for joining,<br><span style="color:#ffc428">' + esc_(d.ign) + '</span>!',
    intro: 'Hi ' + esc_(d.name) + ',<br>Thank you for registering for the <b style="color:#fff">MJ GAMING Anniversary Clash of Clans Tournament</b>. Your spot in the <b style="color:' + acc + '">TH' + th + '</b> tournament is registered. Here are your details:',
    body: rows_html_([
      ['In-game name', esc_(d.ign)], ['Player tag', esc_(d.tag)],
      ['Town Hall', '<span style="color:' + acc + '">TH' + th + '</span>'], ['Match day', esc_(TH_DAY_[th] || 'TBA')],
      ['Match time', '8 PM - 11 PM IST'], ['Format', 'Same Town Hall 1v1 knockout'],
      ['Prize', '<span style="color:#ffc428">Gold Pass for every champion</span>']
    ], acc)
      + steps_html_([
        ['Pre-knockout', 'If more than 16 players register for TH' + th + ', a pre-knockout stage decides the final 16.'],
        ['Clan details from the admins', 'The admins will email you the clan details and your match time separately. Keep an eye on your inbox (and spam folder).'],
        ['Challenges', 'Every Town Hall has its own challenges, and a new one is added every round on top of the old ones. Your usual meta army will not work. The Final is played with your favourite army in esports mode.']
      ])
      + '<div style="margin-top:18px;padding:14px 16px;background:#1a1410;border-left:4px solid #ffc428;font:14px/1.5 Arial,sans-serif;color:#e8d9b5">One player, one account. Keep your match day free and make sure you are on TH' + th + ' when the tournament starts.</div>',
    cta: [{ label: 'View tournament', url: site.url, primary: true }, { label: 'Subscribe on YouTube', url: site.youtube }],
    footnote: 'Questions? Use the Support form on the tournament website.'
  }, site);
  var text = 'Hi ' + d.name + ',\n\nThanks for registering for the MJ GAMING Anniversary Clash of Clans Tournament!\n\nIn-game name: ' + d.ign + '\nPlayer tag: ' + d.tag + '\nTown Hall: TH' + th + '\nMatch day: ' + (TH_DAY_[th] || 'TBA') + '\nMatch time: 8 PM - 11 PM IST\nPrize: Gold Pass for every champion'
    + '\n\nThe admins will email you the clan details and your match time separately. Please keep an eye on your inbox and spam folder.\n\n' + (site.url ? 'Tournament: ' + site.url + '\n' : '') + (site.youtube ? 'YouTube: ' + site.youtube + '\n' : '') + '\nMJ GAMING';
  return { subject: 'Registration successful: TH' + th + ' · MJ GAMING CoC Tournament', html: html, text: text };
}

function clanLink_(tag) { var t = String(tag || '').replace(/[^0289PYLQGRJCUV]/gi, '').toUpperCase(); return t ? 'https://link.clashofclans.com/en?action=OpenClanProfile&tag=' + t : ''; }

function emailClan_(d, site) {
  // d: {th, name, ign, clanName, clanTag, when, note, live}
  var th = String(d.th), acc = TH_COLOR_[th] || '#ffc428';
  var html = mailShell_({
    preheader: 'TH' + th + ' clan details: ' + d.clanName + ' ' + d.clanTag,
    accent: acc, kicker: 'TH' + th + ' · MATCH DAY DETAILS',
    title: 'Your clan details<br><span style="color:#ffc428">are here</span>',
    intro: 'Hi ' + esc_(d.ign || d.name || 'player') + ',<br>Here are the clan details for the <b style="color:' + acc + '">TH' + th + '</b> tournament. Please join on time.',
    body: '<div style="text-align:center;background:#0d0f15;border:1px solid #262a38;padding:22px 16px">'
      + '<div style="font:700 11px Arial,sans-serif;letter-spacing:3px;color:#7d8399">CLAN</div>'
      + '<div style="font:900 26px Arial,sans-serif;color:#ffffff;margin:4px 0 10px">' + esc_(d.clanName) + '</div>'
      + '<div style="display:inline-block;padding:10px 22px;background:#ffc428;color:#111;font:900 24px Arial,sans-serif;letter-spacing:2px">' + esc_(d.clanTag) + '</div></div>'
      + '<div style="height:14px"></div>'
      + rows_html_([['Match day', esc_(TH_DAY_[th] || 'TBA')], ['Time', esc_(d.when || 'TBA')]].concat(d.note ? [['Note', esc_(d.note).replace(/\n/g, '<br>')]] : []), acc),
    cta: [{ label: 'Open clan in game', url: clanLink_(d.clanTag), primary: true }, { label: 'Watch live', url: d.live || site.youtube }, { label: 'Live bracket', url: site.url ? site.url + '#bracket' : '' }],
    footnote: 'Copy the clan tag above and search it in Clash of Clans if the button does not open the game.'
  }, site);
  var text = 'Hi ' + (d.ign || d.name || '') + ',\n\nTH' + th + ' clan details\nClan: ' + d.clanName + '\nClan tag: ' + d.clanTag + '\nMatch day: ' + (TH_DAY_[th] || 'TBA') + '\nTime: ' + (d.when || 'TBA') + (d.note ? '\nNote: ' + d.note : '') + '\n\nMJ GAMING';
  return { subject: 'TH' + th + ' clan details · MJ GAMING CoC Tournament', html: html, text: text };
}

function emailTicket_(t, site) {
  var html = mailShell_({
    preheader: 'We received your support ticket ' + t.id,
    kicker: 'SUPPORT', title: 'Ticket <span style="color:#ffc428">' + esc_(t.id) + '</span> received',
    intro: 'Hi ' + esc_(t.name) + ',<br>Thanks for reaching out. Our admins will reply to this email address as soon as possible.',
    body: rows_html_([['Ticket', esc_(t.id)], ['Topic', esc_(t.topic)], ['Your message', esc_(t.message).replace(/\n/g, '<br>')]]),
    cta: [{ label: 'Tournament website', url: site.url, primary: true }]
  }, site);
  return { subject: ticketSubject_(t), html: html, text: 'Hi ' + t.name + ',\n\nWe received your ticket ' + t.id + ' (' + t.topic + '). Our admins will reply soon.\n\nYour message:\n' + t.message + '\n\nMJ GAMING' };
}

function ticketSubject_(t) { return '[Ticket ' + t.id + '] ' + (t.topic || 'Support') + ' · MJ GAMING'; }

function emailReply_(t, reply, admin, site, history) {
  // history: earlier admin replies [{by, at, text}] (oldest first), shown below the new reply
  var earlier = (history || []).slice().reverse().map(function (h) {
    return '<div style="margin-top:10px;padding:10px 14px;background:#0d0f15;border-left:3px solid #3a3f52;font:14px/1.5 Arial,sans-serif;color:#b9bdcc">'
      + '<div style="font:700 11px Arial,sans-serif;letter-spacing:1px;color:#7d8399;margin-bottom:3px">' + esc_(h.by) + ' · MJ GAMING</div>' + esc_(h.text).replace(/\n/g, '<br>') + '</div>';
  }).join('');
  var html = mailShell_({
    preheader: reply.slice(0, 90),
    kicker: 'SUPPORT · TICKET ' + t.id, title: 'Reply to your <span style="color:#ffc428">ticket</span>',
    intro: 'Hi ' + esc_(t.name) + ',',
    body: '<div style="padding:16px 18px;background:#0d0f15;border-left:4px solid #ffc428;font:16px/1.6 Arial,sans-serif;color:#ffffff">' + esc_(reply).replace(/\n/g, '<br>') + '</div>'
      + '<div style="margin-top:8px;font:13px Arial,sans-serif;color:#7d8399">Replied by ' + esc_(admin) + ' · MJ GAMING admin team</div>'
      + '<div style="margin-top:22px;font:700 11px Arial,sans-serif;letter-spacing:2px;color:#7d8399">CONVERSATION · TICKET ' + esc_(t.id) + '</div>'
      + earlier
      + '<div style="margin-top:10px;padding:10px 14px;background:#0d0f15;border-left:3px solid #1ea5e6;font:14px/1.5 Arial,sans-serif;color:#b9bdcc">'
      + '<div style="font:700 11px Arial,sans-serif;letter-spacing:1px;color:#7d8399;margin-bottom:3px">YOU · ' + esc_(t.topic) + '</div>' + esc_(t.message).replace(/\n/g, '<br>') + '</div>',
    cta: [{ label: 'Tournament website', url: site.url, primary: true }],
    footnote: 'You can reply to this email, or raise a new ticket on the website.'
  }, site);
  var text = 'Hi ' + t.name + ',\n\n' + reply + '\n\nReplied by ' + admin + ' · MJ GAMING\n\n----- Ticket ' + t.id + ' -----\n'
    + (history || []).slice().reverse().map(function (h) { return h.by + ': ' + h.text; }).join('\n\n') + (history && history.length ? '\n\n' : '') + 'You (' + t.topic + '): ' + t.message;
  return { subject: 'Re: ' + ticketSubject_(t), html: html, text: text };
}

var ROUND_NAME_ = { R16: 'Round of 16', QF: 'Quarter-final', SF: 'Semi-final', F: 'Final' };
function hm12_(hm) { if (!hm) return 'TBA'; var h = +hm.slice(0, 2), m = hm.slice(3); return ((h % 12) || 12) + ':' + m + (h < 12 ? ' AM' : ' PM') + ' IST'; }

function emailCheckin_(d, link, site) {
  var th = String(d.th), acc = TH_COLOR_[th] || '#ffc428';
  var html = mailShell_({
    preheader: 'Check in now for the TH' + th + ' tournament',
    accent: acc, kicker: 'TH' + th + ' · CHECK-IN OPEN',
    title: 'Are you <span style="color:#ffc428">ready?</span>',
    intro: 'Hi ' + esc_(d.ign || d.name) + ',<br>Check-in for the <b style="color:' + acc + '">TH' + th + '</b> tournament is open. Tap the button below to confirm you will play. Players who do not check in may lose their spot.',
    body: rows_html_([['Match day', esc_(TH_DAY_[th] || 'TBA')], ['Player', esc_(d.ign)]], acc),
    cta: [{ label: 'Check in now', url: link, primary: true }],
    footnote: 'The button only works for you. Do not share this email.'
  }, site);
  return { subject: 'Check in now · TH' + th + ' · MJ GAMING CoC Tournament', html: html,
           text: 'Hi ' + (d.ign || d.name) + ',\n\nCheck-in for the TH' + th + ' tournament is open. Confirm here:\n' + link + '\n\nMJ GAMING' };
}

function emailReminder_(d, site) {
  var th = String(d.th), acc = TH_COLOR_[th] || '#ffc428', rn = ROUND_NAME_[d.round] || d.round;
  var pairs = [['Round', esc_(rn) + ' · Match ' + d.m], ['Opponent', esc_(d.opponent || 'TBD')], ['Time', esc_(hm12_(d.time))]];
  if (d.clan) pairs.push(['Clan', esc_(d.clan.name) + ' · <span style="color:#ffc428">' + esc_(d.clan.tag) + '</span>']);
  var html = mailShell_({
    preheader: rn + ' vs ' + (d.opponent || 'TBD') + ' at ' + hm12_(d.time),
    accent: acc, kicker: 'TH' + th + ' · MATCH REMINDER',
    title: 'Your match is <span style="color:#ffc428">coming up</span>',
    intro: 'Hi ' + esc_(d.ign) + ',<br>Get ready! Join the tournament clan and wait for the admin to say when to attack. If you are not ready <b style="color:#fff">2 minutes</b> after you are called to attack, your opponent wins by walkover.',
    body: rows_html_(pairs, acc),
    cta: [{ label: 'Live bracket', url: site.url ? site.url + '#bracket' : '', primary: true }, { label: 'Watch live', url: d.live || site.youtube }],
    footnote: 'Good luck! Follow the tournament rules and the challenges for your Town Hall.'
  }, site);
  return { subject: 'Reminder: ' + rn + ' at ' + hm12_(d.time) + ' · TH' + th + ' · MJ GAMING', html: html,
           text: 'Hi ' + d.ign + ',\n\nYour ' + rn + ' (match ' + d.m + ') vs ' + (d.opponent || 'TBD') + ' is at ' + hm12_(d.time) + '.' + (d.clan ? '\nClan: ' + d.clan.name + ' ' + d.clan.tag : '') + '\nBe in the clan on time. Not attacking within 2 minutes of being called = walkover.\n\nMJ GAMING' };
}

function emailPreInvite_(d, site) {
  // d: {th, ign, name, clanName, clanTag, when, note, live}
  var th = String(d.th), acc = TH_COLOR_[th] || '#ffc428';
  var pairs = [['Stage', 'Pre-knockout (qualifier)'], ['Town Hall', '<span style="color:' + acc + '">TH' + th + '</span>'], ['Date & time', esc_(d.when || 'TBA')]];
  if (d.note) pairs.push(['Note', esc_(d.note).replace(/\n/g, '<br>')]);
  var html = mailShell_({
    preheader: "You're invited to the TH" + th + ' pre-knockout. Clan: ' + d.clanName + ' ' + d.clanTag,
    accent: acc, kicker: 'TH' + th + ' · PRE-KNOCKOUT INVITATION',
    title: "You're <span style=\"color:#ffc428\">invited!</span>",
    intro: 'Hi ' + esc_(d.ign || d.name || 'player') + ',<br>So many players signed up for the <b style="color:' + acc + '">TH' + th + '</b> tournament that we are running a <b style="color:#fff">pre-knockout</b> to pick the final 16. You have been selected to play. Join the clan below on time.',
    body: '<div style="text-align:center;background:#0d0f15;border:1px solid #262a38;padding:22px 16px">'
      + '<div style="font:700 11px Arial,sans-serif;letter-spacing:3px;color:#7d8399">PRE-KNOCKOUT CLAN</div>'
      + '<div style="font:900 26px Arial,sans-serif;color:#ffffff;margin:4px 0 10px">' + esc_(d.clanName) + '</div>'
      + '<div style="display:inline-block;padding:10px 22px;background:#ffc428;color:#111;font:900 24px Arial,sans-serif;letter-spacing:2px">' + esc_(d.clanTag) + '</div></div>'
      + '<div style="height:14px"></div>' + rows_html_(pairs, acc)
      + steps_html_([
        ['Join the clan', 'Send a join request with your in-game name so the admins can accept you.'],
        ['Wait for the admin', 'Only attack when an admin tells you to. Attacks without permission may be voided.'],
        ['Make the final 16', 'The best performers qualify for the TH' + th + ' knockout bracket. Results are shared by email and on the website.']
      ])
      + '<div style="margin-top:18px;padding:14px 16px;background:#1a1410;border-left:4px solid #ffc428;font:14px/1.5 Arial,sans-serif;color:#e8d9b5">This invitation is only for you. Please do not share the clan details. If you do not attack within 2 minutes of being called, you may lose your spot.</div>',
    cta: [{ label: 'Open clan in game', url: clanLink_(d.clanTag), primary: true }, { label: 'Tournament rules', url: site.url ? site.url + '#rules' : '' }, { label: 'Watch live', url: d.live || site.youtube }],
    footnote: 'Copy the clan tag above and search it in Clash of Clans if the button does not open the game.'
  }, site);
  var text = 'Hi ' + (d.ign || d.name || '') + ",\n\nYou're invited to the TH" + th + ' pre-knockout!\nClan: ' + d.clanName + '\nClan tag: ' + d.clanTag + '\nDate & time: ' + (d.when || 'TBA') + (d.note ? '\nNote: ' + d.note : '') + '\n\nOnly attack when an admin tells you to. Please do not share these clan details.\n\nMJ GAMING';
  return { subject: 'Pre-knockout invite · TH' + th + ' · MJ GAMING CoC Tournament', html: html, text: text };
}


// ---------- result emails: not selected / knocked out ----------
const OUT_REASONS_ = { rushed: 'Not selected: base', preko: 'Not selected: pre-knockout', unavail: 'Not selected: unavailable', full: 'Not selected: spots full', ko: 'Knocked out', other: 'Not selected' };
const KO_ROUND_ = { R16: 'Round of 16', QF: 'quarter-finals', SF: 'semi-finals', F: 'Final' };
function lostRound_(th) {             // player tag -> round they were knocked out in
  const o = {};
  matAll_().forEach(m => {
    if (m.th !== th || !m.winner || m.note === 'Bye') return;
    const l = m.winner == 1 ? m.p2 : m.p1;
    if (l && l.tag) o[String(l.tag).toUpperCase()] = m.round;
  });
  return o;
}
function emailOut_(d, site) {
  // d: {th, name, ign, reason, round, note}
  var th = String(d.th), acc = TH_COLOR_[th] || '#ffc428', who = esc_(d.ign || d.name || 'player'), ko = d.reason === 'ko';
  var rn = KO_ROUND_[d.round] || '';
  var why = {
    rushed: ['Base not eligible', 'After checking every TH' + th + ' base, yours looked rushed for this Town Hall (defenses, heroes or walls well below the TH' + th + ' level). To keep every match fair, the final 16 spots went to fully developed bases.'],
    preko: ['Pre-knockout result', 'You played the pre-knockout stage, but did not finish in the top spots this time, so you missed the final 16. It was close, and we hope you enjoyed the battles.'],
    unavail: ['Not available', 'We could not reach you or you were not available at the required time, so your spot had to go to another player.'],
    full: ['All 16 spots filled', 'More players registered for TH' + th + ' than the 16 spots available. You were not picked for the final 16 this time.'],
    other: ['Registration update', 'You were not selected for the TH' + th + ' final 16 this time.'],
    ko: ['Knocked out' + (rn ? ' in the ' + rn : ''), 'You fought hard' + (rn ? ' and reached the ' + rn : '') + ', but your run in the TH' + th + ' tournament ends here. GG! Every attack you made was part of the show.']
  }[d.reason] || ['Registration update', ''];
  var html = mailShell_({
    preheader: ko ? 'Thank you for playing in the TH' + th + ' tournament. GG!' : 'TH' + th + ' final 16 update · thank you for registering',
    accent: acc, kicker: 'TH' + th + (ko ? ' · THANK YOU FOR PLAYING' : ' · REGISTRATION UPDATE'),
    title: ko ? 'GG, <span style="color:#ffc428">' + who + '</span>!' : 'Thank you,<br><span style="color:#ffc428">' + who + '</span>',
    intro: 'Hi ' + esc_(d.name || d.ign || '') + ',<br>' + (ko ? 'Thank you for playing in the <b style="color:#fff">MJ GAMING Anniversary Clash of Clans Tournament</b>.'
      : 'Thank you for registering for the <b style="color:#fff">MJ GAMING Anniversary Clash of Clans Tournament</b>. We are sorry, but you could not be selected for the <b style="color:' + acc + '">TH' + th + '</b> final 16.'),
    body: '<div style="background:#0d0f15;border:1px solid #262a38;border-left:4px solid ' + acc + ';padding:16px 18px">'
      + '<div style="font:700 11px Arial,sans-serif;letter-spacing:3px;color:#7d8399;text-transform:uppercase">' + (ko ? 'RESULT' : 'REASON') + '</div>'
      + '<div style="font:900 20px Arial,sans-serif;color:#ffffff;margin:4px 0 8px">' + esc_(why[0]) + '</div>'
      + '<div style="font:15px/1.6 Arial,sans-serif;color:#d6d9e4">' + esc_(why[1]) + '</div></div>'
      + (d.note ? '<div style="margin-top:14px;padding:14px 16px;background:#1a1410;border-left:4px solid #ffc428;font:14px/1.6 Arial,sans-serif;color:#e8d9b5"><b style="color:#ffc428">Message from the admins</b><br>' + esc_(d.note).replace(/\n/g, '<br>') + '</div>' : '')
      + '<div style="margin-top:16px;font:15px/1.6 Arial,sans-serif;color:#d6d9e4">' + (ko ? 'Stay with us for the rest of the tournament and cheer for the remaining players. We would love to see you again in the next MJ GAMING tournament.'
        : 'Keep upgrading and keep attacking. We would love to see you in the next MJ GAMING tournament, and you can still watch every match live on the channel.') + '</div>',
    cta: [{ label: 'Watch live', url: links_()[th] || site.youtube, primary: true }, { label: 'Live bracket', url: site.url ? site.url + '#bracket' : '' }, { label: 'Subscribe', url: site.youtube }],
    footnote: 'Questions? Use the Support form on the tournament website.'
  }, site);
  var text = 'Hi ' + (d.name || d.ign || '') + ',\n\n' + (ko ? 'Thank you for playing in the MJ GAMING Anniversary Clash of Clans Tournament (TH' + th + ').' : 'Thank you for registering for the MJ GAMING Anniversary Clash of Clans Tournament. We are sorry, but you could not be selected for the TH' + th + ' final 16.')
    + '\n\n' + why[0] + ': ' + why[1] + (d.note ? '\n\nMessage from the admins: ' + d.note : '') + '\n\nWatch live: ' + (links_()[th] || site.youtube) + '\n\nMJ GAMING';
  return { subject: (ko ? 'GG! Thank you for playing · TH' : 'TH') + th + (ko ? '' : ' final 16 update') + ' · MJ GAMING CoC Tournament', html: html, text: text };
}
