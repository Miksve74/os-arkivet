/* Presentation groups only. Never rewrite a historical athlete/award NOC. */
(()=>{
 const groups={LIB:'LBN',ROT:'EOR',ZZX:'MIX'}
 const labels={AHO:'Nederländska Antillerna',AIN:'Individuella neutrala idrottare',ANZ:'Australasien',BOH:'Böhmen',COR:'Koreas förenade lag',CRT:'Kreta',EOR:'Flyktinglaget',EUA:'Tysklands förenade lag',EUN:'Förenade laget (1992)',FRG:'Västtyskland',GDR:'Östtyskland',IOA:'Oberoende olympiska idrottare',IOP:'Oberoende olympiska deltagare',LBN:'Libanon',MAL:'Malaya',MIX:'Mixade lag',NBO:'Nordborneo',NFL:'Newfoundland',OAR:'Olympiska idrottare från Ryssland',RHO:'Rhodesia',ROC:'Ryska olympiska kommittén',RU1:'Ryska imperiet',SAA:'Saar',SCG:'Serbien och Montenegro',TCH:'Tjeckoslovakien',TPE:'Kinesiska Taipei',UAR:'Förenade arabrepubliken',UNK:'Nation ej belagd',URS:'Sovjetunionen',VNM:'Sydvietnam',WIF:'Västindiska federationen',YAR:'Nordjemen',YMD:'Sydjemen',YUG:'Jugoslavien'}
 const art={AHO:'aho',AIN:'ain',ANZ:'anz',BOH:'boh',COR:'cor',CRT:'crt',EOR:'olympic',EUN:'olympic',GDR:'gdr',IOA:'olympic',IOP:'olympic',MAL:'mal',MIX:'mixed',NBO:'nbo',NFL:'nfl',OAR:'olympic',RHO:'rho',ROC:'roc',SAA:'saa',SCG:'scg',TPE:'tpe',UAR:'uar',UNK:'unknown',URS:'urs',VNM:'vnm',WIF:'wif',YAR:'yar',YMD:'ymd',YUG:'yug'}
 const aliases={LBN:'LIB LBN Lebanon Libanon',EOR:'ROT EOR Refugee Olympic Team Refugee Olympic Athletes Équipe Olympique des Réfugiés Flyktinglaget',MIX:'MIX ZZX Mixed team Mixlag Mixade nationer',TPE:'TPE Taiwan Chinese Taipei Kinesiska Taipei Formosa',COR:'COR Korea Unified Korea Koreas förenade lag'}
 const canonical=code=>Object.hasOwn(groups,code)?groups[code]:code
 const same=(a,b)=>canonical(a)===canonical(b)
 const matches=(row,code,medalOnly=false)=>{
  if(!code)return true
  const c=canonical(code), r=typeof row==='string'?{noc:row}:row
  if(!r)return false
  if(c==='MIX'&&r.mixedTeamMembership)return !medalOnly||r.mixedTeamAward===true
  return same(r.noc,c)
 }
 const summaryRows=(rows,code)=>canonical(code)==='MIX'?rows.map(r=>r.mixedTeamMembership&&!r.mixedTeamAward?{...r,medal:''}:r):rows
 const label=(code,year)=>{
  const c=canonical(code),y=Number(year)
  if(c==='TPE'&&y>0&&y<1984)return y===1956?'Republiken Kina (Taiwan)':'Taiwan'
  if(c==='SCG'&&y>0&&y<2003)return 'Jugoslavien'
  if(c==='ROC'&&y===2018)return labels.OAR
  return labels[c]
 }
 const flag=(code,iso,year)=>{
  const c=canonical(code),y=Number(year)
  if(c==='TPE'&&y>0&&y<1984)return 'flags/modern/tw.svg'
  if(c==='ROC'&&y===2018)return 'flags/olympic.svg'
  if(c==='AHO'&&y>0&&y<1959)return 'flags/neutral.svg' // No independent flag documented before 1959.
  if(c==='AHO'&&y>=1959&&y<1986)return 'flags/ahostart.svg'
  return art[c]?'flags/'+art[c]+'.svg':iso[c]?'flags/modern/'+iso[c].toLowerCase()+'.svg':'flags/neutral.svg'
 }
 const alias=code=>aliases[canonical(code)]||canonical(code)
 const note=code=>canonical(code)==='MIX'?'Mixade lag: historiskt styrkta lagmedlemskap; idrottarnas egna NOC behålls. Flernationella klubblag kan visas bland deltagarna men deras medaljer tillhör sina officiella NOC. Hedersutmärkelsen 1924 redovisas separat.':canonical(code)==='EOR'?'Flyktinglaget: ROT (2016), EOR (2020 och 2024). Historiska resultat behåller den officiella koden.':canonical(code)==='LBN'?'Libanon: äldre resultat använder LIB, senare LBN. Samma olympiska delegation.':null
 globalThis.osDelegations=Object.freeze({canonical,same,matches,summaryRows,label,flag,alias,note})
 globalThis.groupNoc=canonical
 globalThis.matchesNoc=matches
 globalThis.scopedNocRows=summaryRows
})()
