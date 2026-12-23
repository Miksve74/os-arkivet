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
