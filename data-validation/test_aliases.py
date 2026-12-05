import unittest
from build_corrections import identity_index,identity,match
def row(i,n,medal="",event="Athletics Men's 4 x 100 metres Relay",noc="USA"):
    return dict(id=i,ref_id=i,name=n,year="1992",season="Summer",noc=noc,sport="Athletics",event=event,medal=medal)
class AliasTests(unittest.TestCase):
    def test_middle_names(self):
        a=row("1",'Frederick Carlton "Carl" Lewis')
        b=row("b","Carl Lewis","Gold")
        u,x,s=identity_index([a])
        self.assertEqual(identity(b,u,x,s)[1],"alias")
        self.assertEqual(len(match([a],[b],[row("c","Lewis Carl","Gold")],"test")),1)
    def test_ambiguous_alias(self):
        a=row("1","John Alan Smith");b=row("2","John Mark Smith")
        u,x,s=identity_index([a,b])
        self.assertEqual(identity(row("r","John Smith"),u,x,s)[1],"ambiguous")
    def test_wrong_event(self):
        u,x,s=identity_index([row("1","John Alan Smith")])
        self.assertIsNone(identity(row("r","John Smith",event="Athletics Men's Long Jump"),u,x,s)[0])
    def test_wrong_country(self):
        u,x,s=identity_index([row("1","John Alan Smith")])
        self.assertIsNone(identity(row("r","John Smith",noc="GBR"),u,x,s)[0])
    def test_initials_not_alias(self):
        u,x,s=identity_index([row("1","John A Smith")])
        self.assertIsNone(identity(row("r","J Smith"),u,x,s)[0])
