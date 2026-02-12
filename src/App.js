import React, { useState, useEffect } from 'react';
import {
  collection, addDoc, updateDoc, doc,
  onSnapshot, query, orderBy, where, serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { db, storage, auth } from './firebase';
import Login from './Login';
import AdminPanel from './AdminPanel';
import ApplicationManager from './ApplicationManager';
import './App.css';

function App() {
  const [user, setUser]                         = useState(null);
  const [userProfile, setUserProfile]           = useState(null);
  const [authLoading, setAuthLoading]           = useState(true);
  const [defects, setDefects]                   = useState([]);
  const [applications, setApplications]         = useState([]);
  const [isFormOpen, setIsFormOpen]             = useState(false);
  const [editingDefect, setEditingDefect]       = useState(null);
  const [uploading, setUploading]               = useState(false);
  const [filterStatus, setFilterStatus]         = useState('All');
  const [filterPriority, setFilterPriority]     = useState('All');
  const [filterApplication, setFilterApplication] = useState('All');
  const [expectedImagePreview, setExpectedImagePreview] = useState(null);
  const [actualImagePreview, setActualImagePreview]     = useState(null);
  const [showAdminPanel, setShowAdminPanel]     = useState(false);
  const [showAppManager, setShowAppManager]     = useState(false);
  const [commentInputs, setCommentInputs]       = useState({});

  const [formData, setFormData] = useState({
    applicationName: '', title: '', testStep: '',
    expectedResult: '', expectedResultImage: null, expectedResultImageUrl: '',
    actualResult: '', actualResultImage: null, actualResultImageUrl: '',
    priority: 'Medium', status: 'Open', comments: '', assignedTo: ''
  });

  const role = userProfile?.role || null;
  const isAdmin   = role === 'Admin';
  const isTester  = role === 'Tester/QA';
  const isCustomer = role === 'Customer';

  // ── Auth listener ──────────────────────────────────────────────────────────
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const profileUnsub = onSnapshot(
          doc(db, 'users', currentUser.uid),
          (snap) => {
            if (snap.exists()) setUserProfile({ id: snap.id, ...snap.data() });
            else setUserProfile(null);
          }
        );
        setAuthLoading(false);
        return () => profileUnsub();
      } else {
        setUserProfile(null);
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  // ── Defects listener (role-filtered) ──────────────────────────────────────
  useEffect(() => {
    if (!user || !userProfile) return;

    let q;
    if (isCustomer) {
      q = query(
        collection(db, 'defects'),
        where('createdBy', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
    } else {
      q = query(collection(db, 'defects'), orderBy('createdAt', 'desc'));
    }

    const unsub = onSnapshot(q, (snap) => {
      setDefects(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => {
      console.error('Error fetching defects:', err);
    });

    return () => unsub();
  }, [user, userProfile, isCustomer]);

  // ── Applications listener ─────────────────────────────────────────────────
  useEffect(() => {
    const q = query(collection(db, 'applications'), orderBy('name'));
    const unsub = onSnapshot(q, snap => {
      setApplications(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSignOut = async () => {
    try { await signOut(auth); } catch (e) { alert('Error signing out.'); }
  };

  const handleImageChange = (e, fieldType) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Please select an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { alert('Image must be under 5MB'); return; }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (fieldType === 'expected') {
        setExpectedImagePreview(reader.result);
        setFormData(prev => ({ ...prev, expectedResultImage: file }));
      } else {
        setActualImagePreview(reader.result);
        setFormData(prev => ({ ...prev, actualResultImage: file }));
      }
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (fieldType) => {
    if (fieldType === 'expected') {
      setExpectedImagePreview(null);
      setFormData(prev => ({ ...prev, expectedResultImage: null, expectedResultImageUrl: '' }));
    } else {
      setActualImagePreview(null);
      setFormData(prev => ({ ...prev, actualResultImage: null, actualResultImageUrl: '' }));
    }
  };

  const uploadImage = async (file, defectId, fieldType) => {
    const storageRef = ref(storage, `defects/${defectId}/${fieldType}_${Date.now()}_${file.name}`);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
  };

  const resetForm = () => {
    setFormData({
      applicationName: '', title: '', testStep: '',
      expectedResult: '', expectedResultImage: null, expectedResultImageUrl: '',
      actualResult: '', actualResultImage: null, actualResultImageUrl: '',
      priority: 'Medium', status: 'Open', comments: '', assignedTo: ''
    });
    setEditingDefect(null);
    setIsFormOpen(false);
    setExpectedImagePreview(null);
    setActualImagePreview(null);
  };

  // ── Submit (create / update) ───────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    try {
      const tempId = editingDefect ? editingDefect.id : `temp_${Date.now()}`;
      let expectedImageUrl = formData.expectedResultImageUrl;
      let actualImageUrl   = formData.actualResultImageUrl;

      if (formData.expectedResultImage)
        expectedImageUrl = await uploadImage(formData.expectedResultImage, tempId, 'expected');
      if (formData.actualResultImage)
        actualImageUrl = await uploadImage(formData.actualResultImage, tempId, 'actual');

      const defectData = {
        applicationName: formData.applicationName,
        title: formData.title,
        testStep: formData.testStep,
        expectedResult: formData.expectedResult,
        expectedResultImageUrl: expectedImageUrl || '',
        actualResult: formData.actualResult,
        actualResultImageUrl: actualImageUrl || '',
        priority: formData.priority,
        status: formData.status,
        assignedTo: formData.assignedTo || '',
      };

      if (editingDefect) {
        await updateDoc(doc(db, 'defects', editingDefect.id), {
          ...defectData,
          updatedAt: serverTimestamp(),
          updatedBy: user.email
        });
      } else {
        await addDoc(collection(db, 'defects'), {
          ...defectData,
          comments: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: user.uid,
          createdByEmail: user.email
        });
      }
      resetForm();
    } catch (err) {
      console.error('Error saving defect:', err);
      alert('Error saving defect. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  // ── Cancel defect (Admin only) ─────────────────────────────────────────────
  const handleCancel = async (defect) => {
    if (!isAdmin) return;
    if (!window.confirm(`Cancel defect "${defect.title}"? This cannot be undone.`)) return;
    try {
      await updateDoc(doc(db, 'defects', defect.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
        updatedBy: user.email
      });
    } catch (err) { alert('Error cancelling defect.'); }
  };

  // ── Edit ───────────────────────────────────────────────────────────────────
  const handleEdit = (defect) => {
    setEditingDefect(defect);
    setFormData({
      applicationName: defect.applicationName || '',
      title: defect.title || '',
      testStep: defect.testStep || '',
      expectedResult: defect.expectedResult || '',
      expectedResultImage: null,
      expectedResultImageUrl: defect.expectedResultImageUrl || '',
      actualResult: defect.actualResult || '',
      actualResultImage: null,
      actualResultImageUrl: defect.actualResultImageUrl || '',
      priority: defect.priority || 'Medium',
      status: defect.status || 'Open',
      comments: '',
      assignedTo: defect.assignedTo || ''
    });
    setExpectedImagePreview(defect.expectedResultImageUrl || null);
    setActualImagePreview(defect.actualResultImageUrl || null);
    setIsFormOpen(true);
  };

  // ── Add comment ────────────────────────────────────────────────────────────
  const handleAddComment = async (defectId) => {
    const text = (commentInputs[defectId] || '').trim();
    if (!text) return;
    const defect = defects.find(d => d.id === defectId);
    const existingComments = Array.isArray(defect?.comments) ? defect.comments : [];
    try {
      await updateDoc(doc(db, 'defects', defectId), {
        comments: [...existingComments, {
          text,
          createdByEmail: user.email,
          createdAt: new Date().toISOString()
        }],
        updatedAt: serverTimestamp()
      });
      setCommentInputs(prev => ({ ...prev, [defectId]: '' }));
    } catch (err) { alert('Error adding comment.'); }
  };

  // ── Status options per role ────────────────────────────────────────────────
  const getStatusOptions = () => {
    if (isAdmin) return ['Open','In Progress','Resolved','Closed','Reopen','Recommend Cancel','Cancelled'];
    if (isTester) return ['Open','In Progress','Resolved','Closed','Reopen','Recommend Cancel'];
    return ['Open'];
  };

  // ── Visual helpers ─────────────────────────────────────────────────────────
  const getPriorityColor = (p) => ({
    Critical: '#dc2626', High: '#ea580c', Medium: '#ca8a04', Low: '#16a34a'
  }[p] || '#6b7280');

  const getStatusColor = (s) => ({
    Open: '#2563eb', 'In Progress': '#7c3aed', Resolved: '#16a34a',
    Closed: '#6b7280', Reopen: '#dc2626', Cancelled: '#374151',
    'Recommend Cancel': '#f59e0b'
  }[s] || '#6b7280');

  const filteredDefects = defects.filter(d => {
    const sMatch = filterStatus === 'All' || d.status === filterStatus;
    const pMatch = filterPriority === 'All' || d.priority === filterPriority;
    const aMatch = filterApplication === 'All' || d.applicationName === filterApplication;
    return sMatch && pMatch && aMatch;
  });

  // ── Guards ─────────────────────────────────────────────────────────────────
  if (authLoading) return (
    <div className="App">
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading...</p>
      </div>
    </div>
  );

  if (!user) return <Login />;

  if (!userProfile) return (
    <div className="App">
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Setting up your account...</p>
        <p style={{fontSize:'0.875rem',color:'#6b7280',marginTop:'0.5rem'}}>
          Please wait for an Admin to assign your role.
        </p>
        <button className="btn btn-secondary" style={{marginTop:'1rem'}} onClick={handleSignOut}>
          Sign Out
        </button>
      </div>
    </div>
  );

  if (showAdminPanel && isAdmin) return (
    <AdminPanel user={user} onBack={() => setShowAdminPanel(false)} />
  );

  if (showAppManager && isAdmin) return (
    <ApplicationManager user={user} onBack={() => setShowAppManager(false)} />
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="App">
      <header className="header">
        <div className="header-content">
          <div>
            <h1>Wixon & Cross LLC</h1>
            <h2>Defect Tracking System</h2>
          </div>
          <div className="header-user">
            <span className="user-email">{user.email}</span>
            <span className="role-badge role-badge--header">{role}</span>
            {isAdmin && (
              <>
                <button className="btn btn-warning btn-small" onClick={() => setShowAdminPanel(true)}>
                  👥 Manage Users
                </button>
                <button className="btn btn-warning btn-small" onClick={() => setShowAppManager(true)}>
                  📱 Manage Apps
                </button>
              </>
            )}
            <button className="btn btn-secondary btn-small" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {/* Toolbar */}
        <div className="toolbar">
          <button className="btn btn-primary" onClick={() => setIsFormOpen(true)}>
            + New Defect
          </button>
          <div className="filters">
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="filter-select">
              <option value="All">All Status</option>
              {['Open','In Progress','Resolved','Closed','Reopen','Recommend Cancel','Cancelled'].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className="filter-select">
              <option value="All">All Priorities</option>
              {['Critical','High','Medium','Low'].map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select value={filterApplication} onChange={e => setFilterApplication(e.target.value)} className="filter-select">
              <option value="All">All Applications</option>
              {applications.map(app => (
                <option key={app.id} value={app.name}>{app.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Stats */}
        <div className="stats">
          {[
            { label: 'Total', count: defects.length },
            { label: 'Open', count: defects.filter(d => d.status === 'Open').length },
            { label: 'In Progress', count: defects.filter(d => d.status === 'In Progress').length },
            { label: 'Resolved', count: defects.filter(d => d.status === 'Resolved').length },
            { label: 'Recommend Cancel', count: defects.filter(d => d.status === 'Recommend Cancel').length },
          ].map(s => (
            <div key={s.label} className={`stat-card${s.label === 'Recommend Cancel' && s.count > 0 ? ' stat-card--alert' : ''}`}>
              <div className="stat-value">{s.count}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Form Modal */}
        {isFormOpen && (
          <div className="modal-overlay" onClick={resetForm}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editingDefect ? 'Edit Defect' : 'New Defect'}</h3>
                <button className="close-btn" onClick={resetForm}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Application Name *</label>
                  <select
                    name="applicationName"
                    value={formData.applicationName}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">-- Select Application --</option>
                    {applications.map(app => (
                      <option key={app.id} value={app.name}>{app.name}</option>
                    ))}
                  </select>
                  {isAdmin && applications.length === 0 && (
                    <p className="field-note">
                      No applications defined. Click "📱 Manage Apps" to add one.
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label>Title *</label>
                  <input type="text" name="title" value={formData.title}
                    onChange={handleInputChange} required placeholder="Brief description of the defect" />
                </div>

                <div className="form-group">
                  <label>Test Step/Summary *</label>
                  <textarea name="testStep" value={formData.testStep} onChange={handleInputChange}
                    required rows="3" placeholder="Steps to reproduce or summary of the issue" />
                </div>

                <div className="form-row">
                  {/* Expected Result */}
                  <div className="form-group">
                    <label>Expected Result *</label>
                    <textarea name="expectedResult" value={formData.expectedResult}
                      onChange={handleInputChange} required rows="3" placeholder="What should happen" />
                    <div className="image-upload-section">
                      <label className="image-upload-label">
                        <input type="file" accept="image/*"
                          onChange={e => handleImageChange(e, 'expected')} style={{ display: 'none' }} />
                        <span className="upload-btn">📎 Attach Screenshot</span>
                      </label>
                      {expectedImagePreview && (
                        <div className="image-preview">
                          <img src={expectedImagePreview} alt="Expected result" />
                          <button type="button" className="remove-image-btn" onClick={() => removeImage('expected')}>✕</button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actual Result */}
                  <div className="form-group">
                    <label>Actual Result *</label>
                    <textarea name="actualResult" value={formData.actualResult}
                      onChange={handleInputChange} required rows="3" placeholder="What actually happened" />
                    <div className="image-upload-section">
                      <label className="image-upload-label">
                        <input type="file" accept="image/*"
                          onChange={e => handleImageChange(e, 'actual')} style={{ display: 'none' }} />
                        <span className="upload-btn">📎 Attach Screenshot</span>
                      </label>
                      {actualImagePreview && (
                        <div className="image-preview">
                          <img src={actualImagePreview} alt="Actual result" />
                          <button type="button" className="remove-image-btn" onClick={() => removeImage('actual')}>✕</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Priority *</label>
                    <select name="priority" value={formData.priority} onChange={handleInputChange} required>
                      {['Low','Medium','High','Critical'].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>

                  {/* Status - hidden for new Customer submissions */}
                  {(isAdmin || isTester || editingDefect) && (
                    <div className="form-group">
                      <label>Status *</label>
                      <select name="status" value={formData.status} onChange={handleInputChange} required>
                        {getStatusOptions().map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  )}
                </div>

                {/* Assign To - Admin only */}
                {isAdmin && (
                  <div className="form-group">
                    <label>Assign To (email)</label>
                    <input type="text" name="assignedTo" value={formData.assignedTo}
                      onChange={handleInputChange} placeholder="assignee@example.com" />
                  </div>
                )}

                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={uploading}>
                    {uploading ? 'Uploading...' : (editingDefect ? 'Update Defect' : 'Create Defect')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Defect Cards */}
        <div className="defects-grid">
          {filteredDefects.length === 0 ? (
            <div className="empty-state">
              <p>No defects found. Click "New Defect" to create one.</p>
            </div>
          ) : (
            filteredDefects.map(defect => {
              const isRecommendCancel = defect.status === 'Recommend Cancel';
              const canEdit   = isAdmin || isTester;
              const canCancel = isAdmin;
              const canComment = isAdmin || isTester || (isCustomer && defect.createdBy === user.uid);

              return (
                <div key={defect.id} className={`defect-card${isRecommendCancel ? ' defect-card--recommend-cancel' : ''}`}>
                  {isRecommendCancel && (
                    <div className="recommend-cancel-banner">⚠ Recommend Cancel — Awaiting Admin Approval</div>
                  )}

                  <div className="defect-header">
                    <div className="defect-id">#{defect.id.substring(0, 8)}</div>
                    <div className="defect-badges">
                      <span className="badge priority-badge" style={{ backgroundColor: getPriorityColor(defect.priority) }}>
                        {defect.priority}
                      </span>
                      <span className="badge status-badge" style={{ backgroundColor: getStatusColor(defect.status) }}>
                        {defect.status}
                      </span>
                    </div>
                  </div>

                  {defect.applicationName && (
                    <div className="application-name">
                      <span className="app-icon">📱</span> {defect.applicationName}
                    </div>
                  )}

                  <h3 className="defect-title">{defect.title}</h3>

                  <div className="defect-meta">
                    <span>Submitted by: {defect.createdByEmail || 'Unknown'}</span>
                    {defect.assignedTo && <span>Assigned to: {defect.assignedTo}</span>}
                  </div>

                  <div className="defect-section">
                    <strong>Test Step/Summary:</strong>
                    <p>{defect.testStep}</p>
                  </div>

                  <div className="defect-results">
                    <div className="result-column">
                      <strong>Expected:</strong>
                      <p>{defect.expectedResult}</p>
                      {defect.expectedResultImageUrl && (
                        <div className="result-image">
                          <img src={defect.expectedResultImageUrl} alt="Expected result"
                            onClick={() => window.open(defect.expectedResultImageUrl, '_blank')} />
                        </div>
                      )}
                    </div>
                    <div className="result-column">
                      <strong>Actual:</strong>
                      <p>{defect.actualResult}</p>
                      {defect.actualResultImageUrl && (
                        <div className="result-image">
                          <img src={defect.actualResultImageUrl} alt="Actual result"
                            onClick={() => window.open(defect.actualResultImageUrl, '_blank')} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Comments */}
                  <div className="defect-comments">
                    <strong>Comments:</strong>
                    {Array.isArray(defect.comments) && defect.comments.length > 0 ? (
                      <div className="comments-list">
                        {defect.comments.map((c, i) => (
                          <div key={i} className="comment-item">
                            <span className="comment-author">{c.createdByEmail}</span>
                            <span className="comment-text">{c.text}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="no-comments">No comments yet.</p>
                    )}

                    {canComment && (
                      <div className="comment-input-row">
                        <input
                          type="text"
                          placeholder="Add a comment..."
                          value={commentInputs[defect.id] || ''}
                          onChange={e => setCommentInputs(prev => ({ ...prev, [defect.id]: e.target.value }))}
                          onKeyDown={e => e.key === 'Enter' && handleAddComment(defect.id)}
                        />
                        <button className="btn btn-small btn-primary" onClick={() => handleAddComment(defect.id)}>
                          Add
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="defect-actions">
                    {canEdit && defect.status !== 'Cancelled' && (
                      <button className="btn btn-small btn-edit" onClick={() => handleEdit(defect)}>
                        Edit
                      </button>
                    )}
                    {canCancel && defect.status !== 'Cancelled' && (
                      <button className="btn btn-small btn-cancel" onClick={() => handleCancel(defect)}>
                        Cancel Defect
                      </button>
                    )}
                    {defect.status === 'Cancelled' && (
                      <span className="cancelled-label">🚫 Cancelled</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      <footer className="footer">
        <p>&copy; 2026 Wixon & Cross LLC. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;
