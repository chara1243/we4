/* ==========================================================================
   CHARAN BHATTARAI — PERSONAL WEBSITE
   js/main.js
   --------------------------------------------------------------------------
   All the site's JavaScript lives here, in numbered sections. You do NOT
   need to edit this file to change your text or photos — it only powers
   the interactive behaviour.

   Table of contents:
   1.  Small helpers
   2.  Theme toggle (light / dark mode, remembered between visits)
   3.  Mobile menu overlay (with keyboard focus trapping)
   4.  Custom cursor with labels ("View", "Drag", "Read" ...)
   5.  Page transitions (soft fade between pages)
   6.  Scroll reveal animations
   7.  GSAP extras (hero word stagger + image parallax)
   8.  Lenis smooth scrolling
   9.  Drag-to-scroll gallery
   10. Study-sites map (Leaflet — used on fieldwork.html)
   11. Small niceties (year in footer, current nav link)
   ========================================================================== */

/* ==========================================================================
   1. SMALL HELPERS
   ========================================================================== */
// "Do the visitor prefer less motion?" (their system accessibility setting)
const prefersReducedMotion =
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Short helper: find ONE element.  $el(".nav") is like document.querySelector
const $el  = (sel, ctx = document) => ctx.querySelector(sel);
// Short helper: find MANY elements, returned as a real array.
const $all = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

/* ==========================================================================
   2. THEME TOGGLE (light / dark mode)
      - The chosen theme is saved in localStorage, so it survives refreshes.
      - We announce the change with a custom event so the map (section 10)
        can switch its tile style too.
   ========================================================================== */
(function initTheme() {
  const root = document.documentElement; // <html>
  const btn  = $el(".theme-toggle");
  if (!btn) return;

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    // The little sun / moon icon on the button
    btn.textContent = theme === "dark" ? "☀" : "☾";
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  }

  // Restore the saved theme (or follow the visitor's system preference)
  const saved = localStorage.getItem("theme");
  apply(saved || "light");

  btn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    apply(next);
  });
})();

/* ==========================================================================
   3. MOBILE MENU OVERLAY
      Opens the full-screen menu, keeps keyboard focus inside it while open
      (accessibility), and closes on Escape / link click / X button.
   ========================================================================== */
(function initMenu() {
  const btn    = $el(".menu-btn");
  const overlay = $el(".menu-overlay");
  if (!btn || !overlay) return;

  const links = $all("a, button", overlay);

  function open() {
    overlay.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden"; // stop page scroll behind menu
    if (links[0]) links[0].focus();          // move keyboard focus in
  }
  function close() {
    overlay.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    btn.focus();                             // return focus to the button
  }

  btn.addEventListener("click", () => {
    overlay.classList.contains("is-open") ? close() : open();
  });

  // Close when a menu link is clicked
  links.forEach((l) => l.addEventListener("click", close));

  // Escape closes, focus stays trapped while the overlay is open
  document.addEventListener("keydown", (e) => {
    if (!overlay.classList.contains("is-open")) return;
    if (e.key === "Escape") { close(); return; }
    if (e.key === "Tab") {
      // Find first/last focusable elements and cycle between them
      const first = links[0];
      const last  = links[links.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();

/* ==========================================================================
   4. CUSTOM CURSOR
      A coral dot follows the mouse. When you hover over an element that has
      a data-cursor attribute (e.g. data-cursor="View"), a pill label with
      that word replaces the dot — the Fine Acts touch.
      Only enabled on devices with a real mouse (not touch screens).
   ========================================================================== */
(function initCursor() {
  if (prefersReducedMotion) return;
  if (!window.matchMedia("(pointer: fine)").matches) return;

  const cursor = $el(".cursor");
  if (!cursor) return;

  document.body.classList.add("cursor-on");
  const label = $el(".cursor-label", cursor);

  // The dot smoothly follows the mouse (a little "lag" feels premium)
  let mouseX = -100, mouseY = -100, dotX = -100, dotY = -100;
  document.addEventListener("mousemove", (e) => { mouseX = e.clientX; mouseY = e.clientY; });

  (function loop() {
    dotX += (mouseX - dotX) * 0.2;
    dotY += (mouseY - dotY) * 0.2;
    cursor.style.transform = `translate(${dotX}px, ${dotY}px) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  })();

  // Swap the label depending on what is being hovered.
  // data-cursor="View" → shows "View", data-cursor="" → just the dot.
  document.addEventListener("mouseover", (e) => {
    const target = e.target.closest("[data-cursor]");
    if (target && target.getAttribute("data-cursor")) {
      label.textContent = target.getAttribute("data-cursor");
      cursor.classList.add("has-label");
    } else {
      cursor.classList.remove("has-label");
    }
  });

  // Hide the cursor when the mouse leaves the browser window
  document.addEventListener("mouseleave", () => { cursor.style.opacity = "0"; });
  document.addEventListener("mouseenter", () => { cursor.style.opacity = "1"; });
})();

/* ==========================================================================
   5. PAGE TRANSITIONS — a quick fade when navigating between pages
   ========================================================================== */
(function initPageTransitions() {
  if (prefersReducedMotion) return;

  // Fade the page in on arrival
  document.body.classList.add("page-enter");

  // Fade out before leaving when an internal link is clicked
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") ||
        href.startsWith("tel:") || link.target === "_blank") return;
    if (href.includes("://")) return; // external links open normally

    e.preventDefault();
    document.body.classList.remove("page-enter");
    document.body.classList.add("page-leave");
    setTimeout(() => { window.location.href = href; }, 250);
  });
})();

/* ==========================================================================
   6. SCROLL REVEALS
      Every element with class="reveal" slides up once it scrolls into view.
      Elements with class="reveal-img" make their image scale into place.
      Add style="--d:.1s" for a small delay, e.g. to stagger cards.
   ========================================================================== */
(function initReveals() {
  const items = $all(".reveal, .reveal-img");
  if (!items.length) return;

  if (!("IntersectionObserver" in window)) {
    // Very old browser: just show everything
    items.forEach((i) => i.classList.add("is-visible"));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      io.unobserve(entry.target); // animate only once
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  items.forEach((item) => {
    const delay = item.style.getPropertyValue("--d");
    if (delay) item.style.transitionDelay = delay;
    io.observe(item);
  });
})();

/* ==========================================================================
   7. GSAP EXTRAS (only run if the GSAP library loaded from its CDN)
      - Hero headline: words float in one by one
      - Hero image: subtle parallax while you scroll
      GSAP is a progressive enhancement: without it the site still works.
   ========================================================================== */
(function initGsap() {
  if (prefersReducedMotion || typeof window.gsap === "undefined") return;
  const gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  // 7a. Split headline text into words and animate them in
  $all(".split-words").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span style="display:inline-block; white-space:pre;">${w}</span>`).join(" ");
    gsap.from(el.children, {
      yPercent: 110, opacity: 0, duration: 0.7, ease: "power3.out",
      stagger: 0.06, delay: 0.15,
    });
  });

  // 7b. Parallax on any image inside .full-bleed
  if (window.ScrollTrigger) {
    $all(".full-bleed img").forEach((img) => {
      gsap.fromTo(img, { yPercent: -8 }, {
        yPercent: 8, ease: "none",
        scrollTrigger: { trigger: img.closest(".full-bleed"), start: "top bottom", end: "bottom top", scrub: true },
      });
    });
  }
})();

/* ==========================================================================
   8. LENIS SMOOTH SCROLLING — buttery smooth scroll like fineacts.co
   ========================================================================== */
(function initLenis() {
  if (prefersReducedMotion || typeof window.Lenis === "undefined") return;

  const lenis = new window.Lenis({ duration: 1.05, smoothWheel: true });

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  // Keep GSAP animations in sync with Lenis scrolling
  if (window.ScrollTrigger) {
    lenis.on("scroll", window.ScrollTrigger.update);
  }

  // Make "skip to content" and other # links respect smooth scrolling
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: -80 });
  });
})();

/* ==========================================================================
   9. DRAG-TO-SCROLL GALLERY — click and drag with the mouse to slide
      (touch users just swipe; keyboard users can scroll with the arrow keys)
   ========================================================================== */
(function initDragGallery() {
  $all(".drag-gallery").forEach((gallery) => {
    let isDown = false, startX = 0, startScroll = 0, moved = false;

    gallery.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse") return; // touch already scrolls natively
      isDown = true; moved = false;
      startX = e.clientX;
      startScroll = gallery.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      gallery.scrollLeft = startScroll - dx;
    });
    window.addEventListener("pointerup", () => { isDown = false; });

    // Prevent accidental link clicks right after a drag
    gallery.addEventListener("click", (e) => {
      if (moved) { e.preventDefault(); moved = false; }
    }, true);
  });
})();

/* ==========================================================================
   10. STUDY-SITES MAP (fieldwork.html only)
       Leaflet + free OpenStreetMap/CARTO tiles. No API key needed.
       HOW TO EDIT: change the SITES list below —
       [number, name, latitude, longitude, description].
       Find coordinates of any place at https://www.latlong.net/
       Markers auto-recolor for dark mode and re-render when theme changes.
   ========================================================================== */
(function initMap() {
  const mapEl = $el("#map");
  if (!mapEl || typeof window.L === "undefined") return;

  // --- YOUR STUDY SITES (approximate coordinates; fine-tune if you like) ---
  const SITES = [
    ["01", "Kathmandu Valley", 27.700, 85.330, "TROPOMI NO<sub>2</sub> spatiotemporal study, World Bank emission-inventory data collection and PM<sub>2.5</sub> sensor network."],
    ["02", "Bagmati Province households", 27.650, 85.400, "Smoke-Free Homes Nepal: low-cost IoT air sensors across three geological settings."],
    ["03", "Phoksundo Lake, Dolpa", 28.980, 82.835, "Hydrochemistry of the Higher Himalaya Ramsar site, sampling at 3,611 m."],
    ["04", "Chameliya River, Darchula", 29.845, 80.500, "20-day riverine otter occupancy survey with camera traps and awareness programmes."],
    ["05", "Bajhang &amp; Bajura", 29.530, 81.400, "District-wide landslide mapping and hazard inventory development."],
    ["06", "Melamchi, Sindhupalchok", 27.830, 85.380, "Loss-and-damage assessment after the 2021 Melamchi flood (KoboCollect surveys)."],
    ["07", "Irautar Community Forest, Ilam", 26.900, 87.900, "Invasive alien plant species composition survey in community forest."],
    ["08", "Mechinagar, Jhapa", 26.660, 88.130, "Climate-change perception study with secondary-level students."],
    ["09", "Rasuwa District", 28.000, 85.350, "Community science education on household air pollution and climate."],
    ["10", "Bhojpur District", 27.170, 87.050, "Baseline environmental monitoring for a hydropower transmission line."],
    ["11", "Darchula Khalanga", 29.850, 80.550, "TROSA project: climate awareness and impacts on farming communities."],
    ["12", "Kanpur, India", 26.450, 80.330, "Air-quality management survey fieldwork with AirShed Planning Professionals."],
  ];

  // Wait until the map is near the viewport, then build it (keeps the page fast)
  const build = () => {
    // Free tile style from OpenStreetMap — no API key needed.
    // In dark mode we simply invert the map colors with CSS (see style.css).
    const tiles = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
    const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

    const map = L.map(mapEl, { scrollWheelZoom: false }).setView([28.4, 83.6], 6.4);
    L.tileLayer(tiles, { attribution, maxZoom: 18 }).addTo(map);

    // Numbered coral markers
    SITES.forEach(([num, name, lat, lng, note]) => {
      const icon = L.divIcon({
        className: "site-marker",
        html: `<span>${num}</span>`,
        iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -16],
      });
      L.marker([lat, lng], { icon }).addTo(map)
        .bindPopup(`<strong>${name}</strong><br><span style="font-size:0.85em">${note}</span>`);
    });
  };

  const io = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) { build(); io.disconnect(); }
  }, { rootMargin: "200px" });
  io.observe(mapEl);
})();

/* ==========================================================================
   11. SMALL NICETIES
   ========================================================================== */
(function initMisc() {
  // Current year in the footer: © 2026 etc.
  $all("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Highlight the link of the page you are currently on
  const here = location.pathname.split("/").pop() || "index.html";
  $all(".nav-links a, .menu-overlay a").forEach((a) => {
    const target = a.getAttribute("href");
    if (target === here) a.setAttribute("aria-current", "page");
  });
})();
