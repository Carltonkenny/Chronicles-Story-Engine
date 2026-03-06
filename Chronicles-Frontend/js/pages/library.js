/**
 * library.js - Handles fetching and rendering saved stories from Supabase
 * Domain: /js/pages/library.js
 * Responsibility: ONLY the My Archives / Library view with Premium Modal UI
 */
const library = {
    viewMode: "cards",
    currentPage: 0,
    itemsPerPage: 11,
    storiesCache: {}, // Keyed by story_hash for O(1) performance
    isLoading: false, // Traffic controller

    setViewMode(mode) {
        this.viewMode = mode;
        const cardsBtn = document.getElementById("toggle-cards");
        const galleryBtn = document.getElementById("toggle-gallery");

        if (cardsBtn && galleryBtn) {
            cardsBtn.classList.toggle("active", mode === "cards");
            cardsBtn.style.background = mode === "cards" ? "var(--accent-gold)" : "transparent";
            cardsBtn.style.color = mode === "cards" ? "#000" : "var(--text-color)";
            galleryBtn.classList.toggle("active", mode === "gallery");
            galleryBtn.style.background = mode === "gallery" ? "var(--accent-gold)" : "transparent";
            galleryBtn.style.color = mode === "gallery" ? "#000" : "var(--text-color)";
        }

        const gridData = Object.values(this.storiesCache);
        if (gridData.length > 0) {
            const grid = document.getElementById("library-grid");
            grid.innerHTML = "";
            this.renderGrid(gridData);
        }
    },

    async loadLibrary(reset = true, onlyFavs = false) {
        if (this.isLoading && !reset) return; // Prevent pagination overlap
        this.isLoading = true;

        const grid = document.getElementById("library-grid");
        const guard = document.getElementById("auth-guard");
        const sb = appAuth.getInstance();

        if (!appAuth.session || !sb) {
            this.isLoading = false;
            grid.style.display = "none";
            guard.style.display = "flex";
            this.removeLoadMoreBtn();
            return;
        }

        if (reset) {
            this.currentPage = 0;
            this.storiesCache = {};
            if (grid) grid.innerHTML = "";
            this.removeLoadMoreBtn();
        }

        if (guard) guard.style.display = "none";
        if (grid) grid.style.display = "grid";

        const spid = `spinner-${Date.now()}`;
        const userId = appAuth.session.user.id;
        const cacheKey = `chronicles_lib_${userId}`;

        if (reset) {
            const cachedData = localStorage.getItem(cacheKey);
            if (cachedData) {
                try {
                    const parsed = JSON.parse(cachedData);
                    // FORCE TRANSITION: If old cache was an array, convert to object
                    if (Array.isArray(parsed)) {
                        this.storiesCache = {};
                        parsed.forEach(item => { if (item.story_hash) this.storiesCache[item.story_hash] = item; });
                    } else {
                        this.storiesCache = parsed || {};
                    }
                    this.renderGrid(Object.values(this.storiesCache));
                    ui.showToast("Retrieving secure archives...", "info");
                } catch (e) {
                    this.storiesCache = {};
                }
            } else {
                grid?.insertAdjacentHTML("beforeend", `<div id="${spid}" class="spinner active" style="margin:2rem auto; grid-column:1/-1;"></div>`);
            }
        }

        try {
            const startRange = this.currentPage * (this.itemsPerPage + 1);
            const endRange = startRange + this.itemsPerPage;

            const fetchQuery = onlyFavs
                ? "*, characters(*), favorites!inner(story_hash)"
                : "*, characters(*), favorites(story_hash)";

            const { data, error } = await sb
                .from("stories")
                .select(fetchQuery)
                .order("created_at", { ascending: false })
                .range(startRange, endRange);

            if (error) throw error;
            document.getElementById(spid)?.remove();

            if (data && data.length > 0) {
                data.forEach(item => {
                    item.is_favorite = item.favorites && item.favorites.length > 0;
                    // Standard merging - will overwrite duplicates
                    this.storiesCache[item.story_hash] = { ...this.storiesCache[item.story_hash], ...item };
                });

                if (reset) {
                    if (grid) grid.innerHTML = "";
                    this.renderGrid(Object.values(this.storiesCache));
                } else {
                    this.renderGrid(data);
                }

                localStorage.setItem(cacheKey, JSON.stringify(this.storiesCache));

                if (data.length > this.itemsPerPage) this.renderLoadMoreBtn();
                else this.removeLoadMoreBtn();
            } else if (reset) {
                if (grid) grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:var(--text-muted); padding:4rem;">
                    <h3 style="color:var(--accent-gold);">Archive Node Empty</h3>
                    <p>${onlyFavs ? "No items have been favorited yet." : "No stories detected in your cloud sector."}</p>
                </div>`;
            }
        } catch (err) {
            console.error("Library sync failure:", err);
        } finally {
            this.isLoading = false;
        }
    },

    renderGrid(stories) {
        const grid = document.getElementById("library-grid");

        if (this.viewMode === "gallery") {
            let allImages = [];
            stories.forEach((story) => {
                if (story.setting_image_url) {
                    allImages.push({
                        url: story.setting_image_url,
                        story: story,
                        type: "Setting",
                        title: "The World",
                    });
                }
                if (story.characters && Array.isArray(story.characters)) {
                    story.characters.forEach((c) => {
                        if (c.image_url) {
                            allImages.push({
                                url: c.image_url,
                                story: story,
                                type: "Character",
                                title: c.name,
                            });
                        }
                    });
                }
            });

            if (allImages.length === 0 && grid.innerHTML === "") {
                grid.innerHTML =
                    '<div style="grid-column: 1 / -1; text-align:center; color: var(--text-muted); padding: 3rem;">No visual art woven yet.</div>';
                return;
            }

            grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(200px, 1fr))";
            grid.style.gap = "1.5rem";

            allImages.forEach((imgData) => {
                const div = document.createElement("div");
                div.className = "gallery-item";
                div.style.cssText =
                    "overflow: hidden; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); cursor: zoom-in; position: relative; width: 100%; aspect-ratio: 1/1; box-shadow: 0 4px 20px rgba(0,0,0,0.5);";

                div.innerHTML = `
                <img src="${imgData.url}" style="width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1); opacity: 0.9;" 
                        onmouseover="this.style.transform='scale(1.1)'; this.style.opacity='1';" 
                        onmouseout="this.style.transform='scale(1)'; this.style.opacity='0.9';" 
                        alt="Gallery Art">
                <div style="position: absolute; bottom: 0; left: 0; width: 100%; background: linear-gradient(0deg, rgba(0,0,0,0.9) 0%, transparent 100%); padding: 1.5rem 1rem 0.75rem; pointer-events: none; display: flex; flex-direction: column; gap: 0.25rem;">
                    <span style="font-size: 0.7rem; text-transform: uppercase; letter-spacing: 1px; color: var(--accent-gold); font-weight: bold;">${imgData.type}</span>
                    <span style="font-size: 1rem; color: #fff; font-family: var(--font-heading); text-shadow: 0 2px 4px rgba(0,0,0,0.8);">${imgData.title}</span>
                </div>
                `;
                // Clicking an image in the gallery opens the modal for the parent story
                div.onclick = () => this.showStoryDetail(imgData.story);
                grid.appendChild(div);
            });
            return;
        }

        // Reset back to standard card layout for "Chronicles" view
        grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(280px, 1fr))";
        grid.style.gap = "2rem";

        stories.forEach((story) => {
            const card = document.createElement("div");
            card.className = "library-card glass-panel";
            if (story.is_favorite) card.classList.add("favorited");

            const imgUrl = story.setting_image_url || "";
            const date = new Date(story.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
            });

            card.innerHTML = `
                <div class="library-card-actions">
                    <button class="btn-icon star-btn ${story.is_favorite ? 'active' : ''}" 
                            onclick="event.stopPropagation(); library.toggleStoryFavorite('${story.story_hash}', this)" 
                            title="Favorite">${story.is_favorite ? '⭐' : '☆'}</button>
                    <button class="btn-icon" onclick="event.stopPropagation(); library.copyStory('${story.story_hash}')" title="Copy Details">🔗</button>
                    <button class="btn-icon" onclick="event.stopPropagation(); library.deleteStory('${story.id}')" title="Delete Story">🗑️</button>
                </div>
                ${imgUrl ? `<img src="${imgUrl}" alt="${story.title}" class="story-card-img" onerror="this.style.display='none'">` : '<div style="height:200px; background:linear-gradient(135deg, rgba(198,168,124,0.2), transparent); border-radius:12px 12px 0 0;"></div>'}
                <div class="story-card-body">
                    <h4 class="story-card-title" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${story.title}</h4>
                    <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.5rem;">
                        <span class="meta-chip" style="font-size:0.7rem;">🏛️ ${story.culture || "?"}</span>
                        <span class="meta-chip" style="font-size:0.7rem;">⏳ ${story.timeline || "?"}</span>
                        <span class="meta-chip" style="font-size:0.7rem;">💭 ${story.theme || "?"}</span>
                    </div>
                    <p class="story-card-meta" style="margin:0;">${date} · ${story.word_count || "?"} words</p>
                </div>
            `;

            // Click to expand story into modal
            card.onclick = () => this.showStoryDetail(story);

            grid.appendChild(card);
        });
    },

    async toggleStoryFavorite(hash, btn) {
        const sb = appAuth.getInstance();
        if (!sb || !appAuth.session) return;

        const userId = appAuth.session.user.id;
        const isFav = btn.classList.contains('active');
        const newState = !isFav;

        // 1. Optimistic UI Updates
        btn.classList.toggle('active', newState);
        btn.textContent = newState ? '⭐' : '☆';

        // Keyed lookup: Instant performance
        if (this.storiesCache[hash]) {
            this.storiesCache[hash].is_favorite = newState;
        }

        try {
            // 2. Relational-Only Toggle (Single Source of Truth)
            if (newState) {
                const { error: favError } = await sb.from('favorites').insert({
                    user_id: userId,
                    story_hash: hash
                });
                if (favError && favError.code !== '23505') throw favError;
            } else {
                const { error: delError } = await sb.from('favorites').delete().eq('user_id', userId).eq('story_hash', hash);
                if (delError) throw delError;
            }
        } catch (err) {
            console.error("Relational Sync Failure:", err);
            ui.showToast(`Sync Error: ${err.message}`, "error");
        }
    },

    toggleFilterFavorites() {
        const btn = document.getElementById('toggle-favorites');
        const isActive = btn.classList.toggle('active');

        btn.style.background = isActive ? 'var(--accent-gold)' : 'transparent';
        btn.style.color = isActive ? '#000' : 'var(--text-color)';

        // Professional Server-Side Querying
        this.loadLibrary(true, isActive);
    },

    renderLoadMoreBtn() {
        this.removeLoadMoreBtn();
        const container = document
            .getElementById("view-library")
            .querySelector(".container");
        const btnDiv = document.createElement("div");
        btnDiv.id = "library-load-more";
        btnDiv.style.cssText =
            "text-align: center; margin-top: 2rem; padding-bottom: 2rem;";
        btnDiv.innerHTML = `<button class="btn btn-outline" onclick="library.loadNextPage()">Load More Lore</button>`;
        container.appendChild(btnDiv);
    },

    removeLoadMoreBtn() {
        const btn = document.getElementById("library-load-more");
        if (btn) btn.remove();
    },

    loadNextPage() {
        this.currentPage++;
        this.loadLibrary(false);
    },

    async deleteStory(id) {
        if (
            !window.confirm(
                "Are you sure you want to banish this lore to the void? This cannot be undone.",
            )
        )
            return;

        const sb = appAuth.getInstance();
        if (!sb) return;

        try {
            const { error } = await sb.from("stories").delete().eq("id", id);
            if (error) throw error;
            ui.showToast("Story deleted from Archives.", "info");
            this.loadLibrary(true); // reload grid
        } catch (err) {
            console.error("Delete error:", err);
            ui.showToast("Failed to delete story: " + err.message, "error");
        }
    },

    async copyStory(hash) {
        const story = this.storiesCache[hash];
        if (!story) {
            ui.showToast("Lore not found in mission cache.", "error");
            return;
        }

        const text = `📜 ${story.title}\n🏛️ ${story.culture} | ⏳ ${story.timeline} | 💭 ${story.theme}\n\n${story.narrative_text?.substring(0, 250)}...`;
        try {
            await navigator.clipboard.writeText(text);
            ui.showToast("Lore snippet copied to clipboard!", "success");
        } catch (err) {
            ui.showToast("Biometric access denied: Clipboard failed.", "error");
        }
    },

    showStoryDetail(story) {
        const modal = document.getElementById("library-modal");
        if (!modal) return;

        document.getElementById("lm-title").textContent = story.title;
        document.getElementById("lm-meta").innerHTML = `
            <span class="meta-chip">🏛️ ${story.culture || ""}</span>
            <span class="meta-chip">⏳ ${story.timeline || ""}</span>
            <span class="meta-chip">💭 ${story.theme || ""}</span>
        `;
        document.getElementById("lm-setting").textContent =
            story.setting_text || "";
        document.getElementById("lm-story").textContent =
            story.narrative_text || "";

        // Sync media state so the Export TXT button works natively inside the modal
        if (typeof media !== "undefined") {
            media.currentStoryTitle = story.title;
            media.currentStoryText = story.narrative_text;
        }

        const themeRefl = document.getElementById("lm-theme-reflection");
        if (themeRefl) themeRefl.textContent = story.theme_reflection || "";

        const settingImgGrid = document.getElementById("lm-setting-img");
        if (settingImgGrid) {
            if (story.setting_image_url) {
                settingImgGrid.innerHTML = `<img src="${story.setting_image_url}" class="modal-img-main" alt="Setting" style="cursor: zoom-in;" onclick="ui.openLightbox('${story.setting_image_url}')">`;
            } else {
                settingImgGrid.innerHTML = "";
            }
        }

        // Characters injection
        const charContainer = document.getElementById("lm-characters");
        if (charContainer) {
            if (story.characters && story.characters.length > 0) {
                charContainer.innerHTML = story.characters
                    .map(
                        (c) => `
                    <div class="modal-char-card">
                        ${c.image_url ? `<img src="${c.image_url}" alt="${c.name}" style="cursor: zoom-in;" onclick="ui.openLightbox('${c.image_url}')">` : `<div class="char-placeholder">👤</div>`}
                        <div>
                            <h5>${c.name}</h5>
                            <p>${c.descriptor || ""}</p>
                        </div>
                    </div>
                `,
                    )
                    .join("");
            } else {
                charContainer.innerHTML =
                    '<p style="color:var(--text-muted); font-style:italic;">No prominent characters recorded.</p>';
            }
        }

        // Audio Injection (Predictive Predictive Pathing for legacy stories)
        const audioContainer = document.getElementById("lm-audio");
        if (audioContainer) {
            // If DB link is missing, reconstruct it from the story_hash (Archive Protocol)
            const audioUrl = story.audio_url || `${ui.API_BASE || 'https://chronicles-engine.onrender.com'}/api/audio/${story.story_hash}.mp3`;

            const safeTitle = story.title.replace(/'/g, "\\'");
            audioContainer.innerHTML = `<button class="btn btn-outline" onclick="media.playAmbientAudio('${audioUrl}', '${safeTitle}')" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem; border-color: var(--accent-gold); color: var(--accent-gold);">▶️ Play Global Audio Narrative</button>`;
        }

        // Reset Zen Mode on Open
        this.toggleZenMode(false);

        modal.classList.add("active");
        document.body.style.overflow = "hidden"; // prevent background scrolling
    },

    toggleZenMode(forceState = null) {
        const modal = document.getElementById("library-modal");
        const body = document.getElementById("lm-story");
        const sectionsToHide = modal.querySelectorAll(
            ".modal-section:not(#zen-target)",
        );
        const btn = document.getElementById("zen-mode-btn");

        if (!modal || !body) return;

        // Target specifically the story section
        document.getElementById("lm-story").parentElement.id = "zen-target";

        const isZen =
            forceState !== null
                ? forceState
                : !modal.classList.contains("zen-mode-active");

        if (isZen) {
            modal.classList.add("zen-mode-active");

            // Layout Adjustments for Zen
            body.style.fontFamily = "Georgia, serif";
            body.style.fontSize = "1.2rem";
            body.style.lineHeight = "2";
            body.style.maxWidth = "700px";
            body.style.margin = "0 auto";

            // Hide Extra Distractions
            sectionsToHide.forEach((s) => (s.style.display = "none"));
            document.getElementById("lm-meta").style.display = "none";
            if (btn) {
                btn.innerHTML = "🧘 Exit Zen";
                btn.style.color = "var(--accent-gold)";
            }
        } else {
            modal.classList.remove("zen-mode-active");

            // Restore Original Layout
            body.style.fontFamily = "";
            body.style.fontSize = "";
            body.style.lineHeight = "";
            body.style.maxWidth = "";
            body.style.margin = "";

            // Show Distractions
            sectionsToHide.forEach((s) => (s.style.display = "block"));
            document.getElementById("lm-meta").style.display = "flex";
            if (btn) {
                btn.innerHTML = "🧘 Zen Mode";
                btn.style.color = "";
            }
        }
    },

    closeModal() {
        const modal = document.getElementById("library-modal");
        if (modal) {
            modal.classList.remove("active");
            document.body.style.overflow = "";
        }
    },
};
