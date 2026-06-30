// DOM helpers
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const loader = $("#loader");
const sidebar = $("#sidebar");
const menuToggle = $("#menuToggle");
const themeToggle = $("#themeToggle");
const scrollProgress = $("#scrollProgress");
const backToTop = $("#backToTop");
const navLinks = $$(".nav-link");
const revealSections = $$(".section-reveal");

function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons({
            attrs: {
                "aria-hidden": "true",
                focusable: "false",
            },
        });
    }
}

function updateThemeToggle() {
    const isDark = document.body.classList.contains("dark");
    const toggleText = $(".toggle-text", themeToggle);
    const toggleIcon = $(".toggle-orb [data-lucide]", themeToggle);

    if (toggleText) {
        toggleText.textContent = isDark ? "Light" : "Dark";
    }

    if (toggleIcon) {
        toggleIcon.setAttribute("data-lucide", isDark ? "sun" : "moon");
        refreshIcons();
    }
}

function setSidebarOpen(isOpen) {
    sidebar?.classList.toggle("open", isOpen);
    menuToggle?.setAttribute("aria-expanded", String(isOpen));
}

refreshIcons();

// Loading screen
window.addEventListener("load", () => {
    window.setTimeout(() => {
        loader?.classList.add("hidden");
    }, 650);
});

// Mobile sidebar
menuToggle?.addEventListener("click", () => {
    setSidebarOpen(!sidebar?.classList.contains("open"));
});

navLinks.forEach((link) => {
    link.addEventListener("click", () => {
        setSidebarOpen(false);
    });
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        setSidebarOpen(false);
    }
});

// Dark mode
const storedTheme = localStorage.getItem("dashboard-theme");
if (storedTheme === "dark") {
    document.body.classList.add("dark");
}
updateThemeToggle();

themeToggle?.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem(
        "dashboard-theme",
        document.body.classList.contains("dark") ? "dark" : "light"
    );
    updateThemeToggle();
    window.dispatchEvent(new CustomEvent("dashboard-theme-change"));
});

// Scroll progress and back-to-top
function updateScrollUi() {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;

    if (scrollProgress) {
        scrollProgress.style.width = `${progress}%`;
    }

    backToTop?.classList.toggle("visible", window.scrollY > 520);
}

window.addEventListener("scroll", updateScrollUi, { passive: true });
backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
updateScrollUi();

// Active navigation
const sectionObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            navLinks.forEach((link) => {
                link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
            });
        });
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
);

["overview", "kpis", "insights", "charts", "tables", "recommendations", "about"].forEach((id) => {
    const section = document.getElementById(id);
    if (section) sectionObserver.observe(section);
});

// Section reveal animations
const revealObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                revealObserver.unobserve(entry.target);
            }
        });
    },
    { threshold: 0.14 }
);

revealSections.forEach((section) => revealObserver.observe(section));

// KPI count-up animation
const counterObserver = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
        });
    },
    { threshold: 0.6 }
);

$$("[data-counter]").forEach((counter) => counterObserver.observe(counter));

function animateCounter(element) {
    const target = Number(element.dataset.counter || 0);
    const prefix = element.dataset.prefix || "";
    const suffix = element.dataset.suffix || "";
    const duration = 1200;
    const start = performance.now();
    const decimals = Number.isInteger(target) ? 0 : 2;

    function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = target * eased;

        element.textContent = `${prefix}${value.toFixed(decimals)}${suffix}`;

        if (progress < 1) {
            requestAnimationFrame(tick);
        } else {
            element.textContent = `${prefix}${target.toFixed(decimals)}${suffix}`;
        }
    }

    requestAnimationFrame(tick);
}

window.animateDashboardCounter = animateCounter;

// Table preview search
const tableSearch = $("#tableSearch");
tableSearch?.addEventListener("input", (event) => {
    const term = event.target.value.trim().toLowerCase();

    $$("tbody tr").forEach((row) => {
        row.style.display = row.textContent.toLowerCase().includes(term) ? "" : "none";
    });
});
