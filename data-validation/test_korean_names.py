import unittest
from reconcile_2026 import compact_korean,korean_index,korean_match
class KoreanNameTests(unittest.TestCase):
    def test_hyphen_and_order(self):
        k=("2026","Winter","1")
        u={k:[dict(name="Hwang Dae-heon",noc="KOR",sport="Short Track Speed Skating",event="Short Track Speed Skating Relay (5,000 metres), Men")]}
        ref=dict(year="2026",season="Winter",name="HWANG Daeheon",noc="KOR")
        ev=dict(sport="Short Track Speed Skating",upstream_event="Short Track Speed Skating Relay (5,000 metres), Men")
        self.assertEqual(korean_match(ref,ev,u,korean_index(u)),{k})
        self.assertEqual(korean_match(dict(ref,name="Daeheon Hwang"),ev,u,korean_index(u)),{k})
        self.assertFalse(korean_match(dict(ref,noc="CHN"),ev,u,korean_index(u)))
        self.assertFalse(korean_match(dict(ref,name="Hwang Daehon"),ev,u,korean_index(u)))
        self.assertFalse(korean_match(ref,dict(ev,upstream_event="wrong"),u,korean_index(u)))
        u[("2026","Winter","2")]=[dict(u[k][0],name="Daeheon Hwang")]
        self.assertFalse(korean_match(ref,ev,u,korean_index(u)))
