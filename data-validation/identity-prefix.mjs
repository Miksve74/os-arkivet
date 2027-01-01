import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

// Keep the original 571-group hash. The only approved historical extension is
// the exact, separately checked Schwarz-van Berkel group at index 301.
// Both the original and extended objects must match their pinned hashes before
// reconstructing the historic prefix. Any other edit still breaks the old pin.
const hashObject=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function historicalIdentityPrefix(registry){
 assert.equal(registry.schema,1);
 assert(registry.merges.length>=571);
 const {extension}=JSON.parse(fs.readFileSync(new URL('./identity-0315.json',import.meta.url),'utf8'));
 assert.equal(extension.index,301);
 assert.equal(extension.addedMember,'155911');
 assert.equal(hashObject(extension.previous),'e7e8411121917c6f1175fe26aa83a860fdf9df91a81716a9f75bef19d03fe7b2');
 assert.equal(hashObject(registry.merges[301]),'ad7abdba070359bdb461ee3c3edab3c2bff5721e568d736e4334520b8bd7865c');
 const prefix=registry.merges.slice(0,571);
 prefix[301]=extension.previous;
 return Buffer.from(JSON.stringify({schema:registry.schema,merges:prefix},null,2)+'\n');
}
