import React, { useState } from 'react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import './BoardView.css';

const STATUS_ORDER = ['Open', 'In Progress', 'Resolved', 'Closed', 'Reopen', 'Recommend Cancel', 'Cancelled'];

function BoardView({ defects, user, userRole, onEditDefect, onCancelDefect, onAddComment, commentInputs, setCommentInputs }) {
  const [collapsedLanes, setCollapsedLanes] = useState(new Set());
  const [draggingDefect, setDraggingDefect] = useState(null);

  const isAdmin = userRole === 'Admin';
  const isTester = userRole === 'Tester/QA';
  const isCustomer = userRole === 'Customer';

  const toggleLane = (status) => {
    setCollapsedLanes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(status)) {
        newSet.delete(status);
      } else {
        newSet.add(status);
      }
      return newSet;
    });
  };

  const handleDragStart = (e, defect) => {
    // Only Admin and Tester can drag
    if (!isAdmin && !isTester) {
      e.preventDefault();
      return;
    }
    setDraggingDefect(defect);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e, newStatus) => {
    e.preventDefault();
    if (!draggingDefect) return;

    // Don't allow dropping on same status
    if (draggingDefect.status === newStatus) {
      setDraggingDefect(null);
      return;
    }

    // Tester can't change to Cancelled
    if (isTester && newStatus === 'Cancelled') {
      alert('Only Admins can set status to Cancelled.');
      setDraggingDefect(null);
      return;
    }

    try {
      await updateDoc(doc(db, 'defects', draggingDefect.id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
        updatedBy: user.email
      });
    } catch (err) {
      alert('Error updating defect status.');
    }

    setDraggingDefect(null);
  };

  const getStatusColor = (status) => ({
    'Open': '#2563eb',
    'In Progress': '#7c3aed',
    'Resolved': '#16a34a',
    'Closed': '#6b7280',
    'Reopen': '#dc2626',
    'Cancelled': '#374151',
    'Recommend Cancel': '#f59e0b'
  }[status] || '#6b7280');

  const getPriorityColor = (priority) => ({
    'Critical': '#dc2626',
    'High': '#ea580c',
    'Medium': '#ca8a04',
    'Low': '#16a34a'
  }[priority] || '#6b7280');

  // Group defects by status
  const defectsByStatus = STATUS_ORDER.reduce((acc, status) => {
    acc[status] = defects.filter(d => d.status === status);
    return acc;
  }, {});

  return (
    <div className="board-view">
      <div className="board-container">
        {STATUS_ORDER.map(status => {
          const statusDefects = defectsByStatus[status] || [];
          const isCollapsed = collapsedLanes.has(status);
          const isRecommendCancel = status === 'Recommend Cancel';

          return (
            <div
              key={status}
              className={`swimlane${isRecommendCancel && statusDefects.length > 0 ? ' swimlane--alert' : ''}`}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, status)}
            >
              <div
                className="swimlane-header"
                style={{ backgroundColor: getStatusColor(status) }}
                onClick={() => toggleLane(status)}
              >
                <div className="swimlane-title">
                  <span className="collapse-icon">{isCollapsed ? '▶' : '▼'}</span>
                  <span>{status}</span>
                  <span className="swimlane-count">{statusDefects.length}</span>
                </div>
              </div>

              {!isCollapsed && (
                <div className="swimlane-content">
                  {statusDefects.length === 0 ? (
                    <div className="swimlane-empty">No defects</div>
                  ) : (
                    statusDefects.map(defect => {
                      const canEdit = isAdmin || isTester;
                      const canCancel = isAdmin;
                      const canComment = isAdmin || isTester || (isCustomer && defect.createdBy === user.uid);
                      const isDragging = draggingDefect?.id === defect.id;

                      return (
                        <div
                          key={defect.id}
                          className={`board-card${isDragging ? ' board-card--dragging' : ''}`}
                          draggable={canEdit}
                          onDragStart={(e) => handleDragStart(e, defect)}
                        >
                          <div className="board-card-header">
                            <div className="board-card-id">#{defect.id.substring(0, 8)}</div>
                            <span
                              className="board-card-priority"
                              style={{ backgroundColor: getPriorityColor(defect.priority) }}
                            >
                              {defect.priority}
                            </span>
                          </div>

                          {defect.applicationName && (
                            <div className="board-card-app">
                              <span className="app-icon">📱</span> {defect.applicationName}
                            </div>
                          )}

                          <h4 className="board-card-title">{defect.title}</h4>

                          <div className="board-card-meta">
                            <span>By: {defect.createdByEmail || 'Unknown'}</span>
                            {defect.assignedTo && <span>→ {defect.assignedTo}</span>}
                          </div>

                          <div className="board-card-comments">
                            💬 {Array.isArray(defect.comments) ? defect.comments.length : 0}
                          </div>

                          <div className="board-card-actions">
                            {canEdit && defect.status !== 'Cancelled' && (
                              <button className="btn btn-small btn-edit" onClick={() => onEditDefect(defect)}>
                                Edit
                              </button>
                            )}
                            {canCancel && defect.status !== 'Cancelled' && (
                              <button className="btn btn-small btn-cancel" onClick={() => onCancelDefect(defect)}>
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default BoardView;
