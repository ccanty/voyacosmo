/* Voyacosmo Book Club passports.
   Paste this into the Apps Script editor of the "Voyacosmo Passports" Google Sheet
   (Extensions > Apps Script), run setup() once, then deploy as a Web app. */

const SITE = "https://voyacosmo.com/passport.html";
const MAX_FAILS = 5;          // wrong code words allowed per member per 10 minutes

/* Run once: creates the three tabs. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  [["Members", ["id", "name", "link"]],
   ["Stamps", ["id", "month", "stamped at", "by"]],
   ["Codes", ["month", "code word"]]].forEach(([name, head]) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(head);
    sh.getRange(1, 1, 1, head.length).setFontWeight("bold");
  });
  ss.getSheetByName("Members").getRange("A:A").setNumberFormat("@");
  ss.getSheetByName("Stamps").getRange("B:B").setNumberFormat("@");   // keep 2026-12 as text, not a date
  ss.getSheetByName("Codes").getRange("A:A").setNumberFormat("@");
}

/* Type a name in Members column B and the id and link fill in by themselves. */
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

function doGet(e) {
  const p = (e && e.parameter) || {};
  const id = String(p.id || "").trim();
  let out;
  try {
    out = p.action === "stamp" ? stamp(id, String(p.month || "").trim(), String(p.code || "")) : passport(id);
  } catch (err) {
    out = { ok: false, error: "server" };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

const sheet = n => SpreadsheetApp.getActive().getSheetByName(n);
const monthStr = v => v instanceof Date
  ? Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM")
  : String(v).trim().slice(0, 7);

function findMember(id) {
  if (!id) return null;
  const rows = sheet("Members").getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim() === id) return { name: String(rows[i][1]).trim() };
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
  return { ok: true, name: m.name, stamps: stampsFor(id) };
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
  return { ok: true, name: m.name, stamps: stampsFor(id) };
}
