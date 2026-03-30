import React, { useMemo } from 'react';

const Sidebar = ({ 
  channels, 
  onSelectChannel, 
  currentCat, 
  setCurrentCat, 
  searchQuery, 
  setSearchQuery, 
  showOnlyActive, 
  setShowOnlyActive, 
  checkProgress,
  collapsed,
  slots
}) => {
  const categories = useMemo(() => {
    const cats = ['all', ...new Set(channels.map(c => c.group))].filter(Boolean);
    return cats;
  }, [channels]);

  const filteredChannels = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return channels.filter(ch => {
      const catOk = currentCat === 'all' || ch.group === currentCat;
      const srchOk = !query || ch.name.toLowerCase().includes(query) || ch.group.toLowerCase().includes(query);
      const activeOk = !showOnlyActive || ch.status === 'ok';
      return catOk && srchOk && activeOk;
    });
  }, [channels, currentCat, searchQuery, showOnlyActive]);

  const activeCount = useMemo(() => channels.filter(c => c.status === 'ok').length, [channels]);

  if (collapsed) return <aside className="sidebar collapsed"></aside>;

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">Canais</span>
        <span className="sidebar-count">{filteredChannels.length}</span>
      </div>

      {/* Progress Bar */}
      {checkProgress.done < checkProgress.total && (
        <div className="check-progress-wrap">
          <div className="check-progress-header">
            <span style={{ fontSize: '11px', color: '#888' }}>Verificando...</span>
            <span style={{ fontSize: '11px', color: '#6c63ff', fontWeight: 'bold' }}>{checkProgress.done}/{checkProgress.total}</span>
          </div>
          <div className="check-progress-bar-bg">
            <div 
              className="check-progress-bar-fill" 
              style={{ width: `${(checkProgress.done / checkProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Active Toggle */}
      <div className="active-toggle-wrap">
        <div 
          className={`toggle-switch ${showOnlyActive ? 'active' : ''}`} 
          onClick={() => setShowOnlyActive(!showOnlyActive)}
        >
          <div className="toggle-knob" />
        </div>
        <span style={{ fontSize: '12px', color: '#888' }}>Apenas ativos</span>
        <span style={{ marginLeft: 'auto', fontSize: '10px', color: '#43e97b' }}>{activeCount} ativos</span>
      </div>

      {/* Search handled in App topbar, but we can put category filter here */}
      <div className="category-filter">
        {categories.map(cat => (
          <button 
            key={cat}
            className={`cat-btn ${currentCat === cat ? 'active' : ''}`}
            onClick={() => setCurrentCat(cat)}
          >
            {cat === 'all' ? 'Todos' : cat.replace(/CANAIS \| |Canais \| /i, '')}
          </button>
        ))}
      </div>

      <div className="channel-list">
        {filteredChannels.length === 0 ? (
          <div className="loading-spinner">
            <p style={{ color: '#557' }}>Nenhum canal encontrado</p>
          </div>
        ) : (
          filteredChannels.map(ch => {
            const inSlot = slots.some(s => s?.url === ch.url);
            return (
              <div 
                key={ch.url} 
                className={`channel-item ${inSlot ? 'in-mosaic' : ''}`}
                onClick={() => onSelectChannel(ch)}
                title={ch.name}
                style={{ opacity: ch.status === 'fail' ? 0.45 : 1 }}
              >
                {ch.logo ? (
                  <img 
                    className="channel-logo" 
                    src={ch.logo} 
                    alt="" 
                    onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                  />
                ) : null}
                <div className="channel-logo-fallback" style={{ display: ch.logo ? 'none' : 'flex' }}>
                  {ch.name.charAt(0)}
                </div>
                
                <div className="channel-info">
                  <div className="channel-name">{ch.name}</div>
                  <div className="channel-group">{ch.group}</div>
                </div>

                <div className={`status-dot ${ch.status}`} />
                {inSlot && <div className="channel-badge" />}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
