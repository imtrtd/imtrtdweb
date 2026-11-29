/* Swipe between the main tabs (Home, Work, Apps, Palette, Practice, Contact) on touch screens:
   swipe left = next tab, swipe right = previous. Only a quick, clearly horizontal swipe counts, and
   never one that starts on something that handles its own touch (a horizontal scroller, a canvas,
   a form field, a slider) or carries [data-no-swipe]. The order comes from the header nav. */
(function () {
  // the slide applies to the swipe that set it only; plain links keep the cross-fade
  function clear() { delete document.documentElement.dataset.swipe; }
  setTimeout(clear, 700);
  addEventListener("pageshow", function (e) { if (e.persisted) clear(); });
  if (!matchMedia("(pointer: coarse)").matches) return;
  var links = Array.prototype.slice.call(document.querySelectorAll('nav[aria-label="Main"] a[href^="/"]'));
  var tabs = links.map(function (a) { return a.getAttribute("href"); });
  if (tabs.length < 2) return;

  var path = location.pathname.replace(/\/$/, "") || "/";
  var here = tabs.indexOf(path);
  if (here < 0 && path.indexOf("/work/") === 0) here = tabs.indexOf("/selected");
  if (here < 0) return;

  // fetch the neighbouring tabs in the background, so a swipe does not wait for the network:
  // prerender where speculation rules exist (Chrome), a plain prefetch link elsewhere
  var near = [tabs[here - 1], tabs[here + 1]].filter(Boolean);
  if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
    var sr = document.createElement("script");
    sr.type = "speculationrules";
    sr.textContent = JSON.stringify({ prerender: [{ source: "list", urls: near }] });
    document.head.appendChild(sr);
  } else {
    near.forEach(function (u) {
      var l = document.createElement("link");
      l.rel = "prefetch";
      l.href = u;
      document.head.appendChild(l);
    });
  }
  // back from the bfcache after a swipe: put the page back where it was
  addEventListener("pageshow", function (e) {
    var m = document.getElementById("main");
    if (e.persisted && m) { m.style.transform = ""; m.style.opacity = ""; }
  });

  var MIN_DX = 70, MAX_MS = 700;
  var x0 = 0, y0 = 0, t0 = 0, armed = false;

  function blocked(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.hasAttribute("data-no-swipe")) return true;
      var tag = el.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "CANVAS" || tag === "IFRAME" || el.isContentEditable) return true;
      if (el.scrollWidth > el.clientWidth + 2) {
        var ox = getComputedStyle(el).overflowX;
        if (ox === "auto" || ox === "scroll") return true;
      }
    }
    return false;
  }

  addEventListener("touchstart", function (e) {
    armed = e.touches.length === 1 && !blocked(e.target);
    if (!armed) return;
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
    t0 = Date.now();
  }, { passive: true });

  addEventListener("touchend", function (e) {
    if (!armed) return;
    armed = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - x0, dy = t.clientY - y0;
    if (Date.now() - t0 > MAX_MS || Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (String(getSelection && getSelection())) return;
    var next = here + (dx < 0 ? 1 : -1);
    if (next < 0 || next >= tabs.length) return;
    document.documentElement.dataset.swipe = dx < 0 ? "next" : "prev";
    try { sessionStorage.setItem("imtrtd-swipe", dx < 0 ? "next" : "prev"); } catch (err) {}
    // answer the finger at once, before the next page has arrived
    var main = document.getElementById("main");
    if (main && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      main.style.transition = "transform .25s cubic-bezier(.16,1,.3,1), opacity .25s";
      main.style.transform = "translateX(" + (dx < 0 ? -12 : 12) + "%)";
      main.style.opacity = ".35";
    }
    location.href = tabs[next];
  }, { passive: true });
})();
