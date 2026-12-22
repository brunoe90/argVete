import { recordTypes } from '../../server-deploy/public/labels-es.json';

// Las claves originales determinan los plazos de los recordatorios.
export const RECORD_TYPES = Object.keys(recordTypes);
export const recordTypeLabel = (type) => Object.hasOwn(recordTypes, type) ? recordTypes[type] : type;
