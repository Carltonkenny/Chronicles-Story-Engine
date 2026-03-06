/**
 * Chronicles Image Gallery Component
 * ===================================
 * Loads and displays AI-generated images for stories.
 * 
 * Usage:
 *   const gallery = new ImageGallery('gallery-container-id');
 *   gallery.loadImages(storyHash, storyData);
 * 
 * Images are generated on-demand via POST /api/generate-images
 * and displayed with shimmer placeholders while loading.
 */

class ImageGallery {
    /**
     * Initialize image gallery.
     * @param {string} containerId - ID of container element
     */
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error('[ImageGallery] Container not found:', containerId);
            return;
        }

        this.isLoading = false;
        this.render();
    }

    /**
     * Render gallery HTML structure.
     */
    render() {
        this.container.innerHTML = `
            <div class="image-gallery">
                <!-- Setting Image -->
                <div class="setting-section">
                    <div class="setting-image-container">
                        <div class="setting-placeholder">
                            <div class="shimmer"></div>
                        </div>
                        <img class="setting-image" alt="Story scene" />
                        <div class="setting-caption">🏛️ Scene visualization</div>
                    </div>
                </div>

                <!-- Character Portraits -->
                <div class="characters-section">
                    <h3 class="section-title">👥 Characters</h3>
                    <div class="characters-grid"></div>
                </div>
            </div>
        `;

        this.settingImage = this.container.querySelector('.setting-image');
        this.settingPlaceholder = this.container.querySelector('.setting-placeholder');
        this.settingCaption = this.container.querySelector('.setting-caption');
        this.charactersGrid = this.container.querySelector('.characters-grid');
    }

    /**
     * Load images for a story.
     * @param {string} storyHash - Story hash from API response
     * @param {object} storyData - Full story data object
     */
    async loadImages(storyHash, storyData) {
        if (this.isLoading) return;

        this.isLoading = true;
        this.container.style.display = 'block';

        console.log('[ImageGallery] Loading images for story:', storyHash);

        try {
            // Use absolute URL since frontend may be on different port
            const apiUrl = 'http://localhost:2000/api/generate-images';
            console.log('[ImageGallery] Calling API:', apiUrl);

            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    story_hash: storyHash,
                    story_data: storyData
                })
            });

            console.log('[ImageGallery] API response status:', response.status);

            if (!response.ok) {
                throw new Error(`API returned ${response.status}: ${response.statusText}`);
            }

            const results = await response.json();
            console.log('[ImageGallery] Received results:', results);

            if (results.setting) {
                this.loadSettingImage(results.setting);
            }

            if (results.characters && results.characters.length > 0) {
                this.loadCharacterImages(results.characters);
            }

        } catch (error) {
            console.error('[ImageGallery] Failed to load images:', error);
            // Show error in gallery
            this.container.innerHTML = `
                <div style="padding: 2rem; text-align: center; color: #666;">
                    <div style="font-size: 2rem; margin-bottom: 1rem;">🖼️</div>
                    <div>Images unavailable</div>
                    <div style="font-size: 0.75rem; margin-top: 0.5rem; color: #999;">${error.message}</div>
                </div>
            `;
        } finally {
            this.isLoading = false;
        }
    }

    /**
     * Load setting image.
     * @param {object} imageData - Image data from API
     */
    loadSettingImage(imageData) {
        const img = this.settingImage;
        const placeholder = this.settingPlaceholder;

        console.log('[ImageGallery] Loading setting image:', imageData.url.substring(0, 100) + '...');

        // Update caption with scene description
        const sceneText = imageData.scene || 'Story setting';
        this.settingCaption.textContent = '🏛️ ' + sceneText.substring(0, 100) + (sceneText.length > 100 ? '...' : '');

        this._loadImageWithRetry(imageData.url, {
            onSuccess: () => {
                console.log('[ImageGallery] Setting image loaded successfully');
                img.src = imageData.url;
                img.classList.add('loaded');
                placeholder.style.display = 'none';
            },
            onFailure: () => {
                placeholder.innerHTML = '<div style="color:#666">🖼️ Image unavailable</div>';
            },
            label: 'Setting'
        });
    }

    /**
     * Load character portraits.
     * @param {Array} charactersData - Array of character image data
     */
    loadCharacterImages(charactersData) {
        this.charactersGrid.innerHTML = '';
        console.log('[ImageGallery] Loading', charactersData.length, 'character images');

        charactersData.forEach((charData, index) => {
            const card = document.createElement('div');
            card.className = 'character-card';

            const placeholder = document.createElement('div');
            placeholder.className = 'character-placeholder';
            placeholder.innerHTML = '<div class="shimmer"></div>';

            const img = document.createElement('img');
            img.className = 'character-image';
            img.alt = charData.character;
            img.style.display = 'none';

            const caption = document.createElement('div');
            caption.className = 'character-name';
            caption.textContent = charData.character;

            this._loadImageWithRetry(charData.url, {
                onSuccess: () => {
                    console.log('[ImageGallery] Character', charData.character, 'loaded successfully');
                    img.src = charData.url;
                    img.classList.add('loaded');
                    placeholder.style.display = 'none';
                    img.style.display = 'block';
                },
                onFailure: () => {
                    placeholder.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
                    placeholder.innerHTML = '<div style="font-size:2rem">👤</div>';
                },
                label: charData.character
            });

            card.appendChild(placeholder);
            card.appendChild(img);
            card.appendChild(caption);
            this.charactersGrid.appendChild(card);
        });
    }

    /**
     * Load image with one retry after 5s on failure.
     * @param {string} url - Image URL
     * @param {object} callbacks - { onSuccess, onFailure, label }
     */
    _loadImageWithRetry(url, { onSuccess, onFailure, label = 'Image' }) {
        const attempt = (retryCount) => {
            const preloadImg = new Image();
            const timeout = setTimeout(() => {
                console.warn(`[ImageGallery] ${label} load timeout after 20s (attempt ${retryCount + 1})`);
                if (retryCount === 0) {
                    // First timeout — retry after 5s
                    console.log(`[ImageGallery] Retrying ${label} in 5s...`);
                    setTimeout(() => attempt(1), 5000);
                }
            }, 20000);

            preloadImg.onload = () => {
                clearTimeout(timeout);
                onSuccess();
            };
            preloadImg.onerror = () => {
                clearTimeout(timeout);
                if (retryCount === 0) {
                    console.warn(`[ImageGallery] ${label} failed, retrying in 5s...`);
                    setTimeout(() => attempt(1), 5000);
                } else {
                    console.error(`[ImageGallery] ${label} failed after retry`);
                    onFailure();
                }
            };
            preloadImg.src = url;
        };
        attempt(0);
    }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ImageGallery;
}
