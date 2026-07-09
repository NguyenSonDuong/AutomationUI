import React, { useState } from 'react';
import { FolderKanban, Plus, Trash2, ChevronRight, GitBranch } from 'lucide-react';

const ProjectManager = ({ projects, activeProject, onSelectProject, onCreateProject, onDeleteProject, onGoToCanvas }) => {
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    onCreateProject(newProjectName, newProjectDesc);
    setNewProjectName('');
    setNewProjectDesc('');
    setShowForm(false);
  };

  const handleOpenCanvas = (projectId) => {
    onSelectProject(projectId);
    onGoToCanvas();
  };

  return (
    <div className="page-container">
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <FolderKanban size={24} className="page-header-icon" />
          <div>
            <h1 className="page-title">Quản lý Project</h1>
            <p className="page-subtitle">{projects.length} dự án tự động hóa</p>
          </div>
        </div>
        <button
          className="btn-primary"
          style={{ width: 'auto', padding: '10px 20px' }}
          onClick={() => setShowForm(!showForm)}
        >
          <Plus size={16} />
          <span>{showForm ? 'Hủy' : 'Tạo Project mới'}</span>
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="page-form-card">
          <h4 className="page-form-title">Tạo dự án mới</h4>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group" style={{ flex: 2 }}>
                <label>Tên dự án *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="VD: Automation Facebook Login"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="form-group" style={{ flex: 3 }}>
                <label>Mô tả (tùy chọn)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Mô tả ngắn về kịch bản..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ justifyContent: 'flex-end', paddingTop: '20px' }}>
                <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '9px 20px' }}>
                  <Plus size={15} />
                  <span>Tạo</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Project Grid */}
      {projects.length === 0 ? (
        <div className="empty-placeholder" style={{ marginTop: '40px' }}>
          <FolderKanban size={52} style={{ color: 'var(--color-accent)', opacity: 0.4 }} />
          <h4>Chưa có dự án nào</h4>
          <p>Nhấn "Tạo Project mới" để bắt đầu thiết kế kịch bản tự động hóa đầu tiên của bạn.</p>
        </div>
      ) : (
        <div className="project-manager-grid">
          {projects.map((project) => {
            const isActive = activeProject && activeProject.id === project.id;
            return (
              <div
                key={project.id}
                className={`project-manager-card ${isActive ? 'active' : ''}`}
              >
                <div className="project-manager-card-body">
                  <div className="project-manager-card-icon">
                    <FolderKanban size={20} />
                  </div>
                  <div className="project-manager-card-info">
                    <span className="project-manager-card-name">{project.name}</span>
                    <span className="project-manager-card-desc">
                      {project.description || 'Không có mô tả'}
                    </span>
                    {isActive && (
                      <span className="project-manager-active-badge">● Đang mở</span>
                    )}
                  </div>
                </div>

                <div className="project-manager-card-actions">
                  <button
                    className="btn-outline-accent"
                    onClick={() => handleOpenCanvas(project.id)}
                    title="Mở thiết kế kịch bản"
                  >
                    <GitBranch size={14} />
                    <span>Mở Canvas</span>
                    <ChevronRight size={14} />
                  </button>
                  <button
                    className="project-delete-btn"
                    title="Xóa dự án"
                    onClick={() => {
                      if (window.confirm(`Bạn có chắc muốn xóa dự án "${project.name}" và toàn bộ kịch bản liên quan?`)) {
                        onDeleteProject(project.id);
                      }
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProjectManager;
