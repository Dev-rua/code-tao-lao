import React, { useState, useEffect } from 'react';
import { Save, LogOut, Plus, Trash2, ArrowUp, ArrowDown, Settings, Database, Code, Eye, Sparkles, RefreshCw, Link, FileText, Type, List, Heading1, Heading2, ExternalLink, Play, Image } from 'lucide-react';

export default function Admin({ siteData, onSave }) {
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return sessionStorage.getItem('kienthucmo_admin_logged') === 'true';
  });
  
  const [selectedPagePath, setSelectedPagePath] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [sections, setSections] = useState([]);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPagePath, setNewPagePath] = useState('');
  const [isAddingPage, setIsAddingPage] = useState(false);
  
  // GitHub Sync states
  const [ghOwner, setGhOwner] = useState(() => localStorage.getItem('kienthucmo_gh_owner') || '');
  const [ghRepo, setGhRepo] = useState(() => localStorage.getItem('kienthucmo_gh_repo') || '');
  const [ghBranch, setGhBranch] = useState(() => localStorage.getItem('kienthucmo_gh_branch') || 'main');
  const [ghToken, setGhToken] = useState(() => localStorage.getItem('kienthucmo_gh_token') || '');
  const [showSettings, setShowSettings] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  // "Add link button" dialog state
  const [showLinkDialog, setShowLinkDialog] = useState(null); // null or { secIdx }
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');

  // "Add content" menu state
  const [showAddMenu, setShowAddMenu] = useState(null); // null or secIdx

  // Initialize selected page path once data loads
  useEffect(() => {
    if (Object.keys(siteData.pages).length > 0 && !selectedPagePath) {
      setSelectedPagePath('/view/kienthucmo');
    }
  }, [siteData, selectedPagePath]);

  // Sync edits to fields when selected page path changes
  useEffect(() => {
    if (selectedPagePath && siteData.pages[selectedPagePath]) {
      const page = siteData.pages[selectedPagePath];
      setPageTitle(page.title);
      setSections(JSON.parse(JSON.stringify(page.sections)));
    }
  }, [selectedPagePath, siteData]);

  // Login handler
  const handleLogin = (e) => {
    e.preventDefault();
    if (password === 'admin123') {
      setIsLoggedIn(true);
      sessionStorage.setItem('kienthucmo_admin_logged', 'true');
    } else {
      alert('Mật khẩu không chính xác!');
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    sessionStorage.removeItem('kienthucmo_admin_logged');
  };

  // ──── Section CRUD ────
  const addSection = () => {
    setSections([...sections, {
      textBlocks: [{ tag: 'p', content: 'Nội dung mới...' }],
      iframes: [],
      images: []
    }]);
  };

  const deleteSection = (idx) => {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ mục này?")) {
      setSections(sections.filter((_, i) => i !== idx));
    }
  };

  const moveSectionUp = (idx) => {
    if (idx === 0) return;
    const newSec = [...sections];
    [newSec[idx - 1], newSec[idx]] = [newSec[idx], newSec[idx - 1]];
    setSections(newSec);
  };

  const moveSectionDown = (idx) => {
    if (idx === sections.length - 1) return;
    const newSec = [...sections];
    [newSec[idx], newSec[idx + 1]] = [newSec[idx + 1], newSec[idx]];
    setSections(newSec);
  };

  // ──── Text block CRUD ────
  const handleTextChange = (secIdx, blockIdx, field, value) => {
    const updated = [...sections];
    updated[secIdx].textBlocks[blockIdx][field] = value;
    setSections(updated);
  };

  const addTextBlock = (secIdx, tag = 'p', content = '') => {
    const updated = [...sections];
    if (!updated[secIdx].textBlocks) updated[secIdx].textBlocks = [];
    updated[secIdx].textBlocks.push({ tag, content: content || (tag === 'h2' ? 'Tiêu đề lớn' : tag === 'h3' ? 'Tiêu đề phụ' : tag === 'li' ? 'Mục liệt kê' : 'Nhập nội dung...') });
    setSections(updated);
    setShowAddMenu(null);
  };

  const deleteTextBlock = (secIdx, blockIdx) => {
    const updated = [...sections];
    updated[secIdx].textBlocks = updated[secIdx].textBlocks.filter((_, i) => i !== blockIdx);
    setSections(updated);
  };

  // ──── Link button helper ────
  // Auto-detect link type and create a friendly label
  const detectLinkType = (url) => {
    if (!url) return 'link';
    if (url.includes('azota.vn')) return 'azota';
    if (url.includes('shub.edu.vn')) return 'shub';
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
    if (url.includes('drive.google.com')) return 'drive';
    if (url.includes('docs.google.com/forms')) return 'form';
    return 'link';
  };

  const getDefaultLinkLabel = (type) => {
    switch (type) {
      case 'azota': return '📝 Làm bài tập trên Azota';
      case 'shub': return '📝 Làm bài tập trên Shub';
      case 'youtube': return '▶️ Xem video bài giảng';
      case 'drive': return '📄 Xem tài liệu';
      case 'form': return '📋 Điền Google Form';
      default: return '🔗 Mở liên kết';
    }
  };

  const openLinkDialog = (secIdx) => {
    setLinkUrl('');
    setLinkLabel('');
    setShowLinkDialog({ secIdx });
    setShowAddMenu(null);
  };

  const confirmAddLink = () => {
    if (!showLinkDialog || !linkUrl.trim()) return;
    const { secIdx } = showLinkDialog;
    const type = detectLinkType(linkUrl);
    const label = linkLabel.trim() || getDefaultLinkLabel(type);
    
    // For YouTube and Drive, add as iframe embed for inline viewing
    if (type === 'youtube' || type === 'drive') {
      const updated = [...sections];
      if (!updated[secIdx].iframes) updated[secIdx].iframes = [];
      
      let embedSrc = linkUrl;
      // Auto-convert YouTube watch URLs to embed URLs
      if (type === 'youtube') {
        const match = linkUrl.match(/(?:watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
        if (match) embedSrc = `https://www.youtube.com/embed/${match[1]}`;
      }
      // Auto-convert Drive view URLs to preview URLs
      if (type === 'drive') {
        embedSrc = linkUrl.replace('/view', '/preview').replace('/edit', '/preview');
        if (!embedSrc.includes('/preview')) {
          const fileMatch = linkUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
          if (fileMatch) embedSrc = `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
        }
      }
      
      updated[secIdx].iframes.push({ src: embedSrc, label: label, embedType: type });
      setSections(updated);
    } else {
      // For Azota, Shub, Forms, and other links → create a styled button in textBlocks
      const updated = [...sections];
      if (!updated[secIdx].textBlocks) updated[secIdx].textBlocks = [];
      const buttonHtml = `<a href="${linkUrl.trim()}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="display:inline-block;margin:8px 0">${label}</a>`;
      updated[secIdx].textBlocks.push({ tag: 'p', content: buttonHtml });
      setSections(updated);
    }
    
    setShowLinkDialog(null);
    setLinkUrl('');
    setLinkLabel('');
  };

  // ──── Iframe CRUD ────
  const handleIframeChange = (secIdx, iframeIdx, field, value) => {
    const updated = [...sections];
    updated[secIdx].iframes[iframeIdx][field] = value;
    if (field === 'src') {
      const src = value;
      let type = 'other';
      if (src.includes('youtube.com')) type = 'youtube';
      else if (src.includes('drive.google.com')) type = 'drive';
      else if (src.includes('docs.google.com/forms')) type = 'form';
      updated[secIdx].iframes[iframeIdx].embedType = type;
    }
    setSections(updated);
  };

  const deleteIframe = (secIdx, iframeIdx) => {
    const updated = [...sections];
    updated[secIdx].iframes = updated[secIdx].iframes.filter((_, i) => i !== iframeIdx);
    setSections(updated);
  };

  // ──── Image CRUD ────
  const handleImageChange = (secIdx, imgIdx, field, value) => {
    const updated = [...sections];
    updated[secIdx].images[imgIdx][field] = value;
    setSections(updated);
  };

  const addImage = (secIdx) => {
    const updated = [...sections];
    if (!updated[secIdx].images) updated[secIdx].images = [];
    updated[secIdx].images.push({ src: '', alt: '' });
    setSections(updated);
    setShowAddMenu(null);
  };

  const deleteImage = (secIdx, imgIdx) => {
    const updated = [...sections];
    updated[secIdx].images = updated[secIdx].images.filter((_, i) => i !== imgIdx);
    setSections(updated);
  };

  // ──── Save / Sync ────
  const setSiteDataAndNotify = (newData) => {
    onSave(newData);
    localStorage.setItem('kienthucmo_site_data', JSON.stringify(newData));
    const event = new CustomEvent('kienthucmo_data_updated');
    window.dispatchEvent(event);
  };

  const savePageLocally = () => {
    const updatedData = { ...siteData };
    updatedData.pages[selectedPagePath] = {
      title: pageTitle,
      path: selectedPagePath,
      sections: sections
    };
    setSiteDataAndNotify(updatedData);
    alert('✅ Đã lưu! Bạn có thể xem kết quả ngay trên trang chính.');
  };

  const handleCreatePage = (e) => {
    e.preventDefault();
    if (!newPageTitle.trim() || !newPagePath.trim()) return;

    let formattedPath = newPagePath.trim();
    if (!formattedPath.startsWith('/view/kienthucmo')) {
      formattedPath = '/view/kienthucmo/' + formattedPath.replace(/^\//, '');
    }

    if (siteData.pages[formattedPath]) {
      alert("Đường dẫn này đã tồn tại!");
      return;
    }

    const updatedData = { ...siteData };
    updatedData.pages[formattedPath] = {
      title: newPageTitle,
      path: formattedPath,
      sections: [
        {
          textBlocks: [{ tag: 'h2', content: newPageTitle }, { tag: 'p', content: 'Nội dung ban đầu...' }],
          iframes: [],
          images: []
        }
      ]
    };

    setSiteDataAndNotify(updatedData);
    setSelectedPagePath(formattedPath);
    setIsAddingPage(false);
    setNewPageTitle('');
    setNewPagePath('');
    alert('✅ Đã tạo trang mới!');
  };

  const handleDeletePage = () => {
    if (selectedPagePath === '/view/kienthucmo') {
      alert("Không thể xóa Trang chủ!");
      return;
    }
    if (window.confirm(`Bạn có chắc chắn muốn xóa trang: "${pageTitle}"?`)) {
      const updatedData = { ...siteData };
      delete updatedData.pages[selectedPagePath];
      setSiteDataAndNotify(updatedData);
      setSelectedPagePath('/view/kienthucmo');
      alert("✅ Đã xóa trang!");
    }
  };

  const exportJsonData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(siteData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "site_data.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const saveGitHubSettings = () => {
    localStorage.setItem('kienthucmo_gh_owner', ghOwner);
    localStorage.setItem('kienthucmo_gh_repo', ghRepo);
    localStorage.setItem('kienthucmo_gh_branch', ghBranch);
    localStorage.setItem('kienthucmo_gh_token', ghToken);
    alert('✅ Đã lưu cấu hình GitHub!');
    setShowSettings(false);
  };

  const syncToGitHub = async () => {
    if (!ghOwner || !ghRepo || !ghToken) {
      alert("Vui lòng nhập đầy đủ thông tin GitHub trong phần ⚙️ Cài đặt!");
      setShowSettings(true);
      return;
    }

    const updatedData = { ...siteData };
    updatedData.pages[selectedPagePath] = {
      title: pageTitle,
      path: selectedPagePath,
      sections: sections
    };
    onSave(updatedData);
    localStorage.setItem('kienthucmo_site_data', JSON.stringify(updatedData));
    
    setIsSyncing(true);
    setSyncStatus('🔄 Đang kết nối GitHub...');

    const filePath = 'src/data/site_data.json';
    const apiBase = `https://api.github.com/repos/${ghOwner}/${ghRepo}/contents/${filePath}`;
    
    try {
      setSyncStatus('🔄 Đang đọc thông tin trên GitHub...');
      const getRes = await fetch(apiBase, {
        headers: {
          'Authorization': `Bearer ${ghToken}`,
          'Accept': 'application/vnd.github.v3+json'
        }
      });
      
      let sha = '';
      if (getRes.status === 200) {
        const fileInfo = await getRes.json();
        sha = fileInfo.sha;
      } else if (getRes.status !== 404) {
        throw new Error(`Lỗi GitHub: ${getRes.statusText}`);
      }

      setSyncStatus('🔄 Đang gửi dữ liệu cập nhật...');
      const body = {
        message: `Cập nhật: ${pageTitle}`,
        content: btoa(unescape(encodeURIComponent(JSON.stringify(updatedData, null, 2)))),
        branch: ghBranch
      };
      
      if (sha) body.sha = sha;

      const putRes = await fetch(apiBase, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${ghToken}`,
          'Content-Type': 'application/json',
          'Accept': 'application/vnd.github.v3+json'
        },
        body: JSON.stringify(body)
      });

      if (putRes.status === 200 || putRes.status === 201) {
        setSyncStatus('✅ Thành công! Trang web sẽ tự cập nhật sau 1-2 phút.');
        alert('✅ Đã đồng bộ lên GitHub thành công!');
      } else {
        const errInfo = await putRes.json();
        throw new Error(errInfo.message || 'Lỗi không xác định');
      }
    } catch (e) {
      console.error(e);
      setSyncStatus(`❌ Lỗi: ${e.message}`);
      alert(`❌ Lỗi đồng bộ: ${e.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  // ──── Helper: detect if a text block is a link button ────
  const isLinkButton = (content) => {
    return content && content.includes('<a ') && content.includes('href=');
  };

  const extractLinkInfo = (content) => {
    const hrefMatch = content.match(/href="([^"]+)"/);
    const labelMatch = content.match(/>([^<]+)<\/a>/);
    return {
      url: hrefMatch ? hrefMatch[1] : '',
      label: labelMatch ? labelMatch[1] : ''
    };
  };

  const updateLinkButton = (secIdx, blockIdx, url, label) => {
    const updated = [...sections];
    const buttonHtml = `<a href="${url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="display:inline-block;margin:8px 0">${label}</a>`;
    updated[secIdx].textBlocks[blockIdx].content = buttonHtml;
    setSections(updated);
  };

  // ──── Get friendly tag label ────
  const getTagLabel = (tag) => {
    switch (tag) {
      case 'h2': return '📌 Tiêu đề lớn';
      case 'h3': return '📎 Tiêu đề phụ';
      case 'li': return '• Mục liệt kê';
      default: return '📝 Đoạn văn';
    }
  };

  const getTagIcon = (tag) => {
    switch (tag) {
      case 'h2': return <Heading1 size={14} />;
      case 'h3': return <Heading2 size={14} />;
      case 'li': return <List size={14} />;
      default: return <Type size={14} />;
    }
  };

  // ──── LOGIN SCREEN ────
  if (!isLoggedIn) {
    return (
      <div className="login-wrapper">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="login-icon">
            <Settings size={36} />
          </div>
          <h2 className="section-header text-center" style={{fontSize: '1.5rem', marginBottom: '10px'}}>Đăng nhập Admin</h2>
          <p className="text-muted mb-4" style={{fontSize: '0.85rem'}}>Nhập mật khẩu để chỉnh sửa trang web</p>
          
          <div className="form-group">
            <input 
              type="password" 
              className="form-control text-center" 
              placeholder="Nhập mật khẩu..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>
          
          <button type="submit" className="btn btn-primary" style={{width: '100%'}}>
            Đăng nhập
          </button>
        </form>
      </div>
    );
  }

  const selectedPage = siteData.pages[selectedPagePath];

  // ──── MAIN ADMIN UI ────
  return (
    <div className="admin-container">
      {/* Top bar */}
      <div className="top-header" style={{backgroundColor: '#333333', top: 'var(--header-height)'}}>
        <div className="flex align-center gap-2">
          <Database size={18} className="text-sidebar" />
          <strong style={{color: '#ffffff', fontSize: '0.95rem'}}>✏️ Chỉnh sửa trang web</strong>
        </div>
        
        <div className="flex align-center gap-4">
          {/* TẠM ẨN - bật lại khi cần đồng bộ GitHub
          <button className="btn btn-secondary flex align-center gap-2" style={{padding: '6px 12px', fontSize: '0.8rem'}} onClick={() => setShowSettings(!showSettings)}>
            <Settings size={14} />
            <span>⚙️ Cài đặt</span>
          </button>
          */}
          
          <button className="btn btn-danger flex align-center gap-2" style={{padding: '6px 12px', fontSize: '0.8rem'}} onClick={handleLogout}>
            <LogOut size={14} />
            <span>Thoát</span>
          </button>
        </div>
      </div>

      <div className="admin-layout" style={{paddingTop: 'var(--header-height)'}}>
        {/* Left sidebar */}
        <aside className="admin-sidebar">
          <div className="flex justify-between align-center mb-4">
            <h3 className="section-header" style={{fontSize: '1rem', marginBottom: 0}}>📚 Danh sách trang</h3>
            <button className="btn btn-primary" style={{padding: '4px 8px'}} onClick={() => setIsAddingPage(!isAddingPage)} title="Tạo trang mới">
              <Plus size={16} />
            </button>
          </div>

          {isAddingPage && (
            <form onSubmit={handleCreatePage} className="admin-card" style={{padding: '12px', marginBottom: '15px'}}>
              <div className="form-group" style={{marginBottom: '10px'}}>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Tên trang (VD: Bài 15 - Chiến tranh...)"
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  required
                />
              </div>
              <div className="form-group" style={{marginBottom: '10px'}}>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="Đường dẫn (VD: lớp-12/bài-15)"
                  value={newPagePath}
                  onChange={(e) => setNewPagePath(e.target.value)}
                  required
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn btn-success" style={{flex: 1, padding: '4px'}}>✅ Tạo</button>
                <button type="button" className="btn btn-secondary" style={{flex: 1, padding: '4px'}} onClick={() => setIsAddingPage(false)}>Hủy</button>
              </div>
            </form>
          )}

          <div style={{display: 'flex', flexDirection: 'column', gap: '4px'}}>
            {Object.keys(siteData.pages).map(key => {
              const p = siteData.pages[key];
              return (
                <button
                  key={key}
                  className={`sub-nav-link ${selectedPagePath === key ? 'active' : ''}`}
                  style={{
                    textAlign: 'left',
                    width: '100%',
                    border: 'none',
                    background: 'none',
                    cursor: 'pointer',
                    display: 'block'
                  }}
                  onClick={() => setSelectedPagePath(key)}
                  title={p.title}
                >
                  {p.title}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right workspace */}
        <main className="admin-main">
          {/* GitHub Settings panel */}
          {showSettings && (
            <div className="admin-card" style={{borderColor: 'var(--accent-color)'}}>
              <h3 className="section-header" style={{fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px'}}>
                <Settings size={18} />
                <span>⚙️ Cài đặt đồng bộ & sao lưu</span>
              </h3>
              
              {/* Export section */}
              <div style={{marginBottom: '20px', padding: '12px', backgroundColor: '#f8f9fa', borderRadius: '8px'}}>
                <p style={{fontSize: '0.85rem', marginBottom: '10px', color: '#555'}}>
                  💾 <strong>Tải file dữ liệu về máy</strong> (để sao lưu hoặc gửi cho người khác)
                </p>
                <button className="btn btn-secondary flex align-center gap-2" onClick={exportJsonData}>
                  <Sparkles size={14} />
                  <span>Tải file site_data.json</span>
                </button>
              </div>

              {/* GitHub sync section */}
              <p style={{fontSize: '0.85rem', marginBottom: '15px', color: '#555'}}>
                🌐 <strong>Đồng bộ tự động lên trang web</strong> — Khi bạn bấm "Lưu & Đăng lên web", hệ thống sẽ tự cập nhật trang web của bạn.
              </p>
              
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px'}}>
                <div className="form-group" style={{marginBottom: 0}}>
                  <label className="form-label">Tên tài khoản GitHub</label>
                  <input type="text" className="form-control" placeholder="VD: tên-github-của-bạn" value={ghOwner} onChange={(e) => setGhOwner(e.target.value)} />
                </div>
                <div className="form-group" style={{marginBottom: 0}}>
                  <label className="form-label">Tên kho chứa (Repository)</label>
                  <input type="text" className="form-control" placeholder="VD: kienthucmo" value={ghRepo} onChange={(e) => setGhRepo(e.target.value)} />
                </div>
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px'}}>
                <div className="form-group" style={{marginBottom: 0}}>
                  <label className="form-label">Nhánh</label>
                  <input type="text" className="form-control" placeholder="main" value={ghBranch} onChange={(e) => setGhBranch(e.target.value)} />
                </div>
                <div className="form-group" style={{marginBottom: 0}}>
                  <label className="form-label">Mã bảo mật (Token)</label>
                  <input type="password" className="form-control" placeholder="github_pat_..." value={ghToken} onChange={(e) => setGhToken(e.target.value)} />
                </div>
              </div>

              <div className="flex gap-2 justify-between align-center">
                <a href="https://github.com/settings/tokens/new" target="_blank" rel="noreferrer" style={{fontSize: '0.8rem', color: 'var(--accent-color-hover)'}}>
                  Lấy mã Token tại đây ↗
                </a>
                <div className="flex gap-2">
                  <button className="btn btn-primary" onClick={saveGitHubSettings}>💾 Lưu cài đặt</button>
                  <button className="btn btn-secondary" onClick={() => setShowSettings(false)}>Đóng</button>
                </div>
              </div>
            </div>
          )}

          {/* Sync status */}
          {syncStatus && (
            <div className="admin-card" style={{padding: '12px', fontSize: '0.85rem', backgroundColor: '#eef3fa', borderLeft: '4px solid #1a73e8'}}>
              <div className="flex align-center gap-2">
                {isSyncing && <RefreshCw size={14} className="animate-spin" />}
                <span>{syncStatus}</span>
              </div>
            </div>
          )}

          {/* ──── LINK BUTTON DIALOG ──── */}
          {showLinkDialog && (
            <div style={{
              position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }} onClick={() => setShowLinkDialog(null)}>
              <div className="admin-card" style={{
                width: '500px', maxWidth: '90vw', padding: '24px',
                backgroundColor: '#fff', boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                borderRadius: '12px'
              }} onClick={(e) => e.stopPropagation()}>
                <h3 style={{fontSize: '1.2rem', marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '8px'}}>
                  <Link size={20} style={{color: 'var(--accent-color)'}} />
                  Thêm liên kết / bài tập
                </h3>
                <p style={{fontSize: '0.8rem', color: '#888', marginBottom: '20px'}}>
                  Dán link vào ô bên dưới. Hệ thống sẽ tự nhận biết loại liên kết (Azota, YouTube, Drive, ...) và tạo nút bấm phù hợp.
                </p>
                
                <div className="form-group">
                  <label className="form-label">🔗 Dán link vào đây</label>
                  <input 
                    type="url" 
                    className="form-control" 
                    placeholder="VD: https://azota.vn/de-thi/abc123"
                    value={linkUrl}
                    onChange={(e) => {
                      setLinkUrl(e.target.value);
                      // Auto-fill label when URL changes
                      if (!linkLabel) {
                        const type = detectLinkType(e.target.value);
                        setLinkLabel(getDefaultLinkLabel(type));
                      }
                    }}
                    autoFocus
                    style={{fontSize: '1rem', padding: '10px 12px'}}
                  />
                </div>

                {linkUrl && (
                  <div style={{
                    padding: '8px 12px', backgroundColor: '#f0f7ff', borderRadius: '6px',
                    marginBottom: '15px', fontSize: '0.8rem', color: '#1a73e8',
                    display: 'flex', alignItems: 'center', gap: '6px'
                  }}>
                    {detectLinkType(linkUrl) === 'youtube' && <>▶️ YouTube — sẽ nhúng video trực tiếp trên trang</>}
                    {detectLinkType(linkUrl) === 'drive' && <>📄 Google Drive — sẽ nhúng tài liệu trực tiếp trên trang</>}
                    {detectLinkType(linkUrl) === 'azota' && <>📝 Azota — sẽ tạo nút bấm "Làm bài tập"</>}
                    {detectLinkType(linkUrl) === 'shub' && <>📝 Shub — sẽ tạo nút bấm "Làm bài tập"</>}
                    {detectLinkType(linkUrl) === 'form' && <>📋 Google Form — sẽ tạo nút bấm mở form</>}
                    {detectLinkType(linkUrl) === 'link' && <>🔗 Liên kết — sẽ tạo nút bấm mở trong tab mới</>}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">✍️ Chữ hiển thị trên nút (tùy chọn)</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder={getDefaultLinkLabel(detectLinkType(linkUrl))}
                    value={linkLabel}
                    onChange={(e) => setLinkLabel(e.target.value)}
                  />
                </div>

                <div className="flex gap-2" style={{justifyContent: 'flex-end'}}>
                  <button className="btn btn-secondary" onClick={() => setShowLinkDialog(null)}>Hủy</button>
                  <button 
                    className="btn btn-primary flex align-center gap-2" 
                    onClick={confirmAddLink}
                    disabled={!linkUrl.trim()}
                    style={{padding: '8px 20px'}}
                  >
                    <Plus size={16} />
                    <span>Thêm vào trang</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ──── PAGE EDITOR ──── */}
          {selectedPage ? (
            <div className="admin-card">
              {/* Page header + Save buttons */}
              <div className="flex justify-between align-center mb-4" style={{flexWrap: 'wrap', gap: '10px'}}>
                <h2 className="section-header" style={{fontSize: '1.5rem', marginBottom: 0}}>
                  ✏️ {pageTitle || 'Chưa có tiêu đề'}
                </h2>
                
                <div className="flex gap-2" style={{flexWrap: 'wrap'}}>
                  <button className="btn btn-success flex align-center gap-2" onClick={savePageLocally} title="Lưu thay đổi vào trình duyệt để xem thử ngay">
                    <Save size={16} />
                    <span>💾 Lưu nháp</span>
                  </button>
                  {/* TẠM ẨN - bật lại khi cần đồng bộ GitHub
                  <button className="btn btn-primary flex align-center gap-2" onClick={syncToGitHub} disabled={isSyncing} title="Lưu và đăng lên trang web cho mọi người xem">
                    <ExternalLink size={16} />
                    <span>🌐 Lưu & Đăng lên web</span>
                  </button>
                  */}
                  <button className="btn btn-danger flex align-center gap-2" onClick={handleDeletePage} title="Xóa trang này vĩnh viễn">
                    <Trash2 size={16} />
                    <span>Xóa</span>
                  </button>
                </div>
              </div>

              {/* Title input */}
              <div className="form-group">
                <label className="form-label" style={{fontSize: '0.9rem'}}>📌 Tiêu đề trang</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={pageTitle} 
                  onChange={(e) => setPageTitle(e.target.value)}
                  style={{fontSize: '1.05rem', padding: '10px 12px'}}
                />
              </div>

              <h3 className="section-header" style={{fontSize: '1.1rem', marginTop: '25px', borderBottom: '1px solid #e0e0e0', paddingBottom: '10px'}}>
                📄 Nội dung bài học
              </h3>

              {/* ──── SECTION LOOP ──── */}
              {sections.map((section, secIdx) => (
                <div className="admin-section-item" key={secIdx} style={{position: 'relative', border: '1px solid #e8e8e8', borderRadius: '10px', padding: '20px 16px 16px', marginBottom: '16px', backgroundColor: '#fafafa'}}>
                  {/* Section header bar */}
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px'}}>
                    <span style={{fontSize: '0.85rem', fontWeight: '600', color: 'var(--accent-color-hover)', backgroundColor: '#fff3e0', padding: '3px 10px', borderRadius: '12px'}}>
                      Mục {secIdx + 1}
                    </span>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary" style={{padding: '4px 8px', fontSize: '0.75rem'}} onClick={() => moveSectionUp(secIdx)} title="Di chuyển lên">
                        ⬆️
                      </button>
                      <button className="btn btn-secondary" style={{padding: '4px 8px', fontSize: '0.75rem'}} onClick={() => moveSectionDown(secIdx)} title="Di chuyển xuống">
                        ⬇️
                      </button>
                      <button className="btn btn-danger" style={{padding: '4px 8px', fontSize: '0.75rem'}} onClick={() => deleteSection(secIdx)} title="Xóa mục này">
                        🗑️
                      </button>
                    </div>
                  </div>

                  {/* ──── TEXT BLOCKS ──── */}
                  {section.textBlocks && section.textBlocks.map((block, blockIdx) => {
                    // Check if this block is a link button
                    if (isLinkButton(block.content)) {
                      const linkInfo = extractLinkInfo(block.content);
                      return (
                        <div key={blockIdx} style={{
                          display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px',
                          padding: '10px 12px', backgroundColor: '#e8f5e9', borderRadius: '8px', border: '1px solid #c8e6c9'
                        }}>
                          <Link size={16} style={{color: '#2e7d32', flexShrink: 0}} />
                          <div style={{flex: 1, minWidth: 0}}>
                            <div style={{fontSize: '0.7rem', color: '#666', marginBottom: '4px'}}>🔗 NÚT BẤM LIÊN KẾT</div>
                            <input 
                              type="text"
                              className="form-control"
                              style={{marginBottom: '4px', fontSize: '0.85rem', padding: '6px 8px'}}
                              placeholder="Chữ trên nút bấm"
                              value={linkInfo.label}
                              onChange={(e) => updateLinkButton(secIdx, blockIdx, linkInfo.url, e.target.value)}
                            />
                            <input 
                              type="text"
                              className="form-control"
                              style={{fontSize: '0.8rem', padding: '5px 8px', color: '#1a73e8'}}
                              placeholder="Đường link"
                              value={linkInfo.url}
                              onChange={(e) => updateLinkButton(secIdx, blockIdx, e.target.value, linkInfo.label)}
                            />
                          </div>
                          <button className="btn btn-danger" style={{padding: '6px', flexShrink: 0}} onClick={() => deleteTextBlock(secIdx, blockIdx)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      );
                    }

                    // Normal text block
                    return (
                      <div key={blockIdx} style={{display: 'flex', gap: '8px', alignItems: 'flex-start', marginBottom: '10px'}}>
                        <div style={{flexShrink: 0, paddingTop: '6px'}}>
                          <select 
                            className="form-control" 
                            style={{width: 'auto', padding: '4px 6px', fontSize: '0.75rem', borderRadius: '6px', backgroundColor: '#f5f5f5'}}
                            value={block.tag}
                            onChange={(e) => handleTextChange(secIdx, blockIdx, 'tag', e.target.value)}
                            title="Loại nội dung"
                          >
                            <option value="p">📝 Đoạn văn</option>
                            <option value="h2">📌 Tiêu đề lớn</option>
                            <option value="h3">📎 Tiêu đề phụ</option>
                            <option value="li">• Mục liệt kê</option>
                          </select>
                        </div>
                        
                        <textarea 
                          className="form-control" 
                          style={{flex: 1, padding: '8px 10px', minHeight: '50px', fontSize: '0.9rem', lineHeight: '1.5', borderRadius: '8px'}}
                          value={block.content}
                          onChange={(e) => handleTextChange(secIdx, blockIdx, 'content', e.target.value)}
                          placeholder="Nhập nội dung..."
                        />
                        
                        <button className="btn btn-danger" style={{padding: '6px', flexShrink: 0, marginTop: '4px'}} onClick={() => deleteTextBlock(secIdx, blockIdx)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}

                  {/* ──── IFRAMES (embedded media) ──── */}
                  {section.iframes && section.iframes.map((iframe, ifIdx) => (
                    <div key={ifIdx} style={{
                      padding: '12px', marginBottom: '10px', borderRadius: '8px',
                      border: '1px dashed #90caf9', backgroundColor: '#e3f2fd'
                    }}>
                      <div className="flex justify-between align-center" style={{marginBottom: '8px'}}>
                        <span style={{fontSize: '0.8rem', fontWeight: '600', color: '#1565c0'}}>
                          {iframe.embedType === 'youtube' ? '▶️ Video YouTube' : iframe.embedType === 'drive' ? '📄 Tài liệu Drive' : '📎 Nội dung nhúng'}
                        </span>
                        <button className="btn btn-danger" style={{padding: '4px'}} onClick={() => deleteIframe(secIdx, ifIdx)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <div className="form-group" style={{marginBottom: '8px'}}>
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="Tên tài liệu (VD: Bài giảng chương 1)"
                          value={iframe.label || ''} 
                          onChange={(e) => handleIframeChange(secIdx, ifIdx, 'label', e.target.value)}
                          style={{fontSize: '0.85rem', padding: '6px 8px'}}
                        />
                      </div>
                      <div className="form-group" style={{marginBottom: 0}}>
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="Đường link nhúng"
                          value={iframe.src} 
                          onChange={(e) => handleIframeChange(secIdx, ifIdx, 'src', e.target.value)}
                          style={{fontSize: '0.8rem', padding: '5px 8px', color: '#1a73e8'}}
                        />
                      </div>
                    </div>
                  ))}

                  {/* ──── IMAGES ──── */}
                  {section.images && section.images.map((img, imgIdx) => (
                    <div key={imgIdx} style={{
                      padding: '12px', marginBottom: '10px', borderRadius: '8px',
                      border: '1px dashed #a5d6a7', backgroundColor: '#e8f5e9'
                    }}>
                      <div className="flex justify-between align-center" style={{marginBottom: '8px'}}>
                        <span style={{fontSize: '0.8rem', fontWeight: '600', color: '#2e7d32'}}>🖼️ Hình ảnh</span>
                        <button className="btn btn-danger" style={{padding: '4px'}} onClick={() => deleteImage(secIdx, imgIdx)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <div className="form-group" style={{marginBottom: '8px'}}>
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="Dán link ảnh vào đây"
                          value={img.src} 
                          onChange={(e) => handleImageChange(secIdx, imgIdx, 'src', e.target.value)}
                          style={{fontSize: '0.85rem', padding: '6px 8px'}}
                        />
                      </div>
                      {img.src && (
                        <img src={img.src} alt={img.alt || ''} style={{maxWidth: '200px', maxHeight: '120px', borderRadius: '6px', objectFit: 'cover'}} />
                      )}
                    </div>
                  ))}

                  {/* ──── ADD CONTENT BUTTONS ──── */}
                  <div style={{marginTop: '12px', position: 'relative'}}>
                    {showAddMenu === secIdx ? (
                      <div style={{
                        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px',
                        padding: '12px', backgroundColor: '#fff', borderRadius: '10px',
                        border: '1px solid #e0e0e0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
                      }}>
                        <button className="btn btn-secondary flex align-center gap-2" style={{padding: '8px', fontSize: '0.8rem', justifyContent: 'flex-start'}} onClick={() => addTextBlock(secIdx, 'p')}>
                          <Type size={14} /> Đoạn văn
                        </button>
                        <button className="btn btn-secondary flex align-center gap-2" style={{padding: '8px', fontSize: '0.8rem', justifyContent: 'flex-start'}} onClick={() => addTextBlock(secIdx, 'h2')}>
                          <Heading1 size={14} /> Tiêu đề lớn
                        </button>
                        <button className="btn btn-secondary flex align-center gap-2" style={{padding: '8px', fontSize: '0.8rem', justifyContent: 'flex-start'}} onClick={() => addTextBlock(secIdx, 'h3')}>
                          <Heading2 size={14} /> Tiêu đề phụ
                        </button>
                        <button className="btn btn-secondary flex align-center gap-2" style={{padding: '8px', fontSize: '0.8rem', justifyContent: 'flex-start'}} onClick={() => addTextBlock(secIdx, 'li')}>
                          <List size={14} /> Mục liệt kê
                        </button>
                        <button className="btn btn-secondary flex align-center gap-2" style={{padding: '8px', fontSize: '0.8rem', justifyContent: 'flex-start', color: '#1a73e8', borderColor: '#bbdefb'}} onClick={() => openLinkDialog(secIdx)}>
                          <Link size={14} /> 🔗 Thêm liên kết
                        </button>
                        <button className="btn btn-secondary flex align-center gap-2" style={{padding: '8px', fontSize: '0.8rem', justifyContent: 'flex-start', color: '#2e7d32', borderColor: '#c8e6c9'}} onClick={() => addImage(secIdx)}>
                          <Image size={14} /> 🖼️ Thêm ảnh
                        </button>
                        <button className="btn btn-secondary" style={{padding: '8px', fontSize: '0.8rem', gridColumn: '1 / -1', color: '#888'}} onClick={() => setShowAddMenu(null)}>
                          ✕ Đóng
                        </button>
                      </div>
                    ) : (
                      <button 
                        className="btn btn-secondary flex align-center gap-2" 
                        style={{width: '100%', padding: '10px', fontSize: '0.85rem', border: '2px dashed #ccc', borderRadius: '8px', justifyContent: 'center', color: '#888'}}
                        onClick={() => setShowAddMenu(secIdx)}
                      >
                        <Plus size={16} />
                        <span>➕ Thêm nội dung vào mục này</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Add new section */}
              <button className="btn btn-primary flex align-center gap-2 mt-4" style={{width: '100%', padding: '12px', fontSize: '0.95rem', borderRadius: '10px'}} onClick={addSection}>
                <Plus size={18} />
                <span>➕ Thêm mục mới</span>
              </button>
            </div>
          ) : (
            <div className="admin-card text-center" style={{padding: '40px', fontSize: '1rem', color: '#888'}}>
              👈 Chọn một trang ở bên trái để bắt đầu chỉnh sửa
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
