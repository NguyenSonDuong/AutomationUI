import React, { useState, useEffect } from 'react';
import { UserCircle, Plus, Trash2, Shield, Globe, Edit2, Check, X } from 'lucide-react';

const BASE_URL = 'http://localhost:5000/api';

const ProfileManager = () => {
  const [profiles, setProfiles] = useState([]);
  const [proxies, setProxies] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newUA, setNewUA] = useState('');
  const [newProxy, setNewProxy] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [editingProxy, setEditingProxy] = useState(null); // profileId being edited

  useEffect(() => {
    fetchProfiles();
    fetchProxies();
  }, []);

  const fetchProfiles = async () => {
    try {
      const res = await fetch(`${BASE_URL}/profiles`);
      if (res.ok) setProfiles(await res.json());
    } catch (e) {
      console.error('Không thể tải profiles', e);
    }
  };

  const fetchProxies = async () => {
    try {
      const res = await fetch(`${BASE_URL}/proxies`);
      if (res.ok) setProxies(await res.json());
    } catch (e) {
      console.error('Không thể tải proxies', e);
    }
  };

  const handleCreateProfile = async (e) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    try {
      const res = await fetch(`${BASE_URL}/profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProfileName,
          user_agent: newUA || null,
          proxy_id: newProxy ? parseInt(newProxy) : null,
        }),
      });
      if (res.ok) {
        const newProf = await res.json();
        setProfiles([newProf, ...profiles]);
        setNewProfileName('');
        setNewUA('');
        setNewProxy('');
        setShowForm(false);
        setErrorMsg('');
      } else {
        const errData = await res.json();
        setErrorMsg(errData.error || 'Tạo profile thất bại');
      }
    } catch (e) {
      setErrorMsg('Lỗi kết nối khi tạo profile');
    }
  };

  const handleDeleteProfile = async (id) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa profile này khỏi cơ sở dữ liệu?')) return;
    try {
      const res = await fetch(`${BASE_URL}/profiles/${id}`, { method: 'DELETE' });
      if (res.ok) setProfiles(profiles.filter((p) => p.id !== id));
    } catch (e) {
      console.error('Xóa profile thất bại', e);
    }
  };

  const handleUpdateProxy = async (profileId, proxyId) => {
    const dbProxyId = proxyId === -1 || proxyId === '' ? null : parseInt(proxyId);
    try {
      await fetch(`${BASE_URL}/profiles/${profileId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proxy_id: dbProxyId }),
      });
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, proxy_id: dbProxyId } : p))
      );
      setEditingProxy(null);
    } catch (e) {
      console.error('Lỗi khi cập nhật proxy', e);
    }
  };

  const getProxyLabel = (proxyId) => {
    if (!proxyId) return 'Không dùng Proxy';
    const proxy = proxies.find((p) => p.id === proxyId);
    return proxy ? `[${proxy.type || 'HTTP'}] ${proxy.host}:${proxy.port} (${proxy.country || '?'})` : 'Proxy không tìm thấy';
  };

  return (
    <div className="page-container">
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <UserCircle size={24} className="page-header-icon" />
          <div>
            <h1 className="page-title">Quản lý Profile</h1>
            <p className="page-subtitle">{profiles.length} Chrome profile đã đăng ký</p>
          </div>
        </div>
        <button
          className="btn-primary"
          style={{ width: 'auto', padding: '10px 20px' }}
          onClick={() => setShowForm(!showForm)}
        >
          <Plus size={16} />
          <span>{showForm ? 'Hủy' : 'Thêm Profile mới'}</span>
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="page-form-card">
          <h4 className="page-form-title">Tạo Chrome Profile Mới</h4>
          {errorMsg && <div className="form-error-msg">{errorMsg}</div>}
          <form onSubmit={handleCreateProfile}>
            <div className="form-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
              <div className="form-group" style={{ flex: '1 1 180px' }}>
                <label>Tên Profile *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="VD: Account Facebook 1"
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="form-group" style={{ flex: '2 1 280px' }}>
                <label>User Agent (Tùy chọn)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Mozilla/5.0 ..."
                  value={newUA}
                  onChange={(e) => setNewUA(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ flex: '1 1 200px' }}>
                <label>Proxy liên kết (Tùy chọn)</label>
                <select
                  className="form-control"
                  value={newProxy}
                  onChange={(e) => setNewProxy(e.target.value)}
                >
                  <option value="">-- Không dùng Proxy --</option>
                  {proxies.map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      [{pr.type || 'HTTP'}] {pr.host}:{pr.port} ({pr.country || '?'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ justifyContent: 'flex-end', paddingTop: '20px', flex: '0 0 auto' }}>
                <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '9px 20px' }}>
                  <Check size={15} />
                  <span>Xác nhận tạo</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Profiles Grid */}
      {profiles.length === 0 ? (
        <div className="empty-placeholder" style={{ marginTop: '40px' }}>
          <UserCircle size={52} style={{ color: 'var(--color-accent)', opacity: 0.4 }} />
          <h4>Chưa có profile nào</h4>
          <p>Tạo profile mới để quản lý các phiên Chrome độc lập khi chạy kịch bản tự động hóa.</p>
        </div>
      ) : (
        <div className="profile-manager-grid">
          {profiles.map((prof) => {
            const linkedProxy = proxies.find((p) => p.id === prof.proxy_id);
            const isEditingThisProxy = editingProxy === prof.id;

            return (
              <div key={prof.id} className="profile-manager-card">
                {/* Card Header */}
                <div className="profile-manager-card-header">
                  <div className="profile-manager-avatar">
                    <UserCircle size={28} />
                  </div>
                  <div className="profile-manager-info">
                    <span className="profile-manager-name">{prof.name}</span>
                    <span className="profile-manager-folder">{prof.folder_name || '—'}</span>
                  </div>
                  <button
                    className="profile-card-delete-btn"
                    onClick={() => handleDeleteProfile(prof.id)}
                    title="Xóa Profile"
                    style={{ opacity: 1 }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                {/* Badges */}
                <div className="profile-card-tags" style={{ padding: '0 14px', marginTop: '8px' }}>
                  {prof.user_agent ? (
                    <span className="profile-badge badge-ua" title={prof.user_agent}>
                      <Shield size={10} /> UA Tùy chỉnh
                    </span>
                  ) : (
                    <span className="profile-badge" style={{ background: '#f4eae1', color: '#a07050' }}>
                      <Shield size={10} /> UA Mặc định
                    </span>
                  )}
                </div>

                {/* Proxy Section */}
                <div className="profile-manager-proxy-section">
                  <div className="profile-manager-proxy-label">
                    <Globe size={12} />
                    <span>Proxy</span>
                  </div>
                  {isEditingThisProxy ? (
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select
                        className="form-control"
                        style={{ flex: 1, fontSize: '0.78rem', padding: '5px 8px', height: '32px' }}
                        defaultValue={prof.proxy_id || -1}
                        id={`proxy-select-${prof.id}`}
                      >
                        <option value={-1}>-- Không dùng Proxy --</option>
                        {proxies.map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            [{pr.type || 'HTTP'}] {pr.host}:{pr.port} ({pr.country || '?'})
                          </option>
                        ))}
                      </select>
                      <button
                        className="btn-icon-accent"
                        title="Lưu"
                        onClick={() => {
                          const sel = document.getElementById(`proxy-select-${prof.id}`);
                          handleUpdateProxy(prof.id, parseInt(sel.value));
                        }}
                      >
                        <Check size={14} />
                      </button>
                      <button
                        className="btn-icon-neutral"
                        title="Hủy"
                        onClick={() => setEditingProxy(null)}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="profile-manager-proxy-value">
                      <span className={`profile-badge ${linkedProxy ? 'badge-proxy' : ''}`}
                        style={!linkedProxy ? { background: '#f4eae1', color: '#a07050' } : {}}>
                        <Globe size={10} />
                        {linkedProxy
                          ? `${linkedProxy.host}:${linkedProxy.port}`
                          : 'Không dùng Proxy'}
                      </span>
                      <button
                        className="btn-icon-neutral"
                        title="Thay đổi Proxy"
                        onClick={() => setEditingProxy(prof.id)}
                      >
                        <Edit2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProfileManager;
