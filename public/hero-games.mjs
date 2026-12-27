// Chronological official, completed Olympic editions (newest first).
// Extraspelen 1906, cancelled and future games remain in the archive, not this gallery.
export const heroGames = [
 [
  "2026-Winter",
  "Milano Cortina"
 ],
 [
  "2024-Summer",
  "Paris"
 ],
 [
  "2022-Winter",
  "Peking"
 ],
 [
  "2020-Summer",
  "Tokyo"
 ],
 [
  "2018-Winter",
  "Pyeongchang"
 ],
 [
  "2016-Summer",
  "Rio de Janeiro"
 ],
 [
  "2014-Winter",
  "Sotji"
 ],
 [
  "2012-Summer",
  "London"
 ],
 [
  "2010-Winter",
  "Vancouver"
 ],
 [
  "2008-Summer",
  "Peking"
 ],
 [
  "2006-Winter",
  "Turin"
 ],
 [
  "2004-Summer",
  "Aten"
 ],
 [
  "2002-Winter",
  "Salt Lake City"
 ],
 [
  "2000-Summer",
  "Sydney"
 ],
 [
  "1998-Winter",
  "Nagano"
 ],
 [
  "1996-Summer",
  "Atlanta"
 ],
 [
  "1994-Winter",
  "Lillehammer"
 ],
 [
  "1992-Summer",
  "Barcelona"
 ],
 [
  "1992-Winter",
  "Albertville"
 ],
 [
  "1988-Summer",
  "Seoul"
 ],
 [
  "1988-Winter",
  "Calgary"
 ],
 [
  "1984-Summer",
  "Los Angeles"
 ],
 [
  "1984-Winter",
  "Sarajevo"
 ],
 [
  "1980-Summer",
  "Moskva"
 ],
 [
  "1980-Winter",
  "Lake Placid"
 ],
 [
  "1976-Summer",
  "Montréal"
 ],
 [
  "1976-Winter",
  "Innsbruck"
 ],
 [
  "1972-Summer",
  "München"
 ],
 [
  "1972-Winter",
  "Sapporo"
 ],
 [
  "1968-Summer",
  "Mexico City"
 ],
 [
  "1968-Winter",
  "Grenoble"
 ],
 [
  "1964-Summer",
  "Tokyo"
 ],
 [
  "1964-Winter",
  "Innsbruck"
 ],
 [
  "1960-Summer",
  "Rom"
 ],
 [
  "1960-Winter",
  "Squaw Valley"
 ],
 [
  "1956-Summer",
  "Melbourne"
 ],
 [
  "1956-Winter",
  "Cortina d’Ampezzo"
 ],
 [
  "1952-Summer",
  "Helsingfors"
 ],
 [
  "1952-Winter",
  "Oslo"
 ],
 [
  "1948-Summer",
  "London"
 ],
 [
  "1948-Winter",
  "St Moritz"
 ],
 [
  "1936-Summer",
  "Berlin"
 ],
 [
  "1936-Winter",
  "Garmisch-Partenkirchen"
 ],
 [
  "1932-Summer",
  "Los Angeles"
 ],
 [
  "1932-Winter",
  "Lake Placid"
 ],
 [
  "1928-Summer",
  "Amsterdam"
 ],
 [
  "1928-Winter",
  "St Moritz"
 ],
 [
  "1924-Summer",
  "Paris"
 ],
 [
  "1924-Winter",
  "Chamonix"
 ],
 [
  "1920-Summer",
  "Antwerpen"
 ],
 [
  "1912-Summer",
  "Stockholm"
 ],
 [
  "1908-Summer",
  "London"
 ],
 [
  "1904-Summer",
  "St Louis"
 ],
 [
  "1900-Summer",
  "Paris"
 ],
 [
  "1896-Summer",
  "Aten"
 ]
].map(([id,city])=>{
  const [year,season]=id.split('-')
  return {id,city,year,season,image:id==='2026-Winter'?'ski.webp':'olympic-heroes/'+id+'.webp'}
})
export function stepHero(index,step,length=heroGames.length){
  return Math.max(0,Math.min(length-1,index+step))
}
export function editionKey(game){
  if(String(game.year)==='1956'&&game.season==='Summer'&&(String(game.edition_id)==='48'||/stockholm/i.test(game.city||game.host_city||game.city_english||'')))return '1956-Equestrian'
  return String(game.year)+'-'+game.season
}
export function lookupHero(id,editions){
  return editions.find(game=>editionKey(game)===id)
}

// Separate, opt-in illustration scenes. Add an edition only after all assets and
// native-image focal coordinates have been verified; the first is its existing cover.
// This already-loaded gallery module carries only tiny metadata, never image bytes.
export const heroMotionScenes = {
 '2026-Winter': [
  {src:'./ski.webp',width:1672,height:941,focus:[.856,.262]},
  {src:'./olympic-heroes/2026-Winter-dolomites.webp',width:1439,height:810,focus:[.748,.615]},
  {src:'./olympic-heroes/2026-Winter-alpine.webp',width:1439,height:810,focus:[.721,.368]}
 ],
 '2024-Summer': [
  {src:'./olympic-heroes/2024-Summer.webp',width:1440,height:960,focus:[.66,.43]},
  {src:'./olympic-heroes/2024-Summer-eiffel.webp',width:1439,height:810,focus:[.75,.46]},
  {src:'./olympic-heroes/2024-Summer-fencing.webp',width:1439,height:810,focus:[.735,.32]}
 ],
 '2022-Winter': [
  {src:'./olympic-heroes/2022-Winter.webp',width:1440,height:960,focus:[.85,.35]},
  {src:'./olympic-heroes/2022-Winter-ice-ribbon.webp',width:1439,height:810,focus:[.72,.58]},
  {src:'./olympic-heroes/2022-Winter-speed-skating.webp',width:1439,height:810,focus:[.755,.37]}
 ],
 '2020-Summer': [
  {src:'./olympic-heroes/2020-Summer.webp',width:1440,height:960,focus:[.71,.29]},
  {src:'./olympic-heroes/2020-Summer-national-stadium.webp',width:1439,height:810,focus:[.75,.58]},
  {src:'./olympic-heroes/2020-Summer-sprint.webp',width:1439,height:810,focus:[.80,.23]}
 ],
 "2018-Winter": [{"src":"./olympic-heroes/2018-Winter.webp","width":1440,"height":960,"focus":[0.825,0.32]},{"src":"./olympic-heroes/2018-Winter-venue.webp","width":1439,"height":810,"focus":[0.83,0.47]},{"src":"./olympic-heroes/2018-Winter-athlete.webp","width":1439,"height":810,"focus":[0.82,0.38]}],
 "2016-Summer": [{"src":"./olympic-heroes/2016-Summer.webp","width":1440,"height":960,"focus":[0.88,0.43]},{"src":"./olympic-heroes/2016-Summer-venue.webp","width":1439,"height":810,"focus":[0.72,0.36]},{"src":"./olympic-heroes/2016-Summer-athlete.webp","width":1439,"height":810,"focus":[0.775,0.5]}],
 "2014-Winter": [{"src":"./olympic-heroes/2014-Winter.webp","width":1440,"height":960,"focus":[0.84,0.3]},{"src":"./olympic-heroes/2014-Winter-venue.webp","width":1439,"height":810,"focus":[0.81,0.38]},{"src":"./olympic-heroes/2014-Winter-athlete.webp","width":1439,"height":810,"focus":[0.735,0.17]}],
 "2012-Summer": [{"src":"./olympic-heroes/2012-Summer.webp","width":1440,"height":960,"focus":[0.835,0.32]},{"src":"./olympic-heroes/2012-Summer-tower-bridge.webp","width":1439,"height":810,"focus":[0.845,0.425]},{"src":"./olympic-heroes/2012-Summer-track-cycling.webp","width":1439,"height":810,"focus":[0.735,0.3]}],
 "2010-Winter": [{"src":"./olympic-heroes/2010-Winter.webp","width":1440,"height":960,"focus":[0.795,0.4]},{"src":"./olympic-heroes/2010-Winter-canada-place.webp","width":1439,"height":810,"focus":[0.745,0.45]},{"src":"./olympic-heroes/2010-Winter-alpine-skiing.webp","width":1439,"height":810,"focus":[0.785,0.23]}],
 "2008-Summer": [{"src":"./olympic-heroes/2008-Summer.webp","width":1440,"height":960,"focus":[0.795,0.235]},{"src":"./olympic-heroes/2008-Summer-birds-nest.webp","width":1439,"height":810,"focus":[0.72,0.51]},{"src":"./olympic-heroes/2008-Summer-butterfly.webp","width":1439,"height":810,"focus":[0.735,0.42]}],
 "2006-Winter": [{"src":"./olympic-heroes/2006-Winter.webp","width":1440,"height":960,"focus":[0.79,0.265]},{"src":"./olympic-heroes/2006-Winter-torino.webp","width":1439,"height":810,"focus":[0.73,0.46]},{"src":"./olympic-heroes/2006-Winter-sestriere.webp","width":1439,"height":810,"focus":[0.75,0.39]}],
 "2004-Summer": [{"src":"./olympic-heroes/2004-Summer.webp","width":1440,"height":960,"focus":[0.63,0.4]},{"src":"./olympic-heroes/2004-Summer-panathenaic.webp","width":1439,"height":810,"focus":[0.78,0.5]},{"src":"./olympic-heroes/2004-Summer-swimming.webp","width":1439,"height":810,"focus":[0.84,0.49]}],
 "2002-Winter": [{"src":"./olympic-heroes/2002-Winter.webp","width":1440,"height":960,"focus":[0.9,0.32]},{"src":"./olympic-heroes/2002-Winter-saltlake.webp","width":1439,"height":810,"focus":[0.775,0.41]},{"src":"./olympic-heroes/2002-Winter-halfpipe.webp","width":1439,"height":810,"focus":[0.67,0.2]}]
}
