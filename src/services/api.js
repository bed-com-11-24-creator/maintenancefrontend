const BASE_URL = 'http://localhost:3000/api';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
  }

  async request(endpoint, options = {}) {
    const url = `${BASE_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const config = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);

      if (response.status === 401) {
        this.clearToken();
        window.dispatchEvent(new CustomEvent('unauthorized'));
      }

      // Handle empty responses
      if (response.status === 204) return null;

      const text = await response.text();
      if (!text || text.trim() === '') return null;

      let data;
      try {
        data = JSON.parse(text);
      } catch {
        if (!response.ok) throw new Error('Server error');
        return null;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // ─── Normalizers (Oracle returns UPPERCASE column names) ───────────────────

  normalizeIssue(i) {
    return {
      id: i.ID || i.id,
      title: i.TITLE || i.title,
      description: i.DESCRIPTION || i.description,
      category: i.CATEGORY || i.category,
      urgency: i.URGENCY || i.urgency,
      status: (i.STATUS || i.status || '').toLowerCase().replace(' ', '_'),
      block: i.BLOCK || i.block || 'N/A',
      roomNumber: i.ROOM_ID || i.roomNumber || 'N/A',
      submittedBy: i.SUBMITTED_BY || i.submittedBy,
      assignedTo: i.ASSIGNED_TO || i.assignedTo,
      student: { name: i.STUDENT_NAME || i.student?.name || 'Unknown' },
      worker: { id: i.ASSIGNED_TO || i.assignedTo, name: i.WORKER_NAME || i.worker?.name },
      createdAt: i.CREATED_AT || i.createdAt,
    };
  }

  normalizeUser(u) {
    return {
      id: u.ID || u.id,
      name: u.FULL_NAME || u.name,
      email: u.EMAIL || u.email,
      role: (u.ROLE || u.role || '').toLowerCase(),
      regNumber: u.REG_NUMBER || u.regNumber,
      phone: u.PHONE || u.phone,
    };
  }

  normalizeInventory(item) {
    return {
      id: item.ID || item.id,
      name: item.NAME || item.name,
      category: item.TYPE || item.category,
      quantity: item.QUANTITY ?? item.quantity,
      location: item.LOCATION || item.location,
    };
  }

  normalizeStats(s) {
    return {
      pending: s.PENDING ?? s.pending ?? 0,
      in_progress: s.IN_PROGRESS ?? s.in_progress ?? 0,
      resolved: s.RESOLVED ?? s.resolved ?? 0,
      total: s.TOTAL ?? s.total ?? 0,
      users: s.USERS ?? s.users ?? 0,
    };
  }

  normalizeTimeline(t) {
    return {
      event: t.EVENT_TYPE || t.event,
      description: t.NOTE || t.description,
      createdAt: t.CREATED_AT || t.createdAt,
    };
  }

  // ─── Auth ──────────────────────────────────────────────────────────────────

  login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  logout() {
    this.clearToken();
    return Promise.resolve();
  }

  register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  getMe() {
    return this.request('/auth/me').then(u => this.normalizeUser(u));
  }

  // ─── Users ─────────────────────────────────────────────────────────────────

  getUsers() {
    return this.request('/users').then(data => data.map(u => this.normalizeUser(u)));
  }

  getUser(id) {
    return this.request(`/users/${id}`).then(u => this.normalizeUser(u));
  }

  updateUser(id, userData) {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  deleteUser(id) {
    return this.request(`/users/${id}`, { method: 'DELETE' });
  }

  // ─── Issues ────────────────────────────────────────────────────────────────

  getIssues(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return this.request(`/issues${params ? '?' + params : ''}`)
      .then(data => data.map(i => this.normalizeIssue(i)));
  }

  getMyIssues() {
    return this.request('/issues/my').then(data => data.map(i => this.normalizeIssue(i)));
  }

  getIssue(id) {
    return this.request(`/issues/${id}`).then(i => this.normalizeIssue(i));
  }

  createIssue(issueData) {
    return this.request('/issues', {
      method: 'POST',
      body: JSON.stringify(issueData),
    });
  }

  updateIssue(id, updateData) {
    return this.request(`/issues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updateData),
    });
  }

  deleteIssue(id) {
    return this.request(`/issues/${id}`, { method: 'DELETE' });
  }

  // ─── Photos ────────────────────────────────────────────────────────────────

  uploadPhoto(issueId, formData) {
    return fetch(`${BASE_URL}/issues/${issueId}/photos`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.token}` },
      body: formData,
    }).then(res => res.json());
  }

  getPhotos(issueId) {
    return this.request(`/issues/${issueId}/photos`);
  }

  // ─── Timeline ──────────────────────────────────────────────────────────────

  getTimeline(issueId) {
    return this.request(`/issues/${issueId}/timeline`)
      .then(data => data.map(t => this.normalizeTimeline(t)));
  }

  addTimelineEntry(issueId, entryData) {
    return this.request(`/issues/${issueId}/timeline`, {
      method: 'POST',
      body: JSON.stringify(entryData),
    });
  }

  // ─── Inventory ─────────────────────────────────────────────────────────────

  getInventory() {
    return this.request('/inventory').then(data => data.map(item => this.normalizeInventory(item)));
  }

  getInventoryItem(id) {
    return this.request(`/inventory/${id}`).then(item => this.normalizeInventory(item));
  }

  createInventoryItem(itemData) {
    return this.request('/inventory', {
      method: 'POST',
      body: JSON.stringify(itemData),
    });
  }

  updateInventoryItem(id, itemData) {
    return this.request(`/inventory/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(itemData),
    });
  }

  // ─── Stats & Misc ──────────────────────────────────────────────────────────

  getStats() {
    return this.request('/dashboard/stats').then(s => this.normalizeStats(s));
  }

  getRooms() {
    return this.request('/rooms');
  }

  searchUsers(query) {
    return this.request(`/search/users?q=${query}`);
  }

  searchInventory(query) {
    return this.request(`/search/inventory?q=${query}`);
  }
}

export const api = new ApiService();