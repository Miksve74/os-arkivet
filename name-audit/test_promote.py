import unittest
from promote import promote,strict_candidate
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
    def test_cross_identity(self):
        report={'results':[{'candidates':[self.c,{**self.c,'id':'2'}]}]}
        self.assertEqual(promote(report,[],self.ids,self.names)[0],[])
    def test_batch(self):
        report={'results':[{'candidates':[self.c]}]}
        p,h=promote(report,[],self.ids,self.names)
        self.assertEqual(len(p),1);self.assertEqual(h,[]);self.assertEqual(p[0]['aliases'],['Marit Bjrgen'])
if __name__=='__main__':unittest.main()
