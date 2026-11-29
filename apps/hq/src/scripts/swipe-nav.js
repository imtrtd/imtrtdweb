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

  var MIN_DX = 70, FLICK = 0.45; // px, px/ms
  var main = document.getElementById("main");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var x0 = 0, y0 = 0, t0 = 0, dx = 0, armed = false, lock = ""; // lock: "" | "x" | "y"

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
  function place(x, ease) {
    if (!main || calm) return;
    main.style.transition = ease ? "transform .32s cubic-bezier(.16,1,.3,1), opacity .32s" : "none";
    main.style.transform = x ? "translate3d(" + x + "px,0,0)" : "";
    main.style.opacity = x ? String(Math.max(0.3, 1 - Math.abs(x) / innerWidth)) : "";
  }

  addEventListener("touchstart", function (e) {
    armed = e.touches.length === 1 && !blocked(e.target);
    lock = "";
    dx = 0;
    if (!armed) return;
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
    t0 = Date.now();
  }, { passive: true });

  // the page follows the finger once the gesture is clearly sideways; past the first or last tab it resists
  addEventListener("touchmove", function (e) {
    if (!armed) return;
    var x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!lock && (Math.abs(x) > 10 || Math.abs(y) > 10)) lock = Math.abs(x) > Math.abs(y) * 1.5 ? "x" : "y";
    if (lock !== "x") return;
    dx = x;
    var edge = (dx < 0 && here === tabs.length - 1) || (dx > 0 && here === 0);
    place(dx * (edge ? 0.15 : 0.6));
  }, { passive: true });

  function settle() { place(0, true); }
  addEventListener("touchcancel", function () { if (armed && lock === "x") settle(); armed = false; }, { passive: true });

  addEventListener("touchend", function (e) {
    if (!armed) return;
    armed = false;
    if (lock !== "x") return;
    var t = e.changedTouches[0];
    dx = t.clientX - x0;
    var speed = Math.abs(dx) / Math.max(1, Date.now() - t0);
    var next = here + (dx < 0 ? 1 : -1);
    if ((Math.abs(dx) < MIN_DX && speed < FLICK) || next < 0 || next >= tabs.length || String(getSelection && getSelection())) {
      settle();
      return;
    }
    document.documentElement.dataset.swipe = dx < 0 ? "next" : "prev";
    try { sessionStorage.setItem("imtrtd-swipe", dx < 0 ? "next" : "prev"); } catch (err) {}
    // finish the slide in the direction of the finger, then go
    place((dx < 0 ? -1 : 1) * innerWidth * 0.35, true);
    location.href = tabs[next];
  }, { passive: true });
})();
