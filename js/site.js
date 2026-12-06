(function () {
  var header = document.querySelector(".header");
  var burger = document.querySelector(".burger");
  var nav = document.querySelector(".nav");

  if (header) {
    var onScroll = function () {
      header.classList.toggle("scrolled", window.scrollY > 4);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.classList.toggle("open", open);
      document.body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("open");
        burger.classList.remove("open");
        document.body.classList.remove("menu-open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  document.querySelectorAll(".faq-q").forEach(function (button) {
    button.addEventListener("click", function () {
      var item = button.closest(".faq-item");
      var open = item.classList.toggle("open");
      button.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });

  document.querySelectorAll("[data-copy]").forEach(function (button) {
    button.addEventListener("click", function () {
      var input = document.getElementById(button.getAttribute("data-copy"));
      if (!input) return;
      var text = input.value;
      var previous = button.textContent;
      var done = function () {
        button.textContent = "Скопировано";
        window.setTimeout(function () { button.textContent = previous; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          input.focus();
          input.select();
          document.execCommand("copy");
          done();
        });
      } else {
        input.focus();
        input.select();
        document.execCommand("copy");
        done();
      }
    });
  });

  var reveals = document.querySelectorAll(".reveal");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (node) { node.classList.add("show"); });
  } else {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("show");
        seen.unobserve(entry.target);
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (node) { seen.observe(node); });
  }

  function applyRelease(info) {
    if (!info || !info.file) return;
    var name = info.name || "Echogram.apk";
    document.querySelectorAll("[data-latest-apk]").forEach(function (node) {
      node.href = info.file;
      node.setAttribute("download", name);
    });
    document.querySelectorAll("[data-apk-label]").forEach(function (node) {
      node.textContent = info.tag ? "Скачать " + info.tag : "Скачать";
    });
    document.querySelectorAll("[data-apk-meta]").forEach(function (node) {
      node.textContent = info.tag ? "Версия " + info.tag : "";
    });
    document.querySelectorAll("[data-release-files]").forEach(function (list) {
      list.textContent = "";
      var item = document.createElement("li");
      var link = document.createElement("a");
      link.href = info.file;
      link.setAttribute("download", name);
      link.textContent = name;
      var size = document.createElement("span");
      var mb = info.size ? info.size / 1048576 : 0;
      size.textContent = mb >= 0.1 ? mb.toFixed(1).replace(".", ",") + " МБ" : "";
      item.appendChild(link);
      if (size.textContent) item.appendChild(size);
      list.appendChild(item);
    });
  }

  if (document.querySelector("[data-latest-apk], [data-release-files], [data-apk-meta]")) {
    fetch("https://api.github.com/repos/VMRcompany/echogram/releases/latest")
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (data) {
        var assets = (data && data.assets) || [];
        var tag = (data && data.tag_name) || "";
        var apk = null;
        var i;
        for (i = 0; i < assets.length; i++) {
          if (/\.apk$/i.test(assets[i].name) && tag && assets[i].name.indexOf(tag) !== -1) {
            apk = assets[i];
            break;
          }
        }
        if (!apk) {
          for (i = 0; i < assets.length; i++) {
            if (/\.apk$/i.test(assets[i].name)) { apk = assets[i]; break; }
          }
        }
        if (!apk || !apk.browser_download_url) throw new Error("no apk");
        var display = ((data && data.name) || "").replace(/^Echogram\s+/, "") || tag;
        applyRelease({
          tag: display,
          name: apk.name,
          file: apk.browser_download_url,
          size: apk.size
        });
      })
      .catch(function () {
        fetch("latest.json").then(function (response) {
          return response.ok ? response.json() : null;
        }).then(applyRelease).catch(function () {});
      });
  }

  if (window.lottie) {
    document.querySelectorAll("[data-sticker]").forEach(function (el) {
      window.lottie.loadAnimation({
        container: el,
        renderer: "svg",
        loop: true,
        autoplay: true,
        path: el.getAttribute("data-sticker")
      });
    });
  }

  function isSnowSeason(date) {
    var month = date.getMonth() + 1;
    var day = date.getDate();
    if (month === 12) return day >= 3;
    if (month === 1 || month === 2) return true;
    return false;
  }

  if (isSnowSeason(new Date()) && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var canvas = document.createElement("canvas");
    canvas.className = "snow-layer";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    document.body.classList.add("snow-on");

    var ctx = canvas.getContext("2d");
    var flakes = [];
    var width = 0;
    var height = 0;
    var running = true;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function flakeCount() {
      return Math.max(48, Math.min(140, Math.round((width * height) / 14000)));
    }

    function makeFlake(spawnTop) {
      var size = 1.2 + Math.random() * 3.8;
      return {
        x: Math.random() * width,
        y: spawnTop ? -20 - Math.random() * height * 0.2 : Math.random() * height,
        r: size,
        speed: 0.45 + size * 0.35 + Math.random() * 0.8,
        drift: (Math.random() - 0.5) * 0.55,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.01 + Math.random() * 0.02,
        alpha: 0.35 + Math.random() * 0.55
      };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = flakeCount();
      if (flakes.length === 0) {
        for (var i = 0; i < count; i++) flakes.push(makeFlake(false));
      } else if (flakes.length < count) {
        while (flakes.length < count) flakes.push(makeFlake(true));
      } else if (flakes.length > count) {
        flakes.length = count;
      }
    }

    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < flakes.length; i++) {
        var flake = flakes[i];
        flake.wobble += flake.wobbleSpeed;
        flake.y += flake.speed;
        flake.x += flake.drift + Math.sin(flake.wobble) * 0.35;
        if (flake.y - flake.r > height) {
          flake.y = -10 - Math.random() * 40;
          flake.x = Math.random() * width;
        }
        if (flake.x < -20) flake.x = width + 10;
        if (flake.x > width + 20) flake.x = -10;
        ctx.beginPath();
        ctx.fillStyle = "rgba(255, 255, 255," + flake.alpha + ")";
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
        if (flake.r > 2.6) {
          ctx.beginPath();
          ctx.fillStyle = "rgba(255, 255, 255," + Math.min(0.95, flake.alpha + 0.2) + ")";
          ctx.arc(flake.x - flake.r * 0.2, flake.y - flake.r * 0.2, flake.r * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      window.requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        running = false;
      } else if (!running) {
        running = true;
        window.requestAnimationFrame(draw);
      }
    });
    window.requestAnimationFrame(draw);
  }
})();
