import React, { useState } from 'react';
import { FolderKanban, Plus, Trash2, ChevronRight, GitBranch, CheckSquare, Square, Minus } from 'lucide-react';
import DialogModal from './DialogModal';

const BASE_URL = 'http://localhost:5000/api';

const ProjectManager = ({ projects, activeProject, onSelectProject, onCreateProject, onDeleteProject, onDeleteManyProjects, onGoToCanvas }) => {
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isDeleting, setIsDeleting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    onCreateProject(newProjectName, newProjectDesc);
    setNewProjectName('');
    setNewProjectDesc('');
    setIsDialogOpen(false);
  };

  const handleOpenCanvas = (projectId) => {
    onSelectProject(projectId);
    onGoToCanvas();
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === projects.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(projects.map((p) => p.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Bạn có chắc muốn xóa ${selectedIds.size} dự án đã chọn và toàn bộ kịch bản liên quan?`)) return;

    setIsDeleting(true);
    try {
      await onDeleteManyProjects([...selectedIds]);
      setSelectedIds(new Set());
    } finally {
      setIsDeleting(false);
    }
  };

  const allSelected = projects.length > 0 && selectedIds.size === projects.length;
  const someSelected = selectedIds.size > 0 && selectedIds.size < projects.length;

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
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {selectedIds.size > 0 && (
            <button
              className="btn-danger-outline"
              onClick={handleBulkDelete}
              disabled={isDeleting}
            >
              <Trash2 size={15} />
              <span>Xóa {selectedIds.size} đã chọn</span>
            </button>
          )}
          <button
            className="btn-primary"
            style={{ width: 'auto', padding: '10px 20px' }}
            onClick={() => setIsDialogOpen(true)}
          >
            <Plus size={16} />
            <span>Tạo Project mới</span>
          </button>
        </div>
      </div>

      {/* Select All Bar */}
      {projects.length > 0 && (
        <div className="bulk-action-bar">
          <button className="bulk-select-all-btn" onClick={toggleSelectAll}>
            {allSelected ? (
              <CheckSquare size={16} />
            ) : someSelected ? (
              <Minus size={16} />
            ) : (
              <Square size={16} />
            )}
            <span>{allSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}</span>
          </button>
          {selectedIds.size > 0 && (
            <span className="bulk-selected-count">{selectedIds.size} đã chọn</span>
          )}
        </div>
      )}

      {/* Project List */}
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
            const isChecked = selectedIds.has(project.id);
            return (
              <div
                key={project.id}
                className={`project-manager-card ${isActive ? 'active' : ''} ${isChecked ? 'selected' : ''}`}
              >
                {/* Checkbox */}
                <button
                  className="card-checkbox-btn"
                  onClick={() => toggleSelect(project.id)}
                  title={isChecked ? 'Bỏ chọn' : 'Chọn'}
                >
                  {isChecked ? <CheckSquare size={18} /> : <Square size={18} />}
                </button>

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
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          next.delete(project.id);
                          return next;
                        });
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

      {/* Dialog tạo Project mới */}
      <DialogModal
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setNewProjectName('');
          setNewProjectDesc('');
        }}
        title="Tạo dự án mới"
        icon={<FolderKanban size={18} />}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '14px' }}>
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
          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label>Mô tả (tùy chọn)</label>
            <input
              type="text"
              className="form-control"
              placeholder="Mô tả ngắn về kịch bản..."
              value={newProjectDesc}
              onChange={(e) => setNewProjectDesc(e.target.value)}
            />
          </div>
          <div className="dialog-footer">
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '9px 18px' }}
              onClick={() => setIsDialogOpen(false)}
            >
              Hủy
            </button>
            <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '9px 20px' }}>
              <Plus size={15} />
              <span>Tạo dự án</span>
            </button>
          </div>
        </form>
      </DialogModal>
    </div>
  );
};

export default ProjectManager;
