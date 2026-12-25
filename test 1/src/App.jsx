import React, { useState, useEffect } from 'react';
import { Menu, X, ChevronRight, Search, BookOpen, User, Settings, FileText, Play, Database, ArrowRight } from 'lucide-react';
import defaultSiteData from './data/site_data.json';
import Admin from './pages/Admin';

export default function App() {
  // Load data from LocalStorage if available, otherwise use default data
  const [siteData, setSiteData] = useState(() => {
    const saved = localStorage.getItem('kienthucmo_site_data');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse site data from LocalStorage, using default", e);
      }
    }
    return defaultSiteData;
  });

  const [currentPath, setCurrentPath] = useState(() => {
    const hash = window.location.hash;
    if (hash === '#/admin' || hash.startsWith('#/admin?')) {
      return '/admin';
    }
    return hash ? '/view/kienthucmo' + decodeURIComponent(hash.substring(1)) : '/view/kienthucmo';
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [openDropdowns, setOpenDropdowns] = useState({
    'lop10': true,
    'lop11': true,
    'lop12': true
  });

  // Track window hash changes
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#/admin' || hash.startsWith('#/admin?')) {
        setCurrentPath('/admin');
      } else {
        const decoded = hash ? '/view/kienthucmo' + decodeURIComponent(hash.substring(1)) : '/view/kienthucmo';
        setCurrentPath(decoded);
      }
      setIsSidebarOpen(false);
      window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Listen to custom event for data reload (e.g. from Admin save)
  useEffect(() => {
    const handleReload = () => {
      const saved = localStorage.getItem('kienthucmo_site_data');
      if (saved) {
        try {
          setSiteData(JSON.parse(saved));
        } catch (e) {
          console.error(e);
        }
      }
    };
    window.addEventListener('kienthucmo_data_updated', handleReload);
    return () => window.removeEventListener('kienthucmo_data_updated', handleReload);
  }, []);

  const navigateTo = (path) => {
    if (path === '/admin') {
      window.location.hash = '/admin';
    } else {
      // Remove '/view/kienthucmo' prefix for hash
      const hashPath = path.replace('/view/kienthucmo', '');
      window.location.hash = hashPath || '/';
    }
  };

  // Build the hierarchical tree navigation dynamically
  const pages = siteData.pages;
  const grade10Lessons = [];
  const grade11Lessons = [];
  const grade12Lessons = [];
  let grade10LuyenTap = null;
  let grade11LuyenTap = null;
  let grade12LuyenTap = null;
  let luyenDe = null;
  let khaoSat = null;

  Object.keys(pages).forEach(key => {
    const page = pages[key];
    const path = page.path;
    
    if (path.includes('/lớp-10/kiến-thức-mới/')) {
      grade10Lessons.push(page);
    } else if (path.includes('/lớp-11/kiến-thức-mới/')) {
      grade11Lessons.push(page);
    } else if (path.includes('/lớp-12/kiến-thức-mới/')) {
      grade12Lessons.push(page);
    } else if (path === '/view/kienthucmo/lớp-10/luyện-tập') {
      grade10LuyenTap = page;
    } else if (path === '/view/kienthucmo/lớp-11/luyện-tập') {
      grade11LuyenTap = page;
    } else if (path === '/view/kienthucmo/lớp-12/luyện-tập') {
      grade12LuyenTap = page;
    } else if (path === '/view/kienthucmo/luyện-đề-tn-thpt-qg') {
      luyenDe = page;
    } else if (path === '/view/kienthucmo/khảo-sát') {
      khaoSat = page;
    }
  });

  // Sort lessons numerically by extracting "bài X" from path
  const sortLessons = (lessons) => {
    return lessons.sort((a, b) => {
      const matchA = a.path.match(/bài-(\d+)/i);
      const matchB = b.path.match(/bài-(\d+)/i);
      if (matchA && matchB) {
        return parseInt(matchA[1]) - parseInt(matchB[1]);
      }
      return a.title.localeCompare(b.title);
    });
  };

  const sortedG10 = sortLessons(grade10Lessons);
  const sortedG11 = sortLessons(grade11Lessons);
  const sortedG12 = sortLessons(grade12Lessons);

  const toggleDropdown = (key) => {
    setOpenDropdowns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Perform search across all page text contents
  const handleSearch = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }

    const queryLower = q.toLowerCase();
    const results = [];

    Object.keys(pages).forEach(key => {
      const page = pages[key];
      let matches = false;
      let textSnippet = "";

      // Check title
      if (page.title.toLowerCase().includes(queryLower)) {
        matches = true;
        textSnippet = "Tìm thấy trong tiêu đề trang";
      }

      // Check sections text blocks
      if (!matches) {
        for (const section of page.sections) {
          if (section.textBlocks) {
            for (const block of section.textBlocks) {
              const contentClean = block.content.replace(/<[^>]+>/g, '').toLowerCase();
              if (contentClean.includes(queryLower)) {
                matches = true;
                const idx = contentClean.indexOf(queryLower);
                textSnippet = "..." + block.content.replace(/<[^>]+>/g, '').substring(Math.max(0, idx - 40), Math.min(contentClean.length, idx + queryLower.length + 60)) + "...";
                break;
              }
            }
          }
          if (matches) break;
        }
      }

      if (matches) {
        results.push({
          page,
          snippet: textSnippet
        });
      }
    });

    setSearchResults(results);
  };

  // Group consecutive list items into a single UL structure
  const renderSectionText = (textBlocks) => {
    if (!textBlocks) return null;
    
    const elements = [];
    let currentList = [];

    textBlocks.forEach((block, idx) => {
      const isList = block.tag === 'li';
      // If content contains an anchor/link, use div to avoid <p> nesting issues
      const hasLink = block.content && block.content.includes('<a ');
      const Tag = isList ? 'li' : (block.tag === 'p' || block.tag === 'div') ? (hasLink ? 'div' : 'p') : block.tag;

      if (isList) {
        currentList.push(
          <li key={`li-${idx}`} dangerouslySetInnerHTML={{ __html: block.content }} />
        );
      } else {
        if (currentList.length > 0) {
          elements.push(
            <ul key={`ul-${idx}`} className="bullet-list">
              {currentList}
            </ul>
          );
          currentList = [];
        }
        
        let customClass = "";
        if (Tag.startsWith('h')) {
          customClass = "section-header";
        }
        
        elements.push(
          <Tag 
            key={`block-${idx}`} 
            className={customClass}
            dangerouslySetInnerHTML={{ __html: block.content }} 
          />
        );
      }
    });

    if (currentList.length > 0) {
      elements.push(
        <ul key="ul-end" className="bullet-list">
          {currentList}
        </ul>
      );
    }

    return elements;
  };

  // Render Page Content
  const renderPage = () => {
    // If Admin path, render Admin component
    if (currentPath === '/admin') {
      return <Admin siteData={siteData} onSave={setSiteData} />;
    }

    // Normal viewer path
    const page = pages[currentPath] || pages['/view/kienthucmo'];
    if (!page) {
      return <div className="content-section text-center">Đang tải trang hoặc trang không tồn tại...</div>;
    }

    const isHome = currentPath === '/view/kienthucmo' || currentPath === '/view/kienthucmo/trang-chủ';

    return (
      <div>
        {/* Page Banner */}
        <header className="hero-banner">
          <h1 className="hero-title">{page.title}</h1>
          <p className="hero-subtitle">
            {isHome ? "KHO HỌC LIỆU SỐ HỖ TRỢ HỌC TẬP VÀ ÔN LUYỆN MÔN LỊCH SỬ THPT" : "HỌC LIỆU SỐ LỊCH SỬ THPT - CHƯƠNG TRÌNH GDPT 2018"}
          </p>
        </header>

        {/* Section Contents */}
        {page.sections.map((section, idx) => {
          const hasText = section.textBlocks && section.textBlocks.length > 0;
          const hasEmbeds = section.iframes && section.iframes.length > 0;
          const hasImages = section.images && section.images.length > 0;

          if (!hasText && !hasEmbeds && !hasImages) return null;

          return (
            <section className="content-section animate-fade-in" key={`section-${idx}`}>
              {/* Text elements */}
              {hasText && renderSectionText(section.textBlocks)}

              {/* Images */}
              {hasImages && (
                <div className="image-grid">
                  {section.images.map((img, imgIdx) => (
                    <img 
                      key={`img-${imgIdx}`} 
                      className="grid-image"
                      src={img.src} 
                      alt={img.alt || 'Hình minh họa'} 
                    />
                  ))}
                </div>
              )}

              {/* Document and Video Embeds */}
              {hasEmbeds && section.iframes.map((iframe, ifIdx) => {
                if (iframe.embedType === 'youtube') {
                  // YouTube responsive container
                  return (
                    <div className="iframe-container" key={`embed-${ifIdx}`}>
                      <iframe 
                        title={iframe.label || "YouTube Video"}
                        src={iframe.src}
                        allowFullScreen
                      />
                    </div>
                  );
                } else if (iframe.embedType === 'drive') {
                  // Document PDF/Drive container
                  return (
                    <div key={`embed-${ifIdx}`} className="mb-4">
                      {iframe.label && (
                        <div className="flex align-center gap-2 mb-4" style={{borderLeft: '4px solid var(--accent-color)', paddingLeft: '12px'}}>
                          <FileText size={18} className="text-muted" />
                          <strong style={{fontSize: '0.95rem'}}>{iframe.label}</strong>
                        </div>
                      )}
                      <div className="pdf-container">
                        <iframe 
                          title={iframe.label || "Tài liệu đính kèm"}
                          src={iframe.src}
                          allowFullScreen
                        />
                      </div>
                    </div>
                  );
                } else {
                  // Form or other embeds
                  return (
                    <div className="pdf-container" key={`embed-${ifIdx}`}>
                      <iframe 
                        title={iframe.label || "Biểu mẫu"}
                        src={iframe.src}
                        allowFullScreen
                      />
                    </div>
                  );
                }
              })}
            </section>
          );
        })}
      </div>
    );
  };

  return (
    <div className="app-container">
      {/* Mobile Top Header */}
      <div className="top-header">
        <div className="flex align-center gap-2">
          <button className="menu-toggle" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
            {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <div className="brand-title" onClick={() => navigateTo('/view/kienthucmo')}>
            KHO HỌC LIỆU SỐ
          </div>
        </div>

        <div className="flex align-center gap-4">
          {/* Header Search Bar */}
          <div className="search-container">
            <input 
              type="text" 
              className="search-input" 
              placeholder="Tìm kiếm nội dung..."
              value={searchQuery}
              onChange={handleSearch}
            />
            <Search size={16} className="search-icon" />
          </div>

          <button 
            className="btn btn-primary flex align-center gap-2" 
            style={{padding: '6px 12px', fontSize: '0.85rem'}}
            onClick={() => navigateTo('/admin')}
          >
            <Settings size={14} />
            <span>Admin</span>
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <nav className={`sidebar ${isSidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-title-section">
          <div className="sidebar-title" onClick={() => navigateTo('/view/kienthucmo')} style={{cursor: 'pointer'}}>
            KHO HỌC LIỆU SỐ MÔN LỊCH SỬ
          </div>
          <div className="sidebar-subtitle">Học liệu chuyên sâu</div>
        </div>

        <ul className="nav-list">
          {/* Trang chủ */}
          <li className="nav-item-container">
            <a 
              className={`nav-link ${(currentPath === '/view/kienthucmo' || currentPath === '/view/kienthucmo/trang-chủ') ? 'active' : ''}`}
              onClick={() => navigateTo('/view/kienthucmo')}
            >
              <div className="flex align-center gap-2">
                <BookOpen size={16} />
                <span className="nav-link-text">Trang chủ</span>
              </div>
            </a>
          </li>

          {/* LỚP 10 */}
          <li className="nav-item-container">
            <div 
              className={`nav-link ${currentPath.includes('/lớp-10') ? 'active' : ''}`}
              onClick={() => toggleDropdown('lop10')}
            >
              <div className="flex align-center gap-2">
                <BookOpen size={16} />
                <span className="nav-link-text">LỚP 10</span>
              </div>
              <ChevronRight size={16} className={`arrow-icon ${openDropdowns.lop10 ? 'open' : ''}`} />
            </div>

            {openDropdowns.lop10 && (
              <ul className="sub-nav-list animate-slide-down">
                <li>
                  <div className="sub-nav-link text-muted" style={{fontWeight: 700, paddingLeft: 8}}>KIẾN THỨC MỚI</div>
                  <ul style={{listStyle: 'none', paddingLeft: 8}}>
                    {sortedG10.map((lesson, idx) => (
                      <li key={`g10-${idx}`}>
                        <a 
                          className={`sub-nav-link ${currentPath === lesson.path ? 'active' : ''}`}
                          onClick={() => navigateTo(lesson.path)}
                          title={lesson.title}
                        >
                          {lesson.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
                {grade10LuyenTap && (
                  <li>
                    <a 
                      className={`sub-nav-link ${currentPath === grade10LuyenTap.path ? 'active' : ''}`}
                      onClick={() => navigateTo(grade10LuyenTap.path)}
                    >
                      LUYỆN TẬP
                    </a>
                  </li>
                )}
              </ul>
            )}
          </li>

          {/* LỚP 11 */}
          <li className="nav-item-container">
            <div 
              className={`nav-link ${currentPath.includes('/lớp-11') ? 'active' : ''}`}
              onClick={() => toggleDropdown('lop11')}
            >
              <div className="flex align-center gap-2">
                <BookOpen size={16} />
                <span className="nav-link-text">LỚP 11</span>
              </div>
              <ChevronRight size={16} className={`arrow-icon ${openDropdowns.lop11 ? 'open' : ''}`} />
            </div>

            {openDropdowns.lop11 && (
              <ul className="sub-nav-list animate-slide-down">
                <li>
                  <div className="sub-nav-link text-muted" style={{fontWeight: 700, paddingLeft: 8}}>KIẾN THỨC MỚI</div>
                  <ul style={{listStyle: 'none', paddingLeft: 8}}>
                    {sortedG11.map((lesson, idx) => (
                      <li key={`g11-${idx}`}>
                        <a 
                          className={`sub-nav-link ${currentPath === lesson.path ? 'active' : ''}`}
                          onClick={() => navigateTo(lesson.path)}
                          title={lesson.title}
                        >
                          {lesson.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
                {grade11LuyenTap && (
                  <li>
                    <a 
                      className={`sub-nav-link ${currentPath === grade11LuyenTap.path ? 'active' : ''}`}
                      onClick={() => navigateTo(grade11LuyenTap.path)}
                    >
                      LUYỆN TẬP
                    </a>
                  </li>
                )}
              </ul>
            )}
          </li>

          {/* LỚP 12 */}
          <li className="nav-item-container">
            <div 
              className={`nav-link ${currentPath.includes('/lớp-12') ? 'active' : ''}`}
              onClick={() => toggleDropdown('lop12')}
            >
              <div className="flex align-center gap-2">
                <BookOpen size={16} />
                <span className="nav-link-text">LỚP 12</span>
              </div>
              <ChevronRight size={16} className={`arrow-icon ${openDropdowns.lop12 ? 'open' : ''}`} />
            </div>

            {openDropdowns.lop12 && (
              <ul className="sub-nav-list animate-slide-down">
                <li>
                  <div className="sub-nav-link text-muted" style={{fontWeight: 700, paddingLeft: 8}}>KIẾN THỨC MỚI</div>
                  <ul style={{listStyle: 'none', paddingLeft: 8}}>
                    {sortedG12.map((lesson, idx) => (
                      <li key={`g12-${idx}`}>
                        <a 
                          className={`sub-nav-link ${currentPath === lesson.path ? 'active' : ''}`}
                          onClick={() => navigateTo(lesson.path)}
                          title={lesson.title}
                        >
                          {lesson.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
                {grade12LuyenTap && (
                  <li>
                    <a 
                      className={`sub-nav-link ${currentPath === grade12LuyenTap.path ? 'active' : ''}`}
                      onClick={() => navigateTo(grade12LuyenTap.path)}
                    >
                      LUYỆN TẬP
                    </a>
                  </li>
                )}
              </ul>
            )}
          </li>

          {/* LUYỆN ĐỀ TN THPT QG */}
          {luyenDe && (
            <li className="nav-item-container">
              <a 
                className={`nav-link ${currentPath === luyenDe.path ? 'active' : ''}`}
                onClick={() => navigateTo(luyenDe.path)}
              >
                <div className="flex align-center gap-2">
                  <FileText size={16} />
                  <span className="nav-link-text">LUYỆN ĐỀ TN THPT QG</span>
                </div>
              </a>
            </li>
          )}

          {/* KHẢO SÁT */}
          {khaoSat && (
            <li className="nav-item-container">
              <a 
                className={`nav-link ${currentPath === khaoSat.path ? 'active' : ''}`}
                onClick={() => navigateTo(khaoSat.path)}
              >
                <div className="flex align-center gap-2">
                  <FileText size={16} />
                  <span className="nav-link-text">KHẢO SÁT</span>
                </div>
              </a>
            </li>
          )}
        </ul>
      </nav>

      {/* Main Content Layout */}
      <div className="main-wrapper">
        <main className="main-content">
          {/* If Search is active, render search results instead of page */}
          {searchQuery.trim() ? (
            <div className="content-section">
              <h2 className="section-header">Kết quả tìm kiếm cho: "{searchQuery}"</h2>
              <p className="text-muted mb-4">Tìm thấy {searchResults.length} kết quả phù hợp</p>
              
              {searchResults.length === 0 ? (
                <p>Không tìm thấy nội dung nào khớp với từ khóa của bạn.</p>
              ) : (
                <div style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                  {searchResults.map((res, idx) => (
                    <div 
                      key={idx} 
                      className="admin-section-item"
                      style={{cursor: 'pointer', transition: 'background-color 0.2s'}}
                      onClick={() => {
                        navigateTo(res.page.path);
                        setSearchQuery('');
                      }}
                    >
                      <div className="flex justify-between align-center">
                        <strong style={{color: 'var(--accent-color-hover)', fontSize: '1.1rem'}}>{res.page.title}</strong>
                        <div className="flex align-center gap-2 text-muted" style={{fontSize: '0.8rem'}}>
                          <span>Xem chi tiết</span>
                          <ArrowRight size={14} />
                        </div>
                      </div>
                      <p className="text-muted mt-4" style={{fontSize: '0.85rem'}} dangerouslySetInnerHTML={{ __html: res.snippet }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            renderPage()
          )}
        </main>
      </div>
    </div>
  );
}
