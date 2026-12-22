import { appointments } from '../../server-deploy/public/labels-es.json';
import { speciesLabel } from '../lib/species.js';
import React, { useEffect, useState, useCallback, useMemo, useRef, useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal.jsx';
import SearchSelect from '../components/SearchSelect.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';

const appointmentLabel = (name) => Object.hasOwn(appointments, name) ? appointments[name] : name;
const SPECIES = ['Chien', 'Chat', 'Lapin', 'NAC', 'Oiseau', 'Reptile', 'Cheval', 'Autre'];

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay() || 7;
  if (day !== 1) d.setDate(d.getDate() - (day - 1));
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function fmtWeekDay(d) {
  return d.toLocaleDateString('es-AR', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

function fmtDayLong(d) {
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}

function isoLocal(date) {
  const tz = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tz).toISOString().slice(0, 16);
}

function pad(n) { return String(n).padStart(2, '0'); }

const KIND_LABELS = {
  lunch: '🍽 Pausa para almorzar',
  vacation: '🌴 Vacaciones',
  training: '📚 Capacitación',
  off: '⛔ No disponible',
  other: '⏸ Bloqueado',
};

// Couleur d'un vétérinaire dans l'agenda (ordre de création des comptes).
const VET_COLORS = ['#2563eb', '#db2777', '#059669', '#d97706', '#7c3aed', '#0891b2', '#dc2626', '#4d7c0f'];
const VET_STORAGE_KEY = 'colveto.agendaVets';

function vetInitials(name) {
  return (name || '').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3).toUpperCase();
}

function loadStoredVets() {
  try { const v = JSON.parse(localStorage.getItem(VET_STORAGE_KEY) || 'null'); return Array.isArray(v) ? v : null; }
  catch { return null; }
}

// Motif affiché dans une case d'agenda : le type de RDV, complété par le motif
// libre quand il en dit plus. Le texte « Réservation en ligne par … » est le
// remplissage automatique du formulaire public : il n'apporte rien ici.
function apptMotif(appt) {
  const typeLabel = appointmentLabel(appt.typeName || appt.title || '').trim();
  const reason = (appt.reason || '').trim();
  const extra = /^R[ée]servation en ligne par /i.test(reason) ? '' : reason;
  if (!extra || extra === typeLabel) return typeLabel;
  return typeLabel ? `${typeLabel} · ${extra}` : extra;
}

export default function Calendar() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [view, setView] = useState(() => (window.innerWidth < 768 ? 'day' : 'week')); // 'week' or 'day'
  const [refDate, setRefDate] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [types, setTypes] = useState([]);
  const [owners, setOwners] = useState([]);
  const [patients, setPatients] = useState([]);
  const [settings, setSettings] = useState({});
  const [showApptModal, setShowApptModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [editingBlock, setEditingBlock] = useState(null);
  const [newOwner, setNewOwner] = useState(null);
  const [newPatient, setNewPatient] = useState(null);
  // Vétérinaires ayant un agenda, et ceux dont on affiche l'agenda.
  const [vets, setVets] = useState([]);
  const [shownVetIds, setShownVetIds] = useState([]);

  const openHour = parseInt(settings.cabinetOpenHour || '9', 10);
  const closeHour = parseInt(settings.cabinetCloseHour || '18', 10);
  const slotMinutes = parseInt(settings.cabinetSlotMinutes || '15', 10);

  const days = useMemo(() => {
    if (view === 'day') return [startOfDay(refDate)];
    const ws = startOfWeek(refDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(ws);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [view, refDate]);

  const slotsPerHour = Math.floor(60 / slotMinutes);
  const totalSlots = (closeHour - openHour) * slotsPerHour;

  // Whatever the granularity, the grid should fill exactly the space available
  // below the toolbar down to the legend (or the bottom of the page) — never
  // taller (forcing a scrollbar) nor shorter (leaving blank space). We measure
  // that space live and derive the per-slot pixel height from it, instead of
  // using a fixed constant.
  const cardRef = useRef(null);
  const headerCellRef = useRef(null);
  const legendRef = useRef(null);
  const [dynamicSlotPx, setDynamicSlotPx] = useState(null);

  useLayoutEffect(() => {
    const card = cardRef.current;
    const headerCell = headerCellRef.current;
    if (!card || !headerCell) return;
    const mainEl = card.closest('.main');
    if (!mainEl) return;

    function recompute() {
      // Below 769px the layout switches to a normally-scrolling page (see the
      // 768px breakpoint in index.css) — .main no longer has a fixed height,
      // so there's nothing meaningful to fill. Fall back to the old constants.
      if (window.innerWidth <= 768) { setDynamicSlotPx(null); return; }
      const mainRect = mainEl.getBoundingClientRect();
      const mainPaddingBottom = parseFloat(getComputedStyle(mainEl).paddingBottom) || 0;
      const cardTop = card.getBoundingClientRect().top;
      const headerH = headerCell.getBoundingClientRect().height;
      const legendBlock = legendRef.current ? legendRef.current.getBoundingClientRect().height + 8 /* .mt-2 */ : 0;
      const available = mainRect.bottom - mainPaddingBottom - cardTop - headerH - legendBlock;
      if (available > 0 && totalSlots > 0) setDynamicSlotPx(available / totalSlots);
    }

    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(mainEl);
    window.addEventListener('resize', recompute);
    return () => { ro.disconnect(); window.removeEventListener('resize', recompute); };
  }, [totalSlots, types.length, view, vets.length]);

  // Pixel-perfect nudge: box-model details we don't hand-derive above (card
  // border, collapsed margins, subpixel rounding) can leave a few px of
  // residual over/underflow after that estimate. Measure it once the grid has
  // actually re-rendered and correct for exactly that amount. Self-limiting:
  // once overflow is ~0 the condition is false and no further update happens.
  useLayoutEffect(() => {
    if (dynamicSlotPx == null) return;
    const mainEl = cardRef.current?.closest('.main');
    if (!mainEl || window.innerWidth <= 768) return;
    const overflow = mainEl.scrollHeight - mainEl.clientHeight;
    if (Math.abs(overflow) > 0.5 && totalSlots > 0) {
      setDynamicSlotPx((prev) => Math.max(1, prev - overflow / totalSlots));
    }
  }, [dynamicSlotPx, totalSlots]);

  const slotPx = dynamicSlotPx || (view === 'day' ? 22 : 14);

  const load = useCallback(async () => {
    const start = startOfDay(days[0]);
    const end = new Date(days[days.length - 1]);
    end.setHours(23, 59, 59, 999);

    const [appts, blks] = await Promise.all([
      window.api.appointments.list({ startDate: start.toISOString(), endDate: end.toISOString() }),
      window.api.timeBlocks.list({ startDate: start.toISOString(), endDate: end.toISOString() }),
    ]);
    setAppointments(appts);
    setBlocks(blks);
  }, [days]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    window.api.appointmentTypes.list().then((list) => setTypes(list.map((t) => ({ ...t, name: appointmentLabel(t.name) }))));
    window.api.owners.list().then(setOwners);
    window.api.patients.list().then(setPatients);
    window.api.settings.get().then(setSettings);
    window.api.vets.list().then((list) => {
      setVets(list);
      const ids = list.map((v) => v.id);
      const stored = (loadStoredVets() || []).filter((id) => ids.includes(id));
      // Par défaut : son propre agenda si on est vétérinaire, sinon tous.
      setShownVetIds(stored.length ? stored : (ids.includes(user?.id) ? [user.id] : ids));
    }).catch(() => {});
  }, []);

  const multiVet = vets.length > 1;
  const vetById = useMemo(() => Object.fromEntries(vets.map((v, i) => [v.id, { ...v, color: VET_COLORS[i % VET_COLORS.length] }])), [vets]);
  // Avec un seul vétérinaire, pas de filtre : tout s'affiche.
  const isShown = (vetId) => !multiVet || !vetId || shownVetIds.includes(vetId);
  const toggleVet = (id) => setShownVetIds((prev) => {
    const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
    try { localStorage.setItem(VET_STORAGE_KEY, JSON.stringify(next)); } catch { /* stockage indisponible */ }
    return next;
  });
  const defaultVetId = () => {
    if (vets.some((v) => v.id === user?.id)) return user.id;
    const shown = vets.filter((v) => shownVetIds.includes(v.id));
    return (shown.length === 1 ? shown[0] : vets[0])?.id || '';
  };

  // Compute event placement
  function eventsForDay(day) {
    const dayStart = startOfDay(day);
    const dayEnd = new Date(day); dayEnd.setHours(23, 59, 59, 999);
    const items = [];

    for (const a of appointments) {
      if (!isShown(a.vetId)) continue;
      const start = new Date(a.startTime);
      const end = new Date(a.endTime);
      if (end < dayStart || start > dayEnd) continue;
      items.push({ ...a, kind: 'appointment' });
    }

    // Expand blocks (recurring + single)
    for (const b of blocks) {
      if (!isShown(b.vetId)) continue;
      const occurrences = expandBlock(b, day);
      for (const occ of occurrences) {
        items.push({ ...b, kind: 'block', startTime: occ.start.toISOString(), endTime: occ.end.toISOString() });
      }
    }
    return items;
  }

  function eventStyle(event, day) {
    const dayStart = startOfDay(day);
    const start = new Date(event.startTime);
    const end = new Date(event.endTime);
    const startInMins = Math.max(0, (start - dayStart) / 60000 - openHour * 60);
    const endInMins = Math.min((closeHour - openHour) * 60, (end - dayStart) / 60000 - openHour * 60);
    const top = (startInMins / slotMinutes) * (slotPx);
    const height = Math.max(slotPx * 0.8, ((endInMins - startInMins) / slotMinutes) * slotPx - 1);
    return { top: `${top}px`, height: `${height}px` };
  }

  const openNewAppt = (date, hour, minute = 0) => {
    const start = new Date(date);
    start.setHours(hour, minute, 0, 0);
    const end = new Date(start);
    end.setMinutes(end.getMinutes() + 30);
    setEditingAppt({
      startTime: isoLocal(start),
      endTime: isoLocal(end),
      title: '',
      reason: '',
      ownerId: '',
      patientId: '',
      vetId: defaultVetId(),
      status: 'scheduled',
      appointmentTypeId: types[0]?.id || '',
    });
    setShowApptModal(true);
  };

  const openEditAppt = (appt) => {
    setEditingAppt({
      ...appt,
      startTime: isoLocal(new Date(appt.startTime)),
      endTime: isoLocal(new Date(appt.endTime)),
      ownerId: appt.ownerId || '',
      patientId: appt.patientId || '',
      appointmentTypeId: appt.appointmentTypeId || '',
      vetId: appt.vetId || '',
    });
    setShowApptModal(true);
  };

  const onTypeChange = (typeId) => {
    const t = types.find((x) => x.id === typeId);
    if (!t) { setEditingAppt({ ...editingAppt, appointmentTypeId: typeId }); return; }
    const start = new Date(editingAppt.startTime);
    const end = new Date(start);
    end.setMinutes(end.getMinutes() + (t.defaultDuration || 30));
    setEditingAppt({
      ...editingAppt,
      appointmentTypeId: typeId,
      title: editingAppt.title || t.name,
      endTime: isoLocal(end),
    });
  };

  const saveAppt = async () => {
    const data = {
      ...editingAppt,
      startTime: new Date(editingAppt.startTime).toISOString(),
      endTime: new Date(editingAppt.endTime).toISOString(),
      ownerId: editingAppt.ownerId || null,
      patientId: editingAppt.patientId || null,
      appointmentTypeId: editingAppt.appointmentTypeId || null,
      vetId: editingAppt.vetId || null,
    };
    if (vets.length > 0 && !data.vetId) { showToast('Elegí el veterinario', 'error'); return; }
    try {
      if (editingAppt.id) await window.api.appointments.update(editingAppt.id, data);
      else {
        const created = await window.api.appointments.create({ ...data, createdBy: user?.id });
        if (created?.confirmationError) showToast(created.confirmationError, 'error');
        else if (created?.confirmationSentTo) showToast('Confirmación Enviada a ' + created.confirmationSentTo, 'success');
      }
    } catch (e) {
      // Motif refusé pour un client adressé par otro profesional, entre autres.
      showToast(e.message, 'error');
      return;
    }
    setShowApptModal(false);
    setEditingAppt(null);
    load();
  };

  const removeAppt = async () => {
    if (!confirm('¿Eliminar este turno?')) return;
    await window.api.appointments.delete(editingAppt.id);
    setShowApptModal(false);
    load();
  };

  const sendReminderNow = async () => {
    try {
      const result = await window.api.reminders.sendNow(editingAppt.id);
      if (result.ok) showToast('Correo de recordatorio enviado ✓', 'success');
      else showToast('Error : ' + (result.error || 'error desconocido'), 'error');
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  const openNewBlock = () => {
    const start = new Date(refDate);
    start.setHours(12, 0, 0, 0);
    const end = new Date(start);
    end.setHours(14, 0, 0, 0);
    setEditingBlock({
      startTime: isoLocal(start),
      endTime: isoLocal(end),
      title: 'Pausa para almorzar',
      kind: 'lunch',
      recurrence: '',
      description: '',
      vetId: '',
    });
    setShowBlockModal(true);
  };

  const openEditBlock = (block) => {
    setEditingBlock({
      ...block,
      startTime: isoLocal(new Date(block.startTime)),
      endTime: isoLocal(new Date(block.endTime)),
      recurrence: block.recurrence || '',
      vetId: block.vetId || '',
    });
    setShowBlockModal(true);
  };

  const saveBlock = async () => {
    const data = {
      ...editingBlock,
      startTime: new Date(editingBlock.startTime).toISOString(),
      endTime: new Date(editingBlock.endTime).toISOString(),
      recurrence: editingBlock.recurrence || null,
      vetId: editingBlock.vetId || null,
    };
    if (editingBlock.id) await window.api.timeBlocks.update(editingBlock.id, data);
    else await window.api.timeBlocks.create(data);
    setShowBlockModal(false);
    setEditingBlock(null);
    load();
  };

  const removeBlock = async () => {
    if (!confirm('¿Eliminar este bloqueo?')) return;
    await window.api.timeBlocks.delete(editingBlock.id);
    setShowBlockModal(false);
    load();
  };

  const filteredPatients = patients.filter(
    (p) => !editingAppt?.ownerId || p.ownerId === editingAppt.ownerId
  );

  // Client adressé par otro profesional : on ne lui propose que les motifs autorisés
  // (réglage « Référés » des Paramètres), pour qu'il ne prenne pas un rendez-vous
  // de médecine générale. Le serveur applique la même règle.
  const referredAllowedIds = (settings.referredAllowedTypeIds || '')
    .split(',').map((x) => x.trim()).filter(Boolean);
  const apptOwner = editingAppt?.ownerId
    ? owners.find((o) => o.id === editingAppt.ownerId)
    : null;
  const typeRestricted = !!(apptOwner?.referredByVet && referredAllowedIds.length > 0);
  const selectableTypes = typeRestricted
    ? types.filter((t) => referredAllowedIds.includes(t.id))
    : types;

  // Strip accents + lowercase + trim so "Rex", "rex ", "Réx" all match
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  const findOwnerIn = (list, firstName, lastName) => {
    const f = norm(firstName), l = norm(lastName);
    if (!f && !l) return null;
    return list.find((o) => norm(o.firstName) === f && norm(o.lastName) === l) || null;
  };

  const findPatientIn = (list, ownerId, name) => {
    const n = norm(name);
    if (!n || !ownerId) return null;
    return list.find((p) => p.ownerId === ownerId && norm(p.name) === n) || null;
  };

  const openNewOwner = async (prefillName = '') => {
    // Refresh first to avoid a stale list
    const fresh = await window.api.owners.list();
    setOwners(fresh);
    const parts = prefillName.split(' ').filter(Boolean);
    const guessLast = parts[0] || prefillName;
    const guessFirst = parts.length > 1 ? parts.slice(1).join(' ') : '';
    const existing = findOwnerIn(fresh, guessFirst, guessLast)
                  || findOwnerIn(fresh, guessLast, guessFirst); // try swapped too
    if (existing) {
      showToast(`Propietario ${existing.lastName} ${existing.firstName} ya guardado — seleccionado`, 'success');
      setEditingAppt({ ...editingAppt, ownerId: existing.id, patientId: '' });
      return;
    }
    setNewOwner({
      firstName: guessFirst,
      lastName: guessLast,
      email: '', phone: '', address: '', city: '', postalCode: '', notes: '',
    });
  };

  const saveNewOwner = async () => {
    if (!newOwner.firstName?.trim() || !newOwner.lastName?.trim()) {
      showToast('Se requieren nombre y apellido', 'error');
      return;
    }
    const fresh = await window.api.owners.list();
    setOwners(fresh);
    const existing = findOwnerIn(fresh, newOwner.firstName, newOwner.lastName);
    if (existing) {
      showToast(`Propietario ${existing.lastName} ${existing.firstName} ya guardado — seleccionado`, 'success');
      setEditingAppt({ ...editingAppt, ownerId: existing.id, patientId: '' });
      setNewOwner(null);
      return;
    }
    try {
      const created = await window.api.owners.create(newOwner);
      const list = await window.api.owners.list();
      setOwners(list);
      setEditingAppt({ ...editingAppt, ownerId: created.id, patientId: '' });
      setNewOwner(null);
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  const openNewPatient = async (prefillName = '') => {
    if (!editingAppt?.ownerId) {
      showToast('Primero seleccioná un propietario', 'error');
      return;
    }
    const fresh = await window.api.patients.list();
    setPatients(fresh);
    const existing = findPatientIn(fresh, editingAppt.ownerId, prefillName);
    if (existing) {
      showToast(`${existing.name} ya está registrado para este propietario. Se seleccionó su ficha.`, 'success');
      setEditingAppt({ ...editingAppt, patientId: existing.id });
      return;
    }
    setNewPatient({
      ownerId: editingAppt.ownerId,
      name: prefillName,
      species: 'Chien',
      breed: '', sex: '', birthDate: '', weight: '', color: '',
      microchipId: '', sterilized: false, allergies: '', notes: '',
    });
  };

  const saveNewPatient = async () => {
    if (!newPatient.name?.trim()) {
      showToast('Se requiere el nombre', 'error');
      return;
    }
    const fresh = await window.api.patients.list();
    setPatients(fresh);
    const existing = findPatientIn(fresh, newPatient.ownerId, newPatient.name);
    if (existing) {
      showToast(`${existing.name} ya está registrado para este propietario. Se seleccionó su ficha.`, 'success');
      setEditingAppt({ ...editingAppt, patientId: existing.id });
      setNewPatient(null);
      return;
    }
    try {
      const data = { ...newPatient, weight: newPatient.weight ? parseFloat(newPatient.weight) : null };
      const created = await window.api.patients.create(data);
      const list = await window.api.patients.list();
      setPatients(list);
      setEditingAppt({ ...editingAppt, patientId: created.id });
      setNewPatient(null);
    } catch (e) {
      showToast('Error : ' + e.message, 'error');
    }
  };

  const navigate = (delta) => {
    const d = new Date(refDate);
    d.setDate(d.getDate() + (view === 'day' ? delta : delta * 7));
    setRefDate(d);
  };

  return (
    <div>
      <div className="page-header">
        <h2>Agenda</h2>
        <div className="flex-row">
          <div className="view-toggle">
            <button className={`btn btn-sm ${view === 'day' ? 'btn-primary' : ''}`}
              onClick={() => setView('day')}>Día</button>
            <button className={`btn btn-sm ${view === 'week' ? 'btn-primary' : ''}`}
              onClick={() => setView('week')}>Semana</button>
          </div>
          <button className="btn btn-sm" onClick={() => navigate(-1)}>←</button>
          <button className="btn btn-sm" onClick={() => setRefDate(new Date())}>Hoy</button>
          <button className="btn btn-sm" onClick={() => navigate(1)}>→</button>
          <button className="btn btn-sm" onClick={openNewBlock}>⏸ Bloquear</button>
          <button className="btn btn-primary btn-sm" onClick={() => openNewAppt(refDate, openHour)}>+ Turno</button>
        </div>
      </div>

      {multiVet && (
        <div className="cal-vets mb-2">
          <span className="text-light" style={{ fontSize: 12 }}>Agendas :</span>
          {vets.map((v) => (
            <label key={v.id} className={`cal-vet-chip ${shownVetIds.includes(v.id) ? 'on' : ''}`}
              style={{ '--vet-color': vetById[v.id]?.color }}>
              <input type="checkbox" checked={shownVetIds.includes(v.id)} onChange={() => toggleVet(v.id)} />
              <span className="cal-vet-dot" />
              {v.fullName}
            </label>
          ))}
        </div>
      )}

      {view === 'day' && (
        <div className="text-light mb-4" style={{ fontSize: 14 }}>
          {fmtDayLong(refDate)}
        </div>
      )}

      <div ref={cardRef} className="card" style={{ padding: 0, overflow: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <CalendarGrid
          days={days}
          openHour={openHour}
          closeHour={closeHour}
          slotMinutes={slotMinutes}
          slotPx={slotPx}
          eventsForDay={eventsForDay}
          eventStyle={eventStyle}
          onSlotClick={openNewAppt}
          onApptClick={openEditAppt}
          onBlockClick={openEditBlock}
          types={types}
          view={view}
          headerCellRef={headerCellRef}
          vetById={vetById}
          showVetTag={multiVet && shownVetIds.length !== 1}
        />
      </div>

      {/* Légende : une seule ligne, pour laisser la hauteur à la grille */}
      {types.length > 0 && (
        <div ref={legendRef} className="cal-legend mt-2">
          {types.map((t) => (
            <span key={t.id} className="type-legend" title={`${t.name} — ${t.defaultDuration} min`}>
              <span className="type-color" style={{ background: t.color }} />
              {t.name}
            </span>
          ))}
        </div>
      )}

      {showApptModal && editingAppt && (
        <Modal
          title={editingAppt.id ? 'Editar turno' : 'Nuevo turno'}
          onClose={() => setShowApptModal(false)}
          footer={
            <>
              {editingAppt.id && <button className="btn btn-danger" onClick={removeAppt}>Eliminar</button>}
              {editingAppt.id && <button className="btn" onClick={sendReminderNow}>✉ Enviar recordatorio ahora</button>}
              <button className="btn" onClick={() => setShowApptModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={saveAppt}>Guardar</button>
            </>
          }
        >
          <div className="form-row">
            <div className="form-group">
              <label>Tipo *</label>
              <select className="select" value={editingAppt.appointmentTypeId || ''}
                onChange={(e) => onTypeChange(e.target.value)}>
                <option value="">— Ninguno —</option>
                {selectableTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.defaultDuration} min)</option>
                ))}
              </select>
              {typeRestricted && (
                <small className="text-light">
                  🔗 Cliente derivado por {apptOwner.referringVetName ? `Dr ${apptOwner.referringVetName}` : 'otro profesional'} :
                  motivos restringidos.
                </small>
              )}
            </div>
            <div className="form-group">
              <label>Título *</label>
              <input className="input" value={editingAppt.title}
                onChange={(e) => setEditingAppt({ ...editingAppt, title: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Inicio *</label>
              <input className="input" type="datetime-local" value={editingAppt.startTime}
                onChange={(e) => setEditingAppt({ ...editingAppt, startTime: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Fin *</label>
              <input className="input" type="datetime-local" value={editingAppt.endTime}
                onChange={(e) => setEditingAppt({ ...editingAppt, endTime: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Propietario
                {editingAppt.ownerId && (
                  <Link to={`/owners/${editingAppt.ownerId}`}
                    style={{ marginLeft: 8, fontWeight: 'normal', fontSize: 12 }}>
                    → Ver la ficha
                  </Link>
                )}
              </label>
              <SearchSelect
                value={editingAppt.ownerId}
                onChange={(id) => setEditingAppt((prev) => {
                  const o = owners.find((x) => x.id === id);
                  const restricted = o?.referredByVet && referredAllowedIds.length > 0;
                  const keepType = !restricted || referredAllowedIds.includes(prev.appointmentTypeId);
                  return {
                    ...prev, ownerId: id, patientId: '', appointmentTypeId: keepType ? prev.appointmentTypeId : '',
                    // Client adressé par otro profesional : confirmation par mail proposée d'office.
                    notifyOwner: !prev.id && !!o?.referredByVet && !!o?.email,
                  };
                })}
                options={owners.map((o) => ({
                  id: o.id,
                  label: `${o.lastName} ${o.firstName}`,
                  sub: [o.email, o.phone].filter(Boolean).join(' · ') || null,
                  keywords: `${o.email || ''} ${o.phone || ''} ${o.city || ''}`,
                }))}
                placeholder="Buscar un propietario…"
                onCreate={openNewOwner}
                createLabel="Nuevo propietario"
              />
            </div>
            <div className="form-group">
              <label>Paciente
                {editingAppt.patientId && (
                  <Link to={`/patients/${editingAppt.patientId}`}
                    style={{ marginLeft: 8, fontWeight: 'normal', fontSize: 12 }}>
                    → Ver la ficha
                  </Link>
                )}
              </label>
              <SearchSelect
                value={editingAppt.patientId}
                onChange={(id) => setEditingAppt({ ...editingAppt, patientId: id })}
                options={filteredPatients.map((p) => ({
                  id: p.id,
                  label: `${p.name} (${speciesLabel(p.species)})`,
                  sub: p.breed || null,
                  keywords: `${p.breed || ''} ${speciesLabel(p.species)}`,
                }))}
                placeholder={editingAppt.ownerId ? 'Buscar un Paciente…' : 'Elegí primero un propietario'}
                onCreate={editingAppt.ownerId ? openNewPatient : undefined}
                createLabel="Nuevo paciente"
                disabled={!editingAppt.ownerId}
              />
            </div>
          </div>
          {!editingAppt.id && apptOwner && (
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 'normal', cursor: apptOwner.email ? 'pointer' : 'default' }}>
                <input type="checkbox" disabled={!apptOwner.email}
                  checked={!!editingAppt.notifyOwner && !!apptOwner.email}
                  onChange={(e) => setEditingAppt({ ...editingAppt, notifyOwner: e.target.checked })} />
                ✉ Enviar una confirmación por correo al Propietario
                {apptOwner.email
                  ? <span className="text-light">({apptOwner.email})</span>
                  : <span className="text-light">— ninguna dirección correo electrónico sobre la ficha</span>}
              </label>
            </div>
          )}
          <div className="form-row">
            <div className="form-group">
              <label>Motivo</label>
              <input className="input" value={editingAppt.reason || ''}
                onChange={(e) => setEditingAppt({ ...editingAppt, reason: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Veterinario{vets.length > 0 ? ' *' : ''}</label>
              {vets.length > 0 ? (
                <select className="select" value={editingAppt.vetId || ''}
                  onChange={(e) => setEditingAppt({ ...editingAppt, vetId: e.target.value })}>
                  {!editingAppt.vetId && <option value="">— Sin asignar —</option>}
                  {vets.map((v) => <option key={v.id} value={v.id}>{v.fullName}</option>)}
                </select>
              ) : (
                <input className="input" value={editingAppt.veterinarian || ''}
                  onChange={(e) => setEditingAppt({ ...editingAppt, veterinarian: e.target.value })} />
              )}
            </div>
          </div>
          <div className="form-row cols-1">
            <div className="form-group">
              <label>Estado</label>
              <select className="select" value={editingAppt.status}
                onChange={(e) => setEditingAppt({ ...editingAppt, status: e.target.value })}>
                <option value="scheduled">Programado</option>
                <option value="confirmed">Confirmado por el cliente</option>
                <option value="completed">Finalizado</option>
                <option value="cancelled">Cancelado</option>
              </select>
            </div>
            <div className="form-group">
              <label>Notas</label>
              <textarea className="textarea" value={editingAppt.notes || ''}
                onChange={(e) => setEditingAppt({ ...editingAppt, notes: e.target.value })} />
            </div>
          </div>
        </Modal>
      )}

      {newOwner && (
        <Modal
          title="Nuevo propietario"
          onClose={() => setNewOwner(null)}
          footer={
            <>
              <button className="btn" onClick={() => setNewOwner(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={saveNewOwner}>Crear</button>
            </>
          }
        >
          <div className="form-row">
            <div className="form-group">
              <label>Nombre *</label>
              <input className="input" autoFocus value={newOwner.firstName}
                onChange={(e) => setNewOwner({ ...newOwner, firstName: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Apellido *</label>
              <input className="input" value={newOwner.lastName}
                onChange={(e) => setNewOwner({ ...newOwner, lastName: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Correo electrónico</label>
              <input className="input" type="email" value={newOwner.email}
                onChange={(e) => setNewOwner({ ...newOwner, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Teléfono</label>
              <input className="input" value={newOwner.phone}
                onChange={(e) => setNewOwner({ ...newOwner, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-row cols-1">
            <div className="form-group">
              <label>Dirección</label>
              <input className="input" value={newOwner.address}
                onChange={(e) => setNewOwner({ ...newOwner, address: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Código postal</label>
              <input className="input" value={newOwner.postalCode}
                onChange={(e) => setNewOwner({ ...newOwner, postalCode: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Ciudad</label>
              <input className="input" value={newOwner.city}
                onChange={(e) => setNewOwner({ ...newOwner, city: e.target.value })} />
            </div>
          </div>
          <small className="text-light">Podés completar los demás datos en la ficha del Propietario.</small>
        </Modal>
      )}

      {newPatient && (
        <Modal
          title="Nuevo paciente"
          onClose={() => setNewPatient(null)}
          footer={
            <>
              <button className="btn" onClick={() => setNewPatient(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={saveNewPatient}>Crear</button>
            </>
          }
        >
          <div className="form-row">
            <div className="form-group">
              <label>Nombre *</label>
              <input className="input" autoFocus value={newPatient.name}
                onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Especie *</label>
              <select className="select" value={newPatient.species}
                onChange={(e) => setNewPatient({ ...newPatient, species: e.target.value })}>
                {SPECIES.map((s) => <option key={s} value={s}>{speciesLabel(s)}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Raza</label>
              <input className="input" value={newPatient.breed}
                onChange={(e) => setNewPatient({ ...newPatient, breed: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Sexo</label>
              <select className="select" value={newPatient.sex}
                onChange={(e) => setNewPatient({ ...newPatient, sex: e.target.value })}>
                <option value="">—</option>
                <option value="M">macho</option>
                <option value="F">Hembra</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Fecha de nacimiento</label>
              <input className="input" type="date" value={newPatient.birthDate}
                onChange={(e) => setNewPatient({ ...newPatient, birthDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Peso (kg)</label>
              <input className="input" type="number" step="0.1" value={newPatient.weight}
                onChange={(e) => setNewPatient({ ...newPatient, weight: e.target.value })} />
            </div>
          </div>
          <small className="text-light">Podés completar los demás datos en la ficha del Paciente.</small>
        </Modal>
      )}

      {showBlockModal && editingBlock && (
        <Modal
          title={editingBlock.id ? 'Editar el blocage' : 'Bloquear un créneau'}
          onClose={() => setShowBlockModal(false)}
          footer={
            <>
              {editingBlock.id && <button className="btn btn-danger" onClick={removeBlock}>Eliminar</button>}
              <button className="btn" onClick={() => setShowBlockModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={saveBlock}>Guardar</button>
            </>
          }
        >
          <div className="form-row">
            <div className="form-group">
              <label>Título *</label>
              <input className="input" value={editingBlock.title}
                onChange={(e) => setEditingBlock({ ...editingBlock, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Tipo</label>
              <select className="select" value={editingBlock.kind}
                onChange={(e) => setEditingBlock({ ...editingBlock, kind: e.target.value })}>
                <option value="lunch">🍽 Pausa para almorzar</option>
                <option value="vacation">🌴 Vacaciones</option>
                <option value="training">📚 Capacitación</option>
                <option value="off">⛔ No disponible</option>
                <option value="other">⏸ Otro</option>
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Inicio *</label>
              <input className="input" type="datetime-local" value={editingBlock.startTime}
                onChange={(e) => setEditingBlock({ ...editingBlock, startTime: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Fin *</label>
              <input className="input" type="datetime-local" value={editingBlock.endTime}
                onChange={(e) => setEditingBlock({ ...editingBlock, endTime: e.target.value })} />
            </div>
          </div>
          {vets.length > 1 && (
            <div className="form-row cols-1">
              <div className="form-group">
                <label>Se aplica a</label>
                <select className="select" value={editingBlock.vetId || ''}
                  onChange={(e) => setEditingBlock({ ...editingBlock, vetId: e.target.value })}>
                  <option value="">Toda la clínica</option>
                  {vets.map((v) => <option key={v.id} value={v.id}>{v.fullName} únicamente</option>)}
                </select>
              </div>
            </div>
          )}
          <div className="form-row cols-1">
            <div className="form-group">
              <label>Repetición</label>
              <select className="select" value={editingBlock.recurrence || ''}
                onChange={(e) => setEditingBlock({ ...editingBlock, recurrence: e.target.value })}>
                <option value="">Una sola vez</option>
                <option value="daily">Todos los días</option>
                <option value="weekdays">De lunes a viernes</option>
                <option value="weekly">Todas las semanas (mismo día)</option>
              </select>
              <small className="text-light">
                Si elegís repetir el bloqueo, se conservarán las horas de inicio y fin en cada fecha.
              </small>
            </div>
            <div className="form-group">
              <label>Descripción</label>
              <input className="input" value={editingBlock.description || ''}
                onChange={(e) => setEditingBlock({ ...editingBlock, description: e.target.value })} />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Expand a block into actual occurrences for a given day, based on its recurrence
function expandBlock(block, day) {
  const dayStart = startOfDay(day);
  const dayEnd = new Date(day); dayEnd.setHours(23, 59, 59, 999);
  const blockStart = new Date(block.startTime);
  const blockEnd = new Date(block.endTime);

  // No recurrence: only show if the day overlaps
  if (!block.recurrence) {
    if (blockEnd >= dayStart && blockStart <= dayEnd) {
      return [{ start: blockStart, end: blockEnd }];
    }
    return [];
  }

  // Recurrence: only after the original startTime date
  if (day < startOfDay(blockStart)) return [];

  const dayOfWeek = day.getDay(); // 0=Sun..6=Sat
  let matches = false;
  if (block.recurrence === 'daily') matches = true;
  else if (block.recurrence === 'weekdays') matches = dayOfWeek >= 1 && dayOfWeek <= 5;
  else if (block.recurrence === 'weekly') matches = dayOfWeek === blockStart.getDay();

  if (!matches) return [];

  const occStart = new Date(day);
  occStart.setHours(blockStart.getHours(), blockStart.getMinutes(), 0, 0);
  const occEnd = new Date(day);
  occEnd.setHours(blockEnd.getHours(), blockEnd.getMinutes(), 0, 0);
  if (occEnd <= occStart) occEnd.setDate(occEnd.getDate() + 1);
  return [{ start: occStart, end: occEnd }];
}

// Rendez-vous qui se chevauchent : placés côte à côte plutôt qu'empilés.
// Chaque groupe de RDV liés par un chevauchement partage la largeur de la
// colonne du jour ; chaque RDV prend la première sous-colonne libre.
function layoutOverlaps(events) {
  const appts = events
    .filter((e) => e.kind === 'appointment')
    .map((e) => ({ e, start: new Date(e.startTime).getTime(), end: new Date(e.endTime).getTime() }))
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const layout = new Map();
  let group = [];
  let colEnds = [];
  let groupEnd = -Infinity;
  const flush = () => {
    for (const g of group) layout.set(g.e, { col: g.col, cols: colEnds.length });
    group = []; colEnds = []; groupEnd = -Infinity;
  };
  for (const a of appts) {
    if (a.start >= groupEnd) flush();
    let col = colEnds.findIndex((end) => end <= a.start);
    if (col === -1) { col = colEnds.length; colEnds.push(a.end); } else colEnds[col] = a.end;
    a.col = col;
    group.push(a);
    groupEnd = Math.max(groupEnd, a.end);
  }
  flush();
  return layout;
}

function CalendarGrid({ days, openHour, closeHour, slotMinutes, slotPx, eventsForDay, eventStyle, onSlotClick, onApptClick, onBlockClick, view, headerCellRef, vetById = {}, showVetTag = false }) {
  const slotsPerHour = Math.floor(60 / slotMinutes);
  const hours = Array.from({ length: closeHour - openHour }, (_, i) => openHour + i);

  return (
    <div className="cal-container" style={{
      display: 'grid',
      gridTemplateColumns: `60px repeat(${days.length}, 1fr)`,
      minWidth: days.length > 1 ? `${60 + days.length * 100}px` : undefined,
    }}>
      <div ref={headerCellRef} className="cal-cell-hdr"></div>
      {days.map((d, i) => (
        <div key={i} className="cal-cell-hdr">
          {view === 'day'
            ? d.toLocaleDateString('es-AR', { weekday: 'long' })
            : d.toLocaleDateString('es-AR', { weekday: 'short', day: '2-digit', month: '2-digit' })}
        </div>
      ))}

      <div className="cal-time-col">
        {hours.map((h) => (
          <div key={h} className="cal-hour-label" style={{ height: `${slotPx * slotsPerHour}px` }}>
            {h}h
          </div>
        ))}
      </div>

      {days.map((day, di) => {
        const events = eventsForDay(day);
        const overlaps = layoutOverlaps(events);
        return (
          <div key={di} className="cal-day-col" style={{
            height: `${slotPx * slotsPerHour * hours.length}px`,
          }}>
            {/* Slots clickable */}
            {hours.map((h) => (
              Array.from({ length: slotsPerHour }, (_, s) => (
                <div
                  key={`${h}-${s}`}
                  className="cal-slot"
                  style={{
                    height: `${slotPx}px`,
                    borderTop: s === 0 ? '1px solid var(--border)' : '1px dashed #f1f5f9',
                  }}
                  onClick={() => onSlotClick(day, h, s * slotMinutes)}
                />
              ))
            ))}

            {/* Render events */}
            {events.map((e, idx) => {
              const style = eventStyle(e, day);
              const pos = overlaps.get(e);
              if (pos && pos.cols > 1) {
                const w = `(100% - 4px) / ${pos.cols}`;
                style.left = `calc(2px + ${w} * ${pos.col})`;
                style.width = `calc(${w} - 2px)`;
                style.right = 'auto';
              }
              if (e.kind === 'block') {
                return (
                  <div
                    key={`b-${e.id}-${idx}`}
                    className="cal-block"
                    style={style}
                    onClick={(ev) => { ev.stopPropagation(); onBlockClick(e); }}
                    title={e.title + (e.description ? ' — ' + e.description : '') + (vetById[e.vetId] ? ' — ' + vetById[e.vetId].fullName : '')}
                  >
                    <div className="cal-block-content">
                      {showVetTag && vetById[e.vetId] && (
                        <span className="cal-vet-tag" style={{ background: vetById[e.vetId].color }}>{vetInitials(vetById[e.vetId].fullName)}</span>
                      )}
                      {KIND_LABELS[e.kind] || '⏸'} {e.title}
                    </div>
                  </div>
                );
              }
              const color = e.typeColor || '#64748b';
              const isCancelled = e.status === 'cancelled';
              const time = new Date(e.startTime).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
              const patient = e.patientName || '';
              const owner = [e.ownerLastName, e.ownerFirstName].filter(Boolean).join(' ');
              const motif = apptMotif(e);
              // La case affiche toujours patient / propriétaire / motif ; seule
              // la mise en page se resserre quand le créneau est court, pour que
              // les trois informations restent lisibles sans déborder.
              const boxHeight = parseFloat(style.height) || 0;
              const lines = boxHeight >= 40 ? 3 : boxHeight >= 27 ? 2 : 1;
              // Sur deux lignes, le propriétaire se réduit à son nom de famille
              // et rejoint le patient, pour laisser une ligne entière au motif.
              const shortOwner = e.ownerLastName || owner;
              const parts = [patient, shortOwner, motif].filter(Boolean);
              const vet = vetById[e.vetId];
              const vetTag = showVetTag && vet
                ? <span className="cal-vet-tag" style={{ background: vet.color }}>{vetInitials(vet.fullName)}</span>
                : null;
              return (
                <div
                  key={`a-${e.id}-${idx}`}
                  className={`cal-appt ${isCancelled ? 'cancelled' : ''} status-${e.status}`}
                  style={{
                    ...style,
                    background: color + (isCancelled ? '40' : 'ee'),
                    borderLeft: `4px solid ${color}`,
                  }}
                  onClick={(ev) => { ev.stopPropagation(); onApptClick(e); }}
                  title={[`${time} — ${patient || 'Sin paciente'}`, owner, motif, vet ? `Veterinario : ${vet.fullName}` : (e.vetName || '')].filter(Boolean).join('\n')}
                >
                  {lines === 1 ? (
                    <div className="cal-appt-line">
                      {vetTag}<span className="cal-appt-time">{time}</span>
                      {parts.join(' · ')}
                    </div>
                  ) : lines === 2 ? (
                    <>
                      <div className="cal-appt-line">
                        {vetTag}<span className="cal-appt-time">{time}</span>
                        <span className="cal-appt-patient">{patient}</span>
                        {patient && shortOwner ? ' · ' : ''}{shortOwner}
                      </div>
                      <div className="cal-appt-line cal-appt-sub">{motif}</div>
                    </>
                  ) : (
                    <>
                      <div className="cal-appt-line">
                        {vetTag}<span className="cal-appt-time">{time}</span>
                        <span className="cal-appt-patient">{patient}</span>
                      </div>
                      <div className="cal-appt-line cal-appt-sub">{owner}</div>
                      <div className="cal-appt-line cal-appt-sub">{motif}</div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
