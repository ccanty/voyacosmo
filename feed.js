/* Layers the Sheet's book edits and confirmed picks on top of books.js (BOOKS_RAW).
   Runs before each page draws. Uses the last copy it saved so pages never wait on the network,
   then fetches a fresh copy. If anything changed, a page that defines window.VC_ONFEED redraws in
   place; other pages reload once. Does nothing if config.js has no URL. */
(function () {
  const KEY = "vc_feed", slug = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  window.VC_SLUG = slug;
  window.VC_FEED = null;
  function apply(feed) {
    if (!feed || !Array.isArray(feed.books)) return;
    const edits = {}, hidden = new Set();
    feed.books.forEach(r => { if (r.hidden) hidden.add(r.key); else edits[r.key] = r; });
    for (let i = BOOKS_RAW.length - 1; i >= 0; i--) {
      const k = slug(BOOKS_RAW[i].title);
      if (hidden.has(k)) { BOOKS_RAW.splice(i, 1); continue; }
      BOOKS_RAW[i]._key = k;
      if (edits[k]) {
        const r = edits[k], o = BOOKS_RAW[i];
        BOOKS_RAW[i] = Object.assign({}, o, { title: r.title, author: r.author, country: r.country, date: r.date || "", blurb: r.blurb, event: r.event, spark: r.spark });
        if (r.isbn && r.isbn !== o.isbn) { BOOKS_RAW[i].isbn = r.isbn; delete BOOKS_RAW[i].coverId; delete BOOKS_RAW[i].cover; }
        BOOKS_RAW[i]._key = k; BOOKS_RAW[i].edited = true;
        delete edits[k];
      }
    }
    Object.keys(edits).forEach(k => { const r = edits[k]; BOOKS_RAW.push({ title: r.title, author: r.author, country: r.country, isbn: r.isbn, date: r.date || "", blurb: r.blurb, event: r.event, spark: r.spark, colors: ["#262b66", "#ded6c6"], fromSheet: true, _key: k }); });
    const have = new Set();
    BOOKS_RAW.filter(b => b.date).forEach(b => {   // every month a book covers, endDate included
      const [y, m] = b.date.slice(0, 7).split("-").map(Number), end = (b.endDate || b.date).slice(0, 7);
      for (let i = 0; i < 36; i++) { const k = `${y + Math.floor((m - 1 + i) / 12)}-${String((m - 1 + i) % 12 + 1).padStart(2, "0")}`; if (k > end && i) break; have.add(k); }
    });
    (feed.picks || []).forEach(p => {
      if (!p.month || have.has(p.month)) return;
      BOOKS_RAW.push({ title: p.title, author: p.author, country: p.country, isbn: p.isbn || "", date: p.month + "-15", blurb: "", spark: p.spark,
        event: [p.activity, p.location ? `(${p.location})` : ""].filter(Boolean).join(" "), colors: ["#262b66", "#ded6c6"], confirmed: true });
      have.add(p.month);
    });
    window.VC_FEED = feed;
  }
  /* books.js as written, so a fresh feed is applied to the original list, not on top of the old feed */
  const ORIGINAL = BOOKS_RAW.map(b => Object.assign({}, b));
  let cached = null;
  try { cached = localStorage.getItem(KEY); apply(JSON.parse(cached)); } catch (e) {}
  if (typeof PASSPORT_ENDPOINT === "undefined" || !PASSPORT_ENDPOINT || /^demo/.test(new URLSearchParams(location.search).get("id") || "")) return;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
  fetch(PASSPORT_ENDPOINT + "?action=feed", { signal: ctl.signal }).then(r => r.json()).then(j => {
    clearTimeout(t);
    if (!j || !j.ok) return;
    const fresh = JSON.stringify({ ok: true, books: j.books, picks: j.picks });
    if (fresh === cached) return;
    try { localStorage.setItem(KEY, fresh); } catch (e) { return; }
    BOOKS_RAW.length = 0;
    ORIGINAL.forEach(b => BOOKS_RAW.push(Object.assign({}, b)));
    apply(JSON.parse(fresh));
    const redraw = () => { if (typeof window.VC_ONFEED === "function") { try { window.VC_ONFEED(); return; } catch (e) {} } location.reload(); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", redraw); else redraw();
  }).catch(() => {});
  window.VC_REFRESH = () => { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
})();
