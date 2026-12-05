import unittest
from unittest.mock import patch
from deploy_path import eligible,protected
class DeployPathTests(unittest.TestCase):
    def setUp(self):
        self.a="a"*40;self.b="b"*40
    @patch("deploy_path.subprocess.run")
    @patch("deploy_path.git")
    def test_ui_only(self,g,r):
        g.return_value="public/sw.js\n"
        self.assertTrue(eligible(self.a,self.b))
    @patch("deploy_path.subprocess.run")
    @patch("deploy_path.git")
    def test_data_changes(self,g,r):
        g.return_value="public/index.html\ndata-validation/build_corrections.py\n"
        self.assertFalse(eligible(self.a,self.b))
    def test_missing_baseline(self):
        self.assertFalse(eligible("",self.b))
    @patch("deploy_path.subprocess.run")
    @patch("deploy_path.git")
    @patch("deploy_path.protected")
    def test_protected_logic_changes(self,p,g,r):
        g.side_effect=["public/index.html\n","old","new"];p.side_effect=[["old"],["new"]]
        self.assertFalse(eligible(self.a,self.b))
