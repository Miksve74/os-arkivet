from datetime import datetime,timezone,timedelta
from pooled_freeze import release_freeze,defer_ci_stage_write
def t(s):return datetime.fromisoformat('2026-12-31T'+s+':00+00:00')
for h in (0,6,12,18):
    before=(h-1)%24
    assert not release_freeze(t(f'{before:02}:19'))
    assert release_freeze(t(f'{before:02}:20'))
    assert release_freeze(t(f'{before:02}:59'))
    assert release_freeze(t(f'{h:02}:00'))
    assert release_freeze(t(f'{h:02}:11'))
    assert release_freeze(t(f'{h:02}:31'))
    assert release_freeze(t(f'{h:02}:36'))
    assert release_freeze(t(f'{h:02}:54'))
    assert not release_freeze(t(f'{h:02}:55'))
    assert not release_freeze(t(f'{h:02}:59'))
for s in ('17:20','18:36','05:59'):
    assert defer_ci_stage_write(t(s),{'GITHUB_ACTIONS':'true'})
    assert not defer_ci_stage_write(t(s),{})
    assert not defer_ci_stage_write(t(s),{'GITHUB_ACTIONS':'false'})
assert not defer_ci_stage_write(t('19:00'),{'GITHUB_ACTIONS':'true'})
assert release_freeze(t('17:30').astimezone(timezone(timedelta(hours=1))))
print('Pooled UTC freeze boundaries and CI-only deferred staging writes PASS')
