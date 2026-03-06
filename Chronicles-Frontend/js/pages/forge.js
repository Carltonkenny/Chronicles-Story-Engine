/**
 * forge.js - The Generator Form logic, UI rendering for Fast API endpoints
 */
const forge = {
    async initOptions() {
        const data = await api.fetchOptions();
        if (!data) {
            ui.showToast("FastAPI Backend Offline. Please run python main.py", "error");
            return;
        }

        this.populateDropdown('culture', data.cultures);
        this.populateDropdown('timeline', data.timelines);
        this.populateDropdown('theme', data.themes);
    },

    populateDropdown(id, dataItems) {
        const select = document.getElementById(id);
        if (!select) return;

        // Remove old opts and set original placeholder text based on ID
        const placeholder = id === 'culture' ? 'Select Culture...' :
            id === 'timeline' ? 'Select Timeline...' : 'Select Theme...';
        select.innerHTML = `<option value="">${placeholder}</option>`;

        // Handle flat arrays returned directly from the FastAPI backend endpoint
        if (Array.isArray(dataItems)) {
            dataItems.forEach(item => {
                const opt = document.createElement('option');
                opt.value = item.value;
                opt.textContent = item.label;
                select.appendChild(opt);
            });
            return;
        }

        // Fallback for grouped items (optgroups)
        for (const [groupName, items] of Object.entries(dataItems)) {
            const optgroup = document.createElement('optgroup');
            optgroup.label = groupName;

            items.forEach(item => {
                const opt = document.createElement('option');
                opt.value = item.value;
                opt.textContent = item.label;
                optgroup.appendChild(opt);
            });

            select.appendChild(optgroup);
        }
    },

    getRandomValueFromSelect(selectId) {
        const select = document.getElementById(selectId);
        // Get all options that aren't empty ("Select...")
        const validOptions = Array.from(select.options).filter(
            opt => opt.value !== "" && opt.value !== "surprise"
        );
        const randomOpt = validOptions[Math.floor(Math.random() * validOptions.length)];
        return randomOpt.value;
    },

    triggerSurprise() {
        const cult = document.getElementById('culture');
        const time = document.getElementById('timeline');
        const theme = document.getElementById('theme');

        cult.value = this.getRandomValueFromSelect('culture');
        time.value = this.getRandomValueFromSelect('timeline');
        theme.value = this.getRandomValueFromSelect('theme');

        // Manually dispatch change event to update the Divining Context box
        cult.dispatchEvent(new Event('change'));
    },

    setupForm() {
        const form = document.getElementById('storyForm');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Collect Payload
            let finalCulture = document.getElementById('culture').value;
            let finalTimeline = document.getElementById('timeline').value;
            let finalTheme = document.getElementById('theme').value;

            // Failsafe in case Surprise Me was still in cache
            if (finalCulture === 'surprise') finalCulture = this.getRandomValueFromSelect('culture');
            if (finalTimeline === 'surprise') finalTimeline = this.getRandomValueFromSelect('timeline');
            if (finalTheme === 'surprise') finalTheme = this.getRandomValueFromSelect('theme');

            const payload = {
                seed_idea: document.getElementById('seed_idea').value,
                culture: finalCulture,
                timeline: finalTimeline,
                theme: finalTheme
            };

            // Reset UI
            document.getElementById('result-container').classList.remove('active');
            document.getElementById('selection-context').style.display = 'none'; // hide during load
            ui.setLoading(true, "Consulting the Chrono-Oracles...");

            try {
                const responseData = await api.generateStory(payload);

                // Keep original seed context for database saving
                responseData.metadata.seed_idea = payload.seed_idea;

                this.renderResult(responseData);

            } catch (err) {
                ui.showToast("Error generating story: " + err.message, "error");
            } finally {
                ui.setLoading(false);
            }
        });
    },

    // Setup Dropdown listener for dynamic context box
    setupContextBox() {
        const cult = document.getElementById('culture');
        const time = document.getElementById('timeline');
        const theme = document.getElementById('theme');
        const contextBox = document.getElementById('selection-context');
        const contextDesc = document.getElementById('context-desc');

        const updateContext = () => {
            const cv = cult.value, tv = time.value, thv = theme.value;
            if (!cv && !tv && !thv) {
                contextBox.style.display = 'none';
                return;
            }

            contextBox.style.display = 'block';
            let desc = "";

            if (cv === 'surprise' || tv === 'surprise' || thv === 'surprise') {
                desc = "You rolled the dice of fate. Preparing for absolute chaos.";
            } else {
                let parts = [];
                if (cv) parts.push(`the legacy of the **${cult.options[cult.selectedIndex].text}**`);
                if (tv) parts.push(`forged in the fires of the **${time.options[time.selectedIndex].text}**`);
                if (thv) parts.push(`driven by a deep underlying sense of **${theme.options[theme.selectedIndex].text}**`);

                desc = "Weaving " + parts.join(", ") + "... a unique synthesis of history and emotion.";
            }

            // basic markdown bold replacement
            contextDesc.innerHTML = desc.replace(/\*\*(.*?)\*\*/g, '<span style="color:var(--accent-gold);">$1</span>');
        };

        cult.addEventListener('change', updateContext);
        time.addEventListener('change', updateContext);
        theme.addEventListener('change', updateContext);
    },

    renderResult(data) {
        // Hydrate DOM
        document.getElementById('res-title').textContent = data.title;
        document.getElementById('res-culture').innerHTML = `🏛️ ${data.metadata.culture_display}`;
        document.getElementById('res-timeline').innerHTML = `⏳ ${data.metadata.timeline_display}`;
        document.getElementById('res-theme').innerHTML = `💭 ${data.metadata.theme_display}`;
        document.getElementById('res-setting').textContent = data.setting;
        document.getElementById('res-story').textContent = data.story;

        // Render Characters
        const charBox = document.getElementById('res-characters');
        charBox.innerHTML = data.characters.map(c => `<span class="char-tag">${c}</span>`).join('');

        // Prepare Media Object for exporting txt
        media.currentStoryTitle = data.title;
        media.currentStoryText = `Setting: ${data.setting}\n\n${data.story}`;

        // Inject Thematic Echo
        const themeRefl = document.getElementById('res-theme-reflection');
        if (themeRefl) themeRefl.textContent = data.theme_reflection || "The universe hums with an unspoken resonance.";

        // Initialize Audio Player
        if (data.metadata && data.metadata.story_hash) {
            media.renderAudioPlayer(data.metadata.story_hash);
        } else {
            console.warn("No story hash found for audio!");
        }

        // Render Image Gallery & Save
        this.renderImageGallery(data);

        // Show the payload!
        document.getElementById('result-container').classList.add('active');

        // Smooth scroll to results
        setTimeout(() => document.getElementById('result-container').scrollIntoView({ behavior: 'smooth' }), 300);
    },

    async renderImageGallery(data) {
        const settingImgGrid = document.getElementById('res-setting-img');
        const charImgGrid = document.getElementById('res-characters-imgs');

        if (!data.metadata || !data.metadata.story_hash) return;

        // 1. Array of witty loading phrases for dynamic high-tech feel
        const wittyPhrases = [
            "Accessing top-secret personnel files...",
            "Synthesizing biological traits...",
            "Bribing informants for facial composites...",
            "Decrypting planetary security cameras...",
            "Running DNA sequences through the mainframe...",
            "Consulting ancient prophecies for physical descriptions...",
            "Hacking the orbital spy satellite...",
            "Interviewing traumatized witnesses...",
            "Reconstructing armor from battlefield debris...",
            "Triangulating genetic markers...",
            "Translating forbidden grimoires into visual data...",
            "Scanning the multiverse for exact matches...",
            "Paying off the local guild for blueprints..."
        ];

        // Function to get a random witty phrase
        const getRandomPhrase = () => wittyPhrases[Math.floor(Math.random() * wittyPhrases.length)];

        // 2. Show elegant loading skeletons
        if (settingImgGrid) {
            settingImgGrid.innerHTML = `
                <div class="witty-loader-container" style="width:100%;">
                    <div class="spinner active" style="margin-bottom:1rem; width:40px; height:40px;"></div>
                    <div class="witty-loader-text" id="setting-loader-text">${getRandomPhrase()}</div>
                </div>
            `;
        }

        if (charImgGrid && data.characters && data.characters.length > 0) {
            charImgGrid.innerHTML = `
                <div class="witty-loader-container" style="grid-column: 1 / -1;">
                    <div class="spinner active" style="margin-bottom:1rem; width:40px; height:40px;"></div>
                    <div class="witty-loader-text" id="char-loader-text">${getRandomPhrase()}</div>
                </div>
            `;
        }

        // Cycle text every 3 seconds for that premium high-tech feel
        const loaderInterval = setInterval(() => {
            const setLoader = document.getElementById('setting-loader-text');
            const charLoader = document.getElementById('char-loader-text');
            if (setLoader) setLoader.textContent = getRandomPhrase();
            if (charLoader) charLoader.textContent = getRandomPhrase();
        }, 3000);

        let imageResult = null;

        try {
            // 3. Call the backend concurrently!
            imageResult = await api.generateImages({
                story_hash: data.metadata.story_hash,
                story_data: data
            });

            clearInterval(loaderInterval); // Stop cycling text

            // 4. PRELOAD IMAGES BEFORE SHIFTING DOM (The "All-at-Once" Reveal)
            // We create a promise mapping that resolves only when the image `onload` fires
            const preloadImage = (url) => {
                return new Promise((resolve, reject) => {
                    const img = new Image();
                    img.onload = () => resolve(url);
                    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
                    img.src = url;
                });
            };

            const promises = [];

            if (imageResult.setting && imageResult.setting.url) {
                promises.push(preloadImage(imageResult.setting.url).catch(e => console.warn(e)));
            }

            if (imageResult.characters) {
                imageResult.characters.forEach(char => {
                    if (char.url) promises.push(preloadImage(char.url).catch(e => console.warn(e)));
                });
            }

            // Wait for ALL image files to physically download to the browser memory
            await Promise.all(promises);

            // 5. Render real images SIMULTANEOUSLY
            if (settingImgGrid) {
                if (imageResult.setting && imageResult.setting.url) {
                    settingImgGrid.innerHTML = this.buildImageCard(imageResult.setting.url, "Setting Overview", "100%");
                } else {
                    settingImgGrid.innerHTML = '<p style="color:var(--text-muted);">No setting visual generated.</p>';
                }
            }

            if (charImgGrid) {
                charImgGrid.innerHTML = ''; // Clear witty loader
                if (imageResult.characters && imageResult.characters.length > 0) {
                    imageResult.characters.forEach((charObject, ix) => {
                        const rawName = data.characters[ix] ? data.characters[ix].split(':')[0] : `Character ${ix + 1}`;
                        charImgGrid.innerHTML += this.buildImageCard(charObject.url, rawName, "100%"); // Width governed by CSS Grid now
                    });
                } else {
                    charImgGrid.innerHTML = '<p style="color:var(--text-muted);">No character portraits generated.</p>';
                }
            }
        } catch (err) {
            clearInterval(loaderInterval);
            console.error("Image generation failed:", err);
            const errorHtml = `<div style="padding:1rem; border:1px solid #ef4444; border-radius:8px; color:#ef4444; background:rgba(239, 68, 68, 0.1);">❌ Failed to generate visuals: ${err.message}</div>`;
            if (settingImgGrid) settingImgGrid.innerHTML = errorHtml;
            if (charImgGrid) charImgGrid.innerHTML = '';
        }

        // 4. Save to Database exactly as the Generation flow finishes entirely!
        this.saveStoryToLibrary(data, imageResult);
    },

    async saveStoryToLibrary(data, imageResult) {
        if (!appAuth.session) {
            console.log("Guest Mode: Story generated but not saved to Cloud.");
            ui.showToast("Guest Mode: Log in to save your stories forever.", "info");
            return;
        }

        try {
            ui.showToast("Saving to Library...", "success");

            const userId = appAuth.session.user.id;
            const settingUrl = imageResult?.setting?.url || null;

            // Optional: The Audio MP3 URL is predictable by our cache endpoint
            const audioUrl = `${API_BASE}/api/audio/${data.metadata.story_hash}.mp3`;

            const sb = appAuth.getInstance();
            if (!sb) {
                ui.showToast("Database not connected.", "error");
                return;
            }

            // 1. Insert Story
            const { error: storyError } = await sb.from('stories').insert({
                story_hash: data.metadata.story_hash,
                user_id: userId,
                title: data.title,
                seed_idea: data.metadata.seed_idea || "Surprise Idea",
                culture: data.metadata.culture,
                timeline: data.metadata.timeline,
                theme: data.metadata.theme,
                setting_text: data.setting,
                narrative_text: data.story,
                theme_reflection: data.theme_reflection,
                word_count: data.word_count,
                audio_url: audioUrl,
                setting_image_url: settingUrl,
                visual_prompts: imageResult || null
            });

            if (storyError) throw storyError;

            // 2. Insert Characters dynamically
            if (imageResult && imageResult.characters && imageResult.characters.length > 0) {
                const charInserts = imageResult.characters.map((charObj, index) => ({
                    story_hash: data.metadata.story_hash,
                    name: data.characters[index] ? data.characters[index].split(':')[0] : `Chr_${index}`,
                    descriptor: data.characters[index] || null,
                    image_url: charObj.url || null
                }));
                const { error: charError } = await sb.from('characters').insert(charInserts);
                if (charError) console.warn("Character save error:", charError);
            }

            ui.showToast("✨ Story saved securely to your Cloud Library!", "success");

        } catch (err) {
            console.error("Database Save Error:", err);
            ui.showToast("Failed to save to cloud: " + err.message, "error");
        }
    },

    buildImageCard(url, label, minWidth) {
        return `
            <div class="story-card" style="position:relative; min-width: ${minWidth || '300px'}; cursor: pointer;" onclick="ui.openLightbox('${url}')">
                <img src="${url}" class="story-card-img" style="height: 300px;" alt="${label}" loading="lazy" onerror="this.src=''; this.alt='Image Failed to Load...'">
                <div class="story-card-body" style="background:rgba(0,0,0,0.7); position:absolute; bottom:0; width:100%; padding:0.8rem;">
                    <span class="story-card-title" style="font-size:1rem;">${label}</span>
                </div>
            </div>
        `;
    }
};
