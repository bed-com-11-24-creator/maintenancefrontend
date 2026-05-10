import { api } from '../services/api.js';
import { toast } from '../services/notifications.js';

export class AuthModule {
  constructor(container, onLoginSuccess) {
    this.container = container;
    this.onLoginSuccess = onLoginSuccess;
    this.mode = 'login'; // 'login' or 'register'
  }

  render() {
    const isLogin = this.mode === 'login';

    this.container.innerHTML = `
      <div class="auth-container fade-in" style="display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 20px;">
        <div class="glass-card" style="width: 100%; max-width: 400px;">
          <div style="text-align: center; margin-bottom: 2rem;">
            <h1 class="text-gradient" style="font-size: 2.5rem; margin-bottom: 0.5rem;">HMMS</h1>
            <p style="color: var(--text-muted);">${isLogin ? 'Welcome back! Please sign in.' : 'Create an account to get started.'}</p>
          </div>
          
          <form id="auth-form">
            ${!isLogin ? `
              <div style="margin-bottom: 1.25rem;">
                <label for="name">Full Name</label>
                <input type="text" id="name" placeholder="John Doe" required>
              </div>
            ` : ''}

            <div style="margin-bottom: 1.25rem;">
              <label for="email">Email Address</label>
              <input type="email" id="email" placeholder="student@university.edu" required>
            </div>
            
            <div style="margin-bottom: 1.25rem;">
              <label for="password">Password</label>
              <input type="password" id="password" placeholder="••••••••" required>
            </div>

            ${!isLogin ? `
              <div style="margin-bottom: 1.5rem;">
                <label for="role">Role</label>
                <select id="role" required>
                  <option value="student">Student</option>
                  <option value="worker">Maintenance Staff (Worker)</option>
                </select>
              </div>
            ` : ''}
            
            <div id="error-message" style="color: var(--danger); font-size: 0.875rem; margin-bottom: 1rem; display: none; text-align: center;"></div>
            
            <button type="submit" class="btn btn-primary" style="width: 100%;">
              ${isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>
          
          <div style="margin-top: 2rem; text-align: center; font-size: 0.875rem;">
            <p style="color: var(--text-muted);">
              ${isLogin ? "Don't have an account?" : "Already have an account?"} 
              <a href="#" id="toggle-mode" style="color: var(--primary); text-decoration: none; font-weight: 600;">
                ${isLogin ? 'Sign Up' : 'Sign In'}
              </a>
            </p>
          </div>
        </div>
      </div>
    `;

    this.setupListeners();
  }

  setupListeners() {
    const form = document.getElementById('auth-form');
    const errorDiv = document.getElementById('error-message');
    const toggleLink = document.getElementById('toggle-mode');

    toggleLink.addEventListener('click', (e) => {
      e.preventDefault();
      this.mode = this.mode === 'login' ? 'register' : 'login';
      this.render();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      
      const submitBtn = form.querySelector('button');
      submitBtn.disabled = true;
      submitBtn.textContent = this.mode === 'login' ? 'Signing in...' : 'Creating account...';
      errorDiv.style.display = 'none';

      try {
        if (this.mode === 'login') {
          const response = await api.login(email, password);
          api.setToken(response.access_token);
          this.onLoginSuccess(response.user || response); // ← FIXED: fallback to full response if user is not nested
        } else {
          const name = document.getElementById('name').value;
          const role = document.getElementById('role').value;
          
          await api.register({ name, email, password, role });
          
          toast.success('Account created successfully! Please sign in.');
          this.mode = 'login';
          this.render();
        }
      } catch (error) {
        errorDiv.textContent = error.message || 'Operation failed';
        errorDiv.style.display = 'block';
        submitBtn.disabled = false;
        submitBtn.textContent = this.mode === 'login' ? 'Sign In' : 'Create Account';
      }
    });
  }
}