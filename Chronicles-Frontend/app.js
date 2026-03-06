/* ============================================================
   Chronicles Story Engine — Application Logic
   ============================================================ */

// --- CONFIGURATION ---
// In the cloud, we use relative paths thanks to our Nginx Proxy.
// On localhost, we still point to the separate backend port.
const API_BASE = window.location.origin.includes('localhost') 
    ? 'http://localhost:2000' 
    : ''; // Relative to the current domain in production

// ─── State ───────────────────────────────────────────────────
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;
let isPlaying = false;
let isPaused = false;
let loadingInterval = null;
let audioPollInterval = null;
let currentStoryHash = null;
let currentAudio = null;
let optionsLoaded = false;
let availableCultures = [];
let availableTimelines = [];
let availableThemes = [];

const loadingMessages = [
    "Consulting the griots of Mali...",
    "Decoding Babylonian star charts...",
    "Navigating the Indian Ocean by monsoon...",
    "Translating the Arthashastra...",
    "Tracing the Silk Road through Chang'an...",
    "Reading the quipu of the Andes...",
    "Crossing the Pacific by stars and current...",
    "Listening to the skalds of the North...",
    "Following the trade winds of the Swahili Coast...",
    "Unrolling the papyrus of the Nile...",
];


// ─── Dropdown Category Definitions ──────────────────────────

const CULTURE_GROUPS = {
    "Historical Civilizations (22)": [
        "roman", "ancient_greek", "egyptian", "viking", "japanese", "persian",
        "aztec", "celtic", "mughal", "mauryan", "chola", "ottoman", "byzantine",
        "tang_dynasty", "mali_empire", "swahili_coast", "yoruba", "maya", "andean",
        "polynesian", "mesopotamian", "east_india_company"
    ],
    "Modern/Ideological (4)": [
        "nazi_germany", "soviet_union", "british_empire", "spanish_empire"
    ],
    "Future (4)": [
        "mega_oligarchy", "egalitarian_zealots", "biological_caste", "nomadic_survivors"
    ]
};

const TIMELINE_GROUPS = {
    "Prehistory & Ancient (6)": [
        "paleolithic", "neolithic", "early_bronze_age", "late_bronze_age",
        "iron_age", "classical_antiquity"
    ],
    "Medieval & Early Modern (6)": [
        "late_antiquity", "early_medieval", "high_medieval", "early_modern",
        "industrial_revolution", "age_of_exploration"
    ],
    "Modern Era (7)": [
        "age_of_conflict", "world_war_era", "post_ww", "cold_war",
        "globalization", "internet_age", "digital_age"
    ],
    "Contemporary (3)": [
        "surveillance_era", "polarization_era", "post_apocalyptic"
    ],
    "Future Scenarios (5)": [
        "ai_hegemony", "climate_migration", "bioengineering_age",
        "digital_feudalism", "synthetic_reality"
    ],
    "Collapse Scenarios (4)": [
        "systemic_collapse", "city_state_world", "eco_collapse", "post_collapse_tribal"
    ],
    "Cosmic Scale (4)": [
        "interplanetary_frontier", "star_engineering_era",
        "interstellar_exodus", "entropy_wars"
    ]
};

const THEME_GROUPS = {
    "Core Themes (12)": [
        "ambition", "betrayal", "forgiveness", "growth", "loss", "redemption",
        "rivalry", "sacrifice", "discovery", "endurance", "hope", "regret"
    ],
    "Love & Desire (5)": [
        "love", "desire", "forbidden_love", "jealousy", "heartbreak"
    ],
    "Power & Morality (5)": [
        "power", "corruption", "justice", "loyalty", "duty"
    ],
    "Psychological (5)": [
        "obsession", "revenge", "deception", "faith", "hubris"
    ],
    "Survival & Resistance (3)": [
        "survival", "resistance", "freedom"
    ],
    "Identity & Place (3)": [
        "exile", "identity", "legacy"
    ],
    "Epistemic (4)": [
        "truth", "memory", "ignorance", "wonder"
    ]
};


// ─── Load Options ───────────────────────────────────────────

async function loadOptions() {
    try {
        const response = await fetch(`${API_BASE}/options`);
        const data = await response.json();

        availableCultures = data.cultures;
        availableTimelines = data.timelines;
        availableThemes = data.themes;
        optionsLoaded = true;
        document.getElementById('surpriseBtn').disabled = false;

        // Cultures
        const cultureSelect = document.getElementById('culture');
        populateSelect(cultureSelect, CULTURE_GROUPS, data.cultures, 'culture');

        // Timelines
        const timelineSelect = document.getElementById('timeline');
        populateSelect(timelineSelect, TIMELINE_GROUPS, data.timelines, 'timeline');

        // Themes
        const themeSelect = document.getElementById('theme');
        populateSelect(themeSelect, THEME_GROUPS, data.themes, 'theme');

        // Adaptive info display listeners
        cultureSelect.addEventListener('change', (e) => showSelectionInfo('culture', e.target.value));
        timelineSelect.addEventListener('change', (e) => showSelectionInfo('timeline', e.target.value));
        themeSelect.addEventListener('change', (e) => showSelectionInfo('theme', e.target.value));

    } catch (error) {
        showError('Failed to load options. Make sure the API server is running.');
    }
}

function populateSelect(selectEl, groups, apiData, type) {
    for (const [category, values] of Object.entries(groups)) {
        const optgroup = document.createElement('optgroup');
        optgroup.label = category;
        optgroup.title = getCategoryInfo(type, category);

        apiData.forEach(item => {
            if (values.includes(item.value)) {
                const option = document.createElement('option');
                option.value = item.value;
                option.textContent = item.label;
                optgroup.appendChild(option);
            }
        });

        selectEl.appendChild(optgroup);
    }
}


// ─── Category Info ──────────────────────────────────────────

function getCategoryInfo(type, category) {
    const cultureInfo = {
        "Historical Civilizations (22)": "Ancient to early modern cultures with documented history and oral record",
        "Modern/Ideological (4)": "Recent historical states and empires (19th-20th century) with ideological framing",
        "Future (4)": "Speculative societal structures emerging from the 21st century onwards"
    };

    const timelineInfo = {
        "Prehistory & Ancient (6)": "From stone tools and first settlements to classical empires",
        "Medieval & Early Modern (6)": "Post-Rome to industrialization, including global exploration",
        "Modern Era (7)": "World wars, Cold War, and digital revolution",
        "Contemporary (3)": "Current surveillance/polarization era and near-future scenarios",
        "Future Scenarios (5)": "AI dominance, climate migration, bioengineering, digital feudalism",
        "Collapse Scenarios (4)": "Systemic failure, ecological collapse, and adaptation",
        "Cosmic Scale (4)": "Interplanetary expansion to heat death of universe"
    };

    const themeInfo = {
        "Core Themes (12)": "Classic story arcs: ambition, betrayal, growth, redemption, etc.",
        "Love & Desire (5)": "Romantic and passionate motifs: love, jealousy, heartbreak",
        "Power & Morality (5)": "Authority, corruption, justice, loyalty, and duty",
        "Psychological (5)": "Mental states: obsession, revenge, deception, faith, hubris",
        "Survival & Resistance (3)": "Endurance against oppression and fight for freedom",
        "Identity & Place (3)": "Exile, identity, and legacy — questions of belonging",
        "Epistemic (4)": "Knowledge, truth, memory, ignorance, and wonder"
    };

    if (type === 'culture') return cultureInfo[category] || '';
    if (type === 'timeline') return timelineInfo[category] || '';
    if (type === 'theme') return themeInfo[category] || '';
    return '';
}


// ─── Selection Info Panel ───────────────────────────────────

function showSelectionInfo(type, value) {
    const infoPanel = document.getElementById('selection-info-panel');
    const infoContent = document.getElementById('selection-info-content');

    if (!infoPanel || !infoContent) return;

    const label = value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    const category = findCategory(type, value);

    if (type === 'culture') {
        infoContent.innerHTML = `
            <strong>🏛️ Selected Culture:</strong> ${label}<br>
            <strong>Category:</strong> ${category}<br>
            <small style="color: #95a5a6; margin-top: 0.5rem; display: block;">
                After story generation, you'll see historical context, stereotypes avoided, and redirect suggestions.
            </small>
        `;
        infoPanel.style.display = 'block';
    } else if (type === 'timeline') {
        infoContent.innerHTML = `
            <strong>⏳ Selected Timeline:</strong> ${label}<br>
            <strong>Category:</strong> ${category}<br>
            <small style="color: #95a5a6; margin-top: 0.5rem; display: block;">
                After story generation, you'll see world-state conditions and timeline-specific context.
            </small>
        `;
        infoPanel.style.display = 'block';
    } else if (type === 'theme') {
        infoContent.innerHTML = `
            <strong>💭 Selected Theme:</strong> ${label}<br>
            <strong>Category:</strong> ${category}<br>
            <small style="color: #95a5a6; margin-top: 0.5rem; display: block;">
                After story generation, you'll see the emotional arc and what the climax must show.
            </small>
        `;
        infoPanel.style.display = 'block';
    }
}

function findCategory(type, value) {
    const groupMap = {
        'culture': CULTURE_GROUPS,
        'timeline': TIMELINE_GROUPS,
        'theme': THEME_GROUPS
    };

    const groups = groupMap[type];
    if (!groups) return 'Unknown';

    for (const [cat, values] of Object.entries(groups)) {
        if (values.includes(value)) return cat;
    }
    return 'Unknown';
}


// ─── UI Helpers ─────────────────────────────────────────────

function showError(message) {
    const errorBox = document.getElementById('errorBox');
    errorBox.textContent = '❌ ' + message;
    errorBox.classList.add('active');
}

function hideError() {
    document.getElementById('errorBox').classList.remove('active');
}

function showLoading(show) {
    document.getElementById('loading').classList.toggle('active', show);
    document.getElementById('generateBtn').disabled = show;

    if (show) {
        let msgIndex = 0;
        document.getElementById('loadingMessage').textContent = loadingMessages[0];
        loadingInterval = setInterval(() => {
            msgIndex = (msgIndex + 1) % loadingMessages.length;
            document.getElementById('loadingMessage').textContent = loadingMessages[msgIndex];
        }, 3000);
    } else {
        if (loadingInterval) {
            clearInterval(loadingInterval);
            loadingInterval = null;
        }
    }
}


// ─── Display Result ─────────────────────────────────────────

function displayResult(data) {
    document.getElementById('resultTitle').textContent = data.title;

    // Severity badge
    const severity = data.metadata?.stereotype_severity || 'clean';
    let severityBadge = '';
    if (severity === 'clean') {
        severityBadge = '<span class="severity-badge severity-clean">✅ Clean</span>';
    } else if (severity === 'warning') {
        severityBadge = '<span class="severity-badge severity-warning">⚠️ Warning</span>';
    } else {
        severityBadge = '<span class="severity-badge severity-review">🚨 Flagged</span>';
    }

    // Meta information
    const meta = document.getElementById('resultMeta');
    const wordCountColor = (data.word_count >= 350 && data.word_count <= 800) ? '#27ae60' : '#f39c12';
    const wordCountIcon = (data.word_count >= 350 && data.word_count <= 800) ? '✅' : '⚠️';
    meta.innerHTML = `
        <span style="color: ${wordCountColor}">📊 ${data.word_count} words ${wordCountIcon}</span>
        <span>🏛️ ${data.metadata.culture_display}</span>
        <span>⏳ ${data.metadata.timeline_display}</span>
        <span>💭 ${data.metadata.theme_display}</span>
        ${severityBadge}
    `;

    // Setting
    document.getElementById('resultSetting').textContent = data.setting;

    // Characters
    const charsContainer = document.getElementById('resultCharacters');
    charsContainer.innerHTML = data.characters.map(c =>
        `<span class="character-tag">${c}</span>`
    ).join('');

    // Story
    document.getElementById('resultStory').textContent = data.story;

    // Word count bar
    const minWords = 350;
    const maxWords = 800;
    const percentage = Math.min((data.word_count / maxWords) * 100, 100);
    const isInRange = data.word_count >= minWords && data.word_count <= maxWords;
    const barColor = isInRange ? '#27ae60' : '#f39c12';

    document.getElementById('wordCountBar').style.display = 'block';
    document.getElementById('wordCountFill').style.width = percentage + '%';
    document.getElementById('wordCountFill').style.background = barColor;
    document.getElementById('wordCountLabel').textContent = `${data.word_count} / ${maxWords} words`;

    // Theme reflection
    document.getElementById('resultTheme').textContent = data.theme_reflection;

    // Stereotypes
    const stereotypeBox = document.getElementById('stereotypeBox');
    if (data.stereotypes_flagged && data.stereotypes_flagged.length > 0) {
        stereotypeBox.style.display = 'block';
        document.getElementById('stereotypeFlags').textContent =
            data.stereotypes_flagged.join(', ');
    } else {
        stereotypeBox.style.display = 'none';
    }

    // Reset voice controls
    resetVoiceControls();

    // Start polling for audio & images
    if (data.metadata?.story_hash) {
        pollAudioStatus(data.metadata.story_hash);

        const storyData = {
            title: data.title,
            setting: data.setting,
            characters: data.characters,
            story: data.story,
            theme_reflection: data.theme_reflection,
            metadata: data.metadata
        };
        const gallery = new ImageGallery('image-gallery-container');
        gallery.loadImages(data.metadata.story_hash, storyData);
    }

    document.getElementById('resultCard').classList.add('active');
}


// ─── Audio Polling ──────────────────────────────────────────

function pollAudioStatus(story_hash) {
    currentStoryHash = story_hash;
    document.getElementById('audioStatus').style.display = 'flex';

    audioPollInterval = setInterval(async () => {
        try {
            const response = await fetch(`${API_BASE}/api/audio/status/${story_hash}`);
            const status = await response.json();

            if (status.ready) {
                clearInterval(audioPollInterval);
                document.getElementById('btnPlay').disabled = false;
                document.getElementById('btnPlay').textContent = '🔊 Listen';
                document.getElementById('audioStatus').style.display = 'none';
                console.log('Audio ready for story', story_hash);
            } else if (!status.pending) {
                clearInterval(audioPollInterval);
                document.getElementById('btnPlay').disabled = true;
                document.getElementById('btnPlay').textContent = '⚠️ Audio unavailable';
                document.getElementById('audioStatus').style.display = 'none';
            }
        } catch (error) {
            console.error('Error checking audio status:', error);
        }
    }, 2000);
}


// ─── Voice Narration ────────────────────────────────────────

function resetVoiceControls() {
    stopNarration();
    document.getElementById('btnPlay').disabled = true;
    document.getElementById('btnPlay').textContent = '⏳ Preparing audio...';
    document.getElementById('btnPause').disabled = true;
    document.getElementById('btnStop').disabled = true;
    document.getElementById('voiceStatus').style.display = 'none';
}

async function playNarration() {
    if (isPlaying) return;

    if (currentStoryHash) {
        try {
            const response = await fetch(`${API_BASE}/api/audio/${currentStoryHash}`);

            if (response.ok) {
                const blob = await response.blob();
                if (currentAudio) {
                    currentAudio.pause();
                    currentAudio = null;
                }
                currentAudio = new Audio(URL.createObjectURL(blob));

                currentAudio.onplay = () => {
                    isPlaying = true;
                    isPaused = false;
                    document.getElementById('btnPlay').disabled = true;
                    document.getElementById('btnPause').disabled = false;
                    document.getElementById('btnPause').textContent = '⏸️ Pause';
                    document.getElementById('btnStop').disabled = false;
                    document.getElementById('voiceStatus').style.display = 'flex';
                };

                currentAudio.onended = () => {
                    isPlaying = false;
                    isPaused = false;
                    document.getElementById('btnPlay').disabled = false;
                    document.getElementById('btnPlay').textContent = '🔊 Listen';
                    document.getElementById('btnPause').disabled = true;
                    document.getElementById('btnStop').disabled = true;
                    document.getElementById('voiceStatus').style.display = 'none';
                    currentAudio = null;
                };

                currentAudio.play();
                return;
            }
        } catch (error) {
            console.error('Error fetching audio:', error);
        }
    }

    // Fallback to Web Speech API
    const storyText = document.getElementById('resultStory').textContent;
    if (!storyText) return;

    speechSynthesis.cancel();
    currentUtterance = new SpeechSynthesisUtterance(storyText);
    currentUtterance.rate = 0.9;
    currentUtterance.pitch = 1.0;

    currentUtterance.onstart = () => {
        isPlaying = true;
        document.getElementById('btnPlay').disabled = true;
        document.getElementById('btnPause').disabled = false;
        document.getElementById('btnStop').disabled = false;
        document.getElementById('voiceStatus').style.display = 'flex';
    };

    currentUtterance.onend = () => {
        isPlaying = false;
        isPaused = false;
        document.getElementById('btnPlay').disabled = false;
        document.getElementById('btnPlay').textContent = '🔊 Listen';
        document.getElementById('btnPause').disabled = true;
        document.getElementById('btnStop').disabled = true;
        document.getElementById('voiceStatus').style.display = 'none';
    };

    speechSynthesis.speak(currentUtterance);
}

function pauseNarration() {
    if (currentAudio && isPlaying && !isPaused) {
        currentAudio.pause();
        isPaused = true;
        isPlaying = false;
        document.getElementById('btnPlay').disabled = false;
        document.getElementById('btnPlay').textContent = '▶️ Resume';
        document.getElementById('btnPause').textContent = '⏸️ Pause';
        document.getElementById('btnPause').disabled = true;
        document.getElementById('voiceStatus').style.display = 'none';
    } else if (speechSynthesis.speaking && !speechSynthesis.paused) {
        speechSynthesis.pause();
        isPaused = true;
        isPlaying = false;
        document.getElementById('btnPlay').disabled = false;
        document.getElementById('btnPlay').textContent = '▶️ Resume';
        document.getElementById('btnPause').textContent = '⏸️ Pause';
        document.getElementById('btnPause').disabled = true;
        document.getElementById('voiceStatus').style.display = 'none';
    }
}

function resumeNarration() {
    if (currentAudio && isPaused) {
        currentAudio.play();
        isPaused = false;
        isPlaying = true;
        document.getElementById('btnPlay').disabled = true;
        document.getElementById('btnPlay').textContent = '🔊 Listen';
        document.getElementById('btnPause').textContent = '⏸️ Pause';
        document.getElementById('btnPause').disabled = false;
        document.getElementById('voiceStatus').style.display = 'flex';
    } else if (speechSynthesis.paused) {
        speechSynthesis.resume();
        isPaused = false;
        isPlaying = true;
        document.getElementById('btnPlay').disabled = true;
        document.getElementById('btnPlay').textContent = '🔊 Listen';
        document.getElementById('btnPause').textContent = '⏸️ Pause';
        document.getElementById('btnPause').disabled = false;
        document.getElementById('voiceStatus').style.display = 'flex';
    }
}

function stopNarration() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
    }
    speechSynthesis.cancel();
    isPlaying = false;
    isPaused = false;
    document.getElementById('btnPlay').disabled = false;
    document.getElementById('btnPlay').textContent = '🔊 Listen';
    document.getElementById('btnPause').textContent = '⏸️ Pause';
    document.getElementById('btnPause').disabled = true;
    document.getElementById('btnStop').disabled = true;
    document.getElementById('voiceStatus').style.display = 'none';
}


// ─── Event Listeners ────────────────────────────────────────

document.getElementById('btnPlay').addEventListener('click', () => {
    if (isPaused) {
        resumeNarration();
    } else {
        playNarration();
    }
});

document.getElementById('btnPause').addEventListener('click', () => {
    pauseNarration();
});

document.getElementById('btnStop').addEventListener('click', () => {
    stopNarration();
});

// Surprise Me
document.getElementById('surpriseBtn').addEventListener('click', () => {
    if (!optionsLoaded) return;

    const culture = availableCultures[Math.floor(Math.random() * availableCultures.length)].value;
    const timeline = availableTimelines[Math.floor(Math.random() * availableTimelines.length)].value;
    const theme = availableThemes[Math.floor(Math.random() * availableThemes.length)].value;

    document.getElementById('culture').value = culture;
    document.getElementById('timeline').value = timeline;
    document.getElementById('theme').value = theme;
});

// Form submission
document.getElementById('storyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();
    document.getElementById('resultCard').classList.remove('active');
    showLoading(true);

    const formData = {
        seed_idea: document.getElementById('seed_idea').value,
        culture: document.getElementById('culture').value,
        timeline: document.getElementById('timeline').value,
        theme: document.getElementById('theme').value
    };

    try {
        const response = await fetch(`${API_BASE}/generate-story`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (response.ok && data.success) {
            displayResult(data);
        } else {
            showError(data.error || 'Failed to generate story');
        }
    } catch (error) {
        showError('Network error: ' + error.message);
    } finally {
        showLoading(false);
    }
});

// ─── Initialize ─────────────────────────────────────────────
loadOptions();
