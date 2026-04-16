import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Users, Store, Tag, Ticket, Activity, Clock } from 'lucide-react'

type Metrics = {
  total_users: number;
  total_stores: number;
  active_coupons: number;
  total_redemptions: number;
}

export function Dashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [logs, setLogs] = useState<any[]>([])

  useEffect(() => {
    loadMetrics()
    loadLogs()
  }, [])

  const loadLogs = async () => {
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10)
    
    if (data) setLogs(data)
  }

  const loadMetrics = async () => {
    try {
      const { data, error } = await supabase.rpc('get_admin_metrics')
      if (error) throw error
      setMetrics(data)
    } catch (error: any) {
      console.error("Erro ao carregar métricas", error.message)
    } finally {
      setLoading(false)
    }
  }

  const cards = [
    { title: 'Usuários Cadastrados', value: metrics?.total_users || 0, icon: <Users size={24} color="#3b82f6" />, bg: '#eff6ff' },
    { title: 'Lojas na Plataforma', value: metrics?.total_stores || 0, icon: <Store size={24} color="#8b5cf6" />, bg: '#f5f3ff' },
    { title: 'Ofertas Ativas', value: metrics?.active_coupons || 0, icon: <Tag size={24} color="#f59e0b" />, bg: '#fffbeb' },
    { title: 'Cupons Resgatados', value: metrics?.total_redemptions || 0, icon: <Ticket size={24} color="#10b981" />, bg: '#ecfdf5' },
  ]

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 32 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Activity color="#0d9488" />
          Visão Geral Ativa
        </h1>
        <p className="page-subtitle">Acompanhe as métricas de crescimento e desempenho do seu app em tempo real.</p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Carregando dados precisos...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
          {cards.map((cb, idx) => (
            <div key={idx} className="glass-panel" style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ background: cb.bg, padding: 16, borderRadius: 16 }}>
                {cb.icon}
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>{cb.title}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#0f172a' }}>{cb.value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Box de Novidades / Auditoria */}
      <div className="glass-panel" style={{ marginTop: 40, padding: 32 }}>
        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Atividade Recente (Audit Logs)</h3>
        {logs.length === 0 ? (
          <div style={{ padding: 24, background: '#f8fafc', borderRadius: 12, border: '1px dashed #cbd5e1', textAlign: 'center', color: '#94a3b8' }}>
            Nenhum registro encontrado ainda.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {logs.map(log => (
              <div key={log.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, paddingBottom: 16, borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ background: '#f8fafc', padding: 10, borderRadius: 12, color: '#64748b' }}>
                  <Clock size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 14, color: '#0f172a', fontWeight: 500, marginBottom: 4 }}>
                    {log.message}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>
                    {new Date(log.created_at).toLocaleString('pt-BR')} • {log.action_type}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
