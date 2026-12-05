import unittest
from ledger_2026 import consensus
def row(id,name,event,medal="Gold",noc="NOR",sport="Cross Country Skiing"):
    return dict(id=id,ref_id=id,name=name,year="2026",season="Winter",noc=noc,sport=sport,event=event,medal=medal)
class LedgerTests(unittest.TestCase):
    def test_two_sources(self):
        a=[row("a","KLAEBO Johannes Hoesflot","Sprint"),row("a","KLAEBO Johannes Hoesflot","Relay")]
        b=[row("b","Johannes Høsflot Klæbo","Sprint classic"),row("b","Johannes Høsflot Klæbo","4x7.5 km relay")]
        u=[row("1","Johannes Hosflot Klaebo","Sprint")]
        l,_,s=consensus(u,a,b);self.assertEqual(len(l),1);self.assertEqual(l[0]["additional"],1)
    def test_disagree(self):
        a=[row("a","A Test","Relay")];b=[row("b","A Test","Relay","Silver")];u=[row("1","A Test","Relay","")]
        l,_,_=consensus(u,a,b);self.assertFalse(l)
    def test_ambiguous(self):
        a=[row("a","A Test","Relay")];b=[row("b","A Test","Relay")];u=[row("1","A Test","Relay",""),row("2","A Test","Relay","")]
        l,_,_=consensus(u,a,b);self.assertFalse(l)
    def test_upstream_excess(self):
        a=[row("a","A Test","Relay")];b=[row("b","A Test","Relay")];u=[row("1","A Test","Relay","Silver")]
        l,_,_=consensus(u,a,b);self.assertFalse(l)
