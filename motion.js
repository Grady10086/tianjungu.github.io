/* Motion layer: hero entrance, quiet aurora, portrait tilt, heading wipes,
   research-cycle clips, and paper figures that move on hover. */
(() => {
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const profile = document.querySelector(".profile");
  const lerp = (a, b, t) => a + (b - a) * t;

  root.classList.add("motion-ready");

  /* 1. Name: split into letters that rise in once. */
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

  /* 3. Hero aurora. */
  if (profile && !profile.querySelector(".hero-aurora")) {
    const aurora = document.createElement("div");
    aurora.className = "hero-aurora";
    aurora.setAttribute("aria-hidden", "true");
    aurora.innerHTML = "<b></b><b></b><b></b>";
    profile.prepend(aurora);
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

  /* 5. Short silent clips, created only when first needed. */
  const canPlayClips = !reduced && !navigator.connection?.saveData;
  const clipFor = (host, src) => {
    let video = host.querySelector("video.clip");
    if (!video) {
      video = document.createElement("video");
      video.className = "clip";
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      video.tabIndex = -1;
      video.setAttribute("aria-hidden", "true");
      video.addEventListener("playing", () => host.classList.add("is-playing"));
      video.src = src;
      host.appendChild(video);
    }
    return video;
  };
  const playClip = (video) => { video.play()?.catch(() => {}); };

  /* 6. Paper figures move while their row is hovered; on touch screens, while centred. */
  if (canPlayClips) {
    document.querySelectorAll("[data-figure-loop]").forEach((thumb) => {
      const host = thumb.querySelector(".media-stage") || thumb;
      const row = thumb.closest(".publication") || thumb;
      let wait = null;
      const start = () => {
        clearTimeout(wait);
        wait = setTimeout(() => playClip(clipFor(host, thumb.dataset.figureLoop)), 140);
      };
      const stop = () => {
        clearTimeout(wait);
        const video = host.querySelector("video.clip");
        if (!video) return;
        host.classList.remove("is-playing");
        video.pause();
        wait = setTimeout(() => { video.currentTime = 0; }, 320);
      };
      if (finePointer) {
        row.addEventListener("pointerenter", start);
        row.addEventListener("pointerleave", stop);
      } else if ("IntersectionObserver" in window) {
        new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), {
          rootMargin: "-22% 0px -22%", threshold: 0.6,
        }).observe(thumb);
      }
    });
  }

  /* 7. Research cycle autoplay while the hero is on screen. */
  const cycleLinks = [...document.querySelectorAll("[data-cycle-link]")];
  const cycleNav = document.querySelector(".hero-cycle");
  const heroStage = document.querySelector(".hero-stage") || cycleNav;
  if (cycleLinks.length && cycleNav && profile && !reduced) {
    const period = 8000; // one full clip per stage
    let heroVisible = true;
    let paused = false;
    let timer = null;
    const activeIndex = () => Math.max(0, cycleLinks.findIndex((link) => link.classList.contains("is-cycle-active")));
    const syncClip = () => {
      if (!canPlayClips) return;
      profile.querySelectorAll("[data-cycle-clip]").forEach((figure) => {
        if (figure.classList.contains("is-current") && heroVisible) {
          const video = clipFor(figure, figure.dataset.src);
          video.currentTime = 0;
          playClip(video);
        } else {
          figure.querySelector("video.clip")?.pause();
        }
      });
    };
    profile.addEventListener("cyclechange", syncClip);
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
    heroStage.addEventListener("pointerenter", () => { paused = true; cycleNav.classList.remove("is-timing"); });
    heroStage.addEventListener("pointerleave", () => { paused = false; syncClip(); schedule(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        const was = heroVisible;
        heroVisible = entry.intersectionRatio > 0.35;
        if (heroVisible && !was) { syncClip(); schedule(); }
        if (!heroVisible && was) { cycleNav.classList.remove("is-timing"); syncClip(); }
      }, { threshold: [0, 0.35, 0.6] }).observe(profile);
    }
    setTimeout(() => { syncClip(); schedule(); }, 1600);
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
