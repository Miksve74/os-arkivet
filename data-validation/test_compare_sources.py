import unittest
from compare_sources import compare,namekey
def a(id,name,medal="",event="Ski Relay, Men"):
    return dict(id=id,name=name,year="2026",season="Winter",noc="NOR",sport="Ski",event=event,medal=medal)
def r(name="KLAEBO Johannes Hoesflot"):
    return dict(ref_id="1",name=name,year="2026",season="Winter",noc="NOR",sport="Ski",event="Men, Relay",medal="Gold")
class ComparisonTests(unittest.TestCase):
    def test_exact(self):
        # ø is o, not oe; do not silently conflate alternative spellings.
        self.assertEqual(namekey("Klæbo Johannes Høsflot"),namekey("Johannes Hosflot Klaebo"))
        s,_,d,_,c=compare([a("1","Johannes Høsflot Klæbo")],[r("KLAEBO Johannes Hosflot")],"test")
        self.assertEqual(s["medal_count_deficit"],1);self.assertEqual(len(c),1)
        self.assertEqual(c[0]["reviewed"],"false")
    def test_ambiguous(self):
        s,_,_,u,c=compare([a("1","John Doe"),a("2","John Doe")],[r("Doe John")],"test")
        self.assertEqual(s["ambiguous_identity"],1);self.assertFalse(c)
    def test_no_country(self):
        ref=r("John Doe");ref["noc"]=""
        s,_,_,u,c=compare([a("1","John Doe")],[ref],"test")
        self.assertEqual(s["unmatched_identity"],1)
if __name__=="__main__":unittest.main()
