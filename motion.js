/* Motion layer: hero entrance, aurora + spotlight, portrait tilt,
   cursor glow, magnetic links, heading wipes, research-cycle autoplay. */
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const profile = document.querySelector(".profile");
  const lerp = (a, b, t) => a + (b - a) * t;

  root.classList.add("motion-ready");

  /* 1. Name: split into letters that rise in, then carry a slow sheen. */
  const name = profile?.querySelector("h1");
  if (name && !name.dataset.split) {
    const text = name.textContent.trim();
    name.dataset.split = "1";
    name.setAttribute("aria-label", text);
    name.innerHTML = "";
    [...text].forEach((char, index) => {
      const span = document.createElement("i");
      span.className = "h1-char";
      span.setAttribute("aria-hidden", "true");
      span.style.setProperty("--i", index);
      span.textContent = char === " " ? " " : char;
      name.appendChild(span);
    });
  }

  /* 2. Lead sentence: words fade up one after another. */
  const lead = profile?.querySelector(".profile-lead");
  if (lead && !lead.dataset.split) {
    lead.dataset.split = "1";
    const words = lead.textContent.trim().split(/\s+/);
    if (words.length > 2) words.splice(-2, 2, words.slice(-2).join("\u00a0"));
    lead.setAttribute("aria-label", lead.textContent.trim());
    lead.innerHTML = words
      .map((word, index) => `<span class="lead-word" aria-hidden="true" style="--w:${index}">${word}</span>`)
      .join(" ");
  }

  /* 3. Hero aurora + pointer spotlight. */
  if (profile && !profile.querySelector(".hero-aurora")) {
    const aurora = document.createElement("div");
    aurora.className = "hero-aurora";
    aurora.setAttribute("aria-hidden", "true");
    aurora.innerHTML = "<b></b><b></b><b></b><em></em>";
    profile.prepend(aurora);

    if (finePointer && !reduced) {
      let tx = 0.6, ty = 0.3, cx = tx, cy = ty, raf = null;
      const tick = () => {
        cx = lerp(cx, tx, 0.08);
        cy = lerp(cy, ty, 0.08);
        profile.style.setProperty("--spot-x", `${(cx * 100).toFixed(2)}%`);
        profile.style.setProperty("--spot-y", `${(cy * 100).toFixed(2)}%`);
        raf = Math.abs(cx - tx) + Math.abs(cy - ty) > 0.001 ? requestAnimationFrame(tick) : null;
      };
      profile.addEventListener("pointermove", (event) => {
        const rect = profile.getBoundingClientRect();
        tx = (event.clientX - rect.left) / rect.width;
        ty = (event.clientY - rect.top) / rect.height;
        profile.classList.add("is-spotlit");
        if (!raf) raf = requestAnimationFrame(tick);
      });
      profile.addEventListener("pointerleave", () => profile.classList.remove("is-spotlit"));
    }
  }

  /* 4. Portrait: 3D tilt with a moving glare. */
  const photo = document.querySelector(".profile-photo");
  if (photo && finePointer && !reduced) {
    const glare = document.createElement("span");
    glare.className = "photo-glare";
    glare.setAttribute("aria-hidden", "true");
    photo.appendChild(glare);
    let target = { x: 0, y: 0 }, current = { x: 0, y: 0 }, raf = null;
    const tick = () => {
      current.x = lerp(current.x, target.x, 0.12);
      current.y = lerp(current.y, target.y, 0.12);
      photo.style.setProperty("--tilt-x", `${(current.y * -9).toFixed(2)}deg`);
      photo.style.setProperty("--tilt-y", `${(current.x * 11).toFixed(2)}deg`);
      photo.style.setProperty("--glare-x", `${(50 + current.x * 60).toFixed(1)}%`);
      photo.style.setProperty("--glare-y", `${(50 + current.y * 60).toFixed(1)}%`);
      raf = Math.abs(current.x - target.x) + Math.abs(current.y - target.y) > 0.002 ? requestAnimationFrame(tick) : null;
    };
    photo.addEventListener("pointermove", (event) => {
      const rect = photo.getBoundingClientRect();
      target = { x: (event.clientX - rect.left) / rect.width - 0.5, y: (event.clientY - rect.top) / rect.height - 0.5 };
      photo.classList.add("is-tilting");
      if (!raf) raf = requestAnimationFrame(tick);
    });
    photo.addEventListener("pointerleave", () => {
      target = { x: 0, y: 0 };
      photo.classList.remove("is-tilting");
      if (!raf) raf = requestAnimationFrame(tick);
    });
  }

  /* 5. Soft cursor glow across the page. */
  if (finePointer && !reduced) {
    const glow = document.createElement("div");
    glow.className = "cursor-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);
    let gx = innerWidth / 2, gy = innerHeight / 3, x = gx, y = gy, raf = null;
    const tick = () => {
      x = lerp(x, gx, 0.14);
      y = lerp(y, gy, 0.14);
      glow.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      raf = Math.abs(x - gx) + Math.abs(y - gy) > 0.4 ? requestAnimationFrame(tick) : null;
    };
    window.addEventListener("pointermove", (event) => {
      gx = event.clientX;
      gy = event.clientY;
      glow.classList.add("is-on");
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener("pointerleave", () => glow.classList.remove("is-on"));
  }

  /* 6. Magnetic pull on primary links and buttons. */
  if (finePointer && !reduced) {
    document.querySelectorAll(".nav-cv, .theme-toggle, .profile-links a, .paper-links a, .contact a, .news-toggle, .essay-links a, .tool-strip-links a").forEach((el) => {
      el.classList.add("is-magnetic");
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        const dx = (event.clientX - rect.left - rect.width / 2) / rect.width;
        const dy = (event.clientY - rect.top - rect.height / 2) / rect.height;
        el.style.setProperty("--mag-x", `${(dx * 8).toFixed(2)}px`);
        el.style.setProperty("--mag-y", `${(dy * 6).toFixed(2)}px`);
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--mag-x", "0px");
        el.style.setProperty("--mag-y", "0px");
      });
    });
  }

  /* 7. Research cycle autoplay while the hero is on screen. */
  const cycleLinks = [...document.querySelectorAll("[data-cycle-link]")];
  const cycleNav = document.querySelector(".hero-cycle");
  if (cycleLinks.length && cycleNav && profile && !reduced) {
    const period = 3600;
    let heroVisible = true;
    let paused = false;
    let timer = null;
    const activeIndex = () => Math.max(0, cycleLinks.findIndex((link) => link.classList.contains("is-cycle-active")));
    const restartBar = () => {
      cycleNav.classList.remove("is-timing");
      void cycleNav.offsetWidth;
      if (heroVisible && !paused) cycleNav.classList.add("is-timing");
    };
    const step = () => {
      if (!heroVisible || paused) return;
      const next = cycleLinks[(activeIndex() + 1) % cycleLinks.length];
      next.dispatchEvent(new FocusEvent("focus"));
      restartBar();
    };
    const schedule = () => {
      clearInterval(timer);
      timer = setInterval(step, period);
      restartBar();
    };
    cycleNav.style.setProperty("--cycle-period", `${period}ms`);
    cycleNav.addEventListener("pointerenter", () => { paused = true; cycleNav.classList.remove("is-timing"); });
    cycleNav.addEventListener("pointerleave", () => { paused = false; schedule(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        const was = heroVisible;
        heroVisible = entry.intersectionRatio > 0.35;
        if (heroVisible && !was) schedule();
        if (!heroVisible) cycleNav.classList.remove("is-timing");
      }, { threshold: [0, 0.35, 0.6] }).observe(profile);
    }
    setTimeout(schedule, 1600);
  }

  /* 8. Scroll-linked depth: hero drifts, publication images parallax. */
  if (!reduced) {
    const thumbs = [...document.querySelectorAll(".publication-thumb, .essay-cover")];
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = innerHeight;
      if (profile) {
        const p = Math.min(1, Math.max(0, scrollY / (vh * 0.9)));
        profile.style.setProperty("--hero-exit", p.toFixed(3));
      }
      thumbs.forEach((thumb) => {
        const rect = thumb.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > vh + 100) return;
        const centre = (rect.top + rect.height / 2 - vh / 2) / vh;
        thumb.style.setProperty("--parallax", `${(centre * -14).toFixed(2)}px`);
      });
    };
    const request = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
  }

  /* Kick off the entrance on the next frame so transitions run. */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("motion-in")));
})();
