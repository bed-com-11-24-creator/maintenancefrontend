class ToastService {
  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'toast-container';
    document.body.appendChild(this.container);
  }

  show(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icon = this.getIcon(type);
    
    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.75rem;">
        <span>${icon}</span>
        <p style="font-size: 0.875rem; font-weight: 500;">${message}</p>
      </div>
      <button style="background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 1.25rem; margin-left: 1rem;">&times;</button>
    `;

    this.container.appendChild(toast);

    const closeBtn = toast.querySelector('button');
    closeBtn.onclick = () => this.removeToast(toast);

    setTimeout(() => {
      this.removeToast(toast);
    }, duration);
  }

  success(message, duration) { this.show(message, 'success', duration); }
  error(message, duration) { this.show(message, 'error', duration); }
  info(message, duration) { this.show(message, 'info', duration); }

  removeToast(toast) {
    toast.style.animation = 'slideOut 0.3s ease-in forwards';
    setTimeout(() => {
      if (toast.parentElement) {
        toast.remove();
      }
    }, 300);
  }

  getIcon(type) {
    switch (type) {
      case 'success': return '✓';
      case 'error': return '✕';
      default: return 'ℹ';
    }
  }
}

export const toast = new ToastService();
