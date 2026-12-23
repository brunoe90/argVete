import { localYmd, displayDate } from 'clinic-dates';
import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Link } from 'react-router-dom';
import { ttcOf, fmtEur, num as toNum } from '../lib/money.js';
import VamregMedicineFields, { vamregPayloadFrom } from '../components/VamregMedicineFields.jsx';

function parseDecimal(s) {
  if (s === '' || s == null) return '';
  // Accept "0.5" or "0,5" or partial like "0." (preserve string while typing)
  const cleaned = String(s).replace(',', '.');
  if (cleaned === '.' || cleaned === '-') return cleaned;
  // Keep the raw string so user can type freely; convert later if needed
  return cleaned;
}

// Prix par unité de base (ex: par dose) avant réduction = prix payé par emballage / doses par emballage
function baseUnitPriceHT(lot) {
  const unit = Number(lot?.unitPriceHT);
  if (!unit) return 0;
  const packSize = Number(lot?.packSize) || 1;
  return unit / packSize;
}

// Prix net HT par emballage (comme sur la facture : P.N. = P.U. - remise%). Arrondi au centime à ce niveau,
// exactement comme le fournisseur arrondit sa ligne de facture — PAS après division par le conditionnement.
function netPackagePriceHT(lot) {
  const unit = Number(lot?.unitPriceHT);
  if (!unit) return '';
  const discount = Number(lot?.discountPct) || 0;
  return (unit * (1 - discount / 100)).toFixed(2);
}

// Quantité totale reçue en unité de base = nombre d'emballages reçus × doses (ou autre unité) par emballage
function totalBaseUnitsReceived(lot) {
  const packages = Number(lot?.packagesReceived);
  if (!packages) return 0;
  const packSize = Number(lot?.packSize) || 1;
  return packages * packSize;
}

// Prix total HT payé pour le lot = prix net par emballage × nombre d'emballages reçus (coïncide avec le total facture)
function totalPurchasePriceHT(lot) {
  const net = Number(netPackagePriceHT(lot));
  const packages = Number(lot?.packagesReceived);
  if (!net || !packages) return '';
  return (net * packages).toFixed(2);
}

// Prix net HT par unité de base (dose), pour info seulement : dérivé du total réel, nunca l'inverse,
// pour ne nunca désynchroniser le prix unitaire affiché et le total payé.
function netUnitPriceHT(lot) {
  const total = Number(totalPurchasePriceHT(lot));
  const qty = totalBaseUnitsReceived(lot);
  if (!total || !qty) return '';
  return (total / qty).toFixed(2);
}

export default function Medicines() {
  // Seul l'admin voit les marges (santé financière du cabinet).
  const { user } = useAuth();
  const seesMargins = user?.role === 'admin';
  // Catégorie de marge choisie à la réception d'un lot. « stored » = on garde
  // celle déjà enregistrée sur le médicament.
  const [marginPreset, setMarginPreset] = useState('stored');
  const [presets, setPresets] = useState({});
  const [meds, setMeds] = useState([]);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState(null);
  const [addingLot, setAddingLot] = useState(null); // { medicineId, medicineName, baseUnit }
  const [newLot, setNewLot] = useState(null);
  const [lotQtyEdit, setLotQtyEdit] = useState(null); // { id, value }
  // VAMREG (Belgique) : champs visibles seulement si le module est activé.
  const [vamregOn, setVamregOn] = useState(false);
  const [vamregProviders, setVamregProviders] = useState([]);
  useEffect(() => {
    window.api.settings.get().then((s) => {
      const on = s.vamregEnabled === '1';
      setVamregOn(on);
      if (on) window.api.vamreg.ref('provider-type').then(setVamregProviders).catch(() => {});
    }).catch(() => {});
  }, []);

  // Escape key closes any open modal
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (addingLot) { setAddingLot(null); setNewLot(null); }
        else if (editing) setEditing(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, addingLot]);

  async function load() {
    const list = await window.api.medicines.list({
      includeInactive: showInactive ? '1' : '',
    });
    setMeds(list);
  }

  useEffect(() => {
    load();
  }, [showInactive]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return meds;
    return meds.filter((m) =>
      (m.name || '').toLowerCase().includes(s) ||
      (m.atcCode || '').toLowerCase().includes(s) ||
      (m.description || '').toLowerCase().includes(s)
    );
  }, [meds, search]);

  function startNew() {
    setEditing({
      name: '', atcCode: '', description: '',
      baseUnit: 'comprimido', packagingDescription: '',
      defaultVatRate: 3.0, minStockAlert: 0, targetMarginPct: 35, active: true, notes: '',
      saleUnits: [{ name: '1 caja', quantityInBaseUnit: 1, defaultPriceHT: 0, isDefault: 1, sortOrder: 0 }],
    });
  }

  async function startEdit(id) {
    const full = await window.api.medicines.get(id);
    setEditing(full);
  }

  function startAddLot(med) {
    const today = localYmd();
    setAddingLot({
      medicineId: med.id, medicineName: med.name, baseUnit: med.baseUnit,
      vamreg: vamregOn && med.vamregDeclare ? { packBaseUnits: Number(med.vamregPackBaseUnits) || 0 } : null,
    });
    setNewLot({
      vamregProviderType: med.vamregProviderType || '',
      lotNumber: '',
      expiryDate: '',
      supplierName: '',
      purchaseDate: today,
      unitPriceHT: '',
      discountPct: '',
      packSize: '1',
      packagesReceived: '',
      notes: '',
    });
  }

  async function saveLot() {
    if (!newLot.lotNumber || !newLot.expiryDate || !newLot.purchaseDate || !newLot.packagesReceived) {
      alert('Completá el número de lote, las fechas de vencimiento y compra y la cantidad.');
      return;
    }
    try {
      await window.api.lots.create({
        medicineId: addingLot.medicineId,
        lotNumber: newLot.lotNumber.trim(),
        expiryDate: newLot.expiryDate,
        supplierName: newLot.supplierName?.trim() || null,
        purchaseDate: newLot.purchaseDate,
        unitPriceHT: baseUnitPriceHT(newLot),
        discountPct: Number(newLot.discountPct) || 0,
        purchasePriceHT: Number(totalPurchasePriceHT(newLot)) || 0,
        initialQuantityBaseUnit: totalBaseUnitsReceived(newLot),
        notes: newLot.notes?.trim() || null,
        ...(addingLot.vamreg ? { vamregProviderType: newLot.vamregProviderType || null } : {}),
      });
      setAddingLot(null);
      setNewLot(null);
      load();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  }

  useEffect(() => {
    window.api.medicines.marginPresets().then(setPresets).catch(() => setPresets({}));
  }, []);

  async function recalcMargin() {
    if (!addingLot || !newLot) return;
    const unitPrice = Number(newLot.unitPriceHT);
    const qty = Number(newLot.packagesReceived);
    if (!unitPrice || !qty) {
      alert('Primero ingresá la cantidad recibida y el precio unitario sin IVA.');
      return;
    }
    // Le serveur applique la marge cible : elle n'est pas transmise aux
    // rôles qui n'ont pas à connaître la santé financière du cabinet.
    const r = await window.api.medicines.pricePreview(
      addingLot.medicineId,
      baseUnitPriceHT(newLot),
      marginPreset === 'stored' ? null : marginPreset
    );
    const newUnits = r.saleUnits || [];
    const fmtPrice = (p) => p < 1 ? p.toFixed(3) : p.toFixed(2);
    const vat = toNum(r.vatRate);
    const lines = newUnits.map((u) => {
      const ttc = u.defaultPriceHT * (1 + vat / 100);
      return '  ' + u.name + ' : ' + fmtPrice(u.defaultPriceHT) + ' $ sin IVA / ' + fmtPrice(ttc) + ' $ con IVA';
    });
    if (!confirm('¿Actualizar los precios de venta?\n' + lines.join('\n'))) return;
    await window.api.medicines.saveSaleUnits(addingLot.medicineId, newUnits);
    alert(r.targetMarginPct != null
      ? 'Precio de venta actualizado con un margen objetivo del ' + r.targetMarginPct + '% (redondeado hacia arriba).'
      : 'Precio de venta actualizado (redondeado hacia arriba).');
    load();
  }

  async function deleteLot(lotId) {
    if (!confirm('¿Eliminar definitivamente este lote?')) return;
    try {
      await window.api.lots.delete(lotId);
      // Reload current edit modal data
      if (editing?.id) {
        const fresh = await window.api.medicines.get(editing.id);
        setEditing(fresh);
      }
      load();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  }

  async function saveLotQty() {
    if (!lotQtyEdit) return;
    const v = Number(String(lotQtyEdit.value).replace(',', '.'));
    if (isNaN(v) || v < 0) {
      alert('Cantidad no válida.');
      return;
    }
    try {
      await window.api.lots.update(lotQtyEdit.id, { remainingQuantityBaseUnit: v });
      setLotQtyEdit(null);
      if (editing?.id) {
        const fresh = await window.api.medicines.get(editing.id);
        setEditing(fresh);
      }
      load();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  }

  async function save() {
    if (!editing.name?.trim()) {
      alert('El nombre es obligatorio');
      return;
    }
    const num = (v) => { const n = Number(v); return isNaN(n) ? 0 : n; };
    const cleaned = {
      ...editing,
      defaultVatRate: num(editing.defaultVatRate),
      minStockAlert: num(editing.minStockAlert),
      // Non-admin : on n'envoie pas la marge (on ne l'a pas reçue) ; le
      // serveur conserve celle déjà enregistrée.
      ...(seesMargins ? { targetMarginPct: num(editing.targetMarginPct) || 35 } : {}),
      saleUnits: (editing.saleUnits || []).map((u) => ({
        ...u,
        quantityInBaseUnit: num(u.quantityInBaseUnit),
        defaultPriceHT: num(u.defaultPriceHT),
      })),
      ...(vamregOn ? { vamreg: vamregPayloadFrom(editing) } : {}),
    };
    try {
      if (editing.id) {
        await window.api.medicines.update(editing.id, cleaned);
        if (Array.isArray(cleaned.saleUnits)) {
          await window.api.medicines.saveSaleUnits(editing.id, cleaned.saleUnits);
        }
      } else {
        await window.api.medicines.create(cleaned);
      }
      setEditing(null);
      load();
    } catch (e) {
      alert('Error enregistrement : ' + e.message);
    }
  }

  async function remove(id) {
    if (!confirm('¿Desactivar este medicamento? Se conservará el historial de dispensaciones.')) return;
    await window.api.medicines.delete(id);
    load();
  }

  function addUnit() {
    setEditing({
      ...editing,
      saleUnits: [...(editing.saleUnits || []), {
        name: '', quantityInBaseUnit: 1, defaultPriceHT: 0, isDefault: 0, sortOrder: (editing.saleUnits?.length || 0),
      }],
    });
  }

  function removeUnit(i) {
    const u = (editing.saleUnits || []).filter((_, idx) => idx !== i);
    setEditing({ ...editing, saleUnits: u });
  }

  function updateUnit(i, patch) {
    const u = [...(editing.saleUnits || [])];
    u[i] = { ...u[i], ...patch };
    if (patch.isDefault === 1) {
      u.forEach((x, idx) => { if (idx !== i) x.isDefault = 0; });
    }
    setEditing({ ...editing, saleUnits: u });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Medicamentos</h2>
        </div>
        {seesMargins && <button className="btn btn-primary" onClick={startNew}>+ Nuevo medicamento</button>}
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <input className="input" placeholder="Buscar por nombre, código ATC, descripción…"
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 220 }} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem' }}>
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            Incluir inactivos
          </label>
        </div>
        <div style={{ marginTop: 8, fontSize: '0.85rem', color: '#6b7280' }}>
          {filtered.length} medicamento{filtered.length > 1 ? 's' : ''}
          {meds.length !== filtered.length ? ` (sobre ${meds.length})` : ''}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No hay medicamentos.{seesMargins && ' Hacé clic en «+ Nuevo medicamento» para comenzar.'}</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Código ATC</th>
                <th>Unidad</th>
                <th style={{ textAlign: 'right' }}>Inventario</th>
                <th>Próximo a vencer</th>
                <th>IVA</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id} style={{ opacity: m.active ? 1 : 0.5 }}>
                  <td><strong>{m.name}</strong>{!m.active && ' (inactivo)'}</td>
                  <td>{m.atcCode || '—'}</td>
                  <td>{m.baseUnit}</td>
                  <td style={{ textAlign: 'right' }}>
                    {m.totalStockBase != null
                      ? `${Number(m.totalStockBase).toLocaleString('es-AR')} ${m.baseUnit}`
                      : '—'}
                    {m.minStockAlert > 0 && m.totalStockBase < m.minStockAlert && (
                      <span style={{ marginLeft: 6, color: '#dc2626', fontSize: '0.85em' }}>⚠️ bajo</span>
                    )}
                  </td>
                  <td>{m.nearestExpiry || '—'}</td>
                  <td>{m.defaultVatRate}%</td>
                  <td>
                    {m.active && (
                      <button className="btn btn-primary" style={{ marginRight: 6 }} onClick={() => startAddLot(m)}>+ Lote</button>
                    )}
                    <button className="btn btn-secondary" onClick={() => startEdit(m.id)}>Editar</button>
                    {m.active && (
                      <button className="btn" style={{ marginLeft: 6, color: '#dc2626' }} onClick={() => remove(m.id)}>×</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {editing && (
        <div className="modal-overlay"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 30, overflow: 'auto' }}>
          <div className="card" style={{ maxWidth: 720, width: '100%', marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>{editing.id ? 'Editar' : 'Nuevo'} medicamento</h3>
              <button className="btn" style={{ fontSize: '1.4rem', lineHeight: 1, padding: '4px 10px' }} onClick={() => setEditing(null)} aria-label="Cerrar">×</button>
            </div>

            <div className="form-row">
              <label>Nombre *</label>
              <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>

            <div className="form-grid-2">
              <div className="form-row">
                <label>Código ATC (opcional)</label>
                <input className="input" value={editing.atcCode || ''} onChange={(e) => setEditing({ ...editing, atcCode: e.target.value })} />
              </div>
              <div className="form-row">
                <label>Presentación (ejemplo: caja de 10 comprimidos)</label>
                <input className="input" value={editing.packagingDescription || ''} onChange={(e) => setEditing({ ...editing, packagingDescription: e.target.value })} />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-row">
                <label>Unidad de base * (mL, comprimido, g…)</label>
                <input className="input" value={editing.baseUnit} onChange={(e) => setEditing({ ...editing, baseUnit: e.target.value })} />
              </div>
              <div className="form-row">
                <label>IVA predeterminado (%)</label>
                <input className="input" type="text" inputMode="decimal" value={editing.defaultVatRate ?? ''} onChange={(e) => setEditing({ ...editing, defaultVatRate: parseDecimal(e.target.value) })} />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-row">
                <label>Seuil de alerte Inventario bajo (en {editing.baseUnit}, 0 = no de alerte)</label>
                <input className="input" type="text" inputMode="decimal" value={editing.minStockAlert ?? ''} onChange={(e) => setEditing({ ...editing, minStockAlert: parseDecimal(e.target.value) })} />
              </div>
              <div className="form-row">
                <label>{seesMargins ? 'Margen objetivo (%)' : 'Margen objetivo'}</label>
                {seesMargins ? (
                  <input className="input" type="text" inputMode="decimal" value={editing.targetMarginPct ?? ''} onChange={(e) => setEditing({ ...editing, targetMarginPct: parseDecimal(e.target.value) })} />
                ) : (
                  <input className="input" value="—" disabled title="Solo para administradores" />
                )}
              </div>
            </div>

            <div className="form-row">
              <label>Descripción (opcional)</label>
              <textarea className="textarea" rows="2" value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>

            <h4 style={{ marginTop: 20 }}>Unidades de venta</h4>
            <p style={{ fontSize: '0.85rem', color: '#6b7280', marginBottom: 10 }}>
              Definí las presentaciones de venta. Por ejemplo, un frasco de 20 ml equivale a 20 unidades de 1 ml.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 60px 40px', gap: 8, marginBottom: 4, fontSize: '0.75rem', color: '#6b7280' }}>
              <div>Nombre</div>
              <div>Cant. en {editing.baseUnit}</div>
              <div>Precio sin IVA</div>
              <div>Precio con IVA</div>
              <div></div>
              <div></div>
            </div>
            {(editing.saleUnits || []).map((u, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 60px 40px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                <input className="input" placeholder="Nombre (ex: 1 flacon 20mL)" value={u.name}
                  onChange={(e) => updateUnit(i, { name: e.target.value })} />
                <input className="input" type="text" inputMode="decimal" placeholder={'Cant. en ' + editing.baseUnit}
                  value={u.quantityInBaseUnit ?? ''}
                  onChange={(e) => updateUnit(i, { quantityInBaseUnit: parseDecimal(e.target.value) })} />
                <input className="input" type="text" inputMode="decimal" placeholder="Precio sin IVA $"
                  value={u.defaultPriceHT ?? ''}
                  onChange={(e) => updateUnit(i, { defaultPriceHT: parseDecimal(e.target.value) })} />
                <div style={{ fontSize: '0.85rem', color: '#475569', padding: '6px 0' }}>
                  {fmtEur(ttcOf(u.defaultPriceHT, editing.defaultVatRate))}
                </div>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input type="radio" name="defaultUnit" checked={u.isDefault === 1}
                    onChange={() => updateUnit(i, { isDefault: 1 })} />
                  predeterminado
                </label>
                <button className="btn" style={{ color: '#dc2626' }} onClick={() => removeUnit(i)}>×</button>
              </div>
            ))}
            <button className="btn btn-secondary" onClick={addUnit}>+ Agregar una Unidad</button>

            {vamregOn && <VamregMedicineFields editing={editing} setEditing={setEditing} />}

            {editing.id && (
              <>
                <h4 style={{ marginTop: 24 }}>Lotes en inventario</h4>
                {(editing.lots || []).length === 0 ? (
                  <div style={{ color: '#6b7280', fontStyle: 'italic', fontSize: '0.9rem', padding: '8px 0' }}>
                    No hay lotes. Cerrá esta ventana y seleccioná «+ Lote» en la lista.
                  </div>
                ) : (
                  <table className="table" style={{ fontSize: '0.9rem' }}>
                    <thead>
                      <tr>
                        <th>N° Lote</th>
                        <th>Vencimiento</th>
                        <th style={{ textAlign: 'right' }}>Restante</th>
                        <th>Proveedor</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {editing.lots.map((l) => (
                        <tr key={l.id}>
                          <td><code>{l.lotNumber}</code></td>
                          <td>{displayDate(l.expiryDate)}</td>
                          <td style={{ textAlign: 'right' }}>
                            {lotQtyEdit?.id === l.id ? (
                              <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', justifyContent: 'flex-end' }}>
                                <input
                                  className="input"
                                  type="text"
                                  inputMode="decimal"
                                  autoFocus
                                  style={{ width: 80, textAlign: 'right', padding: '2px 6px' }}
                                  value={lotQtyEdit.value}
                                  onChange={(e) => setLotQtyEdit({ ...lotQtyEdit, value: e.target.value })}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveLotQty();
                                    if (e.key === 'Escape') setLotQtyEdit(null);
                                  }}
                                />
                                <button className="btn" style={{ color: '#16a34a', padding: '2px 8px' }} onClick={saveLotQty} title="Validar">✓</button>
                                <button className="btn" style={{ padding: '2px 8px' }} onClick={() => setLotQtyEdit(null)} title="Cancelar">×</button>
                              </span>
                            ) : (
                              <span
                                style={{ cursor: 'pointer' }}
                                title="Hacé clic para ajustar la cantidad restante por pérdida, rotura o recuento"
                                onClick={() => setLotQtyEdit({ id: l.id, value: String(l.remainingQuantityBaseUnit) })}
                              >
                                {Number(l.remainingQuantityBaseUnit).toLocaleString('es-AR')} {editing.baseUnit} ✎
                              </span>
                            )}
                          </td>
                          <td>{l.supplierName || '—'}</td>
                          <td>
                            <button className="btn" style={{ color: '#dc2626' }} onClick={() => deleteLot(l.id)}>×</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setEditing(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={save}>{editing.id ? 'Guardar' : 'Crear'}</button>
            </div>
          </div>
        </div>
      )}

      {addingLot && newLot && (
        <div className="modal-overlay"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 30, overflow: 'auto' }}>
          <div className="card" style={{ maxWidth: 540, width: '100%', marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h3 style={{ margin: 0 }}>Recibir un lote</h3>
              <button className="btn" style={{ fontSize: '1.4rem', lineHeight: 1, padding: '4px 10px' }} onClick={() => { setAddingLot(null); setNewLot(null); }} aria-label="Cerrar">×</button>
            </div>
            <div style={{ color: '#6b7280', marginBottom: 16 }}>{addingLot.medicineName}</div>

            <div className="form-grid-2">
              <div className="form-row">
                <label>N° lote *</label>
                <input className="input" value={newLot.lotNumber}
                  onChange={(e) => setNewLot({ ...newLot, lotNumber: e.target.value })} />
              </div>
              <div className="form-row">
                <label>Vencimiento *</label>
                <input className="input" type="date" value={newLot.expiryDate}
                  onChange={(e) => setNewLot({ ...newLot, expiryDate: e.target.value })} />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-row">
                <label>Conditionnement de compra ({addingLot.baseUnit} por emballage)</label>
                <input className="input" type="text" inputMode="decimal" placeholder="1" value={newLot.packSize}
                  onChange={(e) => setNewLot({ ...newLot, packSize: e.target.value.replace(',', '.') })} />
              </div>
              <div className="form-row">
                <label>{Number(newLot.packSize) > 1 ? "Cantidad de envases recibidos *" : `Cantidad recibida * (en ${addingLot.baseUnit})`}</label>
                <input className="input" type="text" inputMode="decimal" value={newLot.packagesReceived}
                  onChange={(e) => setNewLot({ ...newLot, packagesReceived: e.target.value.replace(',', '.') })} />
                {Number(newLot.packSize) > 1 && Number(newLot.packagesReceived) > 0 && (
                  <div style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: 4 }}>
                    = {totalBaseUnitsReceived(newLot).toLocaleString('es-AR')} {addingLot.baseUnit} al total
                  </div>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-row">
                <label>{Number(newLot.packSize) > 1 ? `Precio sin IVA por envase ($) — precio unitario de factura` : 'Precio unitario sin IVA ($)'}</label>
                <input className="input" type="text" inputMode="decimal" value={newLot.unitPriceHT}
                  onChange={(e) => setNewLot({ ...newLot, unitPriceHT: e.target.value.replace(',', '.') })} />
              </div>
              <div className="form-row">
                <label>Descuento Proveedor (%)</label>
                <input className="input" type="text" inputMode="decimal" placeholder="0" value={newLot.discountPct}
                  onChange={(e) => setNewLot({ ...newLot, discountPct: e.target.value.replace(',', '.') })} />
              </div>
            </div>

            <div className="form-row">
              <label>Prix net HT ($) — P.N., par {addingLot.baseUnit}</label>
              <input className="input" type="text" value={netUnitPriceHT(newLot)} disabled
                style={{ background: '#f1f5f9', color: '#475569' }} />
            </div>

            <div className="form-row">
              <label>Precio total sin IVA ($) — pagado para el lote</label>
              <input className="input" type="text" value={totalPurchasePriceHT(newLot)} disabled
                style={{ background: '#f1f5f9', color: '#475569' }} />
            </div>

            <div className="form-grid-2">
              <div className="form-row">
                <label>Fecha de compra *</label>
                <input className="input" type="date" value={newLot.purchaseDate}
                  onChange={(e) => setNewLot({ ...newLot, purchaseDate: e.target.value })} />
              </div>
              <div className="form-row">
                <label>Proveedor</label>
                <input className="input" value={newLot.supplierName}
                  onChange={(e) => setNewLot({ ...newLot, supplierName: e.target.value })} />
              </div>
            </div>

            {addingLot.vamreg && (() => {
              const pack = addingLot.vamreg.packBaseUnits;
              const total = totalBaseUnitsReceived(newLot);
              const packs = pack > 0 ? total / pack : null;
              const whole = packs != null && Math.abs(packs - Math.round(packs)) < 1e-6;
              return (
                <div className="form-row" style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 8, padding: 10 }}>
                  <label>🇧🇪 VAMREG — tipo de proveedor</label>
                  <select className="select" value={newLot.vamregProviderType}
                    onChange={(e) => setNewLot({ ...newLot, vamregProviderType: e.target.value })}>
                    <option value="">Valor predeterminado de la clínica</option>
                    {vamregProviders.map((p) => <option key={p.code} value={p.code}>{p.fr}</option>)}
                  </select>
                  {total > 0 && (
                    <div style={{ fontSize: '0.8rem', marginTop: 6, color: packs != null && whole ? '#475569' : '#b45309' }}>
                      {packs == null
                        ? '⚠️ Falta el contenido por envase en la ficha del medicamento. No se podrá declarar la recepción.'
                        : whole
                          ? `Cantidad de envases que se declararán: ${Math.round(packs)}.`
                          : `⚠️ ${total} ${addingLot.baseUnit} no equivalen a una cantidad entera de envases de (${pack} ${addingLot.baseUnit}) : VAMREG rechazará la declaración.`}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="form-row">
              <label>Notas</label>
              <textarea className="textarea" rows="2" value={newLot.notes}
                onChange={(e) => setNewLot({ ...newLot, notes: e.target.value })} />
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 8, padding: 12, marginTop: 8 }}>
              <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: 8 }}>
                💡 Recalculá el precio de venta para aplicar un margen al nuevo costo.
              </div>
              <select className="input" style={{ marginBottom: 8 }} value={marginPreset} onChange={(e) => setMarginPreset(e.target.value)}>
                <option value="stored">Margen habitual del medicamento</option>
                <option value="medicine">Margen medicamento{presets.medicine ? ` (${presets.medicine} %)` : ''}</option>
                <option value="food">Margen nourriture{presets.food ? ` (${presets.food} %)` : ''}</option>
              </select>
              <button className="btn btn-secondary" onClick={() => recalcMargin()}>
                {seesMargins ? 'Calculer Precio de venta con Margen objetivo' : 'Recalculer los Precio de venta'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => { setAddingLot(null); setNewLot(null); }}>Cancelar</button>
              <button className="btn btn-primary" onClick={saveLot}>Guardar el lote</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
