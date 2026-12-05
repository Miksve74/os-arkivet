import unittest
from build_corrections import tournament_key,tournament_patches
def r(i,name,sport,event,medal="",noc="USA"):
    return dict(id=i,ref_id=i,name=name,year="2024",season="Summer",noc=noc,sport=sport,event=event,medal=medal)
class TournamentTests(unittest.TestCase):
    def test_variant_keys(self):
        self.assertEqual(tournament_key(r("1","A","Basketball","Basketball, Men")),("basketball","men"))
        self.assertEqual(tournament_key(r("1","A","3x3 Basketball","Men's 3x3 basketball")),("basketball 3x3","men"))
        self.assertNotEqual(tournament_key(r("1","A","Volleyball","Men's volleyball")),tournament_key(r("1","A","Beach Volleyball","Men's beach volleyball")))
        self.assertIsNone(tournament_key(r("1","A","Curling","Mixed Doubles")))
    def test_two_sources(self):
        u=[r("1","John Smith","Basketball","Basketball, Men")]
        a=[r("a","Smith John","Basketball","Men's Basketball","Gold")]
        b=[r("b","John Smith","Basketball","Men's Tournament","Gold")]
        self.assertEqual(len(tournament_patches(u,a,b,"test")),1)
        b[0]["event"]="Men's 3x3 Basketball"
        self.assertFalse(tournament_patches(u,a,b,"test"))
    def test_no_inference(self):
        u=[r("1","John Smith","Basketball","Basketball, Men")]
        a=[r("a","John Smith","Basketball","Men's Basketball","Gold")]
        b=[r("b","Other Player","Basketball","Men's Tournament","Gold")]
        self.assertFalse(tournament_patches(u,a,b,"test"))
