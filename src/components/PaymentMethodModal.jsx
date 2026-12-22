import React, { useState } from 'react';
import Modal from './Modal.jsx';

export const PAYMENT_METHODS = {
  cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia', payconiq: 'Payconiq', cheque: 'Cheque',
};

// Demande le mode de paiement avant de marquer une facture payée.
export default function PaymentMethodModal({ invoiceNumber, onConfirm, onClose, title, confirmLabel = 'Marcar como pagada', initial = '' }) {
  const [method, setMethod] = useState(initial);
  const [saving, setSaving] = useState(false);

  const confirm = async () => {
    setSaving(true);
    try {
      await onConfirm(method);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={title || `Factura ${invoiceNumber} Pagada`}
      onClose={() => !saving && onClose()}
      footer={
        <>
          <button className="btn" disabled={saving} onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={!method || saving} onClick={confirm}>
            {saving ? 'Guardando…' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="form-group">
        <label>Medio de pago *</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {Object.entries(PAYMENT_METHODS).map(([key, label]) => (
            <button key={key} type="button"
              className={'btn' + (method === key ? ' btn-primary' : '')}
              onClick={() => setMethod(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
