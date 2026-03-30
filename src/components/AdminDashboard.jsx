import React, { useState } from 'react';

const AdminDashboard = ({ users, onAddUser, onDeleteUser, onUpdateUser, onBack }) => {
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newUsername || !newPassword) return;
    
    onAddUser({
      username: newUsername,
      password: newPassword,
      role: isAdmin ? 'admin' : 'user'
    });
    
    setNewUsername('');
    setNewPassword('');
    setIsAdmin(false);
  };

  const handleEditPassword = (username) => {
    const newPass = window.prompt(`Digite a nova senha para ${username}:`);
    if (newPass && newPass.trim().length > 0) {
      onUpdateUser(username, { password: newPass.trim() });
      alert('Senha alterada com sucesso!');
    }
  };

  return (
    <div className="admin-dashboard" style={{ padding: '24px', maxWidth: '900px', margin: '0 auto', height: '100%', overflowY: 'auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '28px', color: 'var(--accent)' }}>Painel Administrativo</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Gerencie os usuários do JAVENTUS TV</p>
        </div>
        <button className="btn-icon" onClick={onBack} title="Voltar ao Player">🏠 Voltar</button>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '24px' }}>
        
        {/* LISTA DE USUÁRIOS */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius)', padding: '20px', border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: '18px', marginBottom: '16px' }}>Usuários Cadastrados</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '13px' }}>
                <th style={{ padding: '12px 8px' }}>Usuário</th>
                <th style={{ padding: '12px 8px' }}>Nível</th>
                <th style={{ padding: '12px 8px' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <td style={{ padding: '12px 8px' }}>
                    <div style={{ fontWeight: '600' }}>{u.username}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Senha: ••••••••</div>
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    <span style={{ 
                      fontSize: '11px', 
                      padding: '2px 8px', 
                      borderRadius: '10px',
                      background: u.role === 'admin' ? 'rgba(108,99,255,0.15)' : 'rgba(255,255,255,0.05)',
                      color: u.role === 'admin' ? 'var(--accent)' : 'var(--text-secondary)',
                      border: `1px solid ${u.role === 'admin' ? 'var(--accent)' : 'var(--border)'}`
                    }}>
                      {u.role === 'admin' ? 'Administrador' : 'Usuário'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => handleEditPassword(u.username)}
                      style={{ background: 'none', border: 'none', color: '#f0c040', cursor: 'pointer', fontSize: '18px' }}
                      title="Alterar Senha"
                    >🔑</button>
                    {u.username !== 'admin' && (
                       <button 
                        onClick={() => onDeleteUser(u.username)}
                        style={{ background: 'none', border: 'none', color: '#ff6666', cursor: 'pointer', fontSize: '18px' }}
                        title="Excluir Usuário"
                       >🗑️</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* FORMULÁRIO DE CADASTRO */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--radius)', padding: '20px', border: '1px solid var(--border)', height: 'fit-content' }}>
          <h2 style={{ fontSize: '18px', marginBottom: '16px' }}>Novo Usuário</h2>
          <form onSubmit={handleAdd} className="login-form">
            <div className="input-group">
              <span className="input-icon">👤</span>
              <input 
                type="text" 
                placeholder="Login" 
                value={newUsername} 
                onChange={e => setNewUsername(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <span className="input-icon">🔑</span>
              <input 
                type="password" 
                placeholder="Senha" 
                value={newPassword} 
                onChange={e => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '8px 0', fontSize: '13px' }}>
              <input 
                type="checkbox" 
                id="is-admin" 
                checked={isAdmin} 
                onChange={e => setIsAdmin(e.target.checked)} 
              />
              <label htmlFor="is-admin">Dar privilégios de Admin</label>
            </div>
            <button type="submit" className="btn-login" style={{ width: '100%' }}>
              <span>Cadastrar</span>
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};

export default AdminDashboard;
