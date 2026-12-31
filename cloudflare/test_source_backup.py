import hashlib
import json
from pathlib import Path
import tempfile
import unittest

import source_backup as backup


class PrivateSourceBackupTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.source = self.root / "source"
        self.source.mkdir()
        for name in backup.FILES:
            (self.source / name).write_bytes((name + "\nfixture,not-production\n").encode())
        self.digests = {name: hashlib.sha256((self.source / name).read_bytes()).hexdigest()
                        for name in backup.FILES}
        self.lock = {"schema": 1, "repository": backup.SOURCE,
                     "revision": backup.REVISION, "files": self.digests}

    def tearDown(self):
        self.temp.cleanup()

    def test_incomplete_real_lock_fails_closed(self):
        actual = json.loads(backup.LOCK.read_text())
        self.assertEqual(actual["files"][backup.FILES[0]], backup.ATHLETES_SHA)
        missing = [n for n in backup.FILES if actual["files"][n] is None]
        if missing:
            with self.assertRaisesRegex(backup.SourceBackupError, "incomplete"):
                backup.trusted_digests(actual)

    def test_untrusted_or_changed_lock_fails(self):
        with self.assertRaisesRegex(backup.SourceBackupError, "does not match"):
            backup.trusted_digests(self.lock)
        for key in ["schema", "repository", "revision"]:
            with self.assertRaises(backup.SourceBackupError):
                backup.trusted_digests({**self.lock, key: "wrong"}, self.digests[backup.FILES[0]])

    def test_exact_copy_preserves_bytes_and_privacy(self):
        checked = backup.trusted_digests(self.lock, self.digests[backup.FILES[0]])
        dest = self.root / "backup"
        backup.copy_snapshot(self.source, dest, checked)
        backup.verify_snapshot(dest, checked)
        self.assertEqual(dest.stat().st_mode & 0o777, 0o700)
        for name in backup.FILES:
            self.assertEqual((self.source / name).read_bytes(), (dest / name).read_bytes())
            self.assertEqual((dest / name).stat().st_mode & 0o777, 0o600)
        with self.assertRaisesRegex(backup.SourceBackupError, "overwrite"):
            backup.copy_snapshot(self.source, dest, checked)

    def test_corrupt_or_missing_source_does_not_create_backup(self):
        dest = self.root / "backup"
        (self.source / backup.FILES[1]).write_text("corrupt")
        with self.assertRaisesRegex(backup.SourceBackupError, "Digest mismatch"):
            backup.copy_snapshot(self.source, dest, self.digests)
        self.assertFalse(dest.exists())
        (self.source / backup.FILES[1]).unlink()
        with self.assertRaisesRegex(backup.SourceBackupError, "Missing"):
            backup.copy_snapshot(self.source, dest, self.digests)
        self.assertFalse(dest.exists())

    def test_no_symlink_files_or_public_snapshot(self):
        name = backup.FILES[2]
        (self.source / name).rename(self.root / name)
        (self.source / name).symlink_to(self.root / name)
        with self.assertRaisesRegex(backup.SourceBackupError, "regular"):
            backup.verify_snapshot(self.source, self.digests)
        with self.assertRaisesRegex(backup.SourceBackupError, "public/"):
            backup.private_path(backup.PUBLIC / "original-source")


if __name__ == "__main__":
    unittest.main()
