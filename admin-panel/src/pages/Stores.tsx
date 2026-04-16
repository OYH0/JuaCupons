import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Search, ShieldCheck, XCircle, CheckCircle, Eye, X } from 'lucide-react'

export function Stores() {
  const [stores, setStores] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedStore, setSelectedStore] = useState<any>(null)

  useEffect(() => {
    loadStores()
  }, [])

  const loadStores = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('stores')
      .select('*, profiles!stores_id_lojista_fkey(nome)')
      .limit(100)
      .order('id', { ascending: false })
    
    if (error) {
      alert("Erro ao buscar lojas: " + error.message)
    } else if (data) {
      setStores(data)
    }
    setLoading(false)
  }

  const handleStatusUpdate = async (storeId: string, status: string) => {
    const { error } = await supabase
      .from('stores')
      .update({ status_verificacao: status })
      .eq('id', storeId)
      
    if (!error) {
      setStores(stores.map(s => s.id === storeId ? { ...s, status_verificacao: status } : s))
      setSelectedStore(null)
    } else {
      alert("Erro ao atualizar: " + error.message)
    }
  }

  const filteredStores = stores.filter(store => {
    const s = search.toLowerCase()
    return store.nome?.toLowerCase().includes(s) || 
           store.cnpj?.toLowerCase().includes(s)
  })

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ShieldCheck color="#0d9488" /> Credenciamento de Lojas
          </h1>
          <p className="page-subtitle">Analise documentos e gerencie o catálogo de parcerias.</p>
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={20} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 12 }} />
          <input 
            type="text" 
            placeholder="Buscar loja ou CNPJ..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '12px 16px 12px 42px', borderRadius: 12, border: '1px solid #e2e8f0', minWidth: 300, background: 'white' }}
          />
        </div>
      </div>

      <table className="data-table glass-panel">
        <thead>
          <tr>
            <th>Loja / ID</th>
            <th>Proprietário</th>
            <th>CNPJ</th>
            <th>Status</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={5} style={{ textAlign: 'center' }}>Carregando dados...</td></tr>
          ) : filteredStores.length === 0 ? (
            <tr><td colSpan={5} style={{ textAlign: 'center' }}>Nenhuma loja encontrada para esta busca.</td></tr>
          ) : filteredStores.map(store => (
            <tr key={store.id}>
              <td>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>{store.nome}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>ID: {store.id.substring(0,8)}...</div>
              </td>
              <td>{store.profiles?.nome}</td>
              <td style={{ fontFamily: 'monospace' }}>{store.cnpj || 'Não informado'}</td>
              <td>
                <span className={`badge ${store.status_verificacao}`}>
                  {store.status_verificacao?.replace('_', ' ').toUpperCase()}
                </span>
              </td>
              <td>
                <button 
                  onClick={() => setSelectedStore(store)}
                  style={{ background: '#f0fdfa', border: '1px solid #ccfbf1', padding: '8px 12px', borderRadius: 8, color: '#0d9488', cursor: 'pointer', display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600 }}
                >
                  <Eye size={16} /> Analisar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Modal / Dialog de Aprovação */}
      {selectedStore && (
        <div className="modal-overlay" onClick={() => setSelectedStore(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="page-title" style={{ fontSize: 24, marginBottom: 0 }}>Análise de Empresa</h2>
              <button className="modal-close" onClick={() => setSelectedStore(null)}><X size={24} /></button>
            </div>

            <div className="detail-grid">
              <div className="detail-field">
                <div className="detail-label">Store Name</div>
                <div className="detail-value">{selectedStore.nome}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Categoria</div>
                <div className="detail-value">{selectedStore.categoria || 'N/A'}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Representante Legal</div>
                <div className="detail-value">{selectedStore.profiles?.nome}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">CNPJ</div>
                <div className="detail-value" style={{ fontFamily: 'monospace' }}>{selectedStore.cnpj || 'Ausente'}</div>
              </div>
            </div>

            <div className="detail-field" style={{ gridColumn: 'span 2' }}>
              <div className="detail-label">Documento Enviado (RG/CNH)</div>
              {selectedStore.documento_url ? (
                <div style={{ position: 'relative' }}>
                  <img 
                    src=""
                    alt="Documento" 
                    style={{ width: '100%', maxHeight: 300, objectFit: 'contain', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}
                    onLoad={async (e) => {
                      const img = e.target as HTMLImageElement;
                      if (!img.dataset.loaded) {
                        try {
                          const url = selectedStore.documento_url;
                          const pathStr = url.includes('/lojista-documentos/') ? url.split('/lojista-documentos/')[1] : null;
                          if (pathStr) {
                            const { data } = await supabase.storage.from('lojista-documentos').createSignedUrl(pathStr, 3600);
                            if (data?.signedUrl) {
                              img.dataset.loaded = "true";
                              const localSignedUrl = data.signedUrl.replace(/http:\/\/[0-9\.]+:\d+/, import.meta.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321');
                              img.src = localSignedUrl;
                            }
                          }
                        } catch (err) {}
                      }
                    }}
                    ref={img => {
                      if (img && !img.dataset.loaded) img.dispatchEvent(new Event('load'));
                    }}
                  />
                </div>
              ) : (
                <p style={{ color: '#ef4444', fontWeight: 600, marginTop: 8 }}>Nenhum documento anexado.</p>
              )}
            </div>

            <div className="action-buttons">
              <button className="btn btn-reject" onClick={() => handleStatusUpdate(selectedStore.id, 'rejeitada')}>
                <XCircle size={20} /> Rejeitar Conta
              </button>
              
              <button 
                className="btn btn-approve" 
                onClick={() => handleStatusUpdate(selectedStore.id, 'aprovada')}
                style={{ opacity: !selectedStore.documento_url ? 0.5 : 1 }}
              >
                <CheckCircle size={20} /> Aprovar Operação
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
