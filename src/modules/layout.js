import { api } from '../services/api.js';

export class Layout {
  static wrap(user, contentHtml, activeTab = 'dashboard') {
    const isStudent = user.role === 'student';
    const isAdmin = user.role === 'administrator';
    const isWorker = user.role === 'worker';

    return `
      <div class="dashboard-layout" style="display: grid; grid-template-columns: 280px 1fr; min-height: 100vh;">
        <!-- Sidebar -->
        <aside style="background: var(--surface); border-right: 1px solid var(--border); padding: 2rem; display: flex; flex-direction: column;">
          <div style="margin-bottom: 3rem;">
            <h1 class="text-gradient" style="font-size: 1.5rem;">HMMS</h1>
          </div>
          
          <nav style="flex: 1;">
            <ul style="list-style: none;">
              ${this.navItem('Dashboard', 'dashboard', activeTab)}
              ${isStudent ? this.navItem('My Requests', 'requests', activeTab) : ''}
              ${isAdmin ? this.navItem('All Issues', 'issues', activeTab) : ''}
              ${isAdmin ? this.navItem('Inventory', 'inventory', activeTab) : ''}
              ${isAdmin ? this.navItem('Manage Users', 'users', activeTab) : ''}
              ${isWorker ? this.navItem('My Tasks', 'tasks', activeTab) : ''}
              ${this.navItem('Notifications', 'notifications', activeTab)}
            </ul>
          </nav>
          
          <div style="margin-top: auto; padding-top: 2rem; border-top: 1px solid var(--border);">
            <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
              <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--primary); display: flex; align-items: center; justify-content: center; font-weight: bold;">
                ${user.name.charAt(0)}
              </div>
              <div style="overflow: hidden;">
                <p style="font-weight: 600; font-size: 0.875rem; white-space: nowrap; text-overflow: ellipsis;">${user.name}</p>
                <p style="font-size: 0.75rem; color: var(--text-muted); text-transform: capitalize;">${user.role}</p>
              </div>
            </div>
            <button id="logout-btn" class="btn btn-ghost" style="width: 100%; justify-content: flex-start; color: var(--danger);">
              Sign Out
            </button>
          </div>
        </aside>
        
        <!-- Main Content -->
        <main style="padding: 2.5rem; overflow-y: auto; max-height: 100vh;">
          <div class="container" style="max-width: 1000px;">
            ${contentHtml}
          </div>
        </main>
      </div>
    `;
  }

  static navItem(label, id, activeId) {
    const isActive = id === activeId;
    return `
      <li style="margin-bottom: 0.5rem;">
        <a href="#" data-nav="${id}" class="btn ${isActive ? 'btn-primary' : 'btn-ghost'}" style="width: 100%; justify-content: flex-start;">
          ${label}
        </a>
      </li>
    `;
  }

  static setupEvents() {
    document.getElementById('logout-btn')?.addEventListener('click', () => {
      api.clearToken();
      window.location.reload();
    });
  }
}
