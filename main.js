// DOM elements
const header = document.getElementById("header");
const menuBtn = document.getElementById("menuBtn");
const navMenu = document.getElementById("navMenu");
const themeBtn = document.getElementById("themeBtn");
const year = document.getElementById("year");
const topBtn = document.getElementById("topBtn");

const navLinks = document.querySelectorAll(".nav-menu a");
const internalLinks = document.querySelectorAll('a[href^="#"]');
const revealElements = document.querySelectorAll(".reveal");

const desktopMediaQuery = window.matchMedia("(min-width: 961px)");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

let resizeTimer = null;
let scrollFrame = null;
let scrollSettleTimer = null;
let navigationTarget = null;

// Helpers
function getHeaderOffset() {
  return header ? header.offsetHeight + 24 : 96;
}

function getInternalTarget(href) {
  if (!href || href === "#" || !href.startsWith("#")) return null;

  try {
    return document.getElementById(decodeURIComponent(href.slice(1)));
  } catch {
    return null;
  }
}

const navSections = Array.from(navLinks)
  .map((link) => ({
    link,
    target: getInternalTarget(link.getAttribute("href")),
  }))
  .filter(({ target }) => target);

function getLayoutTop(element) {
  let top = 0;

  while (element) {
    top += element.offsetTop;
    const parent = element.offsetParent;
    if (parent) top += parent.clientTop;
    element = parent;
  }

  return top;
}

function getMaxScroll() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function getScrollY() {
  return Math.min(getMaxScroll(), Math.max(0, window.scrollY));
}

// Footer
if (year) year.textContent = String(new Date().getFullYear());

// Mobile menu
function openMenu() {
  if (!navMenu || !menuBtn || desktopMediaQuery.matches) return;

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

menuBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  if (navMenu?.classList.contains("open")) closeMenu();
  else openMenu();
});

document.addEventListener("click", (event) => {
  if (!navMenu || !menuBtn || !(event.target instanceof Node)) return;

  if (!navMenu.contains(event.target) && !menuBtn.contains(event.target)) {
    closeMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navMenu?.classList.contains("open")) {
    closeMenu();
    menuBtn?.focus();
  }
});

if (typeof desktopMediaQuery.addEventListener === "function") {
  desktopMediaQuery.addEventListener("change", closeMenu);
} else {
  desktopMediaQuery.addListener(closeMenu);
}

// Navigation and Scroll Spy
function setActiveLink(activeLink) {
  navLinks.forEach((link) => {
    const isActive = link === activeLink;
    link.classList.toggle("active", isActive);

    if (isActive) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function cancelNavigation() {
  navigationTarget = null;
  window.clearTimeout(scrollSettleTimer);
  scrollSettleTimer = null;
}

function finishNavigation() {
  if (!navigationTarget) return;

  const scrollY = getScrollY();

  if (Math.abs(scrollY - navigationTarget.top) <= 3) {
    // Keep the requested link selected until scrolling resumes.
    navigationTarget.settled = true;
    navigationTarget.top = scrollY;
  } else {
    cancelNavigation();
  }

  updateActiveSection();
}

function scheduleNavigationEnd() {
  window.clearTimeout(scrollSettleTimer);

  if (navigationTarget && !navigationTarget.settled) {
    scrollSettleTimer = window.setTimeout(finishNavigation, 200);
  }
}

function scrollToSection(target) {
  cancelNavigation();

  const top = target.id === "home"
    ? 0
    : Math.min(getMaxScroll(), Math.max(0, getLayoutTop(target) - getHeaderOffset()));

  const section = navSections.find((item) => item.target === target);

  if (section) {
    navigationTarget = { link: section.link, top, settled: false };
    setActiveLink(section.link);
  }

  window.scrollTo({
    top,
    behavior: reducedMotionQuery.matches ? "instant" : "smooth",
  });

  scheduleScrollUpdate();
  scheduleNavigationEnd();
}

internalLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = getInternalTarget(link.getAttribute("href"));
    if (!target) return;

    event.preventDefault();
    closeMenu();
    scrollToSection(target);
  });
});

function updateActiveSection() {
  if (!navSections.length) return;

  const scrollY = getScrollY();
  const maxScroll = getMaxScroll();

  if (navigationTarget) {
    if (navigationTarget.settled && Math.abs(scrollY - navigationTarget.top) > 3) {
      cancelNavigation();
    } else {
      if (!navigationTarget.link.classList.contains("active")) {
        setActiveLink(navigationTarget.link);
      }
      return;
    }
  }

  let activeLink = navSections[0].link;

  if (scrollY > 2 && maxScroll > 2) {
    if (scrollY >= maxScroll - 2) {
      activeLink = navSections[navSections.length - 1].link;
    } else {
      const offset = getHeaderOffset();
      const remaining = maxScroll - scrollY;
      const normalOffset = offset + 40;
      // Move the activation line lower near the end of the page.
      const endOffset = window.innerHeight - 48 - remaining;
      const activationPoint = scrollY + Math.max(normalOffset, endOffset);
      let closestTop = -Infinity;

      navSections.forEach(({ link, target }) => {
        const top = getLayoutTop(target);
        if (top <= activationPoint && top > closestTop) {
          closestTop = top;
          activeLink = link;
        }
      });
    }
  }

  if (!activeLink.classList.contains("active") ||
      activeLink.getAttribute("aria-current") !== "location") {
    setActiveLink(activeLink);
  }
}

function releaseNavigation() {
  if (!navigationTarget) return;
  cancelNavigation();
  scheduleScrollUpdate();
}

window.addEventListener("wheel", releaseNavigation, { passive: true });
window.addEventListener("touchstart", releaseNavigation, { passive: true });
window.addEventListener("keydown", (event) => {
  const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
  if (event.defaultPrevented || !scrollKeys.includes(event.key)) return;

  const target = event.target;
  if (target instanceof Element) {
    if (target.closest("input, textarea, select, [contenteditable='true']")) return;
    if (event.key === " " && target.closest("button, a")) return;
  }

  releaseNavigation();
});

// Theme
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
    console.warn("Theme konnte nicht im Local Storage gespeichert werden.", error);
  }
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-mode", isDark);

  if (themeBtn) {
    themeBtn.textContent = isDark ? "☀️" : "🌙";
    themeBtn.setAttribute("aria-label", isDark ? "Helles Theme aktivieren" : "Dunkles Theme aktivieren");
    themeBtn.setAttribute("aria-pressed", String(isDark));
  }
}

applyTheme(readSavedTheme() || "light");

themeBtn?.addEventListener("click", () => {
  const newTheme = document.body.classList.contains("dark-mode") ? "light" : "dark";
  saveTheme(newTheme);
  applyTheme(newTheme);
});

// Reveal animations
if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
  revealElements.forEach((element) => element.classList.add("show"));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("show");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  revealElements.forEach((element) => revealObserver.observe(element));
}

// Scroll and resize
function updateHeader() {
  header?.classList.toggle("scrolled", window.scrollY > 20);
}

function updateTopButton() {
  if (!topBtn) return;
  const isVisible = window.scrollY > 800;
  topBtn.classList.toggle("show", isVisible);
  topBtn.setAttribute("aria-hidden", String(!isVisible));
  topBtn.tabIndex = isVisible ? 0 : -1;
}

function handleScroll() {
  updateHeader();
  updateTopButton();
  updateActiveSection();
}

function scheduleScrollUpdate() {
  if (scrollFrame !== null) return;

  scrollFrame = window.requestAnimationFrame(() => {
    scrollFrame = null;
    handleScroll();
  });
}

window.addEventListener("scroll", () => {
  scheduleScrollUpdate();
  scheduleNavigationEnd();
}, { passive: true });

window.addEventListener("load", scheduleScrollUpdate);

window.addEventListener("resize", () => {
  document.body.classList.add("resizing");
  closeMenu();
  cancelNavigation();
  window.clearTimeout(resizeTimer);

  resizeTimer = window.setTimeout(() => {
    document.body.classList.remove("resizing");
    scheduleScrollUpdate();
  }, 180);
});

// Back to top
topBtn?.addEventListener("click", () => {
  closeMenu();
  const home = document.getElementById("home");
  if (home) scrollToSection(home);
});

handleScroll();
