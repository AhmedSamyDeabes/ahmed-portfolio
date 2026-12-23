/* Small, dependency-free motion layer.
   Everything degrades to the final state without JS or with reduced motion. */
(function () {
  "use strict";

  var docEl = document.documentElement;
  var body = document.body;
  var reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Hero: reveal on load ------------------------------------------------ */
  requestAnimationFrame(function () {
    body.classList.add("is-loaded");
  });

  /* Mobile menu --------------------------------------------------------- */
  var toggle = document.getElementById("nav-toggle");
  var links = Array.prototype.slice.call(
    document.querySelectorAll("[data-nav]")
  );

  function closeMenu() {
    body.classList.remove("nav-open");
    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    }
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var open = body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }

  links.forEach(function (link) {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeMenu();
  });

  /* Progress bar, sticky nav, active section ---------------------------- */
  var bar = document.querySelector(".progress-bar");
  var nav = document.getElementById("nav");
  var sections = links
    .map(function (l) {
      return document.getElementById(l.getAttribute("data-nav"));
    })
    .filter(Boolean);

  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || docEl.scrollTop;
    var max = docEl.scrollHeight - window.innerHeight;
    if (bar) {
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    if (nav) nav.classList.toggle("is-stuck", y > 40);

    var probe = y + window.innerHeight * 0.32;
    var current = "";
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) current = sections[i].id;
    }
    for (var j = 0; j < links.length; j++) {
      links[j].classList.toggle(
        "is-active",
        links[j].getAttribute("data-nav") === current
      );
    }
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", function () {
    closeMenu();
    onScroll();
  });
  onScroll();

  /* Scroll reveals ------------------------------------------------------ */
  var reveals = Array.prototype.slice.call(
    document.querySelectorAll(".reveal")
  );

  if (!reduce && "IntersectionObserver" in window) {
    var revealer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            revealer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );

    reveals.forEach(function (el) {
      var siblings = el.parentNode
        ? Array.prototype.filter.call(el.parentNode.children, function (c) {
            return c.classList && c.classList.contains("reveal");
          })
        : [];
      var i = siblings.indexOf(el);
      el.style.setProperty("--d", (i > 0 ? i * 80 : 0) + "ms");
      revealer.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("is-in");
    });
  }

  /* Capacity chart: bars grow, numbers count ---------------------------- */
  var chart = document.querySelector("[data-chart]");
  var chartDone = false;

  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (isNaN(target)) return;
    if (reduce) {
      el.textContent = String(target);
      return;
    }
    var start = null;
    var duration = 1300;
    function step(now) {
      if (start === null) start = now;
      var k = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(target * eased));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function runChart() {
    if (!chart || chartDone) return;
    chartDone = true;
    chart.classList.add("is-in");
    Array.prototype.forEach.call(
      chart.querySelectorAll("[data-count]"),
      countUp
    );
  }

  if (chart) {
    if ("IntersectionObserver" in window && !reduce) {
      var chartObs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              runChart();
              chartObs.disconnect();
            }
          });
        },
        { threshold: 0.25 }
      );
      chartObs.observe(chart);
    } else {
      runChart();
    }
  }
})();
