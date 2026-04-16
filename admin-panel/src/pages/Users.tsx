import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Users as UsersIcon, Search, AlertCircle, CheckCircle2 } from 'lucide-react'

export function Users() {
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('nome', { ascending: true })
      .limit(100)
    
    if (error) {
      alert("Erro ao carregar usuários: " + error.message)
    } else if (data) {
      setUsers(data)
    }
    setLoading(false)
  }

  const handleRoleChange = async (userId: string, newRole: string) => {
    const confirmation = window.confirm(`Certeza que deseja alterar a permissão deste usuário para "${newRole}"?`)
    if (!confirmation) return

    const { error } = await supabase
      .from('profiles')
      .update({ tipo_usuario: newRole })
      .eq('id', userId)

    if (error) {
      alert("Falha: " + error.message)
    } else {
      setUsers(users.map(u => u.id === userId ? { ...u, tipo_usuario: newRole } : u))
    }
  }

  const filteredUsers = users.filter(user => {
    const s = search.toLowerCase()
    return user.nome?.toLowerCase().includes(s) || 
           user.cpf?.includes(s)
  })

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <UsersIcon color="#3b82f6" /> Controle de Contas
          </h1>
          <p className="page-subtitle">Liste, edite permissões e gerencie o acesso de usuários.</p>
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={20} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 12 }} />
          <input 
            type="text" 
            placeholder="Buscar por nome ou CPF..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '12px 16px 12px 42px', borderRadius: 12, border: '1px solid #e2e8f0', minWidth: 300, background: 'white' }}
          />
        </div>
      </div>

      <div className="glass-panel" style={{ padding: 16, marginBottom: 24, display: 'flex', gap: 12, alignItems: 'center', background: '#eff6ff', 
borderColor: '#bfdbfe' }}>
        <AlertCircle color="#3b82f6" />
        <p style={{ margin: 0, color: '#1e3a8a', fontSize: 14 }}>
          Cuidado ao conceder permissões "admin". Eles terão controle total sobre lojas e outras ferramentas do painel.
        </p>
      </div>

      <table className="data-table glass-panel">
        <thead>
          <tr>
            <th>Nome</th>
            <th>ID / Identificação</th>
            <th>Pontos Master</th>
            <th>Cargo de Acesso</th>
            <th>Ações Rápidas</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={5} style={{ textAlign: 'center' }}>Sincronizando banco de dados...</td></tr>
          ) : filteredUsers.length === 0 ? (
            <tr><td colSpan={5} style={{ textAlign: 'center' }}>Nenhum perfil correspode à busca.</td></tr>
          ) : filteredUsers.map(user => (
            <tr key={user.id}>
              <td style={{ fontWeight: 600 }}>{user.nome || 'Usuário Não Configurado'}</td>
              <td>
                <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b' }}>UUID: {user.id.substring(0,8)}</div>
                {user.cpf && <div style={{ fontSize: 12 }}>CPF: {user.cpf}</div>}
              </td>
              <td>{user.pontos_masters || 0} pts</td>
              <td>
                <span className={`badge ${user.tipo_usuario}`}>
                  {user.tipo_usuario?.toUpperCase()}
                </span>
              </td>
              <td>
                <select 
                  value={user.tipo_usuario} 
                  onChange={(e) => handleRoleChange(user.id, e.target.value)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    fontWeight: 600,
                    color: '#334155'
                  }}
                >
                  <option value="cliente">CL: Cliente</option>
                  <option value="lojista">LO: Lojista</option>
                  <option value="admin">AD: Administrador</option>
                  <option value="master" disabled>MA: Sys Master</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
