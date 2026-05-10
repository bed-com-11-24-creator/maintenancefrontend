import { api } from './services/api.js';
import { AuthModule } from './modules/auth.js';
import { StudentModule } from './modules/student.js';
import { AdminModule } from './modules/admin.js';
import { WorkerModule } from './modules/worker.js';

class App {
  constructor() {
    this.appElement = document.getElementById('app');
    this.user = null;
    this.init();
  }

  async init() {
    // Check for existing session
    if (api.token) {
      try {
        this.user = await api.getMe();
        this.renderDashboard();
      } catch (error) {
        console.error('Session restoration failed:', error);
        api.clearToken();
        this.renderLogin();
      }
    } else {
      this.renderLogin();
    }

    // Listen for unauthorized events (token expired)
    window.addEventListener('unauthorized', () => {
      this.renderLogin();
    });
  }

  renderLogin() {
    this.appElement.innerHTML = '';
    const auth = new AuthModule(this.appElement, (user) => {
      this.user = user;
      this.renderDashboard();
    });
    auth.render();
  }

  renderDashboard() {
    this.appElement.innerHTML = '';

    // Normalize role to lowercase (Oracle returns uppercase)
    const role = (this.user.role || this.user.ROLE || '').toLowerCase();

    switch (role) {
      case 'student':
        new StudentModule(this.appElement, this.user).render();
        break;
      case 'admin':
      case 'administrator':
        new AdminModule(this.appElement, this.user).render();
        break;
      case 'worker':
        new WorkerModule(this.appElement, this.user).render();
        break;
      default:
        console.error('Unknown role:', role);
        this.renderLogin();
    }
  }
}

// Start the app
new App();