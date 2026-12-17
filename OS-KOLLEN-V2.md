# OS-kollen 2.0

Develop on os-kollen-v2. Keep main on the classic UI until review. Never merge the preview workflow over the production workflow. Port reviewed UI changes selectively. The name agent stays on main. Sync data changes separately, checking any overlapping edits in public/index.html.

The preview workflow uses a separate 30-day Firebase channel. A passing run refreshes it. Find its URL in the job summary. The browser checks run before deployment, using the same pinned athlete source and published correction baseline. They use Chromium at three sizes, not native Safari. Preview links are accessible to anyone with the URL.

## Recovery

Classic before the redesign is backup/classic-0.8.7 at 9a9c26726d7a3321486faa45eac3b8e26a7c5241.
Classic with the updated archive is main at 5a1c44deee08fef26152feaaba07151631fc4a6e.
Premium before separation is 33a850b432aea8da2f8f5aaa7583cea8b80d4b32.

For UI rollback, branch from current main and compare public/index.html and public/sw.js against the updated classic commit. Restore UI hunks only and retain later data changes. Run production validations before publishing. Do not reset main or replace current medal corrections with a historical export. Branches alone do not preserve external data, hosting secrets or generated assets.
