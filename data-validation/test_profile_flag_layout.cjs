'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const premium=fs.readFileSync('public/premium.js','utf8');
const css=premium.match(/ui\.innerHTML=`\s*<style>([\s\S]*?)<\/style>/)?.[1];
assert(css,'Premium shadow stylesheet missing');
// Regression: unscoped absolute images remain outside the horizontal card flow.
// A 50px scroll formerly displaced every flag by exactly 50px from its portrait.
assert(!/(?:^|[}\n])\s*img\s*\{[^}]*position\s*:\s*absolute/s.test(css),'Global absolute img would escape flag row flow');
const flagRule=css.match(/\.profiles \.profile-noc img\{([^}]+)\}/)?.[1]||'';
assert(/(?:^|;)position:static(?:;|$)/.test(flagRule),'Flag images must participate in their card flow');
assert(/(?:^|;)flex:0 0 auto(?:;|$)/.test(flagRule),'Flags must retain their intended size in multi-NOC rows');
const row=css.match(/\.profiles \.profile-flags\{([^}]+)\}/)?.[1]||'';
assert(row.includes('display:flex')&&row.includes('justify-content:center')&&row.includes('flex-wrap:wrap'),'Flag groups must stay centered/wrap in their card');
assert(css.includes('.portrait img,.features img,#matches .hit-art img{position:absolute'),'Preserve absolute layers for portraits, feature and search illustrations');
assert(css.includes('.profiles .profile-noc img{width:20px;height:15px}'),'Preserve narrow-screen flag size');
console.log('PROFILE FLAG LAYOUT PASS: scoped image positioning, centered multi-NOC flow, responsive sizing');
