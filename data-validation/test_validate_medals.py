import unittest
from validate_medals import audit
def row(i,name,medal=""):
    return dict(id=i,name=name,year="2026",season="Winter",noc="NOR",sport="Ski",event="Relay",medal=medal)
class AuditTests(unittest.TestCase):
    def test_no_inference(self):
        r,s=audit([row("1","A","Gold"),row("2","B")],[],[])
        self.assertEqual(len(r["possible_missing_medals"]),1)
        self.assertEqual(r["verified_corrections"],[])
    def test_review_required_and_dedup(self):
        ref={**row("2","B","Gold"),"source":"https://example.org/result","reviewed":"false"}
        r,_=audit([row("2","B")],[],[ref]);self.assertEqual(len(r["unresolved_reference"]),1)
        ref["reviewed"]="true"
        r,_=audit([row("2","B")],[],[ref,ref]);self.assertEqual(len(r["verified_corrections"]),1)
    def test_conflict(self):
        ref={**row("2","B","Gold"),"source":"https://example.org/result","reviewed":"true"}
        r,_=audit([row("2","B","Silver")],[],[ref]);self.assertFalse(r["verified_corrections"])
    def test_national_team_count(self):
        n=dict(year="2026",season="Winter",noc="NOR",gold="1",silver="0",bronze="0")
        r,_=audit([row("1","A","Gold"),row("2","B","Gold")],[n],[])
        self.assertFalse(r["national_gaps"])
if __name__=="__main__":unittest.main()
