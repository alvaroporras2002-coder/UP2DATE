const categories = [
  ['danza', [2,3,4,5,6,8,9,10,12,15]],
  ['futbol', [2,4,5,7,8,9,13,14,17,19]],
  ['music', [1,3,4,5,6,7,11,13,15,16]],
  ['marcial', [1,2,3,4,7,9,12,13,16,18]],
  ['aula', [1,2,4,5,7,9,11,14,17,18]],
  ['deportes', [1,2,3,4,5,7,8,9,11,13]],
  ['artes', [1,2,3,5,7,8,9,12,14,16]],
  ['espacios', [1,2,3,5,6,8,10,13,16,17]],
  ['comunidad', [1,3,4,5,6,7,8,14,18,19]],
  ['admin', [2,3,4,5,6,8,10,13,15,16]]
];

export function selectFeaturePhotos(photos) {
  const byId = new Map(photos.map(photo=>[photo.id,photo]));
  return Object.fromEntries(categories.map(([key,numbers])=>[key,
    numbers.map(number=>{
      const id=key+'-'+String(number).padStart(2,'0');
      const item=byId.get(id);
      if (!item) throw new Error('Missing feature photo: '+id);
      return {file:item.file,es:item.es,en:item.en};
    })]));
}
