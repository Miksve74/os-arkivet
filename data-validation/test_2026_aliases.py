import unittest
from compare_sources import country_index_2026,tokens
from reconcile_2026 import alternate_index,alternate_match
class Alias2026Tests(unittest.TestCase):
    def test_country_aliases(self):
        rows=[dict(year="2026",season="Winter",country=c,noc=n) for c,n in [("Republic of Korea","KOR"),("Great Britain","GBR"),("Czechia","CZE")]]
        idx=country_index_2026(rows)
        self.assertEqual(idx[tokens("South Korea")],{"KOR"})
        self.assertEqual(idx[tokens("United Kingdom")],{"GBR"})
        self.assertEqual(idx[tokens("Czech Republic")],{"CZE"})
        self.assertFalse(idx[tokens("NA")])
        self.assertFalse(country_index_2026([])[tokens("South Korea")])
    def test_country_conflict(self):
        idx=country_index_2026([dict(year="2026",season="Winter",country="South Korea",noc="PRK"),dict(year="2026",season="Winter",country="Republic of Korea",noc="KOR")])
        self.assertEqual(idx[tokens("South Korea")],{"KOR","PRK"})
    def test_alternate(self):
        k=("2026","Winter","1")
        u={k:[dict(name="Isabella Wranå",noc="SWE",sport="Curling",event="Curling Doubles, Mixed")]}
        ref=dict(year="2026",season="Winter",name="WRANAA Isabella",noc="SWE")
        ev=dict(sport="Curling",upstream_event="Curling Doubles, Mixed")
        self.assertEqual(alternate_match(ref,ev,u,alternate_index(u)),{k})
        self.assertFalse(alternate_match(dict(ref,noc="NOR"),ev,u,alternate_index(u)))
        self.assertFalse(alternate_match(ref,dict(ev,upstream_event="Curling Team, Women"),u,alternate_index(u)))
        u[("2026","Winter","2")]=[dict(u[k][0],name="Isabella Wranaa")]
        self.assertFalse(alternate_match(ref,ev,u,alternate_index(u)))
