import React from 'react';

// Conditions d'utilisation acceptées au premier démarrage (création du cabinet),
// puis une fois par l'administrateur sur les installations existantes.
// Changer TERMS_VERSION (ici ET dans server-deploy/server.js) redemande l'accord
// à l'administrateur au prochain démarrage.
export const TERMS_VERSION = '1';

export function TermsText() {
  return (
    <div style={{
      maxHeight: 260, overflowY: 'auto', fontSize: 13, lineHeight: 1.5,
      border: '1px solid var(--border, #e5e7eb)', borderRadius: 8,
      padding: '10px 14px', background: 'var(--bg-subtle, #f9fafb)', textAlign: 'left',
    }}>
      <p style={{ marginTop: 0 }}>
        <strong>Software libre y gratuito.</strong> Colveto se distribuye gratuitamente bajo la licencia
        libre GNU AGPL-3.0. No hay venta, suscripción ni contrato de servicio.
      </p>
      <p>
        <strong>Sin ninguna garantía.</strong> Colveto se ofrece tal cual. Sus autores no garantizan su funcionamiento ni su adecuación a tu actividad. En los límites previstos por la ley, no se responsabilizan por daños relacionados con su uso, incluidas pérdidas de datos y errores de facturación (artículos 15 y 16 de la licencia).
      </p>
      <p>
        <strong>Tus datos permanecen en tus equipos.</strong> Los datos se guardan únicamente en tus equipos o servidor. Los autores de Colveto no los almacenan. La clínica es la única responsable de su tratamiento conforme al RGPD, su seguridad y sus{' '}
        <strong>copias de seguridad</strong>. Verificá periódicamente las copias de seguridad y conservá una fuera de la clínica.
      </p>
      <p>
        <strong>Tus obligaciones legales siguen siendo tu responsabilidad.</strong> Colveto te ayuda, pero no garantiza que la clínica cumpla sus obligaciones de facturación, IVA, contabilidad, protección de datos, registro de medicamentos y declaración del uso de antibióticos ante las autoridades. Revisá los resultados del programa.
      </p>
      <p style={{ marginBottom: 0 }}>
        <strong>Soporte de la comunidad.</strong> La comunidad brinda ayuda voluntaria en la página de GitHub del proyecto, sin plazos ni obligación de responder.
      </p>
    </div>
  );
}

export function TermsCheckbox({ checked, onChange }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 12, fontSize: 14, textAlign: 'left' }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        style={{ marginTop: 3 }} />
      <span>Leí estas condiciones y las acepto en nombre de la clínica.</span>
    </label>
  );
}
