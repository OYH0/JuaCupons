import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Settings as SettingsIcon, Send, AlertTriangle, ShieldAlert } from 'lucide-react'

export function Settings() {
  const [activeTab, setActiveTab] = useState<'system'|'broadcast'>('system')
  
  // System State
  const [maintenance, setMaintenance] = useState(false)
  const [categories, setCategories] = useState<string[]>([])
  const [catInput, setCatInput] = useState('')
  const [savingSys, setSavingSys] = useState(false)

  // Broadcast State
  const [bcTitle, setBcTitle] = useState('')
  const [bcMsg, setBcMsg] = useState('')
  const [savingBc, setSavingBc] = useState(false)
  const [broadcasts, setBroadcasts] = useState<any[]>([])

  useEffect(() => {
    loadSettings()
    loadBroadcasts()
  }, [])

  const loadSettings = async () => {
    const { data } = await supabase.from('global_settings').select('*')
    if (data) {
      data.forEach(item => {
        if (item.key === 'maintenance_mode') setMaintenance(item.value === 'true')
        if (item.key === 'store_categories') setCategories(item.value || [])
      })
    }
  }

  const loadBroadcasts = async () => {
    const { data } = await supabase.from('push_broadcasts').select('*').order('created_at', { ascending: false }).limit(20)
    if (data) setBroadcasts(data)
  }

  const saveMaintenance = async (val: boolean) => {
    setMaintenance(val)
    await supabase.from('global_settings').upsert({ key: 'maintenance_mode', value: val ? 'true' : 'false' })
  }

  const saveCategory = async () => {
    if(!catInput.trim()) return
    const newCats = [...categories, catInput.trim()]
    setCategories(newCats)
    setCatInput('')
    await supabase.from('global_settings').upsert({ key: 'store_categories', value: newCats })
  }

  const removeCategory = async (cat: string) => {
    const newCats = categories.filter(c => c !== cat)
    setCategories(newCats)
    await supabase.from('global_settings').upsert({ key: 'store_categories', value: newCats })
  }

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!bcTitle || !bcMsg) return
    setSavingBc(true)
    
    // Expires in 7 days default
    const expires = new Date()
    expires.setDate(expires.getDate() + 7)

    const { error } = await supabase.from('push_broadcasts').insert({
      title: bcTitle,
      message: bcMsg,
      expires_at: expires.toISOString()
    })

    if (!error) {
      setBcTitle('')
      setBcMsg('')
      loadBroadcasts()
      alert("Aviso disparado com sucesso para a rede!")
    } else {
      alert("Erro ao disparar: " + error.message)
    }
    setSavingBc(false)
  }

  const deactivateBroadcast = async (id: string) => {
    await supabase.from('push_broadcasts').update({ is_active: false }).eq('id', id)
    loadBroadcasts()
  }

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 32 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <SettingsIcon color="#0d9488" />
          Configurações & Comunicação
        </h1>
        <p className="page-subtitle">Gerencie o comportamento do App mobile e avise seus usuários.</p>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 24, borderBottom: '1px solid #e2e8f0', paddingBottom: 16 }}>
        <button 
          onClick={() => setActiveTab('system')}
          style={{ background: activeTab==='system' ? '#0f172a' : 'transparent', color: activeTab==='system' ? 'white' : '#64748b', padding: '8px 20px', borderRadius: 20, fontWeight: 600, border: 'none', cursor: 'pointer'}}
        >
          Sistema & Variáveis
        </button>
        <button 
          onClick={() => setActiveTab('broadcast')}
          style={{ background: activeTab==='broadcast' ? '#0f172a' : 'transparent', color: activeTab==='broadcast' ? 'white' : '#64748b', padding: '8px 20px', borderRadius: 20, fontWeight: 600, border: 'none', cursor: 'pointer' }}
        >
          Mural de Avisos (Broadcast)
        </button>
      </div>

      {activeTab === 'system' && (
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          
          <div className="glass-panel" style={{ padding: 32 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
              <ShieldAlert color="#ef4444" size={20} /> Modo Manutenção
            </h3>
            <p style={{ color: '#64748b', marginBottom: 24, fontSize: 14 }}>
              Ao ativar, o aplicativo JuaCupons das lojas e clientes passará a exibir uma tela de "Manutenção Temporária" ignorando a navegação padrão.
            </p>
            <label style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: maintenance ? '#fef2f2' : '#f8fafc', padding: '16px', borderRadius: 12, border: `1px solid ${maintenance ? '#fca5a5' : '#e2e8f0'}` }}>
              <input type="checkbox" checked={maintenance} onChange={e => saveMaintenance(e.target.checked)} style={{ transform: 'scale(1.5)' }} />
              <span style={{ fontWeight: 600, color: maintenance ? '#b91c1c' : '#334155' }}>
                {maintenance ? 'Manutenção Ativada (App Bloqueado)' : 'Sistema Operando Normalmente'}
              </span>
            </label>
          </div>

          <div className="glass-panel" style={{ padding: 32 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Categorias Oficiais</h3>
            <p style={{ color: '#64748b', marginBottom: 20, fontSize: 14 }}>
              Defina quais categorias estão disponíveis para os lojistas se credenciarem.
            </p>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              <input 
                type="text" 
                value={catInput} onChange={e=>setCatInput(e.target.value)} 
                placeholder="Nova Categoria..."
                style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #cbd5e1' }}
              />
              <button 
                onClick={saveCategory}
                style={{ background: '#0d9488', color: 'white', border: 'none', padding: '0 16px', borderRadius: 8, fontWeight: 600, cursor: 'pointer' }}
              >Adicionar</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {categories.map(c => (
                <div key={c} style={{ background: '#f1f5f9', padding: '6px 12px', borderRadius: 20, display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, fontWeight: 500 }}>
                  {c}
                  <button onClick={() => removeCategory(c)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', fontSize: 16 }}>&times;</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'broadcast' && (
        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'minmax(300px, 1fr) minmax(300px, 1fr)' }}>
          <div className="glass-panel" style={{ padding: 32 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
              <Send color="#3b82f6" size={20} /> Disparar Novo Aviso
            </h3>
            <p style={{ color: '#64748b', marginBottom: 24, fontSize: 14 }}>Aviso global será visto por quem abrir o App.</p>
            
            <form onSubmit={handleBroadcast} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Título do Aviso</label>
                <input 
                  type="text" required value={bcTitle} onChange={e=>setBcTitle(e.target.value)}
                  style={{ width: '100%', padding: 12, borderRadius: 8, border: '1px solid #cbd5e1' }}
                  placeholder="Ex: Atualização Importante!"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Mensagem</label>
                <textarea 
                  required value={bcMsg} onChange={e=>setBcMsg(e.target.value)}
                  style={{ width: '100%', padding: 12, borderRadius: 8, border: '1px solid #cbd5e1', minHeight: 100, resize: 'vertical' }}
                  placeholder="Escreva os detalhes..."
                />
              </div>
              <button 
                type="submit" disabled={savingBc}
                style={{ background: '#3b82f6', color: 'white', padding: 14, borderRadius: 8, fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                {savingBc ? 'Disparando...' : 'Transmitir Mensagem'}
              </button>
            </form>
          </div>

          <div className="glass-panel" style={{ padding: 32 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24 }}>Avisos Ativos & Histórico</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {broadcasts.length === 0 ? (
                <p style={{ color: '#94a3b8' }}>Nenhum aviso transmitido ainda.</p>
              ) : broadcasts.map(bc => (
                <div key={bc.id} style={{ border: '1px solid #e2e8f0', padding: 16, borderRadius: 12, opacity: bc.is_active ? 1 : 0.6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ fontWeight: 700 }}>{bc.title}</div>
                    {bc.is_active && (
                      <button onClick={() => deactivateBroadcast(bc.id)} style={{ background: '#fef2f2', color: '#ef4444', border: 'none', padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                        Desativar
                      </button>
                    )}
                  </div>
                  <p style={{ fontSize: 14, color: '#475569', marginBottom: 12, whiteSpace: 'pre-wrap' }}>{bc.message}</p>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>
                    {bc.is_active ? '✅ Ativo (Vence em 7 dias)' : '❌ Desativado'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
