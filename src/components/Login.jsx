import React, { useState } from 'react';

const Login = ({ onLogin, users }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      onLogin(user);
    } else {
      setError(true);
      setTimeout(() => setError(false), 3000);
    }
  };

  return (
    <div id="login-screen" className="login-screen">
      <div className="login-bg">
        <div className="login-orb orb1"></div>
        <div className="login-orb orb2"></div>
        <div className="login-orb orb3"></div>
      </div>
      <div className="login-card">
        <div className="login-logo">
          <div className="logo-icon">📺</div>
          <h1>JAVENTUS TV</h1>
          <p>Sua TV ao vivo, onde quiser</p>
        </div>
        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <span className="input-icon">👤</span>
            <input 
              type="text" 
              placeholder="Usuário" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)} 
              required 
              autoComplete="username"
            />
          </div>
          <div className="input-group">
            <span className="input-icon">🔑</span>
            <input 
              type="password" 
              placeholder="Senha" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              autoComplete="current-password"
            />
          </div>
          {error && <div className="login-error">Usuário ou senha incorretos!</div>}
          <button type="submit" className="btn-login">
            <span>Entrar</span>
            <span className="btn-arrow">→</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
