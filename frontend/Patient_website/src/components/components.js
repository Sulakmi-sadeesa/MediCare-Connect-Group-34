
async function loadComponents() {
  const components = [
    ["navbar-container", "components/navbar.html"],
    ["sidebar-container", "components/sidebar.html"]
  ];

  try {
    await Promise.all(
      components.map(async ([id, path]) => {
        const container = document.getElementById(id);

        if (!container) {
          throw new Error(`Container not found: ${id}`);
        }

        const response = await fetch(path);

        if (!response.ok) {
          throw new Error(`Failed to load: ${path}`);
        }

        container.innerHTML = await response.text();
      })
    );

    initializeNavigation();

  } catch (error) {
    console.error("Component loading error:", error);
  }
}


function initializeNavigation() {

  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");

  const mobileMenuToggle =
    document.getElementById("mobileMenuToggle");

  const logoToggle =
    document.getElementById("logoToggle");

  const sidebarClose =
    document.getElementById("sidebarClose");

  if (!sidebar || !overlay || !mobileMenuToggle || !sidebarClose) {
    console.error("Navigation elements not found");
    return;
  }

  function openSidebar() {
    sidebar.classList.add("open");
    overlay.classList.add("active");

    document.body.style.overflow = "hidden";
    mobileMenuToggle.setAttribute("aria-expanded", "true");
  }

  function closeSidebar() {
    sidebar.classList.remove("open");
    overlay.classList.remove("active");

    document.body.style.overflow = "";
    mobileMenuToggle.setAttribute("aria-expanded", "false");
  }

  // Hamburger menu
  mobileMenuToggle.addEventListener("click", () => {
    if (sidebar.classList.contains("open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  // Desktop logo button (optional)
  if (logoToggle) {
    logoToggle.addEventListener("click", () => {
      if (window.innerWidth <= 1050) {
        openSidebar();
      }
    });
  }

  // Close button
  sidebarClose.addEventListener("click", closeSidebar);

  // Overlay click
  overlay.addEventListener("click", closeSidebar);

  // Escape key
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSidebar();
    }
  });

  // Close when switching to desktop
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1050) {
      closeSidebar();
    }
  });

  // Highlight active page
  const currentPage =
    window.location.pathname.split("/").pop();

  document.querySelectorAll(".sidebar-menu a")
    .forEach(link => {
      link.classList.remove("active");

      const href = link.getAttribute("href");

      if (
        href === currentPage ||
        (currentPage === "appointment-details.html" &&
         href === "appointments.html")
      ) {
        link.classList.add("active");
      }
    });
}

document.addEventListener("DOMContentLoaded", loadComponents);
