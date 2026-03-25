import { useState, useCallback, useRef, useEffect, useMemo } from "react";

// ═══ AVL CORE ════════════════════════════════════════
class AvlNode { constructor(k){this.k=k;this.l=null;this.r=null;this.h=1;} }
const ht=n=>n?n.h:0,bf=n=>n?ht(n.l)-ht(n.r):0;
const uh=n=>{if(n)n.h=1+Math.max(ht(n.l),ht(n.r));};
const rotR=y=>{const x=y.l,T=x.r;x.r=y;y.l=T;uh(y);uh(x);return x;};
const rotL=x=>{const y=x.r,T=y.l;y.l=x;x.r=T;uh(x);uh(y);return y;};
function avlIns(n,k){if(!n)return new AvlNode(k);if(k<n.k)n.l=avlIns(n.l,k);else if(k>n.k)n.r=avlIns(n.r,k);else return n;uh(n);const b=bf(n);if(b>1&&k<n.l.k)return rotR(n);if(b<-1&&k>n.r.k)return rotL(n);if(b>1&&k>n.l.k){n.l=rotL(n.l);return rotR(n);}if(b<-1&&k<n.r.k){n.r=rotR(n.r);return rotL(n);}return n;}
function avlDel(n,k){if(!n)return null;if(k<n.k)n.l=avlDel(n.l,k);else if(k>n.k)n.r=avlDel(n.r,k);else{if(!n.l||!n.r){n=n.l||n.r;if(!n)return null;}else{let m=n.r;while(m.l)m=m.l;n.k=m.k;n.r=avlDel(n.r,m.k);}}uh(n);const b=bf(n);if(b>1&&bf(n.l)>=0)return rotR(n);if(b>1&&bf(n.l)<0){n.l=rotL(n.l);return rotR(n);}if(b<-1&&bf(n.r)<=0)return rotL(n);if(b<-1&&bf(n.r)>0){n.r=rotR(n.r);return rotL(n);}return n;}
function cl(n){if(!n)return null;const c=new AvlNode(n.k);c.h=n.h;c.l=cl(n.l);c.r=cl(n.r);return c;}
function findN(r,k){if(!r)return null;if(r.k===k)return r;return findN(r.l,k)||findN(r.r,k);}
function allK(n,a=[]){if(!n)return a;allK(n.l,a);a.push(n.k);allK(n.r,a);return a;}
function treeDepth(n){return n?1+Math.max(treeDepth(n.l),treeDepth(n.r)):0;}

// ═══ ADAPTIVE LAYOUT (wider spread for deep trees) ═══
function adaptiveLayout(root,cx,topY){
  const d=treeDepth(root);
  // Scale initial spread based on depth so deep trees don't overlap
  const sp=d<=3?170:d<=4?190:d<=5?210:240;
  const vGap=d<=4?78:d<=5?72:66;
  function lay(n,x,y,s){if(!n)return;n.x=x;n.y=y;lay(n.l,x-s,y+vGap,s*0.54);lay(n.r,x+s,y+vGap,s*0.54);}
  lay(root,cx,topY,sp);
}

function snap(root){const p={},e=[];(function w(n){if(!n)return;p[n.k]={x:n.x,y:n.y,h:n.h,bf:bf(n)};if(n.l){e.push([n.k,n.l.k]);w(n.l);}if(n.r){e.push([n.k,n.r.k]);w(n.r);}})(root);return{positions:p,edges:e};}

function mkStep(tree,label,tag,opts={}){
  const c=cl(tree);adaptiveLayout(c,400,50);const s=snap(c);
  return{...s,label,tag:tag||"",highlight:opts.highlight||[],rotationType:opts.rotationType||null,
    imbalanceNode:opts.imbalanceNode??null,subtreeLabels:opts.subtreeLabels||null,
    pointerChanges:opts.pointerChanges||null,batchLabel:opts.batchLabel||null,
    tracePath:opts.tracePath||null}; // tracePath: [key1,key2,...] nodes being checked
}
function bstIns(nd,k){if(!nd)return new AvlNode(k);if(k<nd.k)nd.l=bstIns(nd.l,k);else if(k>nd.k)nd.r=bstIns(nd.r,k);uh(nd);return nd;}

// ═══ Path from root to node ══════════════════════════
function pathTo(root,key){
  const p=[];
  function find(n){if(!n)return false;p.push(n.k);if(n.k===key)return true;if(key<n.k)return find(n.l);return find(n.r);}
  find(root);return p;
}

// ═══ BUILD INSERT STEPS ══════════════════════════════
const sC=["#5c6b4f","#c4956a","#d4816b","#7b68ae"];
const mk=(ks,l,ci)=>ks.map(k=>({key:k,label:l,color:ci}));
const tLabels={LL:"Left-Left",RR:"Right-Right",LR:"Left-Right",RL:"Right-Left"};

function buildInsertSteps(orig,key){
  const steps=[];
  steps.push(mkStep(orig,`Tree before inserting ${key}`,"Before"));

  // BST insert + show path
  const bst=bstIns(cl(orig),key);
  const path=pathTo(bst,key);
  steps.push(mkStep(bst,`Inserted ${key}. Tracing path to root checking BFs...`,"BST Insert",{highlight:[key],tracePath:path}));

  // Detect rotation
  let ri=null;
  function det(nd,k){if(!nd)return new AvlNode(k);if(k<nd.k)nd.l=det(nd.l,k);else if(k>nd.k)nd.r=det(nd.r,k);else return nd;uh(nd);const b=bf(nd);
    if(b>1&&k<nd.l.k&&!ri){ri={t:"LL",nk:nd.k,ck:nd.l.k,xK:allK(nd.l.l),yK:allK(nd.l.r),zK:allK(nd.r)};return rotR(nd);}
    if(b<-1&&k>nd.r.k&&!ri){ri={t:"RR",nk:nd.k,ck:nd.r.k,xK:allK(nd.l),yK:allK(nd.r.l),zK:allK(nd.r.r)};return rotL(nd);}
    if(b>1&&k>nd.l.k&&!ri){ri={t:"LR",nk:nd.k,ck:nd.l.k,gk:nd.l.r?nd.l.r.k:k,xK:allK(nd.l.l),yK:nd.l.r?allK(nd.l.r.l):[],wK:nd.l.r?allK(nd.l.r.r):[],zK:allK(nd.r)};nd.l=rotL(nd.l);return rotR(nd);}
    if(b<-1&&k<nd.r.k&&!ri){ri={t:"RL",nk:nd.k,ck:nd.r.k,gk:nd.r.l?nd.r.l.k:k,xK:allK(nd.l),yK:nd.r.l?allK(nd.r.l.l):[],wK:nd.r.l?allK(nd.r.l.r):[],zK:allK(nd.r.r)};nd.r=rotR(nd.r);return rotL(nd);}return nd;}
  const fin=det(cl(orig),key);

  if(ri){
    const bC=bstIns(cl(orig),key),iN=findN(bC,ri.nk),bV=iN?bf(iN):"?";
    if(ri.t==="LL"){
      steps.push(mkStep(bC,`Imbalance at ${ri.nk} (BF=${bV}). ${tLabels.LL} → Right Rotation.`,"Imbalance!",{highlight:[ri.nk,key],rotationType:"LL",imbalanceNode:ri.nk,subtreeLabels:[...mk(ri.xK,"X",sC[0]),...mk(ri.yK,"Y",sC[1]),...mk(ri.zK,"Z",sC[2])],pointerChanges:[{label:`${ri.ck}.right ← ${ri.nk}`},{label:`${ri.nk}.left ← Y`}]}));
      steps.push(mkStep(fin,`Right Rotation done! ${ri.ck} is the new root.`,"Rotated",{highlight:[ri.ck],rotationType:"LL",subtreeLabels:[...mk(ri.xK,"X",sC[0]),...mk(ri.yK,"Y",sC[1]),...mk(ri.zK,"Z",sC[2])]}));
    }else if(ri.t==="RR"){
      steps.push(mkStep(bC,`Imbalance at ${ri.nk} (BF=${bV}). ${tLabels.RR} → Left Rotation.`,"Imbalance!",{highlight:[ri.nk,key],rotationType:"RR",imbalanceNode:ri.nk,subtreeLabels:[...mk(ri.xK,"X",sC[0]),...mk(ri.yK,"Y",sC[1]),...mk(ri.zK,"Z",sC[2])],pointerChanges:[{label:`${ri.ck}.left ← ${ri.nk}`},{label:`${ri.nk}.right ← Y`}]}));
      steps.push(mkStep(fin,`Left Rotation done! ${ri.ck} is the new root.`,"Rotated",{highlight:[ri.ck],rotationType:"RR",subtreeLabels:[...mk(ri.xK,"X",sC[0]),...mk(ri.yK,"Y",sC[1]),...mk(ri.zK,"Z",sC[2])]}));
    }else if(ri.t==="LR"){
      steps.push(mkStep(bC,`Imbalance at ${ri.nk} (BF=${bV}). ${tLabels.LR} → Double Rotation.`,"Imbalance!",{highlight:[ri.nk,key],rotationType:"LR",imbalanceNode:ri.nk,subtreeLabels:[...mk(ri.xK,"X",sC[0]),...mk(ri.yK,"V",sC[3]),...mk(ri.wK,"W",sC[1]),...mk(ri.zK,"Z",sC[2])]}));
      const it=bstIns(cl(orig),key),nd=findN(it,ri.nk);if(nd?.l){nd.l=rotL(nd.l);uh(nd);}
      steps.push(mkStep(it,`Step 1: Left Rotation at ${ri.ck}.`,"Rotate 1",{highlight:[ri.gk],rotationType:"LR",pointerChanges:[{label:`${ri.gk}.left ← ${ri.ck}`}]}));
      steps.push(mkStep(fin,`Step 2: Right Rotation at ${ri.nk}. Done!`,"Rotate 2",{highlight:[ri.gk],rotationType:"LR",pointerChanges:[{label:`${ri.gk}.right ← ${ri.nk}`}]}));
    }else if(ri.t==="RL"){
      steps.push(mkStep(bC,`Imbalance at ${ri.nk} (BF=${bV}). ${tLabels.RL} → Double Rotation.`,"Imbalance!",{highlight:[ri.nk,key],rotationType:"RL",imbalanceNode:ri.nk,subtreeLabels:[...mk(ri.xK,"X",sC[0]),...mk(ri.yK,"V",sC[3]),...mk(ri.wK,"W",sC[1]),...mk(ri.zK,"Z",sC[2])]}));
      const it=bstIns(cl(orig),key),nd=findN(it,ri.nk);if(nd?.r){nd.r=rotR(nd.r);uh(nd);}
      steps.push(mkStep(it,`Step 1: Right Rotation at ${ri.ck}.`,"Rotate 1",{highlight:[ri.gk],rotationType:"RL",pointerChanges:[{label:`${ri.gk}.right ← ${ri.ck}`}]}));
      steps.push(mkStep(fin,`Step 2: Left Rotation at ${ri.nk}. Done!`,"Rotate 2",{highlight:[ri.gk],rotationType:"RL",pointerChanges:[{label:`${ri.gk}.left ← ${ri.nk}`}]}));
    }
  }
  steps.push(mkStep(avlIns(cl(orig),key),`Balanced tree after inserting ${key} ✓`,"Done ✓",{highlight:[key]}));
  return{newRoot:avlIns(cl(orig),key),steps};
}

// ═══ BUILD DELETE STEPS (RICH — with subtree labels, pointer changes) ═══
function buildDeleteSteps(orig,key){
  const steps=[];
  steps.push(mkStep(orig,`Tree before deleting ${key}`,"Before"));
  const delPath=pathTo(orig,key);
  steps.push(mkStep(orig,`Found ${key}. Path: ${delPath.join(" → ")}`,"Found",{highlight:[key],tracePath:delPath}));

  // BST delete (no rebalancing)
  function bDel(n,k){if(!n)return null;if(k<n.k)n.l=bDel(n.l,k);else if(k>n.k)n.r=bDel(n.r,k);else{if(!n.l||!n.r)return n.l||n.r;let m=n.r;while(m.l)m=m.l;n.k=m.k;n.r=bDel(n.r,m.k);}if(n)uh(n);return n;}
  const ab=bDel(cl(orig),key);
  if(!ab){steps.push(mkStep(null,`Tree empty after deleting ${key}.`,"Empty"));return{newRoot:null,steps};}
  steps.push(mkStep(ab,`Node removed. Tracing path to root checking BFs...`,"Removed",{tracePath:delPath.slice(0,-1).reverse()}));

  // Now detect and handle each imbalance with full detail
  // We do the full AVL delete but capture each rotation along the way
  let rotCount=0;
  function dDet(n,k){
    if(!n)return null;
    if(k<n.k)n.l=dDet(n.l,k);else if(k>n.k)n.r=dDet(n.r,k);
    else{if(!n.l||!n.r){n=n.l||n.r;if(!n)return null;}else{let m=n.r;while(m.l)m=m.l;n.k=m.k;n.r=dDet(n.r,m.k);}}
    uh(n);const b=bf(n);

    if(Math.abs(b)>1){
      rotCount++;
      const rn=rotCount;
      // Determine rotation type and collect subtree info
      let rType,child;
      if(b>1&&bf(n.l)>=0){rType="LL";child=n.l;}
      else if(b>1&&bf(n.l)<0){rType="LR";child=n.l;}
      else if(b<-1&&bf(n.r)<=0){rType="RR";child=n.r;}
      else{rType="RL";child=n.r;}

      // Build subtree labels based on rotation type (using current tree state)
      let sLabels=[],pChanges=[];
      if(rType==="LL"){
        sLabels=[...mk(allK(n.l.l),"X",sC[0]),...mk(allK(n.l.r),"Y",sC[1]),...mk(allK(n.r),"Z",sC[2])];
        pChanges=[{label:`${n.l.k}.right ← ${n.k}`},{label:`${n.k}.left ← Y`}];
      }else if(rType==="RR"){
        sLabels=[...mk(allK(n.l),"X",sC[0]),...mk(allK(n.r.l),"Y",sC[1]),...mk(allK(n.r.r),"Z",sC[2])];
        pChanges=[{label:`${n.r.k}.left ← ${n.k}`},{label:`${n.k}.right ← Y`}];
      }else if(rType==="LR"&&n.l.r){
        sLabels=[...mk(allK(n.l.l),"X",sC[0]),...mk(allK(n.l.r.l),"V",sC[3]),...mk(allK(n.l.r.r),"W",sC[1]),...mk(allK(n.r),"Z",sC[2])];
        pChanges=[{label:`Left-rot ${n.l.k}, then right-rot ${n.k}`}];
      }else if(rType==="RL"&&n.r.l){
        sLabels=[...mk(allK(n.l),"X",sC[0]),...mk(allK(n.r.l.l),"V",sC[3]),...mk(allK(n.r.l.r),"W",sC[1]),...mk(allK(n.r.r),"Z",sC[2])];
        pChanges=[{label:`Right-rot ${n.r.k}, then left-rot ${n.k}`}];
      }

      // Snapshot the imbalance state (use bst-deleted tree to show accurate positions)
      steps.push(mkStep(ab,`Rotation ${rn}: Imbalance at ${n.k} (BF=${b}). ${tLabels[rType]}.`,`Rot ${rn}`,{
        highlight:[n.k],rotationType:rType,imbalanceNode:n.k,subtreeLabels:sLabels,pointerChanges:pChanges}));
    }

    // Perform the actual rotation
    if(b>1&&bf(n.l)>=0)return rotR(n);if(b>1&&bf(n.l)<0){n.l=rotL(n.l);return rotR(n);}
    if(b<-1&&bf(n.r)<=0)return rotL(n);if(b<-1&&bf(n.r)>0){n.r=rotR(n.r);return rotL(n);}return n;
  }

  const res=dDet(cl(orig),key);
  if(res)steps.push(mkStep(res,`Balanced tree after deleting ${key} ✓`,"Done ✓"));
  return{newRoot:res,steps};
}

// ═══ BATCH ═══════════════════════════════════════════
function buildBatchSteps(vals){
  const all=[];let tree=null;
  for(let i=0;i<vals.length;i++){const v=vals[i];if(allK(tree).includes(v))continue;
    const{newRoot,steps}=buildInsertSteps(tree,v);
    steps.forEach(s=>{s.batchLabel=`Inserting ${v} (${i+1}/${vals.length})`;});
    all.push(...steps);tree=newRoot;}
  return{newRoot:tree,steps:all};
}

// ═══ ANIMATION ═══════════════════════════════════════
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

// ═══ THEMES ══════════════════════════════════════════
const FONTS={"Patrick Hand":"'Patrick Hand', cursive","Caveat":"'Caveat', cursive","Comic Neue":"'Comic Neue', cursive","Nunito":"'Nunito', sans-serif","Quicksand":"'Quicksand', sans-serif"};
const FONT_URLS={"Patrick Hand":"Patrick+Hand","Caveat":"Caveat:wght@400;700","Comic Neue":"Comic+Neue:wght@400;700","Nunito":"Nunito:wght@400;600;700","Quicksand":"Quicksand:wght@400;600;700"};
const NODE_THEMES={"Forest":{normal:["#6a9b5c","#5c6b4f"],highlight:["#d4a87a","#c4956a"],danger:["#e09880","#d4816b"],edge:"#d4c9b5",paper:"#faf6ee"},"Ocean":{normal:["#5b8fb9","#3a6d8c"],highlight:["#f0c060","#d4a030"],danger:["#e07070","#c04040"],edge:"#b8ccd8",paper:"#f0f6fa"},"Berry":{normal:["#9b6b9b","#7a4a7a"],highlight:["#e8b860","#c89840"],danger:["#d06070","#b04050"],edge:"#d4c0d4",paper:"#faf4fa"},"Sunset":{normal:["#d4886b","#b86848"],highlight:["#e8c040","#c8a020"],danger:["#c04848","#a03030"],edge:"#e0ccc0",paper:"#fdf6f0"},"Mono":{normal:["#6a6a6a","#4a4a4a"],highlight:["#a0a0a0","#808080"],danger:["#505050","#303030"],edge:"#d0d0d0",paper:"#f5f5f5"}};
const B={pageBg:"#e8dcc8",paperBorder:"#d4c9b5",grid:"#e8e0d0",olive:"#5c6b4f",oliveLight:"#e8ede4",brown:"#c4956a",brownLight:"#f5e8d8",brownDark:"#8b6d4f",rust:"#d4816b",rustLight:"#fce8e2",ink:"#3d3630",pencil:"#7a6f63",tape:"#e8dfa8",tapeBorder:"#d4cb8a",purple:"#7b68ae",purpleLight:"#eeebf6"};
const gc=encodeURIComponent("#cfc4b0");
const GRIDS={"Square":`url("data:image/svg+xml,%3Csvg width='24' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M24 0v24M0 24h24' stroke='${gc}' stroke-width='0.8' fill='none'/%3E%3C/svg%3E")`,"Horizontal":`url("data:image/svg+xml,%3Csvg width='24' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 24h24' stroke='${gc}' stroke-width='0.8' fill='none'/%3E%3C/svg%3E")`,"Dashed":`url("data:image/svg+xml,%3Csvg width='24' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M24 0v24M0 24h24' stroke='${gc}' stroke-width='0.8' stroke-dasharray='3 3' fill='none'/%3E%3C/svg%3E")`,"None":"none"};

// ═══ SHARED COMPONENTS ═══════════════════════════════

// Static style objects — extracted outside components to prevent recreation every render
const S={
  pageWrap:bg=>({minHeight:"100vh",background:bg||B.pageBg,color:B.ink}),
  maxW:{maxWidth:900,margin:"0 auto",padding:"16px"},
  maxWWide:{maxWidth:1000,margin:"0 auto",padding:"20px 16px"},
  flexCenter:{display:"flex",alignItems:"center",justifyContent:"center"},
  flexWrap:{display:"flex",flexWrap:"wrap",gap:8},
  inputBase:{borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,outline:"none",color:B.ink,padding:"10px 14px"},
  statBadge:(bg,c)=>({background:bg,borderRadius:12,padding:"8px 16px",border:`2px solid ${c}33`,display:"flex",alignItems:"center",gap:8,minWidth:80}),
  statVal:(c)=>({fontSize:20,fontWeight:700,color:c,lineHeight:1}),
  statLabel:{fontSize:11,color:B.pencil},
  msgBanner:{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,display:"flex",alignItems:"center",gap:10,transform:"rotate(-0.3deg)"},
  ptrBanner:{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"},
  ptrLabel:{fontSize:12,color:"#8a6d20",marginBottom:3},
  ptrChip:{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"},
  backBtn:{background:"none",border:"none",padding:4,display:"flex"},
  separator:c=>({width:1,height:24,background:c||"#4a5a3f"}),
};
// Paper card style — depends on theme, so it's a function
const pprStyle=nT=>({background:nT.paper,borderRadius:16,padding:"18px 20px",border:`2px solid ${B.paperBorder}`,boxShadow:"0 2px 8px rgba(61,54,48,0.08)"});

const GLOBAL_CSS=`input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}input[type=number]{-moz-appearance:textfield;}.sb-btn{transition:all 0.15s ease;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;}.sb-btn:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(61,54,48,0.12);filter:brightness(1.05);}.sb-btn:active{transform:translateY(0) scale(0.97);box-shadow:0 1px 4px rgba(61,54,48,0.1);filter:brightness(0.95);}.sb-btn:focus-visible{outline:2px solid #5c6b4f;outline-offset:2px;}.sb-btn:disabled{pointer-events:none;opacity:0.4;transform:none;box-shadow:none;filter:none;}.sb-btn-primary:hover{filter:brightness(1.1);box-shadow:0 4px 14px rgba(61,54,48,0.15);}.sb-btn-primary:active{filter:brightness(0.9);transform:scale(0.97);}.sb-btn-ghost{border-color:var(--btn-border,#d4c9b5)!important;}.sb-btn-ghost:hover{border-color:var(--btn-accent,#5c6b4f)!important;background:var(--btn-hover-bg,#e8ede4)!important;transform:translateY(-1px);}.sb-btn-ghost:active{transform:translateY(0) scale(0.97);filter:brightness(0.97);}.sb-tab{transition:all 0.15s ease;}.sb-tab:hover{filter:brightness(1.08);}.sb-tab:active{transform:scale(0.97);}.sb-card{transition:all 0.2s ease;outline:3px solid transparent;outline-offset:2px;}.sb-card:hover{transform:translateY(-3px);box-shadow:0 8px 20px rgba(61,54,48,0.14);outline-color:var(--card-accent,#8a8279);}.sb-card-ready:hover{transform:translateY(-5px);box-shadow:0 12px 28px rgba(61,54,48,0.18);outline-color:var(--card-accent);outline-width:4px;border-color:var(--card-accent)!important;}.sb-card-ready:active{transform:translateY(-1px);box-shadow:0 4px 10px rgba(61,54,48,0.1);outline-width:3px;}.sb-card-ready:hover .sb-ico-wrap{animation:sb-shake 0.4s cubic-bezier(0.36,0.07,0.19,0.97) both;}@keyframes sb-shake{0%,100%{transform:translateX(0) rotate(0);}15%{transform:translateX(-3px) rotate(-4deg);}30%{transform:translateX(3px) rotate(3deg);}45%{transform:translateX(-2px) rotate(-2deg);}60%{transform:translateX(2px) rotate(2deg);}75%{transform:translateX(-1px) rotate(-1deg);}90%{transform:translateX(1px) rotate(0);}}.sb-dot{transition:all 0.2s ease;cursor:pointer;}.sb-dot:hover{transform:scale(1.3);filter:brightness(1.1);}.sb-dd-item{transition:background 0.1s ease;}.sb-dd-item:hover{background:var(--dd-hover,#e8ede4)!important;}.sb-input{transition:border-color 0.2s ease,box-shadow 0.2s ease;}.sb-input:focus{box-shadow:0 0 0 3px var(--input-glow,rgba(92,107,79,0.15));}svg .sb-cell{transition:all 0.4s cubic-bezier(0.4,0,0.2,1);}svg .sb-cell rect,svg .sb-cell circle{transition:fill 0.3s ease,stroke 0.3s ease,stroke-width 0.2s ease,opacity 0.3s ease;}svg .sb-cell text{transition:fill 0.3s ease,opacity 0.3s ease;}svg .sb-edge{transition:stroke 0.3s ease,stroke-width 0.2s ease,opacity 0.3s ease;}@keyframes sb-pop-in{0%{transform:scale(0);opacity:0;}50%{transform:scale(1.15);}100%{transform:scale(1);opacity:1;}}@keyframes sb-fade-out{0%{opacity:1;transform:scale(1);}100%{opacity:0;transform:scale(0.8);}}@keyframes sb-slide-right{0%{transform:translateX(-20px);opacity:0;}100%{transform:translateX(0);opacity:1;}}@keyframes sb-glow{0%,100%{filter:brightness(1);}50%{filter:brightness(1.2);}}.sb-pop{animation:sb-pop-in 0.35s cubic-bezier(0.34,1.56,0.64,1);}.sb-glow-pulse{animation:sb-glow 0.8s ease-in-out;}@keyframes sb-float{0%,100%{transform:translateY(0);}50%{transform:translateY(-3px);}}@keyframes sb-pulse{0%,100%{transform:scale(1);}50%{transform:scale(1.08);}}@keyframes sb-wiggle{0%,100%{transform:rotate(0deg);}25%{transform:rotate(3deg);}75%{transform:rotate(-3deg);}}@keyframes sb-bounce{0%,100%{transform:translateY(0);}40%{transform:translateY(-4px);}60%{transform:translateY(-2px);}}@keyframes sb-spin-slow{0%{transform:rotate(0deg);}100%{transform:rotate(360deg);}}.sb-ico-float{animation:sb-float 3s ease-in-out infinite;}.sb-ico-pulse{animation:sb-pulse 2.5s ease-in-out infinite;}.sb-ico-wiggle{animation:sb-wiggle 2.8s ease-in-out infinite;}.sb-ico-bounce{animation:sb-bounce 2s ease-in-out infinite;}.sb-ico-spin{animation:sb-spin-slow 8s linear infinite;}@media(prefers-reduced-motion:reduce){.sb-ico-float,.sb-ico-pulse,.sb-ico-wiggle,.sb-ico-bounce,.sb-ico-spin{animation:none;}}`;

function SharedDropdown({open,setOpen,value,options,onChange,label,font,nT}){
  return (<div style={{position:"relative"}}><button onClick={e=>{e.stopPropagation();setOpen(!open);}} className="sb-btn" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:B.pageBg,color:B.ink,fontSize:14,cursor:"pointer",fontFamily:font,display:"flex",alignItems:"center",gap:6,whiteSpace:"nowrap"}}><span style={{fontSize:11,color:B.pencil}}>{label}:</span> {value} <span style={{fontSize:10}}>▼</span></button>{open&&<div style={{position:"absolute",top:"100%",left:0,marginTop:4,background:nT.paper,border:`2px solid ${B.paperBorder}`,borderRadius:10,boxShadow:"0 4px 12px rgba(0,0,0,0.12)",zIndex:100,overflow:"hidden",minWidth:140}}>{Object.keys(options).map(k=>(<div key={k} onClick={e=>{e.stopPropagation();onChange(k);setOpen(false);}} className="sb-dd-item" style={{padding:"8px 14px",cursor:"pointer",fontSize:14,fontFamily:FONTS[k]||font,color:k===value?B.olive:B.ink,background:k===value?B.oliveLight:"transparent",borderBottom:`1px solid ${B.grid}`,"--dd-hover":B.oliveLight}}>{k}</div>))}</div>}</div>);
}
function useDropdowns(){
  const [fontOpen,setFO]=useState(false);const [themeOpen,setTO]=useState(false);const [gridOpen,setGO]=useState(false);
  useEffect(()=>{const h=()=>{setFO(false);setTO(false);setGO(false);};if(fontOpen||themeOpen||gridOpen){const t=setTimeout(()=>document.addEventListener("click",h),0);return()=>{clearTimeout(t);document.removeEventListener("click",h);}}},[fontOpen,themeOpen,gridOpen]);
  return {fontOpen,setFO,themeOpen,setTO,gridOpen,setGO};
}
function LabHeader({onBack,icon,title,accentColor,accentDark,font,nT,fontKey,themeKey,gridKey,setFK,setTK,setGK,dd,children}){
  return (<div style={{background:accentColor,padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:`3px solid ${accentDark}`,flexWrap:"wrap",gap:8}}>
    <div style={{display:"flex",alignItems:"center",gap:10}}>
      <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
      {icon}
      <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>{title}</div><div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>Cosi21A Sandbox</div></div>
    </div>
    <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
      <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
      <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
      <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
      <div style={{width:1,height:24,background:accentDark}}/>
      {children}
    </div>
  </div>);
}
function hdrBtn(bg,c){return{padding:"6px 14px",borderRadius:10,border:`2px solid ${c}44`,background:bg,color:c,fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"};}
function sBtn(d,f){return{padding:"6px 14px",borderRadius:10,border:"2px solid #d4c9b5",background:"#faf6ee",color:d?"#d0c8b8":"#3d3630",fontSize:14,fontWeight:600,cursor:d?"default":"pointer",fontFamily:f,opacity:d?0.5:1};}
function StepControls({steps,stepIdx,goToStep,next,prev,play,playing,clear,font,accentColor,accentLight}){
  if(!steps.length)return null;
  return (<div style={{background:"#faf6ee",borderRadius:16,padding:"8px 14px",marginTop:8,border:`2px solid ${B.paperBorder}`,boxShadow:"0 2px 8px rgba(61,54,48,0.08)",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
    <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
    <div style={{display:"flex",alignItems:"center",gap:3}}>{steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}><div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?(accentColor||B.olive):i<stepIdx?B.brown:B.paperBorder,transition:"all 0.3s"}}/>{i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:accentColor||B.olive,fontWeight:700,background:accentLight||B.oliveLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${(accentColor||B.olive)}44`}}>{steps[i].tag}</div>}</div>))}</div>
    <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
    <div style={{width:1,height:20,background:B.paperBorder}}/>
    <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?(B.tape):(accentLight||B.oliveLight),color:playing?B.brownDark:(accentColor||B.olive)}}>{playing?"Pause":"Play"}</button>
    <button className="sb-btn" onClick={clear} style={sBtn(false,font)}>✕</button>
  </div>);
}
function MsgBanner({msg}){if(!msg)return null;return <div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,display:"flex",alignItems:"center",gap:10,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>;}
function PtrBanner({pcs}){if(!pcs?.length)return null;return <div style={{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"}}><div style={{fontSize:12,color:"#8a6d20",marginBottom:3}}>Pointer changes:</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{pcs.map((p,i)=> <span key={i} style={{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"}}>{p.label}</span>)}</div></div>;}
const Footer=()=><div style={{textAlign:"center",marginTop:16,fontSize:12,color:B.pencil,opacity:0.5}}>By Dat Dinh for Cosi 21A Brandeis — Made with love for CS &lt;3</div>;
function PageHeader({onBack,color,borderColor,icon,title,subtitle}){
  return <div style={{background:color,padding:"10px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"3px solid "+(borderColor||color)}}>
    <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
    {icon}
    <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>{title}</div>{subtitle&&<div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>{subtitle}</div>}</div>
  </div>;
}
function NotebookDecor({lineColor}){
  return <><div style={{position:"absolute",left:0,top:0,bottom:0,width:30,display:"flex",flexDirection:"column",justifyContent:"space-around",alignItems:"center",zIndex:2,pointerEvents:"none"}}>{[...Array(8)].map((_,i)=><div key={i} style={{width:12,height:12,borderRadius:"50%",background:B.pageBg,border:"2px solid "+B.paperBorder}}/>)}</div>
    <div style={{position:"absolute",left:38,top:0,bottom:0,width:2,background:lineColor||"#e8a0a0",opacity:0.35,zIndex:2,pointerEvents:"none"}}/></>;
}

function useTreeViewBox(rNodes){
  return useMemo(()=>{
    const entries=Object.values(rNodes);
    if(!entries.length)return{x:0,y:0,w:800,h:520};
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    entries.forEach(n=>{minX=Math.min(minX,n.x);maxX=Math.max(maxX,n.x);minY=Math.min(minY,n.y);maxY=Math.max(maxY,n.y);});
    const pad=80;
    return{x:minX-pad,y:minY-pad,w:Math.max(maxX-minX+pad*2,400),h:Math.max(maxY-minY+pad*2,300)};
  },[rNodes]);
}

function useStepPlayer(playDelay=800){
  const [steps,setSteps]=useState([]);
  const [stepIdx,setSI]=useState(-1);
  const [msg,setMsg]=useState("");
  const [playing,setPlaying]=useState(false);
  const playRef=useRef(false);
  const goToStep=useCallback((i,cb)=>{if(i<0||i>=steps.length)return;setSI(i);setMsg(steps[i].label);if(cb)cb(steps[i]);},[steps]);
  const next=useCallback(()=>goToStep(stepIdx+1),[stepIdx,goToStep]);
  const prev=useCallback(()=>goToStep(stepIdx-1),[stepIdx,goToStep]);
  const play=useCallback(()=>{if(playing){playRef.current=false;setPlaying(false);return;}playRef.current=true;setPlaying(true);let i=stepIdx;const tick=()=>{if(!playRef.current||i>=steps.length-1){playRef.current=false;setPlaying(false);return;}i++;setSI(i);setMsg(steps[i].label);setTimeout(tick,playDelay);};setTimeout(tick,playDelay/2);},[playing,stepIdx,steps,playDelay]);
  const clearSteps=()=>{setSteps([]);setSI(-1);setMsg("");playRef.current=false;setPlaying(false);};
  const initSteps=(s)=>{setSteps(s);setSI(0);setMsg(s[0]?.label||"");};
  return{steps,setSteps,stepIdx,setSI,msg,setMsg,playing,playRef,goToStep,next,prev,play,clearSteps,initSteps};
}

// ═══ AVL TREE LAB ════════════════════════════════════
function AVLTreeLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [root,setRoot]=useState(null);
  const dd=useDropdowns();
  const [inputVal,setInputVal]=useState("");
  const [batchVal,setBatchVal]=useState("");
  const [showBF,setShowBF]=useState(true);
  const [steps,setSteps]=useState([]);
  const [stepIdx,setStepIdx]=useState(-1);
  const [playing,setPlaying]=useState(false);
  const [msg,setMsg]=useState("");
  const [activeTab,setActiveTab]=useState("insert");
  const [rNodes,setRNodes]=useState({});
  const [rEdges,setREdges]=useState([]);
  const [highlight,setHL]=useState([]);
  const [rotType,setRT]=useState(null);
  const [imbNode,setImb]=useState(null);
  const [stLabels,setSTL]=useState(null);
  const [ptrChanges,setPTC]=useState(null);
  const [batchProg,setBP]=useState(null);
  const [tracePath,setTP]=useState(null);
  // Undo history
  const [history,setHistory]=useState([]);
  // Customization

  const animRef=useRef(null);const playRef=useRef(false);const prevPos=useRef({});
  const R=24;
  const ppr=pprStyle(nT);

  // Dynamic viewBox: compute bounding box from rendered node positions
  const viewBox=useTreeViewBox(rNodes);

  const animateTo=useCallback((step,dur=650)=>{
    return new Promise(resolve=>{
      if(animRef.current)cancelAnimationFrame(animRef.current);
      const st=step||{positions:{},edges:[]};const sP={...prevPos.current};const eP=st.positions||{};
      const aK=new Set([...Object.keys(sP),...Object.keys(eP)]);
      aK.forEach(k=>{if(!sP[k]&&eP[k])sP[k]={...eP[k]};});
      setHL(st.highlight||[]);setRT(st.rotationType||null);setImb(st.imbalanceNode??null);
      setSTL(st.subtreeLabels||null);setPTC(st.pointerChanges||null);setBP(st.batchLabel||null);
      setTP(st.tracePath||null);
      const t0=performance.now();
      const tick=now=>{const t=ease(Math.min((now-t0)/dur,1));const cur={};
        aK.forEach(k=>{const s=sP[k],e=eP[k];if(s&&e)cur[k]={x:lerp(s.x,e.x,t),y:lerp(s.y,e.y,t),h:e.h,bf:e.bf};else if(e)cur[k]={...e};});
        setRNodes({...cur});setREdges((st.edges||[]).filter(([a,b])=>cur[a]&&cur[b]));
        if(t<1)animRef.current=requestAnimationFrame(tick);
        else{const f={};Object.keys(eP).forEach(k=>{f[k]={...eP[k]};});prevPos.current=f;setRNodes({...f});setREdges([...(st.edges||[])]);animRef.current=null;resolve();}};
      animRef.current=requestAnimationFrame(tick);});
  },[]);

  // Push to undo history before mutations
  const pushHist=useCallback(()=>{setHistory(h=>[...h.slice(-19),cl(root)]);},[root]);

  const doInsert=useCallback(()=>{const v=parseInt(inputVal);if(isNaN(v))return;if(allK(root).includes(v)){setMsg(`${v} already exists`);setInputVal("");return;}pushHist();const{newRoot,steps:s}=buildInsertSteps(root,v);setRoot(newRoot);setInputVal("");if(s.length>2){setSteps(s);setStepIdx(0);setMsg(s[0].label);animateTo(s[0],400);}else{setSteps([]);setStepIdx(-1);setMsg(`Inserted ${v} — no rotation needed`);animateTo(mkStep(newRoot,"","",{highlight:[v]}),500);}},[inputVal,root,animateTo,pushHist]);

  const doDelete=useCallback(()=>{const v=parseInt(inputVal);if(isNaN(v))return;if(!allK(root).includes(v)){setMsg(`${v} not found`);setInputVal("");return;}pushHist();const{newRoot,steps:s}=buildDeleteSteps(root,v);setRoot(newRoot);setInputVal("");setSteps(s);setStepIdx(0);setMsg(s[0].label);animateTo(s[0],400);},[inputVal,root,animateTo,pushHist]);

  const doBatch=useCallback(()=>{const vals=batchVal.replace(/[^0-9,\s-]/g,"").split(/[,\s]+/).map(s=>parseInt(s.trim())).filter(n=>!isNaN(n));if(!vals.length){setMsg("Enter numbers separated by commas/spaces");return;}pushHist();clearAll();setTimeout(()=>{const{newRoot,steps:s}=buildBatchSteps(vals);setRoot(newRoot);setBatchVal("");if(s.length){setSteps(s);setStepIdx(0);setMsg(s[0].label);animateTo(s[0],400);}},50);},[batchVal,pushHist]);

  const doUndo=useCallback(()=>{if(!history.length)return;const prev=history[history.length-1];setHistory(h=>h.slice(0,-1));setRoot(prev);setSteps([]);setStepIdx(-1);setMsg("Undone!");if(prev)animateTo(mkStep(prev,"",""),500);else{prevPos.current={};setRNodes({});setREdges([]);}},[history,animateTo]);

  const handleSubmit=()=>{activeTab==="insert"?doInsert():activeTab==="delete"?doDelete():doBatch();};
  const goToStep=useCallback(i=>{if(i<0||i>=steps.length)return;setStepIdx(i);setMsg(steps[i].label);setBP(steps[i].batchLabel||null);animateTo(steps[i],650);},[steps,animateTo]);
  const next=useCallback(()=>goToStep(stepIdx+1),[stepIdx,goToStep]);
  const prev=useCallback(()=>goToStep(stepIdx-1),[stepIdx,goToStep]);
  const play=useCallback(()=>{if(playing){playRef.current=false;setPlaying(false);return;}playRef.current=true;setPlaying(true);let i=stepIdx;const tick=async()=>{if(!playRef.current||i>=steps.length-1){playRef.current=false;setPlaying(false);return;}i++;setStepIdx(i);setMsg(steps[i].label);setBP(steps[i].batchLabel||null);await animateTo(steps[i],700);await new Promise(r=>setTimeout(r,600));tick();};tick();},[playing,stepIdx,steps,animateTo]);
  const loadPreset=()=>{pushHist();let t=null;[30,20,40,10,25,35,50].forEach(v=>{t=avlIns(t,v);});setRoot(t);setSteps([]);setStepIdx(-1);setMsg("Loaded preset tree");animateTo(mkStep(t,"",""),500);};
  const clearAll=()=>{setRoot(null);setSteps([]);setStepIdx(-1);setMsg("");setBP(null);setTP(null);prevPos.current={};setRNodes({});setREdges([]);setHL([]);setRT(null);setImb(null);setSTL(null);setPTC(null);};
  useEffect(()=>()=>{if(animRef.current)cancelAnimationFrame(animRef.current);},[]);

  const nodeEntries=Object.entries(rNodes).map(([k,v])=>({key:parseInt(k),...v}));
  const rotLabels={LL:"Right Rotation",RR:"Left Rotation",LR:"Left-Right (Double)",RL:"Right-Left (Double)"};
  const rotBg={LL:B.olive,RR:B.purple,LR:B.brown,RL:B.rust};
  const stMap=useMemo(()=>{const m={};if(stLabels)stLabels.forEach(s=>{m[s.key]=s;});return m;},[stLabels]);
  const isBal=nodeEntries.length===0||nodeEntries.every(n=>Math.abs(n.bf)<=1);
  // Trace path set for highlighting edges
  const tpSet=useMemo(()=>{if(!tracePath||tracePath.length<2)return new Set();const s=new Set();for(let i=0;i<tracePath.length-1;i++)s.add(`${tracePath[i]}-${tracePath[i+1]}`);return s;},[tracePath]);

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:B.olive,padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"3px solid #4a5a3f",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",cursor:"pointer",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c8d4c0" strokeWidth="2" strokeLinecap="round"><path d="M12 22c-4-4-8-7-8-12a8 8 0 0 1 16 0c0 5-4 8-8 12z"/><path d="M12 10v6"/><path d="M9 13l3-3 3 3"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>AVL Tree Lab</div><div style={{fontSize:12,color:"#c8d4c0"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:"#4a5a3f"}}/>
          <button onClick={doUndo} className="sb-btn" disabled={!history.length} style={{...hdrBtn(B.brownLight,B.brownDark),opacity:history.length?1:0.4,cursor:history.length?"pointer":"default"}}>Undo</button>
          <button onClick={loadPreset} className="sb-btn" style={hdrBtn(B.brownLight,B.brownDark)}>Preset</button>
          <button onClick={()=>{pushHist();clearAll();}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        {(()=>{const tI=<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={B.olive} strokeWidth="2" strokeLinecap="round"><path d="M12 22v-7"/><path d="M17 13c0-4-2.5-6-5-8-2.5 2-5 4-5 8a5 5 0 0 0 10 0z"/></svg>;
          const rI=<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={B.brownDark} strokeWidth="2" strokeLinecap="round"><path d="M2 12h20"/><path d="M6 8v8"/><path d="M10 10v4"/><path d="M14 8v8"/><path d="M18 10v4"/></svg>;
          const bI=<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={isBal?B.olive:B.rust} strokeWidth="2" strokeLinecap="round"><path d="M12 3v3"/><path d={isBal?"M4 14l4-8h8l4 8":"M4 12l4-8h8l4 10"}/><circle cx="4" cy={isBal?"14":"12"} r="2"/><circle cx="20" cy={isBal?"14":"16"} r="2"/></svg>;
          const sI=<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={B.purple} strokeWidth="2" strokeLinecap="round"><path d="M4 16c0-2 2-3 4-3s4 1 4 3"/><path d="M12 8c0-2 2-3 4-3s4 1 4 3"/><circle cx="8" cy="10" r="2"/><circle cx="16" cy="2" r="2"/></svg>;
          return <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
            {[{l:"Nodes",v:nodeEntries.length,bg:B.oliveLight,c:B.olive,i:tI},{l:"Height",v:root?root.h||"—":"0",bg:B.brownLight,c:B.brownDark,i:rI},{l:"Balanced",v:isBal?"Yes ✓":"No ✗",bg:isBal?B.oliveLight:B.rustLight,c:isBal?B.olive:B.rust,i:bI},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple,i:sI}].map((s,i)=>
              <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 16px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:8,minWidth:90}}>{s.i}<div><div style={{fontSize:20,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}</div>;
        })()}

        {/* INPUT */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{display:"flex",gap:0,marginBottom:12}}>
            {["insert","delete","batch"].map(t=>(<button key={t} onClick={()=>setActiveTab(t)} className="sb-btn sb-tab" style={{padding:"7px 18px",fontSize:15,border:`2px solid ${t==="delete"?B.rust:t==="batch"?B.purple:B.olive}`,cursor:"pointer",borderRadius:t==="insert"?"12px 0 0 12px":t==="batch"?"0 12px 12px 0":"0",background:activeTab===t?(t==="delete"?B.rust:t==="batch"?B.purple:B.olive):nT.paper,color:activeTab===t?"#fff":B.ink,fontFamily:font}}>{t==="insert"?"+ Insert":t==="delete"?"- Delete":"Batch"}</button>))}
          </div>
          {activeTab!=="batch"?(<div style={{display:"flex",gap:8,alignItems:"center"}}>
            <input type="number" className="sb-input" value={inputVal} onChange={e=>setInputVal(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder={`Value to ${activeTab}...`} style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}} onFocus={e=>e.target.style.borderColor=activeTab==="insert"?B.olive:B.rust} onBlur={e=>e.target.style.borderColor=B.paperBorder}/>
            <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${activeTab==="insert"?B.olive:B.rust}`,fontSize:16,background:activeTab==="insert"?B.olive:B.rust,color:"#fff",cursor:"pointer",fontFamily:font,whiteSpace:"nowrap"}}>{activeTab==="insert"?"+ Add":"- Remove"}</button>
            <button onClick={()=>setShowBF(!showBF)} className="sb-btn" style={{padding:"8px 12px",borderRadius:10,border:`2px solid ${showBF?B.brown:B.paperBorder}`,background:showBF?B.brownLight:nT.paper,color:showBF?B.brownDark:B.pencil,fontSize:13,cursor:"pointer",fontFamily:font}}>BF {showBF?"ON":"OFF"}</button>
          </div>):(<div>
            <div style={{fontSize:13,color:B.pencil,marginBottom:6}}>Enter numbers separated by commas or spaces:</div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <input type="text" className="sb-input" value={batchVal} onChange={e=>setBatchVal(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")doBatch();}} placeholder="e.g. 3, 2, 1, 4, 5, 6, 7" style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}} onFocus={e=>e.target.style.borderColor=B.purple} onBlur={e=>e.target.style.borderColor=B.paperBorder}/>
              <button onClick={doBatch} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${B.purple}`,fontSize:16,background:B.purple,color:"#fff",cursor:"pointer",fontFamily:font,whiteSpace:"nowrap"}}>Run Sequence</button>
            </div>
            <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
              {[{l:"3 2 1 4 5 6 7",d:"Slide 54"},{l:"16 15 14 13 12 11 10 8 9",d:"Slide 54"},{l:"50 25 75 10 30 60 80 5 15",d:"Large"}].map((s,i)=>(<button key={i} onClick={()=>setBatchVal(s.l)} className="sb-btn sb-btn-ghost" style={{padding:"5px 10px",borderRadius:8,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:13,"--btn-accent":B.purple,"--btn-hover-bg":B.purpleLight}}><b>{s.l}</b> <span style={{color:B.pencil}}>— {s.d}</span></button>))}
            </div>
          </div>)}
        </div>

        {/* BATCH PROGRESS */}
        {batchProg&&<div style={{background:B.purpleLight,border:`2px solid ${B.purple}33`,borderRadius:10,padding:"8px 14px",marginTop:8,fontSize:14,color:B.purple,fontWeight:600}}>Batch: {batchProg}</div>}

        {/* MESSAGE */}
        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",transform:"rotate(-0.3deg)"}}>
          {rotType&&<span style={{padding:"3px 12px",borderRadius:8,fontSize:13,fontWeight:700,color:"#fff",background:rotBg[rotType]}}>{rotLabels[rotType]}</span>}
          <span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}

        {/* POINTER CHANGES */}
        {ptrChanges?.length>0&&<div style={{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"}}>
          <div style={{fontSize:12,color:"#8a6d20",marginBottom:3}}>Pointer changes:</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{ptrChanges.map((p,i)=><span key={i} style={{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"}}>{p.label}</span>)}</div></div>}

        {/* STEP CONTROLS with labeled dots */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} className="sb-btn" disabled={stepIdx<=0} style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3,position:"relative"}}>
            {steps.map((_,i)=>(
              <div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}>
                <div style={{width:i===stepIdx?28:10,height:10,borderRadius:5,background:i===stepIdx?B.olive:i<stepIdx?B.brown:B.paperBorder,transition:"all 0.3s"}}/>
                {i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.olive,fontWeight:700,background:B.oliveLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.olive}44`}}>{steps[i].tag}</div>}
              </div>))}
          </div>
          <button onClick={next} className="sb-btn" disabled={stepIdx>=steps.length-1} style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.oliveLight,color:playing?B.brownDark:B.olive}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setStepIdx(-1);setMsg("");setSTL(null);setPTC(null);setImb(null);setBP(null);setTP(null);}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG TREE */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"auto",position:"relative",backgroundImage:gP,maxHeight:560}}>
          <NotebookDecor/>
          <svg width="100%" height={Math.max(viewBox.h,400)} viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`} style={{display:"block",position:"relative",zIndex:1,minWidth:Math.max(viewBox.w,600)}}>
            <defs>
              <radialGradient id="ng" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></radialGradient>
              <radialGradient id="hg" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></radialGradient>
              <radialGradient id="ug" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.danger[0]}/><stop offset="100%" stopColor={nT.danger[1]}/></radialGradient>
              <filter id="ns"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.12"/></filter>
              <filter id="hs"><feDropShadow dx="1" dy="2" stdDeviation="4" floodColor={nT.highlight[1]} floodOpacity="0.25"/></filter>
              <filter id="us"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor={nT.danger[1]} floodOpacity="0.2"/></filter>
            </defs>
            {/* Edges — highlight traced path */}
            {rEdges.map(([a,b],i)=>{const na=rNodes[a],nb=rNodes[b];if(!na||!nb)return null;const onPath=tpSet.has(`${a}-${b}`)||tpSet.has(`${b}-${a}`);return <line key={`${a}-${b}-${i}`} x1={na.x} y1={na.y} x2={nb.x} y2={nb.y} stroke={onPath?"#e8a838":nT.edge} strokeWidth={onPath?3.5:2.5} strokeLinecap="round" opacity={onPath?0.9:1}/>;})}
            {/* Nodes */}
            {nodeEntries.map(n=>{const b=n.bf,isH=highlight.includes(n.key),unb=Math.abs(b)>1,sL=stMap[n.key],onTP=tracePath&&tracePath.includes(n.key);return(
              <g key={n.key}>
                {isH&&<circle cx={n.x} cy={n.y} r={R+7} fill="none" stroke={nT.highlight[1]} strokeWidth={2.5} strokeDasharray="5 3" opacity={0.7}><animateTransform attributeName="transform" type="rotate" from={`0 ${n.x} ${n.y}`} to={`360 ${n.x} ${n.y}`} dur="4s" repeatCount="indefinite"/></circle>}
                {sL&&<circle cx={n.x} cy={n.y} r={R+4} fill="none" stroke={sL.color} strokeWidth={3} opacity={0.45} strokeDasharray="6 3"/>}
                {/* Trace path glow */}
                {onTP&&!isH&&<circle cx={n.x} cy={n.y} r={R+3} fill="none" stroke="#e8a838" strokeWidth={2} opacity={0.5}/>}
                <circle cx={n.x} cy={n.y} r={R} fill={isH?"url(#hg)":unb?"url(#ug)":"url(#ng)"} filter={isH?"url(#hs)":unb?"url(#us)":"url(#ns)"} stroke={nT.paper} strokeWidth={2.5}/>
                <text x={n.x} y={n.y+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={17} fontWeight={700} fontFamily={font}>{n.key}</text>
                {showBF&&<g><rect x={n.x+R-5} y={n.y-R-6} width={24} height={19} rx={8} fill={Math.abs(b)>1?B.rustLight:Math.abs(b)===1?B.brownLight:B.oliveLight} stroke={Math.abs(b)>1?B.rust:Math.abs(b)===1?B.brown:B.olive} strokeWidth={1.5}/><text x={n.x+R+7} y={n.y-R+4} textAnchor="middle" dominantBaseline="central" fill={Math.abs(b)>1?B.rust:Math.abs(b)===1?B.brownDark:B.olive} fontSize={12} fontWeight={700} fontFamily={font}>{b>0?`+${b}`:b}</text></g>}
                {sL&&<g><circle cx={n.x-R+2} cy={n.y+R+12} r={11} fill={sL.color} stroke={nT.paper} strokeWidth={2}/><text x={n.x-R+2} y={n.y+R+13} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={13} fontWeight={700} fontFamily={font}>{sL.label}</text></g>}
                <text x={n.x} y={n.y+R+18} textAnchor="middle" fill={B.pencil} fontSize={16} fontWeight={700} fontFamily={font}>h={n.h}</text>
              </g>);})}
            {nodeEntries.length===0&&<g><text x={viewBox.x+viewBox.w/2} y={viewBox.y+viewBox.h/2-14} textAnchor="middle" fill={B.pencil} fontSize={22} fontFamily={font}>Your notebook is empty!</text><text x={viewBox.x+viewBox.w/2} y={viewBox.y+viewBox.h/2+16} textAnchor="middle" fill={B.paperBorder} fontSize={16} fontFamily={font}>Insert a node to start growing your tree</text></g>}
            {/* Hand-drawn arrow */}
            {imbNode!==null&&rNodes[imbNode]&&(()=>{const nd=rNodes[imbNode],nx=nd.x,ny=nd.y,fr=nx<(viewBox.x+viewBox.w*0.6),d=fr?1:-1,sx=nx+d*100,sy=ny-80,tx=nx+d*(R+4),ty=ny-4,c1x=nx+d*110,c1y=ny-28,c2x=nx+d*55,c2y=ny-2;return <g opacity={0.9}><path d={`M ${sx} ${sy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`} fill="none" stroke={B.ink} strokeWidth={3} strokeLinecap="round"/><path d={`M ${sx+d*2} ${sy-1} C ${c1x-d*3} ${c1y+4}, ${c2x+d*3} ${c2y-3}, ${tx} ${ty}`} fill="none" stroke={B.ink} strokeWidth={1} strokeLinecap="round" opacity={0.2}/><path d={`M ${tx+d*10} ${ty-13} L ${tx} ${ty} L ${tx+d*13} ${ty+6}`} fill="none" stroke={B.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/><text x={sx+d*6} y={sy-10} textAnchor="middle" fill={B.rust} fontSize={18} fontFamily={font} transform={`rotate(${fr?-10:10}, ${sx+d*6}, ${sy-10})`}>imbalanced!</text></g>;})()}
          </svg>
        </div>

        {/* LEGEND */}
        <div style={{display:"flex",flexWrap:"wrap",gap:22,marginTop:16,justifyContent:"center",padding:"8px 0"}}>
          {[{bg:B.oliveLight,border:B.olive,l:"BF = 0"},{bg:B.brownLight,border:B.brown,l:"BF = ±1"},{bg:B.rustLight,border:B.rust,l:"|BF| > 1"}].map((x,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:8,fontSize:19,color:B.pencil}}><div style={{width:24,height:19,borderRadius:8,background:x.bg,border:`2.5px solid ${x.border}`}}/>{x.l}</div>)}
          {tracePath&&<><div style={{width:2,height:22,background:B.paperBorder}}/><div style={{display:"flex",alignItems:"center",gap:6,fontSize:19,color:B.pencil}}><div style={{width:24,height:4,borderRadius:2,background:"#e8a838"}}/> Traced path</div></>}
          {stLabels&&<>{[...new Map(stLabels.map(s=>[s.label,s])).values()].map((s,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:19,color:B.pencil}}><div style={{width:24,height:24,borderRadius:"50%",background:s.color,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:14,fontWeight:700}}>{s.label}</div>Subtree {s.label}</div>)}</>}
        </div>

        {/* ROTATION REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>Rotation Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Right Rotation",s:"Left-Left",d:"BF > 1, left child BF ≥ 0. k→parent. Y: k.right → j.left.",c:B.olive,bg:B.oliveLight,i:"↻"},{t:"Left Rotation",s:"Right-Right",d:"BF < −1, right child BF ≤ 0. k→parent. Y: k.left → j.right.",c:B.purple,bg:B.purpleLight,i:"↺"},{t:"Left-Right (Double)",s:"Left-Right",d:"BF > 1, left child BF < 0. Left-rot child, right-rot node.",c:B.brown,bg:B.brownLight,i:"↺↻"},{t:"Right-Left (Double)",s:"Right-Left",d:"BF < −1, right child BF > 0. Right-rot child, left-rot node.",c:B.rust,bg:B.rustLight,i:"↻↺"}].map((r,i)=>
              <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}><div style={{width:34,height:34,borderRadius:"50%",background:r.c,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:"#fff",fontWeight:700}}>{r.i}</div><div><div style={{fontSize:16,fontWeight:700,color:B.ink}}>{r.t}</div><div style={{fontSize:13,color:r.c}}>{r.s}</div></div></div>
                <p style={{margin:0,fontSize:14,color:B.pencil,lineHeight:1.4}}>{r.d}</p></div>)}
          </div>
        </div>

        {/* QUICK DEMOS */}
        <div style={{...ppr,marginTop:14,padding:"12px 16px",backgroundImage:gP}}>
          <div style={{fontSize:15,color:B.pencil,marginBottom:8}}>Quick demos:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[{l:"3,2,1",d:"LL",v:[3,2,1],c:B.olive},{l:"1,2,3",d:"RR",v:[1,2,3],c:B.purple},{l:"3,1,2",d:"LR",v:[3,1,2],c:B.brown},{l:"1,3,2",d:"RL",v:[1,3,2],c:B.rust},{l:"Del 40",d:"Delete",v:"del",c:B.rust}].map((s,i)=>
              <button key={i} onClick={()=>{pushHist();clearAll();if(s.v==="del"){let t=null;[30,20,40,10,25,5].forEach(v=>{t=avlIns(t,v);});setRoot(t);setActiveTab("delete");setInputVal("40");setMsg("Click Delete to remove 40.");animateTo(mkStep(t,"",""),400);}else{let t=null;for(let vi=0;vi<s.v.length-1;vi++)t=avlIns(t,s.v[vi]);setRoot(t);const lv=s.v[s.v.length-1];const{newRoot,steps:st}=buildInsertSteps(t,lv);setRoot(newRoot);setSteps(st);setStepIdx(0);setMsg(st[0].label);animateTo(st[0],400);}}} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:14,"--btn-accent":s.c,"--btn-hover-bg":s.c+"18"}}>
                <b>[{s.l}]</b> <span style={{color:B.pencil}}>{s.d}</span></button>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}


// ═══ ARRAY SANDBOX ═══════════════════════════════════
function ArrayLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [arr,setArr]=useState([]);
  const dd=useDropdowns();
  const [cap]=useState(10);
  const [inputVal,setIV]=useState("");
  const [idxVal,setIdx]=useState("");
  const [activeTab,setAT]=useState("insert");
  const sp=useStepPlayer();
  const {steps,setSteps,stepIdx,msg,setMsg,playing,playRef,goToStep,next,prev,play,clearSteps}=sp;const setSI=sp.setSI;

  const ppr=pprStyle(nT);

  // Step: {arr: [...], highlight: {idx: color}, label, tag, ptrChanges}
  const mkArrStep=(a,label,tag,hl={},pc=null)=>({arr:[...a],highlight:hl,label,tag:tag||"",ptrChanges:pc});

  const pushH=()=>setHist(h=>[...h.slice(-19),[...arr]]);
  const doUndo=()=>{if(!history.length)return;setArr(history[history.length-1]);setHist(h=>h.slice(0,-1));setSteps([]);setSI(-1);setMsg("Undone!");};

  // ── INSERT at index ──
  const doInsert=()=>{
    const v=parseInt(inputVal),idx=parseInt(idxVal);
    if(isNaN(v)){setMsg("Enter a value");return;}
    const i=isNaN(idx)?arr.length:Math.max(0,Math.min(idx,arr.length));
    if(arr.length>=cap){setMsg(`Array full (${cap}/${cap})`);return;}
    pushH();
    const st=[];
    st.push(mkArrStep(arr,`Array before inserting ${v} at index ${i}`,"Before"));
    // Show target index
    const hl1={};hl1[i]="#e8a838";
    st.push(mkArrStep(arr,`Target: index ${i}. Need to shift elements right.`,"Target",hl1));
    // Shift steps
    const na=[...arr];
    const pcs=[];
    for(let j=na.length;j>i;j--){
      na[j]=na[j-1];
      const hl={};hl[j]="#e8a838";hl[j-1]="#c4956a";
      pcs.push({label:`arr[${j}] ← arr[${j-1}]`});
      st.push(mkArrStep([...na],`Shifting arr[${j-1}] → arr[${j}]`,"Shift",hl,[{label:`arr[${j}] ← arr[${j-1}]`}]));
    }
    // Insert
    na[i]=v;
    const hlf={};hlf[i]=B.olive;
    st.push(mkArrStep([...na],`Inserted ${v} at index ${i}. Shifted ${arr.length-i} elements — O(${arr.length-i===0?'1':'n'}).`,"Done ✓",hlf,pcs.length?pcs:null));
    setArr(na);setSteps(st);setSI(0);setMsg(st[0].label);setIV("");setIdx("");
  };

  // ── DELETE at index ──
  const doDelete=()=>{
    const idx=parseInt(idxVal);
    if(isNaN(idx)||idx<0||idx>=arr.length){setMsg("Enter a valid index");return;}
    pushH();
    const st=[];
    st.push(mkArrStep(arr,`Array before deleting index ${idx} (value ${arr[idx]})`,"Before"));
    const hl0={};hl0[idx]=B.rust;
    st.push(mkArrStep(arr,`Removing arr[${idx}] = ${arr[idx]}`,"Remove",hl0));
    const na=[...arr];
    for(let j=idx;j<na.length-1;j++){
      na[j]=na[j+1];
      const hl={};hl[j]="#e8a838";hl[j+1]="#c4956a";
      st.push(mkArrStep([...na.slice(0,na.length-1).concat([na[na.length-1]])],`Shifting arr[${j+1}] → arr[${j}]`,"Shift",hl,[{label:`arr[${j}] ← arr[${j+1}]`}]));
    }
    na.pop();
    st.push(mkArrStep([...na],`Deleted index ${idx}. Shifted ${arr.length-1-idx} elements — O(${arr.length-1-idx===0?'1':'n'}).`,"Done ✓"));
    setArr(na);setSteps(st);setSI(0);setMsg(st[0].label);setIdx("");
  };

  // ── SEARCH ──
  const doSearch=()=>{
    const v=parseInt(inputVal);
    if(isNaN(v)){setMsg("Enter a value to search");return;}
    const st=[];
    st.push(mkArrStep(arr,`Searching for ${v}...`,"Search"));
    for(let j=0;j<arr.length;j++){
      const hl={};hl[j]="#e8a838";
      st.push(mkArrStep(arr,`Checking arr[${j}] = ${arr[j]}${arr[j]===v?" — Found!":""}`,"Check",hl));
      if(arr[j]===v){const hlf={};hlf[j]=B.olive;st.push(mkArrStep(arr,`Found ${v} at index ${j}. Checked ${j+1} cells — O(n).`,"Found ✓",hlf));setSteps(st);setSI(0);setMsg(st[0].label);setIV("");return;}
    }
    st.push(mkArrStep(arr,`${v} not found. Checked all ${arr.length} cells — O(n).`,"Not Found"));
    setSteps(st);setSI(0);setMsg(st[0].label);setIV("");
  };

  // ── ACCESS ──
  const doAccess=()=>{
    const idx=parseInt(idxVal);
    if(isNaN(idx)||idx<0||idx>=arr.length){setMsg("Enter a valid index");return;}
    const hl={};hl[idx]=B.olive;
    const st=[mkArrStep(arr,`Direct access: arr[${idx}] = ${arr[idx]} — O(1). No traversal needed.`,"O(1) ✓",hl)];
    setSteps(st);setSI(0);setMsg(st[0].label);setIdx("");
  };

  // ── BINARY SEARCH (requires sorted array) ──
  const doBinSearch=()=>{
    const v=parseInt(inputVal);
    if(isNaN(v)){setMsg("Enter a value to search");return;}
    const sorted=[...arr].sort((a,b)=>a-b);
    const wasUnsorted=JSON.stringify(sorted)!==JSON.stringify(arr);
    if(wasUnsorted){pushH();setArr(sorted);}
    const st=[];
    st.push(mkArrStep(sorted,`Binary search for ${v}. Array must be sorted: [${sorted.join(",")}]${wasUnsorted?" (auto-sorted!)":""}.`,"Start"));
    let lo=0,hi=sorted.length-1,found=false;
    while(lo<=hi){
      const mid=Math.floor((lo+hi)/2);
      const hl={};hl[mid]="#e8a838";for(let i=lo;i<=hi;i++)if(i!==mid)hl[i]=B.purpleLight;
      st.push(mkArrStep(sorted,`lo=${lo}, hi=${hi}, mid=${mid}. arr[${mid}] = ${sorted[mid]}.`,"Check mid",hl));
      if(sorted[mid]===v){const hlf={};hlf[mid]=B.olive;
        st.push(mkArrStep(sorted,`Found ${v} at index ${mid}! O(log n) — ${st.length-1} comparisons.`,"Found ✓",hlf));
        found=true;break;
      }else if(sorted[mid]<v){
        st.push(mkArrStep(sorted,`${sorted[mid]} < ${v} → search right half (lo=${mid+1}).`,"Go right",hl));
        lo=mid+1;
      }else{
        st.push(mkArrStep(sorted,`${sorted[mid]} > ${v} → search left half (hi=${mid-1}).`,"Go left",hl));
        hi=mid-1;
      }
    }
    if(!found)st.push(mkArrStep(sorted,`${v} not found. Searched entire range — O(log n).`,"Not Found"));
    setSteps(st);setSI(0);setMsg(st[0].label);setIV("");
  };

  const handleSubmit=()=>{activeTab==="insert"?doInsert():activeTab==="delete"?doDelete():activeTab==="search"?doSearch():activeTab==="bsearch"?doBinSearch():doAccess();};
  // uses useStepPlayer hook
  const clearAll=()=>{setArr([]);setSteps([]);setSI(-1);setMsg("");};



  const displayArr=stepIdx>=0&&steps[stepIdx]?steps[stepIdx].arr:arr;
  const displayHL=stepIdx>=0&&steps[stepIdx]?steps[stepIdx].highlight:{};
  const displayPC=stepIdx>=0&&steps[stepIdx]?steps[stepIdx].ptrChanges:null;
  const W=800,SH=300,cellW=60,cellH=56,gap=6;
  const startX=(W-cap*(cellW+gap))/2;

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:"#5883a8",padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"3px solid #406a88",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c8d4c0" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Array Lab</div><div style={{fontSize:12,color:"#c8d4c0"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:"#4a5a3f"}}/>
          <button onClick={doUndo} disabled={!history.length} className="sb-btn" style={{...hdrBtn(B.brownLight,B.brownDark),opacity:history.length?1:0.4}}>Undo</button>
          <button onClick={()=>{pushH();setArr([10,25,3,47,8,16,32,5]);setSteps([]);setSI(-1);setMsg("Loaded preset array");}} className="sb-btn" style={hdrBtn(B.brownLight,B.brownDark)}>Preset</button>
          <button onClick={()=>{pushH();clearAll();}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
          {[{l:"Size",v:`${displayArr.length}/${cap}`,bg:B.oliveLight,c:B.olive},{l:"Capacity",v:cap,bg:B.brownLight,c:B.brownDark},{l:"Operation",v:activeTab,bg:B.purpleLight,c:B.purple},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple}].map((s,i)=>
            <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 16px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:8,minWidth:90}}>
              <div><div style={{fontSize:20,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}
        </div>

        {/* INPUT */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{display:"flex",gap:0,marginBottom:12}}>
            {["insert","delete","search","bsearch","access"].map(t=>(<button key={t} onClick={()=>setAT(t)} className="sb-btn sb-tab" style={{padding:"7px 12px",fontSize:13,border:`2px solid ${t==="delete"?B.rust:t==="bsearch"?B.purple:B.olive}`,borderRadius:t==="insert"?"12px 0 0 12px":t==="access"?"0 12px 12px 0":"0",background:activeTab===t?(t==="delete"?B.rust:t==="bsearch"?B.purple:B.olive):nT.paper,color:activeTab===t?"#fff":B.ink,fontFamily:font}}>{t==="bsearch"?"Binary Search":t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
            {(activeTab==="insert"||activeTab==="search"||activeTab==="bsearch")&&<input type="number" className="sb-input" value={inputVal} onChange={e=>setIV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder={activeTab==="bsearch"?"Value (auto-sorts)...":"Value..."} style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink,minWidth:80}}/>}
            {(activeTab==="insert"||activeTab==="delete"||activeTab==="access")&&<input type="number" className="sb-input" value={idxVal} onChange={e=>setIdx(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="Index..." style={{width:90,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>}
            <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${activeTab==="delete"?B.rust:activeTab==="bsearch"?B.purple:B.olive}`,fontSize:16,background:activeTab==="delete"?B.rust:activeTab==="bsearch"?B.purple:B.olive,color:"#fff",fontFamily:font,whiteSpace:"nowrap"}}>Go</button>
          </div>
        </div>

        {/* MESSAGE */}
        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,display:"flex",alignItems:"center",gap:10,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}

        {/* POINTER CHANGES */}
        {displayPC?.length>0&&<div style={{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"}}>
          <div style={{fontSize:12,color:"#8a6d20",marginBottom:3}}>Pointer changes:</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{displayPC.map((p,i)=> <span key={i} style={{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"}}>{p.label}</span>)}</div></div>}

        {/* STEP CONTROLS */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3}}>
            {steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}>
              <div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?B.olive:i<stepIdx?B.brown:B.paperBorder,transition:"all 0.3s"}}/>
              {i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.olive,fontWeight:700,background:B.oliveLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.olive}44`}}>{steps[i].tag}</div>}
            </div>))}
          </div>
          <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.oliveLight,color:playing?B.brownDark:B.olive}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setSI(-1);setMsg("");}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG ARRAY CANVAS */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"hidden",position:"relative",backgroundImage:gP}}>
          <svg width="100%" height={SH} viewBox={`0 0 ${W} ${SH}`} style={{display:"block"}}>
            <defs>
              <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></linearGradient>
              <linearGradient id="ahg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></linearGradient>
              <linearGradient id="adg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={nT.danger[0]}/><stop offset="100%" stopColor={nT.danger[1]}/></linearGradient>
              <filter id="cs"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.1"/></filter>
            </defs>
            {/* Array cells */}
            {Array.from({length:cap}).map((_,i)=>{
              const x=startX+i*(cellW+gap),y=SH/2-cellH/2;
              const val=displayArr[i];
              const hlColor=displayHL[i];
              const filled=i<displayArr.length;
              const fill=hlColor||(filled?"url(#ag)":"none");
              const stroke=hlColor||(filled?nT.edge:B.paperBorder);
              return <g key={i} className="sb-cell" style={{transformOrigin:`${x+cellW/2}px ${y+cellH/2}px`}}>
                <rect x={x} y={y} width={cellW} height={cellH} rx={10} fill={fill} stroke={stroke} strokeWidth={filled?2.5:1.5} strokeDasharray={filled?"":"5 3"} filter={filled?"url(#cs)":"none"}/>
                {filled&&<text x={x+cellW/2} y={y+cellH/2+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={20} fontWeight={700} fontFamily={font}>{val}</text>}
                <text x={x+cellW/2} y={y+cellH+18} textAnchor="middle" fill={B.pencil} fontSize={14} fontWeight={600} fontFamily={font}>{i}</text>
              </g>;
            })}
            {displayArr.length===0&&<text x={W/2} y={SH/2} textAnchor="middle" fill={B.pencil} fontSize={20} fontFamily={font}>Empty array — insert values or load preset</text>}
          </svg>
        </div>

        {/* LEGEND */}
        <div style={{display:"flex",flexWrap:"wrap",gap:16,marginTop:14,justifyContent:"center"}}>
          {[{c:"url(#ag)",l:"Filled",bg:nT.normal[1]},{c:"#e8a838",l:"Comparing/Shifting"},{c:B.olive,l:"Inserted/Found"},{c:B.rust,l:"Deleting"}].map((x,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:16,color:B.pencil}}><div style={{width:20,height:16,borderRadius:4,background:x.bg||x.c,border:`2px solid ${x.bg||x.c}`}}/>{x.l}</div>)}
        </div>

        {/* REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>Array Operations Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Access by Index",s:"O(1)",d:"Jump directly to any index. No traversal needed.",c:B.olive,bg:B.oliveLight},{t:"Search by Value",s:"O(n)",d:"Must scan from start. Worst case checks every element.",c:B.brown,bg:B.brownLight},{t:"Insert at Index",s:"O(n)",d:"Shift all elements after index right. Append is O(1).",c:B.purple,bg:B.purpleLight},{t:"Delete at Index",s:"O(n)",d:"Shift all elements after index left to fill gap.",c:B.rust,bg:B.rustLight}].map((r,i)=>
              <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:16,fontWeight:700,color:B.ink}}>{r.t}</span><span style={{fontSize:15,fontWeight:700,color:r.c,background:r.bg,padding:"2px 10px",borderRadius:8,border:`2px solid ${r.c}44`}}>{r.s}</span></div>
                <p style={{margin:0,fontSize:14,color:B.pencil}}>{r.d}</p></div>)}
          </div>
        </div>

        {/* QUICK DEMOS */}
        <div style={{...ppr,marginTop:14,padding:"12px 16px",backgroundImage:gP}}>
          <div style={{fontSize:15,color:B.pencil,marginBottom:8}}>Quick demos:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[{l:"Insert at 0",d:"Worst shift",f:()=>{pushH();setArr([10,20,30,40,50]);setAT("insert");setIV("5");setIdx("0");setMsg("Click Go to insert 5 at index 0");}},
              {l:"Append",d:"O(1) best",f:()=>{pushH();setArr([10,20,30]);setAT("insert");setIV("40");setIdx("");setMsg("Click Go to append 40");}},
              {l:"Search 99",d:"Not found",f:()=>{pushH();setArr([10,25,3,47,8,16]);setAT("search");setIV("99");setMsg("Click Go to search for 99");}},
            ].map((s,i)=><button key={i} onClick={s.f} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:14,"--btn-accent":B.olive,"--btn-hover-bg":B.oliveLight}}><b>{s.l}</b> <span style={{color:B.pencil}}>{s.d}</span></button>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══════════════════════════════════════════════════════
// STACK SANDBOX
// ═══════════════════════════════════════════════════════

// ═══ STACK SANDBOX ══════════════════════════════════=
function StackLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [stack,setStack]=useState([]);
  const dd=useDropdowns();
  const maxSz=10;
  const [inputVal,setIV]=useState("");
  const [exprVal,setEV]=useState("");
  const [activeTab,setAT]=useState("push");
  const sp=useStepPlayer();
  const {steps,setSteps,stepIdx,msg,setMsg,playing,playRef,goToStep,next,prev,play,clearSteps}=sp;const setSI=sp.setSI;

  const ppr=pprStyle(nT);

  const mkS=(s,label,tag,hl={},topIdx=-1,pc=null)=>({stack:[...s],highlight:hl,label,tag:tag||"",topIdx,ptrChanges:pc});
  const pushH=()=>setHist(h=>[...h.slice(-19),[...stack]]);
  const doUndo=()=>{if(!history.length)return;setStack(history[history.length-1]);setHist(h=>h.slice(0,-1));setSteps([]);setSI(-1);setMsg("Undone!");};

  // ── PUSH ──
  const doPush=()=>{
    const v=parseInt(inputVal);if(isNaN(v)){setMsg("Enter a value");return;}
    if(stack.length>=maxSz){setMsg(`Stack overflow! (${maxSz}/${maxSz})`);return;}
    pushH();const st=[];
    st.push(mkS(stack,`Stack before push(${v})`,"Before",{},stack.length-1));
    const ns=[...stack,v];const hl={};hl[ns.length-1]="#e8a838";
    st.push(mkS(ns,`${v} placed on top of stack.`,"Push",hl,ns.length-1,[{label:`stack[${ns.length-1}] ← ${v}`}]));
    const hlf={};hlf[ns.length-1]=B.olive;
    st.push(mkS(ns,`Pushed ${v}. Top is now index ${ns.length-1}. Size: ${ns.length}. O(1).`,"Done ✓",hlf,ns.length-1));
    setStack(ns);setSteps(st);setSI(0);setMsg(st[0].label);setIV("");
  };

  // ── POP ──
  const doPop=()=>{
    if(!stack.length){setMsg("Stack underflow! Empty stack.");return;}
    pushH();const st=[];
    st.push(mkS(stack,`Stack before pop()`,"Before",{},stack.length-1));
    const hl={};hl[stack.length-1]=B.rust;
    st.push(mkS(stack,`Removing top element: ${stack[stack.length-1]}`,"Pop",hl,stack.length-1));
    const ns=stack.slice(0,-1);
    st.push(mkS(ns,`Popped ${stack[stack.length-1]}. ${ns.length?`Top is now ${ns[ns.length-1]} at index ${ns.length-1}`:"Stack is empty"}. O(1).`,"Done ✓",{},ns.length-1));
    setStack(ns);setSteps(st);setSI(0);setMsg(st[0].label);
  };

  // ── PEEK ──
  const doPeek=()=>{
    if(!stack.length){setMsg("Stack is empty — nothing to peek.");return;}
    const hl={};hl[stack.length-1]=B.olive;
    setSteps([mkS(stack,`Peek: top element is ${stack[stack.length-1]} at index ${stack.length-1}. Stack unchanged. O(1).`,"Peek ✓",hl,stack.length-1)]);
    setSI(0);setMsg(`Peek: top = ${stack[stack.length-1]}`);
  };

  // ── BRACKET CHECK ──
  const doBrackets=()=>{
    const expr=exprVal||"({[()]})";
    const st=[];const stk=[];const open="({[",close=")}]";
    st.push({stack:[],expr,cursor:-1,label:`Checking: "${expr}"`,"tag":"Start",status:"checking",opStack:null,numStack:null});
    for(let i=0;i<expr.length;i++){
      const c=expr[i];
      if(open.includes(c)){
        stk.push(c);
        st.push({stack:[...stk],expr,cursor:i,label:`'${c}' is opening — push to stack. Stack: [${stk.join(",")}]`,tag:"Push",status:"checking"});
      }else if(close.includes(c)){
        const expected=open[close.indexOf(c)];
        if(!stk.length||stk[stk.length-1]!==expected){
          st.push({stack:[...stk],expr,cursor:i,label:`'${c}' — mismatch! ${stk.length?`Expected '${open[close.indexOf(stk[stk.length-1])]}'`:"Stack empty"}. NOT balanced.`,tag:"Mismatch!",status:"error"});
          setSteps(st);setSI(0);setMsg(st[0].label);return;
        }
        stk.pop();
        st.push({stack:[...stk],expr,cursor:i,label:`'${c}' matches '${expected}' — pop. Stack: [${stk.join(",")||"empty"}]`,tag:"Match",status:"checking"});
      }
    }
    if(stk.length)st.push({stack:[...stk],expr,cursor:expr.length,label:`Unmatched opening brackets remain: [${stk.join(",")}]. NOT balanced.`,tag:"Error",status:"error"});
    else st.push({stack:[],expr,cursor:expr.length,label:`All brackets matched! Expression is balanced. ✓`,tag:"Balanced ✓",status:"success"});
    setSteps(st);setSI(0);setMsg(st[0].label);
  };

  // ── EXPRESSION EVALUATION (infix with two stacks) ──
  const doExprEval=()=>{
    const expr=exprVal||"3 + 4 * 2 - 1";
    const tokens=expr.replace(/([+\-*/()])/g,' $1 ').trim().split(/\s+/).filter(t=>t);
    const prec={'+':1,'-':1,'*':2,'/':2};
    const ops=[],nums=[];const st=[];
    const mkES=(label,tag,cursor=-1)=>({stack:[],expr,cursor,label,tag,status:"eval",opStack:[...ops],numStack:[...nums]});
    st.push(mkES(`Evaluating: "${expr}". Using two stacks: operands and operators.`,"Start"));
    const applyOp=()=>{
      if(nums.length<2||!ops.length)return;
      const b=nums.pop(),a=nums.pop(),op=ops.pop();
      const r=op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'?Math.floor(a/b):0;
      nums.push(r);
      st.push(mkES(`Apply: ${a} ${op} ${b} = ${r}. Push ${r} to operands.`,`${a}${op}${b}=${r}`));
    };
    let tokIdx=0;
    for(const tok of tokens){
      if(!isNaN(tok)){
        nums.push(parseInt(tok));
        st.push(mkES(`Token "${tok}" is a number — push to operand stack. Operands: [${nums.join(",")}]`,"Num",tokIdx));
      }else if(tok==='('){
        ops.push(tok);
        st.push(mkES(`Token "(" — push to operator stack. Operators: [${ops.join(",")}]`,"(",tokIdx));
      }else if(tok===')'){
        st.push(mkES(`Token ")" — apply operators until "(" found.`,")",tokIdx));
        while(ops.length&&ops[ops.length-1]!=='(')applyOp();
        if(ops.length)ops.pop(); // remove '('
        st.push(mkES(`Closing paren handled. Operators: [${ops.join(",")||"empty"}]`,"Pop (",tokIdx));
      }else if(prec[tok]){
        while(ops.length&&prec[ops[ops.length-1]]>=prec[tok])applyOp();
        ops.push(tok);
        st.push(mkES(`Token "${tok}" (precedence ${prec[tok]}) — push to operators. Operators: [${ops.join(",")}]`,"Op",tokIdx));
      }
      tokIdx++;
    }
    while(ops.length)applyOp();
    const result=nums.length?nums[0]:"error";
    st.push({stack:[],expr,cursor:tokens.length,label:`Result: ${result} ✓. All operators applied, operand stack has final answer.`,tag:`= ${result}`,status:"success",opStack:[],numStack:[result]});
    setSteps(st);setSI(0);setMsg(st[0].label);
  };

  const handleSubmit=()=>{activeTab==="push"?doPush():activeTab==="pop"?doPop():activeTab==="peek"?doPeek():activeTab==="brackets"?doBrackets():doExprEval();};
  // uses useStepPlayer hook
  const clearAll=()=>{setStack([]);setSteps([]);setSI(-1);setMsg("");};


  // Display state
  const isBracketMode=activeTab==="brackets";
  const isExprMode=activeTab==="expr";
  const curStep=stepIdx>=0&&steps[stepIdx]?steps[stepIdx]:null;
  const displayStack=curStep?(curStep.stack||[]):stack;
  const displayHL=curStep&&curStep.highlight?curStep.highlight:{};
  const displayPC=curStep?curStep.ptrChanges:null;
  const topIdx=curStep&&curStep.topIdx!=null?curStep.topIdx:displayStack.length-1;
  const W=800,SH=420,cellW=56,cellH=48;
  // Vertical stack: bottom-up
  const baseY=SH-50;
  // Array view on right side
  const arrX=500,arrCellW=42,arrCellH=36;

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:"#8b6d4f",padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"3px solid #6a5038",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c8d4c0" strokeWidth="2" strokeLinecap="round"><path d="M4 20h16"/><rect x="6" y="4" width="12" height="16" rx="2" fill="none"/><path d="M10 10h4"/><path d="M10 14h4"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Stack Lab</div><div style={{fontSize:12,color:"#c8d4c0"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:"#4a5a3f"}}/>
          <button onClick={doUndo} disabled={!history.length} className="sb-btn" style={{...hdrBtn(B.brownLight,B.brownDark),opacity:history.length?1:0.4}}>Undo</button>
          <button onClick={()=>{pushH();setStack([10,25,3,47,8]);setSteps([]);setSI(-1);setMsg("Loaded preset stack");}} className="sb-btn" style={hdrBtn(B.brownLight,B.brownDark)}>Preset</button>
          <button onClick={()=>{pushH();clearAll();}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
          {[{l:"Size",v:displayStack.length,bg:B.oliveLight,c:B.olive},{l:"Top",v:displayStack.length?displayStack[displayStack.length-1]:"—",bg:B.brownLight,c:B.brownDark},{l:"Empty?",v:displayStack.length===0?"Yes":"No",bg:displayStack.length===0?B.rustLight:B.oliveLight,c:displayStack.length===0?B.rust:B.olive},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple}].map((s,i)=>
            <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 16px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:8,minWidth:80}}>
              <div><div style={{fontSize:20,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}
        </div>

        {/* INPUT */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{display:"flex",gap:0,marginBottom:12}}>
            {["push","pop","peek","brackets","expr"].map(t=>(<button key={t} onClick={()=>setAT(t)} className="sb-btn sb-tab" style={{padding:"7px 14px",fontSize:13,border:`2px solid ${t==="pop"?B.rust:t==="brackets"||t==="expr"?B.purple:B.olive}`,borderRadius:t==="push"?"12px 0 0 12px":t==="expr"?"0 12px 12px 0":"0",background:activeTab===t?(t==="pop"?B.rust:t==="brackets"||t==="expr"?B.purple:B.olive):nT.paper,color:activeTab===t?"#fff":B.ink,fontFamily:font}}>{t==="brackets"?"Brackets":t==="expr"?"Expr Eval":t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
          </div>
          {activeTab==="brackets"||activeTab==="expr"?(
            <div>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <input type="text" className="sb-input" value={exprVal} onChange={e=>setEV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder={activeTab==="brackets"?'e.g. ({[()]})':'e.g. 3 + 4 * 2 - 1'} style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>
                <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${B.purple}`,fontSize:16,background:B.purple,color:"#fff",fontFamily:font,whiteSpace:"nowrap"}}>{activeTab==="brackets"?"Check":"Evaluate"}</button>
              </div>
              <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
                {activeTab==="brackets"?
                  ["({[()]})","((())","({[}])","[{()}]()","((()"].map((s,i)=><button key={i} onClick={()=>setEV(s)} className="sb-btn sb-btn-ghost" style={{padding:"4px 10px",borderRadius:8,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:14,"--btn-accent":B.purple,"--btn-hover-bg":B.purpleLight}}>{s}</button>)
                :
                  ["3 + 4 * 2 - 1","( 1 + 2 ) * 3","10 - 2 * 3 + 4","( 8 + 2 ) * ( 3 - 1 )","5 * ( 4 + 3 ) / 2"].map((s,i)=><button key={i} onClick={()=>setEV(s)} className="sb-btn sb-btn-ghost" style={{padding:"4px 10px",borderRadius:8,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:13,"--btn-accent":B.purple,"--btn-hover-bg":B.purpleLight}}>{s}</button>)
                }
              </div>
            </div>
          ):(
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              {activeTab==="push"&&<input type="number" className="sb-input" value={inputVal} onChange={e=>setIV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="Value..." style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>}
              <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${activeTab==="pop"?B.rust:B.olive}`,fontSize:16,background:activeTab==="pop"?B.rust:B.olive,color:"#fff",fontFamily:font,whiteSpace:"nowrap"}}>{activeTab==="push"?"Push":activeTab==="pop"?"Pop":"Peek"}</button>
            </div>
          )}
        </div>

        {/* MESSAGE */}
        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,display:"flex",alignItems:"center",gap:10,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}

        {/* POINTER CHANGES */}
        {displayPC?.length>0&&<div style={{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"}}>
          <div style={{fontSize:12,color:"#8a6d20",marginBottom:3}}>Pointer changes:</div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{displayPC.map((p,i)=> <span key={i} style={{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"}}>{p.label}</span>)}</div></div>}

        {/* STEP CONTROLS */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3}}>
            {steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}>
              <div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?B.olive:i<stepIdx?B.brown:B.paperBorder,transition:"all 0.3s"}}/>
              {i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.olive,fontWeight:700,background:B.oliveLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.olive}44`}}>{steps[i].tag}</div>}
            </div>))}
          </div>
          <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.oliveLight,color:playing?B.brownDark:B.olive}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setSI(-1);setMsg("");}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG CANVAS — DUAL VIEW: vertical stack + array */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"hidden",position:"relative",backgroundImage:gP}}>
          <svg width="100%" height={SH} viewBox={`0 0 ${W} ${SH}`} style={{display:"block"}}>
            <defs>
              <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></linearGradient>
              <linearGradient id="shg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></linearGradient>
              <linearGradient id="sdg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={nT.danger[0]}/><stop offset="100%" stopColor={nT.danger[1]}/></linearGradient>
              <filter id="sf"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.1"/></filter>
            </defs>

            {/* ── VERTICAL STACK (left side) ── */}
            <text x={160} y={24} textAnchor="middle" fill={B.ink} fontSize={18} fontWeight={700} fontFamily={font}>Stack (LIFO)</text>
            {/* Base plate */}
            <rect x={100} y={baseY} width={120} height={6} rx={3} fill={B.paperBorder}/>
            {/* Stack elements */}
            {displayStack.map((v,i)=>{
              const y=baseY-((i+1)*(cellH+4));
              const hlColor=displayHL[i];
              const isTop=i===topIdx;
              const fill=hlColor||(hlColor===B.rust?"url(#sdg)":"url(#sg)");
              return <g key={i} className="sb-cell">
                <rect x={105} y={y} width={110} height={cellH} rx={10} fill={fill} stroke={isTop?"#e8a838":nT.edge} strokeWidth={isTop?3:2} filter="url(#sf)"/>
                <text x={160} y={y+cellH/2+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={20} fontWeight={700} fontFamily={font}>{v}</text>
              </g>;
            })}
            {/* Top pointer */}
            {displayStack.length>0&&<g>
              <path d={`M 72 ${baseY-((topIdx+1)*(cellH+4))+cellH/2} L 100 ${baseY-((topIdx+1)*(cellH+4))+cellH/2}`} stroke="#e8a838" strokeWidth={2.5} markerEnd="url(#arrowM)"/>
              <text x={68} y={baseY-((topIdx+1)*(cellH+4))+cellH/2+1} textAnchor="end" fill="#e8a838" fontSize={15} fontWeight={700} fontFamily={font}>top →</text>
            </g>}
            {displayStack.length===0&&<text x={160} y={baseY-40} textAnchor="middle" fill={B.pencil} fontSize={16} fontFamily={font}>Empty stack</text>}

            {/* ── ARRAY VIEW (right side) ── */}
            <text x={560} y={24} textAnchor="middle" fill={B.ink} fontSize={18} fontWeight={700} fontFamily={font}>Array View</text>
            <text x={560} y={42} textAnchor="middle" fill={B.pencil} fontSize={13} fontFamily={font}>top index = {displayStack.length?displayStack.length-1:"—"}</text>
            {Array.from({length:maxSz}).map((_,i)=>{
              const x=arrX+(i%5)*(arrCellW+4);const y=60+Math.floor(i/5)*(arrCellH+20);
              const filled=i<displayStack.length;const hlColor=displayHL[i];
              return <g key={i} className="sb-cell">
                <rect x={x} y={y} width={arrCellW} height={arrCellH} rx={6} fill={hlColor||(filled?"url(#sg)":"none")} stroke={filled?nT.edge:B.paperBorder} strokeWidth={filled?2:1.5} strokeDasharray={filled?"":"4 3"} filter={filled?"url(#sf)":"none"}/>
                {filled&&<text x={x+arrCellW/2} y={y+arrCellH/2+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={15} fontWeight={700} fontFamily={font}>{displayStack[i]}</text>}
                <text x={x+arrCellW/2} y={y+arrCellH+14} textAnchor="middle" fill={B.pencil} fontSize={12} fontFamily={font}>{i}</text>
              </g>;
            })}

            {/* ── BRACKET CHECK VIEW ── */}
            {isBracketMode&&curStep&&curStep.expr&&<g>
              <text x={400} y={SH-100} textAnchor="middle" fill={B.ink} fontSize={16} fontWeight={700} fontFamily={font}>Expression:</text>
              {curStep.expr.split("").map((c,i)=>{
                const x=400-curStep.expr.length*10+i*20;const y2=SH-70;
                const isCur=i===curStep.cursor;
                return <g key={i} className="sb-cell">
                  <rect x={x-8} y={y2-14} width={16} height={22} rx={4} fill={isCur?(curStep.status==="error"?B.rustLight:"#e8a83833"):"transparent"} stroke={isCur?(curStep.status==="error"?B.rust:"#e8a838"):"transparent"} strokeWidth={1.5}/>
                  <text x={x} y={y2} textAnchor="middle" fill={isCur?(curStep.status==="error"?B.rust:"#e8a838"):B.ink} fontSize={18} fontWeight={isCur?700:400} fontFamily={font}>{c}</text>
                </g>;
              })}
              <text x={400} y={SH-38} textAnchor="middle" fill={B.pencil} fontSize={14} fontFamily={font}>Stack: [{curStep.stack.join(", ")||"empty"}]</text>
            </g>}

            {/* ── EXPRESSION EVAL VIEW (two stacks) ── */}
            {isExprMode&&curStep&&curStep.opStack!=null&&<g>
              <text x={400} y={SH-140} textAnchor="middle" fill={B.ink} fontSize={16} fontWeight={700} fontFamily={font}>Expression: {curStep.expr}</text>
              {/* Operand stack (left) */}
              <text x={200} y={SH-115} textAnchor="middle" fill={B.olive} fontSize={14} fontWeight={700} fontFamily={font}>Operand Stack</text>
              {curStep.numStack.map((v,i)=>{
                const y=SH-55-i*32;
                return <g key={`n${i}`} className="sb-cell"><rect x={155} y={y-14} width={90} height={28} rx={8} fill="url(#sg)" stroke={nT.paper} strokeWidth={2}/><text x={200} y={y+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={16} fontWeight={700} fontFamily={font}>{v}</text></g>;
              })}
              {curStep.numStack.length===0&&<text x={200} y={SH-55} textAnchor="middle" fill={B.paperBorder} fontSize={14} fontFamily={font}>empty</text>}
              {/* Operator stack (right) */}
              <text x={600} y={SH-115} textAnchor="middle" fill={B.purple} fontSize={14} fontWeight={700} fontFamily={font}>Operator Stack</text>
              {curStep.opStack.map((v,i)=>{
                const y=SH-55-i*32;
                return <g key={`o${i}`} className="sb-cell"><rect x={555} y={y-14} width={90} height={28} rx={8} fill={B.purple} stroke={nT.paper} strokeWidth={2}/><text x={600} y={y+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={18} fontWeight={700} fontFamily={font}>{v}</text></g>;
              })}
              {curStep.opStack.length===0&&<text x={600} y={SH-55} textAnchor="middle" fill={B.paperBorder} fontSize={14} fontFamily={font}>empty</text>}
              {/* Result highlight */}
              {curStep.status==="success"&&<g><rect x={340} y={SH-60} width={120} height={36} rx={12} fill={B.oliveLight} stroke={B.olive} strokeWidth={2}/><text x={400} y={SH-40} textAnchor="middle" fill={B.olive} fontSize={20} fontWeight={700} fontFamily={font}>= {curStep.numStack[0]}</text></g>}
            </g>}
          </svg>
        </div>

        {/* LEGEND */}
        <div style={{display:"flex",flexWrap:"wrap",gap:16,marginTop:14,justifyContent:"center"}}>
          {[{c:nT.normal[1],l:"Stack element"},{c:"#e8a838",l:"Top / Active"},{c:B.olive,l:"Pushed / Peeked"},{c:B.rust,l:"Popping"}].map((x,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:16,color:B.pencil}}><div style={{width:20,height:16,borderRadius:4,background:x.c,border:`2px solid ${x.c}`}}/>{x.l}</div>)}
        </div>

        {/* REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>Stack Operations Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Push",s:"O(1)",d:"Add element to top. No shifting needed.",c:B.olive,bg:B.oliveLight},{t:"Pop",s:"O(1)",d:"Remove and return top element. LIFO order.",c:B.rust,bg:B.rustLight},{t:"Peek",s:"O(1)",d:"View top element without removing it.",c:B.brown,bg:B.brownLight},{t:"isEmpty",s:"O(1)",d:"Check if stack has zero elements.",c:B.purple,bg:B.purpleLight}].map((r,i)=>
              <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:16,fontWeight:700,color:B.ink}}>{r.t}</span><span style={{fontSize:15,fontWeight:700,color:r.c,background:r.bg,padding:"2px 10px",borderRadius:8,border:`2px solid ${r.c}44`}}>{r.s}</span></div>
                <p style={{margin:0,fontSize:14,color:B.pencil}}>{r.d}</p></div>)}
          </div>
        </div>

        {/* QUICK DEMOS */}
        <div style={{...ppr,marginTop:14,padding:"12px 16px",backgroundImage:gP}}>
          <div style={{fontSize:15,color:B.pencil,marginBottom:8}}>Quick demos:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[{l:"Push 1-5",f:()=>{pushH();setStack([1,2,3,4,5]);setMsg("Stack loaded: 1,2,3,4,5 (5 on top)");}},
              {l:"Pop 3x",f:()=>{if(stack.length<3){setMsg("Need 3+ elements");return;}pushH();setStack(stack.slice(0,-3));setMsg(`Popped 3: ${stack.slice(-3).reverse().join(", ")}`);}},
              {l:"Check (())",f:()=>{setAT("brackets");setEV("(())");setMsg("Click Check to verify brackets");}},
              {l:"Check ({[}])",f:()=>{setAT("brackets");setEV("({[}])");setMsg("Click Check — this one fails!");}},
              {l:"Eval 3+4*2-1",f:()=>{setAT("expr");setEV("3 + 4 * 2 - 1");setMsg("Click Evaluate to step through");}},
              {l:"Eval (1+2)*3",f:()=>{setAT("expr");setEV("( 1 + 2 ) * 3");setMsg("Click Evaluate — parentheses override precedence");}},
            ].map((s,i)=><button key={i} onClick={s.f} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:13,"--btn-accent":B.olive,"--btn-hover-bg":B.oliveLight}}><b>{s.l}</b></button>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══════════════════════════════════════════════════════
// QUEUE SANDBOX
// ═══════════════════════════════════════════════════════

// ═══ QUEUE SANDBOX ══════════════════════════════════=
function QueueLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [queue,setQueue]=useState([]);
  const dd=useDropdowns();
  const [cap]=useState(8);
  const [front,setFront]=useState(0);
  const [isCircular,setCirc]=useState(false);
  const [inputVal,setIV]=useState("");
  const [activeTab,setAT]=useState("enqueue");
  const sp=useStepPlayer();
  const {steps,setSteps,stepIdx,msg,setMsg,playing,playRef,goToStep,next,prev,play,clearSteps}=sp;const setSI=sp.setSI;

  const ppr=pprStyle(nT);

  // For circular queue, we store in a fixed-size array with front/rear indices
  // For linear queue, we use a simple array
  const rear=isCircular?(front+queue.length)%cap:queue.length-1;
  const size=queue.length;

  const mkQ=(q,f,label,tag,hl={},pc=null)=>({queue:[...q],front:f,highlight:hl,label,tag:tag||"",ptrChanges:pc});
  const pushH=()=>setHist(h=>[...h.slice(-19),{q:[...queue],f:front}]);
  const doUndo=()=>{if(!history.length)return;const p=history[history.length-1];setQueue(p.q);setFront(p.f);setHist(h=>h.slice(0,-1));setSteps([]);setSI(-1);setMsg("Undone!");};

  // ── ENQUEUE ──
  const doEnqueue=()=>{
    const v=parseInt(inputVal);if(isNaN(v)){setMsg("Enter a value");return;}
    if(size>=cap){setMsg(`Queue full! (${cap}/${cap})`);return;}
    pushH();const st=[];
    st.push(mkQ(queue,front,`Queue before enqueue(${v})`,"Before"));
    const nq=[...queue,v];const rearIdx=isCircular?(front+nq.length-1)%cap:nq.length-1;
    const hl={};hl[rearIdx]="#e8a838";
    st.push(mkQ(nq,front,`${v} added at rear (index ${rearIdx}).${isCircular?` rear = (front + size) % ${cap} = ${rearIdx}`:""}`,isCircular?"Wrap":"Enqueue",hl,[{label:`queue[${rearIdx}] ← ${v}`}]));
    const hlf={};hlf[rearIdx]=B.olive;
    st.push(mkQ(nq,front,`Enqueued ${v}. Size: ${nq.length}. Front=${front}, Rear=${rearIdx}. O(1).`,"Done ✓",hlf));
    setQueue(nq);setSteps(st);setSI(0);setMsg(st[0].label);setIV("");
  };

  // ── DEQUEUE ──
  const doDequeue=()=>{
    if(!size){setMsg("Queue underflow! Empty queue.");return;}
    pushH();const st=[];
    const fIdx=isCircular?front:0;
    const hl0={};hl0[fIdx]=B.rust;
    st.push(mkQ(queue,front,`Dequeuing front element: ${queue[0]} at index ${fIdx}`,"Dequeue",hl0));
    const nq=queue.slice(1);
    const nf=isCircular?(front+1)%cap:0;
    st.push(mkQ(nq,nf,`Dequeued ${queue[0]}. ${nq.length?`Front is now ${nq[0]} at index ${nf}`:"Queue is empty"}. O(1).`,"Done ✓"));
    setQueue(nq);setFront(nf);setSteps(st);setSI(0);setMsg(st[0].label);
  };

  // ── PEEK ──
  const doPeek=()=>{
    if(!size){setMsg("Queue is empty.");return;}
    const fIdx=isCircular?front:0;
    const hl={};hl[fIdx]=B.olive;
    setSteps([mkQ(queue,front,`Peek: front element is ${queue[0]} at index ${fIdx}. Queue unchanged. O(1).`,"Peek ✓",hl)]);
    setSI(0);setMsg(`Peek: front = ${queue[0]}`);
  };

  const handleSubmit=()=>{activeTab==="enqueue"?doEnqueue():activeTab==="dequeue"?doDequeue():doPeek();};
  // uses useStepPlayer hook
  const clearAll=()=>{setQueue([]);setFront(0);setSteps([]);setSI(-1);setMsg("");};


  const curStep=stepIdx>=0&&steps[stepIdx]?steps[stepIdx]:null;
  const dQ=curStep?curStep.queue:queue;
  const dF=curStep?curStep.front:front;
  const dHL=curStep?curStep.highlight:{};
  const dPC=curStep?curStep.ptrChanges:null;
  const dRear=isCircular?(dF+dQ.length-1+cap)%cap:dQ.length-1;
  const W=800,SH=360,cellW=70,cellH=52,gap=6;

  // Circular layout: arrange cells in a circle
  const circCX=400,circCY=180,circR=130;

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:B.brown,padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:`3px solid ${B.brownDark}`,flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f5e8d8" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14"/><path d="M16 8l4 4-4 4"/><path d="M8 8L4 12l4 4"/><rect x="2" y="6" width="20" height="12" rx="3" fill="none"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Queue Lab</div><div style={{fontSize:12,color:"#f5e8d8"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:B.brownDark}}/>
          <button onClick={doUndo} disabled={!history.length} className="sb-btn" style={{...hdrBtn(B.brownLight,B.brownDark),opacity:history.length?1:0.4}}>Undo</button>
          <button onClick={()=>{pushH();setQueue([10,25,3,47,8]);setFront(0);setSteps([]);setSI(-1);setMsg("Loaded preset queue");}} className="sb-btn" style={hdrBtn(B.brownLight,B.brownDark)}>Preset</button>
          <button onClick={()=>{pushH();clearAll();}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
          {[{l:"Size",v:`${dQ.length}/${cap}`,bg:B.brownLight,c:B.brownDark},{l:"Front",v:dQ.length?dQ[0]:"—",bg:B.oliveLight,c:B.olive},{l:"Rear",v:dQ.length?dQ[dQ.length-1]:"—",bg:B.oliveLight,c:B.olive},{l:"Mode",v:isCircular?"Circular":"Linear",bg:B.purpleLight,c:B.purple},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple}].map((s,i)=>
            <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 14px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:8,minWidth:70}}>
              <div><div style={{fontSize:18,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}
        </div>

        {/* INPUT */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{display:"flex",gap:0,marginBottom:12,alignItems:"center"}}>
            {["enqueue","dequeue","peek"].map(t=>(<button key={t} onClick={()=>setAT(t)} className="sb-btn sb-tab" style={{padding:"7px 16px",fontSize:14,border:`2px solid ${t==="dequeue"?B.rust:B.brown}`,borderRadius:t==="enqueue"?"12px 0 0 12px":t==="peek"?"0 12px 12px 0":"0",background:activeTab===t?(t==="dequeue"?B.rust:B.brown):nT.paper,color:activeTab===t?"#fff":B.ink,fontFamily:font}}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
            <div style={{marginLeft:16,display:"flex",alignItems:"center",gap:6}}>
              <button onClick={()=>{pushH();setCirc(!isCircular);setMsg(isCircular?"Switched to Linear Queue":"Switched to Circular Queue");}} className="sb-btn" style={{padding:"7px 14px",borderRadius:12,border:`2px solid ${B.purple}`,background:isCircular?B.purple:nT.paper,color:isCircular?"#fff":B.purple,fontSize:14,fontFamily:font}}>{isCircular?"Circular":"Linear"}</button>
            </div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {activeTab==="enqueue"&&<input type="number" className="sb-input" value={inputVal} onChange={e=>setIV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="Value..." style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>}
            <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${activeTab==="dequeue"?B.rust:B.brown}`,fontSize:16,background:activeTab==="dequeue"?B.rust:B.brown,color:"#fff",fontFamily:font,whiteSpace:"nowrap"}}>{activeTab==="enqueue"?"Enqueue":activeTab==="dequeue"?"Dequeue":"Peek"}</button>
          </div>
        </div>

        {/* MESSAGE */}
        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,display:"flex",alignItems:"center",gap:10,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}
        {dPC?.length>0&&<div style={{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"}}><div style={{fontSize:12,color:"#8a6d20",marginBottom:3}}>Pointer changes:</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{dPC.map((p,i)=> <span key={i} style={{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"}}>{p.label}</span>)}</div></div>}

        {/* STEP CONTROLS */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3}}>{steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}><div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?B.brown:i<stepIdx?B.olive:B.paperBorder,transition:"all 0.3s"}}/>{i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.brown,fontWeight:700,background:B.brownLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.brown}44`}}>{steps[i].tag}</div>}</div>))}</div>
          <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.brownLight,color:playing?B.brownDark:B.brown}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setSI(-1);setMsg("");}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG CANVAS */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"hidden",position:"relative",backgroundImage:gP}}>
          <svg width="100%" height={SH} viewBox={`0 0 ${W} ${SH}`} style={{display:"block"}}>
            <defs>
              <linearGradient id="qg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></linearGradient>
              <linearGradient id="qhg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></linearGradient>
              <linearGradient id="qdg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={nT.danger[0]}/><stop offset="100%" stopColor={nT.danger[1]}/></linearGradient>
              <filter id="qf"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.1"/></filter>
            </defs>

            {isCircular ? <>
              {/* ── CIRCULAR QUEUE VIEW ── */}
              <text x={circCX} y={22} textAnchor="middle" fill={B.ink} fontSize={18} fontWeight={700} fontFamily={font}>Circular Queue (FIFO)</text>
              <text x={circCX} y={40} textAnchor="middle" fill={B.pencil} fontSize={13} fontFamily={font}>rear = (front + size) % {cap}</text>
              {Array.from({length:cap}).map((_,i)=>{
                const angle=(2*Math.PI/cap)*i - Math.PI/2;
                const cx=circCX+circR*Math.cos(angle);
                const cy=circCY+circR*Math.sin(angle)+20;
                // Which position in the queue is this slot?
                const qIdx=(i-dF+cap)%cap;
                const filled=qIdx<dQ.length;
                const val=filled?dQ[qIdx]:null;
                const hlColor=dHL[i];
                const isFront=filled&&qIdx===0;
                const isRear=filled&&qIdx===dQ.length-1;
                return <g key={i} className="sb-cell">
                  <rect x={cx-28} y={cy-24} width={56} height={48} rx={10} fill={hlColor||(filled?"url(#qg)":"none")} stroke={isFront?"#e8a838":isRear?B.olive:filled?nT.edge:B.paperBorder} strokeWidth={isFront||isRear?3:filled?2:1.5} strokeDasharray={filled?"":"4 3"} filter={filled?"url(#qf)":"none"}/>
                  {filled&&<text x={cx} y={cy+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={18} fontWeight={700} fontFamily={font}>{val}</text>}
                  <text x={cx} y={cy+32} textAnchor="middle" fill={B.pencil} fontSize={12} fontFamily={font}>{i}</text>
                  {isFront&&<text x={cx} y={cy-30} textAnchor="middle" fill="#e8a838" fontSize={13} fontWeight={700} fontFamily={font}>front</text>}
                  {isRear&&<text x={cx} y={cy-30} textAnchor="middle" fill={B.olive} fontSize={13} fontWeight={700} fontFamily={font}>rear</text>}
                </g>;
              })}
              {dQ.length===0&&<text x={circCX} y={circCY+20} textAnchor="middle" fill={B.pencil} fontSize={16} fontFamily={font}>Empty queue</text>}
            </> : <>
              {/* ── LINEAR QUEUE VIEW ── */}
              <text x={W/2} y={30} textAnchor="middle" fill={B.ink} fontSize={18} fontWeight={700} fontFamily={font}>Queue (FIFO)</text>
              {/* Pipe walls */}
              <rect x={50} y={SH/2-cellH/2-10} width={W-100} height={cellH+20} rx={14} fill="none" stroke={B.paperBorder} strokeWidth={2} strokeDasharray="6 4"/>
              {/* Direction arrows */}
              <text x={30} y={SH/2+4} textAnchor="middle" fill={B.olive} fontSize={22} fontFamily={font}>{"←"}</text>
              <text x={22} y={SH/2+20} textAnchor="middle" fill={B.pencil} fontSize={11} fontFamily={font}>out</text>
              <text x={W-30} y={SH/2+4} textAnchor="middle" fill={B.brown} fontSize={22} fontFamily={font}>{"→"}</text>
              <text x={W-22} y={SH/2+20} textAnchor="middle" fill={B.pencil} fontSize={11} fontFamily={font}>in</text>
              {/* Queue elements */}
              {Array.from({length:cap}).map((_,i)=>{
                const x=70+i*(cellW+gap);const y=SH/2-cellH/2;
                const filled=i<dQ.length;const val=dQ[i];
                const hlColor=dHL[i];
                const isFront=filled&&i===0;const isRear=filled&&i===dQ.length-1;
                return <g key={i} className="sb-cell">
                  <rect x={x} y={y} width={cellW} height={cellH} rx={10} fill={hlColor||(filled?"url(#qg)":"none")} stroke={isFront?"#e8a838":isRear?B.olive:filled?nT.edge:B.paperBorder} strokeWidth={isFront||isRear?3:filled?2:1.5} strokeDasharray={filled?"":"4 3"} filter={filled?"url(#qf)":"none"}/>
                  {filled&&<text x={x+cellW/2} y={y+cellH/2+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={20} fontWeight={700} fontFamily={font}>{val}</text>}
                  <text x={x+cellW/2} y={y+cellH+16} textAnchor="middle" fill={B.pencil} fontSize={14} fontWeight={600} fontFamily={font}>{i}</text>
                  {isFront&&<text x={x+cellW/2} y={y-10} textAnchor="middle" fill="#e8a838" fontSize={14} fontWeight={700} fontFamily={font}>front</text>}
                  {isRear&&<text x={x+cellW/2} y={y-10} textAnchor="middle" fill={B.olive} fontSize={14} fontWeight={700} fontFamily={font}>rear</text>}
                </g>;
              })}
              {dQ.length===0&&<text x={W/2} y={SH/2+4} textAnchor="middle" fill={B.pencil} fontSize={18} fontFamily={font}>Empty queue — enqueue values to begin</text>}
            </>}
          </svg>
        </div>

        {/* LEGEND */}
        <div style={{display:"flex",flexWrap:"wrap",gap:16,marginTop:14,justifyContent:"center"}}>
          {[{c:nT.normal[1],l:"Queue element"},{c:"#e8a838",l:"Front (dequeue here)"},{c:B.olive,l:"Rear (enqueue here)"},{c:B.rust,l:"Dequeuing"}].map((x,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:16,color:B.pencil}}><div style={{width:20,height:16,borderRadius:4,background:x.c,border:`2px solid ${x.c}`}}/>{x.l}</div>)}
        </div>

        {/* REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>Queue Operations Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Enqueue",s:"O(1)",d:"Add element at rear. No shifting in circular queue.",c:B.brown,bg:B.brownLight},{t:"Dequeue",s:"O(1)",d:"Remove and return front element. FIFO order.",c:B.rust,bg:B.rustLight},{t:"Peek",s:"O(1)",d:"View front element without removing it.",c:B.olive,bg:B.oliveLight},{t:"Circular Wrap",s:"O(1)",d:"rear = (front + size) % capacity. Reuses freed slots.",c:B.purple,bg:B.purpleLight}].map((r,i)=>
              <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:16,fontWeight:700,color:B.ink}}>{r.t}</span><span style={{fontSize:15,fontWeight:700,color:r.c,background:r.bg,padding:"2px 10px",borderRadius:8,border:`2px solid ${r.c}44`}}>{r.s}</span></div>
                <p style={{margin:0,fontSize:14,color:B.pencil}}>{r.d}</p></div>)}
          </div>
        </div>

        {/* QUICK DEMOS */}
        <div style={{...ppr,marginTop:14,padding:"12px 16px",backgroundImage:gP}}>
          <div style={{fontSize:15,color:B.pencil,marginBottom:8}}>Quick demos:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[{l:"Fill queue",f:()=>{pushH();setQueue([10,20,30,40,50]);setFront(0);setMsg("Queue: 10(front)→50(rear)");}},
              {l:"FIFO demo",f:()=>{pushH();setQueue([1,2,3,4,5]);setFront(0);setAT("dequeue");setMsg("Dequeue to see FIFO: 1 comes out first");}},
              {l:"Circular mode",f:()=>{setCirc(true);pushH();setQueue([10,20,30]);setFront(2);setMsg("Circular queue — front at index 2, wraps around");}},
            ].map((s,i)=><button key={i} onClick={s.f} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:14,"--btn-accent":B.brown,"--btn-hover-bg":B.brownLight}}><b>{s.l}</b></button>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══════════════════════════════════════════════════════
// BST SANDBOX (Binary Search Tree — no balancing)
// ═══════════════════════════════════════════════════════
function BSTNode(k){this.k=k;this.l=null;this.r=null;}
function bstInsN(n,k){if(!n)return new BSTNode(k);if(k<n.k)n.l=bstInsN(n.l,k);else if(k>n.k)n.r=bstInsN(n.r,k);return n;}
function bstDelN(n,k){if(!n)return null;if(k<n.k)n.l=bstDelN(n.l,k);else if(k>n.k)n.r=bstDelN(n.r,k);else{if(!n.l)return n.r;if(!n.r)return n.l;let m=n.r;while(m.l)m=m.l;n.k=m.k;n.r=bstDelN(n.r,m.k);}return n;}
function clB(n){if(!n)return null;const c=new BSTNode(n.k);c.l=clB(n.l);c.r=clB(n.r);return c;}
function bstPath(root,key){const p=[];function f(n){if(!n)return false;p.push(n.k);if(n.k===key)return true;if(key<n.k)return f(n.l);return f(n.r);}f(root);return p;}

// Traversals
function inorder(n,a=[]){if(!n)return a;inorder(n.l,a);a.push(n.k);inorder(n.r,a);return a;}
function preorder(n,a=[]){if(!n)return a;a.push(n.k);preorder(n.l,a);preorder(n.r,a);return a;}
function postorder(n,a=[]){if(!n)return a;postorder(n.l,a);postorder(n.r,a);a.push(n.k);return a;}


// ═══ BST SANDBOX ═══════════════════════════════════=
function bstMkStep(tree,label,tag,opts={}){const c=clB(tree);adaptiveLayout(c,400,50);const s=snap(c);return{...s,label,tag:tag||"",highlight:opts.highlight||[],tracePath:opts.tracePath||null,traversalOrder:opts.traversalOrder||null};}
function BSTLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [root,setRoot]=useState(null);
  const dd=useDropdowns();
  const [inputVal,setIV]=useState("");
  const [activeTab,setAT]=useState("insert");
  const [steps,setSteps]=useState([]);
  const [stepIdx,setSI]=useState(-1);
  const [playing,setPlaying]=useState(false);
  const [msg,setMsg]=useState("");
  const [history,setHist]=useState([]);
  const [rNodes,setRN]=useState({});
  const [rEdges,setRE]=useState([]);
  const [highlight,setHL]=useState([]);
  const [tracePath,setTP]=useState(null);
  const [travOrder,setTrav]=useState(null);
  const animRef=useRef(null);const playRef=useRef(false);const prevPos=useRef({});

  const ppr=pprStyle(nT);
  const R=24;
  const viewBox=useTreeViewBox(rNodes);

  const animateTo=useCallback((step,dur=650)=>{
    return new Promise(resolve=>{
      if(animRef.current)cancelAnimationFrame(animRef.current);
      const st=step||{positions:{},edges:[]};const sP={...prevPos.current};const eP=st.positions||{};
      const aK=new Set([...Object.keys(sP),...Object.keys(eP)]);
      aK.forEach(k=>{if(!sP[k]&&eP[k])sP[k]={...eP[k]};});
      setHL(st.highlight||[]);setTP(st.tracePath||null);setTrav(st.traversalOrder||null);
      const t0=performance.now();
      const tick=now=>{const t=ease(Math.min((now-t0)/dur,1));const cur={};
        aK.forEach(k=>{const s=sP[k],e=eP[k];if(s&&e)cur[k]={x:lerp(s.x,e.x,t),y:lerp(s.y,e.y,t)};else if(e)cur[k]={...e};});
        setRN({...cur});setRE((st.edges||[]).filter(([a,b])=>cur[a]&&cur[b]));
        if(t<1)animRef.current=requestAnimationFrame(tick);
        else{const f={};Object.keys(eP).forEach(k=>{f[k]={...eP[k]};});prevPos.current=f;setRN({...f});setRE([...(st.edges||[])]);animRef.current=null;resolve();}};
      animRef.current=requestAnimationFrame(tick);});
  },[]);

  const pushH=useCallback(()=>setHist(h=>[...h.slice(-19),clB(root)]),[root]);
  const doUndo=useCallback(()=>{if(!history.length)return;const p=history[history.length-1];setHist(h=>h.slice(0,-1));setRoot(p);setSteps([]);setSI(-1);setMsg("Undone!");if(p)animateTo(bstMkStep(p,"",""),500);else{prevPos.current={};setRN({});setRE([]);}},[history,animateTo]);

  // ── INSERT ──
  const doInsert=useCallback(()=>{
    const v=parseInt(inputVal);if(isNaN(v))return;if(allK(root).includes(v)){setMsg(`${v} already exists`);setIV("");return;}
    pushH();const st=[];
    st.push(bstMkStep(root,`Tree before inserting ${v}`,"Before"));
    const nr=bstInsN(clB(root),v);const path=bstPath(nr,v);
    st.push(bstMkStep(nr,`Path: ${path.join(" → ")}. Inserted ${v} as ${path.length===1?"root":v<path[path.length-2]?"left":"right"} child of ${path[path.length-2]||"root"}. O(h=${path.length}).`,"Inserted",{highlight:[v],tracePath:path}));
    st.push(bstMkStep(nr,`BST after inserting ${v} ✓ Height: ${treeDepth(nr)}.`,"Done ✓",{highlight:[v]}));
    setRoot(nr);setSteps(st);setSI(0);setMsg(st[0].label);animateTo(st[0],400);setIV("");
  },[inputVal,root,animateTo,pushH]);

  // ── DELETE ──
  const doDelete=useCallback(()=>{
    const v=parseInt(inputVal);if(isNaN(v))return;if(!allK(root).includes(v)){setMsg(`${v} not found`);setIV("");return;}
    pushH();const st=[];const path=bstPath(root,v);const node=function fn(n,k){if(!n)return null;if(n.k===k)return n;return k<n.k?fn(n.l,k):fn(n.r,k);}(root,v);
    // Determine case
    const hasL=node&&node.l,hasR=node&&node.r;
    const caseLabel=!hasL&&!hasR?"Leaf node — simply remove.":(!hasL||!hasR)?"One child — child moves up.":`Two children — find inorder successor.`;
    st.push(bstMkStep(root,`Deleting ${v}. Path: ${path.join(" → ")}. ${caseLabel}`,"Delete",{highlight:[v],tracePath:path}));
    if(hasL&&hasR){
      let suc=node.r;while(suc.l)suc=suc.l;
      st.push(bstMkStep(root,`Inorder successor of ${v} is ${suc.k}. Copy ${suc.k} to ${v}'s position, then delete ${suc.k}.`,"Successor",{highlight:[v,suc.k],tracePath:[v,...bstPath(node.r,suc.k)]}));
    }
    const nr=bstDelN(clB(root),v);
    st.push(bstMkStep(nr,`BST after deleting ${v} ✓ ${nr?`Height: ${treeDepth(nr)}.`:"Tree is empty."}`,"Done ✓"));
    setRoot(nr);setSteps(st);setSI(0);setMsg(st[0].label);animateTo(st[0],400);setIV("");
  },[inputVal,root,animateTo,pushH]);

  // ── SEARCH ──
  const doSearch=useCallback(()=>{
    const v=parseInt(inputVal);if(isNaN(v))return;
    const st=[];const path=bstPath(root,v);const found=allK(root).includes(v);
    // Step through each comparison
    for(let i=0;i<path.length;i++){
      const cur=path[i];const soFar=path.slice(0,i+1);
      if(cur===v&&found){
        st.push(bstMkStep(root,`Found ${v}! Path: ${soFar.join(" → ")}. Comparisons: ${soFar.length}. O(h).`,"Found ✓",{highlight:[v],tracePath:soFar}));
      } else {
        st.push(bstMkStep(root,`At ${cur}: ${v} ${v<cur?"<":">"} ${cur}, go ${v<cur?"left":"right"}.`,"Search",{highlight:[cur],tracePath:soFar}));
      }
    }
    if(!found)st.push(bstMkStep(root,`${v} not found. Reached null after ${path.length} comparisons. O(h).`,"Not Found",{tracePath:path}));
    setSteps(st);setSI(0);setMsg(st[0].label);animateTo(st[0],400);setIV("");
  },[inputVal,root,animateTo]);

  // ── TRAVERSALS ──
  const doTraversal=(type)=>{
    if(!root){setMsg("Tree is empty");return;}
    let order;
    if(type==="levelorder"){
      // BFS using a queue
      const q=[root],r=[];while(q.length){const c=q.shift();r.push(c.k);if(c.l)q.push(c.l);if(c.r)q.push(c.r);}
      order=r;
    }else{order=type==="inorder"?inorder(root):type==="preorder"?preorder(root):postorder(root);}
    const desc={"inorder":"Left → Root → Right (sorted!)","preorder":"Root → Left → Right","postorder":"Left → Right → Root","levelorder":"Level by level (uses a Queue)"};
    const st=[];
    st.push(bstMkStep(root,`${type.charAt(0).toUpperCase()+type.slice(1)} traversal: ${desc[type]}`,"Start"));
    for(let i=0;i<order.length;i++){
      st.push(bstMkStep(root,`Visit #${i+1}: node ${order[i]}. ${desc[type]}`,`#${i+1}`,{highlight:[order[i]],traversalOrder:order.slice(0,i+1)}));
    }
    st.push(bstMkStep(root,`${type.charAt(0).toUpperCase()+type.slice(1)} complete: [${order.join(", ")}]`,"Done ✓",{traversalOrder:order}));
    setSteps(st);setSI(0);setMsg(st[0].label);animateTo(st[0],400);
  };

  const handleSubmit=()=>{activeTab==="insert"?doInsert():activeTab==="delete"?doDelete():activeTab==="search"?doSearch():null;};
  const goToStep=useCallback(i=>{if(i<0||i>=steps.length)return;setSI(i);setMsg(steps[i].label);animateTo(steps[i],650);},[steps,animateTo]);
  const next=useCallback(()=>goToStep(stepIdx+1),[stepIdx,goToStep]);
  const prev=useCallback(()=>goToStep(stepIdx-1),[stepIdx,goToStep]);
  const play=useCallback(()=>{if(playing){playRef.current=false;setPlaying(false);return;}playRef.current=true;setPlaying(true);let i=stepIdx;const tick=async()=>{if(!playRef.current||i>=steps.length-1){playRef.current=false;setPlaying(false);return;}i++;setSI(i);setMsg(steps[i].label);await animateTo(steps[i],600);await new Promise(r=>setTimeout(r,500));tick();};tick();},[playing,stepIdx,steps,animateTo]);
  const loadPreset=()=>{pushH();let t=null;[20,10,30,5,15,25,35].forEach(v=>{t=bstInsN(t,v);});setRoot(t);setSteps([]);setSI(-1);setMsg("Loaded balanced BST");animateTo(bstMkStep(t,"",""),500);};
  const clearAll=()=>{setRoot(null);setSteps([]);setSI(-1);setMsg("");prevPos.current={};setRN({});setRE([]);setHL([]);setTP(null);setTrav(null);};
  useEffect(()=>()=>{if(animRef.current)cancelAnimationFrame(animRef.current);},[]);


  const nodeEntries=Object.entries(rNodes).map(([k,v])=>({key:parseInt(k),...v}));
  const tpSet=useMemo(()=>{if(!tracePath||tracePath.length<2)return new Set();const s=new Set();for(let i=0;i<tracePath.length-1;i++)s.add(`${tracePath[i]}-${tracePath[i+1]}`);return s;},[tracePath]);

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:B.purple,padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"3px solid #5a4a8a",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ddd8f0" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="5" r="3"/><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M10 7.5L7.5 14.5"/><path d="M14 7.5l2.5 7"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>BST Lab</div><div style={{fontSize:12,color:"#ddd8f0"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:"#5a4a8a"}}/>
          <button onClick={doUndo} disabled={!history.length} className="sb-btn" style={{...hdrBtn(B.purpleLight,B.purple),opacity:history.length?1:0.4}}>Undo</button>
          <button onClick={loadPreset} className="sb-btn" style={hdrBtn(B.purpleLight,B.purple)}>Preset</button>
          <button onClick={()=>{pushH();clearAll();}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
          {[{l:"Nodes",v:nodeEntries.length,bg:B.purpleLight,c:B.purple},{l:"Height",v:root?treeDepth(root):"0",bg:B.brownLight,c:B.brownDark},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple}].map((s,i)=>
            <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 16px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:8,minWidth:90}}><div><div style={{fontSize:20,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}
        </div>

        {/* INPUT */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{display:"flex",gap:0,marginBottom:12,flexWrap:"wrap"}}>
            {["insert","delete","search"].map(t=>(<button key={t} onClick={()=>setAT(t)} className="sb-btn sb-tab" style={{padding:"7px 16px",fontSize:14,border:`2px solid ${t==="delete"?B.rust:B.purple}`,borderRadius:t==="insert"?"12px 0 0 12px":t==="search"?"0 12px 12px 0":"0",background:activeTab===t?(t==="delete"?B.rust:B.purple):nT.paper,color:activeTab===t?"#fff":B.ink,fontFamily:font}}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
            <div style={{marginLeft:12,display:"flex",gap:4}}>
              {["inorder","preorder","postorder","levelorder"].map(t=>(<button key={t} onClick={()=>doTraversal(t)} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:8,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:13,"--btn-accent":B.purple,"--btn-hover-bg":B.purpleLight}}>{t==="levelorder"?"Level-Order":t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
            </div>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            <input type="number" className="sb-input" value={inputVal} onChange={e=>setIV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="Value..." style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>
            <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${activeTab==="delete"?B.rust:B.purple}`,fontSize:16,background:activeTab==="delete"?B.rust:B.purple,color:"#fff",fontFamily:font,whiteSpace:"nowrap"}}>Go</button>
          </div>
        </div>

        {/* MESSAGE */}
        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,display:"flex",alignItems:"center",gap:10,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}

        {/* TRAVERSAL ORDER */}
        {travOrder&&<div style={{background:B.purpleLight,border:`2px solid ${B.purple}33`,borderRadius:10,padding:"8px 14px",marginTop:8}}>
          <span style={{fontSize:14,color:B.purple,fontWeight:600}}>Visit order: [{travOrder.join(", ")}]</span></div>}

        {/* STEP CONTROLS */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3}}>{steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}><div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?B.purple:i<stepIdx?B.brown:B.paperBorder,transition:"all 0.3s"}}/>{i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.purple,fontWeight:700,background:B.purpleLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.purple}44`}}>{steps[i].tag}</div>}</div>))}</div>
          <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.purpleLight,color:playing?B.brownDark:B.purple}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setSI(-1);setMsg("");setTrav(null);}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG TREE CANVAS */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"auto",position:"relative",backgroundImage:gP,maxHeight:560}}>
          <NotebookDecor lineColor="#c0a0d0"/>
          <svg width="100%" height={Math.max(viewBox.h,400)} viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`} style={{display:"block",position:"relative",zIndex:1,minWidth:Math.max(viewBox.w,600)}}>
            <defs>
              <radialGradient id="bng" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></radialGradient>
              <radialGradient id="bhg" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></radialGradient>
              <filter id="bns"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.12"/></filter>
              <filter id="bhs"><feDropShadow dx="1" dy="2" stdDeviation="4" floodColor={nT.highlight[1]} floodOpacity="0.25"/></filter>
            </defs>
            {/* Edges */}
            {rEdges.map(([a,b],i)=>{const na=rNodes[a],nb=rNodes[b];if(!na||!nb)return null;const onP=tpSet.has(`${a}-${b}`)||tpSet.has(`${b}-${a}`);return <line key={`${a}-${b}-${i}`} x1={na.x} y1={na.y} x2={nb.x} y2={nb.y} stroke={onP?"#e8a838":nT.edge} strokeWidth={onP?3.5:2.5} strokeLinecap="round"/>;})}
            {/* Nodes */}
            {nodeEntries.map(n=>{const isH=highlight.includes(n.key);const onTP=tracePath&&tracePath.includes(n.key);const tIdx=travOrder?travOrder.indexOf(n.key):-1;
              return (<g key={n.key}>
                {isH&&<circle cx={n.x} cy={n.y} r={R+7} fill="none" stroke={nT.highlight[1]} strokeWidth={2.5} strokeDasharray="5 3" opacity={0.7}><animateTransform attributeName="transform" type="rotate" from={`0 ${n.x} ${n.y}`} to={`360 ${n.x} ${n.y}`} dur="4s" repeatCount="indefinite"/></circle>}
                {onTP&&!isH&&<circle cx={n.x} cy={n.y} r={R+3} fill="none" stroke="#e8a838" strokeWidth={2} opacity={0.5}/>}
                <circle cx={n.x} cy={n.y} r={R} fill={isH?"url(#bhg)":"url(#bng)"} filter={isH?"url(#bhs)":"url(#bns)"} stroke={nT.paper} strokeWidth={2.5}/>
                <text x={n.x} y={n.y+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={17} fontWeight={700} fontFamily={font}>{n.key}</text>
                {/* Traversal visit number */}
                {tIdx>=0&&<g><circle cx={n.x+R-2} cy={n.y-R} r={10} fill={B.purple} stroke={nT.paper} strokeWidth={1.5}/><text x={n.x+R-2} y={n.y-R+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={10} fontWeight={700} fontFamily={font}>{tIdx+1}</text></g>}
              </g>);})}
            {nodeEntries.length===0&&<g><text x={viewBox.x+viewBox.w/2} y={viewBox.y+viewBox.h/2-14} textAnchor="middle" fill={B.pencil} fontSize={22} fontFamily={font}>Empty BST</text><text x={viewBox.x+viewBox.w/2} y={viewBox.y+viewBox.h/2+16} textAnchor="middle" fill={B.paperBorder} fontSize={16} fontFamily={font}>Insert nodes to build your tree</text></g>}
          </svg>
        </div>

        {/* LEGEND */}
        <div style={{display:"flex",flexWrap:"wrap",gap:16,marginTop:14,justifyContent:"center"}}>
          {[{c:nT.normal[1],l:"BST node"},{c:"#e8a838",l:"Search/Trace path"},{c:nT.highlight[1],l:"Highlighted"},{c:B.purple,l:"Visit order #"}].map((x,i)=> <div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:16,color:B.pencil}}><div style={{width:20,height:16,borderRadius:4,background:x.c}}/>{x.l}</div>)}
        </div>

        {/* REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>BST Operations Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Insert",s:"O(h)",d:"Follow left/right path from root. Add as leaf. No rebalancing (unlike AVL).",c:B.purple,bg:B.purpleLight},
              {t:"Delete (3 cases)",s:"O(h)",d:"Leaf: remove. One child: child replaces. Two children: inorder successor replaces.",c:B.rust,bg:B.rustLight},
              {t:"Search",s:"O(h)",d:"Compare at each node, go left or right. h = log(n) if balanced, n if degenerate.",c:B.olive,bg:B.oliveLight},
              {t:"Traversals",s:"O(n)",d:"Inorder (sorted!), preorder (root first), postorder (root last). Visit every node.",c:B.brown,bg:B.brownLight},
            ].map((r,i)=>
              <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:16,fontWeight:700,color:B.ink}}>{r.t}</span><span style={{fontSize:15,fontWeight:700,color:r.c,padding:"2px 10px",borderRadius:8,border:`2px solid ${r.c}44`}}>{r.s}</span></div>
                <p style={{margin:0,fontSize:14,color:B.pencil}}>{r.d}</p></div>)}
          </div>
        </div>

        {/* QUICK DEMOS */}
        <div style={{...ppr,marginTop:14,padding:"12px 16px",backgroundImage:gP}}>
          <div style={{fontSize:15,color:B.pencil,marginBottom:8}}>Quick demos:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[{l:"Balanced",f:()=>{pushH();let t=null;[20,10,30,5,15,25,35].forEach(v=>{t=bstInsN(t,v);});setRoot(t);setMsg("Balanced BST loaded");animateTo(bstMkStep(t,"",""),500);}},
              {l:"Degenerate 1-5",f:()=>{pushH();let t=null;[1,2,3,4,5].forEach(v=>{t=bstInsN(t,v);});setRoot(t);setMsg("Degenerate BST — this is why AVL exists!");animateTo(bstMkStep(t,"",""),500);}},
              {l:"Delete 2-child",f:()=>{pushH();let t=null;[20,10,30,5,15,25,35].forEach(v=>{t=bstInsN(t,v);});setRoot(t);setAT("delete");setIV("20");setMsg("Click Go to delete root (20) — 2-child case");}},
            ].map((s,i)=> <button key={i} onClick={s.f} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:14,"--btn-accent":B.purple,"--btn-hover-bg":B.purpleLight}}><b>{s.l}</b></button>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══════════════════════════════════════════════════════
// BINARY TREE SANDBOX (free-form, no ordering)
// ═══════════════════════════════════════════════════════
function BTNode(k){this.k=k;this.l=null;this.r=null;this.id=Math.random().toString(36).slice(2,8);}
function clBT(n){if(!n)return null;const c=new BTNode(n.k);c.id=n.id;c.l=clBT(n.l);c.r=clBT(n.r);return c;}
function btSize(n){return n?1+btSize(n.l)+btSize(n.r):0;}
function btSnap(root){const p={},e=[];(function w(n){if(!n)return;p[n.id]={x:n.x,y:n.y,k:n.k};if(n.l){e.push([n.id,n.l.id]);w(n.l);}if(n.r){e.push([n.id,n.r.id]);w(n.r);}})(root);return{positions:p,edges:e};}
function btFindById(n,id){if(!n)return null;if(n.id===id)return n;return btFindById(n.l,id)||btFindById(n.r,id);}
function btAllNodes(n,a=[]){if(!n)return a;a.push(n);btAllNodes(n.l,a);btAllNodes(n.r,a);return a;}
function btLevelorder(n){if(!n)return[];const q=[n],r=[];while(q.length){const c=q.shift();r.push(c.k);if(c.l)q.push(c.l);if(c.r)q.push(c.r);}return r;}


// ═══ BINARY TREE SANDBOX ═══════════════════════════=
function BinTreeLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [root,setRoot]=useState(null);
  const dd=useDropdowns();
  const [inputVal,setIV]=useState("");
  const [selectedId,setSel]=useState(null);
  const [addSide,setAS]=useState("left");
  const [steps,setSteps]=useState([]);
  const [stepIdx,setSI]=useState(-1);
  const [playing,setPlaying]=useState(false);
  const [msg,setMsg]=useState("");
  const [history,setHist]=useState([]);
  const [rNodes,setRN]=useState({});
  const [rEdges,setRE]=useState([]);
  const [highlight,setHL]=useState([]);
  const [travOrder,setTrav]=useState(null);
  const animRef=useRef(null);const prevPos=useRef({});const playRef=useRef(false);

  const ppr=pprStyle(nT);
  const R=24;
  const viewBox=useTreeViewBox(rNodes);

  const animateTo=useCallback((step,dur=500)=>{
    return new Promise(resolve=>{
      if(animRef.current)cancelAnimationFrame(animRef.current);
      const st=step||{positions:{},edges:[]};const sP={...prevPos.current};const eP=st.positions||{};
      const aK=new Set([...Object.keys(sP),...Object.keys(eP)]);
      aK.forEach(k=>{if(!sP[k]&&eP[k])sP[k]={...eP[k]};});
      setHL(st.highlight||[]);setTrav(st.traversalOrder||null);
      const t0=performance.now();
      const tick=now=>{const t=ease(Math.min((now-t0)/dur,1));const cur={};
        aK.forEach(k=>{const s=sP[k],e=eP[k];if(s&&e)cur[k]={x:lerp(s.x,e.x,t),y:lerp(s.y,e.y,t),k:e.k};else if(e)cur[k]={...e};});
        setRN({...cur});setRE((st.edges||[]).filter(([a,b2])=>cur[a]&&cur[b2]));
        if(t<1)animRef.current=requestAnimationFrame(tick);
        else{const f={};Object.keys(eP).forEach(k=>{f[k]={...eP[k]};});prevPos.current=f;setRN({...f});setRE([...(st.edges||[])]);animRef.current=null;resolve();}};
      animRef.current=requestAnimationFrame(tick);});
  },[]);

  const refresh=(tree)=>{const c=clBT(tree);adaptiveLayout(c,400,50);const s=btSnap(c);animateTo({...s,highlight:[],traversalOrder:null},500);};
  const pushH=useCallback(()=>setHist(h=>[...h.slice(-19),clBT(root)]),[root]);
  const doUndo=()=>{if(!history.length)return;const p=history[history.length-1];setHist(h=>h.slice(0,-1));setRoot(p);setSteps([]);setSI(-1);setMsg("Undone!");setSel(null);if(p)refresh(p);else{prevPos.current={};setRN({});setRE({});}};

  // Add node
  const doAdd=()=>{
    const v=inputVal.trim();if(!v){setMsg("Enter a value");return;}
    pushH();
    if(!root){
      const nr=new BTNode(v);setRoot(nr);setMsg(`Created root: ${v}`);refresh(nr);setIV("");setSel(nr.id);return;
    }
    if(!selectedId){setMsg("Click a node to select it as parent first!");return;}
    const nr=clBT(root);const parent=btFindById(nr,selectedId);
    if(!parent){setMsg("Selected node not found");return;}
    if(addSide==="left"&&parent.l){setMsg(`${parent.k} already has a left child (${parent.l.k}). Delete it first or choose right.`);return;}
    if(addSide==="right"&&parent.r){setMsg(`${parent.k} already has a right child (${parent.r.k}). Delete it first or choose left.`);return;}
    const nn=new BTNode(v);
    if(addSide==="left")parent.l=nn;else parent.r=nn;
    setRoot(nr);setMsg(`Added ${v} as ${addSide} child of ${parent.k}`);refresh(nr);setIV("");setSel(nn.id);
  };

  // Delete subtree
  const doDelete=()=>{
    if(!selectedId){setMsg("Click a node to select it first");return;}
    pushH();const nr=clBT(root);
    if(nr.id===selectedId){setRoot(null);setMsg("Deleted root — tree is empty");setSel(null);prevPos.current={};setRN({});setRE([]);return;}
    function del(n){if(!n)return false;if(n.l&&n.l.id===selectedId){const v=n.l.k;n.l=null;setMsg(`Deleted subtree rooted at ${v}`);return true;}if(n.r&&n.r.id===selectedId){const v=n.r.k;n.r=null;setMsg(`Deleted subtree rooted at ${v}`);return true;}return del(n.l)||del(n.r);}
    del(nr);setRoot(nr);setSel(null);refresh(nr);
  };

  // Traversals
  const doTrav=(type)=>{
    if(!root){setMsg("Tree is empty");return;}
    const orderFn={inorder:inorder,preorder:preorder,postorder:postorder,levelorder:btLevelorder};
    const order=orderFn[type](root);const allN=btAllNodes(root);
    const st=[];
    const mkBTStep=(label,tag,hl=[],to=null)=>{const c=clBT(root);adaptiveLayout(c,400,50);const s=btSnap(c);return {...s,label,tag,highlight:hl,traversalOrder:to};};
    st.push(mkBTStep(`${type.charAt(0).toUpperCase()+type.slice(1)} traversal`,"Start"));
    // Get node ids in traversal order
    const idOrder=[];
    if(type==="inorder")(function io(n){if(!n)return;io(n.l);idOrder.push(n.id);io(n.r);})(root);
    else if(type==="preorder")(function po(n){if(!n)return;idOrder.push(n.id);po(n.l);po(n.r);})(root);
    else if(type==="postorder")(function po(n){if(!n)return;po(n.l);po(n.r);idOrder.push(n.id);})(root);
    else{const q=[root];while(q.length){const c=q.shift();idOrder.push(c.id);if(c.l)q.push(c.l);if(c.r)q.push(c.r);}}
    for(let i=0;i<idOrder.length;i++){
      st.push(mkBTStep(`Visit #${i+1}: ${order[i]}`,`#${i+1}`,[idOrder[i]],order.slice(0,i+1)));
    }
    st.push(mkBTStep(`${type} complete: [${order.join(", ")}]`,"Done ✓",[],order));
    setSteps(st);setSI(0);setMsg(st[0].label);animateTo(st[0],400);
  };

  const goToStep=useCallback(i=>{if(i<0||i>=steps.length)return;setSI(i);setMsg(steps[i].label);animateTo(steps[i],500);},[steps,animateTo]);
  const next=()=>goToStep(stepIdx+1);const prev=()=>goToStep(stepIdx-1);
  const play=()=>{if(playing){playRef.current=false;setPlaying(false);return;}playRef.current=true;setPlaying(true);let i=stepIdx;const tick=async()=>{if(!playRef.current||i>=steps.length-1){playRef.current=false;setPlaying(false);return;}i++;setSI(i);setMsg(steps[i].label);await animateTo(steps[i],500);await new Promise(r=>setTimeout(r,500));tick();};tick();};
  const clearAll=()=>{setRoot(null);setSel(null);setSteps([]);setSI(-1);setMsg("");setTrav(null);prevPos.current={};setRN({});setRE([]);};

  useEffect(()=>()=>{if(animRef.current)cancelAnimationFrame(animRef.current);},[]);

  const nodeEntries=Object.entries(rNodes).map(([id,v])=>({id,...v}));
  const isFull=root?(function ck(n){if(!n)return true;if(!n.l&&!n.r)return true;if(n.l&&n.r)return ck(n.l)&&ck(n.r);return false;})(root):true;
  const isPerfect=root?(function ck(n,d,lvl){if(!n.l&&!n.r)return d===lvl;if(!n.l||!n.r)return false;return ck(n.l,d,lvl+1)&&ck(n.r,d,lvl+1);})(root,treeDepth(root)-1,0):true;

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:"#4a8c7e",padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"3px solid #3a7060",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c8d4c0" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="6" r="3"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M10 8.5L7 15.5"/><path d="M14 8.5l3 7"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Binary Tree Lab</div><div style={{fontSize:12,color:"#c8d4c0"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:"#4a5a3f"}}/>
          <button onClick={doUndo} disabled={!history.length} className="sb-btn" style={{...hdrBtn(B.brownLight,B.brownDark),opacity:history.length?1:0.4}}>Undo</button>
          <button onClick={()=>{pushH();const r=new BTNode("A");r.l=new BTNode("B");r.r=new BTNode("C");r.l.l=new BTNode("D");r.l.r=new BTNode("E");r.r.l=new BTNode("F");setRoot(r);setMsg("Preset tree loaded: A(B(D,E),C(F,—))");refresh(r);setSel(null);}} className="sb-btn" style={hdrBtn(B.brownLight,B.brownDark)}>Preset</button>
          <button onClick={()=>{pushH();clearAll();}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
          {[{l:"Nodes",v:root?btSize(root):0,bg:B.oliveLight,c:B.olive},{l:"Height",v:root?treeDepth(root):0,bg:B.brownLight,c:B.brownDark},{l:"Full?",v:isFull?"Yes":"No",bg:isFull?B.oliveLight:B.rustLight,c:isFull?B.olive:B.rust},{l:"Perfect?",v:isPerfect&&root?"Yes":"No",bg:isPerfect&&root?B.oliveLight:B.rustLight,c:isPerfect&&root?B.olive:B.rust},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple}].map((s,i)=>
            <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 14px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:6,minWidth:70}}><div><div style={{fontSize:18,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}
        </div>

        {/* INPUT: add node to selected parent */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{fontSize:14,color:B.pencil,marginBottom:8}}>
            {selectedId?<span>Selected: <b style={{color:B.olive}}>{(btFindById(root,selectedId)||{}).k||"?"}</b> — add child or delete subtree</span>:<span>{root?"Click a node on the tree to select it":"Enter a value to create the root node"}</span>}
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
            <input type="text" className="sb-input" value={inputVal} onChange={e=>setIV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")doAdd();}} placeholder="Node value..." style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink,minWidth:80}}/>
            {root&&<><button onClick={()=>setAS("left")} className={`sb-btn ${addSide==="left"?"sb-btn-primary":""}`} style={{padding:"8px 14px",borderRadius:10,border:`2px solid ${B.olive}`,background:addSide==="left"?B.olive:nT.paper,color:addSide==="left"?"#fff":B.olive,fontSize:14,fontFamily:font}}>Left</button>
            <button onClick={()=>setAS("right")} className={`sb-btn ${addSide==="right"?"sb-btn-primary":""}`} style={{padding:"8px 14px",borderRadius:10,border:`2px solid ${B.olive}`,background:addSide==="right"?B.olive:nT.paper,color:addSide==="right"?"#fff":B.olive,fontSize:14,fontFamily:font}}>Right</button></>}
            <button onClick={doAdd} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${B.olive}`,fontSize:16,background:B.olive,color:"#fff",fontFamily:font}}>Add</button>
            {selectedId&&<button onClick={doDelete} className="sb-btn sb-btn-primary" style={{padding:"10px 18px",borderRadius:12,border:`2px solid ${B.rust}`,fontSize:14,background:B.rust,color:"#fff",fontFamily:font}}>Delete</button>}
          </div>
          {/* Traversal buttons */}
          <div style={{display:"flex",gap:6,marginTop:10,flexWrap:"wrap"}}>
            <span style={{fontSize:14,color:B.pencil,lineHeight:"32px"}}>Traversals:</span>
            {["inorder","preorder","postorder","levelorder"].map(t=>(<button key={t} onClick={()=>doTrav(t)} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:8,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:13,"--btn-accent":B.purple,"--btn-hover-bg":B.purpleLight}}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
          </div>
        </div>

        {/* MESSAGE */}
        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}
        {travOrder&&<div style={{background:B.purpleLight,border:`2px solid ${B.purple}33`,borderRadius:10,padding:"8px 14px",marginTop:8}}><span style={{fontSize:14,color:B.purple,fontWeight:600}}>Visit order: [{travOrder.join(", ")}]</span></div>}

        {/* STEP CONTROLS */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3}}>{steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}><div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?B.olive:i<stepIdx?B.brown:B.paperBorder,transition:"all 0.3s"}}/>{i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.olive,fontWeight:700,background:B.oliveLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.olive}44`}}>{steps[i].tag}</div>}</div>))}</div>
          <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.oliveLight,color:playing?B.brownDark:B.olive}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setSI(-1);setMsg("");setTrav(null);}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG TREE CANVAS */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"auto",position:"relative",backgroundImage:gP,maxHeight:560}}>
          <div style={{position:"absolute",left:0,top:0,bottom:0,width:30,display:"flex",flexDirection:"column",justifyContent:"space-around",alignItems:"center",zIndex:2,pointerEvents:"none"}}>{[...Array(8)].map((_,i)=> <div key={i} style={{width:12,height:12,borderRadius:"50%",background:B.pageBg,border:`2px solid ${B.paperBorder}`}}/>)}</div>
          <div style={{position:"absolute",left:38,top:0,bottom:0,width:2,background:"#e8a0a0",opacity:0.35,zIndex:2,pointerEvents:"none"}}/>
          <svg width="100%" height={Math.max(viewBox.h,400)} viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`} style={{display:"block",position:"relative",zIndex:1,minWidth:Math.max(viewBox.w,600)}}>
            <defs>
              <radialGradient id="btng" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></radialGradient>
              <radialGradient id="bthg" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></radialGradient>
              <filter id="btns"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.12"/></filter>
              <filter id="bths"><feDropShadow dx="1" dy="2" stdDeviation="4" floodColor={nT.highlight[1]} floodOpacity="0.25"/></filter>
            </defs>
            {rEdges.map(([a,b2],i)=>{const na=rNodes[a],nb=rNodes[b2];if(!na||!nb)return null;return <line key={`${a}-${b2}-${i}`} x1={na.x} y1={na.y} x2={nb.x} y2={nb.y} stroke={nT.edge} strokeWidth={2.5} strokeLinecap="round"/>;})}
            {nodeEntries.map(n=>{const isH=highlight.includes(n.id);const isSel=n.id===selectedId;const tIdx=travOrder?travOrder.indexOf(n.k):-1;
              return (<g key={n.id} onClick={e=>{e.stopPropagation();setSel(n.id===selectedId?null:n.id);}} style={{cursor:"pointer"}}>
                {isSel&&<circle cx={n.x} cy={n.y} r={R+6} fill="none" stroke="#e8a838" strokeWidth={3} strokeDasharray="6 3"><animateTransform attributeName="transform" type="rotate" from={`0 ${n.x} ${n.y}`} to={`360 ${n.x} ${n.y}`} dur="3s" repeatCount="indefinite"/></circle>}
                {isH&&<circle cx={n.x} cy={n.y} r={R+5} fill="none" stroke={nT.highlight[1]} strokeWidth={2.5} opacity={0.7}/>}
                <circle cx={n.x} cy={n.y} r={R} fill={isH?"url(#bthg)":"url(#btng)"} filter={isH?"url(#bths)":"url(#btns)"} stroke={isSel?"#e8a838":nT.paper} strokeWidth={isSel?3:2.5}/>
                <text x={n.x} y={n.y+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={n.k.length>2?14:17} fontWeight={700} fontFamily={font}>{n.k}</text>
                {tIdx>=0&&<g><circle cx={n.x+R-2} cy={n.y-R} r={10} fill={B.purple} stroke={nT.paper} strokeWidth={1.5}/><text x={n.x+R-2} y={n.y-R+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={10} fontWeight={700} fontFamily={font}>{tIdx+1}</text></g>}
              </g>);})}
            {nodeEntries.length===0&&<g><text x={viewBox.x+viewBox.w/2} y={viewBox.y+viewBox.h/2-14} textAnchor="middle" fill={B.pencil} fontSize={22} fontFamily={font}>Empty tree</text><text x={viewBox.x+viewBox.w/2} y={viewBox.y+viewBox.h/2+16} textAnchor="middle" fill={B.paperBorder} fontSize={16} fontFamily={font}>Type a value and click Add to create the root</text></g>}
          </svg>
        </div>

        {/* REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>Tree Properties Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Full Binary Tree",d:"Every node has 0 or 2 children. No node has exactly 1 child.",c:B.olive,bg:B.oliveLight},
              {t:"Perfect Binary Tree",d:"All internal nodes have 2 children AND all leaves are at the same depth.",c:B.purple,bg:B.purpleLight},
              {t:"Complete Binary Tree",d:"Every level filled except possibly the last, which is filled left to right.",c:B.brown,bg:B.brownLight},
              {t:"Traversals",d:"Inorder (L-Root-R), Preorder (Root-L-R), Postorder (L-R-Root), Level-order (BFS).",c:B.rust,bg:B.rustLight},
            ].map((r,i)=> <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
              <div style={{fontSize:16,fontWeight:700,color:B.ink,marginBottom:4}}>{r.t}</div>
              <p style={{margin:0,fontSize:14,color:B.pencil}}>{r.d}</p></div>)}
          </div>
        </div>

        {/* QUICK DEMOS */}
        <div style={{...ppr,marginTop:14,padding:"12px 16px",backgroundImage:gP}}>
          <div style={{fontSize:15,color:B.pencil,marginBottom:8}}>Quick demos:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[{l:"Full tree",f:()=>{pushH();const r=new BTNode("1");r.l=new BTNode("2");r.r=new BTNode("3");r.l.l=new BTNode("4");r.l.r=new BTNode("5");r.r.l=new BTNode("6");r.r.r=new BTNode("7");setRoot(r);setMsg("Perfect binary tree: all levels filled");refresh(r);setSel(null);}},
              {l:"Left-skewed",f:()=>{pushH();const r=new BTNode("A");r.l=new BTNode("B");r.l.l=new BTNode("C");r.l.l.l=new BTNode("D");setRoot(r);setMsg("Left-skewed: every node has only a left child");refresh(r);setSel(null);}},
              {l:"Expression tree",f:()=>{pushH();const r=new BTNode("+");r.l=new BTNode("*");r.r=new BTNode("3");r.l.l=new BTNode("2");r.l.r=new BTNode("5");setRoot(r);setMsg("Expression tree: (2 * 5) + 3. Try postorder!");refresh(r);setSel(null);}},
            ].map((s,i)=> <button key={i} onClick={s.f} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:14,"--btn-accent":B.olive,"--btn-hover-bg":B.oliveLight}}><b>{s.l}</b></button>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══════════════════════════════════════════════════════
// LINKED LIST SANDBOX (Singly + Doubly)
// ═══════════════════════════════════════════════════════
function LLNode(v,next=null){this.v=v;this.next=next;this.prev=null;this.id=Math.random().toString(36).slice(2,8);}
function clLL(head){if(!head)return null;const m={};let c=head;while(c){m[c.id]=new LLNode(c.v);m[c.id].id=c.id;c=c.next;}c=head;while(c){if(c.next)m[c.id].next=m[c.next.id];if(c.prev)m[c.id].prev=m[c.prev.id];c=c.next;}return m[head.id];}
function llToArr(h){const a=[];let c=h;while(c){a.push(c);c=c.next;}return a;}
function llSize(h){let n=0,c=h;while(c){n++;c=c.next;}return n;}


// ═══ LINKED LIST SANDBOX ═══════════════════════════=
function LinkedListLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [head,setHead]=useState(null);
  const dd=useDropdowns();
  const [isDLL,setDLL]=useState(false);
  const [inputVal,setIV]=useState("");
  const [idxVal,setIdx]=useState("");
  const [activeTab,setAT]=useState("insert");
  const sp=useStepPlayer();
  const {steps,setSteps,stepIdx,msg,setMsg,playing,playRef,goToStep,next,prev,play,clearSteps}=sp;const setSI=sp.setSI;

  const ppr=pprStyle(nT);

  const mkLLStep=(h,label,tag,hlIdx=-1,pc=null,traceUpTo=-1)=>{
    const arr=llToArr(h);
    return {nodes:arr.map((n,i)=>({v:n.v,id:n.id})),label,tag:tag||"",hlIdx,ptrChanges:pc,traceUpTo};
  };
  const pushH=()=>setHist(h=>[...h.slice(-19),clLL(head)]);
  const doUndo=()=>{if(!history.length)return;setHead(history[history.length-1]);setHist(h=>h.slice(0,-1));setSteps([]);setSI(-1);setMsg("Undone!");};

  // ── INSERT ──
  const doInsert=()=>{
    const v=parseInt(inputVal);if(isNaN(v)){setMsg("Enter a value");return;}
    const idx=idxVal===""?0:parseInt(idxVal);
    if(isNaN(idx)||idx<0){setMsg("Enter a valid index");return;}
    pushH();const st=[];const sz=llSize(head);const i=Math.min(idx,sz);
    st.push(mkLLStep(head,`List before inserting ${v} at index ${i}`,"Before"));

    if(i===0){
      // Insert at head
      const nn=new LLNode(v,clLL(head));if(isDLL&&nn.next)nn.next.prev=nn;
      const pcs=[{label:`new.next ← ${head?head.v:"null"}`},{label:`head ← ${v}`}];
      if(isDLL&&head)pcs.push({label:`${head.v}.prev ← ${v}`});
      st.push(mkLLStep(nn,`Created node ${v}. Rewiring pointers.`,"Wire",0,pcs));
      st.push(mkLLStep(nn,`Inserted ${v} at head. O(1) — no traversal.`,"Done ✓",0));
      setHead(nn);
    } else {
      // Traverse to i-1
      const nh=clLL(head);let c=nh;
      for(let j=0;j<i-1&&c;j++){
        st.push(mkLLStep(nh,`Traversing: at node ${c.v} (index ${j}). Need index ${i-1}.`,"Trace",j,null,j));
        c=c.next;
      }
      st.push(mkLLStep(nh,`Reached index ${i-1}: node ${c.v}. Inserting after it.`,"Found",i-1,null,i-1));
      const nn=new LLNode(v,c.next);c.next=nn;
      if(isDLL){nn.prev=c;if(nn.next)nn.next.prev=nn;}
      const pcs=[{label:`${v}.next ← ${nn.next?nn.next.v:"null"}`},{label:`${c.v}.next ← ${v}`}];
      if(isDLL){pcs.push({label:`${v}.prev ← ${c.v}`});if(nn.next)pcs.push({label:`${nn.next.v}.prev ← ${v}`});}
      st.push(mkLLStep(nh,`Inserted ${v} at index ${i}. Traversed ${i} nodes — O(n).`,"Done ✓",i,pcs));
      setHead(nh);
    }
    setSteps(st);setSI(0);setMsg(st[0].label);setIV("");setIdx("");
  };

  // ── DELETE ──
  const doDelete=()=>{
    if(!head){setMsg("List is empty");return;}
    const idx=idxVal===""?0:parseInt(idxVal);const sz=llSize(head);
    if(isNaN(idx)||idx<0||idx>=sz){setMsg(`Index out of range (0-${sz-1})`);return;}
    pushH();const st=[];
    st.push(mkLLStep(head,`List before deleting index ${idx}`,"Before"));

    if(idx===0){
      const nh=clLL(head);const old=nh.v;const newH=nh.next;
      if(isDLL&&newH)newH.prev=null;
      const pcs=[{label:`head ← ${newH?newH.v:"null"}`}];
      if(isDLL&&newH)pcs.push({label:`${newH.v}.prev ← null`});
      st.push(mkLLStep(head,`Removing head ${old}.`,"Remove",0,pcs));
      st.push(mkLLStep(newH,`Deleted ${old} from head. O(1).`,"Done ✓"));
      setHead(newH);
    } else {
      const nh=clLL(head);let c=nh;
      for(let j=0;j<idx-1;j++){
        st.push(mkLLStep(nh,`Traversing: at index ${j} (${c.v}).`,"Trace",j,null,j));
        c=c.next;
      }
      const del=c.next;const old=del.v;
      c.next=del.next;
      if(isDLL&&del.next)del.next.prev=c;
      const pcs=[{label:`${c.v}.next ← ${c.next?c.next.v:"null"}`}];
      if(isDLL&&del.next)pcs.push({label:`${del.next.v||c.next.v}.prev ← ${c.v}`});
      st.push(mkLLStep(nh,`Deleted ${old} at index ${idx}. Traversed ${idx} nodes — O(n).`,"Done ✓",-1,pcs));
      setHead(nh);
    }
    setSteps(st);setSI(0);setMsg(st[0].label);setIdx("");
  };

  // ── SEARCH ──
  const doSearch=()=>{
    const v=parseInt(inputVal);if(isNaN(v)){setMsg("Enter a value");return;}
    const st=[];let c=head,i=0;
    while(c){
      st.push(mkLLStep(head,`Checking index ${i}: ${c.v}${c.v===v?" — Found!":""}`,c.v===v?"Found ✓":"Check",i,null,i));
      if(c.v===v){st.push(mkLLStep(head,`Found ${v} at index ${i}. Checked ${i+1} nodes — O(n).`,"Done ✓",i));setSteps(st);setSI(0);setMsg(st[0].label);setIV("");return;}
      c=c.next;i++;
    }
    st.push(mkLLStep(head,`${v} not found. Checked all ${i} nodes — O(n).`,"Not Found"));
    setSteps(st);setSI(0);setMsg(st[0].label);setIV("");
  };

  // ── REVERSE ──
  const doReverse=()=>{
    if(!head||!head.next){setMsg("Need 2+ nodes to reverse");return;}
    pushH();const st=[];const nh=clLL(head);
    st.push(mkLLStep(nh,`Reversing list. Three-pointer technique: prev, current, next.`,"Start"));
    let prev2=null,cur=nh,nxt;let step=0;
    while(cur){
      nxt=cur.next;cur.next=prev2;
      if(isDLL)cur.prev=nxt;
      const snap=prev2?clLL(function findHead(n){let h=n;while(h.prev&&!isDLL||false){h=h.prev;}return h;}(cur)):(() => {const c2=new LLNode(cur.v);c2.id=cur.id;return c2;})();
      st.push(mkLLStep(head,`Step ${++step}: ${cur.v}.next ← ${prev2?prev2.v:"null"}. Pointer flipped.`,`Flip ${step}`,-1,[{label:`${cur.v}.next ← ${prev2?prev2.v:"null"}`}]));
      prev2=cur;cur=nxt;
    }
    // Rebuild clean reversed list
    let rh=null;const arr=llToArr(head).reverse();
    for(let i=arr.length-1;i>=0;i--){const nn=new LLNode(arr[i].v,rh);if(isDLL&&rh)rh.prev=nn;rh=nn;}
    st.push(mkLLStep(rh,`List reversed! ✓`,"Done ✓"));
    setHead(rh);setSteps(st);setSI(0);setMsg(st[0].label);
  };

  const handleSubmit=()=>{activeTab==="insert"?doInsert():activeTab==="delete"?doDelete():activeTab==="search"?doSearch():doReverse();};
  // uses useStepPlayer hook
  const clearAll=()=>{setHead(null);setSteps([]);setSI(-1);setMsg("");};


  const curStep=stepIdx>=0&&steps[stepIdx]?steps[stepIdx]:null;
  const displayNodes=curStep?curStep.nodes:llToArr(head).map(n=>({v:n.v,id:n.id}));
  const displayHL=curStep?curStep.hlIdx:-1;
  const displayPC=curStep?curStep.ptrChanges:null;
  const displayTrace=curStep?curStep.traceUpTo:-1;
  const W=800,SH=240;
  // Adaptive sizing: shrink nodes when list is long
  const nn=displayNodes.length||1;
  const nodeW=nn<=6?70:nn<=8?58:nn<=10?48:40;
  const nodeH=nn<=6?44:nn<=8?38:34;
  const arrowW=nn<=6?30:nn<=8?22:16;
  const gap=nn<=6?20:nn<=8?12:8;
  const startX=Math.max(10,(W-nn*(nodeW+arrowW+gap))/2);

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:"#d4816b",padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"3px solid #b06050",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f5e8d8" strokeWidth="2" strokeLinecap="round"><circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12h8"/><path d="M14 9l3 3-3 3"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Linked List Lab</div><div style={{fontSize:12,color:"#f5e8d8"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:B.brownDark}}/>
          <button onClick={doUndo} disabled={!history.length} className="sb-btn" style={{...hdrBtn(B.brownLight,B.brownDark),opacity:history.length?1:0.4}}>Undo</button>
          <button onClick={()=>{pushH();let h=null;[50,40,30,20,10].forEach(v=>{const n=new LLNode(v,h);if(isDLL&&h)h.prev=n;h=n;});setHead(h);setSteps([]);setSI(-1);setMsg("Loaded: 10→20→30→40→50");}} className="sb-btn" style={hdrBtn(B.brownLight,B.brownDark)}>Preset</button>
          <button onClick={()=>{pushH();clearAll();}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
          {[{l:"Size",v:displayNodes.length,bg:B.brownLight,c:B.brownDark},{l:"Head",v:displayNodes.length?displayNodes[0].v:"—",bg:B.oliveLight,c:B.olive},{l:"Tail",v:displayNodes.length?displayNodes[displayNodes.length-1].v:"—",bg:B.oliveLight,c:B.olive},{l:"Type",v:isDLL?"Doubly":"Singly",bg:B.purpleLight,c:B.purple},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple}].map((s,i)=>
            <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 14px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:6,minWidth:70}}><div><div style={{fontSize:18,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}
        </div>

        {/* INPUT */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{display:"flex",gap:0,marginBottom:12,alignItems:"center",flexWrap:"wrap"}}>
            {["insert","delete","search","reverse"].map(t=>(<button key={t} onClick={()=>setAT(t)} className="sb-btn sb-tab" style={{padding:"7px 14px",fontSize:14,border:`2px solid ${t==="delete"?B.rust:B.brown}`,borderRadius:t==="insert"?"12px 0 0 12px":t==="reverse"?"0 12px 12px 0":"0",background:activeTab===t?(t==="delete"?B.rust:B.brown):nT.paper,color:activeTab===t?"#fff":B.ink,fontFamily:font}}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
            <button onClick={()=>{setDLL(!isDLL);setMsg(isDLL?"Switched to Singly Linked List":"Switched to Doubly Linked List");}} className="sb-btn" style={{marginLeft:12,padding:"7px 14px",borderRadius:12,border:`2px solid ${B.purple}`,background:isDLL?B.purple:nT.paper,color:isDLL?"#fff":B.purple,fontSize:14,fontFamily:font}}>{isDLL?"DLL":"SLL"}</button>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {(activeTab==="insert"||activeTab==="search")&&<input type="number" className="sb-input" value={inputVal} onChange={e=>setIV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="Value..." style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink,minWidth:80}}/>}
            {(activeTab==="insert"||activeTab==="delete")&&<input type="number" className="sb-input" value={idxVal} onChange={e=>setIdx(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="Index (0=head)..." style={{width:120,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>}
            <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${activeTab==="delete"?B.rust:B.brown}`,fontSize:16,background:activeTab==="delete"?B.rust:B.brown,color:"#fff",fontFamily:font,whiteSpace:"nowrap"}}>Go</button>
          </div>
        </div>

        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}
        {displayPC?.length>0&&<div style={{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"}}><div style={{fontSize:12,color:"#8a6d20",marginBottom:3}}>Pointer changes:</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{displayPC.map((p,i)=> <span key={i} style={{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"}}>{p.label}</span>)}</div></div>}

        {/* STEP CONTROLS */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3}}>{steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}><div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?B.brown:i<stepIdx?B.olive:B.paperBorder,transition:"all 0.3s"}}/>{i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.brown,fontWeight:700,background:B.brownLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.brown}44`}}>{steps[i].tag}</div>}</div>))}</div>
          <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.brownLight,color:playing?B.brownDark:B.brown}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setSI(-1);setMsg("");}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG LINKED LIST CANVAS */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"hidden",position:"relative",backgroundImage:gP}}>
          <svg width="100%" height={SH} viewBox={`0 0 ${W} ${SH}`} style={{display:"block"}}>
            <defs>
              <linearGradient id="llg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></linearGradient>
              <linearGradient id="llhg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></linearGradient>
              <linearGradient id="lldg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={nT.danger[0]}/><stop offset="100%" stopColor={nT.danger[1]}/></linearGradient>
              <filter id="llf"><feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.1"/></filter>
              <marker id="ah" viewBox="0 0 10 7" refX="10" refY="3.5" markerWidth="8" markerHeight="6" orient="auto-start-reverse"><polygon points="0 0, 10 3.5, 0 7" fill={nT.edge}/></marker>
              <marker id="ahHL" viewBox="0 0 10 7" refX="10" refY="3.5" markerWidth="8" markerHeight="6" orient="auto-start-reverse"><polygon points="0 0, 10 3.5, 0 7" fill="#e8a838"/></marker>
            </defs>
            {/* Head label */}
            {displayNodes.length>0&&<text x={startX+nodeW/2} y={SH/2-nodeH/2-12} textAnchor="middle" fill="#e8a838" fontSize={14} fontWeight={700} fontFamily={font}>head</text>}
            {/* Nodes */}
            {displayNodes.map((n,i)=>{
              const x=startX+i*(nodeW+arrowW+gap);const y=SH/2-nodeH/2;
              const isHL=i===displayHL;const isTrace=i<=displayTrace&&displayTrace>=0;
              const fill=isHL?"url(#llhg)":isTrace?"#e8a83833":"url(#llg)";
              const stroke=isHL?"#e8a838":isTrace?"#e8a838":nT.edge;
              return <g key={n.id||i} className="sb-cell">
                {/* Node box: value | next */}
                <rect x={x} y={y} width={nodeW} height={nodeH} rx={8} fill={fill} stroke={stroke} strokeWidth={isHL||isTrace?2.5:2} filter="url(#llf)"/>
                {/* Divider line */}
                <line x1={x+nodeW*0.65} y1={y} x2={x+nodeW*0.65} y2={y+nodeH} stroke={stroke} strokeWidth={1}/>
                <text x={x+nodeW*0.32} y={y+nodeH/2+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={18} fontWeight={700} fontFamily={font}>{n.v}</text>
                <text x={x+nodeW*0.82} y={y+nodeH/2+1} textAnchor="middle" dominantBaseline="central" fill="rgba(255,255,255,0.6)" fontSize={10} fontFamily={font}>{i<displayNodes.length-1?"→":"∅"}</text>
                {/* Arrow to next node */}
                {i<displayNodes.length-1&&<line x1={x+nodeW+2} y1={y+nodeH/2} x2={x+nodeW+arrowW+gap-4} y2={y+nodeH/2} stroke={isTrace&&i<displayTrace?"#e8a838":nT.edge} strokeWidth={2} markerEnd={isTrace&&i<displayTrace?"url(#ahHL)":"url(#ah)"}/>}
                {/* DLL prev arrow */}
                {isDLL&&i>0&&<line x1={x-2} y1={y+nodeH/2+8} x2={x-arrowW-gap+4} y2={y+nodeH/2+8} stroke={nT.edge} strokeWidth={1.5} strokeDasharray="4 2" markerEnd="url(#ah)"/>}
                {/* Index label */}
                <text x={x+nodeW/2} y={y+nodeH+16} textAnchor="middle" fill={B.pencil} fontSize={13} fontWeight={600} fontFamily={font}>{i}</text>
              </g>;
            })}
            {/* Null at end */}
            {displayNodes.length>0&&(()=>{const x=startX+displayNodes.length*(nodeW+arrowW+gap)-arrowW-gap+nodeW+arrowW+10;return <text x={x} y={SH/2+4} textAnchor="start" fill={B.pencil} fontSize={16} fontFamily={font}>null</text>;})()}
            {displayNodes.length===0&&<text x={W/2} y={SH/2} textAnchor="middle" fill={B.pencil} fontSize={20} fontFamily={font}>Empty list — insert values to begin</text>}
          </svg>
        </div>

        {/* LEGEND */}
        <div style={{display:"flex",flexWrap:"wrap",gap:16,marginTop:14,justifyContent:"center"}}>
          {[{c:nT.normal[1],l:"Node [value|next]"},{c:"#e8a838",l:"Highlighted/Trace"},{c:nT.highlight[1],l:"Inserted/Found"}].map((x,i)=> <div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:16,color:B.pencil}}><div style={{width:20,height:16,borderRadius:4,background:x.c}}/>{x.l}</div>)}
        </div>

        {/* REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>Linked List Operations Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Insert at Head",s:"O(1)",d:"Create node, point to old head, update head. No traversal.",c:B.olive,bg:B.oliveLight},
              {t:"Insert at Index",s:"O(n)",d:"Traverse to index-1, rewire next pointers. DLL also updates prev.",c:B.brown,bg:B.brownLight},
              {t:"Delete",s:"O(n)",d:"Traverse to node before target, rewire around it. Head delete is O(1).",c:B.rust,bg:B.rustLight},
              {t:"Reverse",s:"O(n)",d:"Three-pointer technique: prev, current, next. Flip each pointer.",c:B.purple,bg:B.purpleLight},
            ].map((r,i)=> <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:16,fontWeight:700,color:B.ink}}>{r.t}</span><span style={{fontSize:15,fontWeight:700,color:r.c,padding:"2px 10px",borderRadius:8,border:`2px solid ${r.c}44`}}>{r.s}</span></div>
              <p style={{margin:0,fontSize:14,color:B.pencil}}>{r.d}</p></div>)}
          </div>
        </div>

        {/* QUICK DEMOS */}
        <div style={{...ppr,marginTop:14,padding:"12px 16px",backgroundImage:gP}}>
          <div style={{fontSize:15,color:B.pencil,marginBottom:8}}>Quick demos:</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {[{l:"Insert at head",f:()=>{pushH();let h=null;[30,20,10].forEach(v=>{h=new LLNode(v,h);});setHead(h);setAT("insert");setIV("5");setIdx("0");setMsg("Click Go to insert 5 at head");}},
              {l:"Insert at tail",f:()=>{pushH();let h=null;[30,20,10].forEach(v=>{h=new LLNode(v,h);});setHead(h);setAT("insert");setIV("40");setIdx("3");setMsg("Click Go to insert 40 at tail (index 3)");}},
              {l:"Reverse list",f:()=>{pushH();let h=null;[50,40,30,20,10].forEach(v=>{h=new LLNode(v,h);});setHead(h);setAT("reverse");setMsg("Click Go to reverse 10→20→30→40→50");}},
            ].map((s,i)=> <button key={i} onClick={s.f} className="sb-btn sb-btn-ghost" style={{padding:"6px 12px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:14,"--btn-accent":B.brown,"--btn-hover-bg":B.brownLight}}><b>{s.l}</b></button>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══════════════════════════════════════════════════════
// HEAP SANDBOX (Min/Max with dual tree+array view)
// ═══════════════════════════════════════════════════════

// ═══ HEAP SANDBOX ══════════════════════════════════=
function HeapLab({onBack,font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK}){
  const [arr,setArr]=useState([]);
  const dd=useDropdowns();
  const [isMin,setIsMin]=useState(true);
  const [inputVal,setIV]=useState("");
  const [batchVal,setBV]=useState("");
  const [activeTab,setAT]=useState("insert");
  const sp=useStepPlayer();
  const {steps,setSteps,stepIdx,msg,setMsg,playing,playRef,goToStep,next,prev,play,clearSteps}=sp;const setSI=sp.setSI;

  const ppr=pprStyle(nT);

  const cmp=(a,b)=>isMin?a<b:a>b; // true if a should be above b
  const parent=i=>Math.floor((i-1)/2);
  const leftC=i=>2*i+1, rightC=i=>2*i+2;

  const mkHS=(a,label,tag,hl={},swapPair=null,pc=null)=>({arr:[...a],label,tag:tag||"",highlight:hl,swapPair,ptrChanges:pc});

  const pushH=()=>setHist(h=>[...h.slice(-19),[...arr]]);
  const doUndo=()=>{if(!history.length)return;setArr(history[history.length-1]);setHist(h=>h.slice(0,-1));setSteps([]);setSI(-1);setMsg("Undone!");};

  // ── INSERT (bubble up) ──
  const doInsert=()=>{
    const v=parseInt(inputVal);if(isNaN(v)){setMsg("Enter a value");return;}
    pushH();const st=[];const a=[...arr,v];const last=a.length-1;
    st.push(mkHS(arr,`Heap before inserting ${v}`,"Before"));
    const hl0={};hl0[last]="#e8a838";
    st.push(mkHS(a,`Added ${v} at index ${last} (end of array).`,"Add",hl0));
    // Bubble up
    let i=last;const wa=[...a];
    while(i>0){
      const p=parent(i);
      if(cmp(wa[i],wa[p])){
        const hl={};hl[i]="#e8a838";hl[p]=B.rust;
        st.push(mkHS([...wa],`${wa[i]} ${isMin?"<":">"} parent ${wa[p]} at index ${p}. Swap!`,"Bubble",hl,[i,p],[{label:`swap(arr[${i}], arr[${p}])`}]));
        [wa[i],wa[p]]=[wa[p],wa[i]];i=p;
      } else {
        const hl={};hl[i]=B.olive;
        st.push(mkHS([...wa],`${wa[i]} ${isMin?"≥":"≤"} parent ${wa[parent(i)]} — heap property satisfied.`,"OK",hl));
        break;
      }
    }
    if(i===0){const hl={};hl[0]=B.olive;st.push(mkHS([...wa],`${wa[0]} bubbled to root. Done!`,"Root",hl));}
    st.push(mkHS([...wa],`Inserted ${v}. Heap size: ${wa.length}. O(log n).`,"Done ✓"));
    setArr(wa);setSteps(st);setSI(0);setMsg(st[0].label);setIV("");
  };

  // ── EXTRACT (bubble down) ──
  const doExtract=()=>{
    if(!arr.length){setMsg("Heap is empty");return;}
    pushH();const st=[];const extracted=arr[0];
    st.push(mkHS(arr,`Extracting ${isMin?"min":"max"}: ${extracted} (root).`,"Extract",{0:B.rust}));
    if(arr.length===1){st.push(mkHS([],`Extracted ${extracted}. Heap is now empty.`,"Done ✓"));setArr([]);setSteps(st);setSI(0);setMsg(st[0].label);return;}
    const wa=[...arr];wa[0]=wa[wa.length-1];wa.pop();
    const hl0={};hl0[0]="#e8a838";
    st.push(mkHS([...wa],`Moved last element ${wa[0]} to root. Now bubble down.`,"Move",hl0,[{label:`arr[0] ← ${wa[0]}`}]));
    // Bubble down
    let i=0;
    while(true){
      const l=leftC(i),r=rightC(i);let target=i;
      if(l<wa.length&&cmp(wa[l],wa[target]))target=l;
      if(r<wa.length&&cmp(wa[r],wa[target]))target=r;
      if(target===i){const hl={};hl[i]=B.olive;st.push(mkHS([...wa],`${wa[i]} satisfies heap property. Done!`,"OK",hl));break;}
      const hl={};hl[i]="#e8a838";hl[target]=B.rust;
      st.push(mkHS([...wa],`${wa[i]} ${isMin?">":"<"} child ${wa[target]} at index ${target}. Swap!`,"Sift",hl,[i,target],[{label:`swap(arr[${i}], arr[${target}])`}]));
      [wa[i],wa[target]]=[wa[target],wa[i]];i=target;
    }
    st.push(mkHS([...wa],`Extracted ${extracted}. Heap size: ${wa.length}. O(log n).`,"Done ✓"));
    setArr(wa);setSteps(st);setSI(0);setMsg(st[0].label);
  };

  // ── HEAPIFY (build heap from array) ──
  const doHeapify=()=>{
    const vals=batchVal.replace(/[^0-9,\s-]/g,"").split(/[,\s]+/).map(s=>parseInt(s.trim())).filter(n=>!isNaN(n));
    if(!vals.length){setMsg("Enter numbers");return;}
    pushH();const st=[];const wa=[...vals];
    st.push(mkHS([...wa],`Raw array: [${wa.join(",")}]. Building ${isMin?"min":"max"}-heap bottom-up.`,"Start"));
    // Bottom-up heapify
    for(let i=Math.floor(wa.length/2)-1;i>=0;i--){
      let j=i;
      while(true){
        const l=leftC(j),r=rightC(j);let t=j;
        if(l<wa.length&&cmp(wa[l],wa[t]))t=l;
        if(r<wa.length&&cmp(wa[r],wa[t]))t=r;
        if(t===j)break;
        const hl={};hl[j]="#e8a838";hl[t]=B.rust;
        st.push(mkHS([...wa],`Sift-down at index ${j}: swap ${wa[j]} ↔ ${wa[t]}`,"Sift",hl,[j,t],[{label:`swap(arr[${j}], arr[${t}])`}]));
        [wa[j],wa[t]]=[wa[t],wa[j]];j=t;
      }
    }
    st.push(mkHS([...wa],`Heap built! [${wa.join(",")}]. Build-heap is O(n), NOT O(n log n).`,"Done ✓"));
    setArr(wa);setSteps(st);setSI(0);setMsg(st[0].label);setBV("");
  };

  const handleSubmit=()=>{activeTab==="insert"?doInsert():activeTab==="extract"?doExtract():doHeapify();};
  // uses useStepPlayer hook
  const clearAll=()=>{setArr([]);setSteps([]);setSI(-1);setMsg("");};


  const curStep=stepIdx>=0&&steps[stepIdx]?steps[stepIdx]:null;
  const dArr=curStep?curStep.arr:arr;
  const dHL=curStep?curStep.highlight:{};
  const dSwap=curStep?curStep.swapPair:null;
  const dPC=curStep?curStep.ptrChanges:null;
  const W=800,SH=480;

  // Tree layout positions for heap
  const treePos=(i,depth,totalDepth)=>{
    const level=Math.floor(Math.log2(i+1));
    const posInLevel=i-Math.pow(2,level)+1;
    const nodesInLevel=Math.pow(2,level);
    const xSpan=700;
    const x=50+xSpan*(posInLevel+0.5)/nodesInLevel;
    const y=40+level*70;
    return {x,y};
  };

  // Array cell dimensions
  const aCellW=48,aCellH=34,aStartX=50,aY=SH-70;

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>

      {/* HEADER */}
      <div style={{background:"#c45c5c",padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"3px solid #a04040",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fce8e2" strokeWidth="2" strokeLinecap="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>
          <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Heap Lab</div><div style={{fontSize:12,color:"#fce8e2"}}>Cosi21A Sandbox</div></div>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
          <SharedDropdown open={dd.fontOpen} setOpen={dd.setFO} value={fontKey} options={FONTS} onChange={setFK} label="Font" font={font} nT={nT}/>
          <SharedDropdown open={dd.themeOpen} setOpen={dd.setTO} value={themeKey} options={NODE_THEMES} onChange={setTK} label="Theme" font={font} nT={nT}/>
          <SharedDropdown open={dd.gridOpen} setOpen={dd.setGO} value={gridKey} options={GRIDS} onChange={setGK} label="Grid" font={font} nT={nT}/>
          <div style={{width:1,height:24,background:"#b06050"}}/>
          <button onClick={doUndo} disabled={!history.length} className="sb-btn" style={{...hdrBtn(B.rustLight,B.rust),opacity:history.length?1:0.4}}>Undo</button>
          <button onClick={()=>{pushH();setArr(isMin?[3,5,8,10,15,12,20]:[20,15,12,10,5,8,3]);setSteps([]);setSI(-1);setMsg(`Loaded ${isMin?"min":"max"}-heap preset`);}} className="sb-btn" style={hdrBtn(B.rustLight,B.rust)}>Preset</button>
          <button onClick={()=>{pushH();clearAll();}} className="sb-btn" style={hdrBtn(B.brownLight,B.brownDark)}>Clear</button>
        </div>
      </div>

      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        {/* STATS */}
        <div style={{display:"flex",gap:8,marginBottom:12,justifyContent:"center",flexWrap:"wrap"}}>
          {[{l:"Size",v:dArr.length,bg:B.rustLight,c:B.rust},{l:isMin?"Min":"Max",v:dArr.length?dArr[0]:"—",bg:B.oliveLight,c:B.olive},{l:"Height",v:dArr.length?Math.floor(Math.log2(dArr.length))+1:0,bg:B.brownLight,c:B.brownDark},{l:"Type",v:isMin?"Min-Heap":"Max-Heap",bg:B.purpleLight,c:B.purple},{l:"Step",v:steps.length>0?`${stepIdx+1}/${steps.length}`:"—",bg:B.purpleLight,c:B.purple}].map((s,i)=>
            <div key={i} style={{background:s.bg,borderRadius:12,padding:"8px 14px",border:`2px solid ${s.c}33`,display:"flex",alignItems:"center",gap:6,minWidth:70}}><div><div style={{fontSize:18,fontWeight:700,color:s.c,lineHeight:1}}>{s.v}</div><div style={{fontSize:11,color:B.pencil}}>{s.l}</div></div></div>)}
        </div>

        {/* INPUT */}
        <div style={{...ppr,backgroundImage:gP}}>
          <div style={{display:"flex",gap:0,marginBottom:12,alignItems:"center",flexWrap:"wrap"}}>
            {["insert","extract","heapify"].map(t=>(<button key={t} onClick={()=>setAT(t)} className="sb-btn sb-tab" style={{padding:"7px 16px",fontSize:14,border:`2px solid ${B.rust}`,borderRadius:t==="insert"?"12px 0 0 12px":t==="heapify"?"0 12px 12px 0":"0",background:activeTab===t?B.rust:nT.paper,color:activeTab===t?"#fff":B.ink,fontFamily:font}}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>))}
            <button onClick={()=>{setIsMin(!isMin);setMsg(isMin?"Switched to Max-Heap":"Switched to Min-Heap");}} className="sb-btn" style={{marginLeft:12,padding:"7px 14px",borderRadius:12,border:`2px solid ${B.purple}`,background:isMin?nT.paper:B.purple,color:isMin?B.purple:"#fff",fontSize:14,fontFamily:font}}>{isMin?"Min":"Max"}</button>
          </div>
          {activeTab==="heapify"?(<div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              <input type="text" className="sb-input" value={batchVal} onChange={e=>setBV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")doHeapify();}} placeholder="e.g. 15, 10, 20, 8, 12" style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>
              <button onClick={doHeapify} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${B.rust}`,fontSize:16,background:B.rust,color:"#fff",fontFamily:font}}>Build Heap</button>
            </div>
            <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
              {["15 10 20 8 12 25 3","50 30 40 10 20 35 45","1 2 3 4 5 6 7"].map((s,i)=> <button key={i} onClick={()=>setBV(s)} className="sb-btn sb-btn-ghost" style={{padding:"4px 10px",borderRadius:8,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontFamily:font,fontSize:13,"--btn-accent":B.rust,"--btn-hover-bg":B.rustLight}}>{s}</button>)}
            </div>
          </div>):(<div style={{display:"flex",gap:8,alignItems:"center"}}>
            {activeTab==="insert"&&<input type="number" className="sb-input" value={inputVal} onChange={e=>setIV(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleSubmit();}} placeholder="Value..." style={{flex:1,padding:"10px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink}}/>}
            <button onClick={handleSubmit} className="sb-btn sb-btn-primary" style={{padding:"10px 22px",borderRadius:12,border:`2px solid ${B.rust}`,fontSize:16,background:B.rust,color:"#fff",fontFamily:font}}>{activeTab==="insert"?"Insert":"Extract "+(isMin?"Min":"Max")}</button>
          </div>)}
        </div>

        {msg&&<div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:4,padding:"8px 16px",marginTop:8,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink}}>{msg}</span></div>}
        {dPC?.length>0&&<div style={{background:"#ffe8a0",border:"2px solid #e8d080",borderRadius:4,padding:"6px 12px",marginTop:6,transform:"rotate(0.4deg)"}}><div style={{fontSize:12,color:"#8a6d20",marginBottom:3}}>Operations:</div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{dPC.map((p,i)=> <span key={i} style={{fontSize:15,color:B.ink,background:"#fff8e0",padding:"2px 8px",borderRadius:6,border:"1.5px solid #e8d080"}}>{p.label}</span>)}</div></div>}

        {/* STEP CONTROLS */}
        {steps.length>0&&<div style={{...ppr,padding:"8px 14px",marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
          <button onClick={prev} disabled={stepIdx<=0} className="sb-btn" style={sBtn(stepIdx<=0,font)}>← Prev</button>
          <div style={{display:"flex",alignItems:"center",gap:3}}>{steps.map((_,i)=>(<div key={i} onClick={()=>goToStep(i)} title={steps[i].tag||`Step ${i+1}`} className="sb-dot" style={{position:"relative"}}><div style={{width:i===stepIdx?26:10,height:10,borderRadius:5,background:i===stepIdx?B.rust:i<stepIdx?B.brown:B.paperBorder,transition:"all 0.3s"}}/>{i===stepIdx&&steps[i].tag&&<div style={{position:"absolute",bottom:14,left:"50%",transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:10,color:B.rust,fontWeight:700,background:B.rustLight,padding:"1px 6px",borderRadius:4,border:`1px solid ${B.rust}44`}}>{steps[i].tag}</div>}</div>))}</div>
          <button onClick={next} disabled={stepIdx>=steps.length-1} className="sb-btn" style={sBtn(stepIdx>=steps.length-1,font)}>Next →</button>
          <div style={{width:1,height:20,background:B.paperBorder}}/>
          <button onClick={play} className="sb-btn" style={{...sBtn(false,font),background:playing?B.tape:B.rustLight,color:playing?B.brownDark:B.rust}}>{playing?"Pause":"Play"}</button>
          <button className="sb-btn" onClick={()=>{setSteps([]);setSI(-1);setMsg("");}} style={sBtn(false,font)}>✕</button>
        </div>}

        {/* SVG DUAL VIEW: Tree + Array */}
        <div style={{...ppr,marginTop:10,padding:0,overflow:"hidden",position:"relative",backgroundImage:gP}}>
          <svg width="100%" height={SH} viewBox={`0 0 ${W} ${SH}`} style={{display:"block"}}>
            <defs>
              <radialGradient id="hng" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.normal[0]}/><stop offset="100%" stopColor={nT.normal[1]}/></radialGradient>
              <radialGradient id="hhg" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.highlight[0]}/><stop offset="100%" stopColor={nT.highlight[1]}/></radialGradient>
              <radialGradient id="hdg" cx="35%" cy="30%"><stop offset="0%" stopColor={nT.danger[0]}/><stop offset="100%" stopColor={nT.danger[1]}/></radialGradient>
              <filter id="hf"><feDropShadow dx="1" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.12"/></filter>
            </defs>
            {/* ── TREE VIEW (top) ── */}
            <text x={W/2} y={20} textAnchor="middle" fill={B.ink} fontSize={16} fontWeight={700} fontFamily={font}>{isMin?"Min":"Max"}-Heap (Tree View)</text>
            {/* Edges */}
            {dArr.map((_,i)=>{
              const pos=treePos(i);
              if(leftC(i)<dArr.length){const cp=treePos(leftC(i));return <line key={`l${i}`} x1={pos.x} y1={pos.y} x2={cp.x} y2={cp.y} stroke={nT.edge} strokeWidth={2}/>;}return null;
            })}
            {dArr.map((_,i)=>{
              const pos=treePos(i);
              if(rightC(i)<dArr.length){const cp=treePos(rightC(i));return <line key={`r${i}`} x1={pos.x} y1={pos.y} x2={cp.x} y2={cp.y} stroke={nT.edge} strokeWidth={2}/>;}return null;
            })}
            {/* Nodes */}
            {dArr.map((v,i)=>{
              const pos=treePos(i);const hlC=dHL[i];const isSwap=dSwap&&(dSwap[0]===i||dSwap[1]===i);
              const fill=hlC===B.rust?"url(#hdg)":hlC===B.olive?"url(#hng)":hlC?"url(#hhg)":"url(#hng)";
              return <g key={i} className="sb-cell">
                {isSwap&&<circle cx={pos.x} cy={pos.y} r={24} fill="none" stroke="#e8a838" strokeWidth={2.5} strokeDasharray="5 3"/>}
                <circle cx={pos.x} cy={pos.y} r={20} fill={fill} filter="url(#hf)" stroke={nT.paper} strokeWidth={2}/>
                <text x={pos.x} y={pos.y+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={15} fontWeight={700} fontFamily={font}>{v}</text>
              </g>;
            })}
            {dArr.length===0&&<text x={W/2} y={180} textAnchor="middle" fill={B.pencil} fontSize={18} fontFamily={font}>Empty heap</text>}

            {/* ── ARRAY VIEW (bottom) ── */}
            <text x={W/2} y={aY-20} textAnchor="middle" fill={B.ink} fontSize={14} fontWeight={700} fontFamily={font}>Array View</text>
            <text x={W/2} y={aY-6} textAnchor="middle" fill={B.pencil} fontSize={11} fontFamily={font}>parent=floor((i-1)/2)  left=2i+1  right=2i+2</text>
            {Array.from({length:Math.max(dArr.length,8)}).map((_,i)=>{
              const x=aStartX+i*(aCellW+3);const filled=i<dArr.length;const hlC=dHL[i];
              return <g key={i} className="sb-cell">
                <rect x={x} y={aY} width={aCellW} height={aCellH} rx={6} fill={hlC||(filled?"url(#hng)":"none")} stroke={filled?nT.edge:B.paperBorder} strokeWidth={filled?2:1.5} strokeDasharray={filled?"":"4 3"} filter={filled?"url(#hf)":"none"}/>
                {filled&&<text x={x+aCellW/2} y={aY+aCellH/2+1} textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize={14} fontWeight={700} fontFamily={font}>{dArr[i]}</text>}
                <text x={x+aCellW/2} y={aY+aCellH+14} textAnchor="middle" fill={B.pencil} fontSize={11} fontFamily={font}>{i}</text>
              </g>;
            })}
            {/* Connecting lines: tree node to array cell */}
            {dArr.map((_,i)=>{
              const tp=treePos(i);const ax=aStartX+i*(aCellW+3)+aCellW/2;
              return <line key={`c${i}`} x1={tp.x} y1={tp.y+20} x2={ax} y2={aY} stroke={B.paperBorder} strokeWidth={1} strokeDasharray="3 3" opacity={0.4}/>;
            })}
          </svg>
        </div>

        {/* REFERENCE */}
        <div style={{marginTop:20}}><h3 style={{fontSize:20,fontWeight:700,color:B.ink,marginBottom:10}}>Heap Operations Reference</h3>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[{t:"Insert (Bubble Up)",s:"O(log n)",d:"Add at end, swap upward while violating heap property.",c:B.olive,bg:B.oliveLight},
              {t:"Extract Min/Max",s:"O(log n)",d:"Remove root, move last to root, sift down.",c:B.rust,bg:B.rustLight},
              {t:"Build Heap",s:"O(n)",d:"Bottom-up heapify. NOT O(n log n) — tighter analysis.",c:B.purple,bg:B.purpleLight},
              {t:"Index Formulas",s:"O(1)",d:"Parent: floor((i-1)/2). Left: 2i+1. Right: 2i+2.",c:B.brown,bg:B.brownLight},
            ].map((r,i)=> <div key={i} style={{background:r.bg,borderRadius:12,padding:14,border:`2px solid ${r.c}33`}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:16,fontWeight:700,color:B.ink}}>{r.t}</span><span style={{fontSize:15,fontWeight:700,color:r.c,padding:"2px 10px",borderRadius:8,border:`2px solid ${r.c}44`}}>{r.s}</span></div>
              <p style={{margin:0,fontSize:14,color:B.pencil}}>{r.d}</p></div>)}
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}


// ═══ HOME SCREEN ═════════════════════════════════════
const LABS=[
  {id:"avl",title:"AVL Tree",desc:"Rotations, subtree labels, pointer changes, batch mode.",lec:"Lec 16",cat:"Trees",anim:"sb-ico-wiggle",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M12 22v-7"/><path d="M17 13c0-4-2.5-6-5-8-2.5 2-5 4-5 8a5 5 0 0 0 10 0z"/></svg>,color:"#5c6b4f",bg:"#e8ede4",ready:true},
  {id:"bintree",title:"Binary Tree",desc:"Free-form builder. Traversals, tree properties.",lec:"Lec 14",cat:"Trees",anim:"sb-ico-float",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="6" r="3"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M10 8.5L7 15.5"/><path d="M14 8.5l3 7"/></svg>,color:"#4a8c7e",bg:"#e0f0ec",ready:true},
  {id:"bst",title:"BST",desc:"Insert, delete, search, traversals with path tracing.",lec:"Lec 14-15",cat:"Trees",anim:"sb-ico-pulse",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="5" r="3"/><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M10 7.5L7.5 14.5"/><path d="M14 7.5l2.5 7"/></svg>,color:"#7b68ae",bg:"#eeebf6",ready:true},
  {id:"heap",title:"Heaps",desc:"Min/max-heap. Dual tree + array view. Heapify.",lec:"Lec 17-18",cat:"Trees",anim:"sb-ico-bounce",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>,color:"#c45c5c",bg:"#fce4e4",ready:true},
  {id:"array",title:"Array",desc:"Insert, delete, search, access. Element shifting.",lec:"Lec 3-4",cat:"Linear",anim:"sb-ico-float",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><rect x="3" y="8" width="5" height="8" rx="1"/><rect x="10" y="8" width="5" height="8" rx="1"/><rect x="17" y="8" width="5" height="8" rx="1"/></svg>,color:"#5883a8",bg:"#e2edf4",ready:true},
  {id:"stack",title:"Stack",desc:"Push, pop, peek. LIFO + expression eval + brackets.",lec:"Lec 4-5",cat:"Linear",anim:"sb-ico-bounce",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M4 20h16"/><rect x="6" y="4" width="12" height="16" rx="2" fill="none"/><path d="M10 10h4"/><path d="M10 14h4"/></svg>,color:"#8b6d4f",bg:"#f5e8d8",ready:true},
  {id:"queue",title:"Queue",desc:"Enqueue, dequeue. Linear + circular mode.",lec:"Lec 5",cat:"Linear",anim:"sb-ico-wiggle",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14"/><path d="M16 8l4 4-4 4"/><path d="M8 8L4 12l4 4"/><rect x="2" y="6" width="20" height="12" rx="3" fill="none"/></svg>,color:"#c4956a",bg:"#f8edd8",ready:true},
  {id:"linkedlist",title:"Linked List",desc:"Singly + doubly. Insert, delete, reverse.",lec:"Lec 6-8",cat:"Linear",anim:"sb-ico-pulse",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12h8"/><path d="M14 9l3 3-3 3"/></svg>,color:"#d4816b",bg:"#fce8e2",ready:true},
];
const CATS=["Trees","Linear"];

function HomeScreen({onSelectLab,mode,setMode}){
  const [search,setSearch]=useState("");
  const filtered=LABS.filter(l=>l.title.toLowerCase().includes(search.toLowerCase())||l.desc.toLowerCase().includes(search.toLowerCase())||l.lec.toLowerCase().includes(search.toLowerCase()));
  const STUDY_CARDS=[
    {id:"formulas",title:"Formula Sheet",desc:"Every formula and complexity, searchable by topic. Quick links to sandbox demos.",color:"#4a8c7e",bg:"#e0f0ec",anim:"sb-ico-float",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M4 4h16v16H4z"/><path d="M8 8h8"/><path d="M8 12h5"/><path d="M8 16h8"/></svg>},
    {id:"complexity",title:"Complexity Table",desc:"Big-O cheat sheet. All structures × operations, color-coded.",color:"#5883a8",bg:"#e2edf4",anim:"sb-ico-pulse",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M3 3v18h18"/><path d="M7 16l4-6 4 3 4-7"/></svg>},
    {id:"pseudocode",title:"Pseudocode Library",desc:"Step-through pseudocode for every algorithm. Keywords highlighted.",color:"#7b68ae",bg:"#eeebf6",anim:"sb-ico-wiggle",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M8 6l-4 6 4 6"/><path d="M16 6l4 6-4 6"/><path d="M14 4l-4 16"/></svg>},
    {id:"flashcards",title:"Flashcards",desc:"Exam practice. Flip cards with complexity, conceptual, and trace questions.",color:"#c45c5c",bg:"#fce4e4",anim:"sb-ico-bounce",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 8v4"/><circle cx="12" cy="16" r="1"/></svg>},
  ];
  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:"'Patrick Hand', cursive",color:B.ink}}>
      <link href="https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap" rel="stylesheet"/>
      <div style={{background:B.olive,padding:"24px 20px 20px",borderBottom:"3px solid #4a5a3f",textAlign:"center"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:12,marginBottom:4}}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
          <h1 style={{fontSize:36,fontWeight:900,color:"#fff",margin:0,paintOrder:"stroke fill",WebkitTextStroke:"4.5px #2d2a26",letterSpacing:"0.5px"}}>Cosi 21A Sandbox</h1>
        </div>
        <p style={{fontSize:18,color:"#fff",margin:"6px 0 0",fontWeight:700,paintOrder:"stroke fill",WebkitTextStroke:"2px #2d2a26"}}>Interactive data structure labs for learning and practice</p>
      </div>
      <div style={{maxWidth:1000,margin:"0 auto",padding:"20px 16px"}}>
        {/* MODE TOGGLE */}
        <div style={{display:"flex",gap:0,marginBottom:20}}>
          {[{m:"sandbox",label:"Sandbox",c:B.olive,r:"14px 0 0 14px",icon:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 3h6l2 4H7l2-4z"/><path d="M7 7v10a4 4 0 0 0 4 4h2a4 4 0 0 0 4-4V7"/><path d="M10 11h4"/></svg>},
            {m:"practice",label:"Practice",c:"#c4956a",r:"0",icon:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>},
            {m:"study",label:"Study",c:B.purple,r:"0 14px 14px 0",icon:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>},
          ].map(b=><button key={b.m} onClick={()=>setMode(b.m)} className="sb-btn sb-tab" style={{flex:1,padding:"12px 16px",fontSize:17,fontWeight:700,border:`2px solid ${b.c}`,borderRadius:b.r,background:mode===b.m?b.c:"transparent",color:mode===b.m?"#fff":b.c,fontFamily:"'Patrick Hand', cursive",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>{b.icon}{b.label}</button>)}
        </div>

        {mode==="sandbox"?<>
          <div style={{marginBottom:16}}><input type="text" className="sb-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search labs or lecture number (e.g. Lec 14)..." style={{width:"100%",padding:"14px 20px",borderRadius:14,border:`2px solid ${B.paperBorder}`,fontSize:18,fontFamily:"'Patrick Hand', cursive",outline:"none",background:"#faf6ee",color:B.ink,boxSizing:"border-box"}} onFocus={e=>e.target.style.borderColor=B.olive} onBlur={e=>e.target.style.borderColor=B.paperBorder}/></div>
          {CATS.map(cat=>{const cl=filtered.filter(l=>l.cat===cat);if(!cl.length)return null;return <div key={cat} style={{marginBottom:20}}>
            <h2 style={{fontSize:20,fontWeight:700,color:B.ink,margin:"0 0 10px",display:"flex",alignItems:"center",gap:8}}>{cat==="Trees"?<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={B.olive} strokeWidth="2"><path d="M12 22v-7"/><path d="M17 13c0-4-2.5-6-5-8-2.5 2-5 4-5 8a5 5 0 0 0 10 0z"/></svg>:<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={B.brown} strokeWidth="2"><path d="M3 12h18"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="12" r="2"/></svg>}{cat} Structures</h2>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:12}}>{cl.map(lab=>(<div key={lab.id} onClick={e=>onSelectLab(lab.id,e.clientX,e.clientY,lab.color)} className="sb-card sb-card-ready" style={{background:lab.bg,borderRadius:14,border:`2px solid ${lab.color}44`,overflow:"hidden",cursor:"pointer",boxShadow:"0 2px 8px rgba(61,54,48,0.08)","--card-accent":lab.color}}>
              <div style={{background:lab.color,padding:"10px 14px",display:"flex",alignItems:"center",gap:8}}><div className={`sb-ico-wrap ${lab.anim||""}`} style={{background:"rgba(255,255,255,0.2)",borderRadius:8,width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{lab.icon}</div><div style={{flex:1,minWidth:0}}><div style={{fontSize:17,fontWeight:700,color:"#fff",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{lab.title}</div><div style={{fontSize:11,color:"rgba(255,255,255,0.75)"}}>{lab.lec}</div></div></div>
              <div style={{padding:"10px 14px"}}><p style={{margin:0,fontSize:13,color:B.pencil,lineHeight:1.4}}>{lab.desc}</p><div style={{marginTop:8,display:"flex",alignItems:"center",gap:4,color:lab.color,fontSize:13,fontWeight:600}}>Open <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg></div></div>
            </div>))}</div></div>;})}
          {filtered.length===0&&<div style={{textAlign:"center",padding:40,color:B.pencil,fontSize:18}}>No labs match your search.</div>}
        </>:mode==="practice"?<>
          {/* PRACTICE MODE HUB */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            {[{id:"pseudocode",title:"Pseudocode Practice",desc:"Write pseudocode solutions to real course problems. Progressive hints, solution reveal, self-grading.",color:"#c4956a",bg:"#f8edd8",anim:"sb-ico-wiggle",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M8 6l-4 6 4 6"/><path d="M16 6l4 6-4 6"/></svg>},
              {id:"complexity",title:"Complexity Analysis",desc:"Analyze Big-O for code fragments from problem sets. Multiple choice with instant feedback.",color:"#5883a8",bg:"#e2edf4",anim:"sb-ico-pulse",icon:<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M3 3v18h18"/><path d="M7 16l4-6 4 3 4-7"/></svg>},
            ].map(sc=>(<div key={sc.id} onClick={e=>onSelectLab("practice:"+sc.id,e.clientX,e.clientY,sc.color)} className="sb-card sb-card-ready" style={{background:sc.bg,borderRadius:14,border:`2px solid ${sc.color}44`,overflow:"hidden",cursor:"pointer",boxShadow:"0 2px 8px rgba(61,54,48,0.08)","--card-accent":sc.color}}>
              <div style={{background:sc.color,padding:"14px 18px",display:"flex",alignItems:"center",gap:10}}><div className={`sb-ico-wrap ${sc.anim}`} style={{background:"rgba(255,255,255,0.2)",borderRadius:10,width:42,height:42,display:"flex",alignItems:"center",justifyContent:"center"}}>{sc.icon}</div><span style={{fontSize:20,fontWeight:700,color:"#fff"}}>{sc.title}</span></div>
              <div style={{padding:"14px 18px",minHeight:60}}><p style={{margin:0,fontSize:15,color:B.pencil,lineHeight:1.5}}>{sc.desc}</p><div style={{marginTop:10,display:"flex",alignItems:"center",gap:4,color:sc.color,fontSize:15,fontWeight:600}}>Start <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg></div></div>
            </div>))}
          </div>
        </>:<>
          {/* STUDY MODE HUB */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            {STUDY_CARDS.map(sc=>(<div key={sc.id} onClick={e=>onSelectLab("study:"+sc.id,e.clientX,e.clientY,sc.color)} className="sb-card sb-card-ready" style={{background:sc.bg,borderRadius:14,border:`2px solid ${sc.color}44`,overflow:"hidden",cursor:"pointer",boxShadow:"0 2px 8px rgba(61,54,48,0.08)","--card-accent":sc.color}}>
              <div style={{background:sc.color,padding:"14px 18px",display:"flex",alignItems:"center",gap:10}}><div className={`sb-ico-wrap ${sc.anim}`} style={{background:"rgba(255,255,255,0.2)",borderRadius:10,width:42,height:42,display:"flex",alignItems:"center",justifyContent:"center"}}>{sc.icon}</div><span style={{fontSize:20,fontWeight:700,color:"#fff"}}>{sc.title}</span></div>
              <div style={{padding:"14px 18px",minHeight:60}}><p style={{margin:0,fontSize:15,color:B.pencil,lineHeight:1.5}}>{sc.desc}</p><div style={{marginTop:10,display:"flex",alignItems:"center",gap:4,color:sc.color,fontSize:15,fontWeight:600}}>Open <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg></div></div>
            </div>))}
          </div>
        </>}
        <Footer/>
      </div>
    </div>);
}

// ═══ FORMULA SHEET ═══════════════════════════════════
const FORMULAS=[
  {cat:"Array",color:"#5883a8",items:[{f:"Access",c:"O(1)",d:"Direct index jump, no traversal"},{f:"Search",c:"O(n)",d:"Linear scan, worst case checks all"},{f:"Insert",c:"O(n)",d:"Shift elements right from index"},{f:"Delete",c:"O(n)",d:"Shift elements left to fill gap"},{f:"Append",c:"O(1)",d:"Add at end, no shift (amortized)"}]},
  {cat:"Stack",color:B.brownDark,items:[{f:"Push",c:"O(1)",d:"Add to top"},{f:"Pop",c:"O(1)",d:"Remove from top (LIFO)"},{f:"Peek",c:"O(1)",d:"View top without removing"},{f:"isEmpty",c:"O(1)",d:"Check size == 0"}]},
  {cat:"Queue",color:"#c4956a",items:[{f:"Enqueue",c:"O(1)",d:"Add at rear"},{f:"Dequeue",c:"O(1)",d:"Remove from front (FIFO)"},{f:"Circular rear",c:"(front + size) % cap",d:"Wrap-around index formula"},{f:"Full condition",c:"size == capacity",d:"Circular queue full check"},{f:"Empty condition",c:"size == 0",d:"Circular queue empty check"}]},
  {cat:"Linked List",color:"#d4816b",items:[{f:"Insert at head",c:"O(1)",d:"No traversal, rewire head"},{f:"Insert at index",c:"O(n)",d:"Traverse to index-1"},{f:"Delete head",c:"O(1)",d:"head = head.next"},{f:"Delete at index",c:"O(n)",d:"Traverse to node before target"},{f:"Search",c:"O(n)",d:"Sequential access only"},{f:"Access by index",c:"O(n)",d:"Must traverse (vs Array O(1))"}]},
  {cat:"BST",color:"#7b68ae",items:[{f:"Insert",c:"O(h)",d:"h=height. log(n) balanced, n degenerate"},{f:"Delete",c:"O(h)",d:"3 cases: leaf, 1 child, 2 children"},{f:"Search",c:"O(h)",d:"Compare, go left/right each level"},{f:"Inorder",c:"O(n)",d:"Left→Root→Right = sorted order"},{f:"Preorder",c:"O(n)",d:"Root→Left→Right"},{f:"Postorder",c:"O(n)",d:"Left→Right→Root"},{f:"Min/Max",c:"O(h)",d:"Follow left/right pointers to leaf"}]},
  {cat:"AVL Tree",color:"#5c6b4f",items:[{f:"Balance Factor",c:"BF = h(L) - h(R)",d:"Must be -1, 0, or 1"},{f:"Height",c:"1 + max(h(L), h(R))",d:"Recursive definition"},{f:"LL → Right Rotate",c:"BF>1, L.BF≥0",d:"k.right←j, j.left←Y"},{f:"RR → Left Rotate",c:"BF<-1, R.BF≤0",d:"k.left←j, j.right←Y"},{f:"LR → Double",c:"BF>1, L.BF<0",d:"Left-rot child, right-rot node"},{f:"RL → Double",c:"BF<-1, R.BF>0",d:"Right-rot child, left-rot node"},{f:"Insert/Delete/Search",c:"O(log n)",d:"Guaranteed balanced height"}]},
  {cat:"Heap",color:"#c45c5c",items:[{f:"Parent",c:"floor((i-1)/2)",d:"Array-based heap index"},{f:"Left child",c:"2i + 1",d:"Array-based heap index"},{f:"Right child",c:"2i + 2",d:"Array-based heap index"},{f:"Insert",c:"O(log n)",d:"Add end, bubble up"},{f:"Extract",c:"O(log n)",d:"Remove root, sift down"},{f:"Build heap",c:"O(n)",d:"Bottom-up. NOT O(n log n)!"},{f:"Peek",c:"O(1)",d:"Root is always min/max"}]},
  {cat:"Tree Properties",color:"#4a8c7e",items:[{f:"Full binary tree",c:"—",d:"Every node has 0 or 2 children"},{f:"Complete",c:"—",d:"All levels filled except last (left-filled)"},{f:"Perfect",c:"—",d:"Full + all leaves at same depth"},{f:"Perfect nodes",c:"2^(h+1) - 1",d:"Where h = height (root=0)"},{f:"Perfect leaves",c:"2^h",d:"Half the nodes are leaves"},{f:"Complete height",c:"floor(log₂(n))",d:"Logarithmic height guaranteed"}]},
];

function FormulaSheet({onBack,font,nT,gP}){
  const [search,setSearch]=useState("");
  const [collapsed,setCol]=useState({});
  const toggle=cat=>setCol(c=>({...c,[cat]:!c[cat]}));
  const filt=search.toLowerCase();
  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>
      <div style={{background:"#4a8c7e",padding:"10px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"3px solid #3a7060"}}>
        <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M4 4h16v16H4z"/><path d="M8 8h8"/><path d="M8 12h5"/><path d="M8 16h8"/></svg>
        <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Formula Sheet</div><div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>Cosi21A Sandbox</div></div>
      </div>
      <div style={{maxWidth:900,margin:"0 auto",padding:"16px"}}>
        <input type="text" className="sb-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search formulas..." style={{width:"100%",padding:"12px 18px",borderRadius:12,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink,boxSizing:"border-box",marginBottom:16}}/>
        {FORMULAS.map(cat=>{
          const items=cat.items.filter(i=>!filt||i.f.toLowerCase().includes(filt)||i.c.toLowerCase().includes(filt)||i.d.toLowerCase().includes(filt)||cat.cat.toLowerCase().includes(filt));
          if(!items.length)return null;
          const isCol=collapsed[cat.cat];
          return <div key={cat.cat} style={{marginBottom:14}}>
            <div onClick={()=>toggle(cat.cat)} className="sb-btn" style={{display:"flex",alignItems:"center",gap:8,padding:"10px 16px",background:cat.color,borderRadius:isCol?"12px":"12px 12px 0 0",cursor:"pointer",border:"none"}}>
              <span style={{color:"#fff",fontSize:18,fontWeight:700,flex:1}}>{cat.cat}</span>
              <span style={{color:"rgba(255,255,255,0.7)",fontSize:13}}>{items.length} formulas</span>
              <span style={{color:"#fff",fontSize:14}}>{isCol?"▶":"▼"}</span>
            </div>
            {!isCol&&<div style={{background:nT.paper,border:`2px solid ${cat.color}33`,borderTop:"none",borderRadius:"0 0 12px 12px",overflow:"hidden"}}>
              {items.map((it,i)=>(<div key={i} style={{display:"flex",alignItems:"center",padding:"10px 16px",borderBottom:i<items.length-1?`1px solid ${B.grid}`:"none",gap:12}}>
                <div style={{minWidth:140,fontFamily:"'Courier New',monospace",fontSize:14,fontWeight:700,color:cat.color}}>{it.f}</div>
                <div style={{minWidth:110,fontFamily:"'Courier New',monospace",fontSize:15,fontWeight:700,color:B.ink,background:it.c==="O(1)"?B.oliveLight:it.c.includes("log")?B.purpleLight:it.c==="O(n)"?"#fce8e2":"transparent",padding:"2px 8px",borderRadius:6}}>{it.c}</div>
                <div style={{flex:1,fontSize:14,color:B.pencil}}>{it.d}</div>
              </div>))}
            </div>}
          </div>;
        })}
        {FORMULAS.every(c=>c.items.every(i=>!(!filt||i.f.toLowerCase().includes(filt)||i.c.toLowerCase().includes(filt)||i.d.toLowerCase().includes(filt)||c.cat.toLowerCase().includes(filt))))&&<div style={{textAlign:"center",padding:40,color:B.pencil}}>No formulas match your search.</div>}
        <Footer/>
      </div>
    </div>);
}

// ═══ COMPLEXITY CHEAT SHEET ══════════════════════════
const COMPLEXITY_DATA=[
  {s:"Array",access:"O(1)",search:"O(n)",insert:"O(n)",del:"O(n)",space:"O(n)"},
  {s:"Stack",access:"O(n)",search:"O(n)",insert:"O(1)",del:"O(1)",space:"O(n)"},
  {s:"Queue",access:"O(n)",search:"O(n)",insert:"O(1)",del:"O(1)",space:"O(n)"},
  {s:"Singly LL",access:"O(n)",search:"O(n)",insert:"O(1)*",del:"O(n)",space:"O(n)"},
  {s:"Doubly LL",access:"O(n)",search:"O(n)",insert:"O(1)*",del:"O(n)",space:"O(n)"},
  {s:"BST (avg)",access:"O(log n)",search:"O(log n)",insert:"O(log n)",del:"O(log n)",space:"O(n)"},
  {s:"BST (worst)",access:"O(n)",search:"O(n)",insert:"O(n)",del:"O(n)",space:"O(n)"},
  {s:"AVL Tree",access:"O(log n)",search:"O(log n)",insert:"O(log n)",del:"O(log n)",space:"O(n)"},
  {s:"Heap",access:"O(1)**",search:"O(n)",insert:"O(log n)",del:"O(log n)",space:"O(n)"},
];
const cColor=c=>c==="O(1)"||c==="O(1)*"||c==="O(1)**"?"#5c6b4f":c.includes("log")?"#5883a8":c==="O(n)"?"#d4816b":"#c45c5c";
const cBg=c=>c==="O(1)"||c==="O(1)*"||c==="O(1)**"?"#e8ede4":c.includes("log")?"#e2edf4":c==="O(n)"?"#fce8e2":"#fce4e4";

function ComplexitySheet({onBack,font,nT}){
  const [sel,setSel]=useState(null);
  const cols=["access","search","insert","del","space"];
  const colNames=["Access","Search","Insert","Delete","Space"];
  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>
      <div style={{background:"#5883a8",padding:"10px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"3px solid #406a88"}}>
        <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M3 3v18h18"/><path d="M7 16l4-6 4 3 4-7"/></svg>
        <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Complexity Cheat Sheet</div><div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>Cosi21A Sandbox</div></div>
      </div>
      <div style={{maxWidth:950,margin:"0 auto",padding:"16px"}}>
        <div style={{background:B.tape,border:`2px solid ${B.tapeBorder}`,borderRadius:8,padding:"10px 16px",marginBottom:16,transform:"rotate(-0.3deg)"}}><span style={{fontSize:16,color:B.ink,fontWeight:600}}>The night-before-exam cheat sheet. Click any cell for details.</span></div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"separate",borderSpacing:0,background:nT.paper,borderRadius:14,overflow:"hidden",border:`2px solid ${B.paperBorder}`}}>
            <thead><tr>
              <th style={{padding:"12px 14px",background:B.ink,color:"#fff",fontSize:15,fontWeight:700,textAlign:"left",position:"sticky",left:0,zIndex:2}}>Structure</th>
              {colNames.map((c,i)=><th key={i} style={{padding:"12px 14px",background:B.ink,color:"#fff",fontSize:14,fontWeight:700,textAlign:"center"}}>{c}</th>)}
            </tr></thead>
            <tbody>{COMPLEXITY_DATA.map((row,ri)=>(<tr key={ri}>
              <td style={{padding:"10px 14px",fontWeight:700,fontSize:15,color:B.ink,background:ri%2?"transparent":B.pageBg+"60",borderBottom:`1px solid ${B.grid}`,position:"sticky",left:0,zIndex:1}}>{row.s}</td>
              {cols.map((col,ci)=>{const v=row[col];const isS=sel===`${ri}-${ci}`;return <td key={ci} onClick={()=>setSel(isS?null:`${ri}-${ci}`)} style={{padding:"8px 12px",textAlign:"center",fontFamily:"'Courier New',monospace",fontSize:14,fontWeight:700,color:cColor(v),background:isS?cBg(v)+"":ri%2?"transparent":B.pageBg+"60",borderBottom:`1px solid ${B.grid}`,cursor:"pointer",transition:"all 0.2s",outline:isS?`2px solid ${cColor(v)}`:"none",outlineOffset:-2,borderRadius:isS?6:0}}>{v}</td>;})}
            </tr>))}</tbody>
          </table>
        </div>
        <div style={{display:"flex",gap:12,marginTop:14,justifyContent:"center",flexWrap:"wrap"}}>
          {[{c:"#5c6b4f",bg:"#e8ede4",l:"O(1) — Constant"},{c:"#5883a8",bg:"#e2edf4",l:"O(log n) — Logarithmic"},{c:"#d4816b",bg:"#fce8e2",l:"O(n) — Linear"},{c:"#c45c5c",bg:"#fce4e4",l:"O(n²) — Quadratic"}].map((x,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:6,fontSize:14,color:B.pencil}}><div style={{width:16,height:16,borderRadius:4,background:x.bg,border:`2px solid ${x.c}`}}/>{x.l}</div>)}
        </div>
        <div style={{marginTop:14,fontSize:13,color:B.pencil}}>* O(1) at head, O(n) at arbitrary index &nbsp; ** O(1) for min/max only (root)</div>
        <Footer/>
      </div>
    </div>);
}

// ═══ PSEUDOCODE LIBRARY ══════════════════════════════
const PSEUDOCODE=[
  {cat:"Array",color:"#5883a8",icon:"[ ]",algos:[
    {name:"Access",c:"O(1)",code:"FUNCTION access(arr, index):\n    RETURN arr[index]\n    // Direct memory offset — no traversal"},
    {name:"Linear Search",c:"O(n)",code:"FUNCTION search(arr, target):\n    FOR i FROM 0 TO size-1:\n        IF arr[i] == target:\n            RETURN i\n    RETURN -1  // not found"},
    {name:"Insert at Index",c:"O(n)",code:"FUNCTION insert(arr, index, value):\n    IF size == capacity: ERROR \"full\"\n    FOR i FROM size-1 DOWN TO index:\n        arr[i+1] ← arr[i]    // shift right\n    arr[index] ← value\n    size ← size + 1"},
    {name:"Delete at Index",c:"O(n)",code:"FUNCTION delete(arr, index):\n    FOR i FROM index TO size-2:\n        arr[i] ← arr[i+1]    // shift left\n    size ← size - 1"},
    {name:"Append",c:"O(1)",code:"FUNCTION append(arr, value):\n    IF size == capacity: ERROR \"full\"\n    arr[size] ← value\n    size ← size + 1\n    // No shifting needed"},
  ]},
  {cat:"Stack",color:B.brownDark,icon:"||",algos:[
    {name:"Push",c:"O(1)",code:"FUNCTION push(S, value):\n    IF top == capacity-1: ERROR \"overflow\"\n    top ← top + 1\n    S[top] ← value"},
    {name:"Pop",c:"O(1)",code:"FUNCTION pop(S):\n    IF top == -1: ERROR \"underflow\"\n    value ← S[top]\n    top ← top - 1\n    RETURN value"},
    {name:"Peek / Top",c:"O(1)",code:"FUNCTION top(S):\n    IF top == -1: ERROR \"empty\"\n    RETURN S[top]\n    // Does NOT remove the element"},
    {name:"isEmpty",c:"O(1)",code:"FUNCTION isEmpty(S):\n    RETURN top == -1"},
    {name:"Balanced Brackets",c:"O(n)",code:"FUNCTION isBalanced(expr):\n    S ← empty stack\n    FOR each char c in expr:\n        IF c is opening bracket:\n            push(S, c)\n        ELSE IF c is closing bracket:\n            IF isEmpty(S): RETURN false\n            open ← pop(S)\n            IF open does not match c:\n                RETURN false\n    RETURN isEmpty(S)"},
    {name:"Infix Expression Eval",c:"O(n)",code:"// Two-stack infix evaluation (Lec 4)\nFUNCTION evaluate(tokens):\n    operands ← empty stack\n    operators ← empty stack\n    FOR each token t:\n        IF t is number:\n            push(operands, t)\n        ELSE IF t is '(':\n            push(operators, t)\n        ELSE IF t is ')':\n            WHILE top(operators) ≠ '(':\n                applyTop(operands, operators)\n            pop(operators)  // remove '('\n        ELSE IF t is operator:\n            WHILE operators not empty\n              AND prec(top(operators)) ≥ prec(t):\n                applyTop(operands, operators)\n            push(operators, t)\n    WHILE operators not empty:\n        applyTop(operands, operators)\n    RETURN pop(operands)\n\nFUNCTION applyTop(operands, operators):\n    b ← pop(operands)\n    a ← pop(operands)\n    op ← pop(operators)\n    push(operands, apply(op, a, b))"},
  ]},
  {cat:"Queue",color:"#c4956a",icon:"⟶",algos:[
    {name:"Enqueue",c:"O(1)",code:"FUNCTION enqueue(Q, value):\n    IF size == capacity: ERROR \"full\"\n    rear ← (front + size) % capacity\n    Q[rear] ← value\n    size ← size + 1"},
    {name:"Dequeue",c:"O(1)",code:"FUNCTION dequeue(Q):\n    IF size == 0: ERROR \"empty\"\n    value ← Q[front]\n    front ← (front + 1) % capacity\n    size ← size - 1\n    RETURN value"},
    {name:"Peek",c:"O(1)",code:"FUNCTION peek(Q):\n    IF size == 0: ERROR \"empty\"\n    RETURN Q[front]"},
    {name:"isEmpty / isFull",c:"O(1)",code:"FUNCTION isEmpty(Q):\n    RETURN size == 0\n\nFUNCTION isFull(Q):\n    RETURN size == capacity"},
  ]},
  {cat:"Linked List",color:"#d4816b",icon:"→",algos:[
    {name:"Insert at Head",c:"O(1)",code:"// From Lec 07: insertFirst\nFUNCTION insertFirst(L, newNode):\n    newNode.next ← L\n    L ← newNode\n    size ← size + 1\n    // Works even if list is empty"},
    {name:"Insert at Tail",c:"O(n)",code:"// From Lec 07: insertLast\nFUNCTION insertLast(newNode):\n    newNode.next ← null\n    tail.next ← newNode\n    tail ← newNode\n    size ← size + 1\n    // O(1) if tail pointer maintained"},
    {name:"Insert After (at position)",c:"O(n)",code:"// From Lec 07: insertAt\nFUNCTION insertAt(newNode, curr):\n    newNode.next ← curr.next\n    curr.next ← newNode\n    size ← size + 1\n    // Order matters! Line 1 before line 2\n    // Swapping would lose the rest of the list"},
    {name:"Delete Head",c:"O(1)",code:"// From Lec 07: removeFront\nFUNCTION removeFront(L):\n    IF L == null: ERROR \"empty\"\n    temp ← L\n    L ← L.next\n    size ← size - 1\n    RETURN temp.data"},
    {name:"Delete by Value",c:"O(n)",code:"FUNCTION delete(L, value):\n    IF L == null: RETURN null\n    IF L.data == value:\n        L ← L.next\n        RETURN L\n    curr ← L\n    WHILE curr.next ≠ null:\n        IF curr.next.data == value:\n            curr.next ← curr.next.next\n            size ← size - 1\n            RETURN L\n        curr ← curr.next\n    RETURN L  // not found"},
    {name:"Search",c:"O(n)",code:"// From Lec 06: listSearch\nFUNCTION listSearch(L, k):\n    curr ← L\n    WHILE curr ≠ null AND curr.key ≠ k:\n        curr ← curr.next\n    RETURN curr\n    // Returns null if not found"},
    {name:"Traverse",c:"O(n)",code:"// From Lec 06: traversal\nFUNCTION traverse(L):\n    curr ← L\n    WHILE curr ≠ null:\n        visit(curr)\n        curr ← curr.next"},
    {name:"Element At (by index)",c:"O(n)",code:"// From Lec 07: elementAt\nFUNCTION elementAt(L, index):\n    curr ← L\n    count ← 0\n    WHILE curr ≠ null AND count < index:\n        curr ← curr.next\n        count ← count + 1\n    RETURN curr\n    // O(n) vs Array O(1)"},
    {name:"Reverse",c:"O(n)",code:"// Three-pointer technique\nFUNCTION reverse(L):\n    prev ← null\n    current ← L\n    WHILE current ≠ null:\n        next ← current.next   // save\n        current.next ← prev   // flip\n        prev ← current        // advance prev\n        current ← next        // advance current\n    L ← prev  // new head"},
    {name:"DLL Insert at Front",c:"O(1)",code:"// From Lec 08: insertToFront\nFUNCTION insertToFront(L, x):\n    x.next ← L\n    IF L ≠ null:\n        L.prev ← x\n    L ← x\n    x.prev ← null"},
    {name:"DLL Insert After",c:"O(1)",code:"// From Lec 08: insertAt (after curr)\nFUNCTION insertAt(L, x, curr):\n    x.next ← curr.next\n    IF x.next ≠ null:\n        x.next.prev ← x\n    curr.next ← x\n    x.prev ← curr\n    // Order matters! 4 pointer updates"},
    {name:"DLL Delete",c:"O(1)",code:"// From Lec 08: delete node x\nFUNCTION delete(L, x):\n    IF x.prev ≠ null:\n        x.prev.next ← x.next\n    ELSE:\n        L ← x.next   // deleting head\n    IF x.next ≠ null:\n        x.next.prev ← x.prev"},
  ]},
  {cat:"BST",color:"#7b68ae",icon:"⌄",algos:[
    {name:"Insert",c:"O(h)",code:"FUNCTION insert(root, key):\n    IF root is null:\n        RETURN new Node(key)\n    IF key < root.key:\n        root.left ← insert(root.left, key)\n    ELSE IF key > root.key:\n        root.right ← insert(root.right, key)\n    RETURN root"},
    {name:"Search",c:"O(h)",code:"FUNCTION search(root, key):\n    IF root is null: RETURN null\n    IF key == root.key: RETURN root\n    IF key < root.key:\n        RETURN search(root.left, key)\n    ELSE:\n        RETURN search(root.right, key)"},
    {name:"Find Min / Max",c:"O(h)",code:"FUNCTION findMin(root):\n    current ← root\n    WHILE current.left ≠ null:\n        current ← current.left\n    RETURN current\n\nFUNCTION findMax(root):\n    current ← root\n    WHILE current.right ≠ null:\n        current ← current.right\n    RETURN current"},
    {name:"Delete (3 cases)",c:"O(h)",code:"FUNCTION delete(root, key):\n    IF root is null: RETURN null\n    IF key < root.key:\n        root.left ← delete(root.left, key)\n    ELSE IF key > root.key:\n        root.right ← delete(root.right, key)\n    ELSE:\n        // Case 1: Leaf — just remove\n        IF no children: RETURN null\n        // Case 2: One child — replace with child\n        IF no left child: RETURN root.right\n        IF no right child: RETURN root.left\n        // Case 3: Two children — inorder successor\n        successor ← findMin(root.right)\n        root.key ← successor.key\n        root.right ← delete(root.right, successor.key)\n    RETURN root"},
    {name:"Inorder Traversal",c:"O(n)",code:"// Left → Root → Right\n// Produces SORTED ORDER for BST\nFUNCTION inorder(root):\n    IF root is null: RETURN\n    inorder(root.left)\n    visit(root)\n    inorder(root.right)"},
    {name:"Preorder Traversal",c:"O(n)",code:"// Root → Left → Right\nFUNCTION preorder(root):\n    IF root is null: RETURN\n    visit(root)\n    preorder(root.left)\n    preorder(root.right)"},
    {name:"Postorder Traversal",c:"O(n)",code:"// Left → Right → Root\nFUNCTION postorder(root):\n    IF root is null: RETURN\n    postorder(root.left)\n    postorder(root.right)\n    visit(root)"},
    {name:"Level-Order (BFS)",c:"O(n)",code:"FUNCTION levelOrder(root):\n    IF root is null: RETURN\n    Q ← empty queue\n    enqueue(Q, root)\n    WHILE Q is not empty:\n        node ← dequeue(Q)\n        visit(node)\n        IF node.left ≠ null:\n            enqueue(Q, node.left)\n        IF node.right ≠ null:\n            enqueue(Q, node.right)"},
    {name:"Height",c:"O(n)",code:"FUNCTION height(root):\n    IF root is null: RETURN 0\n    leftH ← height(root.left)\n    rightH ← height(root.right)\n    RETURN 1 + max(leftH, rightH)"},
  ]},
  {cat:"AVL Tree",color:"#5c6b4f",icon:"⥮",algos:[
    {name:"Update Height",c:"O(1)",code:"FUNCTION updateHeight(node):\n    node.height ← 1 + max(\n        height(node.left),\n        height(node.right)\n    )"},
    {name:"Balance Factor",c:"O(1)",code:"FUNCTION getBalance(node):\n    IF node is null: RETURN 0\n    RETURN height(node.left) - height(node.right)\n    // Valid: -1, 0, +1\n    // |BF| > 1 → imbalanced → rotate"},
    {name:"Right Rotation",c:"O(1)",code:"// From Lec 15/16: rightRotation(T, v)\nFUNCTION rightRotation(T, v):\n    y ← v.left\n    v.left ← y.right\n    IF y.right ≠ NIL:\n        y.right.parent ← v\n    y.parent ← v.parent\n    IF v.parent == NIL:\n        T.root ← y\n    ELSE IF v == v.parent.right:\n        v.parent.right ← y\n    ELSE:\n        v.parent.left ← y\n    y.right ← v\n    v.parent ← y"},
    {name:"Left Rotation",c:"O(1)",code:"// From Lec 16: leftRotation(T, v)\nFUNCTION leftRotation(T, v):\n    y ← v.right\n    v.right ← y.left\n    IF y.left ≠ NIL:\n        y.left.parent ← v\n    y.parent ← v.parent\n    IF v.parent == NIL:\n        T.root ← y\n    ELSE IF v == v.parent.left:\n        v.parent.left ← y\n    ELSE:\n        v.parent.right ← y\n    y.left ← v\n    v.parent ← y"},
    {name:"Insert with Rebalance",c:"O(log n)",code:"FUNCTION insert(root, key):\n    // Step 1: Normal BST insert\n    root ← BST_insert(root, key)\n    updateHeight(root)\n    balance ← getBalance(root)\n\n    // Step 2: Check 4 rotation cases\n    // LL case\n    IF balance > 1 AND key < root.left.key:\n        RETURN rightRotate(root)\n    // RR case\n    IF balance < -1 AND key > root.right.key:\n        RETURN leftRotate(root)\n    // LR case (double rotation)\n    IF balance > 1 AND key > root.left.key:\n        root.left ← leftRotate(root.left)\n        RETURN rightRotate(root)\n    // RL case (double rotation)\n    IF balance < -1 AND key < root.right.key:\n        root.right ← rightRotate(root.right)\n        RETURN leftRotate(root)\n    RETURN root"},
    {name:"Delete with Rebalance",c:"O(log n)",code:"FUNCTION delete(root, key):\n    // Step 1: Normal BST delete\n    root ← BST_delete(root, key)\n    IF root is null: RETURN null\n    updateHeight(root)\n    balance ← getBalance(root)\n\n    // Step 2: Rebalance (same 4 cases)\n    // LL\n    IF balance > 1 AND getBalance(root.left) >= 0:\n        RETURN rightRotate(root)\n    // LR\n    IF balance > 1 AND getBalance(root.left) < 0:\n        root.left ← leftRotate(root.left)\n        RETURN rightRotate(root)\n    // RR\n    IF balance < -1 AND getBalance(root.right) <= 0:\n        RETURN leftRotate(root)\n    // RL\n    IF balance < -1 AND getBalance(root.right) > 0:\n        root.right ← rightRotate(root.right)\n        RETURN leftRotate(root)\n    RETURN root\n    // May require cascading rotations up the tree"},
  ]},
  {cat:"Heap",color:"#c45c5c",icon:"△",algos:[
    {name:"Parent / Children",c:"O(1)",code:"FUNCTION parent(i):\n    RETURN floor((i - 1) / 2)\n\nFUNCTION leftChild(i):\n    RETURN 2 * i + 1\n\nFUNCTION rightChild(i):\n    RETURN 2 * i + 2"},
    {name:"Insert (Bubble Up)",c:"O(log n)",code:"// From Lec 17: insert + heapify-up\nFUNCTION insert(A, value):\n    A[size] ← value\n    size ← size + 1\n    heapifyUp(A, size - 1)\n\nFUNCTION heapifyUp(A, i):\n    WHILE i > 0 AND A[i] > A[parent(i)]:\n        swap(A[i], A[parent(i)])\n        i ← parent(i)"},
    {name:"Extract Max (Delete Root)",c:"O(log n)",code:"// From Lec 18: HEAP-EXTRACT-MAX\nFUNCTION extractMax(A):\n    IF size == 0: ERROR \"empty\"\n    max ← A[0]\n    A[0] ← A[size - 1]\n    size ← size - 1\n    heapifyDown(A, 0)\n    RETURN max"},
    {name:"Heapify Down",c:"O(log n)",code:"// From Lec 17: HEAPIFY-DOWN(A, i)\nFUNCTION heapifyDown(A, i):\n    largest ← i\n    left ← 2*i + 1\n    right ← 2*i + 2\n    IF left < size AND A[left] > A[largest]:\n        largest ← left\n    IF right < size AND A[right] > A[largest]:\n        largest ← right\n    IF largest ≠ i:\n        swap(A[i], A[largest])\n        heapifyDown(A, largest)"},
    {name:"Build Heap",c:"O(n)",code:"// From Lec 17: bottom-up construction\nFUNCTION buildHeap(A):\n    // Start from last non-leaf node\n    FOR i FROM floor(n/2)-1 DOWN TO 0:\n        heapifyDown(A, i)\n    // O(n) — NOT O(n log n)\n    // Most nodes near bottom, sift short distance"},
    {name:"Peek Max/Min",c:"O(1)",code:"FUNCTION peekMax(A):\n    IF size == 0: ERROR \"empty\"\n    RETURN A[0]\n    // Root always holds the max (or min)"},
    {name:"Heap Sort",c:"O(n log n)",code:"// From Lec 18\nFUNCTION heapSort(A, n):\n    buildHeap(A)              // O(n)\n    FOR i FROM n-1 DOWN TO 1:\n        swap(A[0], A[i])      // move max to end\n        size ← size - 1\n        heapifyDown(A, 0)     // O(log n)\n    // Total: O(n log n), in-place, not stable"},
  ]},
];
const kwds=["FUNCTION","IF","ELSE","ELSE IF","FOR","WHILE","RETURN","AND","OR","NOT","ERROR","FROM","DOWN TO","IN","TO"];

function PseudocodePage({onBack,font,nT,gP}){
  const [selCat,setSelCat]=useState(PSEUDOCODE[0].cat);
  const [selAlgo,setSelAlgo]=useState(0);
  const [search,setSearch]=useState("");
  const [hlLine,setHlLine]=useState(-1); // highlighted line for stepping
  const [stepping,setStepping]=useState(false);
  const filt=search.toLowerCase();
  const filteredCats=useMemo(()=>{
    if(!filt)return PSEUDOCODE;
    return PSEUDOCODE.map(cat=>({...cat,algos:cat.algos.filter(a=>a.name.toLowerCase().includes(filt)||a.code.toLowerCase().includes(filt)||cat.cat.toLowerCase().includes(filt))})).filter(c=>c.algos.length);
  },[filt]);
  const curCat=filteredCats.find(c=>c.cat===selCat)||filteredCats[0]||PSEUDOCODE[0];
  const curAlgo=curCat.algos[selAlgo]||curCat.algos[0];
  const codeLines=curAlgo.code.split("\n");
  const execLines=codeLines.map((l,i)=>({i,blank:!l.trim()||l.trim().startsWith("//")})); // non-comment, non-blank lines
  const execIdx=execLines.filter(e=>!e.blank).map(e=>e.i);

  useEffect(()=>{setHlLine(-1);setStepping(false);},[selCat,selAlgo]);
  // Keyboard: arrow down/up to step
  useEffect(()=>{if(!stepping)return;const h=e=>{if(e.key==="ArrowDown"||e.key===" "){e.preventDefault();setHlLine(l=>{const ci=execIdx.indexOf(l);return ci<execIdx.length-1?execIdx[ci+1]:l;});}if(e.key==="ArrowUp"){e.preventDefault();setHlLine(l=>{const ci=execIdx.indexOf(l);return ci>0?execIdx[ci-1]:l;});}if(e.key==="Escape"){setStepping(false);setHlLine(-1);}};document.addEventListener("keydown",h);return()=>document.removeEventListener("keydown",h);},[stepping,execIdx]);

  const startStep=()=>{setStepping(true);setHlLine(execIdx[0]||0);};
  const stepNext=()=>setHlLine(l=>{const ci=execIdx.indexOf(l);return ci<execIdx.length-1?execIdx[ci+1]:l;});
  const stepPrev=()=>setHlLine(l=>{const ci=execIdx.indexOf(l);return ci>0?execIdx[ci-1]:l;});
  const stopStep=()=>{setStepping(false);setHlLine(-1);};

  const renderCode=code=>code.split("\n").map((line,i)=>{
    let html=line;kwds.forEach(kw=>{html=html.replace(new RegExp(`\\b${kw}\\b`,"g"),`§KW§${kw}§/KW§`);});
    html=html.replace(/\/\/.*/g,m=>`§CM§${m}§/CM§`);
    const parts=html.split(/§(KW|\/KW|CM|\/CM)§/);
    let inKw=false,inCm=false;const spans=[];
    parts.forEach((p,j)=>{if(p==="KW"){inKw=true;return;}if(p==="/KW"){inKw=false;return;}if(p==="CM"){inCm=true;return;}if(p==="/CM"){inCm=false;return;}if(p)spans.push(<span key={j} style={{color:inKw?"#8ec07c":inCm?"#928374":"#ebdbb2",fontWeight:inKw?700:400,fontStyle:inCm?"italic":"normal"}}>{p}</span>);});
    const isHL=i===hlLine;
    return <div key={i} onClick={()=>{if(stepping)setHlLine(i);}} style={{display:"flex",gap:12,padding:"3px 0",background:isHL?"#fabd2f22":"transparent",borderLeft:isHL?"3px solid #fabd2f":"3px solid transparent",marginLeft:-3,paddingLeft:3,borderRadius:2,cursor:stepping?"pointer":"default",transition:"background 0.2s"}}>
      <span style={{width:28,textAlign:"right",color:isHL?"#fabd2f":"#665c54",fontSize:13,flexShrink:0,userSelect:"none",fontWeight:isHL?700:400}}>{i+1}</span>
      <span style={{fontFamily:"'Courier New',monospace",fontSize:14,whiteSpace:"pre"}}>{spans}</span>
    </div>;
  });
  const totalAlgos=filteredCats.reduce((s,c)=>s+c.algos.length,0);
  const stepPos=stepping?`Line ${hlLine+1} / ${codeLines.length}`:"";
  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>
      <div style={{background:"#7b68ae",padding:"10px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"3px solid #5a4a8a"}}>
        <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M8 6l-4 6 4 6"/><path d="M16 6l4 6-4 6"/></svg>
        <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Pseudocode Library</div><div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>Cosi21A Sandbox — {totalAlgos} algorithms</div></div>
      </div>
      <div style={{maxWidth:1050,margin:"0 auto",padding:"16px"}}>
        <input type="text" className="sb-input" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search algorithms (e.g. insert, rotate, reverse, heapify)..." style={{width:"100%",padding:"12px 18px",borderRadius:12,border:`2px solid ${B.paperBorder}`,fontSize:17,fontFamily:font,outline:"none",background:nT.paper,color:B.ink,boxSizing:"border-box",marginBottom:16}}/>
        <div style={{display:"flex",gap:16}}>
          {/* Sidebar */}
          <div style={{width:250,flexShrink:0}}>
            {filteredCats.map(cat=><div key={cat.cat} style={{marginBottom:6}}>
              <div onClick={()=>{setSelCat(cat.cat);setSelAlgo(0);}} className="sb-btn" style={{display:"flex",alignItems:"center",gap:8,padding:"10px 14px",background:selCat===cat.cat?cat.color:nT.paper,borderRadius:10,border:`2px solid ${selCat===cat.cat?cat.color:B.paperBorder}`,cursor:"pointer",width:"100%",boxSizing:"border-box"}}>
                <span style={{width:30,height:30,borderRadius:8,background:selCat===cat.cat?"rgba(255,255,255,0.25)":cat.color+"20",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,fontWeight:700,color:selCat===cat.cat?"#fff":cat.color,flexShrink:0}}>{cat.icon}</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:15,fontWeight:700,color:selCat===cat.cat?"#fff":B.ink}}>{cat.cat}</div>
                  <div style={{fontSize:11,color:selCat===cat.cat?"rgba(255,255,255,0.7)":B.pencil}}>{cat.algos.length} algorithms</div>
                </div>
              </div>
              {selCat===cat.cat&&<div style={{padding:"4px 0 4px 14px",borderLeft:`3px solid ${cat.color}`,marginLeft:16,marginTop:4}}>
                {cat.algos.map((a,i)=><div key={i} onClick={()=>setSelAlgo(i)} className="sb-btn" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"6px 10px",marginBottom:2,borderRadius:6,background:selAlgo===i?cat.color+"18":"transparent",border:"none",cursor:"pointer",width:"100%",boxSizing:"border-box"}}>
                  <span style={{fontSize:13,color:selAlgo===i?cat.color:B.pencil,fontWeight:selAlgo===i?700:400}}>{a.name}</span>
                  <span style={{fontSize:10,color:selAlgo===i?cat.color:B.paperBorder,fontFamily:"monospace",fontWeight:600}}>{a.c}</span>
                </div>)}
              </div>}
            </div>)}
            {filteredCats.length===0&&<div style={{padding:20,textAlign:"center",color:B.pencil,fontSize:14}}>No algorithms match.</div>}
          </div>
          {/* Main — dark code panel */}
          <div style={{flex:1,minWidth:0}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12,flexWrap:"wrap"}}>
              <h2 style={{fontSize:22,fontWeight:700,color:curCat.color,margin:0}}>{curAlgo.name}</h2>
              <span style={{fontSize:13,fontWeight:700,color:"#fff",background:curCat.color,padding:"3px 12px",borderRadius:8}}>{curAlgo.c}</span>
              <div style={{flex:1}}/>
              {!stepping?<button onClick={startStep} className="sb-btn sb-btn-primary" style={{padding:"6px 16px",borderRadius:8,border:`2px solid ${curCat.color}`,background:curCat.color,color:"#fff",fontSize:13,fontFamily:font}}>Step Through</button>
              :<div style={{display:"flex",gap:6,alignItems:"center"}}>
                <button onClick={stepPrev} disabled={hlLine<=execIdx[0]} className="sb-btn" style={{padding:"5px 12px",borderRadius:8,border:"2px solid #3c3836",background:"#282828",color:"#ebdbb2",fontSize:13,fontFamily:font}}>↑ Prev</button>
                <button onClick={stepNext} disabled={hlLine>=execIdx[execIdx.length-1]} className="sb-btn" style={{padding:"5px 12px",borderRadius:8,border:"2px solid #3c3836",background:"#282828",color:"#ebdbb2",fontSize:13,fontFamily:font}}>↓ Next</button>
                <span style={{fontSize:12,color:B.pencil,minWidth:70,textAlign:"center"}}>{stepPos}</span>
                <button onClick={stopStep} className="sb-btn" style={{padding:"5px 10px",borderRadius:8,border:"2px solid #3c3836",background:"#282828",color:"#fb4934",fontSize:13,fontFamily:font}}>✕</button>
              </div>}
            </div>
            {stepping&&<div style={{fontSize:12,color:B.pencil,marginBottom:6}}>↑↓ or click lines to step · Esc to exit</div>}
            <div style={{background:"#1d2021",borderRadius:14,border:`2px solid ${stepping?"#fabd2f44":"#3c3836"}`,padding:"20px 24px",fontFamily:"monospace",lineHeight:1.8,overflow:"auto",boxShadow:"inset 0 2px 8px rgba(0,0,0,0.3)",transition:"border-color 0.3s"}}>
              {renderCode(curAlgo.code)}
            </div>
          </div>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══ PSEUDOCODE PRACTICE ═════════════════════════════
const PRACTICE_PROBLEMS=[
  {id:"ps1-q1",title:"Find Missing Number",src:"PS1 Q1",cat:"Array",diff:"Medium",
    stmt:"Suppose you are given an array A of n-1 integers in the interval [0, n-1]. One number from the interval is not in A. Write an O(n) algorithm find_missing that finds the missing number. You may not use any additional arrays.",
    constraints:"O(n) time, O(1) extra space",
    examples:"Input: A = [0, 1, 3, 4], n = 5\nOutput: 2 (missing number)\n\nInput: A = [1, 2, 3], n = 4\nOutput: 0",
    hints:["Think about the sum of 0 + 1 + 2 + ... + (n-1).","The formula is n*(n-1)/2. Subtract the actual sum.","One pass through the array computes the actual sum."],
    solution:"FUNCTION find_missing(A, n):\n    expected ← n * (n - 1) / 2\n    actual ← 0\n    FOR i FROM 0 TO n-2:\n        actual ← actual + A[i]\n    RETURN expected - actual",
    explain:"Sum of 0..n-1 is n(n-1)/2. One pass computes actual sum. Difference is the missing number.",complexity:"O(n)"},
  {id:"ps1-q2",title:"Merge Sorted Arrays",src:"PS1 Q2",cat:"Array",diff:"Medium",
    stmt:"Given two sorted arrays A and B, where A has enough space at the end to hold B. Write an O(n) algorithm merge_arrays to merge B into A in sorted order.",
    constraints:"O(n) time, merge in-place into A",
    examples:"Input: A = [1, 3, 5, _, _, _], B = [2, 4, 6]\nOutput: A = [1, 2, 3, 4, 5, 6]\n\nInput: A = [2, 8, _, _], B = [1, 5]\nOutput: A = [1, 2, 5, 8]",
    hints:["Start from the END of both arrays, not the beginning.","Compare A[i] and B[j], place the larger at position k at the end.","Use three pointers: i (end of A's data), j (end of B), k (end of merged)."],
    solution:"FUNCTION merge_arrays(A, B, m, n):\n    i ← m - 1\n    j ← n - 1\n    k ← m + n - 1\n    WHILE i >= 0 AND j >= 0:\n        IF A[i] > B[j]:\n            A[k] ← A[i]\n            i ← i - 1\n        ELSE:\n            A[k] ← B[j]\n            j ← j - 1\n        k ← k - 1\n    WHILE j >= 0:\n        A[k] ← B[j]\n        j ← j - 1\n        k ← k - 1",
    explain:"Work backwards from the end. Larger element goes to position k. No extra space needed.",complexity:"O(m+n)"},
  {id:"ps1-q3",title:"Search Sorted Matrix",src:"PS1 Q3",cat:"Array",diff:"Hard",
    stmt:"Given an n×n matrix where each row increases left to right and each column increases top to bottom. Write an O(n) algorithm to decide if a number X is in the matrix.",
    constraints:"O(n) worst-case",
    examples:"Input: Matrix = [[1,4,7],[2,5,8],[3,6,9]], X = 5\nOutput: true\n\nInput: Matrix = [[1,4,7],[2,5,8],[3,6,9]], X = 10\nOutput: false",
    hints:["Don't start from top-left. Think about which corner gives useful information.","Start from TOP-RIGHT corner.","If X < current: move left (eliminate column). If X > current: move down (eliminate row)."],
    solution:"FUNCTION search_matrix(M, n, X):\n    row ← 0\n    col ← n - 1\n    WHILE row < n AND col >= 0:\n        IF M[row][col] == X:\n            RETURN true\n        ELSE IF M[row][col] > X:\n            col ← col - 1\n        ELSE:\n            row ← row + 1\n    RETURN false",
    explain:"Start top-right. Each comparison eliminates a row or column. At most 2n steps.",complexity:"O(n)"},
  {id:"ps2-q1",title:"Mirror a Stack",src:"PS2 Q1",cat:"Stack",diff:"Medium",
    stmt:"Given a stack S: [10,50,19,54,30,67], replace its content with itself plus a mirrored version: [10,50,19,54,30,67,67,30,54,19,50,10]. You may use one auxiliary queue only. O(n) time.",
    constraints:"O(n) time, one auxiliary queue",
    examples:"Input: S = [10, 50, 19, 54, 30, 67] (top=67)\nOutput: S = [10, 50, 19, 54, 30, 67, 67, 30, 54, 19, 50, 10]",
    hints:["Pop everything from S into the queue — this reverses the order.","Dequeue back to S to restore original order, also enqueue copies.","Push the copies from queue to create the mirror."],
    solution:"FUNCTION mirror_stack(S):\n    Q ← empty queue\n    n ← size(S)\n    // Move S → Q (reversed)\n    WHILE NOT isEmpty(S):\n        enqueue(Q, pop(S))\n    // Q → S (restores), also copy to Q\n    FOR i FROM 1 TO n:\n        val ← dequeue(Q)\n        push(S, val)\n        enqueue(Q, val)\n    // Q → S (adds mirror)\n    WHILE NOT isEmpty(Q):\n        push(S, dequeue(Q))",
    explain:"Pop all to queue (reverses). Dequeue back to stack (restores) while enqueuing copies. Push copies for mirror.",complexity:"O(n)"},
  {id:"ps2-q2",title:"Reverse First K in Queue",src:"PS2 Q2",cat:"Queue",diff:"Medium",
    stmt:"Given a queue Q and value k, reverse the first k elements, leaving the rest unchanged. Q=[10,20,30,40,50,60,70,80,90], k=4 → [40,30,20,10,50,60,70,80,90].",
    constraints:"k ≥ 0",
    examples:"Input: Q = [10, 20, 30, 40, 50, 60], k = 4\nOutput: Q = [40, 30, 20, 10, 50, 60]\n\nInput: Q = [1, 2, 3], k = 0\nOutput: Q = [1, 2, 3] (unchanged)",
    hints:["Use a stack to reverse the first k elements.","Dequeue k into stack, pop stack back to queue.","Cycle the remaining n-k elements to the back."],
    solution:"FUNCTION reverse_k(Q, k):\n    IF k <= 0: RETURN\n    S ← empty stack\n    FOR i FROM 1 TO k:\n        push(S, dequeue(Q))\n    WHILE NOT isEmpty(S):\n        enqueue(Q, pop(S))\n    n ← size(Q)\n    FOR i FROM 1 TO n - k:\n        enqueue(Q, dequeue(Q))",
    explain:"Stack reverses the first k. Then cycle the remaining elements to maintain order.",complexity:"O(n)"},
  {id:"ps2-q4",title:"Find Min in Linked List",src:"PS2 Q4",cat:"Linked List",diff:"Easy",
    stmt:"Write an algorithm that returns the minimum value in a linked list of comparable items.",
    constraints:"O(n)",
    examples:"Input: L = 3 → 1 → 7 → 2 → 5\nOutput: 1\n\nInput: L = 42 → 10\nOutput: 10",
    hints:["Initialize min to the first node's value.","Traverse, updating min when you find something smaller.","One pass is enough."],
    solution:"FUNCTION findMin(L):\n    IF L is null: ERROR \"empty\"\n    min ← L.data\n    curr ← L.next\n    WHILE curr ≠ null:\n        IF curr.data < min:\n            min ← curr.data\n        curr ← curr.next\n    RETURN min",
    explain:"Single traversal tracking the minimum seen so far.",complexity:"O(n)"},
  {id:"ps2-q5",title:"Pairwise Swap in LL",src:"PS2 Q5",cat:"Linked List",diff:"Medium",
    stmt:"Switch elements pairwise: [3,7,4,9,8,12] → [7,3,9,4,12,8]. Odd-length lists leave the last element unmoved. Solve by rearranging links, not swapping data.",
    constraints:"Rearrange links only, O(n)",
    examples:"Input: L = [3, 7, 4, 9, 8, 12]\nOutput: L = [7, 3, 9, 4, 12, 8]\n\nInput: L = [3, 7, 4, 9, 8, 12, 2] (odd)\nOutput: L = [7, 3, 9, 4, 12, 8, 2]",
    hints:["Work with pairs: the second node should come before the first.","Track the previous pair's tail to reconnect.","Handle the head update separately."],
    solution:"FUNCTION pairwise_swap(L):\n    IF L is null OR L.next is null: RETURN L\n    newHead ← L.next\n    prev ← null\n    curr ← L\n    WHILE curr ≠ null AND curr.next ≠ null:\n        first ← curr\n        second ← curr.next\n        next_pair ← second.next\n        second.next ← first\n        first.next ← next_pair\n        IF prev ≠ null:\n            prev.next ← second\n        prev ← first\n        curr ← next_pair\n    RETURN newHead",
    explain:"For each pair, swap the links. The new head is the second node of the first pair.",complexity:"O(n)"},
  {id:"ps2-q6",title:"Multiply LL by Factor N",src:"PS2 Q6",cat:"Linked List",diff:"Medium",
    stmt:"Given integer n and a linked list, replace each element with n copies. L=[18,7,4,24,11], n=3 → [18,18,18,7,7,7,4,4,4,24,24,24,11,11,11]. If n≤0, list becomes empty.",
    constraints:"O(n × length)",
    examples:"Input: L = [18, 7, 4], n = 3\nOutput: L = [18, 18, 18, 7, 7, 7, 4, 4, 4]\n\nInput: L = [5, 10], n = 0\nOutput: L = [] (empty)",
    hints:["For each node, insert n-1 copies after it.","Advance past the copies to the next original node.","Handle n≤0 as a special case."],
    solution:"FUNCTION multiply_list(L, n):\n    IF n <= 0:\n        L ← null\n        RETURN L\n    curr ← L\n    WHILE curr ≠ null:\n        next_orig ← curr.next\n        FOR i FROM 1 TO n-1:\n            copy ← new Node(curr.data)\n            copy.next ← curr.next\n            curr.next ← copy\n            curr ← copy\n        curr ← next_orig\n    RETURN L",
    explain:"For each node, insert n-1 copies after it, then skip to the next original.",complexity:"O(n × length)"},
  {id:"ps3-q1",title:"Staircase Problem",src:"PS3 Q1",cat:"Recursion",diff:"Medium",
    stmt:"A child runs up n steps, hopping 1, 2, or 3 steps at a time. Write a recursive algorithm to count the possible ways.",
    constraints:"Recursive",
    examples:"Input: n = 3\nOutput: 4 (ways: 111, 12, 21, 3)\n\nInput: n = 4\nOutput: 7",
    hints:["Base cases: 0 steps = 1 way, negative = 0 ways.","From step n, the child could have come from n-1, n-2, or n-3.","countWays(n) = countWays(n-1) + countWays(n-2) + countWays(n-3)."],
    solution:"FUNCTION countWays(n):\n    IF n < 0: RETURN 0\n    IF n == 0: RETURN 1\n    RETURN countWays(n-1) + countWays(n-2) + countWays(n-3)",
    explain:"Each step has 3 choices. Base: 0 steps = 1 way (arrived). Negative = invalid.",complexity:"O(3^n) naive"},
  {id:"ps3-q2",title:"Reverse Stack Recursively",src:"PS3 Q2",cat:"Recursion",diff:"Medium",
    stmt:"Write a recursive algorithm to reverse a stack using only stack operations.",
    constraints:"Recursive, stack operations only",
    examples:"Input: S = [1, 2, 3] (top=3)\nOutput: S = [3, 2, 1] (top=1)",
    hints:["Pop the top, recursively reverse the rest.","You need a helper: insertAtBottom.","insertAtBottom pops all, places element, pushes all back."],
    solution:"FUNCTION reverseStack(S):\n    IF isEmpty(S): RETURN\n    top ← pop(S)\n    reverseStack(S)\n    insertAtBottom(S, top)\n\nFUNCTION insertAtBottom(S, val):\n    IF isEmpty(S):\n        push(S, val)\n        RETURN\n    top ← pop(S)\n    insertAtBottom(S, val)\n    push(S, top)",
    explain:"Pop top, reverse rest, insert top at bottom. insertAtBottom is also recursive.",complexity:"O(n²)"},
  {id:"ps3-q3",title:"Iterative Inorder Traversal",src:"PS3 Q3",cat:"BST",diff:"Hard",
    stmt:"Write a non-recursive algorithm for performing an inorder traversal of a binary tree in linear time.",
    constraints:"No recursion, O(n), use a stack",
    examples:"Input: Tree:    4\n              / \\\n             2   6\n            / \\\n           1   3\nOutput: [1, 2, 3, 4, 6]",
    hints:["Use a stack to simulate the recursion call stack.","Push all left children first, then visit, then go right.","Loop: go left as far as possible, pop and visit, go right."],
    solution:"FUNCTION iterativeInorder(root):\n    S ← empty stack\n    curr ← root\n    WHILE curr ≠ null OR NOT isEmpty(S):\n        WHILE curr ≠ null:\n            push(S, curr)\n            curr ← curr.left\n        curr ← pop(S)\n        visit(curr)\n        curr ← curr.right",
    explain:"Stack simulates recursion. Push lefts, pop to visit, then go right. Each node visited once.",complexity:"O(n)"},
  {id:"ps3-q4",title:"Double Positive Values in Tree",src:"PS3 Q4",cat:"Tree",diff:"Easy",
    stmt:"Write an algorithm that doubles all data values greater than 0 in a binary tree of integers.",
    constraints:"Modify in place",
    examples:"Input: Tree with values [-9, 3, 15, 0, 12, 24, 6, -3]\nOutput: [-9, 6, 30, 0, 24, 48, 12, -3] (positives doubled)",
    hints:["Visit every node — any traversal works.","Check if node.data > 0, if so multiply by 2.","Recursive preorder is simplest."],
    solution:"FUNCTION doublePositives(node):\n    IF node is null: RETURN\n    IF node.data > 0:\n        node.data ← node.data * 2\n    doublePositives(node.left)\n    doublePositives(node.right)",
    explain:"Simple recursive traversal. Check each node and double if positive.",complexity:"O(n)"},
  {id:"ps3-q5",title:"Tree Equivalence (Non-Recursive)",src:"PS3 Q5",cat:"Tree",diff:"Medium",
    stmt:"Two trees are equivalent if they have the same structure and same values at corresponding nodes. Write a non-recursive algorithm to check.",
    constraints:"Non-recursive, O(n)",
    examples:"Input: T1 = [1,2,3], T2 = [1,2,3] (same structure)\nOutput: true\n\nInput: T1 = [1,2,3], T2 = [1,2,null,3]\nOutput: false (different structure)",
    hints:["Use two queues for simultaneous BFS.","Dequeue from both, compare values and structure.","If one is null and other isn't, they're not equivalent."],
    solution:"FUNCTION areEquivalent(T1, T2):\n    Q1 ← empty queue\n    Q2 ← empty queue\n    enqueue(Q1, T1)\n    enqueue(Q2, T2)\n    WHILE NOT isEmpty(Q1) AND NOT isEmpty(Q2):\n        n1 ← dequeue(Q1)\n        n2 ← dequeue(Q2)\n        IF n1 is null AND n2 is null: CONTINUE\n        IF n1 is null OR n2 is null: RETURN false\n        IF n1.data ≠ n2.data: RETURN false\n        enqueue(Q1, n1.left)\n        enqueue(Q1, n1.right)\n        enqueue(Q2, n2.left)\n        enqueue(Q2, n2.right)\n    RETURN isEmpty(Q1) AND isEmpty(Q2)",
    explain:"Simultaneous BFS. Compare node-by-node. Any mismatch returns false.",complexity:"O(n)"},
  {id:"ps3-q6",title:"Tree Isomorphism",src:"PS3 Q6",cat:"Tree",diff:"Hard",
    stmt:"Two trees T1 and T2 are isomorphic if T1 can be transformed into T2 by swapping left and right children of some nodes. Write a polynomial-time algorithm.",
    constraints:"Polynomial time",
    examples:"Input: T1 has children A→(B,C), T2 has children A→(C,B)\nOutput: true (swap children of A)\n\nInput: T1 = [1,2,3], T2 = [1,2,4]\nOutput: false (different values)",
    hints:["Both null = isomorphic. One null = not isomorphic.","Values must match at corresponding nodes.","Children match either directly OR swapped: check both orderings."],
    solution:"FUNCTION isIsomorphic(T1, T2):\n    IF T1 is null AND T2 is null: RETURN true\n    IF T1 is null OR T2 is null: RETURN false\n    IF T1.data ≠ T2.data: RETURN false\n    RETURN (isIsomorphic(T1.left, T2.left)\n            AND isIsomorphic(T1.right, T2.right))\n        OR (isIsomorphic(T1.left, T2.right)\n            AND isIsomorphic(T1.right, T2.left))",
    explain:"Recursive. At each node, children match in either order (direct or swapped).",complexity:"O(n²)"},
  // ── ADDITIONAL PROBLEMS (Leetcode-inspired + PS variations) ──
  // Array (10 more)
  {id:"arr-1",title:"Two Sum (Sorted Array)",src:"Classic",cat:"Array",diff:"Easy",
    stmt:"Given a sorted array and a target sum, find two indices whose values add up to the target. Return the pair.",
    constraints:"O(n) time, O(1) space, array is sorted",
    examples:"Input: A = [1, 3, 5, 7, 9], target = 8\nOutput: (1, 2) → A[1]+A[2] = 3+5 = 8\n\nInput: A = [2, 4, 6], target = 10\nOutput: (1, 2) → 4+6 = 10",
    hints:["Use two pointers: one at start, one at end.","If sum < target, move left pointer right. If sum > target, move right pointer left.","They converge on the answer."],
    solution:"FUNCTION twoSum(A, target):\n    left ← 0\n    right ← size(A) - 1\n    WHILE left < right:\n        sum ← A[left] + A[right]\n        IF sum == target:\n            RETURN (left, right)\n        ELSE IF sum < target:\n            left ← left + 1\n        ELSE:\n            right ← right - 1\n    RETURN null  // not found",
    explain:"Two pointers converge from both ends. Sorted order lets us adjust which pointer to move.",complexity:"O(n)"},
  {id:"arr-1b",title:"Two Sum (Unsorted — Hash Map)",src:"Leetcode 1",cat:"Array",diff:"Easy",
    stmt:"Given an unsorted array of integers and a target, return the indices of two numbers that add up to the target. Assume exactly one solution exists.",
    constraints:"O(n) time, O(n) space",
    examples:"Input: A = [2, 7, 11, 15], target = 9\nOutput: (0, 1) → A[0]+A[1] = 2+7 = 9\n\nInput: A = [3, 3], target = 6\nOutput: (0, 1)",
    hints:["For each number, you need to check if (target - number) exists.","Use a hash map to store numbers you've already seen.","For each element, check if its complement is in the map. If not, store it."],
    solution:"FUNCTION twoSum(A, target):\n    map ← empty hash map\n    FOR i FROM 0 TO size(A)-1:\n        complement ← target - A[i]\n        IF complement in map:\n            RETURN (map[complement], i)\n        map[A[i]] ← i\n    RETURN null  // no solution",
    explain:"Hash map gives O(1) lookup. For each element, check if its complement was seen before. One pass.",complexity:"O(n)"},
  {id:"arr-1c",title:"Add Two Numbers (LL Digits)",src:"Leetcode 2",cat:"Linked List",diff:"Medium",
    stmt:"Two non-negative integers are stored as linked lists in reverse order (each node = one digit). Add them and return the sum as a linked list. E.g., (2→4→3) + (5→6→4) = 7→0→8 (342 + 465 = 807).",
    constraints:"O(max(m,n)) time",
    examples:"Input: L1 = 2→4→3 (342), L2 = 5→6→4 (465)\nOutput: 7→0→8 (807)\n\nInput: L1 = 9→9→9, L2 = 1\nOutput: 0→0→0→1 (999+1=1000)",
    hints:["Process digit by digit, just like elementary school addition.","Track a carry variable (0 or 1).","Create a new node for each digit of the result. Don't forget the final carry!"],
    solution:"FUNCTION addTwoNumbers(L1, L2):\n    dummy ← new Node(0)\n    curr ← dummy\n    carry ← 0\n    WHILE L1 ≠ null OR L2 ≠ null OR carry > 0:\n        sum ← carry\n        IF L1 ≠ null:\n            sum ← sum + L1.data\n            L1 ← L1.next\n        IF L2 ≠ null:\n            sum ← sum + L2.data\n            L2 ← L2.next\n        carry ← sum / 10\n        digit ← sum % 10\n        curr.next ← new Node(digit)\n        curr ← curr.next\n    RETURN dummy.next",
    explain:"Elementary addition with carry. Process both lists simultaneously. Dummy node simplifies head handling.",complexity:"O(max(m,n))"},
  {id:"arr-2",title:"Remove Duplicates (Sorted)",src:"Leetcode 26",cat:"Array",diff:"Easy",
    stmt:"Given a sorted array, remove duplicates in-place so each element appears only once. Return the new length.",
    constraints:"O(n) time, O(1) extra space, modify in-place",
    examples:"Input: A = [1, 1, 2, 3, 3]\nOutput: 3 (A becomes [1, 2, 3, ...])\n\nInput: A = [1, 1, 1]\nOutput: 1",
    hints:["Use a write pointer that tracks where to place the next unique element.","Compare each element with the previous unique one.","If different, write it and advance the write pointer."],
    solution:"FUNCTION removeDuplicates(A):\n    IF size(A) == 0: RETURN 0\n    write ← 1\n    FOR i FROM 1 TO size(A)-1:\n        IF A[i] ≠ A[i-1]:\n            A[write] ← A[i]\n            write ← write + 1\n    RETURN write",
    explain:"Write pointer only advances for unique elements. Everything before write is the deduped array.",complexity:"O(n)"},
  {id:"arr-3",title:"Rotate Array by K",src:"Leetcode 189",cat:"Array",diff:"Medium",
    stmt:"Rotate an array to the right by k steps. [1,2,3,4,5,6,7] with k=3 → [5,6,7,1,2,3,4].",
    constraints:"O(n) time, O(1) space",
    examples:"Input: A = [1, 2, 3, 4, 5, 6, 7], k = 3\nOutput: [5, 6, 7, 1, 2, 3, 4]\n\nInput: A = [1, 2], k = 1\nOutput: [2, 1]",
    hints:["Think about what happens if you reverse the whole array first.","Then reverse the first k elements, then reverse the rest.","Three reverses! Reverse all, reverse [0..k-1], reverse [k..n-1]."],
    solution:"FUNCTION rotate(A, k):\n    n ← size(A)\n    k ← k % n\n    reverse(A, 0, n-1)\n    reverse(A, 0, k-1)\n    reverse(A, k, n-1)\n\nFUNCTION reverse(A, lo, hi):\n    WHILE lo < hi:\n        swap(A[lo], A[hi])\n        lo ← lo + 1\n        hi ← hi - 1",
    explain:"Three reverses in-place. First reverse flips everything, then two partial reverses fix each half.",complexity:"O(n)"},
  {id:"arr-4",title:"Max Subarray Sum (Kadane's)",src:"Leetcode 53",cat:"Array",diff:"Medium",
    stmt:"Find the contiguous subarray with the largest sum. Return the sum. Array can contain negatives.",
    constraints:"O(n) time",
    examples:"Input: A = [-2, 1, -3, 4, -1, 2, 1, -5, 4]\nOutput: 6 (subarray [4, -1, 2, 1])\n\nInput: A = [-1, -2, -3]\nOutput: -1 (least negative)",
    hints:["Track the current running sum and the maximum seen so far.","If running sum goes negative, reset it to 0 — starting fresh is better.","Update max whenever running sum exceeds it."],
    solution:"FUNCTION maxSubarraySum(A):\n    maxSum ← A[0]\n    currSum ← A[0]\n    FOR i FROM 1 TO size(A)-1:\n        currSum ← max(A[i], currSum + A[i])\n        maxSum ← max(maxSum, currSum)\n    RETURN maxSum",
    explain:"Kadane's algorithm. At each position, either extend the subarray or start fresh. Track the global max.",complexity:"O(n)"},
  {id:"arr-5",title:"Dutch National Flag (Sort 0s,1s,2s)",src:"Leetcode 75",cat:"Array",diff:"Medium",
    stmt:"Given array containing only 0, 1, and 2, sort it in-place in one pass. [2,0,2,1,1,0] → [0,0,1,1,2,2].",
    constraints:"O(n) time, one pass, O(1) space",
    examples:"Input: A = [2, 0, 2, 1, 1, 0]\nOutput: [0, 0, 1, 1, 2, 2]\n\nInput: A = [2, 0, 1]\nOutput: [0, 1, 2]",
    hints:["Use three pointers: lo (boundary of 0s), mid (current), hi (boundary of 2s).","If mid sees 0: swap with lo, advance both. If mid sees 2: swap with hi, shrink hi.","If mid sees 1: just advance mid."],
    solution:"FUNCTION sortColors(A):\n    lo ← 0\n    mid ← 0\n    hi ← size(A) - 1\n    WHILE mid <= hi:\n        IF A[mid] == 0:\n            swap(A[lo], A[mid])\n            lo ← lo + 1\n            mid ← mid + 1\n        ELSE IF A[mid] == 2:\n            swap(A[mid], A[hi])\n            hi ← hi - 1\n        ELSE:\n            mid ← mid + 1",
    explain:"Three-pointer partition. 0s go left, 2s go right, 1s stay in the middle.",complexity:"O(n)"},
  // Stack (8 more)
  {id:"stk-1",title:"Evaluate Postfix Expression",src:"Classic",cat:"Stack",diff:"Medium",
    stmt:'Evaluate a postfix expression like "3 4 + 2 *" = 14. Operands are single digits, operators are +,-,*,/.',
    constraints:"O(n) time, use a stack",
    examples:"Input: \"3 4 + 2 *\"\nOutput: 14 → (3+4)*2\n\nInput: \"5 1 2 + 4 * + 3 -\"\nOutput: 14 → 5+((1+2)*4)-3",
    hints:["Scan left to right. Push numbers onto the stack.","When you see an operator, pop two operands, apply the operator, push the result.","The final value on the stack is the answer."],
    solution:'FUNCTION evalPostfix(tokens):\n    S ← empty stack\n    FOR each token t:\n        IF t is a number:\n            push(S, t)\n        ELSE:\n            b ← pop(S)\n            a ← pop(S)\n            push(S, apply(t, a, b))\n    RETURN pop(S)',
    explain:"Postfix needs no parentheses or precedence rules. Stack naturally handles order of operations.",complexity:"O(n)"},
  {id:"stk-2",title:"Min Stack (O(1) getMin)",src:"Leetcode 155",cat:"Stack",diff:"Medium",
    stmt:"Design a stack that supports push, pop, top, and retrieving the minimum element in O(1) time.",
    constraints:"All operations O(1)",
    examples:"push(5), push(3), push(7)\ngetMin() → 3\npop() → 7\ngetMin() → 3\npop() → 3\ngetMin() → 5",
    hints:["Use two stacks: one for values, one for minimums.","When pushing, also push to min stack if value ≤ current min.","When popping, pop from min stack if the value equals current min."],
    solution:"FUNCTION push(val):\n    push(dataStack, val)\n    IF isEmpty(minStack) OR val <= top(minStack):\n        push(minStack, val)\n\nFUNCTION pop():\n    val ← pop(dataStack)\n    IF val == top(minStack):\n        pop(minStack)\n    RETURN val\n\nFUNCTION getMin():\n    RETURN top(minStack)",
    explain:"Auxiliary min stack tracks the running minimum. Only pushes when a new min is seen.",complexity:"O(1) all ops"},
  {id:"stk-3",title:"Next Greater Element",src:"Leetcode 496",cat:"Stack",diff:"Medium",
    stmt:"For each element in an array, find the next element that is greater. [4,5,2,25] → [5,25,25,-1].",
    constraints:"O(n) time",
    examples:"Input: A = [4, 5, 2, 25]\nOutput: [5, 25, 25, -1]\n\nInput: A = [13, 7, 6, 12]\nOutput: [-1, 12, 12, -1]",
    hints:["Use a stack to track elements waiting for their next greater.","Traverse right to left (or left to right with a stack of indices).","Pop elements smaller than current — current is their answer."],
    solution:"FUNCTION nextGreater(A):\n    n ← size(A)\n    result ← array of size n, filled with -1\n    S ← empty stack\n    FOR i FROM 0 TO n-1:\n        WHILE NOT isEmpty(S) AND A[top(S)] < A[i]:\n            result[pop(S)] ← A[i]\n        push(S, i)\n    RETURN result",
    explain:"Stack holds indices of elements without a next-greater yet. When we find one larger, we pop and assign.",complexity:"O(n)"},
  {id:"stk-4",title:"Sort a Stack",src:"Classic",cat:"Stack",diff:"Medium",
    stmt:"Sort a stack so that the smallest items are on top. You may use one additional temporary stack. No other data structures.",
    constraints:"O(n²) time, one temp stack",
    examples:"Input: S = [34, 3, 31, 98, 92, 23] (top=23)\nOutput: S = [3, 23, 31, 34, 92, 98] (top=3)",
    hints:["Pop from input, find the right position in temp stack by popping back.","Temp stack stays sorted at all times.","Each element gets inserted into its correct position."],
    solution:"FUNCTION sortStack(S):\n    temp ← empty stack\n    WHILE NOT isEmpty(S):\n        val ← pop(S)\n        WHILE NOT isEmpty(temp) AND top(temp) > val:\n            push(S, pop(temp))\n        push(temp, val)\n    // Move back to S\n    WHILE NOT isEmpty(temp):\n        push(S, pop(temp))",
    explain:"Insertion sort using stacks. Each element finds its sorted position in temp by moving larger ones back.",complexity:"O(n²)"},
  // Queue (5 more)
  {id:"que-1",title:"Implement Stack using Two Queues",src:"Leetcode 225",cat:"Queue",diff:"Medium",
    stmt:"Implement a stack (push, pop, top) using only two queues.",
    constraints:"Use only queue operations",
    examples:"push(1), push(2), push(3)\npop() → 3 (LIFO behavior using queues)\npop() → 2\ntop() → 1",
    hints:["For push: enqueue to q1.","For pop: move all but last from q1 to q2, dequeue the last.","Swap q1 and q2 after each pop."],
    solution:"FUNCTION push(val):\n    enqueue(Q1, val)\n\nFUNCTION pop():\n    WHILE size(Q1) > 1:\n        enqueue(Q2, dequeue(Q1))\n    val ← dequeue(Q1)\n    swap(Q1, Q2)\n    RETURN val\n\nFUNCTION top():\n    WHILE size(Q1) > 1:\n        enqueue(Q2, dequeue(Q1))\n    val ← dequeue(Q1)\n    enqueue(Q2, val)\n    swap(Q1, Q2)\n    RETURN val",
    explain:"Push is O(1). Pop moves n-1 elements to get to the last one — O(n). Amortized trade-off.",complexity:"O(n) pop"},
  {id:"que-2",title:"Generate Binary Numbers 1 to N",src:"Classic",cat:"Queue",diff:"Easy",
    stmt:"Given n, generate all binary representations from 1 to n using a queue. E.g., n=5 → [1, 10, 11, 100, 101].",
    constraints:"O(n) time, use a queue",
    examples:"Input: n = 5\nOutput: [\"1\", \"10\", \"11\", \"100\", \"101\"]",
    hints:["Start with \"1\" in the queue.","Dequeue the front, print it, then enqueue front+\"0\" and front+\"1\".","Repeat n times."],
    solution:'FUNCTION generateBinary(n):\n    Q ← empty queue\n    enqueue(Q, "1")\n    FOR i FROM 1 TO n:\n        front ← dequeue(Q)\n        print(front)\n        enqueue(Q, front + "0")\n        enqueue(Q, front + "1")',
    explain:"BFS-like generation. Each binary number spawns two children by appending 0 and 1.",complexity:"O(n)"},
  // Linked List (10 more)
  {id:"ll-1",title:"Detect Cycle in LL",src:"Leetcode 141",cat:"Linked List",diff:"Easy",
    stmt:"Given a linked list, determine if it has a cycle. A cycle exists if a node's next pointer points to a previously visited node.",
    constraints:"O(n) time, O(1) space",
    examples:"Input: 1→2→3→4→2 (cycle at node 2)\nOutput: true\n\nInput: 1→2→3→null\nOutput: false",
    hints:["Use two pointers: slow (1 step) and fast (2 steps).","If they ever meet, there's a cycle.","If fast reaches null, no cycle."],
    solution:"FUNCTION hasCycle(head):\n    slow ← head\n    fast ← head\n    WHILE fast ≠ null AND fast.next ≠ null:\n        slow ← slow.next\n        fast ← fast.next.next\n        IF slow == fast:\n            RETURN true\n    RETURN false",
    explain:"Floyd's cycle detection. Fast pointer laps the slow pointer inside a cycle. If no cycle, fast hits null.",complexity:"O(n)"},
  {id:"ll-2",title:"Find Middle of LL",src:"Leetcode 876",cat:"Linked List",diff:"Easy",
    stmt:"Find the middle node of a linked list. If two middle nodes, return the second one.",
    constraints:"O(n) time, one pass",
    examples:"Input: 1→2→3→4→5\nOutput: node 3\n\nInput: 1→2→3→4\nOutput: node 3 (second middle)",
    hints:["Use slow/fast pointers.","Slow moves 1 step, fast moves 2 steps.","When fast reaches the end, slow is at the middle."],
    solution:"FUNCTION findMiddle(head):\n    slow ← head\n    fast ← head\n    WHILE fast ≠ null AND fast.next ≠ null:\n        slow ← slow.next\n        fast ← fast.next.next\n    RETURN slow",
    explain:"Fast pointer covers 2x distance. When it finishes, slow is exactly at the midpoint.",complexity:"O(n)"},
  {id:"ll-3",title:"Merge Two Sorted LLs",src:"Leetcode 21",cat:"Linked List",diff:"Medium",
    stmt:"Merge two sorted linked lists into one sorted list. Return the head of the merged list.",
    constraints:"O(n+m) time",
    examples:"Input: L1 = 1→3→5, L2 = 2→4→6\nOutput: 1→2→3→4→5→6",
    hints:["Use a dummy head node to simplify edge cases.","Compare heads of both lists, attach the smaller one.","When one list is exhausted, attach the remainder of the other."],
    solution:"FUNCTION mergeLists(L1, L2):\n    dummy ← new Node(0)\n    tail ← dummy\n    WHILE L1 ≠ null AND L2 ≠ null:\n        IF L1.data <= L2.data:\n            tail.next ← L1\n            L1 ← L1.next\n        ELSE:\n            tail.next ← L2\n            L2 ← L2.next\n        tail ← tail.next\n    IF L1 ≠ null: tail.next ← L1\n    IF L2 ≠ null: tail.next ← L2\n    RETURN dummy.next",
    explain:"Dummy node avoids special-casing the head. Compare and attach smaller node each time.",complexity:"O(n+m)"},
  {id:"ll-4",title:"Remove Nth from End",src:"Leetcode 19",cat:"Linked List",diff:"Medium",
    stmt:"Remove the nth node from the end of a linked list in one pass. E.g., [1→2→3→4→5], n=2 → [1→2→3→5].",
    constraints:"O(n) time, one pass",
    examples:"Input: 1→2→3→4→5, n = 2\nOutput: 1→2→3→5 (removed 4th node)",
    hints:["Use two pointers separated by n nodes.","Advance the first pointer n steps ahead.","Then advance both until first reaches the end. Second is at the target."],
    solution:"FUNCTION removeNthFromEnd(head, n):\n    dummy ← new Node(0)\n    dummy.next ← head\n    first ← dummy\n    second ← dummy\n    FOR i FROM 1 TO n+1:\n        first ← first.next\n    WHILE first ≠ null:\n        first ← first.next\n        second ← second.next\n    second.next ← second.next.next\n    RETURN dummy.next",
    explain:"Gap of n between pointers. When first hits null, second is right before the target node.",complexity:"O(n)"},
  {id:"ll-5",title:"Check if LL is Palindrome",src:"Leetcode 234",cat:"Linked List",diff:"Medium",
    stmt:"Determine if a singly linked list is a palindrome. [1→2→2→1] → true. [1→2→3] → false.",
    constraints:"O(n) time, O(1) space",
    examples:"Input: 1→2→2→1\nOutput: true (palindrome)\n\nInput: 1→2→3\nOutput: false",
    hints:["Find the middle using slow/fast pointers.","Reverse the second half.","Compare the first half with the reversed second half."],
    solution:"FUNCTION isPalindrome(head):\n    // Find middle\n    slow ← head, fast ← head\n    WHILE fast ≠ null AND fast.next ≠ null:\n        slow ← slow.next\n        fast ← fast.next.next\n    // Reverse second half\n    prev ← null, curr ← slow\n    WHILE curr ≠ null:\n        next ← curr.next\n        curr.next ← prev\n        prev ← curr\n        curr ← next\n    // Compare\n    left ← head, right ← prev\n    WHILE right ≠ null:\n        IF left.data ≠ right.data: RETURN false\n        left ← left.next\n        right ← right.next\n    RETURN true",
    explain:"Find middle, reverse second half, compare. Combines three LL techniques in one problem.",complexity:"O(n)"},
  // BST (8 more)
  {id:"bst-1",title:"Validate BST",src:"Leetcode 98",cat:"BST",diff:"Medium",
    stmt:"Given a binary tree, determine if it is a valid binary search tree. Every node must satisfy: left < node < right for the entire subtree.",
    constraints:"O(n) time",
    examples:"Input: Tree [5, 1, 7, null, null, 6, 8]\nOutput: true (valid BST)\n\nInput: Tree [5, 1, 4, null, null, 3, 6]\nOutput: false (4 < 5 but in right subtree)",
    hints:["A node isn't just greater than its direct left child — it has a valid RANGE.","Pass min and max bounds down recursively.","The root has range (-∞, +∞). Left child gets (min, root.val). Right child gets (root.val, max)."],
    solution:"FUNCTION isValidBST(node, min, max):\n    IF node is null: RETURN true\n    IF node.data <= min OR node.data >= max:\n        RETURN false\n    RETURN isValidBST(node.left, min, node.data)\n       AND isValidBST(node.right, node.data, max)\n\n// Call: isValidBST(root, -∞, +∞)",
    explain:"Each node has a valid range inherited from ancestors. Left narrows the max, right narrows the min.",complexity:"O(n)"},
  {id:"bst-2",title:"Kth Smallest in BST",src:"Leetcode 230",cat:"BST",diff:"Medium",
    stmt:"Find the kth smallest element in a BST.",
    constraints:"O(h + k) time",
    examples:"Input: BST [3, 1, 4, null, 2], k = 1\nOutput: 1 (smallest)\n\nInput: same tree, k = 3\nOutput: 3",
    hints:["Inorder traversal of a BST gives sorted order.","Do inorder, count until you reach the kth element.","You can stop early once you've counted k."],
    solution:"FUNCTION kthSmallest(root, k):\n    S ← empty stack\n    curr ← root\n    count ← 0\n    WHILE curr ≠ null OR NOT isEmpty(S):\n        WHILE curr ≠ null:\n            push(S, curr)\n            curr ← curr.left\n        curr ← pop(S)\n        count ← count + 1\n        IF count == k:\n            RETURN curr.data\n        curr ← curr.right\n    RETURN null",
    explain:"Iterative inorder traversal. Count nodes visited. Stop at k. No need to traverse the whole tree.",complexity:"O(h + k)"},
  {id:"bst-3",title:"Lowest Common Ancestor (BST)",src:"Leetcode 235",cat:"BST",diff:"Easy",
    stmt:"Find the lowest common ancestor (LCA) of two nodes p and q in a BST.",
    constraints:"O(h) time, use BST property",
    examples:"Input: BST [6, 2, 8, 0, 4, 7, 9], p=2, q=8\nOutput: 6 (root is LCA)\n\nInput: same tree, p=2, q=4\nOutput: 2",
    hints:["If both p and q are smaller than root, LCA is in the left subtree.","If both are larger, LCA is in the right subtree.","If they split (one left, one right), root is the LCA."],
    solution:"FUNCTION lowestCommonAncestor(root, p, q):\n    WHILE root ≠ null:\n        IF p < root.data AND q < root.data:\n            root ← root.left\n        ELSE IF p > root.data AND q > root.data:\n            root ← root.right\n        ELSE:\n            RETURN root\n    RETURN null",
    explain:"BST property lets us decide which subtree contains both nodes. When they diverge, we've found the LCA.",complexity:"O(h)"},
  {id:"bst-4",title:"Convert Sorted Array to BST",src:"Leetcode 108",cat:"BST",diff:"Easy",
    stmt:"Given a sorted array, convert it to a height-balanced BST.",
    constraints:"O(n) time",
    examples:"Input: A = [1, 2, 3, 4, 5, 6, 7]\nOutput: Balanced BST with root 4:\n         4\n        / \\\n       2   6\n      / \\ / \\\n     1  3 5  7",
    hints:["The middle element becomes the root (for balance).","Recursively build left subtree from left half, right from right half.","Base case: empty range returns null."],
    solution:"FUNCTION sortedArrayToBST(A, lo, hi):\n    IF lo > hi: RETURN null\n    mid ← (lo + hi) / 2\n    node ← new Node(A[mid])\n    node.left ← sortedArrayToBST(A, lo, mid-1)\n    node.right ← sortedArrayToBST(A, mid+1, hi)\n    RETURN node\n\n// Call: sortedArrayToBST(A, 0, n-1)",
    explain:"Divide and conquer. Middle element gives balanced root. Each half builds a balanced subtree.",complexity:"O(n)"},
  // Tree (8 more)
  {id:"tree-1",title:"Max Depth of Binary Tree",src:"Leetcode 104",cat:"Tree",diff:"Easy",
    stmt:"Find the maximum depth (height) of a binary tree. The root has depth 1.",
    constraints:"O(n) time",
    examples:"Input: Tree [3, 9, 20, null, null, 15, 7]\nOutput: 3\n\nInput: single node\nOutput: 1",
    hints:["Recursive: depth = 1 + max(left depth, right depth).","Base case: null node has depth 0.","Every node is visited once."],
    solution:"FUNCTION maxDepth(node):\n    IF node is null: RETURN 0\n    RETURN 1 + max(\n        maxDepth(node.left),\n        maxDepth(node.right)\n    )",
    explain:"Classic recursion. Each node contributes 1 to the depth of its deeper subtree.",complexity:"O(n)"},
  {id:"tree-2",title:"Invert Binary Tree",src:"Leetcode 226",cat:"Tree",diff:"Easy",
    stmt:"Invert a binary tree (mirror it). Every left child becomes right and vice versa.",
    constraints:"O(n) time",
    examples:"Input:    4          Output:    4\n         / \\                  / \\\n        2   7    →         7   2\n       / \\                    / \\\n      1   3                  3   1",
    hints:["At each node, swap left and right children.","Then recursively invert both subtrees.","Any traversal order works."],
    solution:"FUNCTION invertTree(node):\n    IF node is null: RETURN null\n    temp ← node.left\n    node.left ← node.right\n    node.right ← temp\n    invertTree(node.left)\n    invertTree(node.right)\n    RETURN node",
    explain:"Swap children at every node. Recursion handles the rest. The whole tree is mirrored.",complexity:"O(n)"},
  {id:"tree-3",title:"Check Symmetric Tree",src:"Leetcode 101",cat:"Tree",diff:"Easy",
    stmt:"Check whether a binary tree is symmetric (mirror of itself).",
    constraints:"O(n) time",
    examples:"Input: [1, 2, 2, 3, 4, 4, 3]\nOutput: true (symmetric)\n\nInput: [1, 2, 2, null, 3, null, 3]\nOutput: false",
    hints:["A tree is symmetric if left subtree is a mirror of right subtree.","Compare: left.left with right.right, and left.right with right.left.","Both null = symmetric. One null = not symmetric. Different values = not symmetric."],
    solution:"FUNCTION isSymmetric(root):\n    IF root is null: RETURN true\n    RETURN isMirror(root.left, root.right)\n\nFUNCTION isMirror(a, b):\n    IF a is null AND b is null: RETURN true\n    IF a is null OR b is null: RETURN false\n    RETURN a.data == b.data\n       AND isMirror(a.left, b.right)\n       AND isMirror(a.right, b.left)",
    explain:"Mirror check: outer children match (left.left vs right.right) and inner children match (left.right vs right.left).",complexity:"O(n)"},
  {id:"tree-4",title:"Count Nodes in Complete BT",src:"Leetcode 222",cat:"Tree",diff:"Medium",
    stmt:"Count the number of nodes in a complete binary tree in better than O(n) time.",
    constraints:"Better than O(n) — use completeness property",
    examples:"Input: Complete tree with 6 nodes\nOutput: 6\n\nInput: Perfect tree height 3\nOutput: 15 (2⁴-1)",
    hints:["Compare left height and right height.","If equal, it's a perfect tree: nodes = 2^h - 1.","If not equal, recurse on both subtrees (one will be perfect)."],
    solution:"FUNCTION countNodes(root):\n    IF root is null: RETURN 0\n    leftH ← 0, rightH ← 0\n    left ← root, right ← root\n    WHILE left ≠ null:\n        leftH ← leftH + 1\n        left ← left.left\n    WHILE right ≠ null:\n        rightH ← rightH + 1\n        right ← right.right\n    IF leftH == rightH:\n        RETURN 2^leftH - 1\n    RETURN 1 + countNodes(root.left) + countNodes(root.right)",
    explain:"Exploit completeness: if left height = right height, it's perfect. Otherwise recurse. O(log²n).",complexity:"O(log²n)"},
  // Recursion (5 more)
  {id:"rec-1",title:"Power Function (Fast)",src:"Leetcode 50",cat:"Recursion",diff:"Medium",
    stmt:"Implement pow(x, n) — compute x raised to the power n. Use O(log n) time.",
    constraints:"O(log n) time, recursive",
    examples:"Input: x = 2, n = 10\nOutput: 1024\n\nInput: x = 3, n = 0\nOutput: 1",
    hints:["x^n = (x^(n/2))² if n is even.","x^n = x · (x^((n-1)/2))² if n is odd.","Base case: n = 0 → return 1."],
    solution:"FUNCTION power(x, n):\n    IF n == 0: RETURN 1\n    IF n < 0: RETURN 1 / power(x, -n)\n    half ← power(x, n / 2)\n    IF n mod 2 == 0:\n        RETURN half * half\n    ELSE:\n        RETURN x * half * half",
    explain:"Divide exponent in half each call. Same as Bar from PS1 Q5 — fast exponentiation.",complexity:"O(log n)"},
  {id:"rec-2",title:"Generate All Subsets",src:"Leetcode 78",cat:"Recursion",diff:"Medium",
    stmt:"Given an array of distinct integers, return all possible subsets. [1,2,3] → [[], [1], [2], [3], [1,2], [1,3], [2,3], [1,2,3]].",
    constraints:"O(2^n) — exponential by nature",
    examples:"Input: A = [1, 2, 3]\nOutput: [[], [1], [2], [3], [1,2], [1,3], [2,3], [1,2,3]]",
    hints:["For each element, you have two choices: include it or exclude it.","Recursive: subsets(i) = subsets(i+1) with A[i] + subsets(i+1) without A[i].","Base case: index beyond array → return the current subset."],
    solution:"FUNCTION subsets(A, index, current, result):\n    IF index == size(A):\n        add current to result\n        RETURN\n    // Include A[index]\n    add A[index] to current\n    subsets(A, index+1, current, result)\n    // Exclude A[index]\n    remove last from current\n    subsets(A, index+1, current, result)\n\n// Call: subsets(A, 0, [], result)",
    explain:"Binary decision tree. Each element is included or excluded. 2^n total subsets.",complexity:"O(2^n)"},
  {id:"rec-3",title:"Flatten Binary Tree to LL",src:"Leetcode 114",cat:"Recursion",diff:"Hard",
    stmt:"Flatten a binary tree into a linked list in-place, following preorder traversal. All left pointers should be null, all right pointers follow preorder.",
    constraints:"O(n) time, in-place",
    examples:"Input:    1            Output: 1→2→3→4→5→6→null\n         / \\            (all left ptrs = null,\n        2   5           right ptrs follow preorder)\n       / \\ / \\\n      3  4 6  null",
    hints:["Process right subtree first, then left, then root (reverse preorder).","Keep a global 'prev' pointer.","At each node: node.right = prev, node.left = null, prev = node."],
    solution:"FUNCTION flatten(root):\n    prev ← null\n    helper(root)\n\nFUNCTION helper(node):\n    IF node is null: RETURN\n    helper(node.right)\n    helper(node.left)\n    node.right ← prev\n    node.left ← null\n    prev ← node",
    explain:"Reverse postorder (right, left, root). Each node points right to the previously processed node.",complexity:"O(n)"},
  // ── HEAP (8) ──
  {id:"heap-1",title:"Insert into Max-Heap",src:"Lec 17",cat:"Heap",diff:"Easy",
    stmt:"Write an algorithm to insert a value into a max-heap stored as an array. Maintain the heap property using heapify-up.",
    constraints:"O(log n)",
    examples:"Input: Heap = [50, 30, 40, 10, 20], insert 45\\nOutput: [50, 30, 45, 10, 20, 40] (after bubble up)",
    hints:["Place the new element at the end of the array.","Compare with parent: if larger, swap up.","Repeat until heap property is restored or you reach the root."],
    solution:"FUNCTION heapInsert(A, value):\n    A[size] ← value\n    size ← size + 1\n    i ← size - 1\n    WHILE i > 0 AND A[i] > A[parent(i)]:\n        swap(A[i], A[parent(i)])\n        i ← parent(i)",
    explain:"Add at end, bubble up by swapping with parent until heap property holds.",complexity:"O(log n)"},
  {id:"heap-2",title:"Extract Max from Heap",src:"Lec 18",cat:"Heap",diff:"Medium",
    stmt:"Write an algorithm to extract (remove and return) the maximum element from a max-heap array.",
    constraints:"O(log n)",
    examples:"Input: Heap = [50, 30, 40, 10, 20]\\nOutput: returns 50, Heap = [40, 30, 20, 10]",
    hints:["Save the root (max element).","Move the last element to the root.","Heapify-down to restore the heap property."],
    solution:"FUNCTION extractMax(A):\n    IF size == 0: ERROR \"empty\"\n    max ← A[0]\n    A[0] ← A[size - 1]\n    size ← size - 1\n    heapifyDown(A, 0)\n    RETURN max\n\nFUNCTION heapifyDown(A, i):\n    largest ← i\n    left ← 2*i + 1\n    right ← 2*i + 2\n    IF left < size AND A[left] > A[largest]:\n        largest ← left\n    IF right < size AND A[right] > A[largest]:\n        largest ← right\n    IF largest != i:\n        swap(A[i], A[largest])\n        heapifyDown(A, largest)",
    explain:"Replace root with last element, then sift down comparing with children.",complexity:"O(log n)"},
  {id:"heap-3",title:"Build Heap (Bottom-Up)",src:"Lec 17",cat:"Heap",diff:"Medium",
    stmt:"Given an unsorted array, convert it into a valid max-heap in-place using the bottom-up O(n) approach.",
    constraints:"O(n) time, in-place",
    examples:"Input: [4, 10, 3, 5, 1]\\nOutput: [10, 5, 3, 4, 1] (valid max-heap)",
    hints:["Start from the last non-leaf node: floor(n/2) - 1.","Apply heapify-down to each node, going backwards.","Most nodes are near the bottom and sift a short distance - that's why it's O(n)."],
    solution:"FUNCTION buildHeap(A, n):\n    FOR i FROM floor(n/2)-1 DOWN TO 0:\n        heapifyDown(A, i, n)",
    explain:"Bottom-up heapify. O(n) because most nodes sift short distances. NOT O(n log n).",complexity:"O(n)"},
  {id:"heap-4",title:"Heap Sort",src:"Lec 18",cat:"Heap",diff:"Medium",
    stmt:"Sort an array in-place using heap sort.",
    constraints:"O(n log n) time, O(1) space, in-place",
    examples:"Input: [4, 10, 3, 5, 1]\\nOutput: [1, 3, 4, 5, 10]",
    hints:["First build a max-heap from the array.","Repeatedly swap root with last unsorted element.","Reduce heap size by 1, heapify-down the new root."],
    solution:"FUNCTION heapSort(A, n):\n    buildHeap(A, n)\n    FOR i FROM n-1 DOWN TO 1:\n        swap(A[0], A[i])\n        heapifyDown(A, 0, i)",
    explain:"Build max-heap O(n), then n extractions O(log n) each. Total O(n log n), in-place.",complexity:"O(n log n)"},
  {id:"heap-5",title:"Kth Largest Element",src:"Leetcode 215",cat:"Heap",diff:"Medium",
    stmt:"Find the kth largest element in an unsorted array. Use a min-heap of size k.",
    constraints:"O(n log k) time",
    examples:"Input: A = [3,2,1,5,6,4], k = 2\\nOutput: 5 (2nd largest)",
    hints:["Maintain a min-heap of size k.","For each element: if heap has < k elements, insert. If element > heap min, replace min.","After processing all elements, heap root is the kth largest."],
    solution:"FUNCTION kthLargest(A, k):\n    H ← empty min-heap\n    FOR each val in A:\n        IF size(H) < k:\n            heapInsert(H, val)\n        ELSE IF val > peekMin(H):\n            extractMin(H)\n            heapInsert(H, val)\n    RETURN peekMin(H)",
    explain:"Min-heap of size k keeps the k largest elements. Root is the smallest of those = kth largest.",complexity:"O(n log k)"},
  {id:"heap-6",title:"Merge K Sorted Lists",src:"Leetcode 23",cat:"Heap",diff:"Hard",
    stmt:"Merge k sorted linked lists into one sorted list using a min-heap.",
    constraints:"O(N log k) where N = total elements",
    examples:"Input: [[1,4,5], [1,3,4], [2,6]]\\nOutput: [1,1,2,3,4,4,5,6]",
    hints:["Insert the head of each list into a min-heap.","Extract min from heap, add to result.","Insert the next node from the extracted node's list."],
    solution:"FUNCTION mergeKLists(lists):\n    H ← empty min-heap\n    FOR each list L in lists:\n        IF L != null: heapInsert(H, L)\n    dummy ← new Node(0)\n    tail ← dummy\n    WHILE H is not empty:\n        node ← extractMin(H)\n        tail.next ← node\n        tail ← tail.next\n        IF node.next != null:\n            heapInsert(H, node.next)\n    RETURN dummy.next",
    explain:"Heap always holds k elements (one per list). Each extraction + insertion is O(log k). N total ops.",complexity:"O(N log k)"},
  {id:"heap-7",title:"Is Array a Valid Heap?",src:"Classic",cat:"Heap",diff:"Easy",
    stmt:"Write an algorithm to check if a given array represents a valid max-heap.",
    constraints:"O(n) time",
    examples:"Input: [50, 30, 40, 10, 20] -> true\\nInput: [10, 50, 30] -> false (parent < child)",
    hints:["For each non-leaf node, check if it's >= both children.","Non-leaf nodes are at indices 0 to floor(n/2)-1.","If any parent < child, it's not a valid heap."],
    solution:"FUNCTION isMaxHeap(A, n):\n    FOR i FROM 0 TO floor(n/2)-1:\n        left ← 2*i + 1\n        right ← 2*i + 2\n        IF left < n AND A[i] < A[left]:\n            RETURN false\n        IF right < n AND A[i] < A[right]:\n            RETURN false\n    RETURN true",
    explain:"Check every parent-child relationship. Only need to check non-leaf nodes.",complexity:"O(n)"},
  {id:"heap-8",title:"Priority Queue - Decrease Key",src:"Lec 18",cat:"Heap",diff:"Medium",
    stmt:"In a max-heap priority queue, increase the key of element at index i to a new (larger) value, then restore heap property.",
    constraints:"O(log n)",
    examples:"Input: Heap = [50,30,40,10,20], increase index 3 from 10 to 55\\nOutput: [55,50,40,30,20]",
    hints:["Replace the value at index i with the new key.","Since the key increased (max-heap), bubble UP.","Compare with parent and swap until heap property holds."],
    solution:"FUNCTION increaseKey(A, i, newKey):\n    IF newKey < A[i]: ERROR \"new key smaller\"\n    A[i] ← newKey\n    WHILE i > 0 AND A[i] > A[parent(i)]:\n        swap(A[i], A[parent(i)])\n        i ← parent(i)",
    explain:"Increase value then bubble up. Same as the insert bubble-up step.",complexity:"O(log n)"},
  // ── AVL (6) ──
  {id:"avl-1",title:"AVL Insert with Rotations",src:"Lec 16",cat:"AVL",diff:"Hard",
    stmt:"Write the full AVL insert algorithm that performs BST insert followed by balance checking and rotations.",
    constraints:"O(log n)",
    examples:"Input: Insert 3,2,1 into empty AVL\\nAfter insert 1: imbalance at 3 (LL case)\\nOutput: root becomes 2, left=1, right=3",
    hints:["First do normal BST insert.","Update heights going back up.","Check balance factor. If |BF| > 1, apply the appropriate rotation (LL, RR, LR, RL)."],
    solution:"FUNCTION avlInsert(root, key):\n    root ← bstInsert(root, key)\n    updateHeight(root)\n    balance ← getBalance(root)\n    // LL case\n    IF balance > 1 AND key < root.left.key:\n        RETURN rightRotate(root)\n    // RR case\n    IF balance < -1 AND key > root.right.key:\n        RETURN leftRotate(root)\n    // LR case\n    IF balance > 1 AND key > root.left.key:\n        root.left ← leftRotate(root.left)\n        RETURN rightRotate(root)\n    // RL case\n    IF balance < -1 AND key < root.right.key:\n        root.right ← rightRotate(root.right)\n        RETURN leftRotate(root)\n    RETURN root",
    explain:"BST insert + check 4 rotation cases. At most one rotation per insert.",complexity:"O(log n)"},
  {id:"avl-2",title:"Right Rotation",src:"Lec 15-16",cat:"AVL",diff:"Medium",
    stmt:"Write the right rotation algorithm for an AVL tree with parent pointers, as presented in lecture.",
    constraints:"O(1)",
    examples:"Input: v=30, v.left=20\\nOutput: 20 becomes new root of subtree, 30 becomes right child of 20",
    hints:["Save v.left as y.","Move y's right subtree to become v's left child.","Update parent pointers for y and v."],
    solution:"FUNCTION rightRotation(T, v):\n    y ← v.left\n    v.left ← y.right\n    IF y.right != NIL:\n        y.right.parent ← v\n    y.parent ← v.parent\n    IF v.parent == NIL:\n        T.root ← y\n    ELSE IF v == v.parent.right:\n        v.parent.right ← y\n    ELSE:\n        v.parent.left ← y\n    y.right ← v\n    v.parent ← y",
    explain:"Exact Lec 15/16 pseudocode. Rotates v down and v.left up. O(1) pointer operations.",complexity:"O(1)"},
  {id:"avl-3",title:"Left Rotation",src:"Lec 16",cat:"AVL",diff:"Medium",
    stmt:"Write the left rotation algorithm for an AVL tree with parent pointers.",
    constraints:"O(1)",
    examples:"Input: v=10, v.right=20\\nOutput: 20 becomes new root of subtree, 10 becomes left child of 20",
    hints:["Mirror of right rotation.","Save v.right as y.","Move y's left subtree to become v's right child. Update parents."],
    solution:"FUNCTION leftRotation(T, v):\n    y ← v.right\n    v.right ← y.left\n    IF y.left != NIL:\n        y.left.parent ← v\n    y.parent ← v.parent\n    IF v.parent == NIL:\n        T.root ← y\n    ELSE IF v == v.parent.left:\n        v.parent.left ← y\n    ELSE:\n        v.parent.right ← y\n    y.left ← v\n    v.parent ← y",
    explain:"Mirror of right rotation. Exact Lec 16 pseudocode.",complexity:"O(1)"},
  {id:"avl-4",title:"Get Balance Factor",src:"Lec 16",cat:"AVL",diff:"Easy",
    stmt:"Write a function to compute the balance factor of a node and determine if rebalancing is needed.",
    constraints:"O(1)",
    examples:"Input: node with left height 3, right height 1\\nOutput: BF = 2 (imbalanced, needs rotation)",
    hints:["BF = height(left) - height(right).","Valid range is -1, 0, +1.","If |BF| > 1, the node is imbalanced."],
    solution:"FUNCTION getBalance(node):\n    IF node is null: RETURN 0\n    RETURN height(node.left) - height(node.right)\n\nFUNCTION isBalanced(node):\n    bf ← getBalance(node)\n    RETURN bf >= -1 AND bf <= 1",
    explain:"Balance factor is the height difference between subtrees. AVL invariant: |BF| <= 1.",complexity:"O(1)"},
  {id:"avl-5",title:"AVL Delete with Rebalance",src:"Lec 16",cat:"AVL",diff:"Hard",
    stmt:"Write the AVL delete algorithm. After BST deletion, rebalance by checking all 4 rotation cases. Note: deletion may require cascading rotations.",
    constraints:"O(log n)",
    examples:"Input: Delete 10 from AVL [20,10,30,5,15]\\nAfter delete: may need rebalancing up the tree",
    hints:["Perform standard BST delete first.","Walk back up updating heights and checking balance.","Unlike insert, delete may need rotations at MULTIPLE ancestors."],
    solution:"FUNCTION avlDelete(root, key):\n    root ← bstDelete(root, key)\n    IF root is null: RETURN null\n    updateHeight(root)\n    balance ← getBalance(root)\n    // LL\n    IF balance > 1 AND getBalance(root.left) >= 0:\n        RETURN rightRotate(root)\n    // LR\n    IF balance > 1 AND getBalance(root.left) < 0:\n        root.left ← leftRotate(root.left)\n        RETURN rightRotate(root)\n    // RR\n    IF balance < -1 AND getBalance(root.right) <= 0:\n        RETURN leftRotate(root)\n    // RL\n    IF balance < -1 AND getBalance(root.right) > 0:\n        root.right ← rightRotate(root.right)\n        RETURN leftRotate(root)\n    RETURN root",
    explain:"Same 4 cases as insert, but deletion can cause cascading rotations up the tree.",complexity:"O(log n)"},
  {id:"avl-6",title:"Count Nodes in AVL by Height",src:"Classic",cat:"AVL",diff:"Medium",
    stmt:"What is the minimum number of nodes in an AVL tree of height h? Write a recursive formula.",
    constraints:"Recursive definition",
    examples:"h=0: 1 node\\nh=1: 2 nodes\\nh=2: 4 nodes\\nh=3: 7 nodes",
    hints:["An AVL tree of height h has subtrees of height h-1 and h-2 (minimum case).","N(h) = N(h-1) + N(h-2) + 1.","This is similar to Fibonacci!"],
    solution:"FUNCTION minAVLNodes(h):\n    IF h == 0: RETURN 1\n    IF h == 1: RETURN 2\n    RETURN minAVLNodes(h-1) + minAVLNodes(h-2) + 1\n\n// Closed form: N(h) ~ phi^h / sqrt(5)\n// This proves AVL height is O(log n)",
    explain:"Fibonacci-like recurrence. Minimum AVL tree packs the fewest nodes per height level.",complexity:"O(phi^h)"},
  // ── SORTING (8) ──
  {id:"sort-1",title:"Bubble Sort",src:"Classic",cat:"Sorting",diff:"Easy",
    stmt:"Write the bubble sort algorithm. Repeatedly swap adjacent elements if they're in the wrong order.",
    constraints:"O(n^2) time, O(1) space, stable",
    examples:"Input: [5, 3, 8, 1, 2]\\nPass 1: [3, 5, 1, 2, 8]\\nOutput: [1, 2, 3, 5, 8]",
    hints:["Outer loop: n-1 passes.","Inner loop: compare adjacent pairs, swap if needed.","After each pass, the largest unsorted element bubbles to its correct position."],
    solution:"FUNCTION bubbleSort(A, n):\n    FOR i FROM 0 TO n-2:\n        FOR j FROM 0 TO n-i-2:\n            IF A[j] > A[j+1]:\n                swap(A[j], A[j+1])",
    explain:"Each pass moves the largest unsorted element to its final position. O(n^2) comparisons.",complexity:"O(n^2)"},
  {id:"sort-2",title:"Selection Sort",src:"Classic",cat:"Sorting",diff:"Easy",
    stmt:"Write the selection sort algorithm. Find the minimum in unsorted portion, swap to front.",
    constraints:"O(n^2) time, O(1) space",
    examples:"Input: [64, 25, 12, 22, 11]\\nStep 1: find min=11, swap with 64 -> [11, 25, 12, 22, 64]\\nOutput: [11, 12, 22, 25, 64]",
    hints:["For each position i, find the minimum in A[i..n-1].","Swap the minimum with A[i].","Repeat for all positions."],
    solution:"FUNCTION selectionSort(A, n):\n    FOR i FROM 0 TO n-2:\n        minIdx ← i\n        FOR j FROM i+1 TO n-1:\n            IF A[j] < A[minIdx]:\n                minIdx ← j\n        swap(A[i], A[minIdx])",
    explain:"Find minimum in unsorted portion, place at front. Always O(n^2) regardless of input.",complexity:"O(n^2)"},
  {id:"sort-3",title:"Insertion Sort",src:"Classic",cat:"Sorting",diff:"Easy",
    stmt:"Write the insertion sort algorithm. Insert each element into its correct position in the sorted portion.",
    constraints:"O(n^2) worst, O(n) best (already sorted), stable",
    examples:"Input: [5, 2, 4, 6, 1, 3]\\nStep 1: insert 2 -> [2, 5, 4, 6, 1, 3]\\nOutput: [1, 2, 3, 4, 5, 6]",
    hints:["Start from index 1. Save current element as key.","Shift elements larger than key to the right.","Place key in its correct position."],
    solution:"FUNCTION insertionSort(A, n):\n    FOR i FROM 1 TO n-1:\n        key ← A[i]\n        j ← i - 1\n        WHILE j >= 0 AND A[j] > key:\n            A[j+1] ← A[j]\n            j ← j - 1\n        A[j+1] ← key",
    explain:"Like sorting cards in hand. Best case O(n) if already sorted. Stable sort.",complexity:"O(n^2)"},
  {id:"sort-4",title:"Merge Sort",src:"Lec 24",cat:"Sorting",diff:"Medium",
    stmt:"Write the merge sort algorithm using divide and conquer.",
    constraints:"O(n log n) time, O(n) space, stable",
    examples:"Input: [38, 27, 43, 3, 9, 82, 10]\\nSplit: [38,27,43,3] + [9,82,10]\\nOutput: [3, 9, 10, 27, 38, 43, 82]",
    hints:["Divide array in half recursively until size 1.","Merge two sorted halves back together.","Merge step: compare fronts of both halves, take the smaller."],
    solution:"FUNCTION mergeSort(A, lo, hi):\n    IF lo >= hi: RETURN\n    mid ← (lo + hi) / 2\n    mergeSort(A, lo, mid)\n    mergeSort(A, mid+1, hi)\n    merge(A, lo, mid, hi)\n\nFUNCTION merge(A, lo, mid, hi):\n    temp ← copy of A[lo..hi]\n    i ← lo, j ← mid+1, k ← lo\n    WHILE i <= mid AND j <= hi:\n        IF temp[i-lo] <= temp[j-lo]:\n            A[k] ← temp[i-lo]\n            i ← i + 1\n        ELSE:\n            A[k] ← temp[j-lo]\n            j ← j + 1\n        k ← k + 1\n    // Copy remaining\n    WHILE i <= mid: A[k] ← temp[i-lo]; i++; k++\n    WHILE j <= hi: A[k] ← temp[j-lo]; j++; k++",
    explain:"T(n) = 2T(n/2) + O(n). log n levels, O(n) work per level. Stable, but needs O(n) extra space.",complexity:"O(n log n)"},
  {id:"sort-5",title:"Quick Sort (Lomuto Partition)",src:"Lec 24",cat:"Sorting",diff:"Medium",
    stmt:"Write quick sort with Lomuto partition scheme (pivot = last element).",
    constraints:"O(n log n) average, O(n^2) worst",
    examples:"Input: [10, 7, 8, 9, 1, 5], pivot=5\\nAfter partition: [1, 5, 8, 9, 7, 10]\\nOutput: [1, 5, 7, 8, 9, 10]",
    hints:["Choose last element as pivot.","Partition: elements < pivot go left, >= pivot go right.","Recursively sort left and right partitions."],
    solution:"FUNCTION quickSort(A, lo, hi):\n    IF lo < hi:\n        p ← partition(A, lo, hi)\n        quickSort(A, lo, p-1)\n        quickSort(A, p+1, hi)\n\nFUNCTION partition(A, lo, hi):\n    pivot ← A[hi]\n    i ← lo - 1\n    FOR j FROM lo TO hi-1:\n        IF A[j] < pivot:\n            i ← i + 1\n            swap(A[i], A[j])\n    swap(A[i+1], A[hi])\n    RETURN i + 1",
    explain:"Lomuto partition places pivot in correct position. Average O(n log n), worst O(n^2) if already sorted.",complexity:"O(n log n) avg"},
  {id:"sort-6",title:"Counting Sort",src:"Lec 24",cat:"Sorting",diff:"Medium",
    stmt:"Write counting sort for an array of integers in range [0, k].",
    constraints:"O(n + k) time, O(k) space, stable",
    examples:"Input: [1, 4, 1, 2, 7, 5, 2], k=7\\nOutput: [1, 1, 2, 2, 4, 5, 7]",
    hints:["Count occurrences of each value in a count array.","Compute cumulative counts (prefix sums).","Place elements in output array using the counts."],
    solution:"FUNCTION countingSort(A, n, k):\n    count ← array of size k+1, all zeros\n    FOR i FROM 0 TO n-1:\n        count[A[i]] ← count[A[i]] + 1\n    FOR i FROM 1 TO k:\n        count[i] ← count[i] + count[i-1]\n    output ← array of size n\n    FOR i FROM n-1 DOWN TO 0:\n        output[count[A[i]]-1] ← A[i]\n        count[A[i]] ← count[A[i]] - 1\n    RETURN output",
    explain:"Non-comparison sort. O(n+k) when k is not too large. Stable if we iterate backwards.",complexity:"O(n + k)"},
  {id:"sort-7",title:"Is Array Sorted?",src:"Classic",cat:"Sorting",diff:"Easy",
    stmt:"Write an algorithm to check if an array is sorted in non-decreasing order.",
    constraints:"O(n) time",
    examples:"Input: [1, 2, 3, 4, 5] -> true\\nInput: [1, 3, 2, 4] -> false",
    hints:["Compare each element with the next.","If any element is greater than the next, return false.","One pass is sufficient."],
    solution:"FUNCTION isSorted(A, n):\n    FOR i FROM 0 TO n-2:\n        IF A[i] > A[i+1]:\n            RETURN false\n    RETURN true",
    explain:"Single pass comparison of adjacent elements.",complexity:"O(n)"},
  {id:"sort-8",title:"Merge Two Sorted Arrays",src:"PS1 Q2",cat:"Sorting",diff:"Medium",
    stmt:"Merge two sorted arrays into a single sorted array. (Different from PS1 Q2 - this creates a new array.)",
    constraints:"O(n + m) time",
    examples:"Input: A = [1, 3, 5], B = [2, 4, 6]\\nOutput: [1, 2, 3, 4, 5, 6]",
    hints:["Use two pointers, one for each array.","Compare current elements, take the smaller.","When one array is exhausted, copy the rest of the other."],
    solution:"FUNCTION mergeSorted(A, B):\n    result ← empty array\n    i ← 0, j ← 0\n    WHILE i < size(A) AND j < size(B):\n        IF A[i] <= B[j]:\n            append(result, A[i])\n            i ← i + 1\n        ELSE:\n            append(result, B[j])\n            j ← j + 1\n    WHILE i < size(A): append(result, A[i]); i++\n    WHILE j < size(B): append(result, B[j]); j++\n    RETURN result",
    explain:"Two-pointer merge. Each element is compared at most once. This is the merge step of merge sort.",complexity:"O(n + m)"},
  // ── MORE ARRAY (4) ──
  {id:"arr-6",title:"Move Zeroes to End",src:"Leetcode 283",cat:"Array",diff:"Easy",
    stmt:"Move all zeros to the end of the array while maintaining the relative order of non-zero elements. Do it in-place.",
    constraints:"O(n) time, O(1) space, in-place",
    examples:"Input: [0, 1, 0, 3, 12]\\nOutput: [1, 3, 12, 0, 0]",
    hints:["Use a write pointer that tracks where to place the next non-zero.","Scan through: if element is non-zero, place it at write pointer and advance.","Fill remaining positions with zeros."],
    solution:"FUNCTION moveZeroes(A, n):\n    write ← 0\n    FOR i FROM 0 TO n-1:\n        IF A[i] != 0:\n            A[write] ← A[i]\n            write ← write + 1\n    FOR i FROM write TO n-1:\n        A[i] ← 0",
    explain:"Write pointer collects non-zeros in order, then fills the rest with zeros.",complexity:"O(n)"},
  {id:"arr-7",title:"Find Peak Element",src:"Leetcode 162",cat:"Array",diff:"Medium",
    stmt:"Find any peak element (greater than its neighbors) in O(log n) time.",
    constraints:"O(log n) time",
    examples:"Input: [1, 2, 3, 1]\\nOutput: index 2 (value 3 is a peak)\\n\\nInput: [1, 2, 1, 3, 5, 6, 4]\\nOutput: index 1 or 5",
    hints:["Binary search approach.","If mid element is less than its right neighbor, a peak exists on the right.","Otherwise, a peak exists on the left (including mid)."],
    solution:"FUNCTION findPeak(A, n):\n    lo ← 0, hi ← n - 1\n    WHILE lo < hi:\n        mid ← (lo + hi) / 2\n        IF A[mid] < A[mid + 1]:\n            lo ← mid + 1\n        ELSE:\n            hi ← mid\n    RETURN lo",
    explain:"Binary search on the slope. Always converges to a peak. O(log n).",complexity:"O(log n)"},
  {id:"arr-8",title:"Product of Array Except Self",src:"Leetcode 238",cat:"Array",diff:"Medium",
    stmt:"Given array A, return array where result[i] = product of all elements except A[i]. No division allowed.",
    constraints:"O(n) time, O(1) extra space (output doesn't count)",
    examples:"Input: [1, 2, 3, 4]\\nOutput: [24, 12, 8, 6]",
    hints:["Build prefix products from the left.","Build suffix products from the right.","result[i] = left_product[i] * right_product[i]."],
    solution:"FUNCTION productExceptSelf(A, n):\n    result ← array of size n\n    // Left pass: prefix products\n    result[0] ← 1\n    FOR i FROM 1 TO n-1:\n        result[i] ← result[i-1] * A[i-1]\n    // Right pass: multiply by suffix products\n    right ← 1\n    FOR i FROM n-2 DOWN TO 0:\n        right ← right * A[i+1]\n        result[i] ← result[i] * right\n    RETURN result",
    explain:"Two passes: left products then right products. No division needed.",complexity:"O(n)"},
  {id:"arr-9",title:"Contains Duplicate",src:"Leetcode 217",cat:"Array",diff:"Easy",
    stmt:"Determine if an array contains any duplicate values.",
    constraints:"O(n) time using hash set",
    examples:"Input: [1, 2, 3, 1] -> true\\nInput: [1, 2, 3, 4] -> false",
    hints:["Use a hash set to track seen values.","For each element, check if it's already in the set.","If found, return true. Otherwise add it."],
    solution:"FUNCTION containsDuplicate(A):\n    seen ← empty hash set\n    FOR each val in A:\n        IF val in seen:\n            RETURN true\n        add val to seen\n    RETURN false",
    explain:"Hash set gives O(1) lookup. One pass through the array.",complexity:"O(n)"},
  // ── MORE LINKED LIST (4) ──
  {id:"ll-6",title:"Delete Node (Given Only That Node)",src:"Leetcode 237",cat:"Linked List",diff:"Easy",
    stmt:"Delete a node from a singly linked list given only access to that node (not the head). The node is guaranteed not to be the tail.",
    constraints:"O(1) time",
    examples:"Input: list = 4->5->1->9, node = 5\\nOutput: 4->1->9",
    hints:["You can't access the previous node.","Copy the next node's value into the current node.","Then delete the next node."],
    solution:"FUNCTION deleteNode(node):\n    node.data ← node.next.data\n    node.next ← node.next.next",
    explain:"Copy-and-skip trick. Copy next's value, then bypass next. Effectively deletes the node.",complexity:"O(1)"},
  {id:"ll-7",title:"Intersection of Two LLs",src:"Leetcode 160",cat:"Linked List",diff:"Medium",
    stmt:"Find the node where two singly linked lists intersect. If they don't intersect, return null.",
    constraints:"O(n+m) time, O(1) space",
    examples:"Input: A = 1->2->3->6->7, B = 4->5->6->7 (intersect at 6)\\nOutput: node 6",
    hints:["Calculate lengths of both lists.","Advance the longer list's pointer by the length difference.","Walk both pointers together until they meet."],
    solution:"FUNCTION getIntersection(A, B):\n    lenA ← length(A)\n    lenB ← length(B)\n    // Advance the longer one\n    WHILE lenA > lenB:\n        A ← A.next; lenA--\n    WHILE lenB > lenA:\n        B ← B.next; lenB--\n    // Walk together\n    WHILE A != B:\n        A ← A.next\n        B ← B.next\n    RETURN A  // null if no intersection",
    explain:"Align starting positions by advancing the longer list, then walk in lockstep.",complexity:"O(n+m)"},
  {id:"ll-8",title:"Copy LL with Random Pointer",src:"Leetcode 138",cat:"Linked List",diff:"Hard",
    stmt:"Deep copy a linked list where each node has a next pointer and a random pointer that can point to any node.",
    constraints:"O(n) time, O(n) space",
    examples:"Input: [[7,null],[13,0],[11,4],[10,2],[1,0]]\\nOutput: Deep copy with same structure",
    hints:["Use a hash map: original node -> copied node.","First pass: create all copied nodes and store in map.","Second pass: set next and random pointers using the map."],
    solution:"FUNCTION copyRandomList(head):\n    IF head is null: RETURN null\n    map ← empty hash map\n    // Pass 1: create copies\n    curr ← head\n    WHILE curr != null:\n        map[curr] ← new Node(curr.data)\n        curr ← curr.next\n    // Pass 2: set pointers\n    curr ← head\n    WHILE curr != null:\n        map[curr].next ← map[curr.next]\n        map[curr].random ← map[curr.random]\n        curr ← curr.next\n    RETURN map[head]",
    explain:"Hash map maps original->copy. Two passes: create nodes, then wire pointers.",complexity:"O(n)"},
  {id:"ll-9",title:"Rotate Linked List by K",src:"Leetcode 61",cat:"Linked List",diff:"Medium",
    stmt:"Rotate a linked list to the right by k places. [1->2->3->4->5], k=2 -> [4->5->1->2->3].",
    constraints:"O(n) time",
    examples:"Input: 1->2->3->4->5, k=2\\nOutput: 4->5->1->2->3",
    hints:["Find the length and connect tail to head (make circular).","The new tail is at position (n - k % n - 1) from start.","Break the circle at the new tail."],
    solution:"FUNCTION rotateRight(head, k):\n    IF head is null: RETURN null\n    // Find length + tail\n    n ← 1; tail ← head\n    WHILE tail.next != null:\n        tail ← tail.next; n++\n    k ← k % n\n    IF k == 0: RETURN head\n    // Make circular\n    tail.next ← head\n    // Find new tail (n-k-1 steps from head)\n    newTail ← head\n    FOR i FROM 1 TO n-k-1:\n        newTail ← newTail.next\n    newHead ← newTail.next\n    newTail.next ← null\n    RETURN newHead",
    explain:"Make circular, walk to new break point, break the circle. Handle k > n with modulo.",complexity:"O(n)"},
  // ── MORE RECURSION/TREE (7) ──
  {id:"rec-4",title:"Tower of Hanoi",src:"Classic",cat:"Recursion",diff:"Medium",
    stmt:"Solve Tower of Hanoi: move n disks from source to destination using auxiliary peg. Only one disk at a time, no larger disk on smaller.",
    constraints:"O(2^n) moves",
    examples:"Input: n=3, A->C using B\\nOutput: A->C, A->B, C->B, A->C, B->A, B->C, A->C (7 moves)",
    hints:["Move n-1 disks from source to auxiliary.","Move the largest disk from source to destination.","Move n-1 disks from auxiliary to destination."],
    solution:"FUNCTION hanoi(n, source, dest, aux):\n    IF n == 1:\n        print(\"Move disk 1 from\", source, \"to\", dest)\n        RETURN\n    hanoi(n-1, source, aux, dest)\n    print(\"Move disk\", n, \"from\", source, \"to\", dest)\n    hanoi(n-1, aux, dest, source)",
    explain:"Recursive decomposition: move n-1 disks aside, move biggest, move n-1 back. 2^n - 1 total moves.",complexity:"O(2^n)"},
  {id:"rec-5",title:"Check if BST (using min/max)",src:"Leetcode 98",cat:"Recursion",diff:"Medium",
    stmt:"Validate a BST recursively by passing min/max bounds at each node.",
    constraints:"O(n) time",
    examples:"Input: [5,1,7,null,null,6,8] -> true\\nInput: [5,1,4] -> false (4 < 5 but in right subtree)",
    hints:["Root has range (-inf, +inf).","Left child inherits (min, parent.val).","Right child inherits (parent.val, max)."],
    solution:"FUNCTION isValidBST(node, min, max):\n    IF node is null: RETURN true\n    IF node.data <= min OR node.data >= max:\n        RETURN false\n    RETURN isValidBST(node.left, min, node.data)\n       AND isValidBST(node.right, node.data, max)\n\n// Call: isValidBST(root, -INF, +INF)",
    explain:"Each node has a valid range from ancestors. Left narrows max, right narrows min.",complexity:"O(n)"},
  {id:"tree-5",title:"Diameter of Binary Tree",src:"Leetcode 543",cat:"Tree",diff:"Medium",
    stmt:"Find the diameter (longest path between any two nodes) of a binary tree. The path doesn't need to go through the root.",
    constraints:"O(n) time",
    examples:"Input: Tree [1,2,3,4,5]\\nOutput: 3 (path 4->2->1->3)",
    hints:["At each node, the path through it = left height + right height.","Track the maximum path seen globally.","Compute heights recursively, updating diameter as a side effect."],
    solution:"FUNCTION diameter(root):\n    maxDiam ← 0\n    helper(root)\n    RETURN maxDiam\n\nFUNCTION helper(node):\n    IF node is null: RETURN 0\n    leftH ← helper(node.left)\n    rightH ← helper(node.right)\n    maxDiam ← max(maxDiam, leftH + rightH)\n    RETURN 1 + max(leftH, rightH)",
    explain:"At each node, diameter through it = leftH + rightH. Track the global maximum.",complexity:"O(n)"},
  {id:"tree-6",title:"Serialize Binary Tree",src:"Leetcode 297",cat:"Tree",diff:"Hard",
    stmt:"Write algorithms to serialize a binary tree to a string and deserialize it back.",
    constraints:"O(n) time for both",
    examples:"Input: Tree [1,2,3,null,null,4,5]\\nSerialized: \"1,2,null,null,3,4,null,null,5,null,null\"\\nDeserialized: original tree",
    hints:["Use preorder traversal for serialization.","Mark null nodes with a sentinel (e.g. 'null' or '#').","For deserialization, read tokens in order and recursively build the tree."],
    solution:"FUNCTION serialize(root):\n    IF root is null: RETURN \"null\"\n    RETURN str(root.data) + \",\" +\n        serialize(root.left) + \",\" +\n        serialize(root.right)\n\nFUNCTION deserialize(data):\n    tokens ← split(data, \",\")\n    idx ← 0\n    RETURN buildTree(tokens)\n\nFUNCTION buildTree(tokens):\n    IF tokens[idx] == \"null\":\n        idx ← idx + 1\n        RETURN null\n    node ← new Node(int(tokens[idx]))\n    idx ← idx + 1\n    node.left ← buildTree(tokens)\n    node.right ← buildTree(tokens)\n    RETURN node",
    explain:"Preorder with null markers. Deserialization reads tokens in same order to rebuild.",complexity:"O(n)"},
  {id:"tree-7",title:"Path Sum",src:"Leetcode 112",cat:"Tree",diff:"Easy",
    stmt:"Determine if a binary tree has a root-to-leaf path where values sum to a given target.",
    constraints:"O(n) time",
    examples:"Input: Tree [5,4,8,11,null,13,4,7,2,null,null,null,1], target=22\\nOutput: true (path: 5->4->11->2)",
    hints:["Subtract current node's value from target as you go down.","At a leaf, check if remaining target equals 0.","Recurse on both children."],
    solution:"FUNCTION hasPathSum(node, target):\n    IF node is null: RETURN false\n    target ← target - node.data\n    IF node.left is null AND node.right is null:\n        RETURN target == 0\n    RETURN hasPathSum(node.left, target)\n        OR hasPathSum(node.right, target)",
    explain:"Subtract values going down. At leaf, check if we've exactly reached 0.",complexity:"O(n)"},
  {id:"tree-8",title:"Level Order with Levels",src:"Leetcode 102",cat:"Tree",diff:"Medium",
    stmt:"Return level order traversal as a list of lists, where each sublist contains values at that level.",
    constraints:"O(n) time",
    examples:"Input: Tree [3,9,20,null,null,15,7]\\nOutput: [[3], [9,20], [15,7]]",
    hints:["Use a queue for BFS.","Process all nodes at current level before moving to next.","Track level size: process exactly queue.size() nodes per level."],
    solution:"FUNCTION levelOrder(root):\n    IF root is null: RETURN []\n    result ← []\n    Q ← empty queue\n    enqueue(Q, root)\n    WHILE NOT isEmpty(Q):\n        levelSize ← size(Q)\n        level ← []\n        FOR i FROM 1 TO levelSize:\n            node ← dequeue(Q)\n            append(level, node.data)\n            IF node.left != null: enqueue(Q, node.left)\n            IF node.right != null: enqueue(Q, node.right)\n        append(result, level)\n    RETURN result",
    explain:"BFS with level tracking. Process exactly levelSize nodes before moving to next level.",complexity:"O(n)"},
  {id:"tree-9",title:"Lowest Common Ancestor (BT)",src:"Leetcode 236",cat:"Tree",diff:"Medium",
    stmt:"Find the lowest common ancestor of two nodes in a general binary tree (not necessarily BST).",
    constraints:"O(n) time",
    examples:"Input: Tree [3,5,1,6,2,0,8], p=5, q=1\\nOutput: 3\\n\\nInput: same tree, p=5, q=4\\nOutput: 5",
    hints:["If current node is p or q, return it.","Recursively search left and right subtrees.","If both return non-null, current node is the LCA. If only one returns non-null, that's the LCA."],
    solution:"FUNCTION lowestCommonAncestor(root, p, q):\n    IF root is null: RETURN null\n    IF root == p OR root == q: RETURN root\n    left ← lowestCommonAncestor(root.left, p, q)\n    right ← lowestCommonAncestor(root.right, p, q)\n    IF left != null AND right != null:\n        RETURN root\n    RETURN left if left != null else right",
    explain:"If p and q are in different subtrees, root is LCA. Otherwise, the non-null result propagates up.",complexity:"O(n)"},
  // ── MORE QUEUE (4) ──
  {id:"que-3",title:"Implement Queue using Stacks",src:"Leetcode 232",cat:"Queue",diff:"Medium",
    stmt:"Implement a FIFO queue using only two stacks.",
    constraints:"Amortized O(1) per operation",
    examples:"enqueue(1), enqueue(2), dequeue() -> 1, enqueue(3), dequeue() -> 2",
    hints:["Use an 'in' stack for enqueue and an 'out' stack for dequeue.","When 'out' is empty, pour all of 'in' into 'out' (reverses order).","This gives amortized O(1) per operation."],
    solution:"FUNCTION enqueue(val):\n    push(inStack, val)\n\nFUNCTION dequeue():\n    IF isEmpty(outStack):\n        WHILE NOT isEmpty(inStack):\n            push(outStack, pop(inStack))\n    RETURN pop(outStack)\n\nFUNCTION peek():\n    IF isEmpty(outStack):\n        WHILE NOT isEmpty(inStack):\n            push(outStack, pop(inStack))\n    RETURN top(outStack)",
    explain:"Lazy transfer: only move elements when outStack is empty. Each element transferred at most once.",complexity:"O(1) amortized"},
  {id:"que-4",title:"Sliding Window Maximum",src:"Leetcode 239",cat:"Queue",diff:"Hard",
    stmt:"Given array and window size k, find the maximum in each sliding window. Use a deque.",
    constraints:"O(n) time",
    examples:"Input: [1,3,-1,-3,5,3,6,7], k=3\\nOutput: [3,3,5,5,6,7]",
    hints:["Use a deque storing indices, maintaining decreasing order of values.","Remove indices outside the window from the front.","Remove smaller elements from the back before adding new one."],
    solution:"FUNCTION maxSlidingWindow(A, k):\n    dq ← empty deque\n    result ← []\n    FOR i FROM 0 TO size(A)-1:\n        // Remove elements outside window\n        WHILE dq not empty AND front(dq) <= i-k:\n            removeFront(dq)\n        // Remove smaller elements from back\n        WHILE dq not empty AND A[back(dq)] < A[i]:\n            removeBack(dq)\n        addBack(dq, i)\n        IF i >= k-1:\n            append(result, A[front(dq)])\n    RETURN result",
    explain:"Deque maintains decreasing order. Front is always the max of current window. O(n) total.",complexity:"O(n)"},
  {id:"que-5",title:"First Non-Repeating in Stream",src:"Classic",cat:"Queue",diff:"Medium",
    stmt:"Given a stream of characters, find the first non-repeating character at each step using a queue.",
    constraints:"O(1) per character",
    examples:"Input stream: a,a,b,c,b\\nAfter each: a, -1, b, b, c",
    hints:["Use a queue to track order + a frequency map.","Enqueue each new character.","Pop from front while front has frequency > 1."],
    solution:"FUNCTION firstNonRepeating(stream):\n    Q ← empty queue\n    freq ← empty hash map\n    FOR each char c in stream:\n        freq[c] ← freq[c] + 1\n        enqueue(Q, c)\n        WHILE NOT isEmpty(Q) AND freq[front(Q)] > 1:\n            dequeue(Q)\n        IF isEmpty(Q): print(-1)\n        ELSE: print(front(Q))",
    explain:"Queue preserves insertion order. Pop repeated characters from front. Front is always first unique.",complexity:"O(1) per char"},
  {id:"que-6",title:"Circular Queue Implementation",src:"Lec 5",cat:"Queue",diff:"Medium",
    stmt:"Implement a circular queue with enqueue, dequeue, peek, isEmpty, and isFull using a fixed-size array.",
    constraints:"All operations O(1)",
    examples:"capacity=3: enqueue(1), enqueue(2), enqueue(3), isFull->true\\ndequeue()->1, enqueue(4), peek()->2",
    hints:["Track front, size, and capacity.","rear = (front + size) % capacity.","Full when size == capacity. Empty when size == 0."],
    solution:"FUNCTION enqueue(Q, val):\n    IF size == capacity: ERROR \"full\"\n    rear ← (front + size) % capacity\n    Q[rear] ← val\n    size ← size + 1\n\nFUNCTION dequeue(Q):\n    IF size == 0: ERROR \"empty\"\n    val ← Q[front]\n    front ← (front + 1) % capacity\n    size ← size - 1\n    RETURN val\n\nFUNCTION peek(Q):\n    IF size == 0: ERROR \"empty\"\n    RETURN Q[front]",
    explain:"Modular arithmetic wraps indices around. front+size gives rear position.",complexity:"O(1) all ops"},
  // ── MORE STACK (4) ──
  {id:"stk-5",title:"Valid Parentheses (3 types)",src:"Leetcode 20",cat:"Stack",diff:"Easy",
    stmt:"Check if a string with (){}[] has valid matching brackets.",
    constraints:"O(n) time",
    examples:"Input: \"({[]})\" -> true\\nInput: \"([)]\" -> false\\nInput: \"{[}\" -> false",
    hints:["Push opening brackets onto stack.","On closing bracket, check if top of stack matches.","At end, stack should be empty."],
    solution:"FUNCTION isValid(s):\n    S ← empty stack\n    FOR each char c in s:\n        IF c is '(' or '{' or '[':\n            push(S, c)\n        ELSE:\n            IF isEmpty(S): RETURN false\n            top ← pop(S)\n            IF NOT matches(top, c): RETURN false\n    RETURN isEmpty(S)\n\nFUNCTION matches(open, close):\n    RETURN (open='(' AND close=')') OR\n           (open='{' AND close='}') OR\n           (open='[' AND close=']')",
    explain:"Stack tracks unmatched openers. Each closer must match the most recent opener.",complexity:"O(n)"},
  {id:"stk-6",title:"Daily Temperatures",src:"Leetcode 739",cat:"Stack",diff:"Medium",
    stmt:"Given daily temperatures, find how many days you have to wait for a warmer temperature. Use a stack.",
    constraints:"O(n) time",
    examples:"Input: [73,74,75,71,69,72,76,73]\\nOutput: [1,1,4,2,1,1,0,0]",
    hints:["Use a stack storing indices of temperatures.","For each new temperature, pop indices where temp is smaller.","The difference in indices is the wait time."],
    solution:"FUNCTION dailyTemperatures(T):\n    n ← size(T)\n    result ← array of size n, all zeros\n    S ← empty stack\n    FOR i FROM 0 TO n-1:\n        WHILE NOT isEmpty(S) AND T[top(S)] < T[i]:\n            idx ← pop(S)\n            result[idx] ← i - idx\n        push(S, i)\n    RETURN result",
    explain:"Monotonic decreasing stack. When we find a warmer day, pop and record the gap.",complexity:"O(n)"},
  {id:"stk-7",title:"Largest Rectangle in Histogram",src:"Leetcode 84",cat:"Stack",diff:"Hard",
    stmt:"Find the largest rectangular area in a histogram represented by an array of bar heights.",
    constraints:"O(n) time using stack",
    examples:"Input: [2,1,5,6,2,3]\\nOutput: 10 (bars 5,6 form 2*5=10)",
    hints:["Use a stack to track bar indices in increasing height order.","When a shorter bar is found, pop and calculate area.","The width extends from the new stack top to the current position."],
    solution:"FUNCTION largestRectangle(heights):\n    S ← empty stack\n    maxArea ← 0\n    n ← size(heights)\n    FOR i FROM 0 TO n:\n        h ← (i == n) ? 0 : heights[i]\n        WHILE NOT isEmpty(S) AND heights[top(S)] > h:\n            height ← heights[pop(S)]\n            width ← isEmpty(S) ? i : (i - top(S) - 1)\n            maxArea ← max(maxArea, height * width)\n        push(S, i)\n    RETURN maxArea",
    explain:"Monotonic increasing stack. Each bar is pushed and popped once. Area = height * width between boundaries.",complexity:"O(n)"},
  {id:"stk-8",title:"Decode String",src:"Leetcode 394",cat:"Stack",diff:"Medium",
    stmt:"Decode an encoded string: \"3[a2[c]]\" -> \"accaccacc\".",
    constraints:"O(n) time",
    examples:"Input: \"3[a]2[bc]\" -> \"aaabcbc\"\\nInput: \"2[abc]3[cd]ef\" -> \"abcabccdcdcdef\"",
    hints:["Use two stacks: one for counts, one for strings.","On '[': push current count and string, reset them.","On ']': pop count and string, repeat current string that many times and concatenate."],
    solution:"FUNCTION decodeString(s):\n    countStack ← empty stack\n    strStack ← empty stack\n    currentStr ← \"\"\n    k ← 0\n    FOR each char c in s:\n        IF c is digit:\n            k ← k * 10 + int(c)\n        ELSE IF c == '[':\n            push(countStack, k)\n            push(strStack, currentStr)\n            currentStr ← \"\"\n            k ← 0\n        ELSE IF c == ']':\n            count ← pop(countStack)\n            prev ← pop(strStack)\n            currentStr ← prev + repeat(currentStr, count)\n        ELSE:\n            currentStr ← currentStr + c\n    RETURN currentStr",
    explain:"Two stacks handle nesting. On '[' save context, on ']' restore and multiply.",complexity:"O(n)"},
  // ── MORE BST (4) ──
  {id:"bst-5",title:"BST Iterator (Inorder)",src:"Leetcode 173",cat:"BST",diff:"Medium",
    stmt:"Implement an iterator over a BST that returns elements in inorder (ascending). next() and hasNext() should be O(1) amortized.",
    constraints:"O(1) amortized per call, O(h) space",
    examples:"BST [7,3,15,null,null,9,20]\\nnext() -> 3, next() -> 7, next() -> 9, hasNext() -> true",
    hints:["Use a stack. Push all left children of root.","next(): pop top, if it has right child, push all left children of right.","hasNext(): stack is not empty."],
    solution:"FUNCTION BSTIterator(root):\n    S ← empty stack\n    pushAllLeft(root)\n\nFUNCTION pushAllLeft(node):\n    WHILE node != null:\n        push(S, node)\n        node ← node.left\n\nFUNCTION next():\n    node ← pop(S)\n    pushAllLeft(node.right)\n    RETURN node.data\n\nFUNCTION hasNext():\n    RETURN NOT isEmpty(S)",
    explain:"Controlled inorder traversal. Stack holds at most h nodes. Each node pushed/popped once -> O(1) amortized.",complexity:"O(1) amortized"},
  {id:"bst-6",title:"Delete Node in BST",src:"Lec 14-15",cat:"BST",diff:"Medium",
    stmt:"Write the full BST delete algorithm handling all 3 cases: leaf, one child, two children.",
    constraints:"O(h) time",
    examples:"Input: Delete 3 from [5,3,6,2,4]\\nCase: 2 children -> replace with inorder successor (4)\\nOutput: [5,4,6,2]",
    hints:["Case 1 (leaf): just remove.","Case 2 (one child): replace with the child.","Case 3 (two children): find inorder successor (min of right subtree), copy its value, delete it from right subtree."],
    solution:"FUNCTION deleteNode(root, key):\n    IF root is null: RETURN null\n    IF key < root.data:\n        root.left ← deleteNode(root.left, key)\n    ELSE IF key > root.data:\n        root.right ← deleteNode(root.right, key)\n    ELSE:\n        // Found the node\n        IF root.left is null: RETURN root.right\n        IF root.right is null: RETURN root.left\n        // Two children: find inorder successor\n        succ ← root.right\n        WHILE succ.left != null:\n            succ ← succ.left\n        root.data ← succ.data\n        root.right ← deleteNode(root.right, succ.data)\n    RETURN root",
    explain:"Three cases. Two-children case replaces with inorder successor (smallest in right subtree).",complexity:"O(h)"},
  {id:"bst-7",title:"BST to Sorted Doubly Linked List",src:"Leetcode 426",cat:"BST",diff:"Hard",
    stmt:"Convert a BST to a sorted circular doubly linked list in-place. Left pointer = prev, right pointer = next.",
    constraints:"O(n) time, in-place",
    examples:"Input: BST [4,2,5,1,3]\\nOutput: 1 <-> 2 <-> 3 <-> 4 <-> 5 (circular)",
    hints:["Do inorder traversal.","Track the previously visited node.","Link prev.right = current, current.left = prev."],
    solution:"FUNCTION bstToDoublyLL(root):\n    IF root is null: RETURN null\n    prev ← null\n    head ← null\n    inorderLink(root)\n    // Make circular\n    head.left ← prev\n    prev.right ← head\n    RETURN head\n\nFUNCTION inorderLink(node):\n    IF node is null: RETURN\n    inorderLink(node.left)\n    IF prev is null:\n        head ← node\n    ELSE:\n        prev.right ← node\n        node.left ← prev\n    prev ← node\n    inorderLink(node.right)",
    explain:"Inorder gives sorted order. Wire prev/next pointers during traversal. Close the circle at the end.",complexity:"O(n)"},
  {id:"bst-8",title:"Closest Value in BST",src:"Leetcode 270",cat:"BST",diff:"Easy",
    stmt:"Find the value in BST closest to a given target (float).",
    constraints:"O(h) time",
    examples:"Input: BST [4,2,5,1,3], target=3.7\\nOutput: 4",
    hints:["BST search: go left if target < node, right if target > node.","Track the closest value seen so far.","Update closest whenever |node.val - target| < |closest - target|."],
    solution:"FUNCTION closestValue(root, target):\n    closest ← root.data\n    WHILE root != null:\n        IF abs(root.data - target) < abs(closest - target):\n            closest ← root.data\n        IF target < root.data:\n            root ← root.left\n        ELSE:\n            root ← root.right\n    RETURN closest",
    explain:"BST search narrowing in on target. Track best candidate along the path.",complexity:"O(h)"},
  // ── MIXED/GRAPH INTRO (4) ──
  {id:"graph-1",title:"BFS Traversal",src:"Lec 21-22",cat:"Graph",diff:"Medium",
    stmt:"Write BFS traversal for a graph represented as an adjacency list.",
    constraints:"O(V + E) time",
    examples:"Input: Graph {0:[1,2], 1:[2], 2:[0,3], 3:[3]}, start=2\\nOutput: 2, 0, 3, 1",
    hints:["Use a queue and a visited set/array.","Enqueue start node, mark visited.","Dequeue, visit, enqueue all unvisited neighbors."],
    solution:"FUNCTION bfs(graph, start):\n    visited ← set containing start\n    Q ← empty queue\n    enqueue(Q, start)\n    WHILE NOT isEmpty(Q):\n        v ← dequeue(Q)\n        visit(v)\n        FOR each neighbor u of v:\n            IF u not in visited:\n                add u to visited\n                enqueue(Q, u)",
    explain:"Level-by-level exploration. Each vertex and edge processed once. O(V+E).",complexity:"O(V + E)"},
  {id:"graph-2",title:"DFS Traversal (Recursive)",src:"Lec 23",cat:"Graph",diff:"Medium",
    stmt:"Write recursive DFS traversal for a graph.",
    constraints:"O(V + E) time",
    examples:"Input: Graph {0:[1,2], 1:[2], 2:[0,3], 3:[3]}, start=2\\nOutput: 2, 0, 1, 3",
    hints:["Mark current node as visited.","Visit the node.","Recursively DFS all unvisited neighbors."],
    solution:"FUNCTION dfs(graph, v, visited):\n    add v to visited\n    visit(v)\n    FOR each neighbor u of v:\n        IF u not in visited:\n            dfs(graph, u, visited)",
    explain:"Depth-first: go as deep as possible before backtracking. Each vertex/edge visited once.",complexity:"O(V + E)"},
  {id:"graph-3",title:"Detect Cycle in Undirected Graph",src:"Classic",cat:"Graph",diff:"Medium",
    stmt:"Detect if an undirected graph contains a cycle using DFS.",
    constraints:"O(V + E) time",
    examples:"Input: 0-1, 1-2, 2-0 -> true (cycle)\\nInput: 0-1, 1-2 -> false",
    hints:["DFS: if we encounter a visited node that isn't the parent, there's a cycle.","Track the parent of each node during DFS.","An edge to a visited non-parent node means a back edge (cycle)."],
    solution:"FUNCTION hasCycle(graph, V):\n    visited ← array of size V, all false\n    FOR v FROM 0 TO V-1:\n        IF NOT visited[v]:\n            IF dfs(graph, v, -1, visited):\n                RETURN true\n    RETURN false\n\nFUNCTION dfs(graph, v, parent, visited):\n    visited[v] ← true\n    FOR each neighbor u of v:\n        IF NOT visited[u]:\n            IF dfs(graph, u, v, visited):\n                RETURN true\n        ELSE IF u != parent:\n            RETURN true  // back edge = cycle\n    RETURN false",
    explain:"DFS tracks parent. If neighbor is visited but not parent, we found a cycle.",complexity:"O(V + E)"},
  {id:"graph-4",title:"Topological Sort (Kahn's BFS)",src:"Classic",cat:"Graph",diff:"Hard",
    stmt:"Perform topological sort on a directed acyclic graph (DAG) using Kahn's algorithm (BFS with in-degrees).",
    constraints:"O(V + E) time",
    examples:"Input: 5->0, 5->2, 4->0, 4->1, 2->3, 3->1\\nOutput: [4, 5, 2, 0, 3, 1] (one valid ordering)",
    hints:["Compute in-degree for each vertex.","Enqueue all vertices with in-degree 0.","Process: dequeue, add to result, reduce in-degree of neighbors. Enqueue new zeros."],
    solution:"FUNCTION topologicalSort(graph, V):\n    inDegree ← array of size V, all zeros\n    FOR each edge (u, v) in graph:\n        inDegree[v] ← inDegree[v] + 1\n    Q ← empty queue\n    FOR v FROM 0 TO V-1:\n        IF inDegree[v] == 0:\n            enqueue(Q, v)\n    result ← []\n    WHILE NOT isEmpty(Q):\n        v ← dequeue(Q)\n        append(result, v)\n        FOR each neighbor u of v:\n            inDegree[u] ← inDegree[u] - 1\n            IF inDegree[u] == 0:\n                enqueue(Q, u)\n    IF size(result) != V: ERROR \"cycle exists\"\n    RETURN result",
    explain:"Process nodes with no incoming edges first. When all edges from a node are removed, its neighbors may become ready.",complexity:"O(V + E)"},
  // ── FINAL 4 ──
  {id:"rec-6",title:"Fibonacci (Memoized)",src:"Classic",cat:"Recursion",diff:"Easy",
    stmt:"Write Fibonacci with memoization to avoid exponential redundant calls.",
    constraints:"O(n) time, O(n) space",
    examples:"Input: n=6\\nOutput: 8 (0,1,1,2,3,5,8)\\n\\nInput: n=10\\nOutput: 55",
    hints:["Store computed results in an array/map.","Before computing fib(n), check if it's already stored.","If so, return it. Otherwise compute, store, and return."],
    solution:"FUNCTION fib(n, memo):\n    IF n <= 1: RETURN n\n    IF memo[n] is defined: RETURN memo[n]\n    memo[n] ← fib(n-1, memo) + fib(n-2, memo)\n    RETURN memo[n]",
    explain:"Memoization converts O(2^n) to O(n) by caching subproblem results. Classic dynamic programming intro.",complexity:"O(n)"},
  {id:"rec-7",title:"Binary Search (Recursive)",src:"Classic",cat:"Recursion",diff:"Easy",
    stmt:"Write binary search recursively.",
    constraints:"O(log n) time",
    examples:"Input: A = [1,3,5,7,9,11], target = 7\\nOutput: index 3\\n\\nInput: target = 4\\nOutput: -1",
    hints:["Compare target with middle element.","If equal, return. If less, search left half. If greater, search right half.","Base case: lo > hi means not found."],
    solution:"FUNCTION binarySearch(A, target, lo, hi):\n    IF lo > hi: RETURN -1\n    mid ← (lo + hi) / 2\n    IF A[mid] == target: RETURN mid\n    IF target < A[mid]:\n        RETURN binarySearch(A, target, lo, mid-1)\n    ELSE:\n        RETURN binarySearch(A, target, mid+1, hi)",
    explain:"Divide search space in half each call. log2(n) levels of recursion.",complexity:"O(log n)"},
  {id:"arr-10",title:"Best Time to Buy/Sell Stock",src:"Leetcode 121",cat:"Array",diff:"Easy",
    stmt:"Given stock prices by day, find max profit from one buy and one sell (must buy before sell).",
    constraints:"O(n) time, O(1) space",
    examples:"Input: [7,1,5,3,6,4]\\nOutput: 5 (buy at 1, sell at 6)\\n\\nInput: [7,6,4,3,1]\\nOutput: 0 (no profit possible)",
    hints:["Track the minimum price seen so far.","At each day, compute profit if sold today.","Track the maximum profit."],
    solution:"FUNCTION maxProfit(prices):\n    minPrice ← infinity\n    maxProfit ← 0\n    FOR each price in prices:\n        IF price < minPrice:\n            minPrice ← price\n        ELSE IF price - minPrice > maxProfit:\n            maxProfit ← price - minPrice\n    RETURN maxProfit",
    explain:"One pass: track running minimum and running maximum profit. Kadane's variant.",complexity:"O(n)"},
  {id:"ll-10",title:"Add Two Numbers (LL)",src:"Leetcode 2",cat:"Linked List",diff:"Medium",
    stmt:"Two numbers stored as reversed linked lists. Add them digit-by-digit and return the sum as a linked list.",
    constraints:"O(max(m,n)) time",
    examples:"Input: L1 = 2->4->3 (342), L2 = 5->6->4 (465)\\nOutput: 7->0->8 (807)\\n\\nInput: L1 = 9->9, L2 = 1\\nOutput: 0->0->1 (99+1=100)",
    hints:["Process both lists simultaneously, tracking carry.","sum = val1 + val2 + carry. digit = sum % 10. carry = sum / 10.","Don't forget the final carry if it's > 0."],
    solution:"FUNCTION addTwoNumbers(L1, L2):\n    dummy ← new Node(0)\n    curr ← dummy\n    carry ← 0\n    WHILE L1 != null OR L2 != null OR carry > 0:\n        sum ← carry\n        IF L1 != null: sum ← sum + L1.data; L1 ← L1.next\n        IF L2 != null: sum ← sum + L2.data; L2 ← L2.next\n        carry ← sum / 10\n        curr.next ← new Node(sum % 10)\n        curr ← curr.next\n    RETURN dummy.next",
    explain:"Elementary addition with carry. Dummy node simplifies head handling.",complexity:"O(max(m,n))"},
  // === ADDITIONAL PROBLEMS ===
  {id:"sll-1",title:"Find Length of SLL",src:"Classic",cat:"SLL",diff:"Easy",
    stmt:"Write an algorithm to count the number of nodes in a singly linked list.",
    constraints:"O(n) time",
    examples:"Input: 1->2->3->4->null\nOutput: 4",
    hints:["Start from head, count each node.","Traverse until null.","Return the count."],
    solution:"FUNCTION length(head):\n    count <- 0\n    curr <- head\n    WHILE curr != null:\n        count <- count + 1\n        curr <- curr.next\n    RETURN count",
    explain:"Simple traversal counting each node.",complexity:"O(n)"},
  {id:"sll-2",title:"Delete Last Node of SLL",src:"Classic",cat:"SLL",diff:"Easy",
    stmt:"Remove the last node from a singly linked list.",
    constraints:"O(n) time",
    examples:"Input: 1->2->3->4\nOutput: 1->2->3",
    hints:["Find the second-to-last node.","Traverse until curr.next.next is null.","Set curr.next = null."],
    solution:"FUNCTION deleteLast(head):\n    IF head is null OR head.next is null: RETURN null\n    curr <- head\n    WHILE curr.next.next != null:\n        curr <- curr.next\n    curr.next <- null\n    RETURN head",
    explain:"Find second-to-last node, set its next to null.",complexity:"O(n)"},
  {id:"sll-3",title:"Insert at Position K",src:"Classic",cat:"SLL",diff:"Easy",
    stmt:"Insert a new node at position k (0-indexed) in a singly linked list.",
    constraints:"O(k) time",
    examples:"Input: 1->2->4->5, insert 3 at pos 2\nOutput: 1->2->3->4->5",
    hints:["If k=0, insert at head.","Traverse to position k-1.","Wire newNode.next = curr.next, curr.next = newNode."],
    solution:"FUNCTION insertAt(head, k, val):\n    newNode <- new Node(val)\n    IF k == 0:\n        newNode.next <- head\n        RETURN newNode\n    curr <- head\n    FOR i FROM 0 TO k-2:\n        curr <- curr.next\n    newNode.next <- curr.next\n    curr.next <- newNode\n    RETURN head",
    explain:"Traverse to k-1, wire the new node in.",complexity:"O(k)"},
  {id:"sll-4",title:"Remove All Occurrences",src:"Leetcode 203",cat:"SLL",diff:"Easy",
    stmt:"Remove all nodes with a given value from a singly linked list.",
    constraints:"O(n) time",
    examples:"Input: 1->2->6->3->4->5->6, val=6\nOutput: 1->2->3->4->5",
    hints:["Use a dummy head to handle head removal.","If next.data == val, skip it.","Return dummy.next."],
    solution:"FUNCTION removeAll(head, val):\n    dummy <- new Node(0)\n    dummy.next <- head\n    curr <- dummy\n    WHILE curr.next != null:\n        IF curr.next.data == val:\n            curr.next <- curr.next.next\n        ELSE:\n            curr <- curr.next\n    RETURN dummy.next",
    explain:"Dummy head simplifies edge cases.",complexity:"O(n)"},
  {id:"sll-5",title:"Split SLL into Two Halves",src:"Classic",cat:"SLL",diff:"Medium",
    stmt:"Split a SLL into two halves using slow/fast pointers.",
    constraints:"O(n) time",
    examples:"Input: 1->2->3->4->5\nOutput: (1->2->3, 4->5)",
    hints:["Use slow/fast pointers to find middle.","When fast reaches end, slow is at split point.","Break the list at slow."],
    solution:"FUNCTION splitList(head):\n    IF head is null OR head.next is null: RETURN (head, null)\n    slow <- head\n    fast <- head.next\n    WHILE fast != null AND fast.next != null:\n        slow <- slow.next\n        fast <- fast.next.next\n    second <- slow.next\n    slow.next <- null\n    RETURN (head, second)",
    explain:"Slow/fast pointer trick. Break at middle.",complexity:"O(n)"},
  {id:"sll-6",title:"Sort SLL (Merge Sort)",src:"Leetcode 148",cat:"SLL",diff:"Hard",
    stmt:"Sort a singly linked list in O(n log n) using merge sort.",
    constraints:"O(n log n)",
    examples:"Input: 4->2->1->3\nOutput: 1->2->3->4",
    hints:["Split into halves (slow/fast).","Recursively sort each half.","Merge two sorted halves."],
    solution:"FUNCTION sortList(head):\n    IF head is null OR head.next is null: RETURN head\n    slow <- head; fast <- head.next\n    WHILE fast != null AND fast.next != null:\n        slow <- slow.next; fast <- fast.next.next\n    mid <- slow.next; slow.next <- null\n    left <- sortList(head)\n    right <- sortList(mid)\n    RETURN mergeSorted(left, right)",
    explain:"Split, sort, merge. O(n log n) guaranteed.",complexity:"O(n log n)"},
  {id:"sll-7",title:"Odd-Even Linked List",src:"Leetcode 328",cat:"SLL",diff:"Medium",
    stmt:"Group odd-indexed nodes before even-indexed nodes.",
    constraints:"O(n), O(1) space",
    examples:"Input: 1->2->3->4->5\nOutput: 1->3->5->2->4",
    hints:["Maintain separate odd and even chains.","Walk every other node.","Attach even chain after odd."],
    solution:"FUNCTION oddEvenList(head):\n    IF head is null: RETURN null\n    odd <- head; even <- head.next; evenHead <- even\n    WHILE even != null AND even.next != null:\n        odd.next <- even.next; odd <- odd.next\n        even.next <- odd.next; even <- even.next\n    odd.next <- evenHead\n    RETURN head",
    explain:"Separate odd/even chains, reconnect.",complexity:"O(n)"},
  {id:"sll-8",title:"Remove Duplicates from Sorted SLL",src:"Leetcode 83",cat:"SLL",diff:"Easy",
    stmt:"Remove duplicates from sorted SLL.",
    constraints:"O(n)",
    examples:"Input: 1->1->2->3->3\nOutput: 1->2->3",
    hints:["Compare each node with next.","If equal, skip next.","Advance when values differ."],
    solution:"FUNCTION removeDups(head):\n    curr <- head\n    WHILE curr != null AND curr.next != null:\n        IF curr.data == curr.next.data:\n            curr.next <- curr.next.next\n        ELSE:\n            curr <- curr.next\n    RETURN head",
    explain:"Skip consecutive duplicates.",complexity:"O(n)"},
  {id:"dll-1",title:"Insert at Head of DLL",src:"Lec 8",cat:"DLL",diff:"Easy",
    stmt:"Insert a new node at the head of a doubly linked list.",
    constraints:"O(1)",
    examples:"Input: 3<->7, insert 1\nOutput: 1<->3<->7",
    hints:["New node's next = current head.","Current head's prev = new node.","Update head."],
    solution:"FUNCTION insertHead(L, val):\n    newNode <- new DLLNode(val)\n    newNode.next <- L\n    newNode.prev <- null\n    IF L != null: L.prev <- newNode\n    RETURN newNode",
    explain:"O(1) pointer updates.",complexity:"O(1)"},
  {id:"dll-2",title:"Delete Given Node from DLL",src:"Lec 8",cat:"DLL",diff:"Easy",
    stmt:"Delete a node given a reference to it.",
    constraints:"O(1)",
    examples:"Input: 1<->2<->3, delete 2\nOutput: 1<->3",
    hints:["Update predecessor's next.","Update successor's prev.","Handle head/tail."],
    solution:"FUNCTION deleteNode(L, node):\n    IF node.prev != null:\n        node.prev.next <- node.next\n    ELSE: L <- node.next\n    IF node.next != null:\n        node.next.prev <- node.prev\n    RETURN L",
    explain:"O(1) with direct node reference. SLL needs O(n).",complexity:"O(1)"},
  {id:"dll-3",title:"Reverse a DLL",src:"Classic",cat:"DLL",diff:"Medium",
    stmt:"Reverse a doubly linked list in-place.",
    constraints:"O(n)",
    examples:"Input: 1<->2<->3<->4\nOutput: 4<->3<->2<->1",
    hints:["Swap next/prev at each node.","Last node becomes new head.","Track current carefully."],
    solution:"FUNCTION reverseDLL(L):\n    curr <- L\n    WHILE curr != null:\n        temp <- curr.next\n        curr.next <- curr.prev\n        curr.prev <- temp\n        IF temp is null: L <- curr\n        curr <- temp\n    RETURN L",
    explain:"Swap next/prev at every node.",complexity:"O(n)"},
  {id:"dll-4",title:"Insert After Node in DLL",src:"Lec 8",cat:"DLL",diff:"Easy",
    stmt:"Insert a new node after a given node in DLL.",
    constraints:"O(1)",
    examples:"Input: 1<->3, insert 2 after node(1)\nOutput: 1<->2<->3",
    hints:["4 pointer updates needed.","new.next=curr.next, new.prev=curr.","curr.next.prev=new, curr.next=new."],
    solution:"FUNCTION insertAfter(curr, val):\n    newNode <- new DLLNode(val)\n    newNode.next <- curr.next\n    newNode.prev <- curr\n    IF curr.next != null: curr.next.prev <- newNode\n    curr.next <- newNode",
    explain:"4 pointer updates. Order matters!",complexity:"O(1)"},
  {id:"dll-5",title:"Remove Duplicates from Sorted DLL",src:"Classic",cat:"DLL",diff:"Easy",
    stmt:"Remove duplicate nodes from sorted DLL.",
    constraints:"O(n)",
    examples:"Input: 1<->1<->2<->3<->3\nOutput: 1<->2<->3",
    hints:["Compare with next, remove if equal.","Update prev/next around removed node.","Same as SLL but update prev."],
    solution:"FUNCTION removeDupsDLL(head):\n    curr <- head\n    WHILE curr != null AND curr.next != null:\n        IF curr.data == curr.next.data:\n            toDelete <- curr.next\n            curr.next <- toDelete.next\n            IF toDelete.next != null: toDelete.next.prev <- curr\n        ELSE: curr <- curr.next\n    RETURN head",
    explain:"Same as SLL dedup but also fix prev pointers.",complexity:"O(n)"},
  {id:"dll-6",title:"Pairs with Sum in Sorted DLL",src:"Classic",cat:"DLL",diff:"Medium",
    stmt:"Find pairs summing to target in sorted DLL using two pointers.",
    constraints:"O(n)",
    examples:"Input: 1<->2<->4<->5<->6, target=7\nOutput: (1,6) and (2,5)",
    hints:["Left at head, right at tail.","Sum==target: found, move both.","Sum<target: move left. Sum>target: move right."],
    solution:"FUNCTION pairSum(head, target):\n    left <- head\n    right <- head\n    WHILE right.next != null: right <- right.next\n    WHILE left != right AND left.prev != right:\n        sum <- left.data + right.data\n        IF sum == target: output(left,right); left <- left.next; right <- right.prev\n        ELSE IF sum < target: left <- left.next\n        ELSE: right <- right.prev",
    explain:"Two pointers from both ends. DLL enables backward movement.",complexity:"O(n)"},
  {id:"bst-9",title:"Inorder Successor in BST",src:"Leetcode 285",cat:"BST",diff:"Medium",
    stmt:"Find the next larger value (inorder successor) of a given node.",
    constraints:"O(h)",
    examples:"Input: BST [5,3,6,2,4], node=3\nOutput: 4",
    hints:["Track last left turn during search.","That node is the successor.","If node has right child, successor = leftmost of right."],
    solution:"FUNCTION successor(root, target):\n    succ <- null\n    WHILE root != null:\n        IF target < root.data:\n            succ <- root\n            root <- root.left\n        ELSE:\n            root <- root.right\n    RETURN succ",
    explain:"Track last node where we went left.",complexity:"O(h)"},
  {id:"bst-10",title:"Range Sum in BST",src:"Leetcode 938",cat:"BST",diff:"Easy",
    stmt:"Sum values in range [low, high].",
    constraints:"O(n)",
    examples:"Input: BST [10,5,15,3,7,null,18], low=7, high=15\nOutput: 32",
    hints:["If node < low, skip left subtree.","If node > high, skip right.","If in range, add and recurse both."],
    solution:"FUNCTION rangeSumBST(root, lo, hi):\n    IF root is null: RETURN 0\n    IF root.data < lo: RETURN rangeSumBST(root.right, lo, hi)\n    IF root.data > hi: RETURN rangeSumBST(root.left, lo, hi)\n    RETURN root.data + rangeSumBST(root.left, lo, hi) + rangeSumBST(root.right, lo, hi)",
    explain:"BST pruning skips branches outside range.",complexity:"O(n)"},
  {id:"bst-11",title:"Construct BST from Preorder",src:"Leetcode 1008",cat:"BST",diff:"Medium",
    stmt:"Reconstruct BST from preorder traversal.",
    constraints:"O(n)",
    examples:"Input: [8,5,1,7,10,12]\nOutput: BST root=8",
    hints:["First element = root.","Use min/max bounds.","Elements < root go left, > go right."],
    solution:"FUNCTION bstFromPreorder(pre):\n    idx <- 0\n    RETURN build(pre, -INF, +INF)\n\nFUNCTION build(pre, minV, maxV):\n    IF idx >= size(pre) OR pre[idx] < minV OR pre[idx] > maxV: RETURN null\n    val <- pre[idx]; idx <- idx + 1\n    node <- new Node(val)\n    node.left <- build(pre, minV, val)\n    node.right <- build(pre, val, maxV)\n    RETURN node",
    explain:"Use bounds to determine left vs right subtree.",complexity:"O(n)"},
  {id:"bst-12",title:"BST Iterator",src:"Leetcode 173",cat:"BST",diff:"Medium",
    stmt:"Implement inorder iterator with next() and hasNext().",
    constraints:"O(1) amortized, O(h) space",
    examples:"next()->3, next()->7, hasNext()->true...",
    hints:["Stack + push all lefts.","next: pop, push all lefts of right child.","hasNext: stack not empty."],
    solution:"FUNCTION BSTIterator(root):\n    S <- empty stack\n    pushAllLeft(root)\n\nFUNCTION pushAllLeft(node):\n    WHILE node != null: push(S,node); node <- node.left\n\nFUNCTION next(): node <- pop(S); pushAllLeft(node.right); RETURN node.data\n\nFUNCTION hasNext(): RETURN NOT isEmpty(S)",
    explain:"Controlled inorder. Each node pushed/popped once.",complexity:"O(1) amortized"},
  {id:"avl-7",title:"Detect Rotation Type",src:"Lec 16",cat:"AVL",diff:"Medium",
    stmt:"Given imbalanced node, determine which rotation case (LL/RR/LR/RL).",
    constraints:"O(1)",
    examples:"BF=2, left BF=1 -> LL. BF=2, left BF=-1 -> LR",
    hints:["Check parent BF sign.","Check child BF sign.","LL/RR = same direction. LR/RL = zigzag."],
    solution:"FUNCTION rotationType(node):\n    bf <- getBalance(node)\n    IF bf > 1:\n        IF getBalance(node.left) >= 0: RETURN 'LL'\n        ELSE: RETURN 'LR'\n    IF bf < -1:\n        IF getBalance(node.right) <= 0: RETURN 'RR'\n        ELSE: RETURN 'RL'\n    RETURN 'BALANCED'",
    explain:"Parent BF direction + child BF direction = rotation type.",complexity:"O(1)"},
  {id:"avl-8",title:"LR Double Rotation",src:"Lec 16",cat:"AVL",diff:"Hard",
    stmt:"Perform Left-Right double rotation.",
    constraints:"O(1)",
    examples:"Root=30, left=10, left.right=20 -> Root=20",
    hints:["Left-rotate the left child.","Then right-rotate the node.","Handles zigzag case."],
    solution:"FUNCTION lrRotation(T, node):\n    leftRotation(T, node.left)\n    rightRotation(T, node)",
    explain:"LR = left child's right subtree too tall. Two rotations straighten.",complexity:"O(1)"},
  {id:"avl-9",title:"Verify AVL Property",src:"Classic",cat:"AVL",diff:"Medium",
    stmt:"Check if tree satisfies both BST and AVL properties.",
    constraints:"O(n)",
    examples:"Balanced BST -> true. |BF|=2 somewhere -> false",
    hints:["Check BST: each node in valid range.","Check AVL: |BF| <= 1 everywhere.","Combine in one traversal."],
    solution:"FUNCTION isAVL(root, min, max):\n    IF root is null: RETURN true\n    IF root.data <= min OR root.data >= max: RETURN false\n    IF abs(height(root.left) - height(root.right)) > 1: RETURN false\n    RETURN isAVL(root.left, min, root.data) AND isAVL(root.right, root.data, max)",
    explain:"Combined BST + balance validation.",complexity:"O(n)"},
  {id:"tree-10",title:"Count Leaf Nodes",src:"Classic",cat:"Tree",diff:"Easy",
    stmt:"Count leaves (nodes with no children).",
    constraints:"O(n)",
    examples:"Tree [1,2,3,4,5] -> 3 leaves",
    hints:["Leaf = no children.","If leaf, return 1. Else count(left)+count(right).","Null returns 0."],
    solution:"FUNCTION countLeaves(root):\n    IF root is null: RETURN 0\n    IF root.left is null AND root.right is null: RETURN 1\n    RETURN countLeaves(root.left) + countLeaves(root.right)",
    explain:"Recursive: null=0, leaf=1, else sum children.",complexity:"O(n)"},
  {id:"tree-11",title:"Right Side View",src:"Leetcode 199",cat:"Tree",diff:"Medium",
    stmt:"Values visible from the right side of tree.",
    constraints:"O(n)",
    examples:"Tree [1,2,3,null,5,null,4] -> [1,3,4]",
    hints:["BFS level order.","Last node at each level is visible.","Take the last dequeued node per level."],
    solution:"FUNCTION rightView(root):\n    IF root is null: RETURN []\n    result <- []; Q <- queue\n    enqueue(Q, root)\n    WHILE NOT isEmpty(Q):\n        sz <- size(Q)\n        FOR i FROM 1 TO sz:\n            node <- dequeue(Q)\n            IF i == sz: append(result, node.data)\n            IF node.left: enqueue(Q, node.left)\n            IF node.right: enqueue(Q, node.right)\n    RETURN result",
    explain:"BFS: last node per level = rightmost visible.",complexity:"O(n)"},
  {id:"tree-12",title:"Max Path Sum",src:"Leetcode 124",cat:"Tree",diff:"Hard",
    stmt:"Max path sum between any two nodes.",
    constraints:"O(n)",
    examples:"[-10,9,20,null,null,15,7] -> 42 (15->20->7)",
    hints:["At each node: gain = val + max(left,right,0).","Update global max with val+left+right.","Return single-branch max to parent."],
    solution:"FUNCTION maxPathSum(root):\n    globalMax <- -INF\n    helper(root)\n    RETURN globalMax\n\nFUNCTION helper(node):\n    IF node is null: RETURN 0\n    left <- max(0, helper(node.left))\n    right <- max(0, helper(node.right))\n    globalMax <- max(globalMax, node.data + left + right)\n    RETURN node.data + max(left, right)",
    explain:"Track global max of paths through each node. Return best single branch.",complexity:"O(n)"},
  {id:"tree-13",title:"Build Tree from Preorder+Inorder",src:"Leetcode 105",cat:"Tree",diff:"Hard",
    stmt:"Construct tree from preorder and inorder arrays.",
    constraints:"O(n)",
    examples:"pre=[3,9,20,15,7], in=[9,3,15,20,7] -> Tree [3,9,20,null,null,15,7]",
    hints:["First of preorder = root.","Find root in inorder to split left/right.","Recurse on subarrays."],
    solution:"FUNCTION buildTree(pre, ino):\n    IF empty: RETURN null\n    root <- new Node(pre[0])\n    idx <- find pre[0] in ino\n    root.left <- buildTree(pre[1..idx], ino[0..idx-1])\n    root.right <- buildTree(pre[idx+1..], ino[idx+1..])\n    RETURN root",
    explain:"Preorder gives root, inorder gives split. Use hashmap for O(1) lookup.",complexity:"O(n)"},
  {id:"tree-14",title:"Check Complete BT",src:"Classic",cat:"Tree",diff:"Medium",
    stmt:"Check if binary tree is complete (BFS approach).",
    constraints:"O(n)",
    examples:"[1,2,3,4,5,6] -> true. [1,2,3,4,null,6] -> false",
    hints:["BFS: once null seen, all rest must be null.","Non-null after null = not complete.","Enqueue children including nulls."],
    solution:"FUNCTION isComplete(root):\n    IF root is null: RETURN true\n    Q <- queue; enqueue(Q, root); seenNull <- false\n    WHILE NOT isEmpty(Q):\n        node <- dequeue(Q)\n        IF node is null: seenNull <- true\n        ELSE:\n            IF seenNull: RETURN false\n            enqueue(Q, node.left); enqueue(Q, node.right)\n    RETURN true",
    explain:"BFS with null tracking. Gap = not complete.",complexity:"O(n)"},
  {id:"tree-15",title:"Zigzag Level Order",src:"Leetcode 103",cat:"Tree",diff:"Medium",
    stmt:"Alternate direction per level.",
    constraints:"O(n)",
    examples:"[3,9,20,null,null,15,7] -> [[3],[20,9],[15,7]]",
    hints:["BFS with direction flag.","Even: L->R. Odd: R->L.","Or always L->R, reverse odd levels."],
    solution:"FUNCTION zigzag(root):\n    IF root is null: RETURN []\n    result <- []; Q <- queue; ltr <- true\n    enqueue(Q, root)\n    WHILE NOT isEmpty(Q):\n        sz <- size(Q); level <- []\n        FOR i FROM 1 TO sz:\n            node <- dequeue(Q); append(level, node.data)\n            IF node.left: enqueue(Q, node.left)\n            IF node.right: enqueue(Q, node.right)\n        IF NOT ltr: reverse(level)\n        append(result, level); ltr <- NOT ltr\n    RETURN result",
    explain:"BFS + reverse alternate levels.",complexity:"O(n)"},
  {id:"rec-8",title:"Permutations",src:"Leetcode 46",cat:"Recursion",diff:"Medium",
    stmt:"Generate all permutations of distinct integers.",
    constraints:"O(n! * n)",
    examples:"[1,2,3] -> 6 permutations",
    hints:["Swap current with each remaining.","Recurse on next position.","Swap back (backtrack)."],
    solution:"FUNCTION permute(arr, start):\n    IF start == size(arr): output(arr); RETURN\n    FOR i FROM start TO size(arr)-1:\n        swap(arr[start], arr[i])\n        permute(arr, start+1)\n        swap(arr[start], arr[i])",
    explain:"Backtracking: try each at each position, undo.",complexity:"O(n!)"},
  {id:"rec-9",title:"Generate Parentheses",src:"Leetcode 22",cat:"Recursion",diff:"Medium",
    stmt:"Generate all valid n-pair parentheses combinations.",
    constraints:"O(4^n/sqrt(n))",
    examples:"n=3 -> 5 combinations",
    hints:["Track open and close counts.","Add ( if open < n.","Add ) if close < open."],
    solution:"FUNCTION genParens(n):\n    result <- []\n    build('', 0, 0, n, result)\n    RETURN result\n\nFUNCTION build(s, open, close, n, result):\n    IF length(s) == 2*n: append(result, s); RETURN\n    IF open < n: build(s+'(', open+1, close, n, result)\n    IF close < open: build(s+')', open, close+1, n, result)",
    explain:"Add ( if room, ) if won't create invalid prefix.",complexity:"O(4^n/sqrt(n))"},
  {id:"rec-10",title:"Flood Fill",src:"Leetcode 733",cat:"Recursion",diff:"Easy",
    stmt:"Paint fill: change all connected same-color cells.",
    constraints:"O(m*n)",
    examples:"image, start=(1,1), newColor=2 -> fill connected region",
    hints:["DFS from start.","If matches original color, change it.","Recurse on 4 neighbors."],
    solution:"FUNCTION floodFill(img, r, c, newC):\n    orig <- img[r][c]\n    IF orig == newC: RETURN\n    fill(img, r, c, orig, newC)\n\nFUNCTION fill(img, r, c, orig, newC):\n    IF out of bounds OR img[r][c] != orig: RETURN\n    img[r][c] <- newC\n    fill(img, r+1, c, orig, newC)\n    fill(img, r-1, c, orig, newC)\n    fill(img, r, c+1, orig, newC)\n    fill(img, r, c-1, orig, newC)",
    explain:"DFS paint fill on 4 neighbors.",complexity:"O(m*n)"},
  {id:"rec-11",title:"Combination Sum",src:"Leetcode 39",cat:"Recursion",diff:"Medium",
    stmt:"Find combinations summing to target (reuse allowed).",
    constraints:"O(2^target)",
    examples:"candidates=[2,3,6,7], target=7 -> [[2,2,3],[7]]",
    hints:["Include candidate (stay at index) or skip.","Target=0: found combination.","Target<0: backtrack."],
    solution:"FUNCTION combSum(cands, target, start, curr, results):\n    IF target == 0: add copy(curr) to results; RETURN\n    IF target < 0: RETURN\n    FOR i FROM start TO size(cands)-1:\n        append(curr, cands[i])\n        combSum(cands, target-cands[i], i, curr, results)\n        removeLast(curr)",
    explain:"Backtracking with reuse. Prune negatives.",complexity:"O(2^target)"},
  {id:"rec-12",title:"N-Queens",src:"Leetcode 51",cat:"Recursion",diff:"Hard",
    stmt:"Place N queens with no two attacking.",
    constraints:"O(N!)",
    examples:"n=4 -> 2 solutions",
    hints:["Place queen per row.","Check column + both diagonals.","Backtrack if unsafe."],
    solution:"FUNCTION nQueens(board, row, n):\n    IF row == n: addSolution(); RETURN\n    FOR col FROM 0 TO n-1:\n        IF isSafe(board, row, col):\n            board[row][col] <- 'Q'\n            nQueens(board, row+1, n)\n            board[row][col] <- '.'",
    explain:"Backtracking: try each column, verify safety, undo.",complexity:"O(N!)"},
  {id:"graph-5",title:"Number of Islands",src:"Leetcode 200",cat:"Graph",diff:"Medium",
    stmt:"Count islands in 2D grid (1=land, 0=water).",
    constraints:"O(m*n)",
    examples:"[['1','1','0'],['0','1','0'],['0','0','1']] -> 2",
    hints:["DFS/BFS from each unvisited '1'.","Mark connected land as visited.","Count runs."],
    solution:"FUNCTION numIslands(grid):\n    count <- 0\n    FOR each cell (i,j):\n        IF grid[i][j] == '1':\n            dfs(grid, i, j)\n            count <- count + 1\n    RETURN count\n\nFUNCTION dfs(grid, i, j):\n    IF out of bounds OR grid[i][j] != '1': RETURN\n    grid[i][j] <- '0'\n    dfs(grid,i+1,j); dfs(grid,i-1,j); dfs(grid,i,j+1); dfs(grid,i,j-1)",
    explain:"Each DFS discovers one island.",complexity:"O(m*n)"},
  {id:"graph-6",title:"Course Schedule (Cycle)",src:"Leetcode 207",cat:"Graph",diff:"Medium",
    stmt:"Can all courses be finished? Detect cycle in directed graph.",
    constraints:"O(V+E)",
    examples:"prereqs=[[1,0]] -> true. [[1,0],[0,1]] -> false",
    hints:["Build directed graph.","DFS with 3 states: unvisited, in-progress, done.","In-progress neighbor = cycle."],
    solution:"FUNCTION canFinish(n, prereqs):\n    graph <- build adjacency list\n    state <- array, all UNVISITED\n    FOR each v:\n        IF hasCycle(graph, v, state): RETURN false\n    RETURN true\n\nFUNCTION hasCycle(g, v, state):\n    state[v] <- IN_PROGRESS\n    FOR each u in g[v]:\n        IF state[u] == IN_PROGRESS: RETURN true\n        IF state[u] == UNVISITED AND hasCycle(g,u,state): RETURN true\n    state[v] <- DONE; RETURN false",
    explain:"3-state DFS. Back edge to in-progress = cycle.",complexity:"O(V+E)"},
  {id:"graph-7",title:"Topological Sort",src:"Classic",cat:"Graph",diff:"Hard",
    stmt:"Topological ordering of DAG using Kahn's BFS.",
    constraints:"O(V+E)",
    examples:"5->0, 5->2, 4->0, 4->1, 2->3, 3->1 -> [4,5,2,0,3,1]",
    hints:["Compute in-degrees.","Enqueue vertices with in-degree 0.","Process: dequeue, add to result, reduce neighbor in-degrees."],
    solution:"FUNCTION topoSort(graph, V):\n    inDeg <- compute in-degrees\n    Q <- queue of vertices with inDeg=0\n    result <- []\n    WHILE NOT isEmpty(Q):\n        v <- dequeue(Q); append(result, v)\n        FOR each u in graph[v]:\n            inDeg[u] <- inDeg[u] - 1\n            IF inDeg[u] == 0: enqueue(Q, u)\n    IF size(result) != V: ERROR 'cycle'\n    RETURN result",
    explain:"Process zero-indegree vertices first. BFS approach.",complexity:"O(V+E)"},
  {id:"graph-8",title:"Connected Components",src:"Classic",cat:"Graph",diff:"Medium",
    stmt:"Count connected components in undirected graph.",
    constraints:"O(V+E)",
    examples:"V=5, edges:0-1,1-2,3-4 -> 2 components",
    hints:["DFS/BFS from each unvisited vertex.","Each run = one component.","Count runs."],
    solution:"FUNCTION countComponents(graph, V):\n    visited <- array, all false; count <- 0\n    FOR v FROM 0 TO V-1:\n        IF NOT visited[v]:\n            dfs(graph, v, visited); count <- count + 1\n    RETURN count",
    explain:"Each DFS from unvisited vertex discovers one component.",complexity:"O(V+E)"},
  {id:"hash-1",title:"Group Anagrams",src:"Leetcode 49",cat:"Hashing",diff:"Medium",
    stmt:"Group strings that are anagrams.",
    constraints:"O(n*k log k)",
    examples:"['eat','tea','tan','ate','nat','bat'] -> grouped",
    hints:["Sort each string as key.","Hash map: sorted -> list.","Same sorted form = anagrams."],
    solution:"FUNCTION groupAnagrams(strs):\n    map <- empty hash map\n    FOR each s in strs:\n        key <- sort(s)\n        append map[key] with s\n    RETURN values of map",
    explain:"Sorted string as canonical key.",complexity:"O(n*k log k)"},
  {id:"hash-2",title:"Longest Consecutive Sequence",src:"Leetcode 128",cat:"Hashing",diff:"Medium",
    stmt:"Find longest consecutive sequence in O(n).",
    constraints:"O(n)",
    examples:"[100,4,200,1,3,2] -> 4 (sequence 1,2,3,4)",
    hints:["Hash set of all numbers.","Only start counting from sequence starts (n-1 not in set).","Count consecutive from each start."],
    solution:"FUNCTION longestConsec(nums):\n    set <- hash set of nums; maxLen <- 0\n    FOR each num in set:\n        IF (num-1) NOT in set:\n            len <- 1\n            WHILE (num+len) in set: len <- len + 1\n            maxLen <- max(maxLen, len)\n    RETURN maxLen",
    explain:"Start from beginnings only. Each element visited ~twice.",complexity:"O(n)"},
  {id:"hash-3",title:"Subarray Sum Equals K",src:"Leetcode 560",cat:"Hashing",diff:"Medium",
    stmt:"Count subarrays summing to k using prefix sums.",
    constraints:"O(n)",
    examples:"nums=[1,1,1], k=2 -> 2",
    hints:["Prefix sum + hash map.","If currentSum-k was a previous prefix, that subarray sums to k.","Map stores count of each prefix sum."],
    solution:"FUNCTION subarraySum(nums, k):\n    count <- 0; sum <- 0; map <- {0:1}\n    FOR each num in nums:\n        sum <- sum + num\n        IF (sum-k) in map: count <- count + map[sum-k]\n        map[sum] <- map[sum] + 1\n    RETURN count",
    explain:"Prefix sum complement technique.",complexity:"O(n)"},
  {id:"heap-9",title:"Top K Frequent",src:"Leetcode 347",cat:"Heap",diff:"Medium",
    stmt:"Return k most frequent elements.",
    constraints:"O(n log k)",
    examples:"[1,1,1,2,2,3], k=2 -> [1,2]",
    hints:["Count frequencies.","Min-heap of size k.","Keeps top-k frequencies."],
    solution:"FUNCTION topK(nums, k):\n    freq <- count frequencies\n    H <- min-heap\n    FOR each (num,cnt) in freq:\n        insert(H, (cnt,num))\n        IF size(H) > k: extractMin(H)\n    RETURN elements of H",
    explain:"Min-heap of size k keeps highest frequencies.",complexity:"O(n log k)"},
  {id:"heap-10",title:"Median from Stream",src:"Leetcode 295",cat:"Heap",diff:"Hard",
    stmt:"Maintain median with addNum and findMedian.",
    constraints:"O(log n) add, O(1) find",
    examples:"add(1), add(2), median=1.5, add(3), median=2",
    hints:["Max-heap for lower half, min-heap for upper.","Balance sizes (differ by at most 1).","Median from top(s)."],
    solution:"FUNCTION addNum(num):\n    IF maxH empty OR num <= top(maxH): insert(maxH, num)\n    ELSE: insert(minH, num)\n    // Balance\n    IF size(maxH) > size(minH)+1: insert(minH, extractMax(maxH))\n    IF size(minH) > size(maxH): insert(maxH, extractMin(minH))\n\nFUNCTION findMedian():\n    IF size(maxH) > size(minH): RETURN top(maxH)\n    RETURN (top(maxH)+top(minH))/2",
    explain:"Two heaps split at median.",complexity:"O(log n) add"},
  {id:"sort-9",title:"Quick Select",src:"Leetcode 215",cat:"Sorting",diff:"Medium",
    stmt:"Find kth smallest using partition.",
    constraints:"O(n) avg",
    examples:"[3,2,1,5,6,4], k=2 -> 2",
    hints:["Partition like quicksort.","If pivot at k-1, return.","Search correct side."],
    solution:"FUNCTION quickSelect(A, lo, hi, k):\n    IF lo == hi: RETURN A[lo]\n    p <- partition(A, lo, hi)\n    IF p == k-1: RETURN A[p]\n    IF p > k-1: RETURN quickSelect(A, lo, p-1, k)\n    RETURN quickSelect(A, p+1, hi, k)",
    explain:"Like quicksort but recurse on one side only.",complexity:"O(n) avg"},
  {id:"arr-11",title:"Trapping Rain Water",src:"Leetcode 42",cat:"Array",diff:"Hard",
    stmt:"Given elevation map, compute trapped water.",
    constraints:"O(n) time, O(1) space",
    examples:"[0,1,0,2,1,0,1,3,2,1,2,1] -> 6",
    hints:["Two pointers from both ends.","Track maxLeft and maxRight.","Water at position = min(maxLeft, maxRight) - height."],
    solution:"FUNCTION trap(height):\n    left <- 0; right <- size(height)-1\n    maxL <- 0; maxR <- 0; water <- 0\n    WHILE left < right:\n        IF height[left] < height[right]:\n            IF height[left] >= maxL: maxL <- height[left]\n            ELSE: water <- water + maxL - height[left]\n            left <- left + 1\n        ELSE:\n            IF height[right] >= maxR: maxR <- height[right]\n            ELSE: water <- water + maxR - height[right]\n            right <- right - 1\n    RETURN water",
    explain:"Two pointers tracking max from each side. Water fills to min boundary.",complexity:"O(n)"},
  {id:"arr-12",title:"Longest Substring Without Repeating",src:"Leetcode 3",cat:"Array",diff:"Medium",
    stmt:"Find length of longest substring with all unique characters.",
    constraints:"O(n)",
    examples:"Input: 'abcabcbb'\nOutput: 3 ('abc')",
    hints:["Sliding window with hash set.","Expand right: add char to set.","If duplicate: shrink left until no dup."],
    solution:"FUNCTION lengthOfLongest(s):\n    set <- empty hash set\n    left <- 0; maxLen <- 0\n    FOR right FROM 0 TO length(s)-1:\n        WHILE s[right] in set:\n            remove s[left] from set\n            left <- left + 1\n        add s[right] to set\n        maxLen <- max(maxLen, right - left + 1)\n    RETURN maxLen",
    explain:"Sliding window: expand right, shrink left on duplicate.",complexity:"O(n)"},
];
const PRACTICE_CATS=[...new Set(PRACTICE_PROBLEMS.map(p=>p.cat))];
const diffColor={Easy:"#5c6b4f",Medium:"#c4956a",Hard:"#c45c5c"};
const diffBg={Easy:"#e8ede4",Medium:"#f8edd8",Hard:"#fce4e4"};

function PseudocodePractice({onBack,font,nT,gP}){
  const [selId,setSelId]=useState(PRACTICE_PROBLEMS[0].id);
  const [catF,setCatF]=useState("All");
  const [diffF,setDiffF]=useState("All");
  const [answer,setAnswer]=useState("");
  const [hintsShown,setHS]=useState(0);
  const [showSol,setShowSol]=useState(false);
  const [confirmSol,setCS]=useState(false);
  const [grades,setGrades]=useState({});

  const filtered=PRACTICE_PROBLEMS.filter(p=>(catF==="All"||p.cat===catF)&&(diffF==="All"||p.diff===diffF));
  const cur=PRACTICE_PROBLEMS.find(p=>p.id===selId)||filtered[0]||PRACTICE_PROBLEMS[0];
  const completed=Object.keys(grades).length;

  const selectProblem=id=>{setSelId(id);setAnswer("");setHS(0);setShowSol(false);setCS(false);};
  const grade=(id,g)=>setGrades(prev=>({...prev,[id]:g}));

  const renderSol=code=>code.split("\n").map((line,i)=>{
    let html=line;kwds.forEach(kw=>{html=html.replace(new RegExp(`\\b${kw}\\b`,"g"),`§KW§${kw}§/KW§`);});
    html=html.replace(/\/\/.*/g,m=>`§CM§${m}§/CM§`);
    const parts=html.split(/§(KW|\/KW|CM|\/CM)§/);
    let inKw=false,inCm=false;const spans=[];
    parts.forEach((p,j)=>{if(p==="KW"){inKw=true;return;}if(p==="/KW"){inKw=false;return;}if(p==="CM"){inCm=true;return;}if(p==="/CM"){inCm=false;return;}if(p)spans.push(<span key={j} style={{color:inKw?"#8ec07c":inCm?"#928374":"#ebdbb2",fontWeight:inKw?700:400,fontStyle:inCm?"italic":"normal"}}>{p}</span>);});
    return <div key={i} style={{display:"flex",gap:12,padding:"3px 0"}}><span style={{width:28,textAlign:"right",color:"#665c54",fontSize:13,flexShrink:0,userSelect:"none"}}>{i+1}</span><span style={{fontFamily:"'Courier New',monospace",fontSize:14,whiteSpace:"pre"}}>{spans}</span></div>;
  });

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>
      <div style={{background:"#c4956a",padding:"10px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"3px solid #a07850"}}>
        <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Pseudocode Practice</div><div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>{completed}/{PRACTICE_PROBLEMS.length} completed</div></div>
      </div>
      <div style={{maxWidth:1100,margin:"0 auto",padding:"16px",display:"flex",gap:16}}>
        {/* Sidebar */}
        <div style={{width:260,flexShrink:0}}>
          <div style={{display:"flex",gap:4,marginBottom:8,flexWrap:"wrap"}}>
            {["All",...PRACTICE_CATS].map(c=><button key={c} onClick={()=>setCatF(c)} className="sb-btn" style={{padding:"4px 10px",borderRadius:8,border:`2px solid ${catF===c?"#c4956a":B.paperBorder}`,background:catF===c?"#c4956a":"transparent",color:catF===c?"#fff":B.pencil,fontSize:11,fontFamily:font}}>{c}</button>)}
          </div>
          <div style={{display:"flex",gap:4,marginBottom:12}}>
            {["All","Easy","Medium","Hard"].map(d=><button key={d} onClick={()=>setDiffF(d)} className="sb-btn" style={{padding:"3px 8px",borderRadius:6,border:`2px solid ${diffF===d?diffColor[d]||B.ink:B.paperBorder}`,background:diffF===d?diffBg[d]||B.pageBg:"transparent",color:diffF===d?diffColor[d]||B.ink:B.pencil,fontSize:11,fontFamily:font}}>{d}</button>)}
          </div>
          <div style={{maxHeight:500,overflowY:"auto"}}>
            {filtered.map(p=><div key={p.id} onClick={()=>selectProblem(p.id)} className="sb-btn" style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",marginBottom:4,borderRadius:8,background:selId===p.id?"#c4956a18":"transparent",border:`2px solid ${selId===p.id?"#c4956a":B.paperBorder}`,cursor:"pointer",width:"100%",boxSizing:"border-box"}}>
              <div style={{width:10,height:10,borderRadius:"50%",border:`2px solid ${grades[p.id]==="got_it"?"#5c6b4f":grades[p.id]==="partial"?"#c4956a":grades[p.id]==="missed"?"#c45c5c":B.paperBorder}`,background:grades[p.id]==="got_it"?"#5c6b4f":grades[p.id]==="partial"?"#c4956a":grades[p.id]==="missed"?"#c45c5c":"transparent",flexShrink:0}}/>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:selId===p.id?700:400,color:selId===p.id?"#c4956a":B.ink,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.title}</div>
                <div style={{fontSize:10,color:B.pencil}}>{p.src}</div>
              </div>
              <span style={{fontSize:10,padding:"2px 6px",borderRadius:4,background:diffBg[p.diff],color:diffColor[p.diff],fontWeight:600}}>{p.diff}</span>
            </div>)}
          </div>
          {/* Progress bar */}
          <div style={{marginTop:12,background:B.paperBorder,borderRadius:6,height:8,overflow:"hidden"}}>
            <div style={{width:`${(completed/PRACTICE_PROBLEMS.length)*100}%`,height:"100%",background:"#5c6b4f",borderRadius:6,transition:"width 0.3s"}}/>
          </div>
          <div style={{fontSize:12,color:B.pencil,textAlign:"center",marginTop:4}}>{completed}/{PRACTICE_PROBLEMS.length} completed</div>
        </div>
        {/* Main */}
        <div style={{flex:1,minWidth:0}}>
          {/* Problem statement */}
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8,flexWrap:"wrap"}}>
            <h2 style={{fontSize:20,fontWeight:700,color:B.ink,margin:0}}>{cur.title}</h2>
            <span style={{fontSize:12,padding:"3px 10px",borderRadius:6,background:diffBg[cur.diff],color:diffColor[cur.diff],fontWeight:700}}>{cur.diff}</span>
            <span style={{fontSize:12,padding:"3px 10px",borderRadius:6,background:B.purpleLight,color:B.purple,fontWeight:600}}>{cur.src}</span>
            <span style={{fontSize:12,padding:"3px 10px",borderRadius:6,background:"#e2edf4",color:"#5883a8",fontWeight:600}}>{cur.complexity}</span>
          </div>
          <div style={{background:nT.paper,borderRadius:12,border:`2px solid ${B.paperBorder}`,padding:"14px 18px",marginBottom:12}}>
            <p style={{margin:0,fontSize:15,color:B.ink,lineHeight:1.6}}>{cur.stmt}</p>
            <div style={{marginTop:8,fontSize:13,color:"#5883a8",fontWeight:600}}>Constraints: {cur.constraints}</div>
            {cur.examples&&<div style={{marginTop:10,background:"#1d2021",borderRadius:10,padding:"12px 16px",border:"2px solid #3c3836"}}>
              <div style={{fontSize:12,color:"#8ec07c",fontWeight:700,marginBottom:6}}>Examples:</div>
              {cur.examples.split("\\n").map((line,i)=><div key={i} style={{fontFamily:"'Courier New',monospace",fontSize:13,color:line.startsWith("Input")?"#fabd2f":line.startsWith("Output")?"#83a598":line===""?"transparent":"#ebdbb2",whiteSpace:"pre-wrap",lineHeight:1.6,minHeight:line===""?8:"auto"}}>{line}</div>)}
            </div>}
          </div>
          {/* Answer editor */}
          <div style={{marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:700,color:B.ink,marginBottom:6}}>Your Answer:</div>
            <textarea value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Write your pseudocode here..." style={{width:"100%",minHeight:180,padding:"16px 20px",borderRadius:12,border:"2px solid #3c3836",background:"#1d2021",color:"#ebdbb2",fontFamily:"'Courier New',monospace",fontSize:14,lineHeight:1.7,resize:"vertical",outline:"none",boxSizing:"border-box",boxShadow:"inset 0 2px 8px rgba(0,0,0,0.3)"}} onFocus={e=>e.target.style.borderColor="#fabd2f"} onBlur={e=>e.target.style.borderColor="#3c3836"}/>
            <div style={{textAlign:"right",fontSize:11,color:"#665c54"}}>{answer.split("\n").length} lines</div>
          </div>
          {/* Hints */}
          <div style={{marginBottom:12}}>
            <div style={{display:"flex",gap:6,marginBottom:6}}>
              {cur.hints.map((_,i)=><button key={i} onClick={()=>setHS(Math.max(hintsShown,i+1))} className="sb-btn" style={{padding:"6px 14px",borderRadius:8,border:`2px solid ${i<hintsShown?"#c4956a":B.paperBorder}`,background:i<hintsShown?"#f8edd8":"transparent",color:i<hintsShown?"#c4956a":B.pencil,fontSize:13,fontFamily:font}}>Hint {i+1}</button>)}
            </div>
            {cur.hints.slice(0,hintsShown).map((h,i)=><div key={i} style={{background:"#f8edd8",border:"2px solid #c4956a44",borderRadius:8,padding:"8px 14px",marginBottom:4,fontSize:14,color:B.ink}}>💡 <b>Hint {i+1}:</b> {h}</div>)}
          </div>
          {/* Solution */}
          {!showSol&&!confirmSol&&<button onClick={()=>setCS(true)} className="sb-btn" style={{padding:"8px 20px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,color:B.pencil,fontSize:14,fontFamily:font,marginBottom:12}}>Show Solution</button>}
          {confirmSol&&!showSol&&<div style={{background:"#fce4e4",border:"2px solid #c45c5c44",borderRadius:10,padding:"12px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:12}}>
            <span style={{fontSize:14,color:B.ink}}>Are you sure? Try the hints first!</span>
            <button onClick={()=>{setShowSol(true);setCS(false);}} className="sb-btn sb-btn-primary" style={{padding:"6px 16px",borderRadius:8,border:"2px solid #c45c5c",background:"#c45c5c",color:"#fff",fontSize:13,fontFamily:font}}>Yes, show</button>
            <button onClick={()=>setCS(false)} className="sb-btn" style={{padding:"6px 16px",borderRadius:8,border:`2px solid ${B.paperBorder}`,background:nT.paper,color:B.pencil,fontSize:13,fontFamily:font}}>Cancel</button>
          </div>}
          {showSol&&<div style={{marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:700,color:"#5c6b4f",marginBottom:6}}>Solution:</div>
            <div style={{background:"#1d2021",borderRadius:12,border:"2px solid #3c3836",padding:"16px 20px",lineHeight:1.8,boxShadow:"inset 0 2px 8px rgba(0,0,0,0.3)"}}>
              {renderSol(cur.solution)}
            </div>
            <div style={{marginTop:8,fontSize:14,color:B.pencil,lineHeight:1.5}}>{cur.explain}</div>
            {/* Self-grade */}
            {!grades[cur.id]&&<div style={{display:"flex",gap:8,marginTop:12}}>
              <span style={{fontSize:14,color:B.ink,alignSelf:"center"}}>How did you do?</span>
              <button onClick={()=>grade(cur.id,"got_it")} className="sb-btn" style={{padding:"8px 16px",borderRadius:8,border:"2px solid #5c6b4f",background:"#e8ede4",color:"#5c6b4f",fontSize:14,fontFamily:font,fontWeight:600}}>✅ Got it</button>
              <button onClick={()=>grade(cur.id,"partial")} className="sb-btn" style={{padding:"8px 16px",borderRadius:8,border:"2px solid #c4956a",background:"#f8edd8",color:"#c4956a",fontSize:14,fontFamily:font,fontWeight:600}}>🟡 Partially</button>
              <button onClick={()=>grade(cur.id,"missed")} className="sb-btn" style={{padding:"8px 16px",borderRadius:8,border:"2px solid #c45c5c",background:"#fce4e4",color:"#c45c5c",fontSize:14,fontFamily:font,fontWeight:600}}>❌ Missed</button>
            </div>}
            {grades[cur.id]&&<div style={{marginTop:8,fontSize:14,color:grades[cur.id]==="got_it"?"#5c6b4f":grades[cur.id]==="partial"?"#c4956a":"#c45c5c",fontWeight:600}}>Marked: {grades[cur.id]==="got_it"?"Got it ✅":grades[cur.id]==="partial"?"Partially 🟡":"Missed ❌"} <button onClick={()=>setGrades(g=>{const n={...g};delete n[cur.id];return n;})} style={{background:"none",border:"none",color:B.pencil,cursor:"pointer",fontSize:12,textDecoration:"underline"}}>reset</button></div>}
          </div>}
        </div>
      </div>
        <Footer/>
    </div>);
}

// ═══ COMPLEXITY ANALYSIS PRACTICE ════════════════════
const COMPLEXITY_PROBLEMS=[
  // === EASY (40) -- Single loops, basic patterns ===
  {id:"e1",d:"Easy",code:"for(i = 0; i < n; i++)\n    sum++",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"Single loop, n iterations."},
  {id:"e2",d:"Easy",code:"for(i = 0; i < n; i += 2)\n    sum++",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"n/2 iterations. Constant factor drops -> O(n)."},
  {id:"e3",d:"Easy",code:"for(i = 0; i < 1000; i++)\n    sum++",answer:"O(1)",choices:["O(1)","O(n)","O(1000)","O(log n)"],explain:"1000 is a constant. Does not depend on n."},
  {id:"e4",d:"Easy",code:"for(i = 0; i < n; i++)\n    sum++;\nfor(j = 0; j < n; j++)\n    sum++",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(2n)"],explain:"Sequential loops: n + n = 2n = O(n). Additive."},
  {id:"e5",d:"Easy",code:"for(i = 0; i < 2*n; i++)\n    sum++",answer:"O(n)",choices:["O(1)","O(n)","O(2n)","O(n2)"],explain:"2n iterations. Constant multiplier drops -> O(n)."},
  {id:"e6",d:"Easy",code:"for(i = 0; i < n+5; i++)\n    sum++",answer:"O(n)",choices:["O(1)","O(n)","O(n+5)","O(n2)"],explain:"n+5 iterations. The +5 constant is negligible -> O(n)."},
  {id:"e7",d:"Easy",code:"sum = arr[0] + arr[n-1]",answer:"O(1)",choices:["O(1)","O(n)","O(log n)","O(n2)"],explain:"Two array accesses. Constant time regardless of n."},
  {id:"e8",d:"Easy",code:"for(i = n; i > 0; i--)\n    sum++",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"Counts down from n to 1. Still n iterations."},
  {id:"e9",d:"Easy",code:"for(i = 0; i < n/3; i++)\n    sum++",answer:"O(n)",choices:["O(1)","O(n/3)","O(n)","O(n2)"],explain:"n/3 iterations. Constant divisor drops -> O(n)."},
  {id:"e10",d:"Easy",code:"for(i = 1; i < n; i = i * 2)\n    sum++",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"i doubles: 1,2,4,8... Takes log2(n) steps."},
  {id:"e11",d:"Easy",code:"for(i = n; i > 1; i = i / 2)\n    sum++",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(sqrtn)"],explain:"i halves: n, n/2, n/4... Takes log2(n) steps."},
  {id:"e12",d:"Easy",code:"for(i = 1; i < n; i = i * 3)\n    sum++",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(n log n)"],explain:"i triples: 1,3,9,27... Takes log3(n) = O(log n) steps."},
  {id:"e13",d:"Easy",code:"for(i = 0; i < 10; i++)\n    for(j = 0; j < n; j++)\n        sum++",answer:"O(n)",choices:["O(n)","O(10n)","O(n2)","O(n log n)"],explain:"Outer is constant (10). Inner is n. Total: 10n = O(n)."},
  {id:"e14",d:"Easy",code:"if(n > 100)\n    sum++\nelse\n    sum--",answer:"O(1)",choices:["O(1)","O(n)","O(log n)","O(n2)"],explain:"A single conditional. Constant time."},
  {id:"e15",d:"Easy",code:"for(i = 0; i < n; i++)\n    arr[i] = 0",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(log n)"],explain:"Setting each of n elements to 0. One pass."},
  {id:"e16",d:"Easy",code:"x = n\nwhile(x > 0)\n    x = x - 1",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"Decrements from n to 0. Exactly n iterations."},
  {id:"e17",d:"Easy",code:"for(i = 0; i < n; i++)\n    for(j = 0; j < 5; j++)\n        sum++",answer:"O(n)",choices:["O(n)","O(5n)","O(n2)","O(n log n)"],explain:"Inner loop is constant (5 iterations). Total: 5n = O(n)."},
  {id:"e18",d:"Easy",code:"return arr[n/2]",answer:"O(1)",choices:["O(1)","O(n)","O(log n)","O(n/2)"],explain:"Single array access. Index computation is O(1)."},
  {id:"e19",d:"Easy",code:"for(i = 0; i < 100; i++)\n    for(j = 0; j < 100; j++)\n        sum++",answer:"O(1)",choices:["O(1)","O(100)","O(10000)","O(n2)"],explain:"Both loops are constant. 100*100=10000 ops, independent of n."},
  {id:"e20",d:"Easy",code:"for(i = 0; i < n; i += 10)\n    sum++",answer:"O(n)",choices:["O(1)","O(n/10)","O(n)","O(n2)"],explain:"n/10 iterations. Constant factor -> O(n)."},
  {id:"e21",d:"Easy",code:"for(i = 0; i < 3*n + 7; i++)\n    sum++",answer:"O(n)",choices:["O(1)","O(n)","O(3n)","O(n2)"],explain:"3n+7 iterations. Drop constants -> O(n)."},
  {id:"e22",d:"Easy",code:"x = 1\nwhile(x < n)\n    x = x * 2",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"x doubles until reaching n. log2(n) iterations."},
  {id:"e23",d:"Easy",code:"for(i = 0; i < n; i++)\n    print(i)",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"Print n items. One operation per iteration."},
  {id:"e24",d:"Easy",code:"sum = 0\nfor(i = 0; i < n; i++)\n    sum = sum + arr[i]\navg = sum / n",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(log n)"],explain:"One pass to sum, one division. O(n) + O(1) = O(n)."},
  {id:"e25",d:"Easy",code:"for(i=0;i<n;i++)\n  for(j=0;j<3;j++)\n    for(k=0;k<5;k++)\n      sum++",answer:"O(n)",choices:["O(n)","O(15n)","O(n2)","O(n3)"],explain:"Middle and inner loops are constant (3*5=15). Total: 15n = O(n)."},
  {id:"e26",d:"Easy",code:"for(i = n; i >= 1; i = i/2)\n    print(i)",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(sqrtn)"],explain:"i halves each time. log2(n) iterations."},
  {id:"e27",d:"Easy",code:"x = n\nwhile(x > 1)\n    x = x / 3",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(n/3)"],explain:"x divides by 3 each time. log3(n) = O(log n)."},
  {id:"e28",d:"Easy",code:"for(i=0; i<n; i++)\n    if(arr[i] == target)\n        return i\nreturn -1",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"Linear search. Worst case checks all n elements."},
  {id:"e29",d:"Easy",code:"min = arr[0]\nfor(i=1; i<n; i++)\n    if(arr[i] < min)\n        min = arr[i]",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"Finding minimum with one pass through the array."},
  {id:"e30",d:"Easy",code:"for(i=0; i<n; i++)\n    swap(arr[i], arr[n-1-i])",answer:"O(n)",choices:["O(1)","O(n)","O(n/2)","O(n2)"],explain:"Reversing an array. n swaps (or n/2, but O(n))."},
  {id:"e31",d:"Easy",code:"push(stack, 42)",answer:"O(1)",choices:["O(1)","O(n)","O(log n)","O(n2)"],explain:"Stack push is always O(1). No traversal."},
  {id:"e32",d:"Easy",code:"head = new Node(val)\nhead.next = oldHead",answer:"O(1)",choices:["O(1)","O(n)","O(log n)","O(n2)"],explain:"Linked list insert at head. Just pointer rewiring."},
  {id:"e33",d:"Easy",code:"for(i=0;i<n;i++)\n    enqueue(Q, arr[i])",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(n log n)"],explain:"Enqueue n elements. Each enqueue is O(1) -> total O(n)."},
  {id:"e34",d:"Easy",code:"curr = head\nwhile(curr != null)\n    curr = curr.next",answer:"O(n)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"Linked list traversal. Visit each of n nodes once."},
  {id:"e35",d:"Easy",code:"for(i=0;i<n;i++)\n    B[i] = A[n-1-i]",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(log n)"],explain:"Copy array in reverse. One pass."},
  {id:"e36",d:"Easy",code:"lo=0; hi=n-1\nmid=(lo+hi)/2\nreturn arr[mid]",answer:"O(1)",choices:["O(1)","O(log n)","O(n)","O(n2)"],explain:"One computation + one access. Not a binary search loop!"},
  {id:"e37",d:"Easy",code:"for(i=0;i<n;i++)\n    result += str[i]",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(log n)"],explain:"Concatenating n characters. One pass."},
  {id:"e38",d:"Easy",code:"count = 0\nfor(x in set)\n    count++",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(log n)"],explain:"Iterating through all elements in a set."},
  {id:"e39",d:"Easy",code:"return hashmap[key]",answer:"O(1)",choices:["O(1)","O(n)","O(log n)","O(n2)"],explain:"Hash map lookup. Average case O(1)."},
  {id:"e40",d:"Easy",code:"for(i=0;i<n;i++)\n    if(arr[i] > 0)\n        count++",answer:"O(n)",choices:["O(1)","O(n)","O(n2)","O(log n)"],explain:"One pass counting positives. The if doesn't change the complexity."},
  // === MEDIUM (50) -- Nested loops, log combinations ===
  {id:"m1",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        sum++",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"Nested loops: n * n = n2."},
  {id:"m2",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<i;j++)\n        sum++",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"0+1+2+...+(n-1) = n(n-1)/2 = O(n2)."},
  {id:"m3",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=i;j<n;j++)\n        sum++",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"n+(n-1)+...+1 = n(n+1)/2 = O(n2)."},
  {id:"m4",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j+=2)\n        sum++",answer:"O(n2)",choices:["O(n)","O(n2/2)","O(n2)","O(n3)"],explain:"n * n/2 = n2/2 = O(n2). Constant factor drops."},
  {id:"m5",d:"Medium",code:"for(i=1;i<n;i=i*2)\n    for(j=0;j<n;j++)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"Outer: log n. Inner: n. Total: n*log(n)."},
  {id:"m6",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=1;j<n;j=j*2)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(n2 log n)"],explain:"Outer: n. Inner: log n. Total: n*log(n)."},
  {id:"m7",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n*n;j++)\n        sum++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n log n)"],explain:"Outer: n. Inner: n2. Total: n * n2 = n3."},
  {id:"m8",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<n;k++)\n            sum++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n2 log n)"],explain:"Three nested loops: n * n * n = n3."},
  {id:"m9",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        sum++;\nfor(k=0;k<n;k++)\n    sum++",answer:"O(n2)",choices:["O(n)","O(n2)","O(n2+n)","O(n3)"],explain:"n2 + n. Dominant term: n2. Drop lower order."},
  {id:"m10",d:"Medium",code:"for(i=1;i<=n;i=i*2)\n    for(j=1;j<=n;j=j*2)\n        sum++",answer:"O(log2n)",choices:["O(log n)","O(log2n)","O(n)","O(n log n)"],explain:"Both loops: log n. Total: log(n) * log(n) = log2(n)."},
  {id:"m11",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<100;j++)\n        for(k=0;k<n;k++)\n            sum++",answer:"O(n2)",choices:["O(n2)","O(100n2)","O(n3)","O(n2 log n)"],explain:"100 is constant. n * 100 * n = 100n2 = O(n2)."},
  {id:"m12",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<2*i;j++)\n        sum++",answer:"O(n2)",choices:["O(n)","O(n2)","O(2n2)","O(n3)"],explain:"0+2+4+...+2(n-1) = n(n-1) = O(n2)."},
  {id:"m13",d:"Medium",code:"for(i=n;i>=1;i=i/2)\n    for(j=0;j<i;j++)\n        sum++",answer:"O(n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"n + n/2 + n/4 + ... + 1 = 2n = O(n). Geometric series!"},
  {id:"m14",d:"Medium",code:"lo=0; hi=n-1\nwhile(lo <= hi)\n    mid=(lo+hi)/2\n    if(arr[mid]==target)\n        return mid\n    else if(arr[mid]<target)\n        lo = mid+1\n    else hi = mid-1",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(n log n)"],explain:"Binary search. Halves search space each iteration."},
  {id:"m15",d:"Medium",code:"// Merge sort\nmergeSort(A, 0, n-1)\n// T(n) = 2T(n/2) + O(n)",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"Merge sort: divide in half (log n levels), merge O(n) per level."},
  {id:"m16",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=i+1;j<n;j++)\n        if(arr[i]+arr[j]==target)\n            return (i,j)",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"Two Sum brute force. All pairs: n(n-1)/2 = O(n2)."},
  {id:"m17",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<i*i;j++)\n        sum++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n2 log n)"],explain:"Sum of i2: 0+1+4+9+...+(n-1)2 ~ n3/3 = O(n3)."},
  {id:"m18",d:"Medium",code:"i=1\nwhile(i*i <= n)\n    i++",answer:"O(sqrtn)",choices:["O(log n)","O(sqrtn)","O(n)","O(n2)"],explain:"Loop runs while i2 <= n, so i goes up to sqrtn."},
  {id:"m19",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        A[i][j] = 0",answer:"O(n2)",choices:["O(n)","O(n2)","O(n3)","O(2n)"],explain:"Initializing an n*n matrix. n2 total elements."},
  {id:"m20",d:"Medium",code:"for(i=1;i<n;i=i*2)\n    for(j=0;j<i;j++)\n        sum++",answer:"O(n)",choices:["O(n)","O(n log n)","O(n2)","O(log2n)"],explain:"1+2+4+...+n/2 = n-1 = O(n). Geometric series."},
  {id:"m21",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<10;k++)\n            sum++",answer:"O(n2)",choices:["O(n2)","O(n3)","O(10n2)","O(n2 log n)"],explain:"Innermost is constant (10). n * n * 10 = O(n2)."},
  {id:"m22",d:"Medium",code:"// Heap insert n elements\nfor(i=0;i<n;i++)\n    heapInsert(H, arr[i])\n// each insert O(log n)",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"n insertions * O(log n) each = O(n log n)."},
  {id:"m23",d:"Medium",code:"// buildHeap bottom-up\nfor(i=n/2; i>=0; i--)\n    siftDown(H, i)",answer:"O(n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"Build-heap is O(n), NOT O(n log n). Tighter analysis: most nodes sift short distances."},
  {id:"m24",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=n;j>0;j=j/2)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(n2 log n)"],explain:"Outer: n. Inner halves: log n. Total: n log n."},
  {id:"m25",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        if(i==j) sum++",answer:"O(n2)",choices:["O(n)","O(n2)","O(n log n)","O(1)"],explain:"The if doesn't reduce iterations. Still check all n2 pairs. O(n2)."},
  {id:"m26",d:"Medium",code:"// Quick sort average case\nquickSort(A, 0, n-1)\n// T(n) = 2T(n/2) + O(n)",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"Average case: balanced partitions. Same recurrence as merge sort."},
  {id:"m27",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=1;j*j<=n;j++)\n        sum++",answer:"O(nsqrtn)",choices:["O(n)","O(n log n)","O(nsqrtn)","O(n2)"],explain:"Outer: n. Inner: sqrtn. Total: n*sqrtn."},
  {id:"m28",d:"Medium",code:"for(i=0;i<n;i++)\n    j=i\n    while(j>0)\n        j = j/2",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(log2n)"],explain:"Outer: n. Inner halves from i: ~log(i). Sum of log(i) for i=1..n ~ n log n."},
  {id:"m29",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<m;j++)\n        sum++",answer:"O(n*m)",choices:["O(n)","O(m)","O(n+m)","O(n*m)"],explain:"Two different variables. n * m iterations. Cannot simplify further."},
  {id:"m30",d:"Medium",code:"while(n > 1)\n    if(n % 2 == 0)\n        n = n/2\n    else\n        n = n-1",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(sqrtn)"],explain:"Even: halves. Odd: subtracts 1 then halves. At most 2*log n steps."},
  {id:"m31",d:"Medium",code:"for(i=0;i<n;i++)\n    hashmap[arr[i]] = i",answer:"O(n)",choices:["O(1)","O(n)","O(n log n)","O(n2)"],explain:"n hash map insertions. Each is O(1) average. Total O(n)."},
  {id:"m32",d:"Medium",code:"sort(arr) // O(n log n)\nfor(i=0;i<n;i++)\n    binarySearch(arr,target[i])",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(n2 log n)"],explain:"Sort: O(n log n). n binary searches: n*O(log n) = O(n log n). Total: O(n log n)."},
  {id:"m33",d:"Medium",code:"// Inserting n elements into BST\nfor(i=0;i<n;i++)\n    BST_insert(tree, arr[i])\n// balanced: each O(log n)",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"n insertions * O(log n) each (balanced). O(n2) worst if degenerate."},
  {id:"m34",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        C[i][j] = A[i][j]+B[i][j]",answer:"O(n2)",choices:["O(n)","O(n2)","O(n3)","O(2n2)"],explain:"Matrix addition. Visit each of n2 elements once."},
  {id:"m35",d:"Medium",code:"// Dijkstra's with adjacency list\n// using min-heap\n// V vertices, E edges",answer:"O((V+E)log V)",choices:["O(V2)","O(V*E)","O((V+E)log V)","O(V+E)"],explain:"Each vertex extracted once (V log V). Each edge relaxed once (E log V)."},
  {id:"m36",d:"Medium",code:"// BFS traversal\nqueue.add(start)\nwhile(!queue.empty())\n    v = dequeue()\n    for each neighbor u of v\n        if !visited[u]\n            enqueue(u)",answer:"O(V+E)",choices:["O(V)","O(E)","O(V+E)","O(V*E)"],explain:"Visit each vertex once (V). Check each edge once (E). Total V+E."},
  {id:"m37",d:"Medium",code:"// DFS traversal\nfunction dfs(v):\n    visited[v] = true\n    for each neighbor u of v\n        if !visited[u]\n            dfs(u)",answer:"O(V+E)",choices:["O(V)","O(E)","O(V+E)","O(V2)"],explain:"Same as BFS: visit each vertex once, check each edge once."},
  {id:"m38",d:"Medium",code:"for(i=2;i<=n;i++)\n    for(j=i;j<=n;j+=i)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(nsqrtn)"],explain:"Harmonic series: n/2+n/3+...+n/n = n*H(n) ~ n*ln(n) = O(n log n)."},
  {id:"m39",d:"Medium",code:"i=0; j=0\nwhile(i<n && j<m)\n    if(A[i]<B[j]) i++\n    else j++",answer:"O(n+m)",choices:["O(n)","O(m)","O(n+m)","O(n*m)"],explain:"Merge step. Each pointer advances at most n or m times. Total: n+m."},
  {id:"m40",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        arr[i][j]=arr[j][i]",answer:"O(n2)",choices:["O(n)","O(n2)","O(n3)","O(2n2)"],explain:"Matrix transpose. Visit each of n2 elements."},
  {id:"m41",d:"Medium",code:"for(i=0;i<rows;i++)\n    for(j=0;j<cols;j++)\n        visit(matrix[i][j])",answer:"O(rows*cols)",choices:["O(rows+cols)","O(rows*cols)","O(max(r,c))","O(n2)"],explain:"Visit every cell in an r*c matrix."},
  {id:"m42",d:"Medium",code:"for(i=0;i<n;i++)\n    for(j=i;j>0;j=j/2)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(nsqrtn)"],explain:"Inner halves from i. Sum of log(i) ~ n log n."},
  {id:"m43",d:"Medium",code:"// Selection sort\nfor(i=0;i<n;i++)\n    min_idx = i\n    for(j=i+1;j<n;j++)\n        if(arr[j]<arr[min_idx])\n            min_idx = j\n    swap(arr[i],arr[min_idx])",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"Selection sort: n+(n-1)+...+1 = n(n+1)/2 = O(n2)."},
  {id:"m44",d:"Medium",code:"// Insertion sort\nfor(i=1;i<n;i++)\n    key = arr[i]\n    j = i-1\n    while(j>=0 && arr[j]>key)\n        arr[j+1]=arr[j]\n        j--\n    arr[j+1]=key",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"Worst case (reverse sorted): inner loop runs i times. Total: 1+2+...+n = O(n2)."},
  {id:"m45",d:"Medium",code:"count=0\nfor(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<n;k++)\n            if(arr[i]+arr[j]+arr[k]==0)\n                count++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n2 log n)"],explain:"Three Sum brute force. Check all triplets: n3."},
  {id:"m46",d:"Medium",code:"// Bubble sort\nfor(i=0;i<n;i++)\n    for(j=0;j<n-i-1;j++)\n        if(arr[j]>arr[j+1])\n            swap(arr[j],arr[j+1])",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"Bubble sort: (n-1)+(n-2)+...+1 = n(n-1)/2 = O(n2)."},
  {id:"m47",d:"Medium",code:"for(i=0;i<n;i++)\n    result.add(arr[i])\n// result is a HashSet",answer:"O(n)",choices:["O(1)","O(n)","O(n log n)","O(n2)"],explain:"n insertions into HashSet. Each O(1) average. Total O(n)."},
  {id:"m48",d:"Medium",code:"// Counting sort\nfor(i=0;i<n;i++)\n    count[arr[i]]++\nfor(i=0;i<k;i++)\n    // output count[i] copies",answer:"O(n+k)",choices:["O(n)","O(k)","O(n+k)","O(n*k)"],explain:"First pass: O(n). Second pass: O(k). Total: O(n+k). k = range of values."},
  {id:"m49",d:"Medium",code:"// Level-order traversal\nqueue = [root]\nwhile queue not empty:\n    node = dequeue()\n    process(node)\n    enqueue children",answer:"O(n)",choices:["O(n)","O(log n)","O(n2)","O(n log n)"],explain:"BFS on tree. Visit each of n nodes exactly once."},
  {id:"m50",d:"Medium",code:"// Inorder traversal\nfunction inorder(node):\n    if node==null: return\n    inorder(node.left)\n    visit(node)\n    inorder(node.right)",answer:"O(n)",choices:["O(n)","O(log n)","O(n2)","O(n log n)"],explain:"Visit each of n nodes exactly once. Recursion overhead is constant per node."},
  // === HARD (40) -- Tricky patterns, recurrences ===
  {id:"h1",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=0;j<n*n;j++)\n        for(k=0;k<j;k++)\n            sum++",answer:"O(n5)",choices:["O(n3)","O(n4)","O(n5)","O(n6)"],explain:"Outer: n. Middle: n2. Inner avg: n2/2. Total: n*n2*n2/2 = O(n5)."},
  {id:"h2",d:"Hard",code:"for(i=1;i<=n;i++)\n    for(j=1;j<=i*i;j++)\n        if(j%i==0)\n            for(k=0;k<j;k++)\n                sum++",answer:"O(n4)",choices:["O(n3)","O(n4)","O(n5)","O(n3 log n)"],explain:"j%i==0 happens i times per i-loop. Inner k runs up to i2. Sum ~ n4."},
  {id:"h3",d:"Hard",code:"// T(n) = 2T(n/2) + n\n// Master theorem",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"Master theorem case 2: a=2, b=2, f(n)=n. n^(log22)=n=f(n). Answer: O(n log n)."},
  {id:"h4",d:"Hard",code:"// T(n) = 2T(n/2) + n2\n// Master theorem",answer:"O(n2)",choices:["O(n log n)","O(n2)","O(n2 log n)","O(n3)"],explain:"Master theorem case 3: f(n)=n2 dominates n^(log22)=n. Answer: O(n2)."},
  {id:"h5",d:"Hard",code:"// T(n) = 4T(n/2) + n\n// Master theorem",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"Case 1: n^(log24) = n2 > f(n)=n. Answer: O(n2)."},
  {id:"h6",d:"Hard",code:"// T(n) = T(n/2) + 1\n// Binary search recurrence",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(sqrtn)"],explain:"Halve problem, constant work. log n levels."},
  {id:"h7",d:"Hard",code:"// T(n) = T(n-1) + n\n// Like selection sort",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(2n)"],explain:"n+(n-1)+...+1 = n(n+1)/2 = O(n2)."},
  {id:"h8",d:"Hard",code:"// T(n) = 2T(n-1) + 1\n// Like Tower of Hanoi",answer:"O(2n)",choices:["O(n2)","O(n!)","O(2n)","O(n*2n)"],explain:"Doubles each level. 20+21+...+2n = 2n+1-1 = O(2n)."},
  {id:"h9",d:"Hard",code:"// T(n) = 3T(n/4) + n\n// Master theorem",answer:"O(n)",choices:["O(n)","O(n log n)","O(n^0.79)","O(n2)"],explain:"Case 3: f(n)=n > n^(log43)~n^0.79. Answer: O(n)."},
  {id:"h10",d:"Hard",code:"// T(n) = 4T(n/2) + n2\n// Master theorem",answer:"O(n2 log n)",choices:["O(n2)","O(n2 log n)","O(n3)","O(n4)"],explain:"Case 2: n^(log24)=n2=f(n). Answer: O(n2 log n)."},
  {id:"h11",d:"Hard",code:"for(i=1;i<n;i=i*2)\n    for(j=0;j<n;j++)\n        for(k=0;k<n;k++)\n            sum++",answer:"O(n2 log n)",choices:["O(n2)","O(n2 log n)","O(n3)","O(n3 log n)"],explain:"Outer: log n. Middle+inner: n2. Total: n2 log n."},
  {id:"h12",d:"Hard",code:"function fib(n):\n    if n<=1: return n\n    return fib(n-1)+fib(n-2)",answer:"O(2n)",choices:["O(n)","O(n2)","O(2n)","O(n!)"],explain:"Naive Fibonacci. Each call branches into 2. Roughly 2n calls."},
  {id:"h13",d:"Hard",code:"function perms(arr, l, r):\n    if l==r: print(arr)\n    for i from l to r:\n        swap(arr[l],arr[i])\n        perms(arr,l+1,r)\n        swap(arr[l],arr[i])",answer:"O(n!)",choices:["O(2n)","O(n!)","O(nn)","O(n*2n)"],explain:"Generating all permutations: n * (n-1) * ... * 1 = n!"},
  {id:"h14",d:"Hard",code:"function power(x, n):\n    if n==0: return 1\n    half = power(x, n/2)\n    if n%2==0: return half*half\n    else: return x*half*half",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(sqrtn)"],explain:"Fast exponentiation. Problem halves each call. log n levels."},
  {id:"h15",d:"Hard",code:"for(i=2;i*i<=n;i++)\n    if(n%i==0)\n        print(i)",answer:"O(sqrtn)",choices:["O(log n)","O(sqrtn)","O(n)","O(n/2)"],explain:"Loop runs from 2 to sqrtn. At most sqrtn iterations."},
  {id:"h16",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<n;k++)\n            C[i][j]+=A[i][k]*B[k][j]",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n2 log n)"],explain:"Matrix multiplication. Three nested loops over n."},
  {id:"h17",d:"Hard",code:"function subsets(S, i):\n    if i==n: process(S)\n    else:\n        subsets(S, i+1)\n        subsets(S+arr[i], i+1)",answer:"O(2n)",choices:["O(n)","O(n2)","O(2n)","O(n!)"],explain:"Each element: include or exclude. 2 choices per element = 2n subsets."},
  {id:"h18",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=j;k<n;k++)\n            sum++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n2 log n)","O(n4)"],explain:"Outer: n. Middle+inner: n*(n+1)/2 ~ n2/2. Total: n*n2/2 = O(n3)."},
  {id:"h19",d:"Hard",code:"// Quick sort worst case\n// Always picks min/max as pivot\n// T(n) = T(n-1) + O(n)",answer:"O(n2)",choices:["O(n)","O(n log n)","O(n2)","O(2n)"],explain:"Worst case: unbalanced partition every time. n+(n-1)+...+1 = O(n2)."},
  {id:"h20",d:"Hard",code:"// Sieve of Eratosthenes\nfor(i=2;i*i<=n;i++)\n    if(isPrime[i])\n        for(j=i*i;j<=n;j+=i)\n            isPrime[j]=false",answer:"O(n log log n)",choices:["O(n)","O(n log n)","O(n log log n)","O(nsqrtn)"],explain:"Classic result. Sum of n/p for primes p <= sqrtn = O(n log log n)."},
  {id:"h21",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<j;k++)\n            sum++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n2 log n)"],explain:"Outer: n. Middle+inner: 0+1+...+(n-1) = n2/2. Total: n*n2/2 = O(n3)."},
  {id:"h22",d:"Hard",code:"i=n\nwhile(i > 0)\n    for(j=0;j<i;j++)\n        sum++\n    i = i/2",answer:"O(n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"n + n/2 + n/4 + ... = 2n = O(n). Geometric series."},
  {id:"h23",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<n;k++)\n            for(l=0;l<n;l++)\n                sum++",answer:"O(n4)",choices:["O(n3)","O(n4)","O(n5)","O(n3 log n)"],explain:"Four nested loops: n4."},
  {id:"h24",d:"Hard",code:"for(i=1;i<=n;i=i*2)\n    for(j=1;j<=n;j=j*2)\n        for(k=0;k<n;k++)\n            sum++",answer:"O(n log2n)",choices:["O(n log n)","O(n log2n)","O(n2 log n)","O(n3)"],explain:"Two log loops + one linear: log(n)*log(n)*n = n*log2(n)."},
  {id:"h25",d:"Hard",code:"// Heap sort\nbuildHeap(A)          // O(n)\nfor(i=n-1;i>=1;i--)\n    swap(A[0],A[i])\n    siftDown(A,0,i)   // O(log n)",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(n2 log n)"],explain:"Build: O(n). n extractions * O(log n) = O(n log n). Total: O(n log n)."},
  {id:"h26",d:"Hard",code:"function solve(n):\n    if n<=1: return 1\n    return solve(n/3)+solve(n/3)+solve(n/3)+n",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(n^1.58)"],explain:"T(n) = 3T(n/3)+n. Master case 2: n^(log33)=n=f(n). O(n log n)."},
  {id:"h27",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=1;j<=n;j=j*3)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n2)","O(n3)"],explain:"Outer: n. Inner triples: log3(n). Total: n*log3(n) = O(n log n)."},
  {id:"h28",d:"Hard",code:"// AVL insert: BST insert + rotations\n// BST insert: O(log n)\n// At most 2 rotations: O(1)",answer:"O(log n)",choices:["O(1)","O(log n)","O(n)","O(n log n)"],explain:"Find position: O(log n). Rotation: O(1). Total: O(log n)."},
  {id:"h29",d:"Hard",code:"// Radix sort\n// d digits, b = base\nfor each digit d:\n    countingSort(arr, digit) // O(n+b)",answer:"O(d(n+b))",choices:["O(n)","O(n log n)","O(d(n+b))","O(dn2)"],explain:"d passes of counting sort. Each pass: O(n+b). Total: O(d(n+b))."},
  {id:"h30",d:"Hard",code:"function solve(n):\n    if n==0: return\n    solve(n-1)\n    for(i=0;i<n;i++)\n        print(i)\n    solve(n-1)",answer:"O(n*2n)",choices:["O(n2)","O(2n)","O(n*2n)","O(n!)"],explain:"T(n) = 2T(n-1)+n. The tree has 2n leaves with work at each level. O(n*2n)."},
  {id:"h31",d:"Hard",code:"// Amortized: n push, n pop\n// on a dynamic array\nfor(i=0;i<n;i++)\n    push(arr, i) // may resize",answer:"O(n)",choices:["O(n)","O(n log n)","O(n2)","O(1)"],explain:"Amortized O(1) per push. Doubling strategy: total copies = n+n/2+n/4+...~2n = O(n)."},
  {id:"h32",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<i+j;k++)\n            sum++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n2 log n)"],explain:"Average inner loop: ~n. Outer two: n2. Total: O(n3)."},
  {id:"h33",d:"Hard",code:"// Shell sort (gap = n/2, n/4, ...)\nfor(gap=n/2;gap>0;gap/=2)\n    for(i=gap;i<n;i++)\n        // insertion sort with gap",answer:"O(n2)",choices:["O(n log n)","O(n^1.5)","O(n2)","O(n2 log n)"],explain:"Shell sort worst case with n/2 gap sequence: O(n2). Better gaps give O(n^1.5)."},
  {id:"h34",d:"Hard",code:"function solve(arr, i, j):\n    if i>j: return 0\n    if i==j: return arr[i]\n    return max(\n        arr[i]+solve(arr,i+2,j),\n        arr[i]+solve(arr,i+1,j-1),\n        arr[j]+solve(arr,i,j-2),\n        arr[j]+solve(arr,i+1,j-1))",answer:"O(2n)",choices:["O(n)","O(n2)","O(2n)","O(n!)"],explain:"Each call branches into 4 with overlapping subproblems. Without memoization: exponential."},
  {id:"h35",d:"Hard",code:"for(mask=0;mask<(1<<n);mask++)\n    for(i=0;i<n;i++)\n        if(mask & (1<<i))\n            sum++",answer:"O(n*2n)",choices:["O(2n)","O(n*2n)","O(n2*2n)","O(n!)"],explain:"2n masks * n bits each = n*2n."},
  {id:"h36",d:"Hard",code:"// Floyd-Warshall\nfor(k=0;k<V;k++)\n    for(i=0;i<V;i++)\n        for(j=0;j<V;j++)\n            dist[i][j]=min(dist[i][j],\n                dist[i][k]+dist[k][j])",answer:"O(V3)",choices:["O(V2)","O(V3)","O(V2*E)","O(V4)"],explain:"Three nested loops over V vertices. Classic O(V3)."},
  {id:"h37",d:"Hard",code:"// Strassen matrix multiply\n// T(n) = 7T(n/2) + O(n2)",answer:"O(n^2.81)",choices:["O(n2)","O(n^2.81)","O(n3)","O(n2 log n)"],explain:"Master theorem: n^(log27) ~ n^2.81. Beats naive O(n3)."},
  {id:"h38",d:"Hard",code:"for(i=0;i<n;i++)\n    for(j=0;j<n*n*n;j++)\n        sum++",answer:"O(n4)",choices:["O(n3)","O(n4)","O(n5)","O(n6)"],explain:"Outer: n. Inner: n3. Total: n*n3 = n4."},
  {id:"h39",d:"Hard",code:"i=1\nwhile(i < n)\n    j=0\n    while(j < i)\n        j++\n    i = i*2",answer:"O(n)",choices:["O(n)","O(n log n)","O(n2)","O(log n)"],explain:"Inner: i iterations. i doubles: 1+2+4+...+n/2 = n-1 = O(n). Geometric series."},
  {id:"h40",d:"Hard",code:"// T(n) = T(n/2) + T(n/4) + n",answer:"O(n)",choices:["O(n)","O(n log n)","O(n2)","O(n^1.5)"],explain:"The sum of work shrinks geometrically: n + 3n/4 + 9n/16 +... converges to O(n)."},
  // === INSANE (20) -- Competition-level, multi-step reasoning ===
  {id:"i1",d:"Insane",code:"for(i=1;i<=n;i++)\n    for(j=1;j<=n;j+=i)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(nsqrtn)","O(n2)"],explain:"Inner runs n/i times. Sum: n/1+n/2+...+n/n = n*H(n) ~ n*ln(n) = O(n log n). Harmonic series!"},
  {id:"i2",d:"Insane",code:"for(i=1;i<=n;i++)\n    for(j=1;j<=i;j++)\n        for(k=1;k<=j;k++)\n            sum++",answer:"O(n3)",choices:["O(n2)","O(n3)","O(n4)","O(n2 log n)"],explain:"Sum of Sum of k: Sum_i Sum_j j = Sum_i i(i+1)/2 ~ n3/6 = O(n3)."},
  {id:"i3",d:"Insane",code:"for(i=0;i<n;i++)\n    for(j=0;j<n;j++)\n        for(k=0;k<n;k++)\n            for(l=0;l<n;l++)\n                for(m=0;m<n;m++)\n                    sum++",answer:"O(n5)",choices:["O(n4)","O(n5)","O(n6)","O(n3 log n)"],explain:"Five nested loops: n5."},
  {id:"i4",d:"Insane",code:"function ack(m, n):\n    if m==0: return n+1\n    if n==0: return ack(m-1,1)\n    return ack(m-1, ack(m,n-1))",answer:"O(Ackermann)",choices:["O(2n)","O(n!)","O(nn)","O(Ackermann)"],explain:"Ackermann function. Grows faster than any primitive recursive function. Not expressible in standard Big-O."},
  {id:"i5",d:"Insane",code:"for(i=1;i<=n;i*=2)\n    for(j=0;j<i*i;j++)\n        sum++",answer:"O(n2)",choices:["O(n log n)","O(n2)","O(n2 log n)","O(n3)"],explain:"Sum: 1+4+16+...+n2 ~ (4/3)*n2 = O(n2). Geometric series with ratio 4."},
  {id:"i6",d:"Insane",code:"// T(n) = T(sqrtn) + 1\n// repeated square root",answer:"O(log log n)",choices:["O(log n)","O(log log n)","O(sqrtn)","O(1)"],explain:"Each level takes sqrt. After k levels: n^(1/2^k)=2 -> k=log log n."},
  {id:"i7",d:"Insane",code:"for(i=2;i<=n;i++)\n    for(j=2;j<=log(i);j++)\n        sum++",answer:"O(n log log n)",choices:["O(n)","O(n log n)","O(n log log n)","O(n2)"],explain:"Inner: log(i). Sum of log(i) for i=2..n... but inner goes to log(i), not log(n). O(n log log n)."},
  {id:"i8",d:"Insane",code:"function solve(n):\n    if n<=1: return\n    for(i=0;i<n;i++)\n        sum++\n    solve(n/3)\n    solve(n/3)\n    solve(n/3)\n    solve(n/3)\n    solve(n/3)",answer:"O(n^(log35))",choices:["O(n)","O(n log n)","O(n^(log35))","O(n2)"],explain:"T(n)=5T(n/3)+n. Case 1: n^(log35)~n^1.46 > f(n)=n. Answer: O(n^1.46)."},
  {id:"i9",d:"Insane",code:"i=n\nwhile(i >= 1)\n    j=i\n    while(j <= n)\n        sum++\n        j = j*2\n    i = i/2",answer:"O(log2n)",choices:["O(n)","O(log n)","O(log2n)","O(n log n)"],explain:"Outer: log n (halving). Inner: log(n/i) ~ log n. Total: log n * log n = log2n."},
  {id:"i10",d:"Insane",code:"for(i=0;i<(1<<n);i++)\n    for(j=i;j>0;j=j&(j-1))\n        sum++",answer:"O(3n)",choices:["O(2n)","O(n*2n)","O(3n)","O(4n)"],explain:"Iterating over all subsets of subsets. By inclusion: each element is in, out, or 'submask-only'. 3n."},
  {id:"i11",d:"Insane",code:"// T(n) = T(n-1) + T(n-2) + 1\n// Fibonacci-like recurrence",answer:"O(phin)",choices:["O(n2)","O(2n)","O(phin)","O(n!)"],explain:"Golden ratio phi~1.618. T(n) grows as Fibonacci ~ phin/sqrt5."},
  {id:"i12",d:"Insane",code:"for(i=1;i<=n;i++)\n    for(j=1;j<=n;j++)\n        for(k=1;k<=n/(i*j);k++)\n            sum++",answer:"O(n2 log n)",choices:["O(n2)","O(n2 log n)","O(n3)","O(n2 log2n)"],explain:"Triple sum Sum n/(ij) ~ n*(Sum1/i)*(Sum1/j) = n*log2(n). Wait, outer n too: O(n2 log n) by careful analysis."},
  {id:"i13",d:"Insane",code:"x = n\nwhile(x > 1)\n    x = sqrt(x)",answer:"O(log log n)",choices:["O(log n)","O(log log n)","O(sqrtn)","O(1)"],explain:"After k iterations: n^(1/2^k). Reaches <=2 after log2(log2(n)) iterations."},
  {id:"i14",d:"Insane",code:"// Karatsuba multiplication\n// T(n) = 3T(n/2) + O(n)",answer:"O(n^1.585)",choices:["O(n)","O(n log n)","O(n^1.585)","O(n2)"],explain:"n^(log23) ~ n^1.585. Master case 1: n^1.585 > f(n)=n."},
  {id:"i15",d:"Insane",code:"for(i=1;i<=n;i++)\n    for(j=1;j<=n/i;j++)\n        for(k=1;k<=n/(i*j);k++)\n            sum++",answer:"O(n log2n)",choices:["O(n log n)","O(n log2n)","O(n2 log n)","O(n3)"],explain:"Sum involves nested harmonic series: n*H(n)*H(n) ~ n*log2(n)."},
  {id:"i16",d:"Insane",code:"function nQueens(board, row, n):\n    if row==n: solutions++\n    for col 0 to n-1:\n        if safe(board,row,col):\n            place queen\n            nQueens(board,row+1,n)\n            remove queen",answer:"O(n!)",choices:["O(n2)","O(2n)","O(n!)","O(nn)"],explain:"At most n choices for row 0, n-1 for row 1, etc. Upper bound: n!. (Actually tighter but O(n!) suffices.)"},
  {id:"i17",d:"Insane",code:"for(i=2;i<=n;i++)\n    for(j=0;j<ceil(log2(i));j++)\n        sum++",answer:"O(n log n)",choices:["O(n)","O(n log n)","O(n log2n)","O(n2)"],explain:"Sum of log2(i) for i=2..n = log(n!) ~ n log n by Stirling."},
  {id:"i18",d:"Insane",code:"// Union-Find with\n// path compression + rank\n// m operations, n elements",answer:"O(m*alpha(n))",choices:["O(m)","O(m log n)","O(m*alpha(n))","O(m*n)"],explain:"alpha(n) is inverse Ackermann. Essentially O(1) amortized per operation. Nearly linear."},
  {id:"i19",d:"Insane",code:"for(i=1;i<=n;i++)\n    for(j=1;j<=i*i*i;j++)\n        sum++",answer:"O(n4)",choices:["O(n3)","O(n4)","O(n5)","O(n3 log n)"],explain:"Sum of i3 for i=1..n = [n(n+1)/2]2 ~ n4/4 = O(n4)."},
  {id:"i20",d:"Insane",code:"// T(n) = 7T(n/2) + n2\n// Strassen-like",answer:"O(n^2.81)",choices:["O(n2)","O(n2 log n)","O(n^2.81)","O(n3)"],explain:"Case 1: n^(log27) ~ n^2.81 > n2. Answer: O(n^2.81)."},
];
const CDIFFS=["All","Easy","Medium","Hard","Insane"];
const cdColor={Easy:"#5c6b4f",Medium:"#c4956a",Hard:"#c45c5c",Insane:"#7b68ae"};
const cdBg={Easy:"#e8ede4",Medium:"#f8edd8",Hard:"#fce4e4",Insane:"#eeebf6"};

function ComplexityPractice({onBack,font,nT}){
  const [diff,setDiff]=useState("All");
  const filtered=diff==="All"?COMPLEXITY_PROBLEMS:COMPLEXITY_PROBLEMS.filter(p=>p.d===diff);
  const [idx,setIdx]=useState(0);
  const [selected,setSel]=useState(null);
  const [results,setResults]=useState({});
  const p=filtered[idx]||filtered[0];
  const correct=Object.values(results).filter(r=>r).length;
  const total=Object.keys(results).length;

  const check=choice=>{setSel(choice);setResults(r=>({...r,[p.id]:choice===p.answer}));};
  const next=()=>{setIdx(i=>Math.min(i+1,filtered.length-1));setSel(null);};
  const prev=()=>{setIdx(i=>Math.max(i-1,0));setSel(null);};
  useEffect(()=>{setIdx(0);setSel(null);},[diff]);

  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>
      <div style={{background:"#5883a8",padding:"10px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"3px solid #406a88"}}>
        <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M3 3v18h18"/><path d="M7 16l4-6 4 3 4-7"/></svg>
        <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Complexity Analysis</div><div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>{total>0?`${correct}/${total} correct`:"0 answered"} · {filtered.length} problems{diff!=="All"?` (${diff})`:""}</div></div>
      </div>
      <div style={{maxWidth:700,margin:"0 auto",padding:"20px 16px"}}>
        {/* Difficulty filter */}
        <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:16}}>
          {CDIFFS.map(d=><button key={d} onClick={()=>setDiff(d)} className="sb-btn sb-tab" style={{padding:"6px 14px",borderRadius:10,border:`2px solid ${d==="All"?B.ink:cdColor[d]}`,background:diff===d?(d==="All"?B.ink:cdColor[d]):"transparent",color:diff===d?"#fff":(d==="All"?B.ink:cdColor[d]),fontSize:13,fontFamily:font}}>{d}{d!=="All"?` (${COMPLEXITY_PROBLEMS.filter(p=>p.d===d).length})`:""}</button>)}
        </div>
        {/* Progress */}
        <div style={{textAlign:"center",marginBottom:8,fontSize:13,color:B.pencil}}>Problem {idx+1} / {filtered.length} {p&&p.d?<span style={{marginLeft:6,padding:"2px 8px",borderRadius:6,background:cdBg[p.d],color:cdColor[p.d],fontSize:11,fontWeight:700}}>{p.d}</span>:null}</div>
        <div style={{display:"flex",gap:3,justifyContent:"center",marginBottom:16,flexWrap:"wrap"}}>
          {filtered.map((_,i)=><div key={i} onClick={()=>{setIdx(i);setSel(null);}} style={{width:i===idx?20:8,height:8,borderRadius:4,background:results[filtered[i].id]===true?"#5c6b4f":results[filtered[i].id]===false?"#c45c5c":i===idx?"#5883a8":B.paperBorder,cursor:"pointer",transition:"all 0.2s"}}/>)}
        </div>
        {/* Code fragment */}
        <div style={{background:"#1d2021",borderRadius:14,border:"2px solid #3c3836",padding:"20px 24px",marginBottom:16,boxShadow:"inset 0 2px 8px rgba(0,0,0,0.3)"}}>
          <div style={{fontSize:12,color:"#928374",marginBottom:8}}>What is the Big-O runtime?</div>
          {p.code.split("\n").map((line,i)=><div key={i} style={{fontFamily:"'Courier New',monospace",fontSize:15,color:"#ebdbb2",whiteSpace:"pre",padding:"2px 0"}}>{line}</div>)}
        </div>
        {/* Choices */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
          {p.choices.map(c=>{
            const isSelected=selected===c;const isCorrect=c===p.answer;const answered=selected!==null;
            const bg=answered?(isCorrect?"#e8ede4":isSelected?"#fce4e4":nT.paper):nT.paper;
            const border=answered?(isCorrect?"#5c6b4f":isSelected?"#c45c5c":B.paperBorder):B.paperBorder;
            return <button key={c} onClick={()=>!answered&&check(c)} className="sb-btn" style={{padding:"14px 20px",borderRadius:12,border:`2px solid ${border}`,background:bg,color:answered&&isCorrect?"#5c6b4f":answered&&isSelected?"#c45c5c":B.ink,fontSize:18,fontWeight:700,fontFamily:"'Courier New',monospace",cursor:answered?"default":"pointer",opacity:answered&&!isCorrect&&!isSelected?0.5:1}}>
              {c} {answered&&isCorrect?" ✓":""}
            </button>;
          })}
        </div>
        {/* Explanation */}
        {selected&&<div style={{background:selected===p.answer?"#e8ede4":"#fce4e4",border:`2px solid ${selected===p.answer?"#5c6b4f":"#c45c5c"}44`,borderRadius:12,padding:"14px 18px",marginBottom:16}}>
          <div style={{fontSize:16,fontWeight:700,color:selected===p.answer?"#5c6b4f":"#c45c5c",marginBottom:4}}>{selected===p.answer?"Correct!":"Incorrect — answer is "+p.answer}</div>
          <div style={{fontSize:14,color:B.ink}}>{p.explain}</div>
        </div>}
        {/* Navigation */}
        <div style={{display:"flex",justifyContent:"center",gap:12}}>
          <button onClick={prev} disabled={idx<=0} className="sb-btn" style={{padding:"10px 24px",borderRadius:12,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontSize:16,fontFamily:font,color:idx<=0?B.paperBorder:B.ink}}>{"\u2190 Prev"}</button>
          <button onClick={next} disabled={idx>=filtered.length-1} className="sb-btn" style={{padding:"10px 24px",borderRadius:12,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontSize:16,fontFamily:font,color:idx>=filtered.length-1?B.paperBorder:B.ink}}>{"Next \u2192"}</button>
        </div>
        <Footer/>
      </div>
    </div>);
}

// ═══ FLASHCARDS ══════════════════════════════════════
const FLASH_QUESTIONS=[
  // Array (6)
  {cat:"Array",q:"Time complexity of accessing arr[5]?",a:"O(1) — direct index jump via memory offset."},
  {cat:"Array",q:"Time complexity of inserting at the beginning of an array?",a:"O(n) — must shift all elements right."},
  {cat:"Array",q:"Binary search requires the array to be ___?",a:"Sorted. Binary search is O(log n) on sorted arrays."},
  {cat:"Array",q:"Binary search: arr=[2,5,8,12,16,23,38,56], target=23. How many comparisons?",a:"3. Check mid=12 → go right, check 23 → found. (indices: 3, 5, 5→found)"},
  {cat:"Array",q:"Why is deleting from the middle of an array O(n)?",a:"All elements after the deleted index must shift left to fill the gap."},
  {cat:"Array",q:"What is the time complexity of appending to the end of an array?",a:"O(1) amortized — no shifting needed, just place at arr[size]."},
  // Stack (5)
  {cat:"Stack",q:"What order do elements come out of a stack?",a:"LIFO — Last In, First Out."},
  {cat:"Stack",q:"Push 1, 2, 3 then pop twice. What's on top?",a:"1. (Popped 3, then 2. 1 remains.)"},
  {cat:"Stack",q:"What data structure is used to check balanced brackets?",a:"A stack. Push opening brackets, pop and match on closing brackets."},
  {cat:"Stack",q:"In two-stack infix evaluation, when do you apply operators?",a:"When the incoming operator has lower or equal precedence than the top of the operator stack."},
  {cat:"Stack",q:"What happens if you pop from an empty stack?",a:"Stack underflow error. Always check isEmpty() before popping."},
  // Queue (5)
  {cat:"Queue",q:"What order do elements come out of a queue?",a:"FIFO — First In, First Out."},
  {cat:"Queue",q:"In a circular queue, how do you calculate the rear index?",a:"rear = (front + size) % capacity"},
  {cat:"Queue",q:"Why use a circular queue instead of a linear one?",a:"Linear queue wastes space after dequeues — the front moves right leaving unusable gaps. Circular wraps around."},
  {cat:"Queue",q:"Circular queue: capacity=5, front=3, size=4. What is rear?",a:"(3 + 4) % 5 = 2. The queue wraps around from index 3→4→0→1."},
  {cat:"Queue",q:"What data structure does level-order tree traversal use?",a:"A queue. Enqueue root, then repeatedly dequeue + enqueue children."},
  // Linked List (6)
  {cat:"Linked List",q:"Insert at head of a linked list: O(?)",a:"O(1) — no traversal. newNode.next = head, head = newNode."},
  {cat:"Linked List",q:"Why is access-by-index O(n) for linked lists but O(1) for arrays?",a:"Linked list nodes aren't contiguous in memory — must traverse from head."},
  {cat:"Linked List",q:"What 3 pointers does the linked list reverse algorithm use?",a:"prev, current, and next. At each step: save next, flip current.next to prev, advance both."},
  {cat:"Linked List",q:"In a DLL insertAt(after curr), how many pointer updates are needed?",a:"4: x.next, x.next.prev, curr.next, x.prev. Order matters!"},
  {cat:"Linked List",q:"What is the advantage of a tail pointer in a singly linked list?",a:"Insert at tail becomes O(1) instead of O(n) — no need to traverse to the end."},
  {cat:"Linked List",q:"Why can you delete a given node in O(1) in a DLL but O(n) in a SLL?",a:"DLL has node.prev, so you can directly rewire. SLL requires traversing to find the predecessor."},
  // BST (6)
  {cat:"BST",q:"What traversal of a BST gives sorted output?",a:"Inorder (Left → Root → Right)."},
  {cat:"BST",q:"What are the 3 cases for BST deletion?",a:"1) Leaf — remove. 2) One child — replace with child. 3) Two children — replace with inorder successor."},
  {cat:"BST",q:"Inserting 1, 2, 3, 4, 5 into an empty BST gives what shape?",a:"A degenerate tree (linked list). All nodes go right. Height = n."},
  {cat:"BST",q:"What is the inorder successor of a node with two children?",a:"The smallest node in the right subtree — follow left pointers from root.right to the leaf."},
  {cat:"BST",q:"BST search: compare 15 with root 20. Which direction?",a:"Go left. 15 < 20, so it must be in the left subtree."},
  {cat:"BST",q:"What is the time complexity of all BST operations in terms of height h?",a:"O(h). If balanced h=log(n), if degenerate h=n."},
  // AVL (6)
  {cat:"AVL",q:"What rotation when BF > 1 and left child BF < 0?",a:"Left-Right (LR) case — left-rotate the child, then right-rotate the node."},
  {cat:"AVL",q:"After inserting 3, 2, 1 into an empty AVL, what's the root?",a:"2. (Inserting 1 causes LL imbalance at 3, right rotation makes 2 the root.)"},
  {cat:"AVL",q:"What is the balance factor formula?",a:"BF(node) = height(left) - height(right). Must be -1, 0, or +1."},
  {cat:"AVL",q:"How many rotations can an AVL insert require? What about delete?",a:"Insert: at most 1 rotation (single or double). Delete: possibly cascading rotations up the tree."},
  {cat:"AVL",q:"What is the worst-case height of an AVL tree with n nodes?",a:"~1.44 log₂(n). Always O(log n) — that's the guarantee over plain BST."},
  {cat:"AVL",q:"In a right rotation on node Y: what happens to Y.left.right?",a:"It becomes Y.left (the orphaned subtree T is re-attached). x.right = y, y.left = T."},
  // Heap (6)
  {cat:"Heap",q:"What is the parent index of node at index 5?",a:"floor((5-1)/2) = 2."},
  {cat:"Heap",q:"Is build-heap O(n log n) or O(n)?",a:"O(n). Bottom-up heapify — most nodes are near the bottom and sift a short distance."},
  {cat:"Heap",q:"In a min-heap, where is the smallest element?",a:"Always at index 0 (the root). Peek is O(1)."},
  {cat:"Heap",q:"What are the left and right child indices of node at index 3?",a:"Left: 2(3)+1 = 7. Right: 2(3)+2 = 8."},
  {cat:"Heap",q:"After extracting the max from a max-heap, what happens?",a:"Last element moves to root, then sift-down (heapify-down) restores the heap property."},
  {cat:"Heap",q:"How does HeapSort work?",a:"Build max-heap O(n), then repeatedly swap root with last element and sift-down. O(n log n) total, in-place."},
  // Trees General (5)
  {cat:"Trees",q:"Difference between full and complete binary tree?",a:"Full: every node has 0 or 2 children. Complete: all levels filled except last (left-filled)."},
  {cat:"Trees",q:"How many nodes in a perfect binary tree of height 3?",a:"2^(3+1) - 1 = 15 nodes."},
  {cat:"Trees",q:"What is the height of a complete binary tree with n nodes?",a:"floor(log₂(n))."},
  {cat:"Trees",q:"How many leaves does a perfect binary tree of height h have?",a:"2^h leaves. Exactly half the nodes are leaves."},
  {cat:"Trees",q:"Preorder traversal visits nodes in what order?",a:"Root → Left → Right. Useful for copying/serializing a tree."},
];

function FlashcardsPage({onBack,font,nT,gP}){
  const [cards]=useState(()=>[...FLASH_QUESTIONS]);
  const [idx,setIdx]=useState(0);
  const [flipped,setFlipped]=useState(false);
  const [catFilter,setCF]=useState("All");
  const filtered=catFilter==="All"?cards:cards.filter(c=>c.cat===catFilter);
  const cur=filtered[idx%filtered.length];
  const allCats=["All",...[...new Set(cards.map(c=>c.cat))]];
  const shuffle=()=>{const s=[...filtered].sort(()=>Math.random()-0.5);setIdx(0);setFlipped(false);};
  const navNext=()=>{setIdx(i=>(i+1)%filtered.length);setFlipped(false);};
  const navPrev=()=>{setIdx(i=>(i-1+filtered.length)%filtered.length);setFlipped(false);};
  useEffect(()=>{const h=e=>{if(e.key===" "){e.preventDefault();setFlipped(f=>!f);}if(e.key==="ArrowRight")navNext();if(e.key==="ArrowLeft")navPrev();};document.addEventListener("keydown",h);return ()=>document.removeEventListener("keydown",h);},[filtered.length]);
  const catColor={"Array":"#5883a8","Stack":B.brownDark,"Queue":"#c4956a","Linked List":"#d4816b","BST":"#7b68ae","AVL":"#5c6b4f","Heap":"#c45c5c","Trees":"#4a8c7e"};
  return (
    <div style={{minHeight:"100vh",background:B.pageBg,fontFamily:font,color:B.ink}}>
      <div style={{background:"#c45c5c",padding:"10px 20px",display:"flex",alignItems:"center",gap:10,borderBottom:"3px solid #a04040"}}>
        <button onClick={onBack} className="sb-btn" style={{background:"none",border:"none",padding:4,display:"flex"}}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 8v4"/><circle cx="12" cy="16" r="1"/></svg>
        <div><div style={{fontSize:20,fontWeight:700,color:"#fff"}}>Flashcards</div><div style={{fontSize:12,color:"rgba(255,255,255,0.7)"}}>Cosi21A Sandbox</div></div>
      </div>
      <div style={{maxWidth:700,margin:"0 auto",padding:"16px"}}>
        {/* Category filter */}
        <div style={{display:"flex",gap:6,marginBottom:16,flexWrap:"wrap",justifyContent:"center"}}>
          {allCats.map(c=><button key={c} onClick={()=>{setCF(c);setIdx(0);setFlipped(false);}} className="sb-btn sb-tab" style={{padding:"6px 14px",borderRadius:10,border:`2px solid ${c==="All"?B.ink:catColor[c]||B.ink}`,background:catFilter===c?(c==="All"?B.ink:catColor[c]||B.ink):"transparent",color:catFilter===c?"#fff":(c==="All"?B.ink:catColor[c]||B.ink),fontSize:13,fontFamily:font}}>{c}</button>)}
          <button onClick={shuffle} className="sb-btn" style={{padding:"6px 14px",borderRadius:10,border:`2px solid ${B.paperBorder}`,background:nT.paper,color:B.pencil,fontSize:13,fontFamily:font}}>Shuffle</button>
        </div>
        {/* Progress */}
        <div style={{textAlign:"center",marginBottom:12,fontSize:14,color:B.pencil}}>Card {(idx%filtered.length)+1} / {filtered.length}</div>
        {/* Card */}
        {cur&&<div onClick={()=>setFlipped(!flipped)} style={{perspective:800,cursor:"pointer",marginBottom:16}}>
          <div style={{position:"relative",width:"100%",minHeight:220,transition:"transform 0.5s cubic-bezier(0.4,0,0.2,1)",transformStyle:"preserve-3d",transform:flipped?"rotateY(180deg)":"rotateY(0)"}}>
            {/* Front */}
            <div style={{position:"absolute",inset:0,backfaceVisibility:"hidden",background:nT.paper,borderRadius:16,border:`2px solid ${catColor[cur.cat]||B.ink}44`,padding:"30px 24px",display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",boxShadow:"0 4px 16px rgba(61,54,48,0.1)"}}>
              <span style={{fontSize:12,color:"#fff",background:catColor[cur.cat]||B.ink,padding:"3px 12px",borderRadius:8,marginBottom:16,fontWeight:600}}>{cur.cat}</span>
              <p style={{fontSize:20,fontWeight:600,color:B.ink,textAlign:"center",margin:0,lineHeight:1.5}}>{cur.q}</p>
              <span style={{fontSize:13,color:B.pencil,marginTop:16}}>Click or press Space to flip</span>
            </div>
            {/* Back */}
            <div style={{position:"absolute",inset:0,backfaceVisibility:"hidden",transform:"rotateY(180deg)",background:catColor[cur.cat]||B.ink,borderRadius:16,padding:"30px 24px",display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",boxShadow:"0 4px 16px rgba(61,54,48,0.1)"}}>
              <p style={{fontSize:19,fontWeight:600,color:"#fff",textAlign:"center",margin:0,lineHeight:1.6}}>{cur.a}</p>
            </div>
          </div>
        </div>}
        {/* Navigation */}
        <div style={{display:"flex",justifyContent:"center",gap:12}}>
          <button onClick={navPrev} className="sb-btn" style={{padding:"10px 24px",borderRadius:12,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontSize:16,fontFamily:font,color:B.ink}}>← Prev</button>
          <button onClick={()=>setFlipped(!flipped)} className="sb-btn sb-btn-primary" style={{padding:"10px 24px",borderRadius:12,border:`2px solid #c45c5c`,background:"#c45c5c",fontSize:16,fontFamily:font,color:"#fff"}}>{flipped?"Question":"Answer"}</button>
          <button onClick={navNext} className="sb-btn" style={{padding:"10px 24px",borderRadius:12,border:`2px solid ${B.paperBorder}`,background:nT.paper,fontSize:16,fontFamily:font,color:B.ink}}>Next →</button>
        </div>
        <div style={{textAlign:"center",marginTop:8,fontSize:12,color:B.pencil}}>Keyboard: ← → navigate, Space flip</div>
        <Footer/>
      </div>
    </div>);
}

export default function Cosi21ASandbox(){
  const [lab,setLab]=useState(null);
  const [mode,setMode]=useState("sandbox");
  const [fontKey,setFK]=useState("Patrick Hand");
  const [themeKey,setTK]=useState("Forest");
  const [gridKey,setGK]=useState("Dashed");
  // Transition state
  const [trans,setTrans]=useState(null); // {x, y, color, targetLab}
  const font=FONTS[fontKey],nT=NODE_THEMES[themeKey],gP=GRIDS[gridKey];
  const tp={font,nT,gP,fontKey,themeKey,gridKey,setFK,setTK,setGK};
  const goHome=()=>{if(lab&&lab.startsWith("study:"))setMode("study");if(lab&&lab.startsWith("practice:"))setMode("practice");setLab(null);};

  // Navigate with radial expand transition
  const navigateTo=(targetLab,x,y,color)=>{
    setTrans({x,y,color:color||B.olive,targetLab});
    setTimeout(()=>{setLab(targetLab);setTrans(null);},450);
  };

  return (<>
    <style>{GLOBAL_CSS}{`
      @keyframes sb-radial-expand{0%{transform:scale(0);opacity:1;}80%{opacity:1;}100%{transform:scale(1);opacity:0.95;}}
      .sb-trans-overlay{position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999;pointer-events:none;border-radius:50%;animation:sb-radial-expand 0.45s cubic-bezier(0.4,0,0.2,1) forwards;}
    `}</style>
    <link rel="preconnect" href="https://fonts.googleapis.com"/>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/>
    <link href={`https://fonts.googleapis.com/css2?family=${FONT_URLS[fontKey]}&display=swap`} rel="stylesheet"/>
    {/* Radial transition overlay */}
    {trans&&<div className="sb-trans-overlay" style={{background:trans.color,left:trans.x,top:trans.y,width:Math.max(window.innerWidth,window.innerHeight)*2.5,height:Math.max(window.innerWidth,window.innerHeight)*2.5,marginLeft:-Math.max(window.innerWidth,window.innerHeight)*1.25,marginTop:-Math.max(window.innerWidth,window.innerHeight)*1.25}}/>}
    {lab==="avl"? <AVLTreeLab onBack={goHome} {...tp}/>
    :lab==="bintree"? <BinTreeLab onBack={goHome} {...tp}/>
    :lab==="bst"? <BSTLab onBack={goHome} {...tp}/>
    :lab==="array"? <ArrayLab onBack={goHome} {...tp}/>
    :lab==="stack"? <StackLab onBack={goHome} {...tp}/>
    :lab==="queue"? <QueueLab onBack={goHome} {...tp}/>
    :lab==="linkedlist"? <LinkedListLab onBack={goHome} {...tp}/>
    :lab==="heap"? <HeapLab onBack={goHome} {...tp}/>
    :lab==="study:formulas"? <FormulaSheet onBack={goHome} {...tp}/>
    :lab==="study:complexity"? <ComplexitySheet onBack={goHome} {...tp}/>
    :lab==="study:pseudocode"? <PseudocodePage onBack={goHome} {...tp}/>
    :lab==="study:flashcards"? <FlashcardsPage onBack={goHome} {...tp}/>
    :lab==="practice:pseudocode"? <PseudocodePractice onBack={goHome} {...tp}/>
    :lab==="practice:complexity"? <ComplexityPractice onBack={goHome} {...tp}/>
    : <HomeScreen onSelectLab={navigateTo} mode={mode} setMode={setMode}/>}
  </>);
}
