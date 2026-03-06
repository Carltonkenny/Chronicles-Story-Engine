/**
 * app.js - Application Entry Point & Custom Router
 */
const app = {
  // Basic SPA Router
  switchTab(tabId) {
    // 1. Update Navigation UI
    document.querySelectorAll(".nav-link").forEach((el) => {
      el.classList.remove("active");
    });
    const targetNav = document.getElementById(`nav-${tabId}`);
    if (targetNav) targetNav.classList.add("active");

    // 2. Toggle Physical Visibility (Hard Switch for Stability)
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.remove("active");
    });

    const targetView = document.getElementById(`view-${tabId}`);
    if (targetView) targetView.classList.add("active");

    // 3. Tab Logic Hook (Only fire when switched)
    if (tabId === "library") {
      library.loadLibrary();
    } else if (tabId === "profile") {
      if (typeof profile !== 'undefined') profile.loadProfile();
    }

    // 4. SMART VIEWPORT SCROLLING (Seamless Focus)
    setTimeout(() => {
      let targetElement = null;
      let offset = 120; // Default breathing space

      if (tabId === "forge") {
        targetElement = document.getElementById("storyForm");
      } else if (tabId === "library") {
        targetElement = document.querySelector("#view-library .library-header");
      } else if (tabId === "profile") {
        targetElement = document.querySelector("#view-profile .library-header");
        offset = 140; // Extra space for the dossier header
      }

      if (targetElement) {
        const bodyRect = document.body.getBoundingClientRect().top;
        const elementRect = targetElement.getBoundingClientRect().top;
        const elementPosition = elementRect - bodyRect;
        const offsetPosition = elementPosition - offset;

        window.scrollTo({ top: offsetPosition, behavior: "smooth" });
      } else {
        // Default top-down scroll for Landing
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 100);
  },

  async loadSharedStory(hash) {
    const sb = appAuth.getInstance();
    if (!sb) {
      ui.showToast("Cannot connect to cloud archives.", "error");
      return;
    }

    try {
      ui.showToast("Decrypting shared reality...", "info");

      // We need anon access, Supabase automatically handles it
      const { data, error } = await sb
        .from("stories")
        .select("*, characters(*)")
        .eq("story_hash", hash)
        .single();

      if (error) throw error;
      if (!data) throw new Error("Lore not found.");

      // Open the library modal
      library.showStoryDetail(data);

      // Tweak the modal for read-only dedicated view
      const modal = document.getElementById("library-modal");
      modal.style.background = "rgba(5, 5, 5, 1)"; // Solidify background
      const closeBtn = modal.querySelector(".modal-close");
      if (closeBtn) closeBtn.style.display = "none"; // Lock them in

      // Add a "Try Chronicles" CTA at the bottom
      if (!document.getElementById("try-chronicles-btn")) {
        const promoBtn = document.createElement("div");
        promoBtn.style.cssText =
          "text-align: center; margin-top: 3rem; padding-top: 2rem; border-top: 1px solid rgba(255,255,255,0.1);";
        promoBtn.innerHTML = `
                    <p style="color:var(--text-muted); margin-bottom: 1rem;">This story was generated entirely by AI.</p>
                    <button class="btn btn-primary" onclick="window.location.href='/?utm_source=shared_story'" style="padding: 1rem 2rem; font-size: 1.1rem;">
                        Forge Your Own Reality on Chronicles Engine
                    </button>
                `;
        document.querySelector(".modal-content").appendChild(promoBtn);
      }

      // Engage zen mode immediately for maximum reader impact
      setTimeout(() => {
        library.toggleZenMode(true);
      }, 100);
    } catch (err) {
      console.error("Shared story fetch error:", err);
      ui.showToast(
        "Failed to load shared lore. It may have been deleted.",
        "error",
      ); // Fallback
      document.querySelector(".navbar").style.display = "flex";
      this.switchTab("landing");
    }
  },

  async init() {
    console.log("Chronicles UI Starting...");

    // 1. Initialize Auth State
    try {
      await appAuth.init();

      // Global Session Listener (Robust Auth Bridge)
      const sb = appAuth.getInstance();
      if (sb) {
        sb.auth.onAuthStateChange((event, session) => {
          console.log(`Auth System Alert: ${event}`);

          // Ensure session in appAuth is perfectly synced
          appAuth.session = session;
          appAuth.updateNavState();

          // If we are currently on the Library or Profile, we must FORCE a refresh
          const activeView = document.querySelector(".view-section.active");
          if (activeView) {
            const viewId = activeView.id;
            if (viewId === "view-library") library.loadLibrary();
            if (viewId === "view-profile" && typeof profile !== 'undefined') profile.loadProfile();
          }
        });
      }
    } catch (e) {
      console.error("Auth init error:", e);
    }

    // --- SHARED URL PORTAL LOGIC ---
    const urlParams = new URLSearchParams(window.location.search);
    const sharedHash = urlParams.get("story");
    if (sharedHash) {
      // Hide everything else immediately
      const navbar = document.querySelector(".navbar");
      if (navbar) navbar.style.display = "none";
      document.getElementById("view-landing").style.display = "none";
      document.getElementById("view-forge").style.display = "none";
      document.getElementById("view-library").style.display = "none";
      document.body.style.background = "#050505";

      this.loadSharedStory(sharedHash);
      return; // Halt normal boot sequence
    }
    // --------------------------------

    // 2. Fetch Form Options (FastAPI Enum Data)
    try {
      await forge.initOptions();
    } catch (e) {
      console.error("Forge init error:", e);
    }

    // 3. Attach Form Submit Listener
    try {
      forge.setupForm();
    } catch (e) {
      console.error("Forge setup error:", e);
    }

    // Default to the landing page first impression
    this.switchTab("landing");

    // 4. Start the Hero Carousel
    try {
      heroCarousel.init();
    } catch (e) {
      console.error("Hero carousel init error:", e);
    }
  },
};

// Bootstrap when DOM loads
document.addEventListener("DOMContentLoaded", () => {
  app.init();
});
