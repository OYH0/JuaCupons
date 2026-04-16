import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { ShieldCheck } from 'lucide-react'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginLoading(true)
    setErrorMsg('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErrorMsg(error.message)
    // Se não houver erro, a transição de rota será capturada no componente principal App
    setLoginLoading(false)
  }

  return (
    <div className="login-wrap">
      <div className="login-card glass-panel">
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <div style={{ padding: 16, background: '#f0fdfa', borderRadius: '50%' }}>
              <ShieldCheck size={48} color="#0d9488" />
            </div>
          </div>
          <h1 className="page-title">JuaCupons Admin</h1>
          <p className="page-subtitle">Acesso restrito para administradores</p>
        </div>
        
        <form onSubmit={handleLogin}>
          <input 
            type="email" 
            className="login-input" 
            placeholder="E-mail Administrativo" 
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
          <input 
            type="password" 
            className="login-input" 
            placeholder="Senha" 
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
          {errorMsg && <p style={{ color: '#ef4444', fontSize: 13, marginBottom: 16 }}>{errorMsg}</p>}
          
          <button type="submit" className="login-btn" disabled={loginLoading}>
            {loginLoading ? 'Conectando...' : 'Entrar no Sistema'}
          </button>
        </form>
      </div>
    </div>
  )
}
