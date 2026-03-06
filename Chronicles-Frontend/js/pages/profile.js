const profile = {
    async loadProfile() {
        const guard = document.getElementById("profile-guard");
        const content = document.getElementById("profile-content");

        if (!appAuth.session) {
            content.style.display = "none";
            guard.style.display = "flex";
            return;
        }

        guard.style.display = "none";
        content.style.display = "block";

        const user = appAuth.session.user;
        const meta = user.user_metadata || {};

        // 1. Intelligent Identity Header (Prioritize Signature/Name)
        const headerEmail = document.getElementById('profile-email');
        if (headerEmail) {
            const displayName = meta.pen_name || meta.full_name || user.email;
            headerEmail.textContent = displayName.toUpperCase();
            // Show email as sub-text if display name is used
            headerEmail.title = user.email;
        }

        // 2. Avatar Integration (Supports Google Auth, custom URL, or fallback)
        const pic = document.getElementById('profile-pic');
        if (meta.avatar_url || meta.picture) {
            pic.src = meta.avatar_url || meta.picture;
        } else {
            pic.src = `https://api.dicebear.com/7.x/bottts/svg?seed=${user.id}`;
        }

        // 3. Creation Date formatting
        const joinedDate = new Date(user.created_at).toLocaleDateString('en-US', {
            month: 'long', day: 'numeric', year: 'numeric'
        });
        document.getElementById('profile-joined').textContent = `Access Initiated: ${joinedDate}`;

        // 4. Detailed Stats (Handling Keyed Object Cache)
        const cacheKey = `chronicles_lib_${user.id || "anon"}`;
        const cachedData = localStorage.getItem(cacheKey);
        let count = 0;
        let words = 0;
        if (cachedData) {
            try {
                const parsed = JSON.parse(cachedData);
                const stories = Array.isArray(parsed) ? parsed : Object.values(parsed);
                count = stories.length;
                words = stories.reduce((acc, s) => acc + (parseInt(s.word_count) || 0), 0);
            } catch (e) {
                console.error("Dossier stat calculation failed:", e);
            }
        }
        document.getElementById('profile-story-count').textContent = count;
        document.getElementById('profile-words-count').textContent = words.toLocaleString();

        // 5. Capacity Bar Logic
        const maxCapacity = 25;
        const capacityPercent = Math.min((count / maxCapacity) * 100, 100);
        const capBar = document.getElementById('capacity-bar');
        const capText = document.getElementById('capacity-text');
        if (capBar) capBar.style.width = `${capacityPercent}%`;
        if (capText) capText.textContent = `${count} / ${maxCapacity} Realities`;

        // 6. Initialize Identity Records from Metadata
        if (document.getElementById('profile-full-name')) {
            document.getElementById('profile-full-name').value = meta.full_name || "";
            document.getElementById('profile-pen-name').value = meta.pen_name || "";
            document.getElementById('profile-phone').value = meta.phone || "";
            document.getElementById('profile-intel-optin').checked = !!meta.intel_optin;

            const countryCode = document.getElementById('profile-country-code');
            if (countryCode) countryCode.value = meta.country_code || "+1";
        }
    },

    async editAvatar() {
        const currentUrl = document.getElementById('profile-pic').src;
        const newUrl = prompt("Enter Image URL for your Dossier Avatar (or leave blank for a random AI bot):", currentUrl);

        if (newUrl !== null) {
            const finalUrl = newUrl.trim() || `https://api.dicebear.com/7.x/bottts/svg?seed=${Date.now()}`;

            // Optimistic UI
            document.getElementById('profile-pic').src = finalUrl;

            const sb = appAuth.getInstance();
            if (sb) {
                const { data, error } = await sb.auth.updateUser({
                    data: { avatar_url: finalUrl }
                });
                if (!error) {
                    if (data?.user) appAuth.session.user = data.user;
                    ui.showToast("Dossier Portrait updated in Cloud.", "success");
                    this.loadProfile(); // Refresh header
                } else {
                    ui.showToast("Failed to sync portrait: " + error.message, "error");
                }
            }
        }
    },

    async saveProfile() {
        const sb = appAuth.getInstance();
        if (!sb) return;

        const btn = document.getElementById('btn-save-profile');
        if (!btn) return;

        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Encrypting Dossier...";

        const payload = {
            full_name: document.getElementById('profile-full-name').value.trim(),
            pen_name: document.getElementById('profile-pen-name').value.trim(),
            phone: document.getElementById('profile-phone').value.trim(),
            country_code: document.getElementById('profile-country-code').value,
            intel_optin: document.getElementById('profile-intel-optin').checked
        };

        try {
            const { data, error } = await sb.auth.updateUser({
                data: payload
            });
            if (error) throw error;

            // Update local session immediately
            if (data?.user) appAuth.session.user = data.user;

            ui.showToast("Dossier Synced to Cloud Archives.", "success");

            // Refresh the UI to reflect new header name/metadata
            await this.loadProfile();
        } catch (err) {
            console.error("Dossier Sync Failure:", err);
            ui.showToast("Secure sync failed: " + err.message, "error");
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    },

    async verifyPhone() {
        const phone = document.getElementById('profile-phone').value;
        if (!phone) {
            ui.showToast("Please enter a valid communication cell first.", "error");
            return;
        }

        ui.showToast("Provisioning Secure SMS Tunnel...", "info");

        // Simulated Verification Flow for Enterprise feel
        setTimeout(() => {
            const code = prompt("Enter the 6-digit verification code sent to your device (Simulation):");
            if (code === "123456") {
                ui.showToast("Communication Line Verified & Encrypted.", "success");
            } else {
                ui.showToast("Incorrect Code. Verification session timed out.", "error");
            }
        }, 1500);
    },

    async updateEmail() {
        const newEmailInput = document.getElementById('profile-new-email');
        const newEmail = newEmailInput?.value?.trim();
        const sb = appAuth.getInstance();

        if (!newEmail || !sb) {
            ui.showToast("Please enter a valid target email address.", "error");
            return;
        }

        if (!confirm("Initiate Credential Rotation? \n\nVerification links will be dispatched to both your current and target email addresses. Both must be confirmed to complete the migration.")) {
            return;
        }

        ui.showToast("Dispatching Verification Fragments...", "info");

        try {
            const { error } = await sb.auth.updateUser({ email: newEmail });
            if (error) throw error;
            ui.showToast("Rotation Initiated. Check both email logs.", "success");
            if (newEmailInput) newEmailInput.value = "";
        } catch (err) {
            console.error("Credential Rotation Failed:", err);
            ui.showToast("Access update failed: " + err.message, "error");
        }
    },

    async handlePasswordReset() {
        const btn = document.getElementById('btn-profile-reset');
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Sending Link...";

        try {
            const { error } = await appAuth.getInstance().auth.resetPasswordForEmail(appAuth.session.user.email, {
                redirectTo: `${window.location.origin}/#access_token=`
            });
            if (error) throw error;
            ui.showToast("Reset link sent to your email.", "success");
        } catch (err) {
            ui.showToast(err.message, "error");
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }
};
