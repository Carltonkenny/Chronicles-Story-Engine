/**
 * auth.js - Supabase Authentication & Session Logic Wrapper
 * Features: Email/Password, Google OAuth, Password Reset, Email Validation
 */

const SUPABASE_URL = "https://nuqdlvfiomcymnxwknlm.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_JACkvTpUdEhhaZjrl_cZ2A_jVfewBzg";

let supabaseInstance = null;

const appAuth = {
    session: null,
    isLoading: false,

    async init() {
        console.log("Auth Module Initialized - Connecting to Supabase");

        try {
            // Wait for Supabase CDN to load (max 2 seconds)
            let retries = 0;
            while (typeof window.supabase === 'undefined' && retries < 20) {
                await new Promise(r => setTimeout(r, 100));
                retries++;
            }

            if (typeof window.supabase === 'undefined') {
                console.warn("Supabase CDN blocked or offline. Operating in Guest Mode natively.");
                ui.showToast("Cloud features disabled (Network Issue). Guest Mode active.", "warning");
                return;
            }

            // Initialize safely
            supabaseInstance = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

            // Inject Auth Modal into DOM
            this.injectAuthModal();

            const { data: { session } } = await supabaseInstance.auth.getSession();
            this.session = session;
            this.updateNavState();

            supabaseInstance.auth.onAuthStateChange((_event, session) => {
                this.session = session;
                this.updateNavState();
            });
        } catch (err) {
            console.error("Auth initialization failed safely:", err);
        }
    },

    injectAuthModal() {
        try {
            if (document.getElementById('auth-modal')) return;

            const modalHtml = `
                <div id="auth-modal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:9999; align-items:center; justify-content:center; backdrop-filter: blur(5px);">
                    <div class="glass-panel" style="width:100%; max-width:420px; padding:2.5rem; position:relative; overflow: hidden;">
                        <span onclick="document.getElementById('auth-modal').style.display='none'" style="position:absolute; top:1rem; right:1.5rem; cursor:pointer; font-size:1.5rem; color:#fff;">&times;</span>

                        <!-- VIEW 1: LOGIN -->
                        <div id="auth-view-login" class="auth-view active">
                            <h3 style="margin-bottom:0.5rem; color:var(--accent-gold); font-size: 1.8rem; text-align: center;">Welcome Back</h3>
                            <p style="color:var(--text-muted); text-align:center; margin-bottom: 1.5rem; font-size: 0.9rem;">Log in to access your saved archives.</p>

                            <!-- Google OAuth Button -->
                            <button class="btn btn-outline" style="width:100%; padding: 0.9rem; margin-bottom:1rem; border-color: #fff; color: #fff; display:flex; align-items:center; justify-content:center; gap:0.5rem;" onclick="appAuth.handleGoogleLogin()">
                                <svg style="width:20px; height:20px;" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                                Continue with Google
                            </button>

                            <div style="display:flex; align-items:center; gap:1rem; margin:1rem 0;">
                                <div style="flex:1; height:1px; background:var(--border-color);"></div>
                                <span style="color:var(--text-muted); font-size:0.8rem;">OR</span>
                                <div style="flex:1; height:1px; background:var(--border-color);"></div>
                            </div>

                            <div class="form-group">
                                <label style="font-size: 0.85rem; text-transform: uppercase;">Email Address</label>
                                <input type="email" id="auth-login-email" placeholder="scholar@chronicles.com" style="width:100%; margin-bottom:1rem; padding:1rem; border-radius:8px; background:rgba(0,0,0,0.5); color:#fff; border:1px solid var(--border-color);">
                            </div>
                            <div class="form-group">
                                <label style="font-size: 0.85rem; text-transform: uppercase;">Password</label>
                                <input type="password" id="auth-login-password" placeholder="••••••••" style="width:100%; margin-bottom:0.5rem; padding:1rem; border-radius:8px; background:rgba(0,0,0,0.5); color:#fff; border:1px solid var(--border-color);">
                                <div style="text-align:right; margin-top:0.5rem;">
                                    <a href="#" onclick="appAuth.toggleAuthView('reset'); return false;" style="color:var(--accent-gold); font-size:0.85rem; text-decoration:none;">Forgot password?</a>
                                </div>
                            </div>

                            <button class="btn btn-primary" style="width:100%; padding: 1rem; font-size: 1.1rem; margin-top:1rem;" onclick="appAuth.handleLogin()">Sign In</button>

                            <p style="margin-top:1.5rem; font-size:0.9rem; color:var(--text-muted); text-align:center;">
                                Don't have an account? <span class="auth-toggle-link" onclick="appAuth.toggleAuthView('signup')">Sign up here.</span>
                            </p>
                        </div>

                        <!-- VIEW 2: SIGN UP -->
                        <div id="auth-view-signup" class="auth-view">
                            <h3 style="margin-bottom:0.5rem; color:var(--accent-teal); font-size: 1.8rem; text-align: center;">Join the Forge</h3>
                            <p style="color:var(--text-muted); text-align:center; margin-bottom: 1.5rem; font-size: 0.9rem;">Create a free account to save your generated reality.</p>

                            <!-- Google OAuth Button -->
                            <button class="btn btn-outline" style="width:100%; padding: 0.9rem; margin-bottom:1rem; border-color: #fff; color: #fff; display:flex; align-items:center; justify-content:center; gap:0.5rem;" onclick="appAuth.handleGoogleLogin()">
                                <svg style="width:20px; height:20px;" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                                Sign up with Google
                            </button>

                            <div style="display:flex; align-items:center; gap:1rem; margin:1rem 0;">
                                <div style="flex:1; height:1px; background:var(--border-color);"></div>
                                <span style="color:var(--text-muted); font-size:0.8rem;">OR</span>
                                <div style="flex:1; height:1px; background:var(--border-color);"></div>
                            </div>

                            <div class="form-group">
                                <label style="font-size: 0.85rem; text-transform: uppercase;">Email Address</label>
                                <input type="email" id="auth-signup-email" placeholder="scholar@chronicles.com" style="width:100%; margin-bottom:1rem; padding:1rem; border-radius:8px; background:rgba(0,0,0,0.5); color:#fff; border:1px solid var(--border-color);">
                            </div>
                            <div class="form-group">
                                <label style="font-size: 0.85rem; text-transform: uppercase;">Create Password</label>
                                <input type="password" id="auth-signup-password" placeholder="Minimum 6 characters" style="width:100%; margin-bottom:1rem; padding:1rem; border-radius:8px; background:rgba(0,0,0,0.5); color:#fff; border:1px solid var(--border-color);">
                                <p style="font-size:0.75rem; color:var(--text-muted); margin-top:0.3rem;">Must include: 6+ chars, 1 uppercase, 1 number</p>
                            </div>

                            <button class="btn btn-outline" style="width:100%; padding: 1rem; font-size: 1.1rem; border-color: var(--accent-teal); color: var(--accent-teal);" onclick="appAuth.handleSignup()">Create Account</button>

                            <p style="margin-top:1.5rem; font-size:0.9rem; color:var(--text-muted); text-align:center;">
                                Already an archivist? <span class="auth-toggle-link" onclick="appAuth.toggleAuthView('login')">Log in.</span>
                            </p>
                        </div>

                        <!-- VIEW 3: PASSWORD RESET -->
                        <div id="auth-view-reset" class="auth-view">
                            <h3 style="margin-bottom:0.5rem; color:var(--accent-gold); font-size: 1.8rem; text-align: center;">Reset Password</h3>
                            <p style="color:var(--text-muted); text-align:center; margin-bottom: 1.5rem; font-size: 0.9rem;">Enter your email and we'll send you a reset link.</p>

                            <div class="form-group">
                                <label style="font-size: 0.85rem; text-transform: uppercase;">Email Address</label>
                                <input type="email" id="auth-reset-email" placeholder="scholar@chronicles.com" style="width:100%; margin-bottom:1rem; padding:1rem; border-radius:8px; background:rgba(0,0,0,0.5); color:#fff; border:1px solid var(--border-color);">
                            </div>

                            <button class="btn btn-primary" style="width:100%; padding: 1rem; font-size: 1.1rem;" onclick="appAuth.handlePasswordReset()">Send Reset Link</button>

                            <p style="margin-top:1.5rem; font-size:0.9rem; color:var(--text-muted); text-align:center;">
                                Remember your password? <span class="auth-toggle-link" onclick="appAuth.toggleAuthView('login')">Log in.</span>
                            </p>
                        </div>
                    </div>
                </div>
            `;
            document.body.insertAdjacentHTML('beforeend', modalHtml);
        } catch (err) {
            console.warn("Could not inject auth modal", err);
        }
    },

    toggleAuthView(targetView) {
        // Pure Vanilla JS state toggling for Progressive Disclosure
        const loginView = document.getElementById('auth-view-login');
        const signupView = document.getElementById('auth-view-signup');
        const resetView = document.getElementById('auth-view-reset');

        // Hide all views first
        loginView?.classList.remove('active');
        signupView?.classList.remove('active');
        resetView?.classList.remove('active');

        // Show requested view
        if (targetView === 'login') {
            loginView?.classList.add('active');
        } else if (targetView === 'signup') {
            signupView?.classList.add('active');
        } else if (targetView === 'reset') {
            resetView?.classList.add('active');
        }
    },

    async showAuthModal() {
        if (!supabaseInstance) {
            return ui.showToast("Cloud features are currently offline.", "warning");
        }

        if (this.session) {
            await supabaseInstance.auth.signOut();
            return;
        }

        // Clear all inputs natively on open (including reset)
        ['auth-login-email', 'auth-login-password', 'auth-signup-email', 'auth-signup-password', 'auth-reset-email'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });

        // Default to Login view
        this.toggleAuthView('login');

        const modal = document.getElementById('auth-modal');
        if (modal) modal.style.display = 'flex';
    },

    // --- VALIDATION HELPERS ---
    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    setButtonLoading(btnElement, isLoading, originalText) {
        if (!btnElement) return;
        if (isLoading) {
            btnElement.disabled = true;
            btnElement.innerHTML = `<span class="spinner active" style="width:16px; height:16px; border-width:2px; margin-right:8px; border-top-color:#fff;"></span> Processing...`;
        } else {
            btnElement.disabled = false;
            btnElement.innerHTML = originalText;
        }
    },
    // -------------------------

    async handleLogin() {
        if (!supabaseInstance) return;

        const emailInput = document.getElementById('auth-login-email');
        const passInput = document.getElementById('auth-login-password');
        const email = emailInput.value.trim();
        const password = passInput.value;
        const btn = document.querySelector('#auth-view-login .btn-primary');

        // 1. Validation
        if (!email) {
            emailInput.style.borderColor = '#ef4444';
            return ui.showToast("Email address is required.", "error");
        } else {
            emailInput.style.borderColor = 'var(--border-color)';
        }

        if (!password) {
            passInput.style.borderColor = '#ef4444';
            return ui.showToast("Password is required.", "error");
        } else {
            passInput.style.borderColor = 'var(--border-color)';
        }

        if (!this.isValidEmail(email)) {
            emailInput.style.borderColor = '#ef4444';
            return ui.showToast("Please enter a valid email format.", "error");
        }

        // 2. Execution
        this.setButtonLoading(btn, true, "Signing in...");

        try {
            const { error } = await supabaseInstance.auth.signInWithPassword({ email, password });

            if (error) {
                // Handle specific Supabase error codes for better UX
                if (error.message.includes("Invalid login credentials") || error.message.includes("Invalid")) {
                    ui.showToast("Incorrect email or password. Please try again.", "error");
                } else if (error.message.includes("Email not confirmed")) {
                    ui.showToast("Please verify your email address. Check your inbox for the confirmation link.", "warning");
                } else if (error.message.includes("too many")) {
                    ui.showToast("Too many failed attempts. Please try again in a few minutes.", "error");
                } else {
                    ui.showToast("Login failed: " + error.message, "error");
                }
            } else {
                ui.showToast("Successfully authenticated. Welcome back!", "success");
                document.getElementById('auth-modal').style.display = 'none';
            }
        } catch (err) {
            console.error("Login error:", err);
            ui.showToast("Network error: " + err.message, "error");
        } finally {
            this.setButtonLoading(btn, false, "Sign In");
        }
    },

    async handleSignup() {
        if (!supabaseInstance) return;

        const emailInput = document.getElementById('auth-signup-email');
        const passInput = document.getElementById('auth-signup-password');
        const email = emailInput.value.trim();
        const password = passInput.value;
        const btn = document.querySelector('#auth-view-signup .btn-outline');

        // 1. Validation
        if (!email) {
            emailInput.style.borderColor = '#ef4444';
            return ui.showToast("Email address is required.", "error");
        } else {
            emailInput.style.borderColor = 'var(--border-color)';
        }

        if (!this.isValidEmail(email)) {
            emailInput.style.borderColor = '#ef4444';
            return ui.showToast("Please enter a valid email format.", "error");
        }

        // Check password strength
        const passwordRequirements = this.checkPasswordStrength(password);
        if (!passwordRequirements.isStrong) {
            passInput.style.borderColor = '#ef4444';
            return ui.showToast(passwordRequirements.message, "error");
        } else {
            passInput.style.borderColor = 'var(--border-color)';
        }

        // 2. Execution
        this.setButtonLoading(btn, true, "Creating account...");

        try {
            const { data, error } = await supabaseInstance.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: window.location.origin
                }
            });

            if (error) {
                if (error.message.includes("already registered") || error.message.includes("User already registered")) {
                    ui.showToast("This email is already registered. Try logging in instead.", "warning");
                    this.toggleAuthView('login');
                } else if (error.message.includes("weak password")) {
                    ui.showToast("Password is too weak. Please use a stronger password.", "error");
                } else {
                    ui.showToast("Signup failed: " + error.message, "error");
                }
            } else {
                if (data.session) {
                    ui.showToast("Account forged! Welcome to the Archives.", "success");
                    document.getElementById('auth-modal').style.display = 'none';
                } else {
                    ui.showToast("Account created! Please check your email to verify your account.", "success");
                    document.getElementById('auth-modal').style.display = 'none';
                }
            }
        } catch (err) {
            console.error("Signup error:", err);
            ui.showToast("Network error: " + err.message, "error");
        } finally {
            this.setButtonLoading(btn, false, "Create Account");
        }
    },

    // --- PASSWORD STRENGTH CHECKER ---
    checkPasswordStrength(password) {
        const requirements = {
            isStrong: false,
            message: "",
            checks: {
                hasMinLength: password.length >= 8,
                hasUppercase: /[A-Z]/.test(password),
                hasLowercase: /[a-z]/.test(password),
                hasNumber: /[0-9]/.test(password),
                hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(password)
            }
        };

        // Minimum requirements (6 chars, 1 uppercase, 1 number)
        if (password.length < 6) {
            requirements.message = "Password must be at least 6 characters.";
            return requirements;
        }
        if (!requirements.checks.hasUppercase) {
            requirements.message = "Password must include at least one uppercase letter.";
            return requirements;
        }
        if (!requirements.checks.hasNumber) {
            requirements.message = "Password must include at least one number.";
            return requirements;
        }

        // Strong password (8+ chars, uppercase, lowercase, number, special)
        if (password.length >= 8 &&
            requirements.checks.hasUppercase &&
            requirements.checks.hasLowercase &&
            requirements.checks.hasNumber &&
            requirements.checks.hasSpecial) {
            requirements.isStrong = true;
            requirements.message = "Strong password!";
        } else {
            requirements.isStrong = true; // Meets minimum requirements
            requirements.message = "Password accepted.";
        }

        return requirements;
    },

    // --- GOOGLE OAUTH LOGIN ---
    async handleGoogleLogin() {
        if (!supabaseInstance) {
            return ui.showToast("Cloud features are currently offline.", "warning");
        }

        try {
            const { data, error } = await supabaseInstance.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: window.location.origin,
                    queryParams: {
                        access_type: 'offline',
                        prompt: 'consent'
                    }
                }
            });

            if (error) {
                throw error;
            }

            // User will be redirected to Google
            ui.showToast("Redirecting to Google...", "success");
        } catch (err) {
            console.error("Google login error:", err);
            ui.showToast("Google login failed: " + err.message, "error");
        }
    },

    // --- PASSWORD RESET ---
    async handlePasswordReset() {
        if (!supabaseInstance) {
            return ui.showToast("Cloud features are currently offline.", "warning");
        }

        const emailInput = document.getElementById('auth-reset-email');
        const email = emailInput.value.trim();
        const btn = document.querySelector('#auth-view-reset button');

        // 1. Validation
        if (!email) {
            emailInput.style.borderColor = '#ef4444';
            return ui.showToast("Email address is required.", "error");
        } else {
            emailInput.style.borderColor = 'var(--border-color)';
        }

        if (!this.isValidEmail(email)) {
            emailInput.style.borderColor = '#ef4444';
            return ui.showToast("Please enter a valid email format.", "error");
        }

        // 2. Execution
        this.setButtonLoading(btn, true, "Sending...");

        try {
            const { error } = await supabaseInstance.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/#access_token=`
            });

            if (error) {
                // Don't reveal if email exists or not (security best practice)
                ui.showToast("If an account exists with this email, you'll receive a password reset link shortly.", "success");
            } else {
                ui.showToast("Password reset link sent! Check your inbox.", "success");
            }
        } catch (err) {
            console.error("Password reset error:", err);
            ui.showToast("Failed to send reset link: " + err.message, "error");
        } finally {
            this.setButtonLoading(btn, false, "Send Reset Link");
        }
    },

    // --- EMAIL EXISTENCE CHECK (for better UX) ---
    async checkEmailExists(email) {
        if (!supabaseInstance) return null;

        try {
            // Use signInWithPassword to check if email exists
            // Note: This is a workaround - Supabase doesn't have a direct "check email" endpoint
            const { error } = await supabaseInstance.auth.signInWithPassword({
                email: email,
                password: 'dummy_password_for_check'
            });

            if (error) {
                if (error.message.includes("Invalid login credentials")) {
                    // Email exists but password wrong
                    return true;
                } else if (error.message.includes("Email not confirmed")) {
                    // Email exists but not verified
                    return true;
                } else if (error.message.includes("User not found") || error.message.includes("Invalid")) {
                    // Email doesn't exist
                    return false;
                }
            }
            return null; // Can't determine
        } catch (err) {
            console.error("Email check error:", err);
            return null;
        }
    },

    updateNavState() {
        const libTab = document.getElementById('nav-library');
        const profileTab = document.getElementById('nav-profile');
        const loginBtn = document.getElementById('nav-auth-btn');

        if (!loginBtn) return;

        // Check verification tag container existence, create if missing
        let verifyBadge = document.getElementById('nav-verify-badge');
        if (!verifyBadge) {
            verifyBadge = document.createElement('span');
            verifyBadge.id = 'nav-verify-badge';
            verifyBadge.style.cssText = "font-size:0.8rem; padding:0.2rem 0.5rem; border-radius:12px; margin-right:1rem; background:rgba(239, 68, 68, 0.2); color:#ef4444; display:none;";
            loginBtn.parentNode.insertBefore(verifyBadge, loginBtn);
        }

        if (this.session) {
            if (libTab) libTab.style.display = 'block';
            if (profileTab) profileTab.style.display = 'block';
            loginBtn.textContent = 'Logout';

            // Check if user is verified (Optional chaining to prevent crashes)
            const isVerified = this.session.user?.email_confirmed_at;
            if (isVerified === false || isVerified === null) {
                verifyBadge.textContent = '⚠️ Unverified Profile';
                verifyBadge.style.display = 'inline-block';
            } else {
                verifyBadge.style.display = 'none';
            }
        } else {
            if (libTab) libTab.style.display = 'none';
            if (profileTab) profileTab.style.display = 'none';
            loginBtn.textContent = 'Login / Sign Up';
            verifyBadge.style.display = 'none';
        }
    },

    // Helper function for the generator to interact with Supabase instance
    getInstance() {
        return supabaseInstance;
    }
};
