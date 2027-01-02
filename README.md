# Ritmo

App personal de entrenamiento en español, adaptable a móvil. JavaScript nativo sin dependencias de ejecución. Python 3 para el servidor local y Node.js 18+ para pruebas/build (CI usa Node 24).

## Desarrollo y publicación

```sh
npm ci           # herramientas de prueba (no dependencias de la web)
npm start        # servidor en 5173
npm test         # calendario, datos, reglas y sincronización con transporte simulado
npm run build    # genera únicamente la web pública en _site
npm run test:browser # con el servidor ya activo y Chromium instalado
```

Usa el checkout existente en `/workspace/App-Entrenamiento`; no hace falta crear un worktree. Los procesos se vuelven a iniciar en cada tarea. Comprueba el servidor internamente con `curl --fail http://127.0.0.1:5173/`.

Las pruebas de navegador usan Chromium (`/usr/bin/chromium`, configurable con `CHROMIUM_PATH`) y dos contextos aislados con una API simulada. `RITMO_TEST_URL` permite probar otro servidor. No se conectan a cuentas reales.

El workflow `.github/workflows/pages.yml` ejecuta las pruebas, construye `_site` y lo publica con GitHub Pages al subir a `main`. En GitHub, Settings → Pages → Source debe ser GitHub Actions. La web es https://paukeir.github.io/App-Entrenamiento/ . No se publica el SQL ni los tests. Configuración de cuenta y base de datos: [supabase/README.md](supabase/README.md).

En iPhone, Safari → Compartir → Añadir a pantalla de inicio. Icono `r.` opaco de 180×180. Si iOS conserva el anterior, vuelve a añadir el acceso directo sin borrar los datos de Safari.

## Flujo de entrenamiento

- Hoy, semana, historial y objetivo/carreras.
- Plan previsto separado de reporte realizado; running, gimnasio y descansos.
- El martes 3/11/2026 incluye los siete ejercicios reales aportados en el chat, con pesos y repeticiones en rango, calentamiento e intensidad.
- La captura del 2–8 de noviembre se incorpora como propuesta que el usuario puede aprobar. Sábado descanso; 5K opcional y rodaje alternativo de 7–9 km el domingo. Confirmar la 5K en Mi objetivo cambia la sesión prevista del domingo. El viernes no tiene ejercicios acordados: se muestra una referencia del historial, pero hace falta editar/guardar su detalle para usarlo en continuidad automática.
- Reportes por serie, calentamiento realizado, sensaciones, esfuerzo, motivo de cambios y métricas de running. Un reporte por día.
- Fotos desplegables de los ejercicios, con dos posiciones y aviso sobre variantes de máquina/técnica. Fuente y licencia en `assets/exercises/ATTRIBUTION.md`.
- Referencias de gimnasio tomadas del plan específico; si falta, de la última sesión anterior al día, evitando usar una rutina futura como referencia.
- Los datos iniciales del gimnasio del 27/10 y la plancha de 3×60 s se conservan. Las migraciones no sustituyen planes ni duraciones ya editados.

## Continuidad automática sin IA

Se ejecuta al guardar o abrir la app; no requiere mantener el chat ni hacer llamadas de IA. No hay ejecución en segundo plano con la app cerrada. El perfil permite activar/desactivar la continuidad y confirmar o eliminar carreras.

Para generar la siguiente semana necesita una semana completa definida/aprobada, todos los reportes de sesiones previstos (completados, parciales o no realizados), distancias de running y ejercicios de gimnasio. Si falta información, lo indica y no inventa una semana.

Las reglas conservan la distribución de la semana de origen y respetan sus descansos. Mantienen las cargas salvo fatiga, esfuerzo ≥8/10 o incumplimiento: reducen running un 20% y series de fuerza. Con molestias se pausa. Dos semanas completas de sensaciones favorables y esfuerzo ≤6/10 permiten hasta un 5% de distancia adicional solo si todos los rodajes eran suaves y no hay carrera confirmada en las próximas dos semanas; no se aumenta además la intensidad. Los pesos parten de la última sesión comparable. Solo se añade el incremento configurado para ese ejercicio si se completaron las series y repeticiones, se registraron al menos 3 repeticiones en reserva y el esfuerzo fue ≤7/10, sin fatiga ni carrera cercana. No se aumentan las cargas por el mero hecho de actualizar la web. Una carrera confirmada en domingo reduce los rodajes previos un 35% e incorpora su distancia real. Una carrera en otro día o varias carreras requieren ajustar la distribución manualmente.

La semana generada se marca como propuesta automática y explica su motivo. No reemplaza una semana que ya tenga algún plan o reporte, ni genera semanas en cascada. Las reglas son conservadoras y limitadas; no reproducen el razonamiento de las conversaciones previas ni sustituyen una planificación individual profesional.

## Guardado y sincronización

Sin Supabase configurado, los datos se guardan solo en este navegador (`ritmo.v1`). El botón de cuenta indica que la conexión está pendiente. Con Supabase, al entrar con la misma cuenta en ambos dispositivos se comprueban cambios cada 10 segundos, al guardar y al volver a la app. Hay combinación de cambios independientes, protección frente a escrituras obsoletas y resolución explícita de conflictos. Los cambios sin red quedan pendientes. No se actualiza un formulario mientras lo estás editando.

Exportar/restaurar JSON conserva los datos; restaurar sustituye el historial tras confirmación. Descarga copias antes de borrar los datos del navegador. La app no conecta con Strava ni lee capturas automáticamente: las métricas se transcriben manualmente. La configuración pública de Supabase no contiene claves secretas; no pongas contraseñas ni claves de IA en el frontend.

## Revisiones de plan y Evolución

`plan-updates.js` contiene cambios fechados y versionados acordados con el usuario. La revisión del 9–15/11 actualiza martes y jueves, mantiene descanso viernes y las competiciones del sábado (HYATLON) y domingo (10K Sagunto). Se aplica una vez al abrir o recibir datos, incluso sobre planes obsoletos ya guardados; copia las versiones anteriores a `planArchive`, accesible desde la web. No cambia sesiones que ya tengan reporte ni vuelve a sustituir ajustes manuales después de aplicar la revisión. Actualizar el código y actualizar una prescripción son operaciones distintas.

Evolución muestra kilómetros semanales, ritmo, velocidad, FC y cadencia de las sesiones registradas. Los pesos se agrupan por ejercicio y unidad (total, por mano o por lado); la gráfica muestra la mejor serie realizada por sesión y sus repeticiones. Los periodos y ejercicios se pueden filtrar. Las sesiones híbridas no se comparan como running continuo.

Las zonas Z1–Z5 se introducen en minutos desde el reloj: no se reconstruyen con la FC media. Se necesitan las cinco cifras; 0 significa sin tiempo en esa zona. No se permiten totales superiores a la duración más un minuto de tolerancia por redondeo. Comparar zonas presupone que los límites del reloj no cambiaron.

Las estimaciones son extrapolaciones de Riegel (exponente 1,06) desde la última carrera de los últimos 90 días, completada con distancia, duración y esfuerzo ≥8/10. Se identifica la referencia. No equivalen a predicciones de Garmin/VO₂ máx.; ±5% es un margen ilustrativo, no estadístico. Los rodajes suaves y HYATLON se excluyen. Sin referencia suficiente no se muestra una marca.

Las futuras rutinas con origen `rules` recogen las cargas reales; no se cambian automáticamente los planes manuales ni las prescripciones acordadas. En Editar plan se configura el incremento disponible por ejercicio (no superior al 10% de la carga actual) y al reportar se indican las repeticiones en reserva. No se acumulan subidas al recargar la app. Los bloques por metros del HYATLON se pueden registrar por tanda.

## Ajustes dentro de la semana

Desde Hoy o desde una sesión de la semana, abre **Ajustar entrenamiento**. Puedes elegir una situación o escribir una frase breve para que el entrenador la interprete. Las propuestas se calculan localmente con el calendario confirmado, las sesiones recientes, las sensaciones y la disponibilidad. Revisa los días afectados y el motivo antes de aplicar. El archivo conserva las versiones anteriores y los reportes completados o parciales se mantienen. Si se registra una omisión, el reporte conserva la sesión prevista.

Las preferencias de acceso, descanso y duración máxima se editan en **Mi objetivo**. Las sensaciones de hoy son opcionales. Un registro de dolor detiene la promoción automática de carga y permite proponer recuperación. El motor semanal conserva el requisito de una semana registrada y aprobada como referencia.

## Incorporar historial sin restaurar la cuenta

**Incorporar historial** lee un archivo JSON con formato `ritmo-training-1` y muestra los reportes, planes y competiciones que se añadirían. Las coincidencias de fecha o identificador conservan el reporte existente. Tampoco se sobrescriben planes previos. Los datos se guardan mediante el flujo habitual y se sincronizan si la cuenta está conectada. El archivo de aportaciones personales se mantiene fuera de los archivos públicos del repositorio y del build.

## Semana, parciales y pliometría

Hoy muestra desde la fecha actual hasta el domingo. Mi semana conserva los siete días y el acceso al archivo del plan. En los días registrados, la fila muestra la actividad realizada y el reporte conserva su referencia prevista. Puedes adjuntar hasta tres capturas comprimidas de los parciales. Se guardan con el reporte y se incluyen en las copias y la sincronización. El tamaño total se limita al espacio admitido por el documento de la cuenta.

Al guardar un cambio, la revisión de carga puede proponer reducciones en días pendientes. La propuesta permite elegir los cambios y guarda el plan anterior cuando los aceptas. La pliometría usa contactos registrados, técnica, esfuerzo y molestias para orientar la progresión. Los tres tiempos de una carrera se guardan por separado cuando están disponibles.

## Temporada 2027

El calendario migra Nantes, el triatlón de Valencia y el circuito popular una sola vez. Edita participación, prioridad, modalidad y objetivo en Mi objetivo. Las pruebas provisionales aparecen como objetivos, sin convertirse en sesiones de competición hasta confirmarlas. En Evolución, la comparación de modalidades usa las distancias de Valencia, parámetros introducidos y tiempos de transición. El informe de enero mide únicamente las sesiones registradas y distingue distancia total y distancia continua.

Las referencias comunicadas sin fecha se conservan como referencias de partida y no se introducen como sesiones ficticias. Los resultados privados de la cuenta se siguen guardando en Supabase. Los valores de partida incorporados al código de esta aplicación son visibles en el repositorio. Usa las pantallas de registro para añadir métricas opcionales y actividades combinadas. La carga semanal muestra minutos, volumen por disciplina, contactos y el cálculo min × RPE donde hay datos.

## Entrenamiento adaptativo y carga

En **Mi objetivo → Preferencias de planificación** se puede editar un periodo temporal, sus horarios y la fecha confirmada de disponibilidad de bicicleta. **Actualizar** revisa los días pendientes y la semana siguiente. Usa los registros recientes, las competiciones y las restricciones para proponer cambios. El plan de vuelta se aplica una sola vez. Las sesiones realizadas se conservan.

El registro de gimnasio permite indicar calentamiento o serie efectiva, RIR, descanso, técnica, sensaciones y molestias por serie. Una subida requiere alcanzar el rango completo, margen y técnica suficientes y un incremento configurado. Evolución muestra cargas, series, repeticiones, volumen efectivo y comparativas por deporte. La carga de una sesión solo se calcula cuando existen duración y RPE registrados.

Los datos personales adicionales se pueden introducir desde **Pegar historial** o **Incorporar historial**. RITMO muestra una vista previa, conserva los registros coincidentes y completa métricas ausentes cuando coinciden la fecha y la actividad.

### Registro de fuerza y pliometría

Durante una sesión, el lápiz permite editar, sustituir o quitar un ejercicio. Las
flechas mueven el ejercicio con sus series y notas. «Añadir ejercicio» permite
buscar por nombre o músculo y «Otro» guarda el nombre en el catálogo personal
al guardar el reporte. El orden realizado queda en el historial. Para reutilizar
la estructura en el mismo día de la semana, marca «Actualizar también mi rutina
habitual». La planificación sigue evaluando disponibilidad y recuperación.

El selector de unidades admite kg y kg/lado sin convertir automáticamente los
números introducidos. Se aceptan decimales con coma o punto. El peso de barra
se anota aparte cuando procede. Los borradores se conservan en el navegador
que inició el registro. Tras guardar el reporte, se sincroniza con la cuenta
igual que cualquier otro entrenamiento.

Si se programa pliometría, aparece antes de la fuerza. También se puede añadir
manualmente. Cada aterrizaje bilateral cuenta una vez, los ejercicios anotados
por pierna suman ambos lados y los saltos reactivos desde caída contabilizan
el apoyo reactivo y el aterrizaje final. Se pueden corregir contactos por serie.
La coordinación se registra aparte. La progresión automática inicial aumenta
como máximo una repetición por serie de un ejercicio tras dos exposiciones
comparables bien toleradas.

En Evolución, «Equilibrio muscular» muestra cobertura de fuerza en ventanas
móviles de 7, 14 y 28 días, separando las series directas de las secundarias.
Configura «Planificar fuerza» en los días de disponibilidad para ajustar el
número de sesiones. El planificador combina el estímulo reciente, los días
disponibles, el tiempo de sesión y las restricciones por fatiga y competición.

Las pruebas específicas están en `tests/strength-session.test.js` y
`tests/browser/strength.mjs`. Ejecuta `npm test` y `npm run test:browser`
con la aplicación servida localmente.
