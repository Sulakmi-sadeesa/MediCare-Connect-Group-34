
async function loadComponents() {
  const components = [
    ["navbar-container", "components/navbar.html"],
    ["sidebar-container", "components/sidebar.html"]
  ];

  for (const [id, path] of components) {
    const container = document.getElementById(id);

    if (!container) {
      throw new Error(`Container not found: ${id}`);
    }

    const response = await fetch(path);

    if (!response.ok) {
      throw new Error(`Failed to load ${path}`);
    }

    container.innerHTML = await response.text();
  }

  initializeNavigation();
}

function initializeNavigation() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("overlay");
  const menuToggle = document.getElementById("menuToggle");
  const closeSidebarButton = document.getElementById("closeSidebar");
  const globalSearch = document.getElementById("globalSearch");

  const mobileBreakpoint = window.matchMedia("(max-width: 1050px)");

  if (!sidebar || !overlay || !menuToggle || !closeSidebarButton) {
    console.error("Navigation elements not found.");
    return;
  }

  let previousFocus = null;

  function openSidebar() {
    if (!mobileBreakpoint.matches) return;

    previousFocus = document.activeElement;

    sidebar.classList.add("open");
    overlay.classList.add("show");
    document.body.classList.add("sidebar-open");

    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close sidebar");

    closeSidebarButton.focus();
  }

  function closeSidebar(restoreFocus = true) {
    const wasOpen = sidebar.classList.contains("open");

    sidebar.classList.remove("open");
    overlay.classList.remove("show");
    document.body.classList.remove("sidebar-open");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open sidebar");

    if (
      wasOpen &&
      restoreFocus &&
      mobileBreakpoint.matches &&
      previousFocus
    ) {
      previousFocus.focus();
    }
  }

  menuToggle.addEventListener("click", () => {
    if (sidebar.classList.contains("open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  closeSidebarButton.addEventListener("click", () => {
    closeSidebar();
  });

  overlay.addEventListener("click", () => {
    closeSidebar();
  });

  document.addEventListener("keydown", event => {
    if (!sidebar.classList.contains("open")) return;

    if (event.key === "Escape") {
      closeSidebar();
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = [
      ...sidebar.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ].filter(element => element.getClientRects().length > 0);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      document.activeElement === last
    ) {
      event.preventDefault();
      first.focus();
    }
  });

  mobileBreakpoint.addEventListener("change", () => {
    if (!mobileBreakpoint.matches) {
      closeSidebar(false);
    }
  });

  sidebar.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => closeSidebar(false));
  });

  const signOutLink = sidebar.querySelector(".doctor-signout");
  signOutLink?.addEventListener("click", event => {
    event.preventDefault();
    ["medicare_token", "medicare_user"].forEach(key => {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    });
    window.location.replace(signOutLink.href);
  });

  const currentPage = window.location.pathname.split("/").pop();

  sidebar.querySelectorAll("a").forEach(link => {
    const linkPage = new URL(link.href).pathname.split("/").pop();

    link.classList.remove("active");
    link.removeAttribute("aria-current");

    if (linkPage === currentPage) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  if (globalSearch) {
    globalSearch.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        const query = event.target.value.trim();

        if (query) {
          window.location.href =
            "patient_search.html?q=" + encodeURIComponent(query);
        }
      }
    });
  }
}

window.componentsReady = loadComponents().catch(error => {
  console.error("Component loading error:", error);
});
