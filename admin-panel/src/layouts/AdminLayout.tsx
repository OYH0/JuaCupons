import { Outlet, NavLink } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ShieldCheck, Store, Users, LayoutDashboard, LogOut, Tag, Settings as SettingsIcon } from 'lucide-react'

export function AdminLayout() {
  const handleLogout = () => {
    supabase.auth.signOut()
  }

  return (
    <div className="main-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo gradient-text" style={{ marginBottom: 40 }}>
          <ShieldCheck size={28} color="#0d9488" />
          Master Panel
        </div>

        <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
            <LayoutDashboard size={20} /> Visão Geral
          </NavLink>
          
          <NavLink to="/stores" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Store size={20} /> Lojas & Credenciamento
          </NavLink>

          <NavLink to="/coupons" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Tag size={20} /> Ofertas (Cupons)
          </NavLink>
          
          <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Users size={20} /> Gestão de Usuários
          </NavLink>

          <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <SettingsIcon size={20} /> Configurações & Avisos
          </NavLink>
        </nav>

        <button 
          className="nav-link" 
          style={{ background: 'transparent', border: 'none', width: '100%', textAlign: 'left', color: '#ef4444' }}
          onClick={handleLogout}
        >
          <LogOut size={20} /> Sair
        </button>
      </aside>

      {/* Main Content */}
      <main className="content-area" style={{ overflowY: 'auto' }}>
        <Outlet />
      </main>
    </div>
  )
}
