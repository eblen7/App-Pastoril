import { vigentes, ocupaciones, estadoParcela, parcelaDeRodeo, dias }
  from '../js/core/derivar.js';

let n = 0, malos = 0;
const comprobar = (titulo, real, esperado) => {
  n++;
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  if (!ok) { malos++; console.log('  FALLA ', titulo, '\n    obtuve  ', JSON.stringify(real), '\n    esperaba', JSON.stringify(esperado)); }
  else console.log('  ok    ', titulo);
};
const ev = (id, tipo, fecha, parcela, rodeo, extra = {}) =>
  ({ id, tipo, fecha, parcela_id: parcela, rodeo_id: rodeo, creado_en: `2026-01-01T00:00:0${id}Z`, ...extra });

console.log('\n— días —');
comprobar('mismo día', dias('2026-12-01','2026-12-01'), 0);
comprobar('cinco días', dias('2026-12-01','2026-12-06'), 5);
comprobar('cruce de mes', dias('2026-11-28','2026-12-03'), 5);
comprobar('cruce de año', dias('2026-12-30','2027-01-02'), 3);

console.log('\n— ocupación simple —');
let e = [ ev(1,'entrada','2026-12-01','P1','R1'), ev(2,'salida','2026-12-05','P1','R1') ];
comprobar('una ocupación cerrada', ocupaciones(e),
  [{parcela_id:'P1',rodeo_id:'R1',desde:'2026-12-01',hasta:'2026-12-05'}]);
comprobar('queda en descanso', estadoParcela(e,'P1','2026-12-14'),
  {estado:'en_descanso',rodeos:[],fecha_ingreso:null,dias_ocupacion:null,ultima_salida:'2026-12-05',dias_descanso:9});

console.log('\n— rodeo todavía adentro —');
e = [ ev(1,'entrada','2026-12-10','P2','R1') ];
comprobar('ocupación abierta', estadoParcela(e,'P2','2026-12-14').estado, 'en_pastoreo');
comprobar('días de ocupación', estadoParcela(e,'P2','2026-12-14').dias_ocupacion, 4);
comprobar('ubica el rodeo', parcelaDeRodeo(e,'R1'), 'P2');

console.log('\n— dos rodeos en la misma parcela —');
e = [ ev(1,'entrada','2026-12-10','P3','R1'), ev(2,'entrada','2026-12-12','P3','R2'),
      ev(3,'salida','2026-12-13','P3','R1') ];
comprobar('solo queda R2', estadoParcela(e,'P3','2026-12-14').rodeos, ['R2']);
comprobar('sigue en pastoreo', estadoParcela(e,'P3','2026-12-14').estado, 'en_pastoreo');
comprobar('cuenta desde la entrada más vieja que siga abierta',
  estadoParcela(e,'P3','2026-12-14').fecha_ingreso, '2026-12-12');

console.log('\n— un rodeo que vuelve a la misma parcela —');
e = [ ev(1,'entrada','2026-11-01','P4','R1'), ev(2,'salida','2026-11-05','P4','R1'),
      ev(3,'entrada','2026-12-01','P4','R1'), ev(4,'salida','2026-12-04','P4','R1') ];
comprobar('dos ocupaciones', ocupaciones(e).length, 2);
comprobar('toma la última salida', estadoParcela(e,'P4','2026-12-14').ultima_salida, '2026-12-04');
comprobar('descanso desde la última', estadoParcela(e,'P4','2026-12-14').dias_descanso, 10);

console.log('\n— anulación —');
e = [ ev(1,'entrada','2026-12-01','P5','R1'), ev(2,'salida','2026-12-05','P5','R1'),
      ev(3,'anulacion','2026-12-06','P5','R1',{anula_evento_id:2}) ];
comprobar('la salida anulada no cuenta', vigentes(e).length, 1);
comprobar('vuelve a estar en pastoreo', estadoParcela(e,'P5','2026-12-14').estado, 'en_pastoreo');

console.log('\n— eventos cargados fuera de orden —');
e = [ ev(3,'salida','2026-12-05','P6','R1'), ev(1,'entrada','2026-12-01','P6','R1') ];
comprobar('se ordenan por fecha', ocupaciones(e),
  [{parcela_id:'P6',rodeo_id:'R1',desde:'2026-12-01',hasta:'2026-12-05'}]);

console.log('\n— salida sin entrada previa —');
e = [ ev(1,'salida','2026-12-05','P7','R1') ];
comprobar('no inventa una ocupación', ocupaciones(e), []);
comprobar('queda sin registro', estadoParcela(e,'P7','2026-12-14').estado, 'sin_registro');

console.log('\n— parcela sin nada —');
comprobar('sin registro', estadoParcela([],'P8','2026-12-14').estado, 'sin_registro');

console.log(`\n${n - malos}/${n} comprobaciones correctas`);
process.exit(malos ? 1 : 0);
