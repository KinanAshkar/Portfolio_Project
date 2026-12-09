const header = document.getElementById("header");
const menuBtn = document.getElementById("menuBtn");
const navMenu = document.getElementById("navMenu");
const themeBtn = document.getElementById("themeBtn");
const year = document.getElementById("year");
const topBtn = document.getElementById("topBtn");

const navLinks = document.querySelectorAll(".nav-menu a");
const internalLinks = document.querySelectorAll('a[href^="#"]');
const revealElements = document.querySelectorAll(".reveal");

const desktopMediaQuery = window.matchMedia("(min-width: 801px)");
const reducedMotionQuery = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
);

let resizeTimer = null;

if (year) {
  year.textContent = String(new Date().getFullYear());
}

function isDesktop() {
  return desktopMediaQuery.matches;
}

function getHeaderOffset() {
  return header ? header.offsetHeight + 24 : 96;
}

function getInternalTarget(href) {
  if (!href || href === "#" || !href.startsWith("#")) {
    return null;
  }

  try {
    return document.getElementById(decodeURIComponent(href.slice(1)));
  } catch {
    return null;
  }
}

function openMenu() {
  if (!navMenu || !menuBtn || isDesktop()) return;

  navMenu.classList.add("open");
  document.body.classList.add("no-scroll");

  menuBtn.textContent = "✕";
  menuBtn.setAttribute("aria-label", "Menü schließen");
  menuBtn.setAttribute("aria-expanded", "true");
}

function closeMenu() {
  if (!navMenu || !menuBtn) return;

  navMenu.classList.remove("open");
  document.body.classList.remove("no-scroll");

  menuBtn.textContent = "☰";
  menuBtn.setAttribute("aria-label", "Menü öffnen");
  menuBtn.setAttribute("aria-expanded", "false");
}

if (menuBtn && navMenu) {
  menuBtn.addEventListener("click", (event) => {
    event.stopPropagation();

    if (navMenu.classList.contains("open")) {
      closeMenu();
    } else {
      openMenu();
    }
  });
}

document.addEventListener("click", (event) => {
  if (!navMenu || !menuBtn || !(event.target instanceof Node)) return;

  const clickedInsideMenu = navMenu.contains(event.target);
  const clickedMenuButton = menuBtn.contains(event.target);

  if (!clickedInsideMenu && !clickedMenuButton) {
    closeMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMenu();
    menuBtn?.focus();
  }
});

function handleDesktopChange() {
  closeMenu();
}

if (typeof desktopMediaQuery.addEventListener === "function") {
  desktopMediaQuery.addEventListener("change", handleDesktopChange);
} else {
  desktopMediaQuery.addListener(handleDesktopChange);
}

window.addEventListener("resize", () => {
  document.body.classList.add("resizing");
  closeMenu();

  window.clearTimeout(resizeTimer);

  resizeTimer = window.setTimeout(() => {
    document.body.classList.remove("resizing");
  }, 180);
});

function setActiveLink(activeLink) {
  navLinks.forEach((link) => {
    link.classList.remove("active");
    link.removeAttribute("aria-current");
  });

  if (!activeLink) return;

  activeLink.classList.add("active");
  activeLink.setAttribute("aria-current", "page");
}

internalLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = link.getAttribute("href");
    const targetElement = getInternalTarget(href);

    if (!targetElement) return;

    event.preventDefault();
    closeMenu();

    const targetPosition =
      targetElement.getBoundingClientRect().top +
      window.scrollY -
      getHeaderOffset();

    if (link.closest(".nav-menu")) {
      setActiveLink(link);
    }

    window.scrollTo({
      top: Math.max(targetPosition, 0),
      behavior: reducedMotionQuery.matches ? "auto" : "smooth",
    });
  });
});

function readSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("theme", theme);
  } catch (error) {
    console.warn(
      "Theme konnte nicht im Local Storage gespeichert werden.",
      error,
    );
  }
}

function applyTheme(theme) {
  const isDark = theme === "dark";

  document.body.classList.toggle("dark-mode", isDark);

  if (themeBtn) {
    themeBtn.textContent = isDark ? "☀️" : "🌙";
    themeBtn.setAttribute(
      "aria-label",
      isDark ? "Helles Theme aktivieren" : "Dunkles Theme aktivieren",
    );
    themeBtn.setAttribute("aria-pressed", String(isDark));
  }
}

applyTheme(readSavedTheme() || "light");

if (themeBtn) {
  themeBtn.addEventListener("click", () => {
    const newTheme = document.body.classList.contains("dark-mode")
      ? "light"
      : "dark";

    saveTheme(newTheme);
    applyTheme(newTheme);
  });
}

if (reducedMotionQuery.matches) {
  revealElements.forEach((element) => {
    element.classList.add("show");
  });
} else if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("show");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.15,
    },
  );

  revealElements.forEach((element) => {
    revealObserver.observe(element);
  });
} else {
  revealElements.forEach((element) => {
    element.classList.add("show");
  });
}

function updateHeader() {
  if (!header) return;

  header.classList.toggle("scrolled", window.scrollY > 20);
}

function updateTopButton() {
  if (!topBtn) return;

  const isVisible = window.scrollY > 800;
  topBtn.classList.toggle("show", isVisible);
  topBtn.setAttribute("aria-hidden", String(!isVisible));
  topBtn.tabIndex = isVisible ? 0 : -1;
}

function updateActiveSection() {
  const offset = getHeaderOffset() + 5;
  let activeLink = navLinks[0];
  let closestTop = -Infinity;

  navLinks.forEach((link) => {
    const target = getInternalTarget(
      link.getAttribute("href")
    );

    if (!target) return;

    const top = target.getBoundingClientRect().top;

    if (top <= offset && top > closestTop) {
      closestTop = top;
      activeLink = link;
    }
  });

  const isAtBottom =
    window.scrollY > 0 &&
    window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 5;

  if (isAtBottom) {
    activeLink = navLinks[navLinks.length - 1];
  }

  if (activeLink && !activeLink.classList.contains("active")) {
    setActiveLink(activeLink);
  }
}

function handleScroll() {
  updateHeader();
  updateTopButton();
  updateActiveSection();
}

window.addEventListener("scroll", handleScroll, { passive: true });
window.addEventListener("load", handleScroll);

if (topBtn) {
  topBtn.addEventListener("click", () => {
    closeMenu();

    const homeLink = document.querySelector('.nav-menu a[href="#home"]');

    if (homeLink) {
      setActiveLink(homeLink);
    }

    window.scrollTo({
      top: 0,
      behavior: reducedMotionQuery.matches ? "auto" : "smooth",
    });
  });
}

handleScroll();
