/* Voyacosmo Book Club member app backend.
   Paste into the Apps Script editor of the "Voyacosmo Passports" Google Sheet
   (Extensions > Apps Script), run setup() once, then deploy as a Web app
   (execute as you, access: Anyone). */

const SITE = "https://voyacosmo.com/passport.html";
const MAX_FAILS = 5;          // wrong code words allowed per member per 10 minutes
const MAX_PITCHES = 20;       // pitches allowed per member per 6 hours

/* Run once (safe to run again): creates the tabs and headers. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  [["Members", ["id", "name", "link", "role"]],
   ["Stamps", ["id", "month", "stamped at", "by"]],
   ["Codes", ["month", "code word"]],
   ["Books", ["key", "title", "author", "country", "isbn", "date", "blurb", "event", "spark", "hidden"]],
   ["Pitches", ["pitch id", "member id", "member", "pitched at", "book", "author", "country", "activity", "location", "spark", "status", "month", "isbn"]]
  ].forEach(([name, head]) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight("bold");
  });
  ss.getSheetByName("Members").getRange("A:A").setNumberFormat("@");
  ss.getSheetByName("Stamps").getRange("B:B").setNumberFormat("@");   // keep 2026-12 as text, not a date
  ss.getSheetByName("Codes").getRange("A:A").setNumberFormat("@");
  ss.getSheetByName("Books").getRange("A:A").setNumberFormat("@");
  ss.getSheetByName("Books").getRange("E:F").setNumberFormat("@");     // isbn and date stay text
  ss.getSheetByName("Pitches").getRange("L:L").setNumberFormat("@");   // confirmed month, kept as text
}

/* Type a name in Members column B and the id and link fill in by themselves.
   Type "organizer" in column D to give someone access to the Pitches tab in the app. */
function onEdit(e) {
  const sh = e.range.getSheet();
  if (sh.getName() !== "Members") return;
  for (let r = Math.max(2, e.range.getRow()); r <= e.range.getLastRow(); r++) {
    const name = String(sh.getRange(r, 2).getValue()).trim();
    if (!name || String(sh.getRange(r, 1).getValue()).trim()) continue;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 16) || "member";
    const id = slug + "-" + Utilities.getUuid().replace(/-/g, "").slice(0, 8);
    sh.getRange(r, 1).setValue(id);
    sh.getRange(r, 3).setValue(SITE + "?id=" + id);
  }
}

const json = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function doGet(e) {
  const p = (e && e.parameter) || {};
  const id = String(p.id || "").trim();
  let out;
  try {
    if (p.action === "stamp") out = stamp(id, String(p.month || "").trim(), String(p.code || ""));
    else if (p.action === "pitches") out = listPitches(id);
    else if (p.action === "confirmed") out = confirmedList();              // public: confirmed picks only
    else if (p.action === "feed") out = feed();                            // public: book edits + confirmed picks
    else if (p.action === "removebook") out = removeBook(id, String(p.key || ""));
    else if (p.action === "unconfirm") out = unconfirm(id, String(p.pid || ""));
    else if (p.action === "decide") out = decide(id, String(p.pid || ""), String(p.status || ""));
    else out = passport(id);
  } catch (err) {
    out = { ok: false, error: "server" };
  }
  return json(out);
}

function doPost(e) {
  let out;
  try {
    const b = JSON.parse(e.postData.contents);
    const id = String(b.id || "").trim();
    if (b.action === "pitch") out = addPitch(id, b);
    else if (b.action === "savepitch") out = savePitch(id, b);
    else if (b.action === "savebook") out = saveBook(id, b);
    else out = { ok: false, error: "server" };
  } catch (err) {
    out = { ok: false, error: "server" };
  }
  return json(out);
}

const sheet = n => SpreadsheetApp.getActive().getSheetByName(n);
const monthStr = v => v instanceof Date
  ? Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM")
  : String(v).trim().slice(0, 7);

function findMember(id) {
  if (!id) return null;
  const rows = sheet("Members").getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === id) {
      return { name: String(rows[i][1]).trim(), role: String(rows[i][3] || "").trim().toLowerCase() === "organizer" ? "organizer" : "member" };
    }
  }
  return null;
}
function stampsFor(id) {
  const rows = sheet("Stamps").getDataRange().getValues(), out = [];
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() !== id) continue;
    const m = monthStr(rows[i][1]);
    if (m && out.indexOf(m) < 0) out.push(m);
  }
  return out.sort();
}
function codeFor(month) {
  const rows = sheet("Codes").getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (monthStr(rows[i][0]) === month) return String(rows[i][1]);
  }
  return "";
}

function passport(id) {
  const m = findMember(id);
  if (!m) return { ok: false, error: "notfound" };
  return { ok: true, name: m.name, role: m.role, stamps: stampsFor(id) };
}

function stamp(id, month, code) {
  const m = findMember(id);
  if (!m) return { ok: false, error: "notfound" };
  if (!/^\d{4}-\d{2}$/.test(month)) return { ok: false, error: "month" };
  if (month > Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM")) return { ok: false, error: "future" };

  const cache = CacheService.getScriptCache(), key = "fails:" + id;
  if (Number(cache.get(key) || 0) >= MAX_FAILS) return { ok: false, error: "locked" };

  const norm = s => String(s).trim().toLowerCase().replace(/\s+/g, " ");
  const want = codeFor(month);
  if (!want || norm(code) !== norm(want)) {
    cache.put(key, String(Number(cache.get(key) || 0) + 1), 600);
    return { ok: false, error: "code" };
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (stampsFor(id).indexOf(month) < 0) sheet("Stamps").appendRow([id, month, new Date(), "self"]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, name: m.name, role: m.role, stamps: stampsFor(id) };
}

/* Any member can pitch. At least a book or an activity is required. */
function addPitch(id, b) {
  const m = findMember(id);
  if (!m) return { ok: false, error: "notfound" };
  const clip = (v, n) => String(v || "").trim().slice(0, n);
  const title = clip(b.title, 200), activity = clip(b.activity, 1500);
  if (!title && !activity) return { ok: false, error: "empty" };

  const cache = CacheService.getScriptCache(), key = "pitches:" + id;
  const n = Number(cache.get(key) || 0);
  if (n >= MAX_PITCHES) return { ok: false, error: "locked" };
  cache.put(key, String(n + 1), 21600);

  const pid = Utilities.getUuid().replace(/-/g, "").slice(0, 10);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet("Pitches").appendRow([pid, id, m.name, new Date(), title, clip(b.author, 200), clip(b.country, 100),
      activity, clip(b.location, 300), clip(b.spark, 1500), "open", "", clip(b.isbn, 20)]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

const statusOf = v => { const s = String(v).toLowerCase(); return s === "decided" || s === "confirmed" ? s : "open"; };

/* Organizers only. */
function listPitches(id) {
  const m = findMember(id);
  if (!m || m.role !== "organizer") return { ok: false, error: "notfound" };
  const rows = sheet("Pitches").getDataRange().getValues(), out = [];
  for (let i = rows.length - 1; i >= 1; i--) {
    const r = rows[i];
    if (!r[0]) continue;
    out.push({
      pid: String(r[0]), name: String(r[2]), at: r[3] instanceof Date ? r[3].toISOString() : "",
      title: String(r[4]), author: String(r[5]), country: String(r[6]), activity: String(r[7]),
      location: String(r[8]), spark: String(r[9]), status: statusOf(r[10]), month: r[11] ? monthStr(r[11]) : "", isbn: String(r[12] || "")
    });
  }
  return { ok: true, pitches: out };
}
function decide(id, pid, status) {
  const m = findMember(id);
  if (!m || m.role !== "organizer") return { ok: false, error: "notfound" };
  if (status !== "open" && status !== "decided") return { ok: false, error: "server" };
  const sh = sheet("Pitches"), rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === pid) { sh.getRange(i + 1, 11).setValue(status); return { ok: true }; }
  }
  return { ok: false, error: "notfound" };
}

/* Organizers only: fix up a pitch (for example add the missing activity) and optionally
   confirm it for a month. A confirmed pitch needs both a book and an activity. */
function savePitch(id, b) {
  const m = findMember(id);
  if (!m || m.role !== "organizer") return { ok: false, error: "notfound" };
  const clip = (v, n) => String(v || "").trim().slice(0, n);
  const title = clip(b.title, 200), activity = clip(b.activity, 1500);
  const month = String(b.month || "").trim();
  const confirmIt = b.confirm === true;

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet("Pitches"), rows = sh.getDataRange().getValues();
    let row = -1;
    for (let i = 1; i < rows.length; i++) if (String(rows[i][0]) === String(b.pid)) { row = i; break; }
    if (row < 0) return { ok: false, error: "notfound" };

    if (confirmIt) {
      if (!title || !activity) return { ok: false, error: "incomplete" };
      if (!/^\d{4}-\d{2}$/.test(month)) return { ok: false, error: "month" };
      if (month < Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM")) return { ok: false, error: "past" };
      for (let i = 1; i < rows.length; i++) {
        if (i !== row && statusOf(rows[i][10]) === "confirmed" && monthStr(rows[i][11]) === month) {
          if (b.replace !== true) return { ok: false, error: "taken", title: String(rows[i][4] || rows[i][7]) };
          sh.getRange(i + 1, 11, 1, 2).setValues([["open", ""]]);   // bump the old pick back to open
        }
      }
    }
    sh.getRange(row + 1, 5, 1, 6).setValues([[title, clip(b.author, 200), clip(b.country, 100), activity, clip(b.location, 300), clip(b.spark, 1500)]]);
    if (b.isbn !== undefined) sh.getRange(row + 1, 13).setValue(clip(b.isbn, 20));
    if (confirmIt) sh.getRange(row + 1, 11, 1, 2).setValues([["confirmed", month]]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function unconfirm(id, pid) {
  const m = findMember(id);
  if (!m || m.role !== "organizer") return { ok: false, error: "notfound" };
  const sh = sheet("Pitches"), rows = sh.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === pid) { sh.getRange(i + 1, 11, 1, 2).setValues([["open", ""]]); return { ok: true }; }
  }
  return { ok: false, error: "notfound" };
}

/* Public: the confirmed picks, so the site and the member app can show what's coming up.
   No member names or ids are included. */
function confirmedList() {
  const rows = sheet("Pitches").getDataRange().getValues(), out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (statusOf(r[10]) !== "confirmed" || !r[11]) continue;
    out.push({ month: monthStr(r[11]), title: String(r[4]), author: String(r[5]), country: String(r[6]),
      activity: String(r[7]), location: String(r[8]), spark: String(r[9]), isbn: String(r[12] || "") });
  }
  out.sort((a, b) => a.month.localeCompare(b.month));
  return { ok: true, picks: out };
}

/* ---- Book list edits (organizers). The Books tab layers on top of books.js:
   a row with the same key as a books.js title replaces it, a row marked hidden removes it,
   any other row is an extra book. Removing a row undoes that edit. ---- */
const bookKey = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");

function booksList() {
  const rows = sheet("Books").getDataRange().getValues(), out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!String(r[0]).trim()) continue;
    const d = String(r[5] instanceof Date ? Utilities.formatDate(r[5], Session.getScriptTimeZone(), "yyyy-MM-dd") : r[5]).trim();
    out.push({ key: String(r[0]).trim(), title: String(r[1]), author: String(r[2]), country: String(r[3]), isbn: String(r[4] || ""),
      date: d, blurb: String(r[6]), event: String(r[7]), spark: String(r[8]), hidden: String(r[9]).trim().toLowerCase() === "yes" });
  }
  return out;
}
/* Public: no names or ids. */
function feed() {
  return { ok: true, books: booksList(), picks: confirmedList().picks };
}
function saveBook(id, b) {
  const m = findMember(id);
  if (!m || m.role !== "organizer") return { ok: false, error: "notfound" };
  const clip = (v, n) => String(v || "").trim().slice(0, n);
  const title = clip(b.title, 200), country = clip(b.country, 100);
  if (!title || !country) return { ok: false, error: "empty" };
  let date = clip(b.date, 10);
  if (date && !/^\d{4}-\d{2}(-\d{2})?$/.test(date)) return { ok: false, error: "month" };
  if (date.length === 7) date += "-15";
  const key = clip(b.key, 200) || bookKey(title);
  const row = [key, title, clip(b.author, 200), country, clip(b.isbn, 20).replace(/[^0-9Xx]/g, ""), date,
    clip(b.blurb, 1500), clip(b.event, 500), clip(b.spark, 1500), b.hidden === true ? "yes" : ""];
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet("Books"), rows = sh.getDataRange().getValues();
    let at = -1;
    for (let i = 1; i < rows.length; i++) if (String(rows[i][0]).trim() === key) { at = i + 1; break; }
    if (at < 0) at = sh.getLastRow() + 1;
    sh.getRange(at, 1, 1, row.length).setValues([row]);
  } finally { lock.releaseLock(); }
  return { ok: true, key: key };
}
/* Delete an edit: reverts a books.js book to its original, restores a hidden one, or deletes an extra book. */
function removeBook(id, key) {
  const m = findMember(id);
  if (!m || m.role !== "organizer") return { ok: false, error: "notfound" };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet("Books"), rows = sh.getDataRange().getValues();
    for (let i = rows.length - 1; i >= 1; i--) if (String(rows[i][0]).trim() === key) sh.deleteRow(i + 1);
  } finally { lock.releaseLock(); }
  return { ok: true };
}
