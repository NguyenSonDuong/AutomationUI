import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactFlow, {
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MiniMap,
  MarkerType
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Save, AlertCircle, Play, ChevronDown } from 'lucide-react';
import { io } from 'socket.io-client';

import Navigator from './components/Navigator';
import ProjectManager from './components/ProjectManager';
import ProfileManager from './components/ProfileManager';
import Toolbox from './components/Toolbox';
import NodeDetailsSidebar from './components/NodeDetailsSidebar';
import ActionNode from './components/ActionNode';
import RunModal from './components/RunModal';
import ProxyManager from './components/ProxyManager';


const nodeTypes = {
  actionNode: ActionNode
};

const BASE_URL = 'http://localhost:5000/api';

const formatEdgeLabel = (condition) => {
  if (!condition) return '';
  let condObj = null;
  if (typeof condition === 'object') {
    condObj = condition;
  } else {
    try {
      condObj = JSON.parse(condition);
    } catch (e) {}
  }
  if (!condObj || !condObj.rules || condObj.rules.length === 0) {
    return typeof condition === 'string' ? condition : '';
  }
  const op = condObj.logical_operator === 'OR' ? ' OR ' : ' AND ';
  return condObj.rules.map(r => {
    const attrLabel = r.attribute === 'custom' ? (r.custom_attribute || 'attr') : r.attribute;
    const compLabel = {
      eq: '=',
      neq: '!=',
      contains: 'contains',
      not_contains: 'not_contains',
      gt: '>',
      lt: '<'
    }[r.comparison] || '=';
    return `${attrLabel}${compLabel}"${r.value || ''}"`;
  }).join(op);
};

function App() {
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedElement, setSelectedElement] = useState(null);
  const [notification, setNotification] = useState(null);

  const [activeTab, setActiveTab] = useState('projects');
  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [activeRuns, setActiveRuns] = useState([]);
  const [watchedLogId, setWatchedLogId] = useState(null);

  const reactFlowWrapper = useRef(null);
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  
  const watchedLogIdRef = useRef(null);
  useEffect(() => {
    watchedLogIdRef.current = watchedLogId;
  }, [watchedLogId]);

  // 1. Kết nối SocketIO lắng nghe tiến trình chạy kịch bản (Hiệu ứng phát sáng)
  useEffect(() => {
    const socket = io('http://localhost:5000');

    socket.on('connect', () => {
      console.log('[WebSocket] Connected to server');
    });

    socket.on('flow_execution_status', (data) => {
      // data: { id: element_id, is_node: bool, status: 'active'/'success'/'failed'/'inactive', message: '...', log_id: log_id }
      const { id, is_node, status, log_id } = data;
      
      // Chỉ cho hiển thị phát sáng nếu sự kiện khớp với luồng đang được quan sát
      if (watchedLogIdRef.current && log_id && log_id !== watchedLogIdRef.current) {
        return;
      }

      const targetId = id.toString();

      if (is_node) {
        // Cập nhật class phát sáng cho Node tương ứng
        setNodes((nds) =>
          nds.map((node) => {
            if (node.id === targetId) {
              return {
                ...node,
                className: `glow-node-${status}` // glow-node-active, glow-node-success, glow-node-failed, glow-node-inactive
              };
            }
            return node;
          })
        );
      } else {
        // Cập nhật style và class chạy nét đứt phát sáng cho Edge tương ứng
        setEdges((eds) =>
          eds.map((edge) => {
            const match = edge.id === targetId || edge.id.replace('edge_', '') === targetId || edge.id === `edge_${targetId}`;
            if (match) {
              const isLoop = edge.data?.is_loop || false;
              return {
                ...edge,
                className: status === 'active' ? 'glow-edge-active' : (isLoop ? 'loop-edge' : ''),
                style: {
                  ...edge.style,
                  stroke: status === 'active' 
                    ? 'var(--color-accent)' 
                    : (isLoop ? 'var(--color-loop)' : 'var(--text-secondary)'),
                  strokeWidth: status === 'active' ? 4 : 2.5
                },
                markerEnd: {
                  type: MarkerType.ArrowClosed
                }
              };
            }
            return edge;
          })
        );
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [setNodes, setEdges]);

  // Tải danh sách dự án ban đầu
  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch(`${BASE_URL}/projects`);
      const data = await res.json();
      setProjects(data);
    } catch (e) {
      showNotice('Không thể kết nối đến API Server!', 'error');
    }
  };

  // Tải chi tiết dự án (kịch bản kéo thả)
  const loadProjectDetail = async (projectId) => {
    try {
      const res = await fetch(`${BASE_URL}/projects/${projectId}`);
      if (res.status === 404) {
        setActiveProject(null);
        return;
      }
      const data = await res.json();
      setActiveProject(data);
      setSelectedElement(null);

      // Chuyển đổi steps thành Nodes trong React Flow
      const flowNodes = data.steps.map((step) => ({
        id: step.id.toString(),
        type: 'actionNode',
        position: { x: step.position_x || 100, y: step.position_y || 100 },
        data: { ...step },
        className: step.action_type === 'waypoint' ? 'waypoint-node-container' : ''
      }));

      // Chuyển đổi edges thành Edges trong React Flow
      const flowEdges = data.edges.map((edge) => {
        const delayLabel = edge.time_delay > 0 ? ` (Chờ ${edge.time_delay}s)` : '';
        const displayLabel = `${formatEdgeLabel(edge.condition)}${delayLabel}`;
        
        return {
          id: `edge_${edge.id}`,
          source: edge.source_step_id.toString(),
          target: edge.target_step_id.toString(),
          label: displayLabel,
          type: 'smoothstep',
          className: edge.is_loop ? 'loop-edge' : '',
          style: { stroke: edge.is_loop ? 'var(--color-loop)' : 'var(--text-secondary)' },
          markerEnd: {
            type: MarkerType.ArrowClosed
          },
          data: { condition: edge.condition, is_loop: edge.is_loop, time_delay: edge.time_delay }
        };
      });

      setNodes(flowNodes);
      setEdges(flowEdges);
    } catch (e) {
      showNotice('Không thể tải thông tin dự án!', 'error');
    }
  };

  const handleSelectProject = (projectId) => {
    loadProjectDetail(projectId);
  };

  // Chọn project và chuyển sang Canvas
  const handleSelectProjectAndGoCanvas = (projectId) => {
    loadProjectDetail(projectId);
    setActiveTab('canvas');
  };

  const handleCreateProject = async (name, desc) => {
    try {
      const res = await fetch(`${BASE_URL}/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description: desc })
      });
      const newProj = await res.json();
      setProjects([newProj, ...projects]);
      loadProjectDetail(newProj.id);
      showNotice('Tạo dự án thành công!');
    } catch (e) {
      showNotice('Không thể tạo dự án!', 'error');
    }
  };

  const handleDeleteProject = async (projectId) => {
    try {
      await fetch(`${BASE_URL}/projects/${projectId}`, { method: 'DELETE' });
      setProjects(projects.filter((p) => p.id !== projectId));
      if (activeProject && activeProject.id === projectId) {
        setActiveProject(null);
        setNodes([]);
        setEdges([]);
        setSelectedElement(null);
      }
      showNotice('Đã xóa dự án thành công!');
    } catch (e) {
      showNotice('Xóa dự án thất bại!', 'error');
    }
  };

  const handleDeleteManyProjects = async (projectIds) => {
    try {
      const res = await fetch(`${BASE_URL}/projects/delete-many`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_ids: projectIds })
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(projects.filter((p) => !projectIds.includes(p.id)));
        if (activeProject && projectIds.includes(activeProject.id)) {
          setActiveProject(null);
          setNodes([]);
          setEdges([]);
          setSelectedElement(null);
        }
        showNotice(data.message || `Đã xóa ${projectIds.length} dự án!`);
      } else {
        showNotice('Xóa hàng loạt thất bại!', 'error');
      }
    } catch (e) {
      showNotice('Lỗi kết nối khi xóa hàng loạt!', 'error');
    }
  };

  // 2. React Flow Connections & Callbacks
  const onConnect = useCallback((params) => {
    // Tạo một edge mới mặc định
    const newEdge = {
      ...params,
      id: `edge_temp_${Date.now()}`,
      label: '',
      type: 'smoothstep',
      style: { stroke: 'var(--text-secondary)' },
      markerEnd: {
        type: MarkerType.ArrowClosed
      },
      data: { condition: '', is_loop: false, time_delay: 0 }
    };
    setEdges((eds) => addEdge(newEdge, eds));
  }, [setEdges]);

  // Hỗ trợ Drag & Drop từ Toolbox vào Canvas
  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();

      if (!activeProject) return;

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const type = event.dataTransfer.getData('application/reactflow');

      if (typeof type === 'undefined' || !type) {
        return;
      }

      // Lấy vị trí tương ứng trên canvas bằng hàm screenToFlowPosition
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY
      });

      const tempId = `temp_${Date.now()}`;
      const newNode = {
        id: tempId,
        type: 'actionNode',
        position,
        className: type === 'waypoint' ? 'waypoint-node-container' : '',
        data: {
          action_type: type,
          target_tab: 'current',
          selector: '',
          target_selector: '',
          value: '',
          scroll_x: 0,
          scroll_y: 0,
          is_start: nodes.length === 0 // Tự động thiết lập làm nút bắt đầu nếu đây là nút đầu tiên
        }
      };

      setNodes((nds) => nds.concat(newNode));
      setSelectedElement(newNode);
    },
    [reactFlowInstance, nodes, activeProject]
  );

  const onElementClick = useCallback((event, element) => {
    setSelectedElement(element);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedElement(null);
  }, []);

  // 3. Chỉnh sửa thuộc tính Node / Edge trực tiếp
  const onUpdateNode = (nodeId, updatedData) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          const updatedNode = { ...node, data: updatedData };
          if (selectedElement && selectedElement.id === nodeId) {
            setSelectedElement(updatedNode);
          }
          return updatedNode;
        } else if (updatedData.is_start) {
          // Nếu một nút khác được đặt làm bắt đầu, tự động tắt is_start của nút hiện tại
          return {
            ...node,
            data: {
              ...node.data,
              is_start: false
            }
          };
        }
        return node;
      })
    );
  };

  const onUpdateEdge = (edgeId, condition, isLoop, timeDelay, timeout = 3) => {
    setEdges((eds) =>
      eds.map((edge) => {
        if (edge.id === edgeId) {
          const delayLabel = timeDelay > 0 ? ` (Chờ ${timeDelay}s)` : '';
          const displayLabel = `${formatEdgeLabel(condition)}${delayLabel}`;

          const updatedEdge = {
            ...edge,
            label: displayLabel,
            type: 'smoothstep',
            className: isLoop ? 'loop-edge' : '',
            style: { stroke: isLoop ? 'var(--color-loop)' : 'var(--text-secondary)' },
            markerEnd: {
              type: MarkerType.ArrowClosed
            },
            data: { condition, is_loop: isLoop, time_delay: timeDelay, timeout: timeout }
          };
          if (selectedElement && selectedElement.id === edgeId) {
            setSelectedElement(updatedEdge);
          }
          return updatedEdge;
        }
        return edge;
      })
    );
  };

  const onDeleteElement = (elementId, isNode) => {
    if (isNode) {
      setNodes((nds) => nds.filter((n) => n.id !== elementId));
      setEdges((eds) => eds.filter((e) => e.source !== elementId && e.target !== elementId));
    } else {
      setEdges((eds) => eds.filter((e) => e.id !== elementId));
    }
    setSelectedElement(null);
  };

  // 4. Đồng bộ dữ liệu xuống SQLite thông qua API save_flow
  const handleSaveFlow = async () => {
    if (!activeProject) return;

    const nodesPayload = nodes.map((node) => ({
      id: node.id,
      action_type: node.data.action_type,
      target_tab: node.data.target_tab || 'current',
      selector: node.data.selector || null,
      target_selector: node.data.target_selector || null,
      value: node.data.value || null,
      scroll_x: node.data.scroll_x !== undefined ? node.data.scroll_x : null,
      scroll_y: node.data.scroll_y !== undefined ? node.data.scroll_y : null,
      position_x: node.position.x,
      position_y: node.position.y,
      is_start: node.data.is_start || false,
      extra_params: node.data.extra_params || null,
      is_random: node.data.is_random || false,
      min_val: node.data.min_val !== undefined && node.data.min_val !== null ? node.data.min_val : null,
      max_val: node.data.max_val !== undefined && node.data.max_val !== null ? node.data.max_val : null,
      random_type: node.data.random_type || null
    }));

    const edgesPayload = edges.map((edge) => ({
      source_step_id: edge.source,
      target_step_id: edge.target,
      condition: edge.data?.condition || null,
      is_loop: edge.data?.is_loop || false,
      time_delay: edge.data?.time_delay || 0.0,
      extra_params: edge.data?.timeout !== undefined ? { timeout: edge.data.timeout } : { timeout: 3 }
    }));

    try {
      const res = await fetch(`${BASE_URL}/projects/${activeProject.id}/flow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodes: nodesPayload,
          edges: edgesPayload
        })
      });

      if (res.ok) {
        showNotice('Lưu sơ đồ kịch bản thành công!');
        loadProjectDetail(activeProject.id);
      } else {
        showNotice('Lưu sơ đồ thất bại!', 'error');
      }
    } catch (e) {
      showNotice('Lỗi kết nối khi lưu sơ đồ!', 'error');
    }
  };

  // 5. Kích hoạt chạy kịch bản gửi trực tiếp từ UI xuống nhân Automation (đa luồng & profiles)
  const handleRunAutomation = async (threads = 1, profileIds = []) => {
    if (!activeProject) return;
    setIsRunModalOpen(false);
    
    // Tự động lưu trước khi chạy để đảm bảo DB đồng bộ
    await handleSaveFlow();

    // Reset lại viền các Node để chuẩn bị hiển thị phát sáng
    setNodes((nds) => nds.map((n) => ({ ...n, className: '' })));

    try {
      showNotice('Đang bắt đầu chạy thử nghiệm kịch bản...');
      const res = await fetch(`${BASE_URL}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: activeProject.id,
          threads,
          profile_ids: profileIds
        })
      });
      if (res.ok) {
        const data = await res.json();
        const tasks = data.task || [];
        if (tasks.length > 0) {
          setActiveRuns(tasks);
          setWatchedLogId(tasks[0].id); // Theo dõi luồng đầu tiên mặc định
          showNotice(`Đã kích hoạt ${tasks.length} luồng chạy song song!`);
        }
      } else {
        showNotice('Chạy thử nghiệm kịch bản thất bại!', 'error');
      }
    } catch (e) {
      showNotice('Lỗi kết nối khi chạy kịch bản!', 'error');
    }
  };

  const showNotice = (msg, type = 'success') => {
    setNotification({ message: msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Render nội dung theo tab được chọn
  const renderContent = () => {
    switch (activeTab) {
      case 'projects':
        return (
          <ProjectManager
            projects={projects}
            activeProject={activeProject}
            onSelectProject={handleSelectProject}
            onCreateProject={handleCreateProject}
            onDeleteProject={handleDeleteProject}
            onDeleteManyProjects={handleDeleteManyProjects}
            onGoToCanvas={() => setActiveTab('canvas')}
          />
        );
      case 'profiles':
        return <ProfileManager />;
      case 'proxy':
        return <ProxyManager />;
      case 'canvas':
      default:
        return (
          <div className="canvas-area">
            <div className="canvas-header">
              <div className="canvas-title-area">
                {/* Combobox chọn Project nhanh */}
                <div className="canvas-project-selector">
                  <select
                    className="canvas-project-select"
                    value={activeProject ? activeProject.id : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) handleSelectProject(parseInt(val));
                    }}
                  >
                    <option value="">— Chọn dự án —</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="canvas-project-select-icon" />
                </div>
                {activeProject && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {activeProject.description || 'Không có mô tả'}
                  </span>
                )}
              </div>
              {activeProject && (
                <div className="canvas-actions">
                  {/* Thanh chọn luồng theo dõi */}
                  {activeRuns.length > 0 && (
                    <div className="watch-thread-container" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '10px' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Xem luồng:</span>
                      <select
                        className="form-control"
                        style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem', height: 'auto', cursor: 'pointer' }}
                        value={watchedLogId || ''}
                        onChange={(e) => setWatchedLogId(parseInt(e.target.value) || null)}
                      >
                        {activeRuns.map((run, idx) => {
                          const titleText = run.title || run.target_url || '';
                          const displayName = titleText.includes("Profile:") 
                            ? titleText.split("Profile:")[1].replace(")", "").trim() 
                            : `Log ${run.id}`;
                          return (
                            <option key={run.id} value={run.id}>
                              Luồng {idx + 1} ({displayName})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                  <button className="btn-primary" onClick={() => setIsRunModalOpen(true)} style={{ backgroundColor: 'var(--color-success)' }}>
                    <Play size={16} />
                    <span>Chạy thử nghiệm</span>
                  </button>
                  <button className="btn-primary" onClick={handleSaveFlow}>
                    <Save size={16} />
                    <span>Lưu sơ đồ</span>
                  </button>
                </div>
              )}
            </div>

            {activeProject ? (
              <>
                <Toolbox />

                <div className="react-flow-wrapper" style={{ flex: 1, width: '100%', height: '100%' }} ref={reactFlowWrapper}>
                  <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    onInit={setReactFlowInstance}
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    onNodeClick={onElementClick}
                    onEdgeClick={onElementClick}
                    onPaneClick={onPaneClick}
                    nodeTypes={nodeTypes}
                    fitView
                  >
                    <Controls />
                    <Background color="#e5d5c5" gap={16} size={1} />
                    <MiniMap 
                      nodeStrokeColor={() => 'var(--border-color)'}
                      nodeColor={() => 'var(--bg-secondary)'}
                      style={{ backgroundColor: 'var(--bg-card)' }}
                    />
                  </ReactFlow>
                </div>
              </>
            ) : (
              <div className="empty-placeholder">
                <AlertCircle size={48} style={{ color: 'var(--color-accent)' }} />
                <h4>Chọn hoặc tạo một Dự án</h4>
                <p>Sử dụng combobox phía trên để chọn nhanh dự án, hoặc vào trang <strong>Quản lý Project</strong> để tạo mới.</p>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className="app-container">
      <Navigator activeTab={activeTab} onSelectTab={setActiveTab} />

      <div className="content-area">
        {renderContent()}
      </div>

      <NodeDetailsSidebar
        selectedElement={selectedElement}
        onUpdateNode={onUpdateNode}
        onUpdateEdge={onUpdateEdge}
        onDeleteElement={onDeleteElement}
        onClose={() => setSelectedElement(null)}
      />

      <RunModal
        isOpen={isRunModalOpen}
        onClose={() => setIsRunModalOpen(false)}
        onConfirm={handleRunAutomation}
      />

      {notification && (
        <div 
          className="notification" 
          style={{ 
            backgroundColor: notification.type === 'error' ? 'var(--color-error)' : 'var(--color-success)',
            boxShadow: notification.type === 'error' ? '0 4px 12px rgba(220, 38, 38, 0.25)' : '0 4px 12px rgba(22, 163, 74, 0.25)'
          }}
        >
          <span>{notification.message}</span>
        </div>
      )}
    </div>
  );
}

export default App;
