const { species, recordTypes, appointments } = require('./public/labels-es.json');

// Traducir al mostrar los datos, sin modificar fichas ni tipos personalizados.
function label(names, value) {
  return Object.hasOwn(names, value) ? names[value] : value;
}

module.exports = {
  speciesLabel: (value) => label(species, value),
  recordTypeLabel: (value) => label(recordTypes, value),
  appointmentLabel: (value) => label(appointments, value),
};
