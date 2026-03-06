/**
 * api.js - Centralized Fetch wrapper for the FastAPI Backend Server
 */
const API_BASE = "http://localhost:2000";

const api = {
    async fetchOptions() {
        try {
            const resp = await fetch(`${API_BASE}/options`);
            if (!resp.ok) throw new Error("API Server Down");
            return await resp.json();
        } catch (e) {
            console.error(e);
            return null;
        }
    },

    async generateStory(payload) {
        try {
            const response = await fetch(`${API_BASE}/generate-story`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || data.error || "Generation Failed");
            }
            return data;

        } catch (e) {
            console.error(e);
            throw e;
        }
    },

    async generateImages(payload) {
        try {
            const response = await fetch(`${API_BASE}/api/generate-images`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || data.error || "Image Generation Failed");
            }
            return data;

        } catch (e) {
            console.error(e);
            throw e;
        }
    }
};
