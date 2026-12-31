#!/usr/bin/env python3
"""Verify/copy an independently authorised existing local input snapshot.

This helper deliberately has no networking, no alternate downloader, and no
way to activate a snapshot with an incomplete trusted lock. The lock describes
the exact upstream revision; it is not generated from the candidate files.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile

LOCK = Path(__file__).with_name("source-lock.json")
PUBLIC = Path(__file__).resolve().parents[1] / "public"
REVISION = "aa4e1b61718cb8c2e698d2b81ce75737e8c6d87a"
SOURCE = "moderndive/olympicAthletes"
ATHLETES_SHA = "b010d575cf3d3f2e2eb8b73b1a4fb833c0766a56fe66ab7b213dab73af6fdded"
FILES = (
    "athlete_events_through_2026.csv",
    "medal_table_summary.csv",
    "edition_metadata.csv",
)


class SourceBackupError(ValueError):
    pass


def trusted_digests(lock: dict, athlete_sha: str = ATHLETES_SHA) -> dict[str, str]:
    if not isinstance(lock, dict) or lock.get("schema") != 1 or lock.get("repository") != SOURCE or lock.get("revision") != REVISION:
        raise SourceBackupError("Unexpected source lock schema/repository/revision.")
    values = lock.get("files")
    if not isinstance(values, dict) or set(values) != set(FILES):
        raise SourceBackupError("Source lock must contain exactly the three upstream CSV filenames.")
    if values[FILES[0]] != athlete_sha:
        raise SourceBackupError("Athlete source digest does not match the independently pinned digest.")
    missing = [name for name in FILES if not isinstance(values[name], str)
               or not re.fullmatch(r"[a-f0-9]{64}", values[name])]
    if missing:
        raise SourceBackupError("Trusted source lock is incomplete: " + ", ".join(missing))
    return {name: values[name] for name in FILES}


def private_path(path: Path) -> Path:
    resolved = path.resolve()
    if resolved == PUBLIC or PUBLIC in resolved.parents:
        raise SourceBackupError("Original source snapshots must never be placed under public/.")
    return resolved


def verify_snapshot(directory: Path, digests: dict[str, str]) -> None:
    directory = private_path(directory)
    if not directory.is_dir():
        raise SourceBackupError("Local source snapshot directory is unavailable.")
    for name in FILES:
        path = directory / name
        try:
            if not stat.S_ISREG(path.lstat().st_mode):
                raise SourceBackupError("Expected a regular local file: " + name)
            with path.open("rb") as stream:
                digest = hashlib.sha256()
                for block in iter(lambda: stream.read(1024 * 1024), b""):
                    digest.update(block)
                actual = digest.hexdigest()
        except FileNotFoundError as e:
            raise SourceBackupError("Missing local source file: " + name) from e
        if actual != digests[name]:
            raise SourceBackupError("Digest mismatch: " + name)


def copy_snapshot(source: Path, destination: Path, digests: dict[str, str]) -> None:
    if destination.is_symlink():
        raise SourceBackupError("Destination must not be a symbolic link.")
    source, destination = private_path(source), private_path(destination)
    if destination.exists() or destination.is_symlink():
        raise SourceBackupError("Destination already exists; refusing to overwrite the previous backup.")
    if not destination.parent.is_dir():
        raise SourceBackupError("Destination parent directory is unavailable.")
    verify_snapshot(source, digests)
    staged = Path(tempfile.mkdtemp(prefix=".source-backup-", dir=destination.parent))
    try:
        for name in FILES:
            target = staged / name
            with (source / name).open("rb") as inp, target.open("xb") as out:
                os.fchmod(out.fileno(), 0o600)
                shutil.copyfileobj(inp, out)
                out.flush()
                os.fsync(out.fileno())
        verify_snapshot(staged, digests)
        if destination.exists() or destination.is_symlink():
            raise SourceBackupError("Destination appeared during copy; refusing to overwrite.")
        staged.rename(destination)
    finally:
        if staged.exists():
            shutil.rmtree(staged)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="action", required=True)
    verify = sub.add_parser("verify")
    verify.add_argument("source", type=Path)
    copy = sub.add_parser("copy")
    copy.add_argument("source", type=Path)
    copy.add_argument("destination", type=Path)
    args = parser.parse_args()
    try:
        digests = trusted_digests(json.loads(LOCK.read_text()))
        if args.action == "verify":
            verify_snapshot(args.source, digests)
        else:
            copy_snapshot(args.source, args.destination, digests)
    except (OSError, SourceBackupError, json.JSONDecodeError) as err:
        parser.exit(1, f"Source backup refused: {err}\n")
    print(f"Verified all three source files against pinned revision {REVISION}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
