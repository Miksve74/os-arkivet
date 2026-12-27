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
 "2002-Winter": [{"src":"./olympic-heroes/2002-Winter.webp","width":1440,"height":960,"focus":[0.9,0.32]},{"src":"./olympic-heroes/2002-Winter-saltlake.webp","width":1439,"height":810,"focus":[0.775,0.41]},{"src":"./olympic-heroes/2002-Winter-halfpipe.webp","width":1439,"height":810,"focus":[0.67,0.2]}],
 "2000-Summer": [{"src":"./olympic-heroes/2000-Summer.webp","width":1440,"height":960,"focus":[0.675,0.31]},{"src":"./olympic-heroes/2000-Summer-venue.webp","width":1439,"height":810,"focus":[0.79,0.52]},{"src":"./olympic-heroes/2000-Summer-athlete.webp","width":1439,"height":810,"focus":[0.78,0.4]}],
 "1998-Winter": [{"src":"./olympic-heroes/1998-Winter.webp","width":1440,"height":960,"focus":[0.64,0.21]},{"src":"./olympic-heroes/1998-Winter-venue.webp","width":1439,"height":810,"focus":[0.77,0.51]},{"src":"./olympic-heroes/1998-Winter-athlete.webp","width":1439,"height":810,"focus":[0.86,0.28]}],
 "1996-Summer": [{"src":"./olympic-heroes/1996-Summer.webp","width":1440,"height":960,"focus":[0.825,0.36]},{"src":"./olympic-heroes/1996-Summer-venue.webp","width":1439,"height":810,"focus":[0.72,0.72]},{"src":"./olympic-heroes/1996-Summer-athlete.webp","width":1439,"height":810,"focus":[0.795,0.21]}],
 "1994-Winter": [{"src":"./olympic-heroes/1994-Winter.webp","width":1440,"height":960,"focus":[0.694,0.3125]},{"src":"./olympic-heroes/1994-Winter-venue.webp","width":1439,"height":810,"focus":[0.86,0.47]},{"src":"./olympic-heroes/1994-Winter-athlete.webp","width":1439,"height":810,"focus":[0.865,0.3]}],
 "1992-Summer": [{"src":"./olympic-heroes/1992-Summer.webp","width":1440,"height":960,"focus":[0.6,0.445]},{"src":"./olympic-heroes/1992-Summer-venue.webp","width":1439,"height":810,"focus":[0.704,0.27]},{"src":"./olympic-heroes/1992-Summer-athlete.webp","width":1439,"height":810,"focus":[0.79,0.105]}],
 "1992-Winter": [{"src":"./olympic-heroes/1992-Winter.webp","width":1440,"height":960,"focus":[0.766,0.307]},{"src":"./olympic-heroes/1992-Winter-venue.webp","width":1439,"height":810,"focus":[0.852,0.315]},{"src":"./olympic-heroes/1992-Winter-athlete.webp","width":1439,"height":810,"focus":[0.854,0.206]}],
 "1988-Winter": [{"src":"./olympic-heroes/1988-Winter.webp","width":1440,"height":960,"focus":[0.866,0.337]},{"src":"./olympic-heroes/1988-Winter-venue.webp","width":1439,"height":810,"focus":[0.69,0.29]},{"src":"./olympic-heroes/1988-Winter-athlete.webp","width":1439,"height":810,"focus":[0.8,0.24]}],
 "1988-Summer": [{"src":"./olympic-heroes/1988-Summer.webp","width":1440,"height":960,"focus":[0.696,0.447]},{"src":"./olympic-heroes/1988-Summer-venue.webp","width":1439,"height":810,"focus":[0.77,0.45]},{"src":"./olympic-heroes/1988-Summer-athlete.webp","width":1439,"height":810,"focus":[0.8,0.21]}],
 "1984-Winter": [{"src":"./olympic-heroes/1984-Winter.webp","width":1440,"height":960,"focus":[0.745,0.314]},{"src":"./olympic-heroes/1984-Winter-venue.webp","width":1439,"height":810,"focus":[0.8,0.42]},{"src":"./olympic-heroes/1984-Winter-athlete.webp","width":1439,"height":810,"focus":[0.73,0.11]}],
 "1984-Summer": [{"src":"./olympic-heroes/1984-Summer.webp","width":1440,"height":960,"focus":[0.853,0.115]},{"src":"./olympic-heroes/1984-Summer-venue.webp","width":1439,"height":810,"focus":[0.781,0.445]},{"src":"./olympic-heroes/1984-Summer-athlete.webp","width":1439,"height":810,"focus":[0.782,0.232]}],
 "1980-Summer": [{"src":"./olympic-heroes/1980-Summer.webp","width":1440,"height":960,"focus":[0.819,0.18]},{"src":"./olympic-heroes/1980-Summer-venue.webp","width":1439,"height":810,"focus":[0.793,0.337]},{"src":"./olympic-heroes/1980-Summer-athlete.webp","width":1439,"height":810,"focus":[0.709,0.111]}],
 "1980-Winter": [{"src":"./olympic-heroes/1980-Winter.webp","width":1440,"height":960,"focus":[0.853,0.287]},{"src":"./olympic-heroes/1980-Winter-venue.webp","width":1439,"height":810,"focus":[0.849,0.238]},{"src":"./olympic-heroes/1980-Winter-athlete.webp","width":1439,"height":810,"focus":[0.808,0.365]}],
 "1976-Summer": [{"src":"./olympic-heroes/1976-Summer.webp","width":1440,"height":960,"focus":[0.83,0.24]},{"src":"./olympic-heroes/1976-Summer-venue.webp","width":1439,"height":810,"focus":[0.84,0.32]},{"src":"./olympic-heroes/1976-Summer-athlete.webp","width":1439,"height":810,"focus":[0.76,0.27]}],
 "1976-Winter": [{"src":"./olympic-heroes/1976-Winter.webp","width":1440,"height":960,"focus":[0.81,0.36]},{"src":"./olympic-heroes/1976-Winter-venue.webp","width":1439,"height":810,"focus":[0.87,0.36]},{"src":"./olympic-heroes/1976-Winter-athlete.webp","width":1439,"height":810,"focus":[0.87,0.34]}],
 "1972-Summer": [{"src":"./olympic-heroes/1972-Summer.webp","width":1440,"height":960,"focus":[0.88,0.59]},{"src":"./olympic-heroes/1972-Summer-venue.webp","width":1439,"height":810,"focus":[0.72,0.36]},{"src":"./olympic-heroes/1972-Summer-athlete.webp","width":1439,"height":810,"focus":[0.88,0.25]}],
 "1972-Winter": [{"src":"./olympic-heroes/1972-Winter.webp","width":1440,"height":960,"focus":[0.6,0.12]},{"src":"./olympic-heroes/1972-Winter-venue.webp","width":1439,"height":810,"focus":[0.881,0.38]},{"src":"./olympic-heroes/1972-Winter-athlete.webp","width":1439,"height":810,"focus":[0.866,0.3]}],
 "1968-Summer": [{"src":"./olympic-heroes/1968-Summer.webp","width":1440,"height":960,"focus":[0.667,0.215]},{"src":"./olympic-heroes/1968-Summer-venue.webp","width":1439,"height":810,"focus":[0.802,0.622]},{"src":"./olympic-heroes/1968-Summer-athlete.webp","width":1439,"height":810,"focus":[0.874,0.196]}],
 "1968-Winter": [{"src":"./olympic-heroes/1968-Winter.webp","width":1440,"height":960,"focus":[0.682,0.377]},{"src":"./olympic-heroes/1968-Winter-venue.webp","width":1439,"height":810,"focus":[0.867,0.395]},{"src":"./olympic-heroes/1968-Winter-athlete.webp","width":1439,"height":810,"focus":[0.756,0.188]}],
 "1964-Summer": [{"src":"./olympic-heroes/1964-Summer.webp","width":1440,"height":960,"focus":[0.794,0.195]},{"src":"./olympic-heroes/1964-Summer-venue.webp","width":1439,"height":810,"focus":[0.786,0.45]},{"src":"./olympic-heroes/1964-Summer-athlete.webp","width":1439,"height":810,"focus":[0.7,0.337]}],
 "1964-Winter": [{"src":"./olympic-heroes/1964-Winter.webp","width":1440,"height":960,"focus":[0.674,0.143]},{"src":"./olympic-heroes/1964-Winter-venue.webp","width":1439,"height":810,"focus":[0.868,0.307]},{"src":"./olympic-heroes/1964-Winter-athlete.webp","width":1439,"height":810,"focus":[0.72,0.284]}],
 "1960-Summer": [{"src":"./olympic-heroes/1960-Summer.webp","width":1440,"height":960,"focus":[0.841,0.134]},{"src":"./olympic-heroes/1960-Summer-venue.webp","width":1439,"height":810,"focus":[0.73,0.42]},{"src":"./olympic-heroes/1960-Summer-athlete.webp","width":1439,"height":810,"focus":[0.718,0.255]}],
 "1960-Winter": [{"src":"./olympic-heroes/1960-Winter.webp","width":1440,"height":960,"focus":[0.845,0.29]},{"src":"./olympic-heroes/1960-Winter-venue.webp","width":1439,"height":810,"focus":[0.79,0.65]},{"src":"./olympic-heroes/1960-Winter-athlete.webp","width":1439,"height":810,"focus":[0.747,0.24]}],
 "1956-Summer": [{"src":"./olympic-heroes/1956-Summer.webp","width":1440,"height":960,"focus":[0.839,0.136]},{"src":"./olympic-heroes/1956-Summer-venue.webp","width":1439,"height":810,"focus":[0.76,0.428]},{"src":"./olympic-heroes/1956-Summer-athlete.webp","width":1439,"height":810,"focus":[0.854,0.385]}],
 "1956-Winter": [{"src":"./olympic-heroes/1956-Winter.webp","width":1440,"height":960,"focus":[0.77,0.33]},{"src":"./olympic-heroes/1956-Winter-venue.webp","width":1439,"height":810,"focus":[0.775,0.38]},{"src":"./olympic-heroes/1956-Winter-athlete.webp","width":1439,"height":810,"focus":[0.739,0.257]}],
 "1932-Summer": [{"src":"./olympic-heroes/1932-Summer.webp","width":1440,"height":960,"focus":[0.87,0.17]},{"src":"./olympic-heroes/1932-Summer-venue.webp","width":1439,"height":810,"focus":[0.79,0.45]},{"src":"./olympic-heroes/1932-Summer-athlete.webp","width":1439,"height":810,"focus":[0.81,0.18]}],
 "1932-Winter": [{"src":"./olympic-heroes/1932-Winter.webp","width":1440,"height":960,"focus":[0.85,0.35]},{"src":"./olympic-heroes/1932-Winter-venue.webp","width":1439,"height":810,"focus":[0.86,0.46]},{"src":"./olympic-heroes/1932-Winter-athlete.webp","width":1439,"height":810,"focus":[0.87,0.26]}],
 "1928-Summer": [{"src":"./olympic-heroes/1928-Summer.webp","width":1440,"height":960,"focus":[0.84,0.17]},{"src":"./olympic-heroes/1928-Summer-venue.webp","width":1439,"height":810,"focus":[0.68,0.3]},{"src":"./olympic-heroes/1928-Summer-athlete.webp","width":1439,"height":810,"focus":[0.81,0.18]}],
 "1948-Winter": [{"src":"./olympic-heroes/1948-Winter.webp","width":1440,"height":960,"focus":[0.746,0.292]},{"src":"./olympic-heroes/1948-Winter-venue.webp","width":1439,"height":810,"focus":[0.812,0.31]},{"src":"./olympic-heroes/1948-Winter-athlete.webp","width":1439,"height":810,"focus":[0.782,0.145]}],
 "1936-Summer": [{"src":"./olympic-heroes/1936-Summer.webp","width":1440,"height":960,"focus":[0.795,0.204]},{"src":"./olympic-heroes/1936-Summer-venue.webp","width":1439,"height":810,"focus":[0.781,0.31]},{"src":"./olympic-heroes/1936-Summer-athlete.webp","width":1439,"height":810,"focus":[0.741,0.219]}],
 "1936-Winter": [{"src":"./olympic-heroes/1936-Winter.webp","width":1440,"height":960,"focus":[0.716,0.267]},{"src":"./olympic-heroes/1936-Winter-venue.webp","width":1439,"height":810,"focus":[0.854,0.4]},{"src":"./olympic-heroes/1936-Winter-athlete.webp","width":1439,"height":810,"focus":[0.803,0.228]}],
 "1952-Summer": [{"src":"./olympic-heroes/1952-Summer.webp","width":1440,"height":960,"focus":[0.807,0.177]},{"src":"./olympic-heroes/1952-Summer-venue.webp","width":1439,"height":810,"focus":[0.635,0.42]},{"src":"./olympic-heroes/1952-Summer-athlete.webp","width":1439,"height":810,"focus":[0.809,0.137]}],
 "1952-Winter": [{"src":"./olympic-heroes/1952-Winter.webp","width":1440,"height":960,"focus":[0.706,0.23]},{"src":"./olympic-heroes/1952-Winter-venue.webp","width":1439,"height":810,"focus":[0.875,0.34]},{"src":"./olympic-heroes/1952-Winter-athlete.webp","width":1439,"height":810,"focus":[0.745,0.145]}],
 "1948-Summer": [{"src":"./olympic-heroes/1948-Summer.webp","width":1440,"height":960,"focus":[0.525,0.205]},{"src":"./olympic-heroes/1948-Summer-venue.webp","width":1439,"height":810,"focus":[0.899,0.31]},{"src":"./olympic-heroes/1948-Summer-athlete.webp","width":1439,"height":810,"focus":[0.828,0.153]}],
 "1928-Winter": [{"src":"./olympic-heroes/1928-Winter.webp","width":1440,"height":960,"focus":[0.847,0.229]},{"src":"./olympic-heroes/1928-Winter-venue.webp","width":1439,"height":810,"focus":[0.786,0.29]},{"src":"./olympic-heroes/1928-Winter-athlete.webp","width":1439,"height":810,"focus":[0.862,0.079]}],
 "1924-Summer": [{"src":"./olympic-heroes/1924-Summer.webp","width":1440,"height":960,"focus":[0.82,0.14]},{"src":"./olympic-heroes/1924-Summer-venue.webp","width":1439,"height":810,"focus":[0.63,0.58]},{"src":"./olympic-heroes/1924-Summer-athlete.webp","width":1439,"height":810,"focus":[0.776,0.186]}],
 "1924-Winter": [{"src":"./olympic-heroes/1924-Winter.webp","width":1440,"height":960,"focus":[0.782,0.316]},{"src":"./olympic-heroes/1924-Winter-venue.webp","width":1439,"height":810,"focus":[0.89,0.28]},{"src":"./olympic-heroes/1924-Winter-athlete.webp","width":1439,"height":810,"focus":[0.714,0.107]}],
 "1920-Summer": [{"src":"./olympic-heroes/1920-Summer.webp","width":1440,"height":960,"focus":[0.814,0.101]},{"src":"./olympic-heroes/1920-Summer-venue.webp","width":1439,"height":810,"focus":[0.815,0.488]},{"src":"./olympic-heroes/1920-Summer-athlete.webp","width":1439,"height":810,"focus":[0.742,0.149]}],
 "1912-Summer": [{"src":"./olympic-heroes/1912-Summer.webp","width":1440,"height":960,"focus":[0.862,0.147]},{"src":"./olympic-heroes/1912-Summer-venue.webp","width":1439,"height":810,"focus":[0.766,0.29]},{"src":"./olympic-heroes/1912-Summer-athlete.webp","width":1439,"height":810,"focus":[0.82,0.183]}],
 "1908-Summer": [{"src":"./olympic-heroes/1908-Summer.webp","width":1440,"height":960,"focus":[0.803,0.098]},{"src":"./olympic-heroes/1908-Summer-venue.webp","width":1439,"height":810,"focus":[0.771,0.282]},{"src":"./olympic-heroes/1908-Summer-athlete.webp","width":1439,"height":810,"focus":[0.756,0.117]}],
 "1904-Summer": [{"src":"./olympic-heroes/1904-Summer.webp","width":1440,"height":960,"focus":[0.79,0.17]},{"src":"./olympic-heroes/1904-Summer-venue.webp","width":1439,"height":810,"focus":[0.81,0.38]},{"src":"./olympic-heroes/1904-Summer-athlete.webp","width":1439,"height":810,"focus":[0.73,0.28]}],
 "1896-Summer": [{"src":"./olympic-heroes/1896-Summer.webp","width":1440,"height":960,"focus":[0.78,0.16]},{"src":"./olympic-heroes/1896-Summer-venue.webp","width":1439,"height":810,"focus":[0.75,0.43]},{"src":"./olympic-heroes/1896-Summer-athlete.webp","width":1439,"height":810,"focus":[0.81,0.16]}],
 "1900-Summer": [{"src":"./olympic-heroes/1900-Summer.webp","width":1440,"height":960,"focus":[0.72,0.26]},{"src":"./olympic-heroes/1900-Summer-venue.webp","width":1439,"height":810,"focus":[0.843,0.39]},{"src":"./olympic-heroes/1900-Summer-athlete.webp","width":1439,"height":810,"focus":[0.71,0.282]}]
}
