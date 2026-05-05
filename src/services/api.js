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

      // Handle DELETE or empty responses
      if (response.status === 204) return null;
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Auth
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
    return this.request('/auth/me');
  }

  // Users
  getUsers() {
    return this.request('/users');
  }

  getUser(id) {
    return this.request(`/users/${id}`);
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

  // Issues
  getIssues(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return this.request(`/issues${params ? '?' + params : ''}`);
  }

  getMyIssues() {
    return this.request('/issues/my');
  }

  getIssue(id) {
    return this.request(`/issues/${id}`);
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

  // Photos & Timeline
  uploadPhoto(issueId, formData) {
    return fetch(`${BASE_URL}/issues/${issueId}/photos`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.token}` },
      body: formData,
    }).then(res => res.json());
  }

  getTimeline(issueId) {
    return this.request(`/issues/${issueId}/timeline`);
  }

  addTimelineEntry(issueId, entryData) {
    return this.request(`/issues/${issueId}/timeline`, {
      method: 'POST',
      body: JSON.stringify(entryData),
    });
  }

  // Inventory
  getInventory() {
    return this.request('/inventory');
  }

  getInventoryItem(id) {
    return this.request(`/inventory/${id}`);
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

  // Stats & Ops
  getStats() {
    return this.request('/dashboard/stats');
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
