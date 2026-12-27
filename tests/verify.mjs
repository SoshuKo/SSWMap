import {readFileSync} from "node:fs";import assert from "node:assert/strict";
const read=p=>readFileSync(new URL("../"+p,import.meta.url));
const j=JSON.parse(read("data/layers.json"));assert.equal(j.version,2);
const lines=read("data/countries.csv").toString("utf8").replace(/^\uFEFF/,"").trim().split(/\r?\n/);assert.equal(lines.length,97);
const ids=new Set(),colors=new Set();for(const line of lines.slice(1)){const [id,,,,color]=line.split(",");assert.match(id,/^\d{2}$/);assert.match(color,/^#[0-9A-F]{6}$/i);assert(!ids.has(id));assert(!colors.has(color.toUpperCase()));ids.add(id);colors.add(color.toUpperCase());}
function png(p,w,h){const b=read(p);assert.equal(b.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);}
png(j.coordinateSystem.worldImage,j.coordinateSystem.width,j.coordinateSystem.height);
for(const l of j.layers){assert(ids.has(l.countryId));assert.equal(l.geometryType,"svg-paths");assert(!l.image);assert.equal(l.transform.length,6);assert(l.transform.every(Number.isFinite));if(l.sourceImage)png(l.sourceImage,...l.sourceSize);
const g=JSON.parse(read(l.geometry));assert.equal(g.schemaVersion,1);assert.equal(g.countryId,l.countryId);assert.equal(g.level,l.level);assert(g.unitsPerWorldPixel>0);assert.equal(g.origin.length,2);assert.equal(g.size.length,2);
const ri=new Set(),rc=new Set();for(const r of l.regions){assert(!ri.has(r.id));assert(!rc.has(r.color));assert.match(r.color,/^#[0-9A-F]{6}$/i);ri.add(r.id);rc.add(r.color);}
const seen=new Set();for(const r of g.regions){assert(ri.has(r.id)&&!seen.has(r.id));seen.add(r.id);assert.match(r.path,/^M[0-9 .MLHVZ-]+Z$/);assert(r.area>0);assert(r.label.length===2&&r.label.every(Number.isFinite));assert(r.label.every((v,i)=>v>=0&&v<=g.size[i]));}assert.equal(seen.size,ri.size);
if(l.alignment?.geometryCoverage===1&&l.alignment?.worldCountryPixels){assert.equal(g.regions.reduce((a,r)=>a+r.area,0),l.alignment.worldCountryPixels*g.unitsPerWorldPixel**2);}
console.log(l.countryId,g.regions.length+" vector regions");}console.log("OK: registry, image dimensions, vector geometry metadata");
