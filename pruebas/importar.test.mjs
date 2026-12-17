import { leerCoordenadas, cerrarAnillo } from '../js/geo/importar.js';
import { hectareas } from '../js/geo/superficie.js';
const c = leerCoordenadas(`
  -65.4600,-33.6800,0 -65.4492,-33.6800,0
  -65.4492,-33.6710,0 -65.4600,-33.6710,0`);
console.log('coordenadas leidas :', c.length, '(esperado 4)');
console.log('primera            :', c[0].join(', '));
const anillo = cerrarAnillo([...c]);
console.log('anillo cerrado     :', anillo.length, 'puntos; cierra =',
  anillo[0][0] === anillo[anillo.length-1][0] && anillo[0][1] === anillo[anillo.length-1][1]);
console.log('superficie         :', hectareas({type:'Polygon',coordinates:[anillo]}).toFixed(1), 'ha');
console.log('altitud ignorada   :', leerCoordenadas('-65.46,-33.68,250')[0].length === 2);
