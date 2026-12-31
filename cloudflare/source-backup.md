# Private, pinned original-source backup

MedalScope's three original input CSVs come from one immutable upstream repository revision. Public result certificates and the previously deployed archive are separate inputs to the release gates. A private source backup must never replace those gates or be generated from the app's processed data.

## Status

The athlete-input SHA-256 digest is already independently pinned in the identity audit. The other two trusted digests are not yet available. No complete source backup has been created and the opt-in path is **disabled by the incomplete lock**. Do not populate those digests merely by hashing an unverified set of local candidate files. They must be established through an authorised, independent source or a previously verified original-source artifact.

## Once an authorised original snapshot is available

1. Obtain the three exact source CSVs from an existing, authorised copy of the revision in `source-lock.json`. Verify rights to retain and use the originals. Do not add them to the public repository, `public/` or an application bundle.
2. Establish independent SHA-256 digests for every source file and complete the tracked lock. Keep the revision unchanged unless a separate data import and full archive comparison has been approved.
3. Run `python3 cloudflare/source_backup.py verify /private/existing-source` to validate the three bytesets. Run `python3 cloudflare/source_backup.py copy /private/existing-source /private/new-backup` to make a private, independently checked copy; this refuses an existing destination, symbolic-link files, corrupt or missing inputs, and any destination under `public/`.
4. Keep two authorised private copies, one separate from the build environment. Protect their availability and never overwrite a verified revision. Grant the build environment read-only access to the snapshot only through an approved private storage mechanism.
5. The build may then set `OS_KOLLEN_PRIVATE_SOURCE_DIR` to the verified snapshot directory. It verifies all three hashes and copies the input to its private temporary directory. If this path is set and verification fails, the build fails; it does not fall back to the network. The ordinary pinned source path is unchanged if no private snapshot is configured.

This change only prepares the backup mechanism. The full source lock and actual data are still needed, and production publication still requires the existing previous-archive baseline, full result/medal validation, independent decoded archive parity, and bilingual responsive UI tests.
