import { speciesLabel } from '../lib/species.js';
import React, { useState } from 'react';
import Modal from './Modal.jsx';
import SearchSelect from './SearchSelect.jsx';

export const SPECIES = ['Chien', 'Chat', 'Lapin', 'NAC', 'Oiseau', 'Reptile', 'Cheval', 'Autre'];
const SEX = [{ v: 'M', l: 'macho' }, { v: 'F', l: 'Hembra' }];

const emptyPatient = (ownerId) => ({
  ownerId: ownerId || '', name: '', species: 'Chien', breed: '', sex: 'M',
  birthDate: '', weight: '', color: '', microchipId: '',
  sterilized: false, allergies: '', notes: '',
});

// Reusable "create / edit patient" popup. Pass `initialOwnerId` (+ `lockOwner`)
// to open it pre-filled for a known owner (e.g. from the owner's own page).
export default function PatientFormModal({ owners, initialOwnerId, patient, lockOwner, onClose, onSaved }) {
  const [editing, setEditing] = useState(() => patient
    ? { ...patient, sterilized: !!patient.sterilized, weight: patient.weight ?? '' }
    : emptyPatient(initialOwnerId));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!editing.ownerId || !editing.name) {
      alert('Se requieren el propietario y el nombre');
      return;
    }
    setSaving(true);
    try {
      const data = { ...editing, weight: editing.weight ? parseFloat(editing.weight) : null };
      const saved = editing.id
        ? await window.api.patients.update(editing.id, data)
        : await window.api.patients.create(data);
      onSaved(saved);
    } catch (e) {
      alert('Error : ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing.id ? 'Editar paciente' : 'Nuevo paciente'}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>Guardar</button>
        </>
      }
    >
      <div className="form-row">
        <div className="form-group">
          <label>Propietario *</label>
          <SearchSelect
            value={editing.ownerId}
            onChange={(id) => setEditing({ ...editing, ownerId: id })}
            options={owners.map((o) => ({
              id: o.id,
              label: `${o.lastName} ${o.firstName}`,
              sub: [o.email, o.phone].filter(Boolean).join(' · ') || null,
              keywords: `${o.email || ''} ${o.phone || ''} ${o.city || ''}`,
            }))}
            placeholder="Buscar un propietario…"
            disabled={lockOwner}
          />
        </div>
        <div className="form-group">
          <label>Nombre *</label>
          <input className="input" value={editing.name}
            onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus />
        </div>
      </div>
      <div className="form-row cols-3">
        <div className="form-group">
          <label>Especie *</label>
          <select className="select" value={editing.species}
            onChange={(e) => setEditing({ ...editing, species: e.target.value })}>
            {SPECIES.map((s) => <option key={s} value={s}>{speciesLabel(s)}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Raza</label>
          <input className="input" value={editing.breed || ''}
            onChange={(e) => setEditing({ ...editing, breed: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Sexo</label>
          <select className="select" value={editing.sex || ''}
            onChange={(e) => setEditing({ ...editing, sex: e.target.value })}>
            <option value="">—</option>
            {SEX.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row cols-3">
        <div className="form-group">
          <label>Fecha de nacimiento</label>
          <input className="input" type="date" value={editing.birthDate || ''}
            onChange={(e) => setEditing({ ...editing, birthDate: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Peso (kg)</label>
          <input className="input" type="number" step="0.1" value={editing.weight || ''}
            onChange={(e) => setEditing({ ...editing, weight: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Color</label>
          <input className="input" value={editing.color || ''}
            onChange={(e) => setEditing({ ...editing, color: e.target.value })} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>N.º de microchip</label>
          <input className="input" value={editing.microchipId || ''}
            onChange={(e) => setEditing({ ...editing, microchipId: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Esterilizado</label>
          <select className="select" value={editing.sterilized ? '1' : '0'}
            onChange={(e) => setEditing({ ...editing, sterilized: e.target.value === '1' })}>
            <option value="0">No</option>
            <option value="1">Sí</option>
          </select>
        </div>
      </div>
      <div className="form-row cols-1">
        <div className="form-group">
          <label>Alergias</label>
          <input className="input" value={editing.allergies || ''}
            onChange={(e) => setEditing({ ...editing, allergies: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Notas</label>
          <textarea className="textarea" value={editing.notes || ''}
            onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
        </div>
      </div>
    </Modal>
  );
}
