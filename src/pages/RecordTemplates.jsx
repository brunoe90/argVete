import { RECORD_TYPES, recordTypeLabel } from '../lib/recordTypes.js';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { TEMPLATE_VARIABLES, placeholderTabHandler } from '../lib/recordTemplates.js';


const blankTemplate = () => ({ name: '', recordType: 'Consultation', title: '', description: '', treatment: '' });

export default function RecordTemplates() {
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'veterinarian';
  const [templates, setTemplates] = useState([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      setTemplates(await window.api.recordTemplates.list());
    } catch (e) {
      alert('Error de cargando : ' + e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((t) =>
      (t.name || '').toLowerCase().includes(q) || (t.recordType || '').toLowerCase().includes(q));
  }, [templates, search]);

  async function remove(t) {
    if (!confirm(`¿Eliminar la plantilla «${t.name}»?`)) return;
    try {
      await window.api.recordTemplates.delete(t.id);
      load();
    } catch (e) {
      alert('Error : ' + e.message);
    }
  }

  if (editing) {
    return (
      <TemplateEditor
        editing={editing}
        setEditing={setEditing}
        onCancel={() => setEditing(null)}
        onSaved={() => { setEditing(null); load(); }}
      />
    );
  }

  return (
    <div>
      <div className="page-header">
        <h2>Plantillas de informes</h2>
        {canEdit && <button className="btn btn-primary" onClick={() => setEditing(blankTemplate())}>+ Nueva plantilla</button>}
      </div>

      <div className="card">
        <input
          className="input"
          placeholder="Buscar una plantilla…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div style={{ marginTop: 8, fontSize: '0.85rem', color: '#6b7280' }}>
          {filtered.length} plantilla{filtered.length > 1 ? 's' : ''}
          {templates.length !== filtered.length ? ` (sobre ${templates.length})` : ''}
          {' '}— Podés usarlas desde «+ Nueva prestación» en la ficha del animal.
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="empty-state">Cargando…</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            Todavía no hay plantillas. Creá una con el texto base del informe y completá los datos de cada paciente cuando la uses.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Type de prestación</th>
                <th>Título</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.name}</strong></td>
                  <td>{recordTypeLabel(t.recordType) || '—'}</td>
                  <td style={{ color: '#475569' }}>{t.title || '—'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {canEdit && (
                      <>
                        <button className="btn btn-secondary" onClick={() => setEditing({ ...t })}>Editar</button>
                        <button className="btn" style={{ marginLeft: 6 }}
                          onClick={() => setEditing({ ...t, id: undefined, name: `${t.name} (copia)` })}>Duplicar</button>
                        <button className="btn" style={{ marginLeft: 6, color: '#dc2626' }} onClick={() => remove(t)}>×</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function TemplateEditor({ editing, setEditing, onCancel, onSaved }) {
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setEditing({ ...editing, [k]: v });
  const rowsFor = (text, min) => Math.min(24, Math.max(min, String(text || '').split('\n').length + 1));

  async function save() {
    if (!editing.name?.trim()) { alert('Ingresá un nombre para la plantilla.'); return; }
    const payload = {
      name: editing.name.trim(),
      recordType: editing.recordType,
      title: editing.title,
      description: editing.description,
      treatment: editing.treatment,
    };
    setSaving(true);
    try {
      if (editing.id) await window.api.recordTemplates.update(editing.id, payload);
      else await window.api.recordTemplates.create(payload);
      onSaved();
    } catch (e) {
      alert('Error : ' + e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>{editing.id ? 'Editar plantilla' : 'Nueva plantilla'}</h2>
        <div>
          <button className="btn" onClick={onCancel} disabled={saving}>Cancelar</button>
          <button className="btn btn-primary" style={{ marginLeft: 6 }} onClick={save} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>

      <div className="card" style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.6 }}>
        <strong>Campos para completar:</strong> escribilos entre corchetes, por ejemplo <code>[izquierdo/derecho]</code> o <code>[..]</code>. En la prestación, <kbd>Tab</kbd> selecciona el campo siguiente (<kbd>Mayús</kbd>+<kbd>Tab</kbd> el anterior). Escribí para reemplazar el texto seleccionado.
        <br />
        <strong>Se completan automáticamente con los datos de la ficha:</strong>{' '}
        {TEMPLATE_VARIABLES.map((v, i) => (
          <span key={v.key}>{i > 0 && ', '}<code>{`{{${v.key}}}`}</code> ({v.label})</span>
        ))}
        . Si falta un dato en la ficha, se muestra <code>[..]</code>.
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label>Nombre de la plantilla *</label>
            <input className="input" value={editing.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Type de prestación</label>
            <select className="select" value={editing.recordType || ''} onChange={(e) => set('recordType', e.target.value)}>
              {RECORD_TYPES.map((t) => <option key={t} value={t}>{recordTypeLabel(t)}</option>)}
            </select>
          </div>
        </div>
        <div className="form-row cols-1">
          <div className="form-group">
            <label>Título del prestación</label>
            <input className="input" value={editing.title || ''} onKeyDown={(e) => placeholderTabHandler(e)}
              onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="form-group">
            <label>Descripción / examen clínico</label>
            <textarea className="textarea" value={editing.description || ''} rows={rowsFor(editing.description, 8)}
              onKeyDown={(e) => placeholderTabHandler(e)} onChange={(e) => set('description', e.target.value)}
              style={{ fontFamily: 'inherit' }} />
          </div>
          <div className="form-group">
            <label>Tratamiento / receta</label>
            <textarea className="textarea" value={editing.treatment || ''} rows={rowsFor(editing.treatment, 5)}
              onKeyDown={(e) => placeholderTabHandler(e)} onChange={(e) => set('treatment', e.target.value)}
              style={{ fontFamily: 'inherit' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
