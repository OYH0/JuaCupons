import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Tag, Trash2, Search, ZapOff, Percent } from 'lucide-react'

export function Coupons() {
  const [coupons, setCoupons] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadCoupons()
  }, [])

  const loadCoupons = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('coupons')
      .select('*, stores(nome, categoria)')
      .limit(100)
    
    if (error) {
      alert("Erro ao buscar ofertas: " + error.message)
    } else if (data) {
      setCoupons(data)
    }
    setLoading(false)
  }

  const handleDeleteCoupon = async (id: string, title: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir permanentemente o cupom "${title}"?`)) {
      return
    }

    const { error } = await supabase
      .from('coupons')
      .delete()
      .eq('id', id)

    if (error) {
      alert("Erro ao excluir cupom: " + error.message)
    } else {
      setCoupons(coupons.filter(c => c.id !== id))
    }
  }

  const filteredCoupons = coupons.filter(coupon => {
    const s = search.toLowerCase()
    return coupon.titulo?.toLowerCase().includes(s) || 
           coupon.stores?.nome?.toLowerCase().includes(s)
  })

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Tag color="#f59e0b" /> Gestão de Ofertas Ativas
          </h1>
          <p className="page-subtitle">Modere as ofertas publicadas pelas lojas na plataforma.</p>
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={20} color="#94a3b8" style={{ position: 'absolute', left: 14, top: 12 }} />
          <input 
            type="text" 
            placeholder="Buscar por título ou loja..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '12px 16px 12px 42px', borderRadius: 12, border: '1px solid #e2e8f0', minWidth: 300, background: 'white' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
        {loading ? (
          <div style={{ color: '#64748b', padding: 20 }}>Carregando cupons...</div>
        ) : filteredCoupons.length === 0 ? (
          <div style={{ color: '#64748b', padding: 20 }}>Nenhum cupom encontrado para os critérios.</div>
        ) : filteredCoupons.map((coupon) => {
          const isExpired = new Date(coupon.data_validade) < new Date()
          const valorOriginal = Number(coupon.valor_original) || 0
          const descontoPct = Number(coupon.desconto_percentual) || 0
          const economia = valorOriginal * descontoPct / 100
          const bannerSrc = coupon.banner_url || coupon.imagem_url

          return (
            <div key={coupon.id} className="glass-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {/* Image Header */}
              <div style={{ height: 160, background: '#f1f5f9', position: 'relative' }}>
                {bannerSrc ? (
                  <img src={bannerSrc} alt={coupon.titulo} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>Sem Imagem</div>
                )}
                <div style={{ position: 'absolute', top: 12, right: 12, padding: '4px 10px', background: 'rgba(0,0,0,0.7)', color: 'white', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
                  {coupon.stores?.nome || 'Loja Desconhecida'}
                </div>
              </div>

              {/* Content */}
              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', flex: 1 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8, lineHeight: 1.3 }}>{coupon.titulo}</h3>

                <div style={{ display: 'flex', gap: 12, fontSize: 13, color: '#64748b', marginBottom: 16,flexWrap:'wrap' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: isExpired ? '#ef4444' : '#10b981' }}>
                    <ZapOff size={14} />
                    {isExpired ? 'Expirado' : `Vence em ${new Date(coupon.data_validade).toLocaleDateString('pt-BR')}`}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#3b82f6' }}>
                    <Percent size={14} />
                    {descontoPct}% OFF
                  </span>
                  {valorOriginal > 0 && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#047857' }}>
                      <Tag size={14} />
                      R$ {valorOriginal.toFixed(2).replace('.', ',')} · economia R$ {economia.toFixed(2).replace('.', ',')}
                    </span>
                  )}
                </div>

                <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                  <button 
                    onClick={() => handleDeleteCoupon(coupon.id, coupon.titulo)}
                    className="btn btn-reject"
                    style={{ padding: '8px 16px', fontSize: 13 }}
                  >
                    <Trash2 size={16} /> Remover Oferta
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
