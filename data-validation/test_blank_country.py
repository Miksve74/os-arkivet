import unittest
from collections import defaultdict
from build_corrections import names
from reconcile_2026 import recover_blank_country
class BlankCountryTests(unittest.TestCase):
    def setUp(self):
        self.k=("2026","Winter","1")
        self.r={"year":"2026","season":"Winter","id":"1","name":"Francesco Friedrich","noc":"","sport":"Bobsleigh","event":"Bobsleigh Four, Men"}
        self.ref={"year":"2026","season":"Winter","name":"FRIEDRICH Francesco","noc":"GER"}
        self.ev={"sport":"Bobsleigh","upstream_event":"Bobsleigh Four, Men"}
        self.u={self.k:[self.r]};self.idx=defaultdict(set,{("2026","Winter",names(self.r["name"])):{self.k}})
    def test_exact_name_and_event(self):
        self.assertEqual(recover_blank_country(self.ref,self.ev,self.u,self.idx),self.k)
    def test_no_country_override(self):
        self.r["noc"]="AUT"
        self.assertIsNone(recover_blank_country(self.ref,self.ev,self.u,self.idx))
    def test_wrong_event(self):
        self.ev["upstream_event"]="Bobsleigh Two, Men"
        self.assertIsNone(recover_blank_country(self.ref,self.ev,self.u,self.idx))
    def test_ambiguous_identity(self):
        self.idx["2026","Winter",names(self.r["name"])].add(("2026","Winter","2"))
        self.assertIsNone(recover_blank_country(self.ref,self.ev,self.u,self.idx))
