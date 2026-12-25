import unittest
from promote import promote,strict_candidate,medalist_queue_gate
from coverage import sufficient,complete_country,legacy_plausible,update_queue,metrics
class PromotionTest(unittest.TestCase):
    def setUp(self):
        self.c={'id':'1','original':'Marit Bjrgen','name':'Marit Bjørgen','noc':'NOR','year':'2010','season':'Winter','sport':'Cross Country Skiing','source':'https://www.wikidata.org/entity/Q1','birthYear':1980,'olympediaId':'123','evidence':'fixture'}
        self.r={'ID':'1','Name':'Marit Bjrgen','NOC':'NOR','Year':'2010','Season':'Winter','Sport':'Cross Country Skiing','Age':'30.0'}
        self.ids={'1':[self.r]};self.names={('NOR','marit bjrgen'):{'1'}}
    def test_safe(self):
        self.assertIsNone(strict_candidate(self.c,self.ids,self.names))
    def test_wrong_birth(self):
        self.assertEqual(strict_candidate({**self.c,'birthYear':1970},self.ids,self.names),'age_conflict')
    def test_collision(self):
        self.assertEqual(strict_candidate(self.c,self.ids,{('NOR','marit bjrgen'):{'1','2'}}),'raw_name_collision')
    def test_punctuation(self):
        self.assertEqual(strict_candidate({**self.c,'name':'Marit-Bjørgen'},self.ids,self.names),'punctuation_or_order_change')
    def test_no_overwrite(self):
        report={'results':[{'candidates':[self.c]}]}
        self.assertEqual(promote(report,[{'id':'1','original':'Marit Bjrgen','noc':'NOR'}],self.ids,self.names)[0],[])
    def test_no_overwrite_curated_boxing_name(self):
        import json,re
        from pathlib import Path
        html=(Path(__file__).resolve().parents[1]/'public/index.html').read_text(encoding='utf-8')
        patches=json.loads(re.search(r'const verifiedResultNames=(\[[\s\S]*?\]);',html).group(1))
        for ident,original,fullname,noc,year,age,preferred,oid in [
            ('106302','Flix Savn Fabr','Félix Savón Fabré','CUB','1992','24.0','Félix Savón','1681'),
            ('91282','Lszl Papp','László Papp','HUN','1948','22.0','László Papp','3832'),
            ('115114','Tefilo Stevenson Laurence','Teófilo Stevenson Lawrence','CUB','1972','20.0','Teófilo Stevenson','1683')]:
            patch=[p for p in patches if p.get('id')==ident]
            self.assertEqual(len(patch),1);self.assertEqual(patch[0]['name'],preferred)
            c={'id':ident,'original':original,'name':fullname,'noc':noc,'year':year,'season':'Summer','sport':'Boxing','source':'https://www.wikidata.org/entity/Q1','birthYear':int(year)-int(float(age)),'olympediaId':oid,'evidence':'fixture'}
            rr={'ID':ident,'Name':original,'NOC':noc,'Year':year,'Season':'Summer','Sport':'Boxing','Age':age}
            self.assertEqual(promote({'results':[{'candidates':[c]}]},patches,{ident:[rr]},{(noc,original.casefold()):{ident}})[0],[])
    def test_cross_identity(self):
        report={'results':[{'candidates':[self.c,{**self.c,'id':'2'}]}]}
        self.assertEqual(promote(report,[],self.ids,self.names)[0],[])
    def test_medalist_queue_guard_only_exact_queued_id(self):
        report={'results':[{'candidates':[self.c]}]}
        added,held=promote(report,[],self.ids,self.names,{'1'})
        self.assertEqual(added,[]);self.assertEqual(held[0]['reason'],'medalist_deletion_queue_requires_independent_review')
        self.assertEqual(len(promote(report,[],self.ids,self.names,{'2'})[0]),1)
        self.assertEqual(promote(report,[{'id':'1','original':self.c['original'],'noc':'NOR'}],self.ids,self.names,{'1'}),([],[]))
        self.assertEqual(promote(report,[],self.ids,self.names,set(),{'1'}),([],[]))
    def test_medalist_queue_status_alone_never_unlocks(self):
        c={'id':'1','medalCount':5,'status':'verified_name_patch','matches':[{'candidate':'Marit Bjørgen'}],'review':{'preferredName':'Marit Bjørgen'}}
        q={'schema':1,'candidateCount':1,'candidates':[c]}
        p={'id':'1','name':'Marit Bjørgen','validation':'manual_independently_verified_used_name'}
        self.assertEqual(medalist_queue_gate(q,[],{})[0],{'1'})
        self.assertEqual(medalist_queue_gate(q,[{**p,'validation':'automatic'}],{})[0],{'1'})
        self.assertEqual(medalist_queue_gate(q,[p],{})[0],set())
        self.assertEqual(medalist_queue_gate(q,[{**p,'name':'Other'}],{})[0],{'1'})
        c['status']='verified_existing_identity_merge';c['review']['canonicalId']='2'
        m={'status':'verified','displayName':'Marit Bjørgen','canonicalId':'2','sources':[{'url':'a'},{'url':'b'}],'members':[{'id':'1'},{'id':'2'}]}
        self.assertEqual(medalist_queue_gate(q,[],{})[0],{'1'})
        self.assertEqual(medalist_queue_gate(q,[],{'merges':[m]})[1],{'1'})
        self.assertEqual(medalist_queue_gate(q,[],{'merges':[{**m,'canonicalId':'3'}]})[0],{'1'})
        self.assertEqual(medalist_queue_gate(q,[],{'merges':[{**m,'sources':[{'url':'a'}]}]})[0],{'1'})
        with self.assertRaises(ValueError):medalist_queue_gate({**q,'candidateCount':2},[],{})
    def test_priority_curated_evidence_and_observed_without_promotion(self):
        cases=[{'id':str(i),'medalCount':n,'status':'unverified_review_required','matches':[{'candidate':'Verified name'}]} for i,n in [(1,4),(2,3),(3,3),(4,1)]]
        profile={'1':{'verifiedName':True,'qid':'Q1','wiki':[{'lang':'en','title':'Example'}]},'2':{'verifiedName':True,'qid':'Q2','photo':{'src':'x','source':'y'},'wiki':[{'lang':'en','title':'Example'}]}}
        unresolved,merges,summary=medalist_queue_gate({'schema':1,'candidateCount':4,'candidates':cases},[],{},profile,[{'id':'4','status':'unverified_review_required'}])
        self.assertEqual(unresolved,{'1','2','3','4'})
        self.assertEqual(merges,set())
        self.assertEqual([x['id'] for x in summary['next_priority']],['4','1','3','2'])
        self.assertFalse(summary['next_priority'][2]['curatedEvidence']['verifiedQid'])
        self.assertEqual(summary['independently_reviewed'],0)
    def test_batch(self):
        report={'results':[{'candidates':[self.c]}]}
        p,h=promote(report,[],self.ids,self.names)
        self.assertEqual(len(p),1);self.assertEqual(h,[]);self.assertEqual(p[0]['aliases'],['Marit Bjrgen'])
class CoverageTest(unittest.TestCase):
    def test_denmark_not_complete(self):
        self.assertFalse(sufficient(2127,10))
        self.assertFalse(complete_country({'complete':True,'raw_ids':2127,'reference_people':10,'quality_version':2}))
        self.assertFalse(legacy_plausible({'complete':True,'raw_ids':2127,'reference_rows':10}))
    def test_gate_and_legacy(self):
        self.assertFalse(complete_country({'complete':True,'raw_ids':10,'reference_people':10}))
        self.assertFalse(complete_country({'complete':False,'raw_ids':10,'reference_people':10,'quality_version':2}))
        self.assertTrue(complete_country({'complete':True,'raw_ids':10,'reference_people':2,'quality_version':2}))
        self.assertFalse(sufficient(0,100))
    def test_persistent_queue(self):
        r={'created':'first','results':[{'noc':'NOR','ambiguous':[{'id':'1','candidates':[]}]}]}
        q=update_queue({},r,[],[])
        q=update_queue(q,{'created':'second','results':[]},[],[])
        self.assertEqual(len(q['cases']),1)
        self.assertEqual(q['cases']['NOR:1']['first_seen'],'first')
        q=update_queue(q,r,[],[{'id':'1'}])
        self.assertEqual(q['cases']['NOR:1']['status'],'open')
        self.assertTrue(q['cases']['NOR:1']['registry_present'])
    def test_deduplicated_metrics(self):
        countries={n:{'complete':True,'raw_ids':10,'reference_people':5,'quality_version':2} for n in ('NOR','SWE')}
        ids={'1':[{'NOC':'NOR'},{'NOC':'SWE'}],'2':[{'NOC':'DEN'}]}
        m=metrics(ids,countries,[{'id':'1','name':'Bjørgen','original':'Bjrgen'},{'id':'1','name':'Bjørgen','original':'Bjrgen'}],{'cases':{}})
        self.assertEqual(m['unique_ids_in_coverage_gated_countries'],1)
        self.assertEqual(m['unique_ids_not_yet_in_coverage_gated_countries'],1)
        self.assertEqual(m['registered_corrected_unique_raw_ids'],1)
if __name__=='__main__':unittest.main()
