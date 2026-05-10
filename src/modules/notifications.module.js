import { api } from '../services/api.js';
import { Layout } from './layout.js';

export class NotificationsModule {
  constructor(container, user, onBack) {
    this.container = container;
    this.user = user;
    this.onBack = onBack;
  }

  async render() {
    const role = this.user.role;
    let notifications = [];

    try {
      if (role === 'student') {
        notifications = await this.getStudentNotifications();
      } else if (role === 'administrator' || role === 'admin') {
        notifications = await this.getAdminNotifications();
      } else if (role === 'worker') {
        notifications = await this.getWorkerNotifications();
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }

    const subtitle = role === 'student'
      ? 'Updates on your maintenance requests.'
      : role === 'worker'
      ? 'Tasks assigned and updated for you.'
      : 'System-wide alerts and new issues.';

    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2.5rem;">
          <h1 style="font-size: 2rem; margin-bottom: 0.5rem;">Notifications</h1>
          <p style="color: var(--text-muted);">${subtitle}</p>
        </header>

        <div class="glass-card" style="padding: 0;">
          ${notifications.length ? `
            <ul style="list-style: none; margin: 0; padding: 0;">
              ${notifications.map((n, i) => `
                <li style="padding: 1.25rem 1.5rem; display: flex; align-items: flex-start; gap: 1rem;
                  border-bottom: ${i < notifications.length - 1 ? '1px solid var(--border)' : 'none'};">
                  <div style="width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex-shrink: 0;
                    background: ${n.urgent ? 'var(--danger)' : 'var(--primary)'};">
                  </div>
                  <div style="flex: 1;">
                    <p style="font-weight: 600; margin-bottom: 0.25rem;">${n.title}</p>
                    <p style="font-size: 0.875rem; color: var(--text-muted);">${n.body}</p>
                    <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">${n.time}</p>
                  </div>
                  ${n.badge ? `<span class="badge badge-${n.badge}" style="flex-shrink: 0;">${n.badge.replace('-', ' ')}</span>` : ''}
                </li>
              `).join('')}
            </ul>
          ` : `
            <div style="padding: 4rem; text-align: center; color: var(--text-muted);">
              <p style="font-size: 2rem; margin-bottom: 1rem;">🔔</p>
              <p>You're all caught up — no new notifications.</p>
            </div>
          `}
        </div>
      </div>
    `;

    this.container.innerHTML = Layout.wrap(this.user, content, 'notifications');
    Layout.setupEvents();

    document.querySelectorAll('[data-nav]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.onBack(e.currentTarget.getAttribute('data-nav'));
      });
    });
  }

  async getStudentNotifications() {
    const issues = await api.getMyIssues().catch(() => []);
    const notifications = [];

    await Promise.all(issues.map(async (issue) => {
      const timeline = await api.getTimeline(issue.id).catch(() => []);
      timeline.forEach(entry => {
        notifications.push({
          title: `Update on: ${issue.title}`,
          body: `${entry.event}${entry.description ? ' — ' + entry.description : ''}`,
          time: new Date(entry.createdAt).toLocaleString(),
          urgent: issue.urgency === 'emergency' || issue.urgency === 'high',
          badge: issue.status.replace('_', '-'),
        });
      });
    }));

    return notifications.sort((a, b) => new Date(b.time) - new Date(a.time));
  }

  async getAdminNotifications() {
    const issues = await api.getIssues().catch(() => []);
    const notifications = [];

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 3);

    issues.forEach(issue => {
      const isNew = new Date(issue.createdAt) >= cutoff;
      const isUrgent = issue.urgency === 'emergency' || issue.urgency === 'high';

      if (isUrgent || isNew) {
        notifications.push({
          title: isUrgent ? `Urgent Issue: ${issue.title}` : `New Issue: ${issue.title}`,
          body: `${issue.block}, Room ${issue.roomNumber} — ${issue.category} (${issue.urgency})`,
          time: new Date(issue.createdAt).toLocaleString(),
          urgent: isUrgent,
          badge: issue.status.replace('_', '-'),
        });
      }
    });

    return notifications.sort((a, b) => (b.urgent - a.urgent) || (new Date(b.time) - new Date(a.time)));
  }

  async getWorkerNotifications() {
    const allIssues = await api.getIssues().catch(() => []);
    const tasks = allIssues.filter(i => i.worker?.id == this.user.id);

    return tasks
      .map(issue => ({
        title: `Task Assigned: ${issue.title}`,
        body: `${issue.block}, Room ${issue.roomNumber} — ${issue.category}`,
        time: new Date(issue.updatedAt || issue.createdAt).toLocaleString(),
        urgent: issue.urgency === 'emergency' || issue.urgency === 'high',
        badge: issue.status.replace('_', '-'),
      }))
      .sort((a, b) => (b.urgent - a.urgent) || (new Date(b.time) - new Date(a.time)));
  }
}
