# Private, pinned original-source backup

MedalScope's three original input CSVs come from one immutable upstream repository revision. Public result certificates and the previously deployed archive are separate inputs to the release gates. A private source backup must never replace those gates or be generated from the app's processed data.

## Status

An original snapshot was supplied by the owner on 31 December 2026 after downloading the exact pinned revision. The large athlete CSV (41,939,893 bytes) matches the independently pinned SHA-256 digest. The other two files (111,968 and 8,848 bytes) were independently validated byte-for-byte against the GitHub blob identifiers for the same repository and immutable commit: `b26a9ed4a7033e1fc48e849a4244d93a58a5a03c` (medals) and `1b3ed631b5abbe285476144df3767c94c49202de` (editions). Only after these independent Git object comparisons were the SHA-256 digests added to the lock. The private snapshot and the owner’s original attachment copies are retained outside this public repository; no input CSV is distributed with the app.

## Once an authorised original snapshot is available

1. Obtain the three exact source CSVs from an existing, authorised copy of the revision in `source-lock.json`. Verify rights to retain and use the originals. Do not add them to the public repository, `public/` or an application bundle.
2. Establish independent SHA-256 digests for every source file and complete the tracked lock. Keep the revision unchanged unless a separate data import and full archive comparison has been approved.
3. Run `python3 cloudflare/source_backup.py verify /private/existing-source` to validate the three bytesets. Run `python3 cloudflare/source_backup.py copy /private/existing-source /private/new-backup` to make a private, independently checked copy; this refuses an existing destination, symbolic-link files, corrupt or missing inputs, and any destination under `public/`.
4. Keep two authorised private copies, one separate from the build environment. Protect their availability and never overwrite a verified revision. Grant the build environment read-only access to the snapshot only through an approved private storage mechanism.
5. The build may then set `OS_KOLLEN_PRIVATE_SOURCE_DIR` to the verified snapshot directory. It verifies all three hashes and copies the input to its private temporary directory. If this path is set and verification fails, the build fails; it does not fall back to the network. The ordinary pinned source path is unchanged if no private snapshot is configured.

The lock is now complete and the local snapshot has been checked and backed up. Remote build access to a private snapshot must be configured separately. Production publication still requires the existing previous-archive baseline, full result/medal validation, independent decoded archive parity, and bilingual responsive UI tests.
