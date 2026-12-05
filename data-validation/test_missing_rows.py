import unittest
from build_corrections import missing_event_rows
def row(i,n,event,medal="",noc="USA"):
    return dict(id=i,ref_id=i,name=n,year="2000",season="Summer",noc=noc,sport="Swimming",event=event,medal=medal,sex="M")
class MissingRowsTests(unittest.TestCase):
    def setUp(self):
        self.target="Swimming Men's 4 x 100 metres Relay"
        self.u=[row("1","John Smith","Swimming Men's 100 metres"),row("2","Jack Brown",self.target,"Gold")]
        self.a=[row("a","Smith John",self.target,"Gold")]
        self.b=[row("b","John Smith","Men's 4 x 100 m Relay","Gold")]
    def test_explicit_two_source_award(self):
        p=missing_event_rows(self.u,self.a,self.b,"test")
        self.assertEqual(len(p),1);self.assertEqual(p[0]["action"],"add");self.assertEqual(p[0]["id"],"1")
    def test_no_inference_from_country(self):
        self.assertFalse(missing_event_rows(self.u,self.a,[],"test"))
    def test_conflict(self):
        self.b[0]["medal"]="Silver"
        self.assertFalse(missing_event_rows(self.u,self.a,self.b,"test"))
    def test_existing_participation(self):
        self.u.append(row("1","John Smith",self.target))
        self.assertFalse(missing_event_rows(self.u,self.a,self.b,"test"))
    def test_ambiguous_identity(self):
        self.u.append(row("3","John Smith","Swimming Men's 100 metres"))
        self.assertFalse(missing_event_rows(self.u,self.a,self.b,"test"))
