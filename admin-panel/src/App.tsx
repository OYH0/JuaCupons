import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'

// Layouts and Pages
import { AdminLayout } from './layouts/AdminLayout'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { Stores } from './pages/Stores'
import { Users } from './pages/Users'
import { Coupons } from './pages/Coupons'
import { Settings } from './pages/Settings'

// CSS Global
import './index.css'
import './App.css'

export default function App() {
  const [session, setSession] = useState<any>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      checkAdminStatus(session?.user?.id)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      checkAdminStatus(session?.user?.id)
    })

    return () => subscription.unsubscribe()
  }, [])

  const checkAdminStatus = async (userId: string | undefined) => {
    setLoading(true)
    if (!userId) {
      setIsAdmin(false)
      setLoading(false)
      return
    }
    const { data } = await supabase.from('profiles').select('tipo_usuario').eq('id', userId).single()
    if (data?.tipo_usuario === 'admin' || data?.tipo_usuario === 'master') {
      setIsAdmin(true)
    } else {
      setIsAdmin(false)
      // Se não for admin, chutar o usuário
      supabase.auth.signOut()
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f8fafc' }}>
        <h2 style={{ color: '#0d9488' }}>Carregando Painel...</h2>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Rota pública de acessibilidade */}
        <Route 
          path="/login" 
          element={!session || !isAdmin ? <Login /> : <Navigate to="/" replace />} 
        />

        {/* Grupo de rotas fechadas */}
        <Route 
          path="/" 
          element={session && isAdmin ? <AdminLayout /> : <Navigate to="/login" replace />}
        >
          <Route index element={<Dashboard />} />
          <Route path="stores" element={<Stores />} />
          <Route path="users" element={<Users />} />
          <Route path="coupons" element={<Coupons />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        
        {/* Fallback 404 handler for dashboard routing defaults */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
