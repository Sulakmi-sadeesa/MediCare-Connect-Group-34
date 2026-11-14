/*
 * MediCare Connect - Shared Patient Navigation
 * Loads navbar and sidebar on pages that contain
 * #navbar-container and #sidebar-container.
 */

(() => {
  "use strict";

  // ==========================================
  // LOAD INDIVIDUAL COMPONENT
  // ==========================================

  async function loadComponent(containerId, filePath) {
    const container = document.getElementById(containerId);

    if (!container) {
      return false;
    }

    const response = await fetch(filePath);

    if (!response.ok) {
      throw new Error(
        `Failed to load ${filePath}: HTTP ${response.status}`
      );
    }

    container.innerHTML = await response.text();

    return true;
  }


  // ==========================================
  // SET ACTIVE NAVIGATION LINK
  // ==========================================

  function setActiveNavigation() {
    const currentPage =
      window.location.pathname.split("/").pop() ||
      "index.html";

    const pageGroups = {
      "appointments_details.html": "appointments.html",
      "doctor_details.html": "doctors.html"
    };

    const activePage = pageGroups[currentPage] || currentPage;

    document.querySelectorAll(
      "#navbar-container a[href], #sidebar-container a[href]"
    ).forEach((link) => {
      const href = link.getAttribute("href");

      if (!href || href.startsWith("#")) {
        return;
      }

      const linkPage = href.split("?")[0].split("#")[0];

      const isActive = linkPage === activePage;

      link.classList.toggle("active", isActive);

      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }


  // ==========================================
  // INITIALIZE NAVBAR AND SIDEBAR
  // ==========================================

  function initializeNavigation() {
    const sidebar = document.getElementById("sidebar");

    const overlay =
      document.getElementById("sidebarOverlay");

    const menuToggle =
      document.getElementById("mobileMenuToggle");

    const closeButton =
      document.getElementById("sidebarClose");

    if (!sidebar) {
      return;
    }

    const mobileQuery =
      window.matchMedia("(max-width: 1050px)");


    // ==========================================
    // OPEN / CLOSE SIDEBAR
    // ==========================================

    function setSidebarOpen(isOpen) {
      const shouldOpen = isOpen && mobileQuery.matches;

      sidebar.classList.toggle("open", shouldOpen);

      if (overlay) {
        overlay.classList.toggle("active", shouldOpen);
      }

      if (menuToggle) {
        menuToggle.setAttribute(
          "aria-expanded",
          String(shouldOpen)
        );
      }

      document.body.classList.toggle(
        "mobile-sidebar-open",
        shouldOpen
      );
    }


    // ==========================================
    // MOBILE MENU TOGGLE
    // ==========================================

    menuToggle?.addEventListener("click", () => {
      setSidebarOpen(
        !sidebar.classList.contains("open")
      );
    });


    // ==========================================
    // SIDEBAR CLOSE BUTTON
    // ==========================================

    closeButton?.addEventListener("click", () => {
      setSidebarOpen(false);
    });


    // ==========================================
    // OVERLAY CLICK
    // ==========================================

    overlay?.addEventListener("click", () => {
      setSidebarOpen(false);
    });


    // ==========================================
    // ESCAPE KEY CLOSE
    // ==========================================

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    });


    // ==========================================
    // RESPONSIVE SCREEN CHANGE
    // ==========================================

    mobileQuery.addEventListener("change", () => {
      setSidebarOpen(false);
    });


    // ==========================================
    // CLOSE SIDEBAR ON NAVIGATION
    // ==========================================

    document.querySelectorAll(
      "#sidebar a[href]"
    ).forEach((link) => {
      link.addEventListener("click", () => {
        setSidebarOpen(false);
      });
    });


    // ==========================================
    // PATIENT LOGOUT
    // ==========================================

    const logoutLink =
      document.getElementById("logoutLink");

    logoutLink?.addEventListener("click", (event) => {
      event.preventDefault();

      // Clear patient authentication session
      sessionStorage.removeItem("medicare_token");
      sessionStorage.removeItem("medicare_user");

      // Redirect to login page
      window.location.replace("log_in.html");
    });

  }


  // ==========================================
  // LOAD NAVBAR AND SIDEBAR
  // ==========================================

  async function loadComponents() {
    try {
      await Promise.all([
        loadComponent(
          "navbar-container",
          "components/navbar.html"
        ),

        loadComponent(
          "sidebar-container",
          "components/sidebar.html"
        )
      ]);

      // Set active navigation links
      setActiveNavigation();

      // Initialize navigation functionality
      initializeNavigation();

      // Notify other scripts
      document.dispatchEvent(
        new CustomEvent("medicare:components-loaded")
      );

    } catch (error) {
      console.error(
        "MediCare navigation loading failed:",
        error
      );
    }
  }


  // ==========================================
  // INITIALIZE AFTER DOM READY
  // ==========================================

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      loadComponents,
      { once: true }
    );
  } else {
    loadComponents();
  }

})();
