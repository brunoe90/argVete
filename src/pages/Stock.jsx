import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function daysUntil(iso) {
  if (!iso) return Infinity;
  const d = new Date(iso);
  const now = new Date();
  return Math.ceil((d - now) / 86400000);
}

function expiryBadge(iso) {
  const days = daysUntil(iso);
  if (days < 0) return { label: 'Vencido', color: '#dc2626' };
  if (days <= 30) return { label: days === 0 ? 'Vence hoy' : days === 1 ? 'Vence mañana' : `Vence en ${days} días`, color: '#dc2626' };
  if (days <= 90) return { label: days === 0 ? 'Vence hoy' : days === 1 ? 'Vence mañana' : `Vence en ${days} días`, color: '#f59e0b' };
  return null;
}

export default function Stock() {
  const [lots, setLots] = useState([]);
  const [filter, setFilter] = useState('all'); // all | expiring30 | expiring90 | lowStock | empty
  const [search, setSearch] = useState('');
  const [qtyEdit, setQtyEdit] = useState(null); // { id, value }

  async function load() {
    const opts = { withZeroStock: filter === 'empty' ? '1' : '' };
    if (filter === 'expiring30') opts.expiringInDays = 30;
    if (filter === 'expiring90') opts.expiringInDays = 90;
    if (filter === 'lowStock') opts.lowStockOnly = '1';
    const list = await window.api.lots.list(opts);
    setLots(list);
  }

  async function saveQty() {
    if (!qtyEdit) return;
    const v = Number(String(qtyEdit.value).replace(',', '.'));
    if (isNaN(v) || v < 0) {
      alert('Cantidad no válida.');
      return;
    }
    try {
      await window.api.lots.update(qtyEdit.id, { remainingQuantityBaseUnit: v });
      setQtyEdit(null);
      load();
    } catch (e) {
      alert('Error: ' + e.message);
    }
  }

  useEffect(() => { load(); }, [filter]);

  const filtered = search.trim()
    ? lots.filter((l) =>
        (l.medicineName || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.lotNumber || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.supplierName || '').toLowerCase().includes(search.toLowerCase())
      )
    : lots;

  const counts = {
    all: lots.length,
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Inventario</h2>
          <div style={{ color: '#6b7280', fontSize: '0.9rem' }}>
            <Link to="/medicines">→ Ir al catálogo de medicamentos</Link> para agregar lotes nuevos
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <button className={'btn ' + (filter === 'all' ? 'btn-primary' : 'btn-secondary')} onClick={() => setFilter('all')}>
            Todos los lotes activos
          </button>
          <button className={'btn ' + (filter === 'expiring30' ? 'btn-primary' : 'btn-secondary')} onClick={() => setFilter('expiring30')}>
            ⚠️ Vencen en 30 días
          </button>
          <button className={'btn ' + (filter === 'expiring90' ? 'btn-primary' : 'btn-secondary')} onClick={() => setFilter('expiring90')}>
            Vencen en 90 días
          </button>
          <button className={'btn ' + (filter === 'lowStock' ? 'btn-primary' : 'btn-secondary')} onClick={() => setFilter('lowStock')}>
            📉 Inventario bajo
          </button>
          <button className={'btn ' + (filter === 'empty' ? 'btn-primary' : 'btn-secondary')} onClick={() => setFilter('empty')}>
            Incluir lotes agotados
          </button>
        </div>
        <input className="input" placeholder="Buscar por medicamento, número de lote, proveedor…"
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <div style={{ marginTop: 8, fontSize: '0.85rem', color: '#6b7280' }}>
          {filtered.length} lote{filtered.length > 1 ? 's' : ''}
          {lots.length !== filtered.length ? ` (sobre ${lots.length})` : ''}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No hay lotes que coincidan con los filtros.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Medicamento</th>
                <th>N° Lote</th>
                <th>Vencimiento</th>
                <th style={{ textAlign: 'right' }}>Restante</th>
                <th>Proveedor</th>
                <th>Recibido el</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => {
                const badge = expiryBadge(l.expiryDate);
                return (
                  <tr key={l.id} style={{ opacity: l.remainingQuantityBaseUnit > 0 ? 1 : 0.5 }}>
                    <td><strong>{l.medicineName}</strong></td>
                    <td><code>{l.lotNumber}</code></td>
                    <td>
                      {fmtDate(l.expiryDate)}
                      {badge && (
                        <span style={{
                          marginLeft: 8, padding: '2px 8px', borderRadius: 6,
                          background: badge.color + '22', color: badge.color,
                          fontSize: '0.78em', fontWeight: 500,
                        }}>{badge.label}</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {qtyEdit?.id === l.id ? (
                        <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', justifyContent: 'flex-end' }}>
                          <input
                            className="input"
                            type="text"
                            inputMode="decimal"
                            autoFocus
                            style={{ width: 80, textAlign: 'right', padding: '2px 6px' }}
                            value={qtyEdit.value}
                            onChange={(e) => setQtyEdit({ ...qtyEdit, value: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveQty();
                              if (e.key === 'Escape') setQtyEdit(null);
                            }}
                          />
                          <span style={{ color: '#6b7280' }}>{l.baseUnit}</span>
                          <button className="btn" style={{ color: '#16a34a', padding: '2px 8px' }} onClick={saveQty} title="Validar">✓</button>
                          <button className="btn" style={{ padding: '2px 8px' }} onClick={() => setQtyEdit(null)} title="Cancelar">×</button>
                        </span>
                      ) : (
                        <span
                          style={{ cursor: 'pointer' }}
                          title="Hacé clic para ajustar la cantidad restante por pérdida, rotura o recuento"
                          onClick={() => setQtyEdit({ id: l.id, value: String(l.remainingQuantityBaseUnit) })}
                        >
                          {Number(l.remainingQuantityBaseUnit).toLocaleString('es-AR')} {l.baseUnit}
                          <span style={{ color: '#9ca3af', fontSize: '0.85em' }}> / {Number(l.initialQuantityBaseUnit).toLocaleString('es-AR')}</span>
                          {' '}✎
                        </span>
                      )}
                    </td>
                    <td>{l.supplierName || '—'}</td>
                    <td>{fmtDate(l.purchaseDate)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
