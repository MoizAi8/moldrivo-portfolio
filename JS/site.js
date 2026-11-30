/* ============================================================
   MOLDRIVO — Site interactions (NEW)
   This file ONLY powers the redesigned website UI.
   The AI chatbot logic remains untouched in JS/main.js.
   ============================================================ */
(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------
     1. THEME TOGGLE — click shows Dark/Light/System dropdown
     ------------------------------------------------------------ */
  {
    const html = document.documentElement;
    const themeBtn = document.getElementById("theme-toggle-site");
    const themeDropdown = document.getElementById("theme-options");

    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    const themeKey = "moldrivo_theme";
    const validThemes = new Set(["dark", "light", "system"]);
    const resolveTheme = (value) => value === "system" ? (systemTheme.matches ? "dark" : "light") : value;
    let preference = html.dataset.theme;
    try {
      const savedTheme = localStorage.getItem(themeKey);
      if (validThemes.has(savedTheme)) preference = savedTheme;
    } catch {
      // The theme still works if this browser blocks persistence.
    }

    const renderTheme = () => {
      html.dataset.theme = resolveTheme(preference);
      const isDark = html.dataset.theme !== "light";
      document.querySelectorAll("[data-theme-icon]").forEach((i) => { i.style.display = isDark ? "" : "none"; });
      document.querySelectorAll("[data-theme-icon-light]").forEach((i) => { i.style.display = isDark ? "none" : ""; });
    };
    renderTheme();

    const setDropdown = (open) => {
      themeDropdown?.classList.toggle("open", open);
      themeBtn?.setAttribute("aria-expanded", String(open));
    };
    const applyTheme = (val) => {
      if (!validThemes.has(val)) return;
      preference = val;
      renderTheme();
      setDropdown(false);
      try {
        localStorage.setItem(themeKey, preference);
      } catch {
        // Keep the current preference for this page.
      }
    };

    if (themeBtn && themeDropdown) {
      themeBtn.addEventListener("click", () => {
        setDropdown(!themeDropdown.classList.contains("open"));
      });
      themeDropdown.querySelectorAll("[data-theme-val]").forEach((opt) => {
        opt.addEventListener("click", () => {
          applyTheme(opt.dataset.themeVal);
          themeBtn.focus({ preventScroll: true });
        });
      });
      document.addEventListener("click", ({ target }) => {
        if (!themeBtn.contains(target) && !themeDropdown.contains(target)) setDropdown(false);
      });
      document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !themeDropdown.classList.contains("open")) return;
        setDropdown(false);
        themeBtn.focus({ preventScroll: true });
      });
    }

    systemTheme.addEventListener("change", () => {
      if (preference === "system") renderTheme();
    });
    document.addEventListener("moldrivo:theme", (event) => applyTheme(event.detail));
  }

  /* ------------------------------------------------------------
     2. PRELOADER — quick animated counter, then fade out
     ------------------------------------------------------------ */
  const preloader = document.querySelector(".preloader");
  const loaderCount = document.querySelector(".preloader-count");
  if (preloader && !prefersReduced) {
    let progress = 0;
    const target = 100;
    const duration = 750;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      progress = Math.round(target * (1 - Math.pow(1 - t, 3))); // easeOutCubic
      if (loaderCount) loaderCount.textContent = String(progress).padStart(3, "0");
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => preloader.classList.add("hidden"), 180);
        document.body.classList.add("loaded");
      }
    };
    requestAnimationFrame(tick);
  } else {
    preloader?.classList.add("hidden");
    document.body.classList.add("loaded");
  }

  /* ------------------------------------------------------------
     3. CUSTOM CURSOR GLOW + DOT
     ------------------------------------------------------------ */
  const glow = document.getElementById("cursor-glow");
  const dot = document.getElementById("cursor-dot");
  if (glow && dot && window.matchMedia("(hover: hover)").matches && !prefersReduced) {
    let targetX, targetY, glowX, glowY, dotX, dotY;
    let cursorFrame = 0;
    const ease = (position, target, rate) =>
      Math.abs(target - position) < 0.25 ? target : position + (target - position) * rate;
    const moveCursor = () => {
      glowX = ease(glowX, targetX, 0.16);
      glowY = ease(glowY, targetY, 0.16);
      dotX = ease(dotX, targetX, 0.38);
      dotY = ease(dotY, targetY, 0.38);
      glow.style.transform = `translate(${glowX}px, ${glowY}px) translate(-50%, -50%)`;
      dot.style.transform = `translate(${dotX}px, ${dotY}px) translate(-50%, -50%)`;
      const settled = glowX === targetX && glowY === targetY && dotX === targetX && dotY === targetY;
      cursorFrame = settled ? 0 : requestAnimationFrame(moveCursor);
    };

    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      targetX = e.clientX;
      targetY = e.clientY;
      glowX ??= targetX;
      glowY ??= targetY;
      dotX ??= targetX;
      dotY ??= targetY;
      const interactive = e.target.closest("a, button, .chip, .project-card, .faq-q, .magnetic, input, textarea, select, [data-cursor]");
      dot.classList.toggle("hovering", !!interactive);
      if (!cursorFrame) cursorFrame = requestAnimationFrame(moveCursor);
    });
  }

  /* ------------------------------------------------------------
     4. NAVBAR — scrolled glass state + hide on scroll down
     ------------------------------------------------------------ */
  const navbar = document.getElementById("navbar");
  const onScrollNav = () => {
    if (!navbar) return;
    navbar.classList.toggle("scrolled", window.scrollY > 24);
  };
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  /* ------------------------------------------------------------
     5. SCROLL PROGRESS BAR
     ------------------------------------------------------------ */
  const progressBar = document.getElementById("progress-bar");
  if (progressBar) {
    const onProgress = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      progressBar.style.width = `${max > 0 ? (h.scrollTop / max) * 100 : 0}%`;
    };
    onProgress();
    window.addEventListener("scroll", onProgress, { passive: true });
    window.addEventListener("resize", onProgress);
  }

  /* ------------------------------------------------------------
     6. PAGE TRANSITIONS — fade-out on internal navigation
     ------------------------------------------------------------ */
  const transitionEl = document.getElementById("page-transition");
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") ||
        href.startsWith("http") || href.startsWith("https") || href.startsWith("javascript:") ||
        link.target === "_blank" || link.hasAttribute("download")) return;
    e.preventDefault();
    if (transitionEl) {
      transitionEl.classList.add("active");
      setTimeout(() => { window.location.href = href; }, 480);
    } else {
      window.location.href = href;
    }
  });

  /* ------------------------------------------------------------
     7. MOBILE MENU
     ------------------------------------------------------------ */
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const toggleMenu = (open) => {
    if (!mobileMenu || !menuToggle) return;
    const isOpen = open ?? !mobileMenu.classList.contains("open");
    mobileMenu.classList.toggle("open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    document.body.style.overflow = isOpen ? "hidden" : "";
  };
  if (menuToggle) menuToggle.addEventListener("click", () => toggleMenu());
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenu?.classList.contains("open")) {
      toggleMenu(false);
      menuToggle.focus();
    }
  });
  window.matchMedia("(max-width: 1024px)").addEventListener("change", (event) => {
    if (!event.matches) toggleMenu(false);
  });
  if (mobileMenu) mobileMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => toggleMenu(false)));

  /* ------------------------------------------------------------
     8. SCROLL REVEAL (IntersectionObserver)
     ------------------------------------------------------------ */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -60px 0px" });
    setTimeout(() => revealEls.forEach((el) => io.observe(el)), 300);
  }

  /* ------------------------------------------------------------
     9. ANIMATED COUNTERS
     ------------------------------------------------------------ */
  const counters = document.querySelectorAll("[data-counter]");
  if (counters.length) {
    const animate = (el) => {
      const end = parseFloat(el.getAttribute("data-counter"));
      const suffix = el.getAttribute("data-suffix") || "";
      const prefix = el.getAttribute("data-prefix") || "";
      const dur = 700;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - t, 4); // easeOutQuart
        const val = Math.round(end * eased);
        el.textContent = `${prefix}${val}${suffix}`;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    setTimeout(() => counters.forEach((el) => cio.observe(el)), 300);
  }

  /* ------------------------------------------------------------
     10. MARQUEE — duplicate content for seamless infinite loop
     ------------------------------------------------------------ */
  document.querySelectorAll(".marquee-track").forEach((track) => {
    if (prefersReduced) return;
    const items = Array.from(track.children);
    items.forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  });

  /* ------------------------------------------------------------
     12. MAGNETIC BUTTONS
     ------------------------------------------------------------ */
  document.querySelectorAll(".magnetic").forEach((el) => {
    if (prefersReduced) return;
    const strength = 14;
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${(x / r.width) * strength}px, ${(y / r.height) * strength}px)`;
    });
    el.addEventListener("mouseleave", () => {
      el.style.transform = "";
    });
  });

  /* ------------------------------------------------------------
     13. ACTIVE NAV LINK (per page)
     ------------------------------------------------------------ */
  const pageName = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach((link) => {
    const href = (link.getAttribute("href") || "").split("/").pop();
    if (href === pageName || (pageName === "" && href === "index.html")) {
      link.classList.add("active");
    }
  });

  /* ------------------------------------------------------------
     14. PORTFOLIO — filter + modal
     ------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const projectCards = document.querySelectorAll(".project-card");
  const modal = document.getElementById("project-modal");
  const modalBackdrop = document.getElementById("modal-backdrop");

  // Filtering
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((button) => {
        button.classList.toggle("active", button === btn);
        button.setAttribute("aria-pressed", String(button === btn));
      });
      const filter = btn.getAttribute("data-filter");
      projectCards.forEach((card) => {
        const cats = (card.getAttribute("data-category") || "").split(",");
        const show = filter === "all" || cats.includes(filter);
        card.style.display = show ? "" : "none";
        if (show && !card.classList.contains("revealed")) {
          card.classList.remove("revealed");
          requestAnimationFrame(() => card.classList.add("revealed"));
        }
      });
    });
  });

  const closeModalButton = document.getElementById("modal-close");
  if (modal) {
    const image = modal.querySelector("#pm-image");
    const tech = modal.querySelector("#pm-tech");
    const visit = modal.querySelector("#pm-visit");
    const visitLabel = modal.querySelector("#pm-visit-label");
    projectCards.forEach((card) => {
      card.querySelector(".project-open").addEventListener("click", () => {
        const source = card.querySelector(".project-source");
        image.src = card.querySelector("img").src;
        modal.querySelector("#pm-title").textContent = card.querySelector("h3").textContent;
        modal.querySelector("#pm-cat").textContent = card.querySelector(".project-cat").textContent;
        modal.querySelector("#pm-overview").textContent = card.querySelector(".project-body p").textContent;
        tech.replaceChildren(...Array.from(card.querySelectorAll(".project-tags span"), (tag) => tag.cloneNode(true)));
        tech.hidden = !tech.childElementCount;
        visit.hidden = !source;
        if (source) {
          visit.href = source.href;
          visitLabel.textContent = source.textContent;
        } else {
          visit.removeAttribute("href");
        }
        modal.showModal();
        modal.querySelector(".modal-panel").scrollTop = 0;
      });
    });
    modalBackdrop.addEventListener("click", () => modal.close());
    closeModalButton.addEventListener("click", () => modal.close());

    const linkedProject = document.getElementById(location.hash.slice(1));
    if (linkedProject?.querySelector("[data-live-project]")) {
      linkedProject.querySelector(".project-open").click();
    }
  }

  /* ------------------------------------------------------------
     15. FAQ ACCORDION
     ------------------------------------------------------------ */
  document.querySelectorAll(".faq-q").forEach((q) => {
    q.addEventListener("click", () => {
      const item = q.closest(".faq-item");
      const answer = item.querySelector(".faq-a");
      const isOpen = item.classList.contains("open");
      item.parentElement.querySelectorAll(".faq-item.open").forEach((other) => {
        if (other !== item) {
          other.classList.remove("open");
          other.querySelector(".faq-q").setAttribute("aria-expanded", "false");
          other.querySelector(".faq-a").style.maxHeight = null;
        }
      });
      item.classList.toggle("open", !isOpen);
      q.setAttribute("aria-expanded", String(!isOpen));
      if (isOpen) {
        answer.style.maxHeight = answer.scrollHeight + "px";
        requestAnimationFrame(() => { answer.style.maxHeight = "0px"; });
      } else {
        answer.style.maxHeight = answer.scrollHeight + "px";
      }
    });
  });

  /* ------------------------------------------------------------
     15b. FOOTER YEAR
     ------------------------------------------------------------ */
  document.querySelectorAll("#year").forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ------------------------------------------------------------
     16. CONTACT FORM + NEWSLETTER
     POSTs to the Express backend for lead + subscriber capture
     ------------------------------------------------------------ */
  async function postJSON(url, data) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || "Request failed");
      return payload;
    } catch (err) {
      console.error("Backend request error:", err);
      throw err;
    }
  }

  // Contact form
  const contactForm = document.getElementById("contact-form");
  const successMsg = document.getElementById("form-success");
  const submitBtn = contactForm ? contactForm.querySelector("button[type='submit']") : null;
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btnTxt = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }
      try {
        await postJSON("/api/contact", Object.fromEntries(new FormData(contactForm)));
        if (successMsg) {
          successMsg.textContent = "✓ Thanks! Your message has been sent. We'll reply within 24 hours.";
          successMsg.classList.remove("error");
          successMsg.classList.add("show");
        }
        contactForm.reset();
        setTimeout(() => successMsg && successMsg.classList.remove("show"), 6000);
      } catch (err) {
        if (successMsg) {
          successMsg.textContent = "Your message could not be sent. Please try again or email moldrivo123@gmail.com.";
          successMsg.classList.add("show", "error");
          setTimeout(() => successMsg && successMsg.classList.remove("show", "error"), 6000);
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = btnTxt;
        }
      }
    });
  }

  // Newsletter forms
  document.querySelectorAll("form[data-demo]").forEach((form) => {
    const input = form.querySelector("input[type='email']");
    const btn = form.querySelector("button[type='submit']");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = input && input.value.trim();
      if (!email) return;
      const btnTxt = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Joining…"; }
      try {
        await postJSON("/api/newsletter", { email });
        form.reset();
        if (btn) btn.textContent = "✓ Subscribed";
        setTimeout(() => { if (btn) { btn.textContent = btnTxt; btn.disabled = false; } }, 2500);
      } catch (err) {
        if (btn) { btn.textContent = "Try again"; btn.disabled = false; }
        setTimeout(() => { if (btn) btn.textContent = btnTxt; }, 2500);
      }
    });
  });

  /* ------------------------------------------------------------
     17. BACK TO TOP BUTTON
     ------------------------------------------------------------ */
  const toTopBtn = document.getElementById("to-top");
  if (toTopBtn) {
    window.addEventListener("scroll", () => {
      toTopBtn.classList.toggle("visible", window.scrollY > 500);
    }, { passive: true });
    toTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ------------------------------------------------------------
     18. NAVBAR HIDE ON SCROLL DOWN / SHOW ON SCROLL UP
     ------------------------------------------------------------ */
  let lastScrollY = window.scrollY;
  window.addEventListener("scroll", () => {
    if (!navbar) return;
    const y = window.scrollY;
    navbar.classList.toggle("hide", y > lastScrollY && y > 140);
    lastScrollY = y;
  }, { passive: true });

  /* ------------------------------------------------------------
     19. HERO PARALLAX ON SCROLL (lightweight)
     ------------------------------------------------------------ */
  if (!prefersReduced) {
    const heroBlobs = document.querySelectorAll(".hero-blob");
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const y = window.scrollY;
          heroBlobs.forEach((b, i) => {
            b.style.translate = `0 ${y * (0.06 + i * 0.04)}px`;
          });
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }
})();
