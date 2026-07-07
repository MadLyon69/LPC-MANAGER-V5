import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const STORE_KEY = 'lpc-manager-v5-data';
const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const euro = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(Number(n || 0));
const today = () => new Date().toISOString().slice(0, 10);

const starter = {
  shop: { name: 'Le Petit Commerce', city: 'Anthon' },
  categories: ['Tabac', 'FDJ', 'Boissons', 'Épicerie', 'Pizzeria', 'Colis', 'Divers'],
  products: [
    { id: uid(), name: 'Coca-Cola 33cl', category: 'Boissons', sku: 'BOI-001', buyPrice: 0.65, sellPrice: 1.50, vat: 20, stock: 24, minStock: 8, active: true },
    { id: uid(), name: 'Red Bull 25cl', category: 'Boissons', sku: 'BOI-002', buyPrice: 1.05, sellPrice: 2.50, vat: 20, stock: 18, minStock: 6, active: true },
    { id: uid(), name: 'Pizza Margherita', category: 'Pizzeria', sku: 'PIZ-001', buyPrice: 2.10, sellPrice: 9.50, vat: 10, stock: 0, minStock: 0, active: true }
  ],
  purchases: [],
  sales: []
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? JSON.parse(raw) : starter;
  } catch {
    return starter;
  }
}

function saveData(data) { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }

function App() {
  const [data, setData] = useState(loadData);
  const [tab, setTab] = useState('dashboard');
  const [search, setSearch] = useState('');

  const update = (fn) => setData(prev => {
    const next = typeof fn === 'function' ? fn(structuredClone(prev)) : fn;
    saveData(next);
    return next;
  });

  const stats = useMemo(() => {
    const active = data.products.filter(p => p.active);
    const stockValue = active.reduce((s, p) => s + Number(p.stock || 0) * Number(p.buyPrice || 0), 0);
    const theoreticalRevenue = active.reduce((s, p) => s + Number(p.stock || 0) * Number(p.sellPrice || 0), 0);
    const alerts = active.filter(p => Number(p.stock || 0) <= Number(p.minStock || 0));
    const salesTotal = data.sales.reduce((s, x) => s + Number(x.total || 0), 0);
    const marginTotal = data.sales.reduce((s, x) => s + Number(x.margin || 0), 0);
    return { activeCount: active.length, stockValue, theoreticalRevenue, alerts, salesTotal, marginTotal };
  }, [data]);

  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><span className="logo">LPC</span><div><b>Manager V5</b><small>Le Petit Commerce</small></div></div>
      {[['dashboard','Tableau de bord'],['products','Produits'],['sales','Ventes'],['purchases','Achats / Stock'],['settings','Sauvegarde']].map(([k,l]) =>
        <button key={k} className={tab===k?'active':''} onClick={()=>setTab(k)}>{l}</button>
      )}
    </aside>
    <main className="main">
      <header className="top"><div><h1>{title(tab)}</h1><p>Gestion locale fiable : produits, stock, ventes, marges.</p></div><div className="date">{new Date().toLocaleDateString('fr-FR')}</div></header>
      {tab === 'dashboard' && <Dashboard stats={stats} data={data} setTab={setTab} />}
      {tab === 'products' && <Products data={data} update={update} search={search} setSearch={setSearch} />}
      {tab === 'sales' && <Sales data={data} update={update} />}
      {tab === 'purchases' && <Purchases data={data} update={update} />}
      {tab === 'settings' && <Settings data={data} update={update} />}
    </main>
  </div>;
}

function title(tab) { return { dashboard:'Tableau de bord', products:'Produits', sales:'Ventes', purchases:'Achats / Stock', settings:'Sauvegarde' }[tab]; }

function Dashboard({ stats, data, setTab }) {
  return <>
    <section className="cards">
      <Card label="Produits actifs" value={stats.activeCount} />
      <Card label="Valeur du stock" value={euro(stats.stockValue)} />
      <Card label="CA ventes enregistrées" value={euro(stats.salesTotal)} />
      <Card label="Marge estimée" value={euro(stats.marginTotal)} />
    </section>
    <section className="grid2">
      <div className="panel"><h2>Alertes stock</h2>{stats.alerts.length ? <table><tbody>{stats.alerts.map(p=><tr key={p.id}><td><b>{p.name}</b><br/><small>{p.category}</small></td><td>{p.stock}</td><td>mini {p.minStock}</td></tr>)}</tbody></table> : <p className="empty">Aucune alerte stock.</p>}<button onClick={()=>setTab('purchases')}>Entrer du stock</button></div>
      <div className="panel"><h2>Dernières ventes</h2>{data.sales.slice(-6).reverse().map(s=><div className="line" key={s.id}><span>{s.date} — {s.productName} × {s.qty}</span><b>{euro(s.total)}</b></div>)}{!data.sales.length && <p className="empty">Aucune vente saisie.</p>}</div>
    </section>
  </>;
}
function Card({ label, value }) { return <div className="card"><small>{label}</small><strong>{value}</strong></div>; }

function Products({ data, update, search, setSearch }) {
  const [form, setForm] = useState({ name:'', category:data.categories[0] || 'Divers', sku:'', buyPrice:'', sellPrice:'', vat:20, stock:0, minStock:0 });
  const products = data.products.filter(p => `${p.name} ${p.category} ${p.sku}`.toLowerCase().includes(search.toLowerCase()));
  const add = (e) => { e.preventDefault(); if (!form.name.trim()) return; update(d => { d.products.push({ ...form, id: uid(), buyPrice:+form.buyPrice||0, sellPrice:+form.sellPrice||0, vat:+form.vat||0, stock:+form.stock||0, minStock:+form.minStock||0, active:true }); return d; }); setForm({ ...form, name:'', sku:'', buyPrice:'', sellPrice:'', stock:0, minStock:0 }); };
  const remove = id => update(d => { const p=d.products.find(x=>x.id===id); if(p) p.active=false; return d; });
  return <>
    <form className="panel form" onSubmit={add}><h2>Ajouter un produit</h2>
      <input placeholder="Nom du produit" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
      <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{data.categories.map(c=><option key={c}>{c}</option>)}</select>
      <input placeholder="Référence / code" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/>
      <input type="number" step="0.01" placeholder="Prix achat HT/TTC" value={form.buyPrice} onChange={e=>setForm({...form,buyPrice:e.target.value})}/>
      <input type="number" step="0.01" placeholder="Prix vente TTC" value={form.sellPrice} onChange={e=>setForm({...form,sellPrice:e.target.value})}/>
      <select value={form.vat} onChange={e=>setForm({...form,vat:e.target.value})}><option>20</option><option>10</option><option>5.5</option><option>2.1</option><option>0</option></select>
      <input type="number" placeholder="Stock" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/>
      <input type="number" placeholder="Stock mini" value={form.minStock} onChange={e=>setForm({...form,minStock:e.target.value})}/>
      <button>Ajouter</button>
    </form>
    <div className="panel"><div className="toolbar"><h2>Liste produits</h2><input placeholder="Rechercher..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <table><thead><tr><th>Produit</th><th>Catégorie</th><th>Achat</th><th>Vente</th><th>Marge</th><th>Stock</th><th></th></tr></thead><tbody>{products.filter(p=>p.active).map(p=><tr key={p.id}><td><b>{p.name}</b><br/><small>{p.sku || 'Sans référence'}</small></td><td>{p.category}</td><td>{euro(p.buyPrice)}</td><td>{euro(p.sellPrice)}</td><td>{euro((p.sellPrice||0)-(p.buyPrice||0))}</td><td className={p.stock<=p.minStock?'danger':''}>{p.stock}</td><td><button className="ghost" onClick={()=>remove(p.id)}>Archiver</button></td></tr>)}</tbody></table>
    </div>
  </>;
}

function Sales({ data, update }) {
  const [line, setLine] = useState({ productId:data.products.find(p=>p.active)?.id || '', qty:1, date:today() });
  const product = data.products.find(p=>p.id===line.productId);
  const addSale = e => { e.preventDefault(); if(!product) return; const qty=+line.qty||1; update(d=>{ const p=d.products.find(x=>x.id===line.productId); const total=qty*(+p.sellPrice||0); const margin=qty*((+p.sellPrice||0)-(+p.buyPrice||0)); d.sales.push({id:uid(), date:line.date, productId:p.id, productName:p.name, qty,total,margin}); if(p.category !== 'Pizzeria') p.stock=Math.max(0,(+p.stock||0)-qty); return d; }); setLine({...line, qty:1}); };
  return <div className="grid2"><form className="panel form single" onSubmit={addSale}><h2>Enregistrer une vente</h2><input type="date" value={line.date} onChange={e=>setLine({...line,date:e.target.value})}/><select value={line.productId} onChange={e=>setLine({...line,productId:e.target.value})}>{data.products.filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{p.name} — {euro(p.sellPrice)}</option>)}</select><input type="number" min="1" value={line.qty} onChange={e=>setLine({...line,qty:e.target.value})}/><button>Valider la vente</button>{product && <p className="hint">Total : {euro((+line.qty||0)*(+product.sellPrice||0))}</p>}</form><div className="panel"><h2>Historique ventes</h2><table><tbody>{data.sales.slice().reverse().map(s=><tr key={s.id}><td>{s.date}<br/><b>{s.productName}</b></td><td>× {s.qty}</td><td>{euro(s.total)}</td></tr>)}</tbody></table></div></div>;
}

function Purchases({ data, update }) {
  const [line, setLine] = useState({ productId:data.products.find(p=>p.active)?.id || '', qty:1, date:today(), note:'' });
  const add = e => { e.preventDefault(); update(d=>{ const p=d.products.find(x=>x.id===line.productId); if(!p) return d; const qty=+line.qty||0; p.stock=(+p.stock||0)+qty; d.purchases.push({id:uid(), date:line.date, productId:p.id, productName:p.name, qty, note:line.note}); return d; }); setLine({...line, qty:1, note:''}); };
  return <div className="grid2"><form className="panel form single" onSubmit={add}><h2>Ajouter du stock</h2><input type="date" value={line.date} onChange={e=>setLine({...line,date:e.target.value})}/><select value={line.productId} onChange={e=>setLine({...line,productId:e.target.value})}>{data.products.filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input type="number" min="1" value={line.qty} onChange={e=>setLine({...line,qty:e.target.value})}/><input placeholder="Note fournisseur / facture" value={line.note} onChange={e=>setLine({...line,note:e.target.value})}/><button>Ajouter au stock</button></form><div className="panel"><h2>Entrées récentes</h2>{data.purchases.slice().reverse().map(p=><div className="line" key={p.id}><span>{p.date} — {p.productName} × {p.qty}<br/><small>{p.note}</small></span></div>)}</div></div>;
}

function Settings({ data, update }) {
  const exportJson = () => { const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'}); download(blob, 'sauvegarde-lpc-manager-v5.json'); };
  const exportCsv = () => { const rows = [['nom','categorie','reference','prix_achat','prix_vente','tva','stock','stock_mini'], ...data.products.filter(p=>p.active).map(p=>[p.name,p.category,p.sku,p.buyPrice,p.sellPrice,p.vat,p.stock,p.minStock])]; download(new Blob([rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(';')).join('\n')], {type:'text/csv'}), 'produits-lpc-manager-v5.csv'); };
  const reset = () => { if(confirm('Remettre les données de démonstration ?')) update(starter); };
  return <div className="panel"><h2>Sauvegarde et sécurité</h2><p>Tes données sont enregistrées dans le navigateur de cet ordinateur. Pour changer de PC ou avant une grosse modification, exporte une sauvegarde.</p><div className="actions"><button onClick={exportJson}>Exporter sauvegarde JSON</button><button onClick={exportCsv}>Exporter produits CSV</button><button className="dangerBtn" onClick={reset}>Réinitialiser démo</button></div><h2>Catégories</h2><CategoryEditor data={data} update={update}/></div>;
}
function CategoryEditor({data, update}) { const [name,setName]=useState(''); return <div><div className="chips">{data.categories.map(c=><span key={c}>{c}</span>)}</div><form className="inline" onSubmit={e=>{e.preventDefault(); if(!name.trim())return; update(d=>{ if(!d.categories.includes(name.trim())) d.categories.push(name.trim()); return d;}); setName('');}}><input placeholder="Nouvelle catégorie" value={name} onChange={e=>setName(e.target.value)}/><button>Ajouter</button></form></div>; }
function download(blob, filename) { const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=filename; a.click(); URL.revokeObjectURL(a.href); }

createRoot(document.getElementById('root')).render(<App />);
