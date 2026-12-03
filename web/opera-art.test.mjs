import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareOperaArt,operaArtReady,operaArtRevision,drawOperaFace,OPERA_NAMES,OPERA_GROUPS,OPERA_ATLAS_PATH} from './opera-art.mjs';
import {createWechatPlatform} from './mini/platform.mjs';
test('opera atlas failure keeps readable cards; retry deduplicates loads and slices eighteen independent pictures',async()=>{
 const drawn=[],labels=[],c={save(){},restore(){},fillRect(){},fillText:t=>labels.push(t),drawImage:(...a)=>drawn.push(a)};
 assert.equal(operaArtReady(),false);drawOperaFace(c,0);assert.ok(labels.includes('老生'));assert.equal(await prepareOperaArt(()=>Promise.reject(Error('offline'))),false);
 assert.equal(await prepareOperaArt(()=>({width:0,height:0})),false);
 let calls=0;const image={width:1536,height:1024},load=async path=>{calls++;assert.equal(path,OPERA_ATLAS_PATH);return image;};
 assert.deepEqual(await Promise.all([prepareOperaArt(load),prepareOperaArt(load)]),[true,true]);assert.equal(calls,1);assert.equal(operaArtRevision(),1);
 for(let i=0;i<18;i++)assert.equal(drawOperaFace(c,i),true);
 assert.equal(new Set(drawn.map(a=>a.slice(1,3).join(','))).size,18);
 for(const a of drawn){assert.equal(a[0],image);assert.ok(a[1]>=0&&a[1]+a[3]<=1536);assert.ok(a[2]>=0&&a[2]+a[4]<=1024);}
 assert.equal(OPERA_NAMES.length,18);for(const role of ['生','旦','净','丑'])assert.ok(OPERA_GROUPS.includes(role));
});
test('WeChat loads bundled opera art with wx.createImage and propagates image failure',async()=>{
 let image;const wx={createCanvas:()=>({}),createImage:()=>image={width:1536,height:1024}};const p=createWechatPlatform(wx);const ready=p.loadImage(OPERA_ATLAS_PATH);assert.equal(image.src,OPERA_ATLAS_PATH);image.onload();assert.equal(await ready,image);
 const failure=p.loadImage(OPERA_ATLAS_PATH);image.onerror(Error('missing'));await assert.rejects(failure);
 const jpeg=readFileSync(new URL('./art/opera-atlas-v2.jpg',import.meta.url));assert.equal(jpeg.readUInt16BE(),0xffd8);
});
