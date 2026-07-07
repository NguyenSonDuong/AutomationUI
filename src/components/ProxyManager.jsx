import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { 
  Globe, Shield, Trash2, CheckCircle2, XCircle, AlertCircle, 
  RefreshCw, Plus, Upload, Search, Filter, Clipboard, Check, UserCheck, Pencil
} from 'lucide-react';

const BASE_URL = 'http://localhost:5000/api';

const ProxyManager = () => {
  const [proxies, setProxies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [checkingAll, setCheckingAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [colFilters, setColFilters] = useState({
    display_string: '',
    type: 'all',
    host: '',
    port: '',
    country: '',
    status: 'all'
  });
  const [profiles, setProfiles] = useState([]);
  const [assigningProxy, setAssigningProxy] = useState(null);
  const [selectedProfilesForProxy, setSelectedProfilesForProxy] = useState([]);
  
  // Edit Proxy Form State
  const [editingProxy, setEditingProxy] = useState(null);
  const [editType, setEditType] = useState('HTTP');
  const [editHost, setEditHost] = useState('');
  const [editPort, setEditPort] = useState(8080);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editCountry, setEditCountry] = useState('');

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [showImportForm, setShowImportForm] = useState(false);
  
  // Single Proxy Form
  const [proxyType, setProxyType] = useState('HTTP');
  const [host, setHost] = useState('');
  const [port, setPort] = useState(8080);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('Vietnam');
  
  // Bulk Import Form
  const [bulkText, setBulkText] = useState('');
  const [importResult, setImportResult] = useState(null);
  const [selectedProxyIds, setSelectedProxyIds] = useState([]);

  // File Upload Ref
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchProxies();
    fetchProfiles();

    // Lắng nghe socketIO kết quả check proxy
    const socket = io('http://localhost:5000');

    socket.on('proxy_checked', (data) => {
      // data: { id, host, port, status, ping_speed, country, success }
      setProxies((prev) => 
        prev.map((p) => (p.id === data.id ? { ...p, ...data } : p))
      );
    });

    socket.on('proxy_check_all_finished', (data) => {
      setCheckingAll(false);
      alert(data.message || "Đã hoàn tất kiểm tra toàn bộ proxy!");
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchProfiles = async () => {
    try {
      const res = await fetch(`${BASE_URL}/profiles`);
      if (res.ok) {
        const data = await res.json();
        setProfiles(data);
      }
    } catch (e) {
      console.error("Không thể tải danh sách profiles", e);
    }
  };

  const fetchProxies = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/proxies`);
      if (res.ok) {
        const data = await res.json();
        setProxies(data);
      }
    } catch (e) {
      console.error("Không thể tải danh sách proxies", e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAssignModal = (proxy) => {
    setAssigningProxy(proxy);
    const linked = profiles.filter(p => p.proxy_id === proxy.id).map(p => p.id);
    setSelectedProfilesForProxy(linked);
  };

  const handleSaveProxyProfiles = async () => {
    if (!assigningProxy) return;

    try {
      const promises = profiles.map(async (prof) => {
        const wasLinked = prof.proxy_id === assigningProxy.id;
        const isLinkedNow = selectedProfilesForProxy.includes(prof.id);

        if (isLinkedNow && !wasLinked) {
          await fetch(`${BASE_URL}/profiles/${prof.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ proxy_id: assigningProxy.id })
          });
        } else if (!isLinkedNow && wasLinked) {
          await fetch(`${BASE_URL}/profiles/${prof.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ proxy_id: null })
          });
        }
      });

      await Promise.all(promises);
      setAssigningProxy(null);
      fetchProfiles();
      fetchProxies();
    } catch (e) {
      console.error("Lỗi khi gán profiles cho proxy", e);
    }
  };

  const handleOpenEditModal = (proxy) => {
    setEditingProxy(proxy);
    setEditType(proxy.type || 'HTTP');
    setEditHost(proxy.host || '');
    setEditPort(proxy.port || 8080);
    setEditUsername(proxy.username || '');
    setEditPassword(proxy.password || '');
    setEditCountry(proxy.country || '');
  };

  const handleUpdateProxySubmit = async (e) => {
    e.preventDefault();
    if (!editingProxy || !editHost || !editPort) return;

    try {
      const res = await fetch(`${BASE_URL}/proxies/${editingProxy.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: editType,
          host: editHost,
          port: parseInt(editPort),
          username: editUsername || null,
          password: editPassword || null,
          country: editCountry || 'Unknown'
        })
      });

      if (res.ok) {
        const updatedProxy = await res.json();
        setProxies((prev) => 
          prev.map((p) => (p.id === updatedProxy.id ? updatedProxy : p))
        );
        setEditingProxy(null);
        fetchProfiles(); // reload profiles to sync details
      } else {
        const err = await res.json();
        alert(err.error || "Cập nhật proxy thất bại");
      }
    } catch (e) {
      console.error(e);
      alert("Lỗi kết nối khi cập nhật proxy");
    }
  };

  const handleCreateProxy = async (e) => {
    e.preventDefault();
    if (!host || !port) return;

    try {
      const res = await fetch(`${BASE_URL}/proxies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host,
          port: parseInt(port),
          username: username || null,
          password: password || null,
          type: proxyType,
          country
        })
      });

      if (res.ok) {
        const newProxy = await res.json();
        setProxies([newProxy, ...proxies]);
        // Reset form
        setHost('');
        setPort(8080);
        setUsername('');
        setPassword('');
        setProxyType('HTTP');
        setCountry('Vietnam');
        setShowAddForm(false);
      } else {
        const err = await res.json();
        alert(err.error || "Tạo proxy thất bại");
      }
    } catch (e) {
      alert("Lỗi kết nối khi tạo proxy");
    }
  };

  const handleImportProxies = async (e) => {
    e.preventDefault();
    if (!bulkText.trim()) return;

    try {
      const res = await fetch(`${BASE_URL}/proxies/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: bulkText })
      });

      if (res.ok) {
        const data = await res.json();
        setImportResult(data);
        fetchProxies();
        setBulkText('');
        setTimeout(() => setImportResult(null), 5000);
      } else {
        const err = await res.json();
        alert(err.error || "Nhập proxy thất bại");
      }
    } catch (e) {
      alert("Lỗi kết nối khi nhập proxy");
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setBulkText(event.target.result);
    };
    reader.readAsText(file);
  };

  const handleDeleteProxy = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa proxy này?")) return;

    try {
      const res = await fetch(`${BASE_URL}/proxies/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setProxies(proxies.filter(p => p.id !== id));
        setSelectedProxyIds(selectedProxyIds.filter(x => x !== id));
      }
    } catch (e) {
      console.error("Xóa proxy thất bại", e);
    }
  };

  const handleSelectProxy = (id) => {
    if (selectedProxyIds.includes(id)) {
      setSelectedProxyIds(selectedProxyIds.filter(x => x !== id));
    } else {
      setSelectedProxyIds([...selectedProxyIds, id]);
    }
  };

  const handleSelectAll = () => {
    const filteredIds = filteredProxies.map(p => p.id);
    const allSelected = filteredIds.length > 0 && filteredIds.every(id => selectedProxyIds.includes(id));
    if (allSelected) {
      setSelectedProxyIds(selectedProxyIds.filter(id => !filteredIds.includes(id)));
    } else {
      const uniqueIds = Array.from(new Set([...selectedProxyIds, ...filteredIds]));
      setSelectedProxyIds(uniqueIds);
    }
  };

  const handleDeleteMultiple = async () => {
    if (selectedProxyIds.length === 0) return;
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedProxyIds.length} proxy đã chọn?`)) return;

    try {
      const res = await fetch(`${BASE_URL}/proxies/delete-many`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proxy_ids: selectedProxyIds })
      });
      if (res.ok) {
        setProxies(proxies.filter(p => !selectedProxyIds.includes(p.id)));
        setSelectedProxyIds([]);
      } else {
        alert("Xóa hàng loạt proxy thất bại!");
      }
    } catch (e) {
      console.error("Lỗi khi xóa hàng loạt proxy", e);
      alert("Lỗi kết nối khi xóa hàng loạt proxy");
    }
  };

  const handleCheckProxy = async (id) => {
    // Tạm thời set status của proxy đó thành checking/unknown
    setProxies((prev) => 
      prev.map((p) => (p.id === id ? { ...p, status: 'checking' } : p))
    );

    try {
      await fetch(`${BASE_URL}/proxies/check/${id}`, {
        method: 'POST'
      });
    } catch (e) {
      alert("Không thể gửi yêu cầu kiểm tra proxy");
      fetchProxies();
    }
  };

  const handleCheckAll = async () => {
    if (proxies.length === 0) return;
    setCheckingAll(true);
    setProxies((prev) => prev.map((p) => ({ ...p, status: 'checking' })));

    try {
      const res = await fetch(`${BASE_URL}/proxies/check-all`, {
        method: 'POST'
      });
      if (!res.ok) {
        setCheckingAll(false);
        fetchProxies();
      }
    } catch (e) {
      setCheckingAll(false);
      fetchProxies();
    }
  };

  // Stats computation
  const totalCount = proxies.length;
  const aliveCount = proxies.filter(p => p.status === 'alive').length;
  const deadCount = proxies.filter(p => p.status === 'dead').length;
  const unknownCount = proxies.filter(p => p.status === 'unknown' || p.status === 'checking').length;

  // Filter & Search
  const filteredProxies = proxies.filter((p) => {
    const displayStr = p.display_string || `${p.host}:${p.port}`;
    const matchesSearch = searchQuery === '' || 
                          displayStr.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.country || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    
    if (colFilters.display_string && !displayStr.toLowerCase().includes(colFilters.display_string.toLowerCase())) return false;
    if (colFilters.type !== 'all' && (p.type || 'HTTP').toUpperCase() !== colFilters.type.toUpperCase()) return false;
    if (colFilters.host && !p.host.toLowerCase().includes(colFilters.host.toLowerCase())) return false;
    if (colFilters.port && !String(p.port).includes(colFilters.port)) return false;
    if (colFilters.country && !(p.country || '').toLowerCase().includes(colFilters.country.toLowerCase())) return false;
    
    if (colFilters.status !== 'all') {
      if (colFilters.status === 'unknown') {
        if (p.status !== 'unknown' && p.status !== 'checking' && p.status !== null) return false;
      } else if (p.status !== colFilters.status) {
        return false;
      }
    }
    
    return true;
  });

  return (
    <div className="proxy-manager-container" style={{
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      height: '100%',
      padding: '24px',
      backgroundColor: 'var(--bg-primary)',
      overflowY: 'auto'
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', color: 'var(--text-primary)', fontWeight: 800 }}>Quản lý Danh sách Proxy</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>
            Nhập, kiểm thử và thiết lập Proxy cho trình duyệt Chrome tự động hóa.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            className="btn-primary" 
            onClick={handleCheckAll} 
            disabled={checkingAll || totalCount === 0}
            style={{ backgroundColor: 'var(--color-accent)' }}
          >
            <RefreshCw className={checkingAll ? 'spin-icon' : ''} size={16} />
            <span>{checkingAll ? 'Đang check toàn bộ...' : 'Kiểm tra toàn bộ'}</span>
          </button>
          {selectedProxyIds.length > 0 && (
            <button 
              className="btn-danger" 
              onClick={handleDeleteMultiple}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <Trash2 size={16} />
              <span>Xóa đã chọn ({selectedProxyIds.length})</span>
            </button>
          )}
          <button 
            className="btn-primary" 
            onClick={() => { setShowAddForm(!showAddForm); setShowImportForm(false); }}
            style={{ backgroundColor: 'var(--color-success)' }}
          >
            <Plus size={16} />
            <span>Thêm thủ công</span>
          </button>
          <button 
            className="btn-primary" 
            onClick={() => { setShowImportForm(!showImportForm); setShowAddForm(false); }}
            style={{ backgroundColor: 'var(--text-primary)' }}
          >
            <Upload size={16} />
            <span>Nhập hàng loạt</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '16px',
        marginBottom: '24px'
      }}>
        {[
          { label: 'Tổng số Proxy', count: totalCount, icon: <Globe size={20} />, color: 'var(--text-primary)', bg: '#ffffff' },
          { label: 'Sống (Alive)', count: aliveCount, icon: <CheckCircle2 size={20} />, color: 'var(--color-success)', bg: '#f0fdf4' },
          { label: 'Chết (Dead)', count: deadCount, icon: <XCircle size={20} />, color: 'var(--color-error)', bg: '#fef2f2' },
          { label: 'Chưa kiểm tra', count: unknownCount, icon: <AlertCircle size={20} />, color: 'var(--text-secondary)', bg: '#f9fafb' }
        ].map((stat, i) => (
          <div key={i} style={{
            backgroundColor: stat.bg,
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
          }}>
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{stat.label}</span>
              <h3 style={{ fontSize: '1.8rem', color: stat.color, fontWeight: 800, marginTop: '4px' }}>{stat.count}</h3>
            </div>
            <div style={{ color: stat.color, opacity: 0.8 }}>{stat.icon}</div>
          </div>
        ))}
      </div>

      {/* Add Single Proxy Form */}
      {showAddForm && (
        <form onSubmit={handleCreateProxy} style={{
          backgroundColor: '#fff',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '24px',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
        }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px', color: 'var(--text-primary)' }}>Thêm Proxy Mới</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 1fr 1.2fr 1.2fr 1.2fr', gap: '12px' }}>
            <div className="form-group">
              <label>Loại Proxy *</label>
              <select
                className="form-control"
                value={proxyType}
                onChange={(e) => setProxyType(e.target.value)}
                style={{ height: '38px', padding: '6px 12px', cursor: 'pointer' }}
                required
              >
                <option value="HTTP">HTTP</option>
                <option value="Socks5">Socks5</option>
                <option value="Socks4">Socks4</option>
                <option value="SSH">SSH</option>
              </select>
            </div>
            <div className="form-group">
              <label>Host/IP *</label>
              <input type="text" className="form-control" placeholder="127.0.0.1 hoặc proxy.com" value={host} onChange={(e) => setHost(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Port *</label>
              <input type="number" className="form-control" placeholder="8080" value={port} onChange={(e) => setPort(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Username (Tùy chọn)</label>
              <input type="text" className="form-control" placeholder="user" value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Password (Tùy chọn)</label>
              <input type="password" className="form-control" placeholder="pass" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Quốc gia</label>
              <input type="text" className="form-control" placeholder="Vietnam" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" className="btn-secondary" onClick={() => setShowAddForm(false)}>Hủy bỏ</button>
            <button type="submit" className="btn-primary" style={{ backgroundColor: 'var(--color-success)', width: 'auto' }}>
              Xác nhận thêm
            </button>
          </div>
        </form>
      )}

      {/* Import Bulk Proxies Form */}
      {showImportForm && (
        <div style={{
          backgroundColor: '#fff',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '24px',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
        }}>
          <h4 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>Nhập danh sách Proxy hàng loạt</h4>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: '12px', lineHeight: '1.4' }}>
            Hỗ trợ các dạng: <code>Host:Port</code> hoặc <code>Host:Port:Username:Password</code>.<br />
            Để phân loại, hãy viết thêm giao thức ở trước, ví dụ: <code>socks5://host:port</code>, <code>socks4://host:port</code>, <code>ssh://host:port</code> (Mặc định là HTTP).
          </p>

          {importResult && (
            <div style={{
              backgroundColor: 'var(--color-accent-light)',
              border: '1px solid var(--color-accent)',
              borderRadius: '8px',
              padding: '12px 16px',
              fontSize: '0.85rem',
              marginBottom: '16px',
              color: 'var(--color-accent-hover)'
            }}>
              {importResult.message}
            </div>
          )}

          <form onSubmit={handleImportProxies}>
            <div className="form-group">
              <textarea 
                className="form-control" 
                rows="6" 
                placeholder="Ví dụ:&#13;192.168.1.100:8080&#13;proxy.domain.com:3128:user1:pass123" 
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                style={{ fontFamily: 'monospace', fontSize: '0.85rem', padding: '12px' }}
                required
              />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input 
                  type="file" 
                  accept=".txt,.csv" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  style={{ display: 'none' }} 
                />
                <button 
                  type="button" 
                  className="btn-secondary" 
                  onClick={() => fileInputRef.current.click()}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Upload size={14} />
                  <span>Chọn tệp văn bản (.txt)</span>
                </button>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowImportForm(false)}>Hủy bỏ</button>
                <button type="submit" className="btn-primary" style={{ width: 'auto' }}>
                  Bắt đầu Nhập dữ liệu
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Main Table Panel */}
      <div style={{
        backgroundColor: '#fff',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        flex: 1
      }}>
        {/* Filters */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, maxWidth: '400px', position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              className="form-control" 
              placeholder="Tìm kiếm proxy, quốc gia..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Bộ lọc:</span>
            <select 
              className="form-control" 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ width: '150px', padding: '6px 12px', cursor: 'pointer' }}
            >
              <option value="all">Tất cả</option>
              <option value="alive">Đang hoạt động (Alive)</option>
              <option value="dead">Bị lỗi (Dead)</option>
              <option value="unknown">Chưa kiểm tra</option>
            </select>
          </div>
        </div>

        {/* Table list */}
        <div style={{ overflowX: 'auto', flex: 1 }}>
          <table className="proxy-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', paddingBottom: '10px' }}>
                <th style={{ padding: '12px 10px', width: '40px' }}>
                  <input 
                    type="checkbox"
                    checked={filteredProxies.length > 0 && filteredProxies.every(p => selectedProxyIds.includes(p.id))}
                    onChange={handleSelectAll}
                    style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                  />
                </th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>STT</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>PROXY DISPLAY STRING</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>LOẠI</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>HOST</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>PORT</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>QUỐC GIA</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>TRẠNG THÁI</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700 }}>SPEED PING</th>
                <th style={{ padding: '12px 10px', color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 700, textAlign: 'right' }}>THAO TÁC</th>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(0,0,0,0.02)' }}>
                <th></th>
                <th></th>
                <th style={{ padding: '6px 10px' }}>
                  <input
                    type="text"
                    placeholder="Lọc display..."
                    value={colFilters.display_string}
                    onChange={(e) => setColFilters(prev => ({ ...prev, display_string: e.target.value }))}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </th>
                <th style={{ padding: '6px 10px' }}>
                  <select
                    value={colFilters.type}
                    onChange={(e) => setColFilters(prev => ({ ...prev, type: e.target.value }))}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', cursor: 'pointer' }}
                  >
                    <option value="all">Tất cả</option>
                    <option value="HTTP">HTTP</option>
                    <option value="Socks5">Socks5</option>
                    <option value="Socks4">Socks4</option>
                    <option value="SSH">SSH</option>
                  </select>
                </th>
                <th style={{ padding: '6px 10px' }}>
                  <input
                    type="text"
                    placeholder="Lọc host..."
                    value={colFilters.host}
                    onChange={(e) => setColFilters(prev => ({ ...prev, host: e.target.value }))}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </th>
                <th style={{ padding: '6px 10px' }}>
                  <input
                    type="text"
                    placeholder="Lọc port..."
                    value={colFilters.port}
                    onChange={(e) => setColFilters(prev => ({ ...prev, port: e.target.value }))}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </th>
                <th style={{ padding: '6px 10px' }}>
                  <input
                    type="text"
                    placeholder="Lọc quốc gia..."
                    value={colFilters.country}
                    onChange={(e) => setColFilters(prev => ({ ...prev, country: e.target.value }))}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
                  />
                </th>
                <th style={{ padding: '6px 10px' }}>
                  <select
                    value={colFilters.status}
                    onChange={(e) => setColFilters(prev => ({ ...prev, status: e.target.value }))}
                    style={{ width: '100%', padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', cursor: 'pointer' }}
                  >
                    <option value="all">Tất cả</option>
                    <option value="alive">Sống</option>
                    <option value="dead">Chết</option>
                    <option value="unknown">Chưa check</option>
                  </select>
                </th>
                <th></th>
                <th style={{ padding: '6px 10px', textAlign: 'right' }}>
                  {(colFilters.display_string || colFilters.type !== 'all' || colFilters.host || colFilters.port || colFilters.country || colFilters.status !== 'all') && (
                    <button
                      onClick={() => setColFilters({ display_string: '', type: 'all', host: '', port: '', country: '', status: 'all' })}
                      style={{ fontSize: '0.7rem', padding: '2px 6px', border: 'none', background: 'var(--color-error, #ef4444)', color: 'white', borderRadius: '4px', cursor: 'pointer', fontWeight: 600 }}
                    >
                      Reset lọc
                    </button>
                  )}
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    <RefreshCw className="spin-icon" style={{ marginRight: '8px' }} /> Đang tải danh sách proxy...
                  </td>
                </tr>
              ) : filteredProxies.length === 0 ? (
                <tr>
                  <td colSpan="10" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
                    Không tìm thấy proxy nào thỏa mãn điều kiện lọc.
                  </td>
                </tr>
              ) : (
                filteredProxies.map((p, idx) => {
                  let statusBadge = null;
                  if (p.status === 'alive') {
                    statusBadge = (
                      <span className="profile-badge" style={{ backgroundColor: '#dcfce7', color: 'var(--color-success)', padding: '4px 8px', borderRadius: '6px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle2 size={12} /> Sống
                      </span>
                    );
                  } else if (p.status === 'dead') {
                    statusBadge = (
                      <span className="profile-badge" style={{ backgroundColor: '#fee2e2', color: 'var(--color-error)', padding: '4px 8px', borderRadius: '6px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <XCircle size={12} /> Chết
                      </span>
                    );
                  } else if (p.status === 'checking') {
                    statusBadge = (
                      <span className="profile-badge" style={{ backgroundColor: '#fef3c7', color: 'var(--color-accent)', padding: '4px 8px', borderRadius: '6px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <RefreshCw className="spin-icon" size={12} /> Checking...
                      </span>
                    );
                  } else {
                    statusBadge = (
                      <span className="profile-badge" style={{ backgroundColor: '#f3f4f6', color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '6px', fontWeight: 600 }}>
                        Chưa check
                      </span>
                    );
                  }

                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)', hover: { backgroundColor: 'var(--bg-primary)' } }}>
                      <td style={{ padding: '14px 10px', width: '40px' }}>
                        <input 
                          type="checkbox"
                          checked={selectedProxyIds.includes(p.id)}
                          onChange={() => handleSelectProxy(p.id)}
                          style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                      </td>
                      <td style={{ padding: '14px 10px', fontSize: '0.85rem' }}>{idx + 1}</td>
                      <td style={{ padding: '14px 10px', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'monospace' }}>
                        {p.display_string}
                      </td>
                      <td style={{ padding: '14px 10px', fontSize: '0.85rem' }}>
                        <span style={{
                          backgroundColor: p.type === 'Socks5' ? '#ffedd5' : (p.type === 'Socks4' ? '#ffebd5' : (p.type === 'SSH' ? '#f3e8ff' : '#e0f2fe')),
                          color: p.type === 'Socks5' ? '#c2410c' : (p.type === 'Socks4' ? '#d97706' : (p.type === 'SSH' ? '#6b21a8' : '#0369a1')),
                          padding: '3px 6px',
                          borderRadius: '4px',
                          fontWeight: 700,
                          fontSize: '0.75rem'
                        }}>
                          {p.type || 'HTTP'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 10px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{p.host}</td>
                      <td style={{ padding: '14px 10px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{p.port}</td>
                      <td style={{ padding: '14px 10px', fontSize: '0.85rem' }}>{p.country || 'Unknown'}</td>
                      <td style={{ padding: '14px 10px' }}>{statusBadge}</td>
                      <td style={{ padding: '14px 10px', fontSize: '0.85rem', fontWeight: 700, color: p.ping_speed ? 'var(--color-success)' : 'var(--text-secondary)' }}>
                        {p.ping_speed ? `${p.ping_speed} ms` : '-'}
                      </td>
                      <td style={{ padding: '14px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button 
                            type="button" 
                            className="btn-text-action" 
                            onClick={() => handleOpenAssignModal(p)}
                            style={{ color: 'var(--color-success)', padding: '4px 8px', borderRadius: '4px' }}
                            title="Gán Profile sử dụng"
                          >
                            <UserCheck size={14} />
                          </button>
                          <button 
                            type="button" 
                            className="btn-text-action" 
                            onClick={() => handleOpenEditModal(p)}
                            style={{ color: 'var(--text-secondary)', padding: '4px 8px', borderRadius: '4px' }}
                            title="Sửa Proxy"
                          >
                            <Pencil size={14} />
                          </button>
                          <button 
                            type="button" 
                            className="btn-text-action" 
                            onClick={() => handleCheckProxy(p.id)}
                            style={{ color: 'var(--color-accent)', padding: '4px 8px', borderRadius: '4px' }}
                            title="Kiểm tra kết nối"
                            disabled={p.status === 'checking'}
                          >
                            <RefreshCw size={14} className={p.status === 'checking' ? 'spin-icon' : ''} />
                          </button>
                          <button 
                            type="button" 
                            className="btn-text-action" 
                            onClick={() => handleDeleteProxy(p.id)}
                            style={{ color: 'var(--color-error)', padding: '4px 8px', borderRadius: '4px' }}
                            title="Xóa Proxy"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal gán Profiles */}
      {assigningProxy && (
        <div className="run-modal-backdrop" style={{ zIndex: 1000 }}>
          <div className="run-modal-container" style={{ maxWidth: '500px', width: '95%' }}>
            <div className="run-modal-header">
              <h3>
                <UserCheck size={20} style={{ color: 'var(--color-success)', marginRight: '8px' }} />
                <span>Gán Profile sử dụng Proxy</span>
              </h3>
              <button className="run-modal-close-btn" onClick={() => setAssigningProxy(null)}>
                <Check size={18} />
              </button>
            </div>
            
            <div className="run-modal-body" style={{ padding: '20px' }}>
              <div style={{ marginBottom: '16px', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                Đang thiết lập cho proxy: <strong>[{assigningProxy.type}] {assigningProxy.host}:{assigningProxy.port}</strong>
              </div>

              <label style={{ fontSize: '0.85rem', fontWeight: 700, display: 'block', marginBottom: '8px', color: 'var(--text-primary)' }}>
                Chọn danh sách Chrome Profiles sử dụng Proxy này:
              </label>

              {profiles.length === 0 ? (
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '10px 0' }}>
                  Chưa có profile nào. Hãy tạo profile trong màn hình cấu hình chạy trước.
                </div>
              ) : (
                <div style={{ 
                  maxHeight: '250px', 
                  overflowY: 'auto', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: '8px',
                  padding: '10px',
                  backgroundColor: '#f9fafb',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}>
                  {profiles.map(prof => {
                    const isChecked = selectedProfilesForProxy.includes(prof.id);
                    return (
                      <label key={prof.id} style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '10px', 
                        padding: '8px 10px',
                        cursor: 'pointer',
                        borderRadius: '6px',
                        backgroundColor: '#fff',
                        border: '1px solid var(--border-color)',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.01)'
                      }}>
                        <input 
                          type="checkbox" 
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setSelectedProfilesForProxy(selectedProfilesForProxy.filter(id => id !== prof.id));
                            } else {
                              setSelectedProfilesForProxy([...selectedProfilesForProxy, prof.id]);
                            }
                          }}
                        />
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                          <span style={{ fontWeight: 600 }}>{prof.name}</span>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', marginLeft: '6px' }}>
                            ({prof.folder_name})
                          </span>
                          {prof.proxy_id && prof.proxy_id !== assigningProxy.id && (
                            <span style={{ 
                              color: 'var(--color-accent)', 
                              fontSize: '0.7rem', 
                              backgroundColor: 'var(--color-accent-light)',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              marginLeft: '8px',
                              fontWeight: 600
                            }}>
                              Đang dùng proxy khác
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="run-modal-footer" style={{ justifyContent: 'flex-end', gap: '10px', padding: '16px 20px' }}>
              <button className="btn-secondary" onClick={() => setAssigningProxy(null)}>Hủy bỏ</button>
              <button className="btn-primary" onClick={handleSaveProxyProfiles} style={{ backgroundColor: 'var(--color-success)', width: 'auto', padding: '8px 18px' }}>
                Lưu cấu hình
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal chỉnh sửa Proxy */}
      {editingProxy && (
        <div className="run-modal-backdrop" style={{ zIndex: 1000 }}>
          <div className="run-modal-container" style={{ maxWidth: '550px', width: '95%' }}>
            <div className="run-modal-header">
              <h3>
                <Pencil size={20} style={{ color: 'var(--color-accent)', marginRight: '8px' }} />
                <span>Chỉnh sửa Proxy</span>
              </h3>
              <button className="run-modal-close-btn" onClick={() => setEditingProxy(null)}>
                <Check size={18} />
              </button>
            </div>
            
            <form onSubmit={handleUpdateProxySubmit}>
              <div className="run-modal-body" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Loại Proxy *</label>
                    <select
                      className="form-control"
                      value={editType}
                      onChange={(e) => setEditType(e.target.value)}
                      style={{ height: '38px', padding: '6px 12px', cursor: 'pointer' }}
                      required
                    >
                      <option value="HTTP">HTTP</option>
                      <option value="Socks5">Socks5</option>
                      <option value="Socks4">Socks4</option>
                      <option value="SSH">SSH</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Host/IP *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={editHost} 
                      onChange={(e) => setEditHost(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label>Port *</label>
                    <input 
                      type="number" 
                      className="form-control" 
                      value={editPort} 
                      onChange={(e) => setEditPort(e.target.value)} 
                      required 
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.5fr 1.5fr', gap: '12px' }}>
                  <div className="form-group">
                    <label>Username (Tùy chọn)</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={editUsername} 
                      onChange={(e) => setEditUsername(e.target.value)} 
                    />
                  </div>
                  <div className="form-group">
                    <label>Password (Tùy chọn)</label>
                    <input 
                      type="password" 
                      className="form-control" 
                      value={editPassword} 
                      onChange={(e) => setEditPassword(e.target.value)} 
                    />
                  </div>
                  <div className="form-group">
                    <label>Quốc gia</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={editCountry} 
                      onChange={(e) => setEditCountry(e.target.value)} 
                    />
                  </div>
                </div>
              </div>

              <div className="run-modal-footer" style={{ justifyContent: 'flex-end', gap: '10px', padding: '16px 20px' }}>
                <button type="button" className="btn-secondary" onClick={() => setEditingProxy(null)}>Hủy bỏ</button>
                <button type="submit" className="btn-primary" style={{ backgroundColor: 'var(--color-accent)', width: 'auto', padding: '8px 18px' }}>
                  Cập nhật proxy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProxyManager;
