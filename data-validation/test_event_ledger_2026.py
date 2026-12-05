import unittest
from event_ledger_2026 import compatible,audit
def r(id,name,event,medal="Gold",noc="NOR",sport="Cross Country Skiing"):
    return dict(id=id,ref_id=id,name=name,year="2026",season="Winter",noc=noc,sport=sport,event=event,medal=medal)
class EventTests(unittest.TestCase):
    def test_sprint_not_team(self):
        self.assertFalse(compatible(r("1","A","Men's Sprint Classic"),r("1","A","Team Sprint, Men")))
        self.assertTrue(compatible(r("1","A","Men's Team Sprint Free"),r("1","A","Cross Country Skiing Team Sprint (Freestyle), Men")))
    def test_roster_consensus(self):
        a=[r(str(i),"Athlete "+str(i),"Men's Relay",m) for i,m in enumerate(["Gold","Silver","Bronze"])]
        b=[r(str(i+10),"Athlete "+str(i),"Men's 4 x 7.5 km Relay",m) for i,m in enumerate(["Gold","Silver","Bronze"])]
        u=[r(str(i+20),"Athlete "+str(i),"Relay, Men","") for i in range(3)]
        c,_,s=audit(u,a,b);self.assertEqual(len(c),3);self.assertEqual(s["reference_events_agree"],1)
    def test_wrong_roster(self):
        a=[r(str(i),"Athlete "+str(i),"Men's Relay",m) for i,m in enumerate(["Gold","Silver","Bronze"])]
        b=[r(str(i+10),"Athlete "+str(i),"Men's Relay",m) for i,m in enumerate(["Silver","Gold","Bronze"])]
        u=[r(str(i+20),"Athlete "+str(i),"Relay, Men","") for i in range(3)]
        c,_,_=audit(u,a,b);self.assertFalse(c)
