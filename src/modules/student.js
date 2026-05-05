import { api } from '../services/api.js';
import { Layout } from './layout.js';
import { toast } from '../services/notifications.js';

export class StudentModule {
  constructor(container, user) {
    this.container = container;
    this.user = user;
    this.activeTab = 'dashboard';
    this.issues = [];
  }

  async render() {
    this.issues = await api.getMyIssues().catch(() => []);
    
    if (this.activeTab === 'dashboard') {
      await this.renderDashboard();
    } else if (this.activeTab === 'requests') {
      await this.renderRequests();
    }

    // Ensure Modals exist
    if (!document.getElementById('report-modal')) {
      this.container.innerHTML += this.getModalHtml();
    }
    if (!document.getElementById('student-details-modal')) {
      const modalWrapper = document.createElement('div');
      modalWrapper.innerHTML = this.getDetailsModalHtml();
      document.body.appendChild(modalWrapper.firstElementChild);
    }
    
    this.setupListeners();
  }

  getModalHtml() {
    return `
      <!-- Report Issue Modal -->
      <div class="modal-overlay" id="report-modal">
        <div class="modal-content">
          <div class="modal-header">
            <h2 style="font-size: 1.5rem;">Report Issue</h2>
            <button class="btn btn-ghost" id="close-report-modal" style="padding: 0.5rem; font-size: 1.5rem;">&times;</button>
          </div>
          <form id="issue-form">
            <div style="margin-bottom: 1rem;">
              <label>Issue Title</label>
              <input type="text" id="title" placeholder="e.g. Broken Light Switch" required>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
              <div>
                <label>Category</label>
                <select id="category" required>
                  <option value="electrical">Electrical</option>
                  <option value="plumbing">Plumbing</option>
                  <option value="internet">Internet</option>
                  <option value="carpentry">Carpentry</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label>Urgency</label>
                <select id="urgency" required>
                  <option value="low">Low</option>
                  <option value="medium" selected>Medium</option>
                  <option value="high">High</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
              <div>
                <label>Block</label>
                <input type="text" id="block" placeholder="e.g. Block A" required>
              </div>
              <div>
                <label>Room Number</label>
                <input type="text" id="roomNumber" placeholder="e.g. 202" required>
              </div>
            </div>

            <div style="margin-bottom: 1.5rem;">
              <label>Description</label>
              <textarea id="description" rows="3" placeholder="Please provide more details..."></textarea>
            </div>

            <button type="submit" class="btn btn-primary" style="width: 100%;">Submit Report</button>
          </form>
        </div>
      </div>
    `;
  }

  getDetailsModalHtml() {
    return `
      <div class="modal-overlay" id="student-details-modal">
        <div class="modal-content" style="max-width: 600px;">
          <div class="modal-header">
            <h2 id="student-modal-title">Request Details</h2>
            <button class="btn btn-ghost" id="close-student-modal" style="font-size: 1.5rem;">&times;</button>
          </div>
          <div id="student-modal-body" style="display: flex; flex-direction: column; gap: 1.5rem;">
            <!-- Content Injected Here -->
          </div>
        </div>
      </div>
    `;
  }

  async renderDashboard() {
    const pendingCount = this.issues.filter(i => i.status === 'pending' || i.status === 'in_progress').length;
    const resolvedCount = this.issues.filter(i => i.status === 'resolved').length;
    
    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2.5rem; display: flex; justify-content: space-between; align-items: flex-end;">
          <div>
            <h1 style="font-size: 2.5rem; margin-bottom: 0.5rem;" class="text-gradient">Hello, ${this.user.name.split(' ')[0]}!</h1>
            <p style="color: var(--text-muted);">How can we help you with your hostel maintenance today?</p>
          </div>
          <button class="btn btn-primary" id="open-report-modal">
            <span>+</span> Report New Issue
          </button>
        </header>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; margin-bottom: 3rem;">
          <div class="stat-card">
            <span class="stat-label">Total Requests</span>
            <span class="stat-value">${this.issues.length}</span>
          </div>
          <div class="stat-card" style="border-left: 4px solid var(--warning);">
            <span class="stat-label">Active (Pending/In Progress)</span>
            <span class="stat-value">${pendingCount}</span>
          </div>
          <div class="stat-card" style="border-left: 4px solid var(--success);">
            <span class="stat-label">Successfully Resolved</span>
            <span class="stat-value">${resolvedCount}</span>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem;">
          <section class="glass-card">
            <h2 style="margin-bottom: 1.5rem; font-size: 1.25rem;">Recent Activity</h2>
            ${this.issues.length ? `
              <div style="display: flex; flex-direction: column; gap: 1rem;">
                ${this.issues.slice(0, 3).map(issue => `
                  <div style="padding: 1.25rem; background: rgba(255,255,255,0.03); border-radius: var(--radius-md); display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <p style="font-weight: 600;">${issue.title}</p>
                      <p style="font-size: 0.75rem; color: var(--text-muted);">${issue.block}, Room ${issue.roomNumber}</p>
                    </div>
                    <button class="btn btn-ghost show-request-details" data-id="${issue.id}" style="border: 1px solid var(--border); font-size: 0.75rem;">View</button>
                  </div>
                `).join('')}
              </div>
              <button class="btn btn-ghost" data-nav="requests" style="margin-top: 1.5rem; width: 100%;">View All Requests</button>
            ` : `
              <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                <p>No recent activity. Everything looks good!</p>
              </div>
            `}
          </section>

          <aside style="display: flex; flex-direction: column; gap: 1.5rem;">
            <div class="glass-card" style="padding: 1.5rem; background: linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(192, 132, 252, 0.1));">
              <h3 style="font-size: 1rem; margin-bottom: 0.5rem;">Maintenance Hours</h3>
              <p style="font-size: 0.875rem; color: var(--text-muted);">Weekdays: 8:00 AM - 5:00 PM<br>Weekends: Emergency Only</p>
            </div>
            
            <div class="glass-card" style="padding: 1.5rem;">
              <h3 style="font-size: 1rem; margin-bottom: 0.5rem;">Important</h3>
              <p style="font-size: 0.875rem; color: var(--text-muted);">Please ensure your room is accessible if you've reported an internal issue.</p>
            </div>
          </aside>
        </div>
      </div>
    `;

    this.container.innerHTML = Layout.wrap(this.user, content, this.activeTab);
  }

  async renderRequests() {
    const content = `
      <div class="fade-in">
        <header style="margin-bottom: 2.5rem; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h1 style="font-size: 2rem; margin-bottom: 0.5rem;">My Maintenance Requests</h1>
            <p style="color: var(--text-muted);">Track the status of your reported issues.</p>
          </div>
          <button class="btn btn-primary" id="open-report-modal">+ New Report</button>
        </header>

        <div class="glass-card" style="padding: 0;">
          <table style="width: 100%; border-collapse: collapse; text-align: left;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border);">
                <th style="padding: 1.5rem;">Issue</th>
                <th style="padding: 1.5rem;">Status</th>
                <th style="padding: 1.5rem;">Date</th>
                <th style="padding: 1.5rem; text-align: right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${this.issues.length ? this.issues.map(issue => `
                <tr style="border-bottom: 1px solid var(--border);">
                  <td style="padding: 1.5rem;">
                    <p style="font-weight: 600;">${issue.title}</p>
                    <p style="font-size: 0.75rem; color: var(--text-muted);">${issue.block}, Room ${issue.roomNumber}</p>
                  </td>
                  <td style="padding: 1.5rem;">
                    <span class="badge badge-${issue.status.replace('_', '-')}">${issue.status.replace('_', ' ')}</span>
                  </td>
                  <td style="padding: 1.5rem; color: var(--text-muted); font-size: 0.875rem;">
                    ${new Date(issue.createdAt || Date.now()).toLocaleDateString()}
                  </td>
                  <td style="padding: 1.5rem; text-align: right;">
                    <button class="btn btn-ghost show-request-details" data-id="${issue.id}" style="border: 1px solid var(--border);">Details</button>
                  </td>
                </tr>
              `).join('') : `
                <tr>
                  <td colspan="4" style="padding: 3rem; text-align: center; color: var(--text-muted);">
                    No requests found.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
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
      default: return 'text-muted';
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

    const reportModal = document.getElementById('report-modal');
    const detailsModal = document.getElementById('student-details-modal');

    // Report Modal
    document.getElementById('open-report-modal')?.addEventListener('click', () => reportModal.classList.add('active'));
    document.getElementById('close-report-modal')?.addEventListener('click', () => reportModal.classList.remove('active'));

    // Details Modal Logic
    document.querySelectorAll('.show-request-details').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const issue = this.issues.find(i => i.id == id);
        if (!issue) return;

        const timeline = await api.getTimeline(id).catch(() => []);

        document.getElementById('student-modal-title').textContent = `Request #MNT-${issue.id}`;
        document.getElementById('student-modal-body').innerHTML = `
          <div class="glass-card" style="padding: 1rem; background: rgba(255,255,255,0.03);">
            <p style="font-weight: 600;">${issue.title}</p>
            <p style="font-size: 0.875rem; color: var(--text-muted); margin-top: 0.5rem;">${issue.description || 'No description provided.'}</p>
          </div>

          <div>
            <h4 style="margin-bottom: 1rem;">Tracking Timeline</h4>
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${timeline.length ? timeline.map(entry => `
                <div style="font-size: 0.875rem; padding-left: 1rem; border-left: 2px solid var(--primary);">
                  <span style="font-weight: 600;">${entry.event}</span>
                  <span style="color: var(--text-muted); font-size: 0.75rem;"> - ${new Date(entry.createdAt).toLocaleDateString()}</span>
                  <p style="font-size: 0.8rem; color: var(--text-muted);">${entry.description || ''}</p>
                </div>
              `).join('') : '<p style="color: var(--text-muted); font-size: 0.875rem;">No timeline events yet.</p>'}
            </div>
          </div>

          <div style="display: flex; gap: 1rem; margin-top: 1rem;">
             <button class="btn btn-ghost" style="flex: 1; border: 1px solid var(--border);" id="close-details-inner">Close</button>
             ${issue.status === 'pending' ? `<button class="btn btn-danger" style="flex: 1;" id="cancel-request">Cancel Request</button>` : ''}
          </div>
        `;
        
        detailsModal.classList.add('active');

        document.getElementById('close-details-inner').onclick = () => detailsModal.classList.remove('active');
        
        const cancelBtn = document.getElementById('cancel-request');
        if (cancelBtn) {
          cancelBtn.onclick = async () => {
            if (confirm('Are you sure you want to cancel this request?')) {
              try {
                await api.deleteIssue(issue.id);
                toast.success('Request cancelled.');
                detailsModal.classList.remove('active');
                this.render();
              } catch (err) {
                toast.error('Error: ' + err.message);
              }
            }
          };
        }
      });
    });

    if (reportModal) {
      reportModal.onclick = (e) => { if (e.target === reportModal) reportModal.classList.remove('active'); };
    }
    if (detailsModal) {
      document.getElementById('close-student-modal').onclick = () => detailsModal.classList.remove('active');
      detailsModal.onclick = (e) => { if (e.target === detailsModal) detailsModal.classList.remove('active'); };
    }

    // Form submission
    const form = document.getElementById('issue-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = form.querySelector('button');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        const issueData = {
          title: document.getElementById('title').value,
          description: document.getElementById('description').value,
          category: document.getElementById('category').value,
          urgency: document.getElementById('urgency').value,
          block: document.getElementById('block').value,
          roomNumber: document.getElementById('roomNumber').value,
        };

        try {
          await api.createIssue(issueData);
          toast.success('Issue reported successfully!');
          reportModal.classList.remove('active');
          this.activeTab = 'requests';
          this.render();
        } catch (error) {
          toast.error('Error: ' + error.message);
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Report';
        }
      });
    }
  }
}
