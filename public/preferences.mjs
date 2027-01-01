// Device-local display defaults only. Archive identifiers and facts stay immutable.
export const DEFAULT_YEAR_KEY='os.defaultYear';
export const DEFAULT_FAVOURITE_KEY='os.favorite';
export const validYear=value=>typeof value==='string'&&/^\d{4}$/.test(value);
export function readDefaultYear(storage=globalThis.localStorage){
 try{const year=storage?.getItem(DEFAULT_YEAR_KEY);return validYear(year)?year:''}catch{return ''}
}
export function storePreferences({year,nation},storage=globalThis.localStorage){
 if((year!==''&&!validYear(year))||!nation||!/^[A-Z0-9]{2,5}$/.test(nation))return false;
 try{
  storage.setItem(DEFAULT_YEAR_KEY,year);storage.setItem(DEFAULT_FAVOURITE_KEY,nation);
  return true;
 }catch{return false}
}
export const yearScope=year=>validYear(year)?'year:'+year:'';
export const scopedYear=value=>typeof value==='string'&&/^year:\d{4}$/.test(value)?value.slice(5):'';
export function editionMatches(row,value){
 const year=scopedYear(value);
 return !value||(year?String(row.year)===year:row.id===value);
}
// A year with more than one Games must never silently become one edition.
export function preferredEdition(year,ids){
 if(!validYear(year))return '';
 const matching=[...new Set(ids.filter(id=>id.startsWith(year+'-')))];
 return matching.length>1?yearScope(year):matching[0]||'';
}
export function addCombinedYears(ids){
 const counts=new Map();
 for(const id of ids){const year=id.slice(0,4);if(validYear(year))counts.set(year,(counts.get(year)||0)+1)}
 const seen=new Set(),out=[];
 for(const id of ids){const year=id.slice(0,4);if(counts.get(year)>1&&!seen.has(year)){out.push(yearScope(year));seen.add(year)}out.push(id)}
 return out;
}
