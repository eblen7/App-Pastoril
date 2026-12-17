import { hectareas, distancia, dentro, centroide, longitud, caja } from '../js/geo/superficie.js';

const lat = -33.68, lon = -65.46;
const dLat = 1000 / 110574;
const dLon = 1000 / (111320 * Math.cos(lat * Math.PI / 180));
// cuadrado de 1 km x 1 km
const cuadrado = { type:'Polygon', coordinates:[[
  [lon,lat],[lon+dLon,lat],[lon+dLon,lat+dLat],[lon,lat+dLat],[lon,lat]]] };

const ha = hectareas(cuadrado);
console.log('cuadrado de 1 km x 1 km ->', ha.toFixed(2), 'ha   (esperado ~100)');
console.assert(Math.abs(ha-100) < 1, 'FALLA area');

// con un agujero de 200 x 200 m adentro
const conAgujero = { type:'Polygon', coordinates:[
  cuadrado.coordinates[0],
  [[lon+0.2*dLon,lat+0.2*dLat],[lon+0.4*dLon,lat+0.2*dLat],
   [lon+0.4*dLon,lat+0.4*dLat],[lon+0.2*dLon,lat+0.4*dLat],[lon+0.2*dLon,lat+0.2*dLat]]] };
console.log('con agujero de 200x200 m ->', hectareas(conAgujero).toFixed(2), 'ha   (esperado ~96)');

console.log('distancia 1 km       ->', distancia([lon,lat],[lon,lat+dLat]).toFixed(1), 'm');
console.log('punto adentro        ->', dentro([lon+dLon/2, lat+dLat/2], cuadrado), '(esperado true)');
console.log('punto afuera         ->', dentro([lon-0.01, lat], cuadrado), '(esperado false)');
console.log('punto en el agujero  ->', dentro([lon+0.3*dLon, lat+0.3*dLat], conAgujero), '(esperado false)');
console.log('centroide            ->', centroide(cuadrado).map(n=>n.toFixed(4)).join(', '));
console.log('largo de linea       ->', longitud({type:'LineString',coordinates:[[lon,lat],[lon,lat+dLat],[lon+dLon,lat+dLat]]}).toFixed(0), 'm (esperado ~2000)');
console.log('caja                 ->', caja(cuadrado).map(n=>n.toFixed(4)).join(', '));

// Feature envuelto
console.log('Feature              ->', hectareas({type:'Feature',geometry:cuadrado,properties:{}}).toFixed(2), 'ha');
// MultiPolygon de dos cuadrados
console.log('MultiPolygon x2      ->', hectareas({type:'MultiPolygon',coordinates:[cuadrado.coordinates,
  [[[lon+2*dLon,lat],[lon+3*dLon,lat],[lon+3*dLon,lat+dLat],[lon+2*dLon,lat+dLat],[lon+2*dLon,lat]]]]}).toFixed(2),'ha (esperado ~200)');
