const categories = [
  ['danza', 'Academias de baile', 'Dance academies', [2,3,4,5,6,8,9,10,12,15]],
  ['futbol', 'Escuelas de fútbol', 'Soccer schools', [2,4,5,7,8,9,13,14,17,19]],
  ['music', 'Escuelas de música', 'Music schools', [1,3,4,5,6,7,11,13,15,16]],
  ['marcial', 'Artes marciales', 'Martial arts', [1,2,3,4,7,9,12,13,16,18]],
  ['aula', 'Centros de formación', 'Learning centers', [1,2,4,5,7,9,11,14,17,18]],
  ['deportes', 'Academias deportivas', 'Sports academies', [1,2,3,4,5,7,8,9,11,13]],
  ['artes', 'Talleres creativos', 'Creative workshops', [1,2,3,5,7,8,9,12,14,16]],
  ['espacios', 'Espacios para enseñar', 'Places to teach', [1,2,3,5,6,8,10,13,16,17]],
  ['comunidad', 'Comunidad y actividades', 'Community and activities', [1,3,4,5,6,7,8,14,18,19]],
  ['admin', 'El día a día de una academia', 'Day-to-day academy operations', [2,3,4,5,6,8,10,13,15,16]]
];

export function selectGallery(photos) {
  const byId = new Map(photos.map(photo=>[photo.id,photo]));
  return categories.map(([key,es,en,numbers])=>({
    es,en,
    photos:numbers.map(number=>{
      const id=key+'-'+String(number).padStart(2,'0');
      const item=byId.get(id);
      if (!item) throw new Error('Missing landing gallery photo: '+id);
      return {file:item.file,es:item.es,en:item.en};
    })
  }));
}
