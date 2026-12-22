import { species } from '../../server-deploy/public/labels-es.json';

// Las fichas y VAMREG usan las claves originales.
export function speciesLabel(value) {
  return Object.hasOwn(species, value) ? species[value] : value;
}
