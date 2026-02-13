import React, { useState, useEffect } from 'react';
import {
  collection, onSnapshot, doc, updateDoc, setDoc, query, orderBy
} from 'firebase/firestore';
import { sendPasswordResetEmail } from 'firebase/auth';
import { db, auth } from './firebase';
import './AdminPanel.css';

const ROLES = ['Admin', 'Tester/QA', 'Customer'];

function AdminPanel({ user, onBack }) {
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [saving, setSaving]     = useState({});

  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('email'));
    const unsub = onSnapshot(q, snap => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    setSaving(prev => ({ ...prev, [userId]: true }));
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
    } catch (err) {
      alert('Error updating role. Please try again.');
    } finally {
      setSaving(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleToggleDisabled = async (u) => {
    setSaving(prev => ({ ...prev, [u.id]: true }));
    try {
      await updateDoc(doc(db, 'users', u.id), { disabled: !u.disabled });
    } catch (err) {
      alert('Error updating account status.');
    } finally {
      setSaving(prev => ({ ...prev, [u.id]: false }));
    }
  };

  const handleResetPassword = async (u) => {
    if (!window.confirm(`Send password reset email to ${u.email}?`)) return;
    setSaving(prev => ({ ...prev, [u.id]: true }));
    try {
      await sendPasswordResetEmail(auth, u.email);
      alert(`Password reset email sent to ${u.email}`);
    } catch (err) {
      alert('Error sending password reset email.');
    } finally {
      setSaving(prev => ({ ...prev, [u.id]: false }));
    }
  };

  const filteredUsers = users.filter(u =>
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const getRoleBadgeClass = (role) => {
    if (role === 'Admin')      return 'role-badge role-badge--admin';
    if (role === 'Tester/QA')  return 'role-badge role-badge--tester';
    if (role === 'Customer')   return 'role-badge role-badge--customer';
    return 'role-badge role-badge--none';
  };

  return (
    <div className="admin-panel">
      <header className="header">
        <div className="header-content">
          <div>
            <h1>Wixon & Cross LLC</h1>
            <h2>User Management</h2>
          </div>
          <div className="header-user">
            <span className="user-email">{user.email}</span>
            <span className="role-badge role-badge--admin">Admin</span>
            <button className="btn btn-secondary btn-small" onClick={onBack}>
              ← Back to Defects
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="admin-toolbar">
          <h3>Registered Users ({users.length})</h3>
          <input
            type="text"
            className="search-input"
            placeholder="Search by email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="admin-stats">
          {ROLES.map(role => (
            <div key={role} className="stat-card">
              <div className="stat-value">{users.filter(u => u.role === role).length}</div>
              <div className="stat-label">{role}</div>
            </div>
          ))}
          <div className="stat-card stat-card--alert">
            <div className="stat-value">{users.filter(u => !u.role).length}</div>
            <div className="stat-label">Unassigned</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{users.filter(u => u.disabled).length}</div>
            <div className="stat-label">Disabled</div>
          </div>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading users...</p>
          </div>
        ) : (
          <div className="users-table-container">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Current Role</th>
                  <th>Assign Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-cell">No users found.</td>
                  </tr>
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u.id} className={u.disabled ? 'row-disabled' : ''}>
                      <td className="email-cell">
                        {u.email}
                        {u.id === user.uid && <span className="you-tag"> (you)</span>}
                      </td>
                      <td>
                        <span className={getRoleBadgeClass(u.role)}>
                          {u.role || 'Unassigned'}
                        </span>
                      </td>
                      <td>
                        <select
                          value={u.role || ''}
                          onChange={e => handleRoleChange(u.id, e.target.value)}
                          disabled={saving[u.id] || u.disabled}
                          className="role-select"
                        >
                          <option value="">-- Select Role --</option>
                          {ROLES.map(r => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={`status-pill ${u.disabled ? 'status-pill--disabled' : 'status-pill--active'}`}>
                          {u.disabled ? 'Disabled' : 'Active'}
                        </span>
                      </td>
                      <td>
                        {u.id !== user.uid && (
                          <>
                            <button
                              className="btn btn-small btn-warning"
                              onClick={() => handleResetPassword(u)}
                              disabled={saving[u.id]}
                              style={{marginBottom: '0.25rem', width: '100%'}}
                            >
                              Reset Password
                            </button>
                            <button
                              className={`btn btn-small ${u.disabled ? 'btn-enable' : 'btn-disable'}`}
                              onClick={() => handleToggleDisabled(u)}
                              disabled={saving[u.id]}
                              style={{width: '100%'}}
                            >
                              {saving[u.id] ? '...' : (u.disabled ? 'Enable' : 'Disable')}
                            </button>
                          </>
                        )}
                        {u.id === user.uid && (
                          <span className="no-action">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="admin-note">
          <strong>Note:</strong> New users who sign up will appear here without a role assigned.
          Assign them a role before they can access the defect tracker.
          Disabled users cannot log in but their data is preserved.
        </div>
      </main>

      <footer className="footer">
        <p>&copy; 2026 Wixon & Cross LLC. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default AdminPanel;
