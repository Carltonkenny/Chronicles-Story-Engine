/**
 * hero-carousel.js - Cinematic Background Slideshow
 * Domain: js/components/hero-carousel.js
 * Pure Vanilla JS - No dependencies
 */
const heroCarousel = {
    slides: [
        // === Original 5 (High-Res 700KB+) ===
        {
            image: 'assets/hero-bg.png',
            headline: 'History is Not Written.<br>It is Forged.',
            subtext: 'Combine 30 Cultures, 30 Timelines, and 34 Themes to generate culturally grounded, visually stunning lore. 27,000+ Realities. 1 Prompt.'
        },
        {
            image: 'assets/hero-bg-2.png',
            headline: 'Every Civilization.<br>Every Timeline.',
            subtext: 'From the sands of Pharaonic biotech to the neon markets of Neo-Delhi — our dual-AI engine cross-references real historical data to build breathtaking alternate realities.'
        },
        {
            image: 'assets/hero-bg-3.png',
            headline: 'Two AI Agents.<br>One Vision.',
            subtext: 'A Planner maps the world. A Writer breathes life into it. Amazon Polly narrates it. AI portraits visualize it. This is not a chatbot — it is an engine.'
        },
        {
            image: 'assets/hero-bg-4.png',
            headline: 'Your Imagination.<br>Our Architecture.',
            subtext: 'Plant one seed idea. The Chrono-Engine synthesizes setting, characters, thematic echoes, narrated audio, and stunning AI portraits — in a single generation.'
        },
        {
            image: 'assets/hero-bg-5.png',
            headline: 'Built for Scholars.<br>Loved by Creators.',
            subtext: 'Save every reality to your encrypted cloud library. Revisit, re-listen, and re-imagine — anytime, anywhere. Your stories are yours forever.'
        },
        // === New 5 Bangers (Flux Model 1344x768) ===
        {
            image: 'assets/hero-bg-cyber.png',
            headline: 'The Roman Cosmocracy.<br>Interstellar Duty.',
            subtext: 'A Roman Praetorian Guard in high-tech centurion armor standing in a massive orbital airlock, overlooking star-galleys navigating an asteroid belt.'
        },
        {
            image: 'assets/hero-bg-viking.png',
            headline: 'The Frost Survival.<br>Post-Apocalyptic Fury.',
            subtext: 'A Norse berserker hunting mutated leviathans in a frozen, irradiated wasteland with a battle-axe forged from scrap metal and rebar.'
        },
        {
            image: 'assets/hero-bg-aztec.png',
            headline: 'The Aztec Awakening.<br>Synthetic Reality.',
            subtext: 'A towering, neon-holographic Mesoamerican pyramid in a cyberpunk megacity. Cyber-shamans plugging glowing fiber-optic cables into stone altars.'
        },
        {
            image: 'assets/hero-bg-japan.png',
            headline: 'The Cyber-Monk.<br>World War Faith.',
            subtext: 'A warrior monk with dieselpunk prosthetics standing amidst a muddy, bomb-cratered trench war, rain pouring down on a glowing katana.'
        },
        {
            image: 'assets/hero-bg-egypt.png',
            headline: 'The Egyptian Legacy.<br>Bronze Age Power.',
            subtext: 'Monumental construction of colossal pyramids under a blistering, golden desert sun. The birth of an immortal dynasty.'
        }
    ],

    currentIndex: 0,
    intervalId: null,
    isLayerA: true,         // tracks which layer is currently visible
    isPaused: false,
    shuffledOrder: [],       // randomized slide order

    init() {
        // Shuffle the slides for random appearance
        this.shuffledOrder = this.generateShuffledOrder();
        this.currentIndex = 0;

        // Set initial slide
        const firstSlide = this.slides[this.shuffledOrder[0]];
        const layerA = document.getElementById('hero-layer-a');
        if (layerA) {
            layerA.style.backgroundImage = `url('${firstSlide.image}')`;
            layerA.classList.add('active');
        }

        // Set initial text to match
        const headline = document.getElementById('hero-headline');
        const subtext = document.getElementById('hero-subtext');
        if (headline) headline.innerHTML = firstSlide.headline;
        if (subtext) subtext.textContent = firstSlide.subtext;

        // Build indicator dots
        this.buildDots();

        // Preload all images in background
        this.preloadImages();

        // Start auto-rotation (every 5 seconds)
        this.startAutoRotate(5000);

        // Pause on hover over the hero section
        const landing = document.getElementById('view-landing');
        if (landing) {
            landing.addEventListener('mouseenter', () => { this.isPaused = true; });
            landing.addEventListener('mouseleave', () => { this.isPaused = false; });
        }
    },

    generateShuffledOrder() {
        // Fisher-Yates shuffle
        const arr = this.slides.map((_, i) => i);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    },

    preloadImages() {
        this.slides.forEach(slide => {
            const img = new Image();
            img.src = slide.image;
        });
    },

    buildDots() {
        const dotsContainer = document.getElementById('hero-dots');
        if (!dotsContainer) return;

        dotsContainer.innerHTML = '';
        this.slides.forEach((_, i) => {
            const dot = document.createElement('span');
            dot.className = 'hero-dot' + (i === 0 ? ' active' : '');
            dot.onclick = () => this.goToSlide(i);
            dotsContainer.appendChild(dot);
        });
    },

    startAutoRotate(interval) {
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = setInterval(() => {
            if (!this.isPaused) this.next();
        }, interval);
    },

    next() {
        this.currentIndex = (this.currentIndex + 1) % this.shuffledOrder.length;

        // If we cycled through all, reshuffle
        if (this.currentIndex === 0) {
            this.shuffledOrder = this.generateShuffledOrder();
        }

        this.transition(this.shuffledOrder[this.currentIndex]);
    },

    goToSlide(slideIndex) {
        this.transition(slideIndex);
        // Find index in shuffled order or just set it
        this.currentIndex = this.shuffledOrder.indexOf(slideIndex);
        if (this.currentIndex === -1) this.currentIndex = 0;

        // Reset timer
        this.startAutoRotate(5000);
    },

    transition(slideIndex) {
        const slide = this.slides[slideIndex];
        if (!slide) return;

        const layerA = document.getElementById('hero-layer-a');
        const layerB = document.getElementById('hero-layer-b');
        const headline = document.getElementById('hero-headline');
        const subtext = document.getElementById('hero-subtext');

        if (!layerA || !layerB || !headline || !subtext) return;

        // 1. Fade out text
        headline.classList.add('hero-text-exit');
        subtext.classList.add('hero-text-exit');

        // 2. After text fades out, swap background and text
        setTimeout(() => {
            // Cross-fade backgrounds
            if (this.isLayerA) {
                // B is behind, load new image on B, then show B
                layerB.style.backgroundImage = `url('${slide.image}')`;
                layerB.classList.add('active');
                layerA.classList.remove('active');
            } else {
                // A is behind, load new image on A, then show A
                layerA.style.backgroundImage = `url('${slide.image}')`;
                layerA.classList.add('active');
                layerB.classList.remove('active');
            }
            this.isLayerA = !this.isLayerA;

            // Update text content
            headline.innerHTML = slide.headline;
            subtext.textContent = slide.subtext;

            // Remove exit, add entrance animation
            headline.classList.remove('hero-text-exit');
            subtext.classList.remove('hero-text-exit');
            headline.classList.add('hero-text-enter');
            subtext.classList.add('hero-text-enter');

            // Update dots
            document.querySelectorAll('.hero-dot').forEach((dot, i) => {
                dot.classList.toggle('active', i === slideIndex);
            });

            // Clean up animation classes
            setTimeout(() => {
                headline.classList.remove('hero-text-enter');
                subtext.classList.remove('hero-text-enter');
            }, 800);

        }, 400); // Wait for text fade-out to complete
    }
};
