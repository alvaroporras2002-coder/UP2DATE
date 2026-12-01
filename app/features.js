export const features = [
  {
    key:'students', paths:{es:'/funciones/alumnos',en:'/en/features/students'},
    photos:['aula','artes'], name:['Alumnos','Students'], plan:['Inicio en adelante','Start and above'],
    title:['Organiza tu directorio de alumnos','Organize your student directory'],
    intro:['Importa tu lista, asigna tarifas y consulta el historial de cada alumno en el mismo lugar.',
      'Import your list, assign rates and look up each student’s history in one place.'],
    sections:[
      { title:['Crea tu directorio','Build your directory'], cards:[
        ['Inscripciones del mes','This month’s enrollments','Agrega las fichas nuevas cuando alguien se incorpora a un curso.','Add a record when someone joins a course.'],
        ['Listas que ya tienes','Lists you already use','Importa tu hoja de Excel o CSV y revisa las filas antes de confirmar.','Import your Excel or CSV sheet and review the rows before confirming.'],
        ['Datos de contacto','Contact details','Guarda el número que usarás para preparar recordatorios por WhatsApp.','Save the number you will use to prepare WhatsApp reminders.']
      ]},
      { title:['Adapta las tarifas','Set the right rates'], cards:[
        ['Tarifa de la academia','Academy rate','Define el importe habitual que usarán los alumnos sin tarifa propia.','Set the default amount for students without an individual rate.'],
        ['Cuotas individuales','Individual fees','Da una tarifa distinta a quien toma clases privadas o tiene un acuerdo especial.','Set a different rate for private lessons or individual arrangements.'],
        ['Cambios para el próximo mes','Changes for next month','Actualiza una tarifa para futuras cuotas y conserva los importes ya emitidos.','Update a rate for future fees while keeping the amounts already issued.']
      ]},
      { title:['Mantén un historial útil','Keep a useful history'], cards:[
        ['Búsqueda rápida','Quick search','Encuentra la ficha por nombre cuando te consulten por un pago.','Find a record by name when someone asks about a payment.'],
        ['Alumnos activos e inactivos','Active and inactive students','Marca una pausa o un retiro sin borrar el historial del alumno.','Mark a pause or departure while keeping the student’s history.'],
        ['Historial de mensualidades','Monthly fee history','Revisa las cuotas que se emitieron para el alumno y su estado.','Review the fees issued for a student and see their status.']
      ]}
    ]
  },
  {
    key:'fees',paths:{es:'/funciones/mensualidades',en:'/en/features/monthly-fees'},
    photos:['admin','music'],name:['Mensualidades','Monthly fees'],plan:['Inicio en adelante','Start and above'],
    title:['Sigue cada mensualidad hasta su pago','Follow each monthly fee through payment'],
    intro:['Emite las cuotas del mes y consulta lo cobrado, lo pendiente y lo vencido.',
      'Issue the month’s fees and see what was collected, what is pending and what is overdue.'],
    sections:[
      { title:['Prepara el mes','Prepare for the month'],cards:[
        ['Vista previa antes de emitir','Preview before issuing','Revisa los alumnos y sus importes antes de crear las cuotas.','Review the students and amounts before creating fees.'],
        ['Una cuota por alumno y mes','One fee per student and month','Vuelve a ejecutar la emisión si entran alumnos nuevos. La app evita duplicados.','Run issuance again if new students join. The app prevents duplicates.'],
        ['Vencimiento claro','Clear due dates','Consulta la fecha de vencimiento junto al importe de cada mensualidad.','See the due date next to the amount of each fee.']
      ]},
      { title:['Registra lo que recibes','Record what you receive'],cards:[
        ['Pagos completos','Full payments','Marca una cuota pagada cuando recibas el pago por el medio que ya usas.','Mark a fee as paid when you receive payment through your usual method.'],
        ['Abonos y saldo','Partial payments and balance','Registra pagos en partes y revisa cuánto falta por cobrar.','Record payments in installments and see what is still owed.'],
        ['Descuentos y correcciones','Discounts and corrections','Aplica un descuento o revierte el último pago si hubo un error de registro.','Apply a discount or reverse the last payment if a record was entered in error.']
      ]},
      { title:['Revisa el cierre de mes','Review your month-end totals'],cards:[
        ['Resumen de cobros','Collections overview','Consulta lo pagado, pendiente y vencido para el mes seleccionado.','See paid, pending and overdue fees for the selected month.'],
        ['Cuotas con distintas monedas','Fees in different currencies','Consulta totales por moneda cuando existan cuotas emitidas en monedas diferentes.','See totals by currency when fees were issued in different currencies.'],
        ['Archivo para tu control','Export for your records','Desde Impulso, descarga las mensualidades en CSV para revisarlas en tu hoja de cálculo.','On Growth and above, export monthly fees to CSV for spreadsheet review.']
      ]}
    ]
  },
  {
    key:'reminders',paths:{es:'/funciones/recordatorios',en:'/en/features/reminders'},
    photos:['comunidad','deportes'],name:['Recordatorios','Reminders'],plan:['Inicio en adelante','Start and above'],
    title:['Prepara el próximo recordatorio con el saldo correcto','Prepare your next reminder with the right balance'],
    intro:['Prioriza cuotas por días de atraso y prepara mensajes de WhatsApp con el importe, la fecha y tus instrucciones de pago.',
      'Prioritize fees by days overdue and prepare WhatsApp messages with the balance, due date and your payment instructions.'],
    sections:[
      { title:['Decide a quién escribir','Decide who to contact'],cards:[
        ['Pendientes del mes','This month’s outstanding fees','Abre la lista de cuotas que todavía tienen saldo pendiente.','Open the list of fees with a balance still due.'],
        ['Filtros por atraso','Overdue filters','Consulta primero las cuotas con más días de atraso cuando tengas poco tiempo.','Review the oldest overdue fees first when time is limited.'],
        ['Saldo actualizado','Current balance','Si ya hubo un abono, el mensaje toma en cuenta el saldo que queda.','If a partial payment was made, the message uses the remaining balance.']
      ]},
      { title:['Prepara el mensaje','Prepare the message'],cards:[
        ['Datos del alumno','Student details','El mensaje reúne el nombre, el saldo y la fecha de vencimiento.','The message brings together the name, balance and due date.'],
        ['Instrucciones de pago','Payment instructions','Incluye las indicaciones que tu academia configuró para recibir pagos.','Include the instructions your academy set up for receiving payments.'],
        ['WhatsApp o copiar','WhatsApp or copy','Edita el texto y ábrelo en WhatsApp o cópialo para compartirlo por otro medio.','Edit the text and open it in WhatsApp or copy it to share through another channel.']
      ]},
      { title:['Guarda el seguimiento','Keep track of follow-ups'],cards:[
        ['Registro de envío manual','Manual send record','Marca un recordatorio como enviado después de compartirlo.','Mark a reminder as sent after you share it.'],
        ['Notas para el próximo contacto','Notes for the next follow-up','Anota si una familia acordó una fecha o pidió verificar el importe.','Note whether a family agreed on a date or asked to confirm the amount.'],
        ['Plantillas reutilizables','Reusable templates','Desde Impulso, guarda textos para situaciones que se repiten.','On Growth and above, save reusable messages for common situations.']
      ]}
    ]
  },
  {
    key:'groups',paths:{es:'/funciones/grupos',en:'/en/features/groups'},
    photos:['danza','futbol'],name:['Grupos','Groups'],plan:['Impulso y Expansión','Growth and Expansion'],
    title:['Ordena a tus alumnos por grupo','Organize students by group'],
    intro:['Crea grupos para tus clases o equipos y revisa sus alumnos y mensualidades por separado.',
      'Create groups for your classes or teams and review their students and fees separately.'],
    sections:[
      { title:['Crea grupos que reflejen tus clases','Create groups that reflect your classes'],cards:[
        ['Nivel de aprendizaje','Skill level','Distingue los grupos de iniciación de los que ya tienen experiencia.','Separate beginner groups from classes for experienced students.'],
        ['Equipos y categorías','Teams and divisions','Usa los nombres con los que tu academia ya organiza sus equipos.','Use the names your academy already uses to organize teams.'],
        ['Clases por horario','Classes by time slot','Identifica cada grupo con el horario o modalidad que corresponda.','Identify each group by its schedule or format.']
      ]},
      { title:['Encuentra el grupo que necesitas','Find the group you need'],cards:[
        ['Asignación desde la ficha','Assignment from student records','Selecciona el grupo en la ficha de cada alumno.','Select a group from each student’s record.'],
        ['Filtro de alumnos','Student filter','Reduce la lista a un solo grupo cuando quieras revisar su directorio.','Narrow the list to a single group when reviewing its directory.'],
        ['Control de alumnos activos','Active student list','Revisa quién sigue activo y quién tomó una pausa.','Check who is still active and who is taking a break.']
      ]},
      { title:['Revisa cobros por grupo','Review collections by group'],cards:[
        ['Cuotas de cada clase','Fees by class','Consulta las mensualidades del grupo para el período seleccionado.','Review the group’s fees for the selected period.'],
        ['Resumen del grupo','Group overview','Usa sus totales de cobro para ver lo pendiente antes de dar seguimiento.','Use the group’s collection totals to see what is outstanding before following up.'],
        ['Capacidad del plan','Plan capacity','Impulso incluye grupos y admite hasta 200 alumnos activos.','Growth includes groups and supports up to 200 active students.']
      ]}
    ]
  },
  {
    key:'locations',paths:{es:'/funciones/sedes',en:'/en/features/locations'},
    photos:['espacios','marcial'],name:['Sedes','Locations'],plan:['Plan Expansión','Expansion plan'],
    title:['Consulta tus cobros por sede o en conjunto','See collections by location or together'],
    intro:['Asigna cada alumno a una sede y consulta el resumen local o consolidado desde el mismo panel.',
      'Assign students to locations and review local or consolidated collections from one dashboard.'],
    sections:[
      { title:['Organiza dónde enseñas','Organize where you teach'],cards:[
        ['Sede principal','Primary location','Crea una sede para tu espacio de trabajo principal.','Create a location for your primary teaching space.'],
        ['Espacios adicionales','Additional spaces','Agrega otras sedes cuando abras clases en más lugares.','Add locations when you start teaching in more places.'],
        ['Asignación de alumnos','Assign students','Selecciona la sede correspondiente en la ficha de cada alumno.','Select the matching location on each student’s record.']
      ]},
      { title:['Encuentra las cuotas de una sede','Find fees for a specific location'],cards:[
        ['Filtro por sede','Location filter','Consulta un directorio más acotado cuando estés revisando una sede.','Narrow the directory when you are reviewing one location.'],
        ['Importes por ubicación','Totals by location','Revisa lo pagado y lo pendiente para el mes que selecciones.','Review paid and outstanding amounts for the month you select.'],
        ['Grupos y sedes','Groups and locations','Combina una organización por grupos con la ubicación donde entrenan.','Organize students by group and by the location where they train.']
      ]},
      { title:['Pasa de una sede al total','Go from one location to the overall total'],cards:[
        ['Vista consolidada','Consolidated view','Consulta en una sola pantalla los cobros de todas las sedes.','Review collections from all locations in a single view.'],
        ['Seguimiento por ubicación','Location-specific follow-up','Usa el informe por sede para identificar dónde quedan cuotas pendientes.','Use the location report to identify where fees are still outstanding.'],
        ['Capacidad para crecer','Room to grow','Expansión admite hasta 500 alumnos activos y conserva las funciones de Impulso.','Expansion supports up to 500 active students and includes Growth features.']
      ]}
    ]
  }
];

export const featureForPath = path => features.find(feature=>Object.values(feature.paths).includes(path));
export const featurePaths = features.flatMap(feature=>Object.values(feature.paths));
