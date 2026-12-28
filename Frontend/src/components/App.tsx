import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDownLeft, ArrowLeft, CalendarDays, Check, CheckCircle2, ChevronLeft, Circle, ClipboardList, Copy, CreditCard, Heart, Hotel, Info, LayoutGrid, Luggage, MapPin, Menu, MoreHorizontal, Pencil, Plane, Plus, ShieldCheck, Ship, Sparkles, Sun, Ticket, Trash2, Wallet, X, Car } from 'lucide-react';
import { PackingView, type PackingBag } from './PackingView';
import './App.css';

type EventType = 'flight' | 'ferry' | 'cruise' | 'ride' | 'activity' | 'stay' | 'other';
type TripEvent = { id: string; date: string; endDate?: string; time: string; type: EventType; title: string; location: string; cost: number; notes: string };
type Reminder = { id: string; text: string; done: boolean };
type Expense = { id: string; title: string; cost: number };
type Trip = { name: string; destination: string; start: string; end: string; currency: string; events: TripEvent[]; reminders: Reminder[]; expenses: Expense[]; packing?: PackingBag[]; insurance: { provider: string; policy: string; cost: number; notes: string }; cash: { taken: number; current: number } };
type View = 'overview' | 'calendar' | 'budget' | 'essentials' | 'packing';
type SavedTrip = { id: string; name: string; destination: string; start: string; end: string };
type Modal = 'trip' | 'trips' | 'event' | 'insurance' | 'cash' | 'expense' | 'reminder' | 'day' | null;

const savedTripsKey = 'trip-manager-saved-trips';
const readSavedTrips = (): SavedTrip[] => {
  try { return JSON.parse(localStorage.getItem(savedTripsKey) || '[]') as SavedTrip[]; }
  catch { return []; }
};
const rememberTrip = (tripId: string, trip: Trip): SavedTrip[] => {
  const savedTrips = readSavedTrips();
  const next = [{ id: tripId, name: trip.name, destination: trip.destination, start: trip.start, end: trip.end }, ...savedTrips.filter(item => item.id !== tripId)];
  try { localStorage.setItem(savedTripsKey, JSON.stringify(next)); }
  catch { return savedTrips; }
  return next;
};

const eventTypes = {
  flight: { label: 'טיסה', icon: Plane, color: 'blue' },
  ferry: { label: 'מעבורת', icon: Ship, color: 'aqua' },
  cruise: { label: 'קרוז', icon: Ship, color: 'blue' },
  ride: { label: 'נסיעה', icon: Car, color: 'sand' },
  activity: { label: 'אטרקציה', icon: Ticket, color: 'coral' },
  stay: { label: 'לינה', icon: Hotel, color: 'purple' },
  other: { label: 'אחר', icon: MapPin, color: 'green' },
} as const;

const localDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const addDays = (date: string, count: number) => { const result = new Date(`${date}T12:00:00`); result.setDate(result.getDate() + count); return localDate(result); };
const formatDate = (date: string, options: Intl.DateTimeFormatOptions) => new Date(`${date}T12:00:00`).toLocaleDateString('he-IL', options);
const dateRange = (start: string, end: string) => {
  const dates: string[] = [];
  for (let date = start; date <= end && dates.length < 366; date = addDays(date, 1)) dates.push(date);
  return dates;
};
const id = () => crypto.randomUUID();
const demoStart = addDays(localDate(new Date()), 30);
const demoTrip: Trip = {
  name: 'ירח הדבש שלנו', destination: 'יוון והאיים', start: demoStart, end: addDays(demoStart, 7), currency: 'EUR',
  events: [
    { id: '1', date: demoStart, time: '09:30', type: 'flight', title: 'טסים להרפתקה', location: 'תל אביב ← אתונה', cost: 420, notes: 'לא לשכוח דרכונים וכרטיסי טיסה' },
    { id: '2', date: demoStart, time: '15:00', type: 'stay', title: 'צ׳ק אין במלון', location: 'אתונה', cost: 180, notes: '' },
    { id: '3', date: addDays(demoStart, 1), time: '10:00', type: 'activity', title: 'יום של שיטוטים בעיר', location: 'אתונה', cost: 65, notes: '' },
    { id: '4', date: addDays(demoStart, 2), time: '08:30', type: 'ferry', title: 'מעבורת לאיים', location: 'פיראוס ← פארוס', cost: 95, notes: '' },
    { id: '5', date: addDays(demoStart, 4), time: '11:00', type: 'activity', title: 'יום של ים ושמש', location: 'פארוס', cost: 80, notes: '' },
  ],
  reminders: [{ id: '1', text: 'לבדוק שהדרכונים בתוקף', done: true }, { id: '2', text: 'להוריד מפות לטלפון', done: false }, { id: '3', text: 'לארוז קרם הגנה', done: false }],
  expenses: [{ id: '1', title: 'ארוחות ופינוקים', cost: 250 }], insurance: { provider: 'ביטוח נסיעות', policy: '', cost: 95, notes: '' }, cash: { taken: 500, current: 320 },
};
const emptyTrip = (): Trip => ({ name: 'הטיול שלנו', destination: '', start: demoStart, end: addDays(demoStart, 7), currency: 'EUR', events: [], reminders: [], expenses: [], packing: [], insurance: { provider: '', policy: '', cost: 0, notes: '' }, cash: { taken: 0, current: 0 } });
const money = (value: number, currency: string) => new Intl.NumberFormat('he-IL', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value || 0);
const inputValue = (form: FormData, key: string) => String(form.get(key) || '').trim();
const numberValue = (form: FormData, key: string) => Math.max(0, Number(form.get(key)) || 0);
const occursOnDate = (event: TripEvent, date: string) => event.date <= date && date <= (event.endDate || event.date);

function ModalShell({ title, subtitle, close, children }: { title: string; subtitle?: string; close: () => void; children: ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={close}><section className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={event => event.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">A LITTLE GETAWAY</span><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="icon-button" onClick={close} aria-label="סגירה"><X size={20} /></button></div>{children}</section></div>;
}

function TripCountdown({ start, end }: { start: string; end: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = Math.max(0, Math.ceil((new Date(`${start}T00:00:00`).getTime() - now) / 1000));
  const hasEnded = now >= new Date(`${addDays(end, 1)}T00:00:00`).getTime();
  const units = [
    { label: 'ימים', value: Math.floor(remaining / 86400) },
    { label: 'שעות', value: Math.floor(remaining / 3600) % 24 },
    { label: 'דקות', value: Math.floor(remaining / 60) % 60 },
    { label: 'שניות', value: remaining % 60 },
  ].reverse();

  return <section className="trip-countdown" aria-label="ספירה לאחור לטיול">
    <div className="countdown-intro"><span className="countdown-symbol"><Sparkles size={18} /></span><div><span className="countdown-kicker">THE COUNTDOWN IS ON</span><h2>{remaining > 0 ? 'נותר עוד עד שיוצאים' : hasEnded ? 'איזה טיול היה לנו' : 'הטיול שלנו כבר כאן'}</h2></div></div>
    {remaining > 0 ? <div className="countdown-units" role="timer" aria-label="הזמן שנותר עד לתחילת הטיול">{units.map(unit => <div className="countdown-unit" key={unit.label}><strong>{String(unit.value).padStart(2, '0')}</strong><span>{unit.label}</span></div>)}</div> : <div className="countdown-message">{hasEnded ? 'הזיכרונות נשארים איתנו' : 'זה הזמן ליצור זיכרונות יחד'}</div>}
  </section>;
}

export const App = () => {
  const [trip, setTrip] = useState<Trip>(demoTrip);
  const [tripId, setTripId] = useState(() => new URLSearchParams(location.hash.slice(1)).get('trip') || '');
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>(readSavedTrips);
  const [tripListLoading, setTripListLoading] = useState(false);
  const [tripListError, setTripListError] = useState('');
  const [loading, setLoading] = useState(!!tripId);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState<View>('overview');
  const [selectedDate, setSelectedDate] = useState(demoStart);
  const [eventStartDate, setEventStartDate] = useState(selectedDate);
  const [modal, setModal] = useState<Modal>(null);
  const [editingEvent, setEditingEvent] = useState<TripEvent | null>(null);
  const [eventType, setEventType] = useState<EventType>('activity');
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!modal) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [modal]);

  useEffect(() => {
    if (!tripId) return;
    let active = true;
    fetch(`/api/trips/${tripId}`).then(async response => {
      if (!response.ok) throw new Error('load');
      return response.json() as Promise<Trip>;
    }).then(data => { if (active) { setTrip(data); setSelectedDate(data.start); setSavedTrips(rememberTrip(tripId, data)); } }).catch(() => { if (active) setError('לא הצלחנו לטעון את הטיול. בדקו את הקישור או נסו שוב מאוחר יותר.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tripId]);

  useEffect(() => {
    if (modal !== 'trips') return;
    let active = true;
    setTripListLoading(true);
    setTripListError('');
    fetch('/api/trips').then(async response => {
      if (!response.ok) throw new Error('list');
      return response.json() as Promise<SavedTrip[]>;
    }).then(data => {
      if (!active) return;
      setSavedTrips(data);
      try { localStorage.setItem(savedTripsKey, JSON.stringify(data)); } catch { /* The server list remains usable without local storage. */ }
    }).catch(() => { if (active) setTripListError('לא הצלחנו לטעון את רשימת הטיולים. נסו שוב מאוחר יותר.'); }).finally(() => { if (active) setTripListLoading(false); });
    return () => { active = false; };
  }, [modal]);

  const save = async (next: Trip) => {
    setSaving(true); setError('');
    try {
      const response = await fetch(tripId ? `/api/trips/${tripId}` : '/api/trips', { method: tripId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(tripId ? { data: next, previous: trip } : next) });
      if (response.status === 409) { setError('הטיול עודכן במקום אחר. רעננו את העמוד לפני שמירה נוספת; השינויים בטופס לא נשמרו.'); return false; }
      if (!response.ok) throw new Error('save');
      const savedTripId = tripId || (await response.json() as { id: string }).id;
      if (!tripId) { history.replaceState(null, '', `#trip=${savedTripId}`); setTripId(savedTripId); }
      setSavedTrips(rememberTrip(savedTripId, next));
      setTrip(next); setModal(null); return true;
    } catch { setError('השמירה לא הצליחה. בדקו את החיבור ונסו שוב.'); return false; } finally { setSaving(false); }
  };
  const requireTrip = (nextModal: Modal) => { setError(''); if (!tripId) { setModal('trip'); return; } setModal(nextModal); };
  const openEvent = (event?: TripEvent) => { setEditingEvent(event || null); setEventType(event?.type || 'activity'); setEventStartDate(event?.date || selectedDate); requireTrip('event'); };
  const dates = dateRange(trip.start, trip.end);
  const selectedEvents = trip.events.filter(event => occursOnDate(event, selectedDate)).sort((a, b) => {
    const aUntimedStay = a.type === 'stay' && (!a.time || a.date !== selectedDate);
    const bUntimedStay = b.type === 'stay' && (!b.time || b.date !== selectedDate);
    if (aUntimedStay !== bUntimedStay) return aUntimedStay ? 1 : -1;
    return a.time.localeCompare(b.time);
  });
  const total = trip.events.reduce((sum, event) => sum + event.cost, 0) + trip.expenses.reduce((sum, expense) => sum + expense.cost, 0) + trip.insurance.cost;
  const completed = trip.reminders.filter(reminder => reminder.done).length;
  const navigate = (next: View) => { setView(next); setMenuOpen(false); };
  const share = async () => { try { await navigator.clipboard.writeText(location.href); setCopied(true); window.setTimeout(() => setCopied(false), 2500); } catch { setError('לא ניתן להעתיק אוטומטית. אפשר להעתיק את הקישור משורת הכתובת.'); } };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (modal === 'trip') {
      const start = inputValue(form, 'start'); const end = inputValue(form, 'end');
      if (end < start || dateRange(start, end).length >= 366 && addDays(start, 365) < end) { setError('בחרו טווח תאריכים תקין של עד שנה.'); return; }
      if (tripId && trip.events.some(item => item.date < start || (item.endDate || item.date) > end)) { setError('יש תוכניות מחוץ לטווח החדש. העבירו או מחקו אותן לפני שינוי התאריכים.'); return; }
      const base = tripId ? trip : emptyTrip();
      const next = { ...base, name: inputValue(form, 'name'), destination: inputValue(form, 'destination'), start, end, currency: inputValue(form, 'currency') };
      if (await save(next)) setSelectedDate(start);
    } else if (modal === 'event') {
      const start = inputValue(form, 'date'); const endDateInput = inputValue(form, 'endDate'); const endDate = endDateInput || start;
      if (start < trip.start || start > trip.end || (endDateInput && endDate <= start) || endDate > trip.end) { setError('תאריך הסיום צריך להיות אחרי תאריך ההתחלה ובתוך תאריכי הטיול.'); return; }
      const item: TripEvent = { id: editingEvent?.id || id(), date: start, endDate, time: inputValue(form, 'time'), type: inputValue(form, 'type') as EventType, title: inputValue(form, 'title'), location: inputValue(form, 'location'), cost: numberValue(form, 'cost'), notes: inputValue(form, 'notes') };
      if (await save({ ...trip, events: [...trip.events.filter(existing => existing.id !== item.id), item] })) { setSelectedDate(item.date); setView('calendar'); }
    } else if (modal === 'insurance') {
      await save({ ...trip, insurance: { provider: inputValue(form, 'provider'), policy: inputValue(form, 'policy'), cost: numberValue(form, 'cost'), notes: inputValue(form, 'notes') } });
    } else if (modal === 'cash') {
      await save({ ...trip, cash: { taken: numberValue(form, 'taken'), current: numberValue(form, 'current') } });
    } else if (modal === 'expense') {
      await save({ ...trip, expenses: [...trip.expenses, { id: id(), title: inputValue(form, 'title'), cost: numberValue(form, 'cost') }] });
    } else if (modal === 'reminder') {
      await save({ ...trip, reminders: [...trip.reminders, { id: id(), text: inputValue(form, 'text'), done: false }] });
    }
  };
  const navItems: { key: View; label: string; icon: typeof LayoutGrid }[] = [{ key: 'overview', label: 'מבט כללי', icon: LayoutGrid }, { key: 'calendar', label: 'המסלול שלנו', icon: CalendarDays }, { key: 'budget', label: 'תקציב והוצאות', icon: Wallet }, { key: 'essentials', label: 'דברים חשובים', icon: ClipboardList }, { key: 'packing', label: 'רשימת ציוד', icon: Luggage }];

  if (loading) return <div className="loading-screen"><span className="brand-mark"><Sun size={21} /></span> אורזים את הטיול שלכם...</div>;
  if (tripId && error && trip === demoTrip) return <div className="loading-screen"><p>{error}</p><a href={location.pathname}>לתצוגת הדוגמה</a></div>;

  return <div className="app-shell" dir="rtl">
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark"><Sun size={21} strokeWidth={2.2} /></span><div><strong>ביחד בדרך</strong><small>YOUR LITTLE GETAWAY</small></div></div>
      <div className="side-label">הטיול שלנו</div>
      <nav className="side-nav">{navItems.map(({ key, label, icon: Icon }) => <button key={key} className={view === key ? 'active' : ''} onClick={() => navigate(key)}><Icon size={19} /><span>{label}</span>{view === key && <ChevronLeft className="nav-arrow" size={16} />}</button>)}</nav>
      <div className="sidebar-bottom"><div className="side-postcard"><span className="postcard-sun"><Sun size={23} /></span><strong>איזה כיף שיש<br />למה לחכות.</strong><span>כל הרגעים היפים שלכם,<br />במקום אחד.</span><span className="postcard-line">MADE FOR MEMORIES <Heart size={12} /></span></div><div className="sidebar-footer"><span className="avatar-stack"><i>א</i><i>ב</i></span><span><b>הטיול של שנינו</b><small>ההרפתקה מחכה לכם</small></span><MoreHorizontal size={19} /></div></div>
    </aside>
    <div className="main-area">
      <header className="topbar"><button className="mobile-menu icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="תפריט"><Menu size={21} /></button><div className="breadcrumb"><span>המרחב שלנו</span><ChevronLeft size={14} /><b>{navItems.find(item => item.key === view)?.label}</b></div><div className="top-actions"><button className="icon-button" onClick={() => setModal('trips')} aria-label="הטיולים שלי" title="הטיולים שלי"><Luggage size={18} /></button>{!tripId && <span className="demo-badge">תצוגה לדוגמה</span>}{tripId ? <button className="share-button" onClick={share}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'הקישור הועתק' : 'שיתוף הטיול'}</button> : <button className="share-button" onClick={() => setModal('trip')}><Plus size={16} /> יצירת הטיול שלנו</button>}<span className="top-avatar"><Heart size={16} fill="currentColor" /></span></div></header>
      <main className="content">
        {error && <div className="error-banner" role="alert"><Info size={17} />{error}<button onClick={() => setError('')} aria-label="סגירה"><X size={16} /></button></div>}
        {view === 'packing' && <PackingView bags={trip.packing || []} saving={saving} isDemo={!tripId} onChange={packing => save({ ...trip, packing })} onCreateTrip={() => requireTrip('trip')} />}
        {view === 'overview' && <>
          <div className="welcome-row"><div><div className="overline"><span></span> המקום הקטן שלנו לחלום בגדול</div><h1>איזה כיף, נוסעים ביחד <span className="heading-sun">✳</span></h1><p>כל התוכניות, הרגעים והזיכרונות שבדרך, במקום אחד.</p></div><button className="outline-button desktop-only" onClick={() => requireTrip('trip')}><Pencil size={15} /> עריכת פרטי הטיול</button></div>
          <section className="hero"><div className="hero-content"><span className="hero-tag"><Sparkles size={13} /> THE ADVENTURE BEGINS</span><h2>{trip.name}</h2><p><MapPin size={16} /> {trip.destination || 'היעד הבא שלכם'} <span className="hero-divider">|</span> <CalendarDays size={16} /> {formatDate(trip.start, { day: 'numeric', month: 'short' })} - {formatDate(trip.end, { day: 'numeric', month: 'short', year: 'numeric' })}</p><button onClick={() => navigate('calendar')}>בואו נראה את המסלול <ArrowLeft size={16} /></button></div><div className="hero-caption">A LITTLE ESCAPE, A LOT OF LOVE <Heart size={13} /></div></section>
          <TripCountdown start={trip.start} end={trip.end} />
          <div className="overview-heading"><div><span className="eyebrow">THE GOOD STUFF</span><h2>הטיול שלכם, על קצה המזלג</h2><p>כל מה שצריך לדעת לפני שיוצאים לדרך.</p></div><button className="text-button" onClick={() => navigate('calendar')}>לכל המסלול <ArrowLeft size={16} /></button></div>
          <div className="summary-grid"><button className="summary-item" onClick={() => navigate('calendar')}><span className="summary-icon blue"><CalendarDays size={21} /></span><span><small>משך הטיול</small><strong>{dates.length} ימים של ביחד</strong><em>יש למה לחכות</em></span><ChevronLeft size={17} /></button><button className="summary-item" onClick={() => navigate('budget')}><span className="summary-icon sand"><Wallet size={21} /></span><span><small>הוצאות מתוכננות</small><strong dir="auto">{money(total, trip.currency)}</strong><em>כל ההוצאות במקום אחד</em></span><ChevronLeft size={17} /></button><button className="summary-item" onClick={() => navigate('essentials')}><span className="summary-icon coral"><CheckCircle2 size={21} /></span><span><small>דברים לזכור</small><strong>{trip.reminders.length - completed} נשארו ברשימה</strong><em>{completed} כבר מאחורינו</em></span><ChevronLeft size={17} /></button></div>
          <div className="dashboard-grid"><section className="dashboard-section"><div className="section-title"><div><span className="eyebrow">LET'S MAKE PLANS</span><h2>הימים היפים שלנו</h2><p>המסלול שלכם מתחיל כאן</p></div><button className="text-button" onClick={() => navigate('calendar')}>לכל הימים <ArrowLeft size={16} /></button></div><div className="day-preview">{dates.slice(0, 5).map((date, index) => { const events = trip.events.filter(item => occursOnDate(item, date)); return <button key={date} className={`preview-day ${index === 0 ? 'first' : ''}`} onClick={() => { setSelectedDate(date); setModal('day'); }}><small>יום {index + 1}</small><strong>{formatDate(date, { day: 'numeric' })}</strong><span>{formatDate(date, { month: 'short' })}</span><div className="mini-icons">{events.length ? [...new Set(events.map(item => item.type))].slice(0, 3).map(type => { const Icon = eventTypes[type].icon; return <Icon key={type} size={14} />; }) : <span>·</span>}</div></button>; })}</div></section><section className="dashboard-section reminders-preview"><div className="section-title"><div><span className="eyebrow">DON'T FORGET</span><h2>קטנות לפני שיוצאים</h2><p>כדי שתוכלו לצאת בראש שקט</p></div><button className="small-circle" onClick={() => requireTrip('reminder')} aria-label="הוספת תזכורת"><Plus size={18} /></button></div><div className="reminder-list">{trip.reminders.slice(0, 3).map(reminder => <button className="reminder-row" key={reminder.id} onClick={() => { if (!tripId) { setModal('trip'); return; } void save({ ...trip, reminders: trip.reminders.map(item => item.id === reminder.id ? { ...item, done: !item.done } : item) }); }}>{reminder.done ? <CheckCircle2 size={19} className="checked" /> : <Circle size={19} />}<span className={reminder.done ? 'done' : ''}>{reminder.text}</span></button>)}{!trip.reminders.length && <p className="empty-line">מקום לכל הדברים שלא רוצים לשכוח.</p>}</div><button className="text-button reminder-link" onClick={() => navigate('essentials')}>לרשימה המלאה <ArrowLeft size={15} /></button></section></div>
          <div className="little-note"><Sparkles size={16} /> עוד קצת, ואתם בדרך לזיכרונות הכי יפים שלכם <Heart size={14} /></div>
        </>}
        {view === 'calendar' && <><div className="page-heading"><div><span className="eyebrow">DAY BY DAY</span><h1>המסלול שלנו</h1><p>כל יום הוא התחלה של סיפור חדש.</p></div><button className="primary-button" onClick={() => openEvent()}><Plus size={18} /> הוספת תוכנית</button></div><div className="trip-strip"><span className="strip-icon"><CalendarDays size={21} /></span><div><strong>{trip.name}</strong><small>{formatDate(trip.start, { day: 'numeric', month: 'long' })} - {formatDate(trip.end, { day: 'numeric', month: 'long', year: 'numeric' })} · {dates.length} ימים</small></div><button className="icon-button" onClick={() => requireTrip('trip')} aria-label="עריכת פרטי הטיול"><Pencil size={17} /></button></div><div className="calendar-layout"><section><div className="section-title compact"><div><span className="eyebrow">YOUR ITINERARY</span><h2>בוחרים יום</h2></div></div><div className="calendar-days">{dates.map((date, index) => { const events = trip.events.filter(item => occursOnDate(item, date)); return <button className={`calendar-day ${selectedDate === date ? 'selected' : ''}`} key={date} onClick={() => setSelectedDate(date)}><span>יום {index + 1}</span><strong>{formatDate(date, { day: 'numeric' })}</strong><small>{formatDate(date, { month: 'short' })}</small><div>{[...new Set(events.map(item => item.type))].slice(0, 4).map(type => { const Icon = eventTypes[type].icon; return <Icon key={type} size={15} />; })}</div></button>; })}</div></section><section className="day-details"><div className="day-detail-heading"><div><span className="eyebrow">THE PLAN FOR TODAY</span><h2>יום {dates.indexOf(selectedDate) + 1}</h2><p>{formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><button className="small-circle" onClick={() => openEvent()} aria-label="הוספת תוכנית ליום"><Plus size={19} /></button></div>{selectedEvents.length ? <div className="event-list">{selectedEvents.map(item => { const type = eventTypes[item.type]; const Icon = type.icon; return <article className="event-row" key={item.id}><span className={`summary-icon ${type.color}`}><Icon size={20} /></span><div className="event-main"><span className="event-meta">{type.label}{item.time && (item.type !== "stay" || item.date === selectedDate) && ` · ${item.type === "stay" ? "צ׳ק אין " : ""}${item.time}`}</span><h3>{item.title}</h3>{item.location && <p><MapPin size={14} />{item.location}</p>}{item.notes && <p className="event-notes">{item.notes}</p>}{item.cost > 0 && <span className="event-cost">{money(item.cost, trip.currency)}</span>}</div><button className="icon-button" onClick={() => openEvent(item)} aria-label={`עריכת ${item.title}`}><Pencil size={16} /></button></article>; })}</div> : <div className="empty-state"><span><Sun size={25} /></span><strong>יום פתוח להפתעות</strong><p>עוד אין תוכניות ליום הזה. מה מתחשק לכם לעשות?</p><button className="text-button" onClick={() => openEvent()}>הוספת תוכנית <ArrowLeft size={15} /></button></div>}</section></div></>}
        {view === 'budget' && <><div className="page-heading"><div><span className="eyebrow">TRAVEL BUDGET</span><h1>תקציב והוצאות</h1><p>פחות חישובים, יותר מקום ליהנות.</p></div><button className="primary-button" onClick={() => requireTrip('expense')}><Plus size={18} /> הוספת הוצאה</button></div><div className="budget-hero"><div><span className="eyebrow">THE BIG PICTURE</span><p>סך ההוצאות שהזנתם</p><strong dir="auto">{money(total, trip.currency)}</strong><small>כולל תוכניות, ביטוח והוצאות נוספות</small></div><span className="budget-art"><Wallet size={48} strokeWidth={1.2} /></span></div><div className="budget-columns"><section className="dashboard-section"><div className="section-title"><div><span className="eyebrow">EXPENSES</span><h2>לאן הכסף הולך?</h2></div><button className="small-circle" onClick={() => requireTrip('expense')} aria-label="הוספת הוצאה"><Plus size={18} /></button></div><div className="expense-list">{trip.events.filter(item => item.cost > 0).map(item => { const Icon = eventTypes[item.type].icon; return <div className="expense-row" key={item.id}><span className={`summary-icon ${eventTypes[item.type].color}`}><Icon size={18} /></span><div><strong>{item.title}</strong><small>{eventTypes[item.type].label} · {formatDate(item.date, { day: 'numeric', month: 'short' })}</small></div><b dir="auto">{money(item.cost, trip.currency)}</b></div>; })}{trip.insurance.cost > 0 && <div className="expense-row"><span className="summary-icon green"><ShieldCheck size={18} /></span><div><strong>ביטוח נסיעות</strong><small>{trip.insurance.provider}</small></div><b dir="auto">{money(trip.insurance.cost, trip.currency)}</b></div>}{trip.expenses.map(item => <div className="expense-row" key={item.id}><span className="summary-icon sand"><CreditCard size={18} /></span><div><strong>{item.title}</strong><small>הוצאה נוספת</small></div><b dir="auto">{money(item.cost, trip.currency)}</b><button className="icon-button delete-small" onClick={() => { if (!tripId) { setModal('trip'); return; } if (confirm('למחוק את ההוצאה?')) void save({ ...trip, expenses: trip.expenses.filter(expense => expense.id !== item.id) }); }} aria-label={`מחיקת ${item.title}`}><Trash2 size={15} /></button></div>)}{total === 0 && <p className="empty-line">ההוצאות שתוסיפו יופיעו כאן.</p>}</div></section><section className="dashboard-section cash-section"><div className="section-title"><div><span className="eyebrow">CASH ON HAND</span><h2>מזומן לדרך</h2><p>תמיד טוב לדעת מה נשאר בארנק.</p></div><button className="icon-button" onClick={() => requireTrip('cash')} aria-label="עריכת מזומן"><Pencil size={17} /></button></div><div className="cash-values"><div><span>לקחנו איתנו</span><strong dir="auto">{money(trip.cash.taken, trip.currency)}</strong></div><ArrowDownLeft size={18} /><div><span>נשאר עלינו</span><strong dir="auto">{money(trip.cash.current, trip.currency)}</strong></div></div><button className="outline-button" onClick={() => requireTrip('cash')}>עדכון מזומן <ArrowLeft size={15} /></button><p className="cash-hint">המזומן למעקב בלבד ואינו מתווסף לסך ההוצאות.</p></section></div></>}
        {view === 'essentials' && <><div className="page-heading"><div><span className="eyebrow">ALL THE LITTLE THINGS</span><h1>דברים חשובים</h1><p>כל הפרטים הקטנים שעושים שקט גדול.</p></div></div><div className="essentials-grid"><section className="dashboard-section insurance-section"><div className="section-title"><div><span className="eyebrow">TRAVEL INSURANCE</span><h2>ביטוח נסיעות</h2><p>שומרים את כל הפרטים החשובים קרוב.</p></div><span className="summary-icon green"><ShieldCheck size={22} /></span></div>{trip.insurance.provider ? <div className="insurance-details"><div><small>חברת הביטוח</small><strong>{trip.insurance.provider}</strong></div><div><small>מספר פוליסה</small><strong>{trip.insurance.policy || 'לא הוזן'}</strong></div><div><small>עלות</small><strong>{money(trip.insurance.cost, trip.currency)}</strong></div>{trip.insurance.notes && <div><small>דגשים</small><strong>{trip.insurance.notes}</strong></div>}</div> : <p className="empty-line">עוד לא הוספתם פרטי ביטוח.</p>}<button className="outline-button" onClick={() => requireTrip('insurance')}><Pencil size={15} /> {trip.insurance.provider ? 'עריכת פרטים' : 'הוספת ביטוח'}</button></section><section className="dashboard-section checklist-section"><div className="section-title"><div><span className="eyebrow">BEFORE WE GO</span><h2>לא לשכוח</h2><p>{completed} מתוך {trip.reminders.length} דברים כבר מוכנים</p></div><button className="small-circle" onClick={() => requireTrip('reminder')} aria-label="הוספת תזכורת"><Plus size={18} /></button></div><div className="reminder-list">{trip.reminders.map(reminder => <div className="checklist-row" key={reminder.id}><button className="reminder-row" onClick={() => { if (!tripId) { setModal('trip'); return; } void save({ ...trip, reminders: trip.reminders.map(item => item.id === reminder.id ? { ...item, done: !item.done } : item) }); }}>{reminder.done ? <CheckCircle2 size={20} className="checked" /> : <Circle size={20} />}<span className={reminder.done ? 'done' : ''}>{reminder.text}</span></button><button className="icon-button delete-small" onClick={() => { if (!tripId) { setModal('trip'); return; } void save({ ...trip, reminders: trip.reminders.filter(item => item.id !== reminder.id) }); }} aria-label={`מחיקת ${reminder.text}`}><Trash2 size={15} /></button></div>)}{!trip.reminders.length && <p className="empty-line">הרשימה שלכם מחכה לפריט הראשון.</p>}</div><button className="text-button reminder-link" onClick={() => requireTrip('reminder')}><Plus size={16} /> הוספת תזכורת</button></section></div><div className="privacy-note"><ShieldCheck size={18} /><span><strong>רגע של פרטיות:</strong> כל מי שיש לו את הקישור הפרטי יכול לצפות בטיול ולערוך אותו. שתפו אותו רק עם מי שאתם סומכים עליו.</span></div></>}
      </main>
      <footer className="footer"><span>MADE FOR YOUR NEXT CHAPTER</span><span>נוצר באהבה לרגעים שבדרך <Heart size={13} /></span></footer>
    </div>
    <nav className="mobile-nav">{navItems.map(({ key, label, icon: Icon }) => <button key={key} className={view === key ? 'active' : ''} onClick={() => navigate(key)}><Icon size={20} /><span>{label}</span></button>)}</nav>
    {modal === 'day' && <ModalShell title={`יום ${dates.indexOf(selectedDate) + 1}`} subtitle={formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })} close={() => { setModal(null); setError(''); }}><div className="modal-form">{selectedEvents.length ? <div className="event-list">{selectedEvents.map(item => { const type = eventTypes[item.type]; const Icon = type.icon; return <div className="event-row" key={item.id}><span className={`summary-icon ${type.color}`}><Icon size={18} /></span><div className="event-main"><h3>{item.title}</h3><p className="event-meta">{type.label} · {item.time || 'ללא שעה'}</p>{item.location && <p className="event-meta">{item.location}</p>}{item.notes && <p className="event-notes">{item.notes}</p>}</div>{item.cost > 0 && <b className="event-cost" dir="auto">{money(item.cost, trip.currency)}</b>}</div>; })}</div> : <p className="empty-line">עדיין אין תוכניות ליום הזה.</p>}</div></ModalShell>}
    {modal === 'trips' && <ModalShell title="הטיולים שלי" subtitle="כל הטיולים ששמורים בשרת" close={() => setModal(null)}><div className="modal-form">{tripListLoading && <p className="empty-line">טוענים את הטיולים...</p>}{tripListError && <p className="form-error" role="alert">{tripListError}</p>}{savedTrips.length ? <div className="event-list">{savedTrips.map(savedTrip => <button type="button" className="event-row" key={savedTrip.id} onClick={() => { setLoading(true); setError(''); setModal(null); history.replaceState(null, '', `#trip=${savedTrip.id}`); setTripId(savedTrip.id); }}><span className="summary-icon blue"><Luggage size={18} /></span><span className="event-main"><strong>{savedTrip.name}</strong><span className="event-meta">{savedTrip.destination} · {formatDate(savedTrip.start, { day: 'numeric', month: 'short' })} - {formatDate(savedTrip.end, { day: 'numeric', month: 'short', year: 'numeric' })}</span></span><ChevronLeft size={17} /></button>)}</div> : !tripListLoading && !tripListError && <p className="empty-line">עדיין לא נוצרו טיולים.</p>}<div className="form-actions"><button type="button" className="outline-button" onClick={() => setModal(null)}>סגירה</button><button type="button" className="primary-button" onClick={() => setModal('trip')}><Plus size={16} /> יצירת טיול</button></div></div></ModalShell>}
    {modal && modal !== 'day' && modal !== 'trips' && <ModalShell title={{ trip: tripId ? 'פרטי הטיול' : 'מתחילים לתכנן', event: editingEvent ? 'עריכת תוכנית' : 'מוסיפים תוכנית', insurance: 'ביטוח נסיעות', cash: 'מזומן לדרך', expense: 'הוצאה נוספת', reminder: 'משהו לזכור' }[modal]} subtitle={modal === 'trip' && !tripId ? 'מכאן מתחילה ההרפתקה שלכם. תצוגת הדוגמה לא תישמר.' : undefined} close={() => { setModal(null); setError(''); }}><form onSubmit={submit} className="modal-form">
      {modal === 'trip' && <><label>שם הטיול<input name="name" required maxLength={80} defaultValue={tripId ? trip.name : 'הטיול שלנו'} /></label><label>לאן נוסעים?<input name="destination" required maxLength={100} defaultValue={tripId ? trip.destination : ''} placeholder="למשל, יוון והאיים" /></label><div className="form-grid"><label>יוצאים לדרך<input name="start" type="date" required defaultValue={trip.start} /></label><label>חוזרים הביתה<input name="end" type="date" required defaultValue={trip.end} /></label></div><label>מטבע למעקב הוצאות<select name="currency" defaultValue={trip.currency}><option value="EUR">אירו (EUR)</option><option value="USD">דולר (USD)</option><option value="ILS">שקל (ILS)</option><option value="GBP">ליש״ט (GBP)</option><option value="THB">באט תאילנדי (THB)</option></select></label>{tripId && <p className="form-hint">שינוי המטבע אינו ממיר סכומים קיימים. כדי לצמצם תאריכים, יש להעביר תחילה תוכניות שמחוץ לטווח.</p>}</>}
      {modal === 'event' && <>
        <label>מה התוכנית?<input name="title" required maxLength={100} defaultValue={editingEvent?.title} placeholder="למשל, טיסה לאתונה" /></label>
        <label>סוג התוכנית<select name="type" value={eventType} onChange={event => setEventType(event.target.value as EventType)}>{Object.entries(eventTypes).map(([key, value]) => <option value={key} key={key}>{value.label}</option>)}</select></label>
        <div className="form-grid event-form-grid">
          <label>תאריך התחלה<input name="date" type="date" required min={trip.start} max={trip.end} value={eventStartDate} onChange={event => setEventStartDate(event.target.value)} /></label>
          <label>תאריך סיום (לא חובה)<input name="endDate" type="date" min={addDays(eventStartDate, 1)} max={trip.end} defaultValue={editingEvent?.endDate && editingEvent.endDate > editingEvent.date ? editingEvent.endDate : ''} /></label>
        </div>
        <div className="form-grid event-form-grid">
          <label>{eventType === 'stay' ? 'שעת צ׳ק אין' : 'שעה'}<input name="time" type="time" defaultValue={editingEvent?.time} /></label>
          <label>עלות כוללת ({trip.currency})<input name="cost" type="number" min="0" step="0.01" defaultValue={editingEvent?.cost || ''} placeholder="0" /></label>
        </div>
        {editingEvent?.endDate && editingEvent.endDate !== editingEvent.date && <p className="form-hint">עריכה או מחיקה ישפיעו על התוכנית בכל הימים שלה.</p>}
        <label>מיקום או מסלול<input name="location" maxLength={150} defaultValue={editingEvent?.location} placeholder="איפה נפגשים?" /></label>
        <label>פרטים שכדאי לזכור<textarea name="notes" rows={3} maxLength={1000} defaultValue={editingEvent?.notes} placeholder="מספר הזמנה, כתובת או כל דבר אחר" /></label>
      </>}
      {modal === 'insurance' && <><label>חברת הביטוח<input name="provider" maxLength={100} defaultValue={trip.insurance.provider} /></label><label>מספר פוליסה<input name="policy" maxLength={100} defaultValue={trip.insurance.policy} /></label><label>עלות ({trip.currency})<input name="cost" type="number" min="0" step="0.01" defaultValue={trip.insurance.cost || ''} /></label><label>דגשים ופרטים חשובים<textarea name="notes" rows={3} maxLength={1000} defaultValue={trip.insurance.notes} /></label></>}
      {modal === 'cash' && <><label>כמה מזומן לקחנו? ({trip.currency})<input name="taken" type="number" min="0" step="0.01" defaultValue={trip.cash.taken} /></label><label>כמה נשאר עלינו? ({trip.currency})<input name="current" type="number" min="0" step="0.01" defaultValue={trip.cash.current} /></label></>}
      {modal === 'expense' && <><label>על מה ההוצאה?<input name="title" required maxLength={100} placeholder="למשל, ארוחות" /></label><label>סכום ({trip.currency})<input name="cost" required type="number" min="0" step="0.01" placeholder="0" /></label></>}
      {modal === 'reminder' && <label>מה כדאי לזכור?<input name="text" required maxLength={150} placeholder="למשל, לבדוק את תוקף הדרכונים" /></label>}
      {error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions">{modal === 'event' && editingEvent && <button type="button" className="delete-button" onClick={() => { if (confirm('למחוק את התוכנית?')) void save({ ...trip, events: trip.events.filter(item => item.id !== editingEvent.id) }); }}><Trash2 size={16} /> מחיקה</button>}<button type="button" className="outline-button" onClick={() => { setModal(null); setError(''); }}>ביטול</button><button type="submit" disabled={saving} className="primary-button">{saving ? 'שומרים...' : modal === 'trip' && !tripId ? 'יוצרים טיול' : 'שמירה'} <ArrowLeft size={16} /></button></div>
    </form></ModalShell>}
  </div>;
};