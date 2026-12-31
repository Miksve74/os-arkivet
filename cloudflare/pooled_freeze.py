#!/usr/bin/env python3
"""Defer CI staging writes while an exact pooled release seal is being prepared.

Research artifacts are still produced. Only the automated GitHub staging write
is deferred; no user data, results or production ref is modified by this gate.
"""
from datetime import datetime, timezone
import argparse
import os

def release_freeze(now=None):
    utc=(now or datetime.now(timezone.utc)).astimezone(timezone.utc)
    slot_hour=utc.hour % 6
    # Preparation begins 40 minutes before the pooled slot. Keep staging
    # stable through both regular runs (:11/:31) and recovery (:36).
    return (slot_hour==5 and utc.minute>=20) or (slot_hour==0 and utc.minute<55)

def defer_ci_stage_write(now=None,env=None):
    return (os.environ if env is None else env).get('GITHUB_ACTIONS')=='true' and release_freeze(now)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--ci-defer',action='store_true',required=True)
    a=p.parse_args()
    if defer_ci_stage_write():
        print('Pooled release freeze: defer staging write; retain research artifacts')
        raise SystemExit(0)
    raise SystemExit(1)
