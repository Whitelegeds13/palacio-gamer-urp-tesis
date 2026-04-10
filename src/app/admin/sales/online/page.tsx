'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import AdminLayout from '@/app/admin/layout'
import { ClipboardList, CheckCircle, Search, PlusCircle } from 'lucide-react'

interface OrderItem { product: { _id: string; name: string; code?: string; price: number }; quantity: number; unitPrice: number; subtotal: number }
interface Order { _id: string; saleNumber: string; status: string; issueDate: string; client: { _id: string; name: string; documentNumber?: string }; total: number }
interface Product { _id: string; name: string; code?: string; price: number; stock: number }
interface Client { _id: string; name: string; documentNumber?: string }

export default function AdminSalesOnlinePage() {
  const [tab, setTab] = useState<'normal'|'manual'>('normal')
  const [orders, setOrders] = useState<Order[]>([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)

  const filteredOrders = useMemo(() => {
    const s = search.trim().toLowerCase()
    if (!s) return orders
    return orders.filter(o =>
      o.saleNumber.toLowerCase().includes(s) ||
      o.client.name.toLowerCase().includes(s) ||
      (o.client.documentNumber || '').toLowerCase().includes(s)
    )
  }, [orders, search])

  useEffect(() => {
    const fetchOrders = async () => {
      setLoadingOrders(true)
      try {
        const res = await fetch('/api/admin/orders?status=PAGADO')
        const data = await res.json()
        if (res.ok && data.success) {
          setOrders(data.orders || [])
        } else {
          setOrders([])
        }
      } finally {
        setLoadingOrders(false)
      }
    }

    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/admin/products')
        const data = await res.json()
        if (res.ok && data.success) setProducts(data.products || [])
      } catch {}
    }

    const fetchClients = async () => {
      try {
        const res = await fetch('/api/admin/clients')
        const data = await res.json()
        if (res.ok && data.success) setClients(data.clients || [])
      } catch {}
    }

    fetchOrders(); fetchProducts(); fetchClients()
  }, [])

  const completeSale = async (id: string) => {
    setCreating(true)
    try {
      const employee = JSON.parse(localStorage.getItem('employee') || '{}')
      const res = await fetch(`/api/admin/sales/${id}/complete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId: employee?._id || employee?.id }) })
      let data: { success?: boolean } | null = null
      const ct = res.headers.get('content-type') || ''
      if (ct.includes('application/json')) {
        data = await res.json()
      }
      if (res.ok && (data && data.success)) {
        setOrders(prev => prev.filter(o => o._id !== id))
      } else {
        console.error('Completar venta falló', data)
      }
    } finally {
      setCreating(false)
    }
  }

  // Manual
  const [form, setForm] = useState({ client: '', receiptType: 'Boleta', series: 'B001', receiptNumber: '', paymentMethod: 'Tarjeta', items: [] as Array<{ product: string; quantity: number; priceAtSale: number }> })
  const [currentItem, setCurrentItem] = useState<{ product: string; quantity: number; priceAtSale: number }>({ product: '', quantity: 1, priceAtSale: 0 })

  const addItem = () => {
    if (!currentItem.product || currentItem.quantity <= 0) return
    setForm({ ...form, items: [...form.items, currentItem] })
    setCurrentItem({ product: '', quantity: 1, priceAtSale: 0 })
  }

  const removeItem = (idx: number) => {
    setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })
  }

  const totals = useMemo(() => {
    const subtotal = form.items.reduce((s, it) => s + it.quantity * it.priceAtSale, 0)
    const igv = subtotal * 0.18
    const total = subtotal + igv
    return { subtotal, igv, total }
  }, [form.items])

  const submitManual = async () => {
    if (!form.client || !form.receiptNumber || form.items.length === 0) return
    setCreating(true)
    try {
      const employee = JSON.parse(localStorage.getItem('employee') || '{}')
      const res = await fetch('/api/admin/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: form.client,
          worker: employee?._id || employee?.id,
          receiptType: form.receiptType,
          receiptNumber: form.receiptNumber,
          series: form.series,
          paymentMethod: form.paymentMethod,
          issueDate: new Date(),
          items: form.items,
          total: totals.total,
          notes: 'Canal: Online Manual'
        })
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setForm({ client: '', receiptType: 'Boleta', series: 'B001', receiptNumber: '', paymentMethod: 'Tarjeta', items: [] })
      }
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="min-h-screen">
      <div className="px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">Ventas Online</h1>
        <p className="text-gray-600">Gestiona ventas desde pedidos confirmados o crea ventas manuales.</p>
      </div>

      <div className="px-6">
        <div className="flex gap-2 mb-4">
          <button onClick={() => setTab('normal')} className={`px-4 py-2 rounded-lg ${tab==='normal'?'bg-blue-600 text-white':'bg-gray-100 text-gray-700'}`}>Venta normal</button>
          <button onClick={() => setTab('manual')} className={`px-4 py-2 rounded-lg ${tab==='manual'?'bg-blue-600 text-white':'bg-gray-100 text-gray-700'}`}>Venta manual</button>
        </div>

        {tab==='normal' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <div className="flex items-center gap-2 mb-4">
              <Search className="h-4 w-4 text-gray-500" />
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por número o cliente" className="flex-1 px-3 py-2 border rounded-lg" />
            </div>
            {loadingOrders ? (
              <div className="p-8 text-center text-gray-600">Cargando pedidos confirmados...</div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-gray-600">No hay pedidos confirmados</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm text-gray-600">
                    <th className="p-2">Pedido</th>
                    <th className="p-2">Cliente</th>
                    <th className="p-2">Fecha</th>
                    <th className="p-2">Total</th>
                    <th className="p-2">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map(o => (
                    <tr key={o._id} className="border-t">
                      <td className="p-2">{o.saleNumber}</td>
                      <td className="p-2">{o.client.name}</td>
                      <td className="p-2">{new Date(o.issueDate).toLocaleDateString('es-PE')}</td>
                      <td className="p-2 font-semibold">S/ {o.total.toFixed(2)}</td>
                      <td className="p-2">
                        <button disabled={creating} onClick={()=>completeSale(o._id)} className="inline-flex items-center px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                          <CheckCircle className="h-4 w-4 mr-2" /> Completar venta
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab==='manual' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center"><PlusCircle className="h-5 w-5 mr-2"/>Nueva venta manual</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-sm font-semibold">Cliente</label>
                <select value={form.client} onChange={e=>setForm({...form, client:e.target.value})} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Seleccionar</option>
                  {clients.map(c=> (<option key={c._id} value={c._id}>{c.name} - {c.documentNumber}</option>))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold">Serie</label>
                <input value={form.series} onChange={e=>setForm({...form, series:e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm font-semibold">N° Comprobante</label>
                <input value={form.receiptNumber} onChange={e=>setForm({...form, receiptNumber:e.target.value})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="text-sm font-semibold">Producto</label>
                <select value={currentItem.product} onChange={e=>{
                  const p = products.find(pr=>pr._id===e.target.value)
                  setCurrentItem({ product:e.target.value, quantity:1, priceAtSale:p?.price||0 })
                }} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Seleccionar</option>
                  {products.map(p=> (<option key={p._id} value={p._id}>{p.name} - S/ {p.price} (Stock: {p.stock})</option>))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold">Cantidad</label>
                <input type="number" min={1} value={currentItem.quantity} onChange={e=>setCurrentItem({...currentItem, quantity: parseInt(e.target.value)||1})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm font-semibold">Precio</label>
                <input type="number" step="0.01" min={0} value={currentItem.priceAtSale} onChange={e=>setCurrentItem({...currentItem, priceAtSale: parseFloat(e.target.value)||0})} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div className="flex items-end">
                <button type="button" onClick={addItem} className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg">Agregar</button>
              </div>
            </div>

            {form.items.length>0 && (
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                {form.items.map((it, idx)=> (
                  <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-lg mb-2">
                    <div>
                      <div className="font-semibold">{products.find(p=>p._id===it.product)?.name || it.product}</div>
                      <div className="text-sm text-gray-600">{it.quantity} x S/ {it.priceAtSale.toFixed(2)} = S/ {(it.quantity*it.priceAtSale).toFixed(2)}</div>
                    </div>
                    <button onClick={()=>removeItem(idx)} className="px-2 py-1 text-red-600">Eliminar</button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-4 border-t pt-4">
              <div className="text-right">
                <div>Subtotal: <span className="font-semibold">S/ {totals.subtotal.toFixed(2)}</span></div>
                <div>IGV (18%): <span className="font-semibold">S/ {totals.igv.toFixed(2)}</span></div>
                <div className="text-lg">Total: <span className="font-bold">S/ {totals.total.toFixed(2)}</span></div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button disabled={creating} onClick={submitManual} className="px-4 py-2 bg-green-600 text-white rounded-lg">Crear venta</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
