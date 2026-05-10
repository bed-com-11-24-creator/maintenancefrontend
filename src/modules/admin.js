import { api } from '../services/api.js';
import { Layout } from './layout.js';
import { toast } from '../services/notifications.js';
import { NotificationsModule } from './notifications.module.js';

export class AdminModule {
  constructor(container, user) {
    this.container = container;
    // Normalize user fields from uppercase to lowercase
    this.user = {
      id: user.ID || user.id,
      name: user.FULL_NAME || user.name,
      email: user.EMAIL || user.email,
      role: (user.ROLE || user.role || '').toLowerCase(),
      regNumber: user.REG_NUMBER || user.regNumber,
      phone: user.PHONE || user.phone,
    };
    this.activeTab = 'dashboard';
    this.issues = [];
    this.workers = [];
    this.stats = null;
    this.listenersAttached = false;
  }

  async render() {
    // Notifications tab — delegate entirely to NotificationsModule
    if (this.activeTab === 'notifications') {
      const mod = new NotificationsModule(this.container, this.user, (tab) => {
        this.activeTab = tab;
        this.listenersAttached = false; // reset so admin listeners re-attach on return
        this.render();
      });
      await mod.render();
      return;
    }

    if (this.activeTab === 'dashboard') {
      await this.renderDashboard();
    } else if (this.activeTab === 'issues') {
      await this.renderAllIssues();
    } else if (this.activeTab === 'users') {
      await this.renderUsers();
    } else if (this.activeTab === 'inventory') {
      await this.renderInventory();
    }

    // Ensure Modals exist
    this.ensureModals();

    this.setupListeners();
  }

  ensureModals() {
    if (!document.getElementById('details-modal')) {
      const modalWrapper = document.createElement('div');
      modalWrapper.innerHTML = this.getDetailsModalHtml();
      document.body.appendChild(modalWrapper.firstElementChild);
    }
    if (!document.getElementById('inventory-modal')) {
      const modalWrapper = document.createElement('div');
      modalWrapper.innerHTML = this.getInventoryModalHtml();
      document.body.appendChild(modalWrapper.firstElementChild);
    }
  }

  getDetailsModalHtml() {
    return `
      <div class="modal-overlay" id="details-modal">
        <div class="modal-content" style="max-width: 650px;">
          <div class="modal-header">
            <h2 id="modal-issue-id">Issue Details</h2>
            <button class="btn btn-ghost" id="close-details-modal" style="font-size: 1.5rem;">&times;</button>
          </div>
          <div id="modal-body" style="display: flex; flex-direction: column; gap: 1.5rem;">
            <!-- Content Injected -->
          </div>
        </div>
      </div>
    `;
  }

  getInventoryModalHtml() {
    return `
      <div class="modal-overlay" id="inventory-modal">
        <div class="modal-content">
          <div class="modal-header">
            <h2 id="inv-modal-title">Inventory Item</h2>
            <button class="btn btn-ghost" id="close-inventory-modal" style="font-size: 1.5rem;">&times;</button>
          </div>
          <form id="inventory-form">
            <div style="margin-bottom: 1rem;">
              <label>Item Name</label>
              <input type="text" id="inv-name" required placeholder="e.g. Copper Pipe">
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
              <div>
                <label>Type</label>
                <select id="inv-type" required>
                  <option value="Tool">Tool</option>
                  <option value="Spare Part" selected>Spare Part</option>
                  <option value="Consumable">Consumable</option>
                </select>
              </div>
              <div>
                <label>Quantity</label>
                <input type="number" id="inv-quantity" required min="0" value="1">
              </div>
            </div>
            <div style="margin-bottom: 1.5rem;">
              <label>Storage Location</label>
              <input type="text" id="inv-location" required placeholder="e.g. Main Store, Shelf B">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%;">Save Item</button>
          </form>
        </div>
      </div>
    `;
  }

  async renderDashboard() {
    this.stats = await api.getStats().catch(() => ({ pending: 0, in_progress: 0, resolved: 0, total: 0 }));
    this.issues = await api.getIssues({ limit: 5 }).catch(() => []);

    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2.5rem;">
          <h1 style="font-size: 2.5rem;" class="text-gradient">Admin Overview</h1>
          <p style="color: var(--text-muted);">Campus maintenance metrics and activity.</p>
        </header>

        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.5rem; margin-bottom: 3rem;">
          ${this.statCard('Open Pending', this.stats.pending ?? 0, 'warning')}
          ${this.statCard('In Progress', this.stats.in_progress ?? 0, 'primary')}
          ${this.statCard('Resolved', this.stats.resolved ?? 0, 'success')}
          ${this.statCard('System Users', this.stats.users ?? 0, 'secondary')}
        </div>

        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem;">
          <section class="glass-card" style="padding: 0;">
            <div style="padding: 1.5rem; display: flex; justify-content: space-between; align-items: center;">
              <h2 style="font-size: 1.25rem;">Recent Requests</h2>
              <button class="btn btn-ghost" data-nav="issues" style="font-size: 0.875rem;">View All</button>
            </div>
            <table style="width: 100%; border-collapse: collapse;">
              <tbody>
                ${this.issues.map(issue => `
                  <tr style="border-bottom: 1px solid var(--border);">
                    <td style="padding: 1.25rem 1.5rem;">
                      <p style="font-weight: 600; font-size: 0.875rem;">${issue.title}</p>
                      <p style="font-size: 0.75rem; color: var(--text-muted);">${issue.block}, ${issue.roomNumber}</p>
                    </td>
                    <td style="padding: 1.25rem 1.5rem;">
                      <span class="badge badge-${issue.status.replace('_', '-')}">${issue.status.replace('_', ' ')}</span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </section>

          <section class="glass-card">
            <h2 style="font-size: 1.25rem; margin-bottom: 1.5rem;">Control Panel</h2>
            <div style="display: flex; flex-direction: column; gap: 1rem;">
              <button class="btn btn-ghost" style="width: 100%; justify-content: flex-start; border: 1px solid var(--border);" data-nav="users">Manage Staff</button>
              <button class="btn btn-ghost" style="width: 100%; justify-content: flex-start; border: 1px solid var(--border);" data-nav="inventory">Inventory Hub</button>
              <button class="btn btn-primary" style="width: 100%; justify-content: flex-start;" data-nav="issues">Assign Work Orders</button>
            </div>
          </section>
        </div>
      </div>
    `;

    this.container.innerHTML = Layout.wrap(this.user, content, this.activeTab);
  }

  async renderAllIssues() {
    this.issues = await api.getIssues();
    const allUsers = await api.getUsers().catch(() => []);
    this.workers = allUsers
      .filter(u => (u.role || u.ROLE || '').toLowerCase() === 'worker')
      .map(u => ({
        id: u.ID || u.id,
        name: u.FULL_NAME || u.name,
        email: u.EMAIL || u.email,
        role: (u.ROLE || u.role || '').toLowerCase(),
      }));

    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2rem;">
          <h1 style="font-size: 2rem;">Master Issues List</h1>
          <p style="color: var(--text-muted);">Central tracking for all maintenance operations.</p>
        </header>

        <div class="glass-card" style="padding: 0;">
          <table style="width: 100%; border-collapse: collapse; text-align: left;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border);">
                <th style="padding: 1.5rem;">Issue Details</th>
                <th style="padding: 1.5rem;">Status</th>
                <th style="padding: 1.5rem;">Assignment</th>
                <th style="padding: 1.5rem; text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${this.issues.map(issue => `
                <tr style="border-bottom: 1px solid var(--border);">
                  <td style="padding: 1.5rem;">
                    <p style="font-size: 0.75rem; color: var(--primary); font-weight: bold;">#MNT-${issue.id}</p>
                    <p style="font-weight: 600;">${issue.title}</p>
                    <p style="font-size: 0.75rem; color: var(--text-muted);">${issue.block}, ${issue.roomNumber}</p>
                  </td>
                  <td style="padding: 1.5rem;">
                    <span class="badge badge-${issue.status.replace('_', '-')}">${issue.status.replace('_', ' ')}</span>
                  </td>
                  <td style="padding: 1.5rem;">
                    <select class="assign-worker" data-issue-id="${issue.id}" style="font-size: 0.8rem; padding: 0.25rem;">
                      <option value="">Unassigned</option>
                      ${this.workers.map(w => `
                        <option value="${w.id}" ${issue.worker?.id == w.id ? 'selected' : ''}>${w.name}</option>
                      `).join('')}
                    </select>
                  </td>
                  <td style="padding: 1.5rem; text-align: right;">
                    <button class="btn btn-ghost show-details" data-id="${issue.id}" style="border: 1px solid var(--border); font-size: 0.75rem;">Details</button>
                    <button class="btn btn-ghost delete-issue" data-id="${issue.id}" style="color: var(--danger); font-size: 0.75rem;">&times;</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.container.innerHTML = Layout.wrap(this.user, content, this.activeTab);
  }

  async renderUsers() {
    const rawUsers = await api.getUsers().catch(() => []);
    const users = rawUsers.map(u => ({
      id: u.ID || u.id,
      name: u.FULL_NAME || u.name,
      email: u.EMAIL || u.email,
      role: (u.ROLE || u.role || '').toLowerCase(),
    }));

    const content = `
      <div class="fade-in">
        <h1 style="margin-bottom: 2rem;">User Management</h1>
        <div class="glass-card" style="padding: 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border); text-align: left;">
                <th style="padding: 1.5rem;">User</th>
                <th style="padding: 1.5rem;">Role</th>
                <th style="padding: 1.5rem; text-align: right;">Operations</th>
              </tr>
            </thead>
            <tbody>
              ${users.map(u => `
                <tr style="border-bottom: 1px solid var(--border);">
                  <td style="padding: 1.5rem;">
                    <p style="font-weight: 600;">${u.name}</p>
                    <p style="font-size: 0.875rem; color: var(--text-muted);">${u.email}</p>
                  </td>
                  <td style="padding: 1.5rem; text-transform: capitalize;">
                    <span style="color: ${u.role === 'administrator' ? 'var(--primary)' : 'var(--text)'}">${u.role}</span>
                  </td>
                  <td style="padding: 1.5rem; text-align: right;">
                    <button class="btn btn-ghost delete-user" data-id="${u.id}" style="color: var(--danger); font-size: 0.75rem;">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    this.container.innerHTML = Layout.wrap(this.user, content, this.activeTab);
  }

  async renderInventory() {
    const inventory = await api.getInventory().catch(() => []);

    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center;">
          <h1 style="margin: 0;">Inventory Hub</h1>
          <button class="btn btn-primary" id="add-inventory-btn">+ New Item</button>
        </header>

        <div class="glass-card" style="padding: 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border); text-align: left;">
                <th style="padding: 1.5rem;">Item</th>
                <th style="padding: 1.5rem;">Stock Level</th>
                <th style="padding: 1.5rem; text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${inventory.length ? inventory.map(item => `
                <tr style="border-bottom: 1px solid var(--border);">
                  <td style="padding: 1.5rem;">
                    <p style="font-weight: 600;">${item.name}</p>
                    <p style="font-size: 0.75rem; color: var(--text-muted);">${item.category || 'General'}</p>
                  </td>
                  <td style="padding: 1.5rem;">
                    <span style="font-weight: bold; color: var(--${item.quantity < 5 ? 'danger' : 'success'})">${item.quantity}</span>
                  </td>
                  <td style="padding: 1.5rem; text-align: right;">
                    <button class="btn btn-ghost edit-inventory" data-id="${item.id}" style="font-size: 0.75rem; border: 1px solid var(--border);">Edit</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="3" style="padding: 3rem; text-align: center; color: var(--text-muted);">No stock items found.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
    this.container.innerHTML = Layout.wrap(this.user, content, this.activeTab);
  }

  statCard(label, value, color) {
    return `
      <div class="glass-card" style="padding: 1.5rem; border-left: 4px solid var(--${color});">
        <p style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 0.5rem;">${label}</p>
        <p style="font-size: 2rem; font-weight: 700;">${value}</p>
      </div>
    `;
  }

  setupListeners() {
    Layout.setupEvents();

    if (!this.listenersAttached) {
      document.body.addEventListener('click', (e) => {
        const navLink = e.target.closest('[data-nav]');
        if (navLink) {
          e.preventDefault();
          this.activeTab = navLink.getAttribute('data-nav');
          this.render();
        }
      });
      this.listenersAttached = true;
    }

    const invModal = document.getElementById('inventory-modal');
    const detailsModal = document.getElementById('details-modal');

    const invForm = document.getElementById('inventory-form');
    if (invForm) {
      invForm.onsubmit = async (e) => {
        e.preventDefault();
        const data = {
          name: document.getElementById('inv-name').value,
          type: document.getElementById('inv-type').value,
          quantity: Number(document.getElementById('inv-quantity').value),
          location: document.getElementById('inv-location').value,
          status: 'In Stock'
        };
        try {
          await api.createInventoryItem(data);
          toast.success('Inventory updated!');
          invModal.classList.remove('active');
          this.render();
        } catch (err) { toast.error(err.message); }
      };
    }

    document.querySelectorAll('.assign-worker').forEach(select => {
      select.onchange = async (e) => {
        const issueId = e.target.getAttribute('data-issue-id');
        const workerId = e.target.value;
        try {
          await api.updateIssue(issueId, { workerId: workerId ? Number(workerId) : null, status: workerId ? 'in_progress' : 'pending' });
          toast.success('Assignment updated!');
          this.render();
        } catch (err) { toast.error(err.message); }
      };
    });

    document.querySelectorAll('.show-details').forEach(btn => {
      btn.onclick = async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const issue = this.issues.find(i => i.id == id);
        if (!issue) return;

        document.getElementById('modal-issue-id').textContent = `MNT-${issue.id}`;
        document.getElementById('modal-body').innerHTML = `<p style="color: var(--text-muted); text-align: center; padding: 2rem;">Loading...</p>`;
        detailsModal.classList.add('active');

        const [timeline, photos] = await Promise.all([
          api.getTimeline(id).catch(() => []),
          api.getPhotos(id).catch(() => []),
        ]);

        const photoUrls = photos
          .map(p => p.URL || p.url)
          .filter(Boolean)
          .map(url => url.startsWith('http') ? url : `http://localhost:3000${url}`);

        document.getElementById('modal-body').innerHTML = `
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div class="glass-card" style="padding: 1rem; background: rgba(255,255,255,0.03);">
              <p style="font-size: 0.75rem; color: var(--text-muted);">Reporter</p>
              <p style="font-weight: 600;">${issue.student?.name || issue.STUDENT_NAME || issue.student_name || 'Unknown'}</p>
            </div>
            <div class="glass-card" style="padding: 1rem; background: rgba(255,255,255,0.03);">
              <p style="font-size: 0.75rem; color: var(--text-muted);">Status</p>
              <p style="font-weight: 600; text-transform: capitalize;">${issue.status.replace('_', ' ')}</p>
            </div>
            <div class="glass-card" style="padding: 1rem; background: rgba(255,255,255,0.03);">
              <p style="font-size: 0.75rem; color: var(--text-muted);">Category</p>
              <p style="font-weight: 600; text-transform: capitalize;">${issue.category || issue.CATEGORY || '—'}</p>
            </div>
            <div class="glass-card" style="padding: 1rem; background: rgba(255,255,255,0.03);">
              <p style="font-size: 0.75rem; color: var(--text-muted);">Urgency</p>
              <p style="font-weight: 600; text-transform: capitalize;">${issue.urgency || issue.URGENCY || '—'}</p>
            </div>
          </div>

          ${(issue.description || issue.DESCRIPTION) ? `
          <div>
            <h4 style="margin-bottom: 0.5rem; font-size: 0.875rem; color: var(--text-muted);">Description</h4>
            <p style="font-size: 0.875rem; line-height: 1.6;">${issue.description || issue.DESCRIPTION}</p>
          </div>
          ` : ''}

          <div>
            <h4 style="margin-bottom: 0.75rem;">
              📷 Attached Photos
              <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: normal; margin-left: 0.5rem;">${photoUrls.length} photo${photoUrls.length !== 1 ? 's' : ''}</span>
            </h4>
            ${photoUrls.length ? `
              <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 0.75rem;">
                ${photoUrls.map(url => `
                  <a href="${url}" target="_blank" title="Click to open full size">
                    <img
                      src="${url}"
                      alt="Issue photo"
                      style="width: 100%; height: 140px; object-fit: cover; border-radius: var(--radius-md); border: 1px solid var(--border); cursor: pointer; transition: opacity 0.2s;"
                      onmouseover="this.style.opacity='0.8'"
                      onmouseout="this.style.opacity='1'"
                      onerror="this.parentElement.innerHTML='<p style=\\'font-size:0.75rem;color:var(--text-muted);padding:0.5rem;\\'>Image unavailable</p>'"
                    >
                  </a>
                `).join('')}
              </div>
            ` : `
              <p style="font-size: 0.875rem; color: var(--text-muted); padding: 1rem; background: rgba(255,255,255,0.03); border-radius: var(--radius-md); text-align: center;">
                No photos attached to this issue.
              </p>
            `}
          </div>

          <div>
            <h4 style="margin-bottom: 0.75rem;">System Timeline</h4>
            <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 180px; overflow-y: auto;">
              ${timeline.length ? timeline.map(t => `
                <div style="font-size: 0.8rem; padding: 0.5rem 0.75rem; border-left: 2px solid var(--primary); background: rgba(255,255,255,0.02); border-radius: 0 var(--radius-sm) var(--radius-sm) 0;">
                  <strong>${t.EVENT_TYPE || t.event_type || t.event}</strong>
                  ${t.NOTE || t.note ? `<span style="color: var(--text-muted);"> — ${t.NOTE || t.note}</span>` : ''}
                </div>
              `).join('') : '<p style="font-size: 0.875rem; color: var(--text-muted);">No timeline entries yet.</p>'}
            </div>
          </div>

          <div style="display: flex; gap: 1rem; align-items: center; padding-top: 0.5rem; border-top: 1px solid var(--border);">
            <select id="modal-status-select" style="flex: 1; font-size: 0.875rem;">
              <option value="pending"    ${(issue.status || issue.STATUS) === 'pending'     ? 'selected' : ''}>Pending</option>
              <option value="in_progress"${(issue.status || issue.STATUS) === 'in_progress' ? 'selected' : ''}>In Progress</option>
              <option value="resolved"   ${(issue.status || issue.STATUS) === 'resolved'    ? 'selected' : ''}>Resolved</option>
            </select>
            <button class="btn btn-primary" id="modal-update-status" style="white-space: nowrap;">Update Status</button>
          </div>
        `;

        document.getElementById('modal-update-status').onclick = async () => {
          const newStatus = document.getElementById('modal-status-select').value;
          try {
            await api.updateIssue(issue.id, { status: newStatus });
            toast.success('Status updated!');
            detailsModal.classList.remove('active');
            this.render();
          } catch (err) {
            toast.error('Error: ' + err.message);
          }
        };
      };
    });

    document.querySelectorAll('.delete-issue').forEach(btn => {
      btn.onclick = async () => {
        if (confirm('Delete this report?')) {
          await api.deleteIssue(btn.dataset.id);
          this.render();
        }
      };
    });

    document.querySelectorAll('.delete-user').forEach(btn => {
      btn.onclick = async () => {
        if (confirm('Delete this user?')) {
          await api.deleteUser(btn.dataset.id);
          this.render();
        }
      };
    });

    if (document.getElementById('close-details-modal')) document.getElementById('close-details-modal').onclick = () => detailsModal.classList.remove('active');
    if (document.getElementById('close-inventory-modal')) document.getElementById('close-inventory-modal').onclick = () => invModal.classList.remove('active');
    if (document.getElementById('add-inventory-btn')) document.getElementById('add-inventory-btn').onclick = () => invModal.classList.add('active');
  }
}