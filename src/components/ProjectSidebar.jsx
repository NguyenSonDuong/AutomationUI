import React, { useState } from 'react';
import { Folder, Plus, Trash2 } from 'lucide-react';

const ProjectSidebar = ({ projects, activeProject, onSelectProject, onCreateProject, onDeleteProject }) => {
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    
    onCreateProject(newProjectName, newProjectDesc);
    setNewProjectName('');
    setNewProjectDesc('');
  };

  return (
    <div className="project-sidebar">
      {/* Sidebar Header */}
      <div className="sidebar-header">
        <h2>
          <Folder size={20} />
          <span>Automation Projects</span>
        </h2>
      </div>

      {/* Project list container */}
      <div className="project-list">
        {projects.length === 0 ? (
          <div style={{ padding: '20px 0', textAlign: 'center', fontSize: '0.85rem', color: '#8a796b', fontStyle: 'italic' }}>
            Chưa có dự án nào. Hãy tạo một dự án mới ở dưới!
          </div>
        ) : (
          projects.map((project) => (
            <div
              key={project.id}
              className={`project-item ${activeProject && activeProject.id === project.id ? 'active' : ''}`}
              onClick={() => onSelectProject(project.id)}
            >
              <div className="project-info">
                <span className="project-name">{project.name}</span>
                <span className="project-desc">{project.description || 'Không có mô tả'}</span>
              </div>
              
              <button
                className="project-delete-btn"
                title="Xóa dự án"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`Bạn có chắc muốn xóa dự án "${project.name}" và toàn bộ kịch bản liên quan?`)) {
                    onDeleteProject(project.id);
                  }
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* New Project section */}
      <div className="new-project-section">
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            className="new-project-input"
            placeholder="Tên dự án mới..."
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            required
          />
          <input
            type="text"
            className="new-project-input"
            placeholder="Mô tả dự án..."
            value={newProjectDesc}
            onChange={(e) => setNewProjectDesc(e.target.value)}
          />
          <button type="submit" className="btn-primary">
            <Plus size={16} />
            <span>Tạo dự án mới</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProjectSidebar;
