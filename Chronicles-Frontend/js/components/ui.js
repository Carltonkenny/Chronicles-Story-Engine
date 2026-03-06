/**
 * ui.js - Handles global UI state, toast notifications, loaders, and lightbox
 */
const ui = {
    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    setLoading(isLoading, message = "Synthesizing timelines...") {
        const loadingDiv = document.getElementById('loading');
        const btn = document.getElementById('generateBtn');
        const msg = document.getElementById('loading-msg');

        if (isLoading) {
            loadingDiv.classList.add('active');
            msg.textContent = message;
            if (btn) btn.disabled = true;
        } else {
            loadingDiv.classList.remove('active');
            if (btn) btn.disabled = false;
        }
    },

    // Lightbox for Images
    openLightbox(imgSrc) {
        const lb = document.getElementById('lightbox');
        const lbImg = document.getElementById('lightbox-img');
        const lbBtn = document.getElementById('lightbox-download');

        lbImg.src = imgSrc;
        lbBtn.onclick = () => media.downloadImage(imgSrc);
        lb.classList.add('active');
    },

    closeLightbox(e) {
        if (e.target.id === 'lightbox' || e.target.id === 'lightbox-close') {
            document.getElementById('lightbox').classList.remove('active');
        }
    }
};
