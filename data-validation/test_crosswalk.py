import unittest
from reconcile_2026 import crosswalk,norm
class CrosswalkTests(unittest.TestCase):
    def test_complete(self):
        a,b,u=crosswalk()
        self.assertEqual(len(a),116)
        self.assertEqual(len(b),116)
        self.assertEqual(len(u),116)
    def test_sport_recovered_from_event_title(self):
        a,b,u=crosswalk()
        self.assertEqual(b[norm("figure skating at the 2026 Winter Olympics – pair skating")]["sport"],"Figure Skating")
        self.assertEqual(b[norm("cross-country skiing at the 2026 Winter Olympics – men's team sprint")]["upstream_event"],"Cross Country Skiing Team Sprint (Freestyle), Men")

    def test_numeric_separator(self):
        self.assertEqual(norm("1,000 metres"),norm("1000 metres"))
