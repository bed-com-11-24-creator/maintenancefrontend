import { api } from '../services/api.js';
import { Layout } from './layout.js';
import { toast } from '../services/notifications.js';
import { NotificationsModule } from './notifications.module.js';

export class WorkerModule {
  constructor(container, user) {
    this.container = container;
    this.user = {
      id: user.ID || user.id,
      name: user.FULL_NAME || user.name,
      email: user.EMAIL || user.email,
      role: (user.ROLE || user.role || '').toLowerCase(),
      regNumber: user.REG_NUMBER || user.regNumber,
      phone: user.PHONE || user.phone,
    };
    this.activeTab = 'dashboard';
    this.tasks = [];
  }

  async render() {
    // Notifications tab — delegate entirely to NotificationsModule
    if (this.activeTab === 'notifications') {
      const mod = new NotificationsModule(this.container, this.user, (tab) => {
        this.activeTab = tab;
        this.render();
      });
      await mod.render();
      return;
    }

    const allIssues = await api.getIssues().catch(() => []);
    this.tasks = allIssues.filter(i => i.worker?.id == this.user.id);

    if (this.activeTab === 'dashboard') {
      await this.renderDashboard();
    } else if (this.activeTab === 'tasks') {
      await this.renderTasks();
    }

    if (!document.getElementById('worker-task-modal')) {
      const modalWrapper = document.createElement('div');
      modalWrapper.innerHTML = this.getTaskModalHtml();
      document.body.appendChild(modalWrapper.firstElementChild);
    }

    this.setupListeners();
  }

  getTaskModalHtml() {
    return `
      <div class="modal-overlay" id="worker-task-modal">
        <div class="modal-content" style="max-width: 600px;">
          <div class="modal-header">
            <h2 id="task-modal-title">Task Details</h2>
            <button class="btn btn-ghost" id="close-task-modal" style="font-size: 1.5rem;">&times;</button>
          </div>
          <div id="task-modal-body" style="display: flex; flex-direction: column; gap: 1.5rem;">
            <!-- Content Injected Here -->
          </div>
        </div>
      </div>
    `;
  }

  async renderDashboard() {
    const activeTasks = this.tasks.filter(t => t.status === 'in_progress').length;
    const pendingTasks = this.tasks.filter(t => t.status === 'pending').length;
    const completedTasks = this.tasks.filter(t => t.status === 'resolved').length;
    const firstName = this.user.name ? this.user.name.split(' ')[0] : 'Worker';

    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2.5rem;">
          <h1 style="font-size: 2.5rem;" class="text-gradient">Welcome back, ${firstName}</h1>
          <p style="color: var(--text-muted);">You have ${activeTasks + pendingTasks} active assignments today.</p>
        </header>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; margin-bottom: 3rem;">
          <div class="stat-card" style="border-left: 4px solid var(--primary);">
            <span class="stat-label">In Progress</span>
            <span class="stat-value">${activeTasks}</span>
          </div>
          <div class="stat-card" style="border-left: 4px solid var(--warning);">
            <span class="stat-label">Waiting to Start</span>
            <span class="stat-value">${pendingTasks}</span>
          </div>
          <div class="stat-card" style="border-left: 4px solid var(--success);">
            <span class="stat-label">Resolved This Month</span>
            <span class="stat-value">${completedTasks}</span>
          </div>
        </div>

        <section class="glass-card">
          <h2 style="margin-bottom: 1.5rem; font-size: 1.25rem;">Priority Assignments</h2>
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            ${this.tasks.filter(t => t.status !== 'resolved').slice(0, 3).map(task => `
              <div style="padding: 1.25rem; background: rgba(255,255,255,0.03); border-radius: var(--radius-md); display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <p style="font-weight: 600; font-size: 1rem;">${task.title}</p>
                  <p style="font-size: 0.875rem; color: var(--text-muted);">${task.block}, Room ${task.roomNumber}</p>
                </div>
                <button class="btn btn-primary show-task-details" data-id="${task.id}">Open Task</button>
              </div>
            `).join('') || '<p style="text-align: center; color: var(--text-muted); padding: 2rem;">No priority tasks. Great job!</p>'}
          </div>
          <button class="btn btn-ghost" data-nav="tasks" style="width: 100%; margin-top: 1.5rem;">View All Tasks</button>
        </section>
      </div>
    `;

    this.container.innerHTML = Layout.wrap(this.user, content, this.activeTab);
  }

  async renderTasks() {
    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2.5rem;">
          <h1 style="font-size: 2rem;">Task Management</h1>
          <p style="color: var(--text-muted);">List of all maintenance requests assigned to you.</p>
        </header>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.5rem;">
          ${this.tasks.length ? this.tasks.map(task => `
            <div class="glass-card fade-in" style="display: flex; flex-direction: column; border-top: 4px solid var(--${this.getUrgencyColor(task.urgency)});">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
                <span class="badge badge-${task.status.replace('_', '-')}">${task.status.replace('_', ' ')}</span>
                <span style="font-size: 0.75rem; color: var(--text-muted);">#MNT-${task.id}</span>
              </div>
              <h3 style="margin-bottom: 0.5rem;">${task.title}</h3>
              <p style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 1rem;">
                <strong>Location:</strong> ${task.block}, Room ${task.roomNumber}<br>
                <strong>Urgency:</strong> ${task.urgency.toUpperCase()}
              </p>
              <div style="margin-top: auto; display: flex; gap: 0.5rem; padding-top: 1rem;">
                <button class="btn btn-primary show-task-details" data-id="${task.id}" style="flex: 2;">Manage</button>
                <button class="btn btn-ghost quick-update-status" data-id="${task.id}" data-status="${task.status === 'pending' ? 'in_progress' : 'resolved'}" style="flex: 1; border: 1px solid var(--border);">
                  ${task.status === 'pending' ? 'Start' : 'Finish'}
                </button>
              </div>
            </div>
          `).join('') : `
            <div class="glass-card" style="grid-column: 1 / -1; text-align: center; padding: 4rem;">
              <p style="color: var(--text-muted);">No tasks found.</p>
            </div>
          `}
        </div>
      </div>
    `;

    this.container.innerHTML = Layout.wrap(this.user, content, this.activeTab);
  }

  getUrgencyColor(urgency) {
    switch (urgency) {
      case 'low': return 'success';
      case 'medium': return 'warning';
      case 'high': return 'danger';
      case 'emergency': return 'danger';
      default: return 'secondary';
    }
  }

  setupListeners() {
    Layout.setupEvents();

    document.querySelectorAll('[data-nav]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.activeTab = e.currentTarget.getAttribute('data-nav');
        this.render();
      });
    });

    const modal = document.getElementById('worker-task-modal');
    const closeBtn = document.getElementById('close-task-modal');

    // Open task details modal
    document.querySelectorAll('.show-task-details').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const task = this.tasks.find(t => t.id == id);
        if (!task) return;

        const timeline = await api.getTimeline(id).catch(() => []);

        document.getElementById('task-modal-title').textContent = `Manage Task #MNT-${task.id}`;
        document.getElementById('task-modal-body').innerHTML = `
          <div class="glass-card" style="padding: 1rem; background: rgba(255,255,255,0.03);">
            <p style="font-size: 0.75rem; color: var(--text-muted);">Issue Description</p>
            <p style="margin-top: 0.5rem;">${task.description || 'No detailed description.'}</p>
          </div>

          <div>
            <h4 style="margin-bottom: 1rem;">Timeline & Updates</h4>
            <div style="display: flex; flex-direction: column; gap: 0.75rem; max-height: 200px; overflow-y: auto; padding-right: 0.5rem;">
              ${timeline.map(entry => `
                <div style="font-size: 0.875rem; padding-left: 1rem; border-left: 2px solid var(--border);">
                  <span style="color: var(--primary); font-weight: 600;">${entry.event}</span> - 
                  <span style="color: var(--text-muted);">${new Date(entry.createdAt).toLocaleTimeString()}</span>
                  <p style="font-size: 0.8rem;">${entry.description || ''}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <div style="display: flex; gap: 0.5rem;">
            <input type="text" id="timeline-description" placeholder="Add a status update (e.g. Parts ordered)..." style="flex: 1;">
            <button class="btn btn-primary" id="post-timeline-btn" style="white-space: nowrap;">Post</button>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <button class="btn btn-success" id="complete-task-btn">Complete Task</button>
            <button class="btn btn-ghost" style="border: 1px solid var(--border);" id="close-modal-inner">Back</button>
          </div>
        `;

        modal.classList.add('active');

        document.getElementById('post-timeline-btn').onclick = async () => {
          const desc = document.getElementById('timeline-description').value.trim();
          if (!desc) return toast.error('Please enter an update message.');
          try {
            await api.addTimelineEntry(task.id, { event: 'Worker Update', description: desc });
            toast.success('Update posted!');
            modal.classList.remove('active');
            this.render();
          } catch (err) {
            toast.error('Error: ' + err.message);
          }
        };

        document.getElementById('complete-task-btn').onclick = async () => {
          if (!confirm('Mark this task as resolved?')) return;
          try {
            await api.updateIssue(task.id, { status: 'resolved' });
            toast.success('Task marked as resolved!');
            modal.classList.remove('active');
            this.render();
          } catch (err) {
            toast.error('Error: ' + err.message);
          }
        };

        document.getElementById('close-modal-inner').onclick = () => modal.classList.remove('active');
      });
    });

    // Quick status update buttons on task cards
    document.querySelectorAll('.quick-update-status').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.getAttribute('data-id');
        const status = e.target.getAttribute('data-status');
        try {
          await api.updateIssue(id, { status });
          toast.success(`Status updated to ${status.replace('_', ' ')}`);
          this.render();
        } catch (error) {
          toast.error('Error: ' + error.message);
        }
      });
    });

    if (closeBtn) closeBtn.onclick = () => modal.classList.remove('active');
    if (modal) {
      modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('active'); };
    }
  }
}