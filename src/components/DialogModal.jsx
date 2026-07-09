import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * DialogModal - Component dialog dùng chung cho toàn app.
 * Props:
 *   isOpen      - boolean điều khiển hiển thị/ẩn
 *   onClose     - callback khi đóng dialog
 *   title       - tiêu đề dialog
 *   icon        - React element icon (tùy chọn)
 *   children    - nội dung body
 *   maxWidth    - max-width của dialog (mặc định 520px)
 */
const DialogModal = ({ isOpen, onClose, title, icon, children, maxWidth = '520px' }) => {
  // Đóng dialog khi nhấn Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="dialog-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-container" style={{ maxWidth }}>
        {/* Header */}
        <div className="dialog-header">
          <h3 className="dialog-title">
            {icon && <span className="dialog-title-icon">{icon}</span>}
            {title}
          </h3>
          <button className="dialog-close-btn" onClick={onClose} title="Đóng (Esc)">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="dialog-body">
          {children}
        </div>
      </div>
    </div>
  );
};

export default DialogModal;
