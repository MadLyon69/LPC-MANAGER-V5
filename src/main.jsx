import React, { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const STORE_KEY = 'lpc-manager-pro-v1'
const emptyForm = { name:'', category:'Tabac', supplier:'', barcode:'', purchasePrice:'', salePrice:'', stock:'', minStock:'5', tva:'20' }

const starter = {
  products: [
    {id: crypto.randomUUID(), name:'Coca-Cola 33cl', category:'Boissons', supplier:'', barcode:'', purchasePrice:0.65, salePrice:1.50, stock:24, minStock:8, tva:5.5, createdAt:new Date().toISOString()},
    {id: crypto.randomUUID(), name:'JNR', category:'Vape', supplier:'', barcode:'', purchasePrice:12.00, salePrice:24.90, stock:10, minStock:3, tva:20, createdAt:new Date().toISOString()}
  ],
  movements: [],
  suppliers: ['Metro','Promocash','Grossiste tabac'],
  settings: { shopName:'Le Petit Commerce' }
}

function loadData(){
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || starter } catch { return starter }
}
function saveData(data){ localStorage.setItem(STORE_KEY, JSON.stringify(data)) }
const eur = n => new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(Number(n)||0)
const pct = n => `${(Number(n)||0).toFixed(1)} %`

function App(){
  const [data,setDataState] = useState(loadData)
  const [tab,setTab] = useState('dashboard')
  const [query,setQuery] = useState('')
  const [form,setForm] = useState(emptyForm)
  const [sale,setSale] = useState({productId:'', qty:'1'})
  const [purchase,setPurchase] = useState({productId:'', qty:'1', unitCost:''})
  const [message,setMessage] = useState('')

  const setData = next => { setDataState(next); saveData(next) }
  const products = data.products || []
  const filtered = products.filter(p => `${p.name} ${p.category} ${p.barcode}`.toLowerCase().includes(query.toLowerCase()))
  const stats = useMemo(()=>{
    const stockValue = products.reduce((s,p)=>s + (Number(p.purchasePrice)||0)*(Number(p.stock)||0),0)
    const saleValue = products.reduce((s,p)=>s + (Number(p.salePrice)||0)*(Number(p.stock)||0),0)
    const low = products.filter(p => Number(p.stock)<=Number(p.minStock)).length
    const salesToday = (data.movements||[]).filter(m=>m.type==='sale' && m.date?.slice(0,10)===new Date().toISOString().slice(0,10)).reduce((s,m)=>s+Number(m.total||0),0)
    return {stockValue,saleValue,low,salesToday,count:products.length}
  },[data])

  function addProduct(e){
    e.preventDefault()
    if(!form.name.trim()) return setMessage('Nom du produit obligatoire')
    const product = { id: crypto.randomUUID(), name:form.name.trim(), category:form.category||'Autre', supplier:form.supplier||'', barcode:form.barcode||'', purchasePrice:Number(form.purchasePrice)||0, salePrice:Number(form.salePrice)||0, stock:Number(form.stock)||0, minStock:Number(form.minStock)||0, tva:Number(form.tva)||20, createdAt:new Date().toISOString() }
    const next = {...data, products:[product,...products], suppliers: Array.from(new Set([...(data.suppliers||[]), product.supplier].filter(Boolean)))}
    setData(next); setForm(emptyForm); setMessage('Produit ajouté')
  }
  function removeProduct(id){ if(confirm('Supprimer ce produit ?')) setData({...data, products:products.filter(p=>p.id!==id)}) }
  function updateStock(productId, qty, type, unitCost){
    const p = products.find(x=>x.id===productId); if(!p) return setMessage('Choisis un produit')
    const q = Math.max(1, Number(qty)||1)
    const sign = type==='sale' ? -1 : 1
    const nextProducts = products.map(x=> x.id===productId ? {...x, stock: Math.max(0, Number(x.stock)+sign*q), purchasePrice: type==='purchase' && unitCost!=='' ? Number(unitCost)||x.purchasePrice : x.purchasePrice } : x)
    const total = type==='sale' ? q*(Number(p.salePrice)||0) : q*(Number(unitCost||p.purchasePrice)||0)
    const movement = {id:crypto.randomUUID(), type, productId, productName:p.name, qty:q, unitCost:Number(unitCost||p.purchasePrice)||0, salePrice:Number(p.salePrice)||0, total, date:new Date().toISOString()}
    setData({...data, products:nextProducts, movements:[movement,...(data.movements||[])]})
    setMessage(type==='sale'?'Vente enregistrée':'Entrée stock enregistrée')
  }
  function exportJson(){
    const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'}); const a=document.createElement('a')
    a.href=URL.createObjectURL(blob); a.download=`lpc-manager-sauvegarde-${new Date().toISOString().slice(0,10)}.json`; a.click()
  }
  function exportCsv(){
    const header = ['Nom','Catégorie','Fournisseur','Code-barres','PA HT','PV TTC','Stock','Stock mini','TVA','Marge €','Marge %']
    const rows = products.map(p=>[p.name,p.category,p.supplier,p.barcode,p.purchasePrice,p.salePrice,p.stock,p.minStock,p.tva,(p.salePrice-p.purchasePrice).toFixed(2), p.salePrice?(((p.salePrice-p.purchasePrice)/p.salePrice)*100).toFixed(1):0])
    const csv = [header,...rows].map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(';')).join('\n')
    const blob = new Blob([csv],{type:'text/csv;charset=utf-8'}); const a=document.createElement('a')
    a.href=URL.createObjectURL(blob); a.download='produits-lpc-manager.csv'; a.click()
  }
  function importJson(ev){
    const file = ev.target.files?.[0]; if(!file) return
    const reader = new FileReader(); reader.onload=()=>{ try{ const imported=JSON.parse(reader.result); if(!Array.isArray(imported.products)) throw new Error('format'); setData(imported); setMessage('Sauvegarde importée') } catch { setMessage('Fichier invalide') } }; reader.readAsText(file)
  }
  async function testSupabase(){
    const url = import.meta.env.VITE_SUPABASE_URL; const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
    if(!url || !key) return setMessage('Variables Supabase absentes dans Vercel')
    try { const r = await fetch(`${url}/rest/v1/`, {headers:{apikey:key, Authorization:`Bearer ${key}`}}); setMessage(r.status < 500 ? 'Connexion Supabase OK' : 'Supabase répond avec une erreur') } catch { setMessage('Connexion Supabase impossible') }
  }

  return <div className="app">
    <aside><h1>LPC <span>Manager Pro</span></h1><p>Le Petit Commerce</p>{['dashboard','products','stock','sales','purchases','backup','supabase'].map(t=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{label(t)}</button>)}</aside>
    <main><header><div><h2>{label(tab)}</h2><p>Gestion simple, stable et prête pour Vercel.</p></div>{message && <strong className="msg">{message}</strong>}</header>
    {tab==='dashboard' && <section className="grid cards"><Card title="Produits" value={stats.count}/><Card title="Valeur stock achat" value={eur(stats.stockValue)}/><Card title="Valeur stock vente" value={eur(stats.saleValue)}/><Card title="Ventes du jour" value={eur(stats.salesToday)}/><Card title="Alertes stock" value={stats.low}/></section>}
    {tab==='products' && <section className="panel"><h3>Ajouter un produit</h3><form onSubmit={addProduct} className="form">{['name','category','supplier','barcode','purchasePrice','salePrice','stock','minStock','tva'].map(k=><label key={k}>{fieldName(k)}<input value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})} type={['purchasePrice','salePrice','stock','minStock','tva'].includes(k)?'number':'text'} step="0.01" /></label>)}<button>Ajouter</button></form><ProductTable products={filtered} query={query} setQuery={setQuery} removeProduct={removeProduct}/></section>}
    {tab==='stock' && <section className="panel"><h3>Stock faible</h3><ProductTable products={products.filter(p=>Number(p.stock)<=Number(p.minStock))} removeProduct={removeProduct}/></section>}
    {tab==='sales' && <section className="panel"><h3>Enregistrer une vente</h3><Select products={products} state={sale} setState={setSale}/><button onClick={()=>updateStock(sale.productId,sale.qty,'sale')}>Valider la vente</button><Movements items={(data.movements||[]).filter(m=>m.type==='sale')}/></section>}
    {tab==='purchases' && <section className="panel"><h3>Entrée stock / achat fournisseur</h3><Select products={products} state={purchase} setState={setPurchase}/><input placeholder="Prix d'achat unitaire" type="number" step="0.01" value={purchase.unitCost} onChange={e=>setPurchase({...purchase,unitCost:e.target.value})}/><button onClick={()=>updateStock(purchase.productId,purchase.qty,'purchase',purchase.unitCost)}>Ajouter au stock</button><Movements items={(data.movements||[]).filter(m=>m.type==='purchase')}/></section>}
    {tab==='backup' && <section className="panel"><h3>Sauvegarde</h3><p>Les données sont sauvegardées dans le navigateur. Exporte un JSON régulièrement.</p><button onClick={exportJson}>Exporter sauvegarde JSON</button><button onClick={exportCsv}>Exporter produits CSV</button><label className="import">Importer JSON<input type="file" accept="application/json" onChange={importJson}/></label></section>}
    {tab==='supabase' && <section className="panel"><h3>Supabase</h3><p>Variables attendues dans Vercel :</p><code>VITE_SUPABASE_URL</code><code>VITE_SUPABASE_PUBLISHABLE_KEY</code><button onClick={testSupabase}>Tester la connexion</button><p>La V1 fonctionne déjà en localStorage. La synchro cloud sera activée quand les tables seront créées avec le fichier SQL fourni.</p></section>}
    </main>
  </div>
}
function label(t){return {dashboard:'Tableau de bord',products:'Produits',stock:'Alertes stock',sales:'Ventes',purchases:'Achats',backup:'Sauvegarde',supabase:'Supabase'}[t]||t}
function fieldName(k){return {name:'Nom',category:'Catégorie',supplier:'Fournisseur',barcode:'Code-barres',purchasePrice:'Prix achat',salePrice:'Prix vente',stock:'Stock',minStock:'Stock mini',tva:'TVA %'}[k]}
function Card({title,value}){return <div className="card"><span>{title}</span><b>{value}</b></div>}
function Select({products,state,setState}){return <div className="line"><select value={state.productId} onChange={e=>setState({...state,productId:e.target.value})}><option value="">Choisir un produit</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} — stock {p.stock}</option>)}</select><input type="number" min="1" value={state.qty} onChange={e=>setState({...state,qty:e.target.value})}/></div>}
function ProductTable({products,query,setQuery,removeProduct}){return <><div className="toolbar">{setQuery&&<input placeholder="Rechercher" value={query} onChange={e=>setQuery(e.target.value)}/>}</div><div className="table"><table><thead><tr><th>Produit</th><th>Cat.</th><th>PA</th><th>PV</th><th>Marge</th><th>Stock</th><th></th></tr></thead><tbody>{products.map(p=>{const margin=(Number(p.salePrice)||0)-(Number(p.purchasePrice)||0); const marginPct=p.salePrice?margin/p.salePrice*100:0; return <tr key={p.id}><td><b>{p.name}</b><small>{p.barcode}</small></td><td>{p.category}</td><td>{eur(p.purchasePrice)}</td><td>{eur(p.salePrice)}</td><td>{eur(margin)}<small>{pct(marginPct)}</small></td><td className={Number(p.stock)<=Number(p.minStock)?'low':''}>{p.stock}</td><td><button className="danger" onClick={()=>removeProduct(p.id)}>Suppr.</button></td></tr>})}</tbody></table></div></>}
function Movements({items}){return <div className="table"><table><thead><tr><th>Date</th><th>Produit</th><th>Qté</th><th>Total</th></tr></thead><tbody>{items.slice(0,30).map(m=><tr key={m.id}><td>{new Date(m.date).toLocaleString('fr-FR')}</td><td>{m.productName}</td><td>{m.qty}</td><td>{eur(m.total)}</td></tr>)}</tbody></table></div>}

createRoot(document.getElementById('root')).render(<App />)
