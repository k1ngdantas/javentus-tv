import React, { useState, useEffect, useCallback } from 'react';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import VideoPlayer from './components/VideoPlayer';
import AdminDashboard from './components/AdminDashboard';
import { useChannels } from './hooks/useChannels';
import { supabase, isSupabaseConfigured } from './lib/supabase';

// Usuários padrão (Fallback se o Supabase não estiver configurado)
const INITIAL_USERS = [
  { username: 'admin', password: '1234', role: 'admin' },
  { username: 'user',  password: 'tv2026', role: 'user' }
];

function App() {
  const [user, setUser] = useState(null); 
  const [view, setView] = useState('player'); 
  const { channels, loading, error, checkProgress } = useChannels();
  
  // Gestão de Usuários (Supabase com Fallback Local)
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('javentus_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });
  const [usersLoading, setUsersLoading] = useState(isSupabaseConfigured);

  // Carregar usuários do Banco de Dados (Apenas se configurado)
  const fetchUsers = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setUsersLoading(false);
      return;
    }

    setUsersLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*');
    
    if (error) {
      console.error('Erro ao buscar perfis:', error.message);
    } else if (data && data.length > 0) {
      setUsers(data);
      localStorage.setItem('javentus_users', JSON.stringify(data));
    }
    setUsersLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Admin Actions (Persistidas no Supabase com Fallback Local)
  const handleAddUser = async (newUser) => {
    if (users.find(u => u.username === newUser.username)) {
      alert('Usuário já existe!');
      return;
    }

    if (!isSupabaseConfigured) {
      const updated = [...users, newUser];
      setUsers(updated);
      localStorage.setItem('javentus_users', JSON.stringify(updated));
      alert('Usuário cadastrado localmente!');
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .insert([newUser])
      .select();

    if (error) {
       alert('Erro ao cadastrar no Supabase: ' + error.message);
    } else {
       setUsers([...users, data[0]]);
       alert('Usuário cadastrado no Supabase!');
    }
  };

  const handleDeleteUser = async (username) => {
    if (username === 'admin') return;
    if (window.confirm(`Deseja excluir o usuário ${username}?`)) {
      if (!isSupabaseConfigured) {
        const updated = users.filter(u => u.username !== username);
        setUsers(updated);
        localStorage.setItem('javentus_users', JSON.stringify(updated));
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('username', username);

      if (error) {
        alert('Erro ao excluir: ' + error.message);
      } else {
        setUsers(users.filter(u => u.username !== username));
      }
    }
  };

  const handleUpdateUser = async (username, newData) => {
    if (!isSupabaseConfigured) {
      const updated = users.map(u => u.username === username ? { ...u, ...newData } : u);
      setUsers(updated);
      localStorage.setItem('javentus_users', JSON.stringify(updated));
      if (user?.username === username) setUser(prev => ({ ...prev, ...newData }));
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update(newData)
      .eq('username', username);

    if (error) {
      alert('Erro ao atualizar: ' + error.message);
    } else {
      setUsers(users.map(u => u.username === username ? { ...u, ...newData } : u));
      if (user?.username === username) {
        setUser(prev => ({ ...prev, ...newData }));
      }
    }
  };

  // UI State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mosaicCount, setMosaicCount] = useState(1);
  const [activeSlot, setActiveSlot] = useState(0);
  const [slots, setSlots] = useState(Array(6).fill(null));
  
  // Filter state
  const [currentCat, setCurrentCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyActive, setShowOnlyActive] = useState(false);

  // Handle slot selection
  const handleSelectChannel = (channel) => {
    const newSlots = [...slots];
    newSlots[activeSlot] = channel;
    setSlots(newSlots);
    
    if (mosaicCount > 1) {
      setActiveSlot((activeSlot + 1) % mosaicCount);
    }
  };

  const handleClearSlot = (idx) => {
    const newSlots = [...slots];
    newSlots[idx] = null;
    setSlots(newSlots);
  };

  const handleLogout = () => {
    if (window.confirm('Deseja sair?')) {
      setUser(null);
      setSlots(Array(6).fill(null));
      setView('player');
    }
  };

  if (usersLoading && !user) {
    return (
      <div className="login-screen">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Conectando ao JAVENTUS TV...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={setUser} users={users} />;
  }

  // Visualização do Painel Administrador
  if (view === 'admin' && user.role === 'admin') {
    return (
      <AdminDashboard 
        users={users} 
        onAddUser={handleAddUser} 
        onDeleteUser={handleDeleteUser}
        onUpdateUser={handleUpdateUser}
        onBack={() => setView('player')}
      />
    );
  }

  const hasAnyChannel = slots.some(s => s !== null);

  return (
    <div className="app">
      {/* TOPBAR */}
      <header className="topbar">
        <div className="topbar-left">
          <button 
            className="btn-icon" 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Abrir/Fechar Menu"
          >☰</button>
          <div className="logo-small">📺 JAVENTUS TV</div>
        </div>
        
        <div className="topbar-center">
          <div className="search-box">
            <span>🔍</span>
            <input 
              type="text" 
              placeholder="Buscar canal..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                className="clear-search" 
                onClick={() => setSearchQuery('')}
              >✕</button>
            )}
          </div>
        </div>

        <div className="topbar-right">
          {user.role === 'admin' && (
            <button 
              className="btn-icon" 
              onClick={() => setView('admin')}
              title="Painel Administrativo"
              style={{ marginRight: '8px', background: 'rgba(108,99,255,0.1)', borderColor: 'var(--accent)' }}
            >⚙️ Admin</button>
          )}
          <div className="mosaic-controls">
            <span className="mosaic-label">Mosaico:</span>
            {[1, 2, 4, 6].map(num => (
              <button 
                key={num}
                className={`btn-mosaic ${mosaicCount === num ? 'active' : ''}`}
                onClick={() => {
                  setMosaicCount(num);
                  if (activeSlot >= num) setActiveSlot(0);
                }}
              >
                {num === 1 ? '⬛' : num === 2 ? '⊞²' : num === 4 ? '⊞⁴' : '⊞⁶'}
              </button>
            ))}
          </div>
          <button className="btn-logout" onClick={handleLogout}>⏻ Sair</button>
        </div>
      </header>

      <div className="main-layout">
        <Sidebar 
          channels={channels}
          onSelectChannel={handleSelectChannel}
          currentCat={currentCat}
          setCurrentCat={setCurrentCat}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          showOnlyActive={showOnlyActive}
          setShowOnlyActive={setShowOnlyActive}
          checkProgress={checkProgress}
          collapsed={!sidebarOpen}
          slots={slots}
        />

        <main className="player-area">
          <div className={`mosaic-grid count-${mosaicCount}`} style={{ display: hasAnyChannel ? 'grid' : 'none' }}>
            {Array.from({ length: mosaicCount }).map((_, i) => (
              <VideoPlayer 
                key={i}
                slotIndex={i}
                channel={slots[i]}
                isActive={activeSlot === i}
                onClear={handleClearSlot}
                onSelectSlot={setActiveSlot}
                mosaicCount={mosaicCount}
              />
            ))}
          </div>

          {!hasAnyChannel && (
            <div className="no-channel-msg">
              <div className="no-channel-icon">📡</div>
              <h2>Nenhum canal selecionado</h2>
              <p>Selecione um canal na lista ao lado para começar a assistir.</p>
              <p className="tip">💡 Use o mosaico para assistir até <strong>6 canais</strong> simultaneamente!</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
