// Bounded English question syntax. No translation of entity values or guesses.
import {fold} from './ask-core.mjs'
export function englishSyntax(text){
 if(typeof text!=='string'||text.length>220||/[<>\u0000-\u001f]/u.test(text))return text
 let x=fold(text)
 if(!/^(?:who|which|how many|when|compare|top|and|what about|in |name|show|list)\b/.test(x))return text
 // Only fixed question/edition phrases, not arbitrary name substitutions.
 x=x.replace(/\b(?:at|in|during) the (\d{4}) (summer|winter) (?:olympic games|olympics)$/,'$2 olympics $1')
 .replace(/\b(?:at|in|during) the (summer|winter) (?:olympic games|olympics) (\d{4})$/,'$1 olympics $2')
 .replace(/\b(?:at|in|during) the (\d{4}) (?:olympic games|olympics)$/,'$1')
 .replace(/\b(?:at|in|during) (\d{4}) (summer|winter) (?:olympic games|olympics)$/,'$2 olympics $1')
 .replace(/\b(?:at|in|during) the (summer|winter) (?:olympic games|olympics)$/,'$1 olympics')
 .replace(/^who won the medals in (?:the )?/,'who medalled ')
 .replace(/^who medalled in (?:the )?/,'who medalled ')
 .replace(/^who won the gold medal in (?:the )?/,'who won ')
 .replace(/^who won gold in (?:the )?/,'who won ')
 .replace(/^who won the (?!medals\b)/,'who won ')
 .replace(/^((?:who won(?: the medals)?|who medalled) )men s /,'$1men ')
 .replace(/^((?:who won(?: the medals)?|who medalled) )women s /,'$1women ')
 .replace(/^who won the gold medal in /,'who won ')
 .replace(/^who won gold in /,'who won ')
 .replace(/^who won the medals /,'who medalled ')
 .replace(/^who medalled in /,'who medalled ')
 .replace(/^(how many (?:athletes|participants) (?:competed|participated)) in /,'$1 ')
 .replace(/^(which (?:country|nation)) has won /,'$1 won ')
 .replace(/^(and|what about) the (women|men)$/,'$1 $2')
 .replace(/^compare (?:the )?winning times (?:in|for) the /,'compare winning times in ')
 .replace(/^compare (?:the )?winning times (?:in|for) /,'compare winning times in ')
 .replace(/^(compare winning times in )men s /,'$1men ')
 .replace(/^(compare winning times in )women s /,'$1women ')
 .replace(/^(show|list) (?:the )?top /,'top ')
 .replace(/^(top \d+ (?:athletes|olympians)) (?:with|by) (the )?most /,'$1 most ')
 let m=x.match(/^who (?:is|was) (.+?) s most decorated (female|male) (?:athlete|olympian)$/)
 if(m)return 'which '+m[2]+' athlete has most medals from '+m[1]
 m=x.match(/^which (woman|man) has (?:won )?(?:the )?most (?:olympic )?medals(?: (.+))?$/)
 if(m)return 'which '+(m[1]==='woman'?'female':'male')+' athlete has most medals'+(m[2]?' '+m[2]:'')
 m=x.match(/^how many ((?:olympic )?medals|gold medals|silver medals|bronze medals) did (.+?) win(?: (.+))?$/)
 if(m)return 'how many '+m[1]+' did '+m[2]+(m[3]?' '+m[3]:'')
 m=x.match(/^how many ((?:olympic )?medals|gold medals|silver medals|bronze medals) has (.+?) won(?: (.+))?$/)
 if(m)return 'how many '+m[1]+' has '+m[2]+(m[3]?' '+m[3]:'')
 m=x.match(/^who (?:is|was) (?:the )?(oldest|youngest) (?:olympian|olympic athlete|olympic participant)(?: ever)?$/)
 if(m)return (m[1]==='oldest'?'aldsta':'yngsta')+' olympier'
 if(/^(?:who (?:are|were) (?:the )?)?(?:oldest and youngest|youngest and oldest) (?:olympians|olympic athletes|olympic participants)(?: ever)?$/.test(x))return 'aldsta och yngsta olympier'
 m=x.match(/^which (?:athletes|olympians) have won medals? (?:at|in) both (?:the )?summer and winter olympics$/)
 if(m)return 'vilka idrottare har tagit medaljer i bade sommar och vinter os'
 m=x.match(/^which (swedish|norwegian|finnish) (?:athletes|olympians) have won medals? (?:at|in) both (?:the )?summer and winter olympics$/)
 if(m)return 'vilka '+({swedish:'svenska',norwegian:'norska',finnish:'finska'})[m[1]]+' idrottare har tagit medaljer i bade sommar och vinter os'
 m=x.match(/^how many (?:olympic games|olympics) (?:did|has) (.+?) compete(?:d)? in$/)
 if(m)return 'how many olympics has '+m[1]+' competed in'
 m=x.match(/^when did (.+?) make (?:his|her|their) olympic debut$/)
 if(m)return 'when did '+m[1]+' olympic debut'
 m=x.match(/^what about (.+)$/);if(m)return x
 return x
}
