import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, ChevronLeft, Luggage, PackageCheck, Pencil, Plus, Trash2, X } from 'lucide-react';

type PackingItem = { id: string; name: string; packed: boolean };
export type PackingBag = { id: string; name: string; items: PackingItem[] };

type PackingViewProps = {
  bags: PackingBag[];
  saving: boolean;
  isDemo: boolean;
  onChange: (bags: PackingBag[]) => Promise<boolean>;
  onCreateTrip: () => void;
};

export function PackingView({ bags, saving, isDemo, onChange, onCreateTrip }: PackingViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addingBag, setAddingBag] = useState(false);
  const [bagName, setBagName] = useState('');
  const [renamingBag, setRenamingBag] = useState(false);
  const [renameBagValue, setRenameBagValue] = useState('');
  const [itemName, setItemName] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemValue, setEditItemValue] = useState('');
  const [pendingItem, setPendingItem] = useState<{ id: string; packed: boolean } | null>(null);

  const selected = bags.find(bag => bag.id === selectedId);
  const totalItems = bags.reduce((sum, bag) => sum + bag.items.length, 0);
  const totalPacked = bags.reduce((sum, bag) => sum + bag.items.filter(item => item.packed).length, 0);
  const packedCount = selected?.items.filter(item => item.packed).length || 0;

  const openAddBag = () => {
    if (isDemo) { onCreateTrip(); return; }
    setAddingBag(true);
    setSelectedId(null);
  };
  const addBag = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = bagName.trim();
    if (!name || saving) return;
    const bag: PackingBag = { id: crypto.randomUUID(), name, items: [] };
    if (await onChange([...bags, bag])) { setBagName(''); setAddingBag(false); setSelectedId(bag.id); }
  };
  const updateBag = (bag: PackingBag) => onChange(bags.map(existing => existing.id === bag.id ? bag : existing));
  const renameBag = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = renameBagValue.trim();
    if (!selected || !name || saving) return;
    if (await updateBag({ ...selected, name })) setRenamingBag(false);
  };
  const deleteBag = async () => {
    if (!selected || saving || !window.confirm(`למחוק את ${selected.name} ואת כל הפריטים שבו?`)) return;
    if (await onChange(bags.filter(bag => bag.id !== selected.id))) { setSelectedId(null); setRenamingBag(false); setEditingItemId(null); }
  };
  const addItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = itemName.trim();
    if (!selected || !name || saving) return;
    if (await updateBag({ ...selected, items: [...selected.items, { id: crypto.randomUUID(), name, packed: false }] })) setItemName('');
  };
  const toggleItem = async (item: PackingItem) => {
    if (!selected || saving) return;
    const packed = !item.packed;
    setPendingItem({ id: item.id, packed });
    try { await updateBag({ ...selected, items: selected.items.map(existing => existing.id === item.id ? { ...existing, packed } : existing) }); }
    finally { setPendingItem(null); }
  };
  const renameItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = editItemValue.trim();
    if (!selected || !editingItemId || !name || saving) return;
    if (await updateBag({ ...selected, items: selected.items.map(item => item.id === editingItemId ? { ...item, name } : item) })) setEditingItemId(null);
  };
  const deleteItem = async (item: PackingItem) => {
    if (!selected || saving || !window.confirm(`למחוק את ${item.name} מהרשימה?`)) return;
    if (await updateBag({ ...selected, items: selected.items.filter(existing => existing.id !== item.id) }) && editingItemId === item.id) setEditingItemId(null);
  };
  const selectBag = (bagId: string | null) => { setSelectedId(bagId); setAddingBag(false); setRenamingBag(false); setEditingItemId(null); setItemName(''); };

  return <div className="packing-page">
    <div className="page-heading packing-heading"><div><span className="eyebrow">PACKING LIST</span><h1>רשימת הציוד שלנו</h1><p>כל תיק והדברים שלו, כדי לצאת בראש שקט.</p></div><button className="primary-button" onClick={openAddBag} disabled={saving}><Plus size={18} /> תיק חדש</button></div>
    <div className="packing-summary"><span className="packing-summary-icon"><Luggage size={23} /></span><div><strong>מתארגנים לדרך</strong><span>{bags.length} תיקים · {totalPacked} מתוך {totalItems} פריטים ארוזים</span></div><span className="packing-summary-count">{totalItems ? Math.round(totalPacked / totalItems * 100) : 0}%</span></div>
    <div className="packing-layout" data-selected={!!selected}>
      <section className="packing-bags" aria-label="התיקים שלנו">
        <div className="packing-section-heading"><div><span className="eyebrow">OUR BAGS</span><h2>התיקים שלנו</h2></div><button className="small-circle" title="הוספת תיק" aria-label="הוספת תיק" onClick={openAddBag} disabled={saving}><Plus size={18} /></button></div>
        {addingBag && <form className="packing-inline-form packing-new-bag" onSubmit={addBag}><label className="visually-hidden" htmlFor="new-bag-name">שם התיק</label><input id="new-bag-name" value={bagName} onChange={event => setBagName(event.target.value)} placeholder="למשל, מזוודה גדולה" maxLength={100} autoFocus disabled={saving} /><button className="packing-action" type="submit" title="שמירת תיק" aria-label="שמירת תיק" disabled={saving || !bagName.trim()}><Check size={18} /></button><button className="icon-button" type="button" title="ביטול" aria-label="ביטול הוספת תיק" onClick={() => { setAddingBag(false); setBagName(''); }} disabled={saving}><X size={18} /></button></form>}
        {bags.length > 0 ? <div className="packing-bag-list">{bags.map(bag => {
          const count = bag.items.filter(item => item.packed).length;
          return <button key={bag.id} className={`packing-bag-row ${selected?.id === bag.id ? 'selected' : ''}`} onClick={() => selectBag(bag.id)} disabled={saving} aria-current={selected?.id === bag.id ? 'true' : undefined}><span className="packing-bag-icon"><Luggage size={20} /></span><span className="packing-bag-copy"><strong>{bag.name}</strong><small>{count} מתוך {bag.items.length} פריטים ארוזים</small></span><ChevronLeft size={17} /></button>;
        })}</div> : !addingBag && <div className="packing-empty-bags"><Luggage size={26} /><strong>מתחילים מתיק אחד</strong><span>מזוודה, תיק גב או כל תיק אחר.</span><button className="text-button" onClick={openAddBag}>הוספת תיק <Plus size={16} /></button></div>}
      </section>
      <section className="packing-detail" aria-label="פרטי התיק">
        {selected ? <>
          <button className="text-button packing-back" onClick={() => selectBag(null)} disabled={saving}><ArrowRight size={16} /> חזרה לתיקים</button>
          <div className="packing-detail-heading"><div className="packing-detail-title"><span className="packing-detail-icon"><Luggage size={22} /></span><div>{renamingBag ? <form className="packing-inline-form" onSubmit={renameBag}><label className="visually-hidden" htmlFor="rename-bag">שם התיק</label><input id="rename-bag" value={renameBagValue} onChange={event => setRenameBagValue(event.target.value)} maxLength={100} autoFocus disabled={saving} /><button className="packing-action" title="שמירת שם התיק" aria-label="שמירת שם התיק" disabled={saving || !renameBagValue.trim()}><Check size={17} /></button><button className="icon-button" type="button" title="ביטול" aria-label="ביטול עריכת תיק" onClick={() => setRenamingBag(false)} disabled={saving}><X size={17} /></button></form> : <><h2>{selected.name}</h2><p>{packedCount} מתוך {selected.items.length} פריטים ארוזים</p></>}</div></div><div className="packing-detail-actions"><button className="icon-button" title="עריכת שם התיק" aria-label="עריכת שם התיק" onClick={() => { setRenameBagValue(selected.name); setRenamingBag(true); }} disabled={saving}><Pencil size={17} /></button><button className="icon-button" title="מחיקת התיק" aria-label="מחיקת התיק" onClick={() => void deleteBag()} disabled={saving}><Trash2 size={17} /></button></div></div>
          <div className="packing-progress" role="progressbar" aria-label={`התקדמות אריזה של ${selected.name}`} aria-valuemin={0} aria-valuemax={selected.items.length || 1} aria-valuenow={packedCount} aria-valuetext={`${packedCount} מתוך ${selected.items.length} פריטים ארוזים`}><span style={{ width: `${selected.items.length ? packedCount / selected.items.length * 100 : 0}%` }} /></div>
          <form className="packing-add-item" onSubmit={addItem}><label className="visually-hidden" htmlFor="new-packing-item">פריט חדש</label><input id="new-packing-item" value={itemName} onChange={event => setItemName(event.target.value)} placeholder="מה עוד אורזים?" maxLength={150} disabled={saving} /><button type="submit" className="primary-button" disabled={saving || !itemName.trim()}><Plus size={17} /> הוספה</button></form>
          {selected.items.length ? <div className="packing-items">{selected.items.map(item => <div className="packing-item" key={item.id}>
            <label className="packing-check"><input type="checkbox" checked={pendingItem?.id === item.id ? pendingItem.packed : item.packed} onChange={() => void toggleItem(item)} disabled={saving} aria-label={`שמתי בתיק: ${item.name}`} /><span className="packing-checkbox"><Check size={15} /></span></label>
            {editingItemId === item.id ? <form className="packing-inline-form packing-edit-item" onSubmit={renameItem}><label className="visually-hidden" htmlFor={`edit-item-${item.id}`}>שם הפריט</label><input id={`edit-item-${item.id}`} value={editItemValue} onChange={event => setEditItemValue(event.target.value)} maxLength={150} autoFocus disabled={saving} /><button className="packing-action" title="שמירת פריט" aria-label="שמירת פריט" disabled={saving || !editItemValue.trim()}><Check size={17} /></button><button className="icon-button" type="button" title="ביטול" aria-label="ביטול עריכת פריט" onClick={() => setEditingItemId(null)} disabled={saving}><X size={17} /></button></form> : <span className={`packing-item-name ${item.packed ? 'packed' : ''}`}>{item.name}</span>}
            {editingItemId !== item.id && <><button className="icon-button packing-item-action" title="עריכת פריט" aria-label={`עריכת ${item.name}`} onClick={() => { setEditingItemId(item.id); setEditItemValue(item.name); }} disabled={saving}><Pencil size={16} /></button><button className="icon-button packing-item-action" title="מחיקת פריט" aria-label={`מחיקת ${item.name}`} onClick={() => void deleteItem(item)} disabled={saving}><Trash2 size={16} /></button></>}
          </div>)}</div> : <div className="packing-empty-items"><PackageCheck size={27} /><strong>התיק עוד מחכה לפריט הראשון</strong><span>כל מה שתרצו לקחת איתכם יופיע כאן.</span></div>}
        </> : <div className="packing-choose"><span><Luggage size={29} /></span><h2>מה אורזים הפעם?</h2><p>{bags.length ? 'בחרו תיק כדי לראות את הרשימה שלו.' : 'כל הדברים החשובים שלכם, מסודרים לפי תיקים.'}</p>{!bags.length && <button className="outline-button" onClick={openAddBag}><Plus size={16} /> הוספת תיק ראשון</button>}</div>}
      </section>
    </div>
  </div>;
}