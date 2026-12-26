'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {applyVerifiedIdentityMerges}=require('./merge-core.cjs');
const {applyVerifiedIdentityRepairs}=require('./repairs.cjs');
const {applyVerifiedEventReallocations}=require('./reallocations.cjs');
const {applyVerifiedDelegationEdits,partitionVerifiedDelegationEdits,applyVerifiedDelegationMedalMetadata}=require('./delegations.cjs');
const fns={applyVerifiedEventReallocations,applyVerifiedIdentityRepairs,applyVerifiedIdentityMerges,applyVerifiedDelegationEdits,partitionVerifiedDelegationEdits,applyVerifiedDelegationMedalMetadata};
function moduleSource(){return Object.values(fns).map(f=>f.toString()).join('\n')+'\nexport {'+Object.keys(fns).join(',')+'};\n'}
function writeIdentityRuntime(directory='public/archive-data'){
 const code=moduleSource(),digest=crypto.createHash('sha256').update(code).digest('hex'),file='identity-runtime-'+digest+'.mjs';fs.mkdirSync(directory,{recursive:true});fs.writeFileSync(path.join(directory,file),code);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(directory,file))).digest('hex'),digest);return './archive-data/'+file;
}
module.exports={moduleSource,writeIdentityRuntime,fns};
