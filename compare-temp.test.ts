import { expect, test } from "vitest";
import { createLayoutEngine as createBeta1 } from "/tmp/agv-ab-OviMyJ/beta1-src/workers/layoutEngine";
import { createLayoutEngine as createBeta2 } from "/tmp/agv-ab-OviMyJ/beta2-src/src/workers/layoutEngine";
type Out = { type: string; positions: Float32Array; alpha?: number };
const edges = new Uint32Array([0,1,1,2,2,3,3,4,1,5,2,6,4,7,5,8,6,9,7,10,8,11]);
const positions = new Float32Array([0,0,0,40,0,20,80,10,-15,120,-10,25,160,5,-20,50,60,30,90,70,-35,140,65,15,210,40,-25,260,20,35,310,0,-30,360,-20,20]);
const weights = new Float32Array(edges.length / 2).fill(1);
const params = { repel:50, linkDistance:40, centering:0.04, linkStrength:0.4, velocityDecay:0.55, elasticity:0.4, freeLayout:false, collideRadius:0 };
function metric(a: Float32Array, b: Float32Array) { let sum=0,max=0; for(let i=0;i<a.length;i+=3){const d=Math.hypot(a[i]-b[i],a[i+1]-b[i+1],a[i+2]-b[i+2]);sum+=d;if(d>max)max=d;} return {mean:sum/(a.length/3),max}; }
function run(kind: "beta1" | "beta2") {
 const sent:Out[]=[]; let clock=0; const factory=kind==="beta1"?createBeta1:createBeta2;
 const engine=kind==="beta2"?factory((m:Out)=>sent.push({...m,positions:m.positions.slice()}),{clock:()=>clock,lightDragAboveMs:-1}):factory((m:Out)=>sent.push({...m,positions:m.positions.slice()}));
 engine.handle({type:"init",nodeCount:12,edges,weights,positions,dimensions:3,paused:true}); engine.handle({type:"params",params});
 for(let i=0;i<600;i++)engine.handle({type:"step"}); const settled=sent[sent.length-1].positions.slice();
 engine.handle({type:"drag-start",id:0}); const dragStart=sent[sent.length-1].positions.slice();
 for(let i=1;i<=60;i++){clock=i*(1000/60);engine.handle({type:"drag-move",id:0,x:500+i*2,y:-300+i*1.5,z:220-i});engine.handle({type:"step"});}
 const dragEnd=sent[sent.length-1].positions.slice(); const pointer=[620,-210,160]; engine.handle({type:"drag-end"});
 for(let i=1;i<=120;i++){clock=1000+i*(2000/120);engine.handle({type:"step"});} const released=sent[sent.length-1].positions.slice();
 return {kind,frames:sent.length,heldPointerError:Math.hypot(dragEnd[0]-pointer[0],dragEnd[1]-pointer[1],dragEnd[2]-pointer[2]),settleMovement:metric(settled,dragEnd),releaseMovement:metric(dragEnd,released),node0Release:[released[0],released[1],released[2]],node1Tow:Math.hypot(dragEnd[3]-dragStart[3],dragEnd[4]-dragStart[4],dragEnd[5]-dragStart[5]),node11Tow:Math.hypot(dragEnd[33]-dragStart[33],dragEnd[34]-dragStart[34],dragEnd[35]-dragStart[35])};
}
test("AB",()=>{console.log(JSON.stringify({scenario:{nodes:12,edges:edges.length/2,dimensions:3,settleSteps:600,dragMs:1000,releaseMs:2000,dragSamples:60,releaseSteps:120},results:[run("beta1"),run("beta2")]},null,2));expect(true).toBe(true);});
