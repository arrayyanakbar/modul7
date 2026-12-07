// Mark that JS is running (enables scroll-reveal animations in CSS)
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  const html = document.documentElement;

  /* ---------- Bootstrap tooltips ---------- */
  document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => new bootstrap.Tooltip(el));

  /* ---------- Dark mode toggle ---------- */
  const themeBtn = document.getElementById("themeToggle");
  const applyTheme = (theme) => {
    html.setAttribute("data-bs-theme", theme);
    themeBtn.innerHTML = theme === "dark" ? '<i class="bi bi-sun-fill"></i>' : '<i class="bi bi-moon-stars-fill"></i>';
    const tip = bootstrap.Tooltip.getInstance(themeBtn);
    if (tip) tip.setContent({ ".tooltip-inner": theme === "dark" ? "Switch to light mode" : "Switch to dark mode" });
  };
  applyTheme(localStorage.getItem("theme") || "light");
  themeBtn.addEventListener("click", () => {
    const next = html.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    applyTheme(next);
  });

  /* ---------- Navbar shadow + back-to-top button on scroll ---------- */
  const nav = document.getElementById("mainNav");
  const backToTop = document.getElementById("backToTop");
  const onScroll = () => {
    nav.classList.toggle("scrolled", window.scrollY > 20);
    backToTop.classList.toggle("show", window.scrollY > 400);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Close mobile menu after clicking a link ---------- */
  const navCollapse = document.getElementById("navbarSupportedContent");
  navCollapse.querySelectorAll('.nav-link[href^="#"]:not(.dropdown-toggle)').forEach((link) => {
    link.addEventListener("click", () => {
      if (navCollapse.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
    });
  });

  /* ---------- Typing effect in the hero ---------- */
  const typed = document.getElementById("typed");
  const words = ["Cartoon", "Cat & Mouse", "Chase Scenes", "Classic Duo"];
  let wordIdx = 0, charIdx = words[0].length, deleting = true;
  const type = () => {
    const word = words[wordIdx];
    typed.textContent = word.slice(0, charIdx);
    if (deleting) {
      charIdx--;
      if (charIdx < 0) { deleting = false; wordIdx = (wordIdx + 1) % words.length; charIdx = 0; }
    } else {
      charIdx++;
      if (charIdx > words[wordIdx].length) { deleting = true; setTimeout(type, 1600); return; }
    }
    setTimeout(type, deleting ? 60 : 110);
  };
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(type, 2000);

  /* ---------- Scroll reveal + counters ---------- */
  const animateCounter = (el) => {
    const target = +el.dataset.target;
    const duration = 1500;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target;
    };
    requestAnimationFrame(step);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        entry.target.querySelectorAll(".counter").forEach(animateCounter);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 }
  );
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

  /* ---------- Skill bars animate when the Skills tab opens ---------- */
  const skillTab = document.getElementById("skill-tab");
  const bars = document.querySelectorAll("#skill-pane .progress-bar");
  skillTab.addEventListener("shown.bs.tab", () => bars.forEach((b) => (b.style.width = b.dataset.width + "%")));
  skillTab.addEventListener("hidden.bs.tab", () => bars.forEach((b) => (b.style.width = "0")));

  /* ---------- Project filter + search ---------- */
  const items = document.querySelectorAll(".project-item");
  const noResult = document.getElementById("noResult");
  const searchInput = document.getElementById("searchInput");

  const applyFilter = () => {
    const category = document.querySelector('input[name="filter"]:checked').value;
    const query = searchInput.value.trim().toLowerCase();
    let shown = 0;
    items.forEach((item) => {
      const matchCat = category === "all" || item.dataset.category === category;
      const matchText = !query || item.textContent.toLowerCase().includes(query);
      const visible = matchCat && matchText;
      item.classList.toggle("hide", !visible);
      if (visible) { item.classList.add("visible"); shown++; }
    });
    noResult.classList.toggle("d-none", shown > 0);
  };

  document.querySelectorAll('input[name="filter"]').forEach((r) => r.addEventListener("change", applyFilter));
  searchInput.addEventListener("input", applyFilter);
  document.getElementById("searchForm").addEventListener("submit", (e) => {
    e.preventDefault();
    applyFilter();
    document.getElementById("project").scrollIntoView();
    if (navCollapse.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
  });
  document.getElementById("resetFilter").addEventListener("click", () => {
    searchInput.value = "";
    document.getElementById("f-all").checked = true;
    applyFilter();
  });

  /* ---------- Project detail modal ---------- */
  const projectModal = document.getElementById("projectModal");
  let currentProject = "";
  projectModal.addEventListener("show.bs.modal", (e) => {
    const btn = e.relatedTarget;
    if (!btn) return;
    currentProject = btn.dataset.title;
    projectModal.querySelector(".modal-title").textContent = btn.dataset.title;
    document.getElementById("modalCategory").textContent = btn.dataset.category;
    document.getElementById("modalDesc").textContent = btn.dataset.desc;
    const tech = document.getElementById("modalTech");
    tech.innerHTML = "";
    btn.dataset.tech.split(",").forEach((t) => {
      const badge = document.createElement("span");
      badge.className = "badge rounded-pill text-bg-primary";
      badge.textContent = t.trim();
      tech.appendChild(badge);
    });
  });

  // "Ask about this" → close modal, jump to contact, prefill message
  document.getElementById("modalContact").addEventListener("click", () => {
    projectModal.addEventListener(
      "hidden.bs.modal",
      () => {
        const msg = document.getElementById("message");
        msg.value = `Hi! I'd like to know more about "${currentProject}".`;
        msg.dispatchEvent(new Event("input"));
        document.getElementById("contact").scrollIntoView();
        setTimeout(() => document.getElementById("name").focus({ preventScroll: true }), 600);
      },
      { once: true }
    );
    bootstrap.Modal.getInstance(projectModal).hide();
  });

  /* ---------- Contact form: validation, counter, spinner, toast ---------- */
  const form = document.getElementById("contactForm");
  const message = document.getElementById("message");
  const charCount = document.getElementById("charCount");
  message.addEventListener("input", () => (charCount.textContent = message.value.length));

  const submitBtn = document.getElementById("submitBtn");
  const spinner = submitBtn.querySelector(".spinner-border");
  const btnText = submitBtn.querySelector(".btn-text");
  const toast = bootstrap.Toast.getOrCreateInstance(document.getElementById("sentToast"));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      form.querySelector(":invalid").focus();
      return;
    }
    // Simulate sending
    submitBtn.disabled = true;
    spinner.classList.remove("d-none");
    btnText.textContent = "Sending…";
    setTimeout(() => {
      const name = document.getElementById("name").value.trim();
      document.getElementById("toastMsg").textContent = `Thanks, ${name}! Your message has been sent.`;
      toast.show();
      form.reset();
      form.classList.remove("was-validated");
      charCount.textContent = "0";
      submitBtn.disabled = false;
      spinner.classList.add("d-none");
      btnText.innerHTML = '<i class="bi bi-send me-1"></i> Submit';
    }, 1200);
  });

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();
});
