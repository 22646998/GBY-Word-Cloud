function gbyPixel(n){return Math.round(Number(n)*2)/2}
var fonts=[
 {name:'思源黑体 · 特粗',id:'SourceHanSansCN-Heavy'},
 {name:'阿里巴巴普惠体 · 特粗',id:'AlibabaPuHuiTiH'},
 {name:'思源黑体 · Black',id:'NotoSansHans-Black'},
 {name:'苹方 · 中粗',id:'PingFangSC-Semibold'},
 {name:'黑体 · 中黑',id:'STHeitiSC-Medium'}
];
var palettes=[
 {name:'报刊红金',colors:['#CF141D','#FFC300','#B19F8E','#5D4536']},
 {name:'青绿胭脂',colors:['#00A29C','#BA1943','#111317','#AC9287']},
 {name:'海蓝薄荷',colors:['#2045CA','#08ABAF','#90A5C6','#152D5F']},
 {name:'松石橘',colors:['#12665A','#F47B48','#B3A478','#634333']},
 {name:'紫藤粉',colors:['#623BD1','#F05389','#A48BE1','#372452']},
 {name:'水墨灰',colors:['#252830','#58616E','#A1A8B2','#383E46']}
];
function defaultWeight(i,n){
 if(n<=1)return 100;
 var curve=[100,99,98,91,90,58,56,55,54,53,45,43,42,41,40,33,31,30,28,27,25,22];
 var index=(curve.length-1)*i/(n-1),a=Math.floor(index);
 var val=n<12?100-78*i/(n-1):curve[a]+(curve[Math.min(a+1,curve.length-1)]-curve[a])*(index-a);
 return Math.round(val*10)/10
}
function cloudDefaults(){
 var rows=[['监制',100],['悬念',99],['编剧',98],['场记',91],['核心思想',90],['rundown统筹',58],['制片',56],['外联',55],['灯光',54],['景别',53],['分镜表',45],['镜头设计',43],['双人对话调度',42],['正反打',41],['对戏',40],['coverage拍摄',33],['对白',31],['音乐音效',30],['视点',28],['蒙太奇',27],['镜头角度',25],['戏眼',22]];
 return {words:rows.map(function(r){return {text:r[0],weight:r[1]}}),width:842,height:418,gap:5,power:100,density:85,seed:0,font:fonts[0].id,colors:palettes[0].colors.slice()}
}
function checkCloud(raw){
 function ensure(ok,msg){if(!ok)throw Error(msg)}
 function number(n,min,max,msg){ensure(n!==null&&String(n).trim()!==''&&isFinite(Number(n))&&Number(n)>=min&&Number(n)<=max,msg);return +n}
 function color(c){ensure(/^#[0-9a-f]{6}$/i.test(c),'请使用六位颜色值');return String(c).toUpperCase()}
 ensure(raw&&Array.isArray(raw.words)&&raw.words.length>0&&raw.words.length<=120,'请输入 1 至 120 个词条');
 var words=raw.words.map(function(r,i){
  ensure(r&&typeof r.text==='string'&&r.text.trim()&&r.text.trim().length<=42&&!/[\x00-\x1f]/.test(r.text),'第 '+(i+1)+' 个词需要 1 至 42 个字符');
  var word={text:r.text.trim(),weight:number(r.weight,.001,1e9,'第 '+(i+1)+' 个权重须为正数')};
  if(r.manual)word.manual=true;
  if(r.color)word.color=color(r.color);
  return word
 });
 ensure(Array.isArray(raw.colors)&&raw.colors.length===4,'请选择四种颜色');
 ensure(fonts.some(function(f){return raw.font===f.id}),'请选择有效字体');
 var w=number(raw.width,160,6000,'宽度应为 160 至 6000 px'),h=number(raw.height,100,6000,'高度应为 100 至 6000 px');
 return {width:gbyPixel(w),height:gbyPixel(h),words:words,colors:raw.colors.map(color),density:number(raw.density,0,100,'填充强度为 0 至 100'),gap:gbyPixel(number(raw.gap,0,60,'间距应为 0 至 60 px')),font:raw.font,seed:Math.floor(number(raw.seed,0,1e6,'请重新排版')),power:number(raw.power,30,140,'字号对比范围为 30 至 140')}
}
function cloudColor(d,index){
 var codes=[0,1,0,2,1,3,1,2,0,2,3,1,2,1,0,3,0,1,2,0,3,0];
 var tone=codes[index%codes.length];return d.words[index].color||d.colors[tone]
}
// Subtract every accepted box from the free rectangle set, then discard subsets.
function cutFree(free,b){
 var next=[],i,j;
 for(i=0;i<free.length;i++){
  var a=free[i];
  if(a.l>=b.r||a.r<=b.l||a.t>=b.b||a.b<=b.t){next.push(a);continue}
  if(b.l>a.l)next.push({l:a.l,r:b.l,t:a.t,b:a.b});
  if(b.r<a.r)next.push({l:b.r,r:a.r,t:a.t,b:a.b});
  if(b.t>a.t)next.push({l:a.l,r:a.r,t:a.t,b:b.t});
  if(b.b<a.b)next.push({l:a.l,r:a.r,t:b.b,b:a.b})
 }
 var out=[];
 for(i=0;i<next.length;i++){
  var p=next[i],keep=true;
  for(j=0;j<next.length;j++){
   if(i===j)continue;
   var t=next[j];
   if(t.l<=p.l&&t.r>=p.r&&t.t<=p.t&&t.b>=p.b&&(j<i||p.l!==t.l||p.r!==t.r||p.t!==t.t||p.b!==t.b)){keep=false;break}
  }
  if(keep)out.push(p)
 }
 return out
}
function cloudLayout(raw,measure){
 var d=checkCloud(raw),peak=Math.max.apply(null,d.words.map(function(r){return r.weight}));
 var gap=d.gap+1.2,pad=Math.min(d.width,d.height)*.019;
 var W=d.width-2*pad+gap,H=d.height-2*pad+gap;
 var area=0,bound=Infinity,top=-1;
 var words=d.words.map(function(word,i){
  if(top<0||word.weight>d.words[top].weight)top=i;
  var box=measure(word.text,d.font),s=Math.max(.045,Math.pow(word.weight/peak,d.power/100));
  var w=box.w*s,h=box.h*s;
  if(!(w>0&&h>0&&isFinite(w+h)))throw Error('无法测量「'+word.text+'」，请调整文字或字体');
  area+=w*h;bound=Math.min(bound,(W-gap)/w,(H-gap)/h);
  return {i:i,w:w,h:h,size:s,ink:box,text:word.text,color:cloudColor(d,i)}
 });

 // The main words get several anchors spread over the canvas, leaving channels for small type.
 bound=Math.min(bound,Math.sqrt(W*H*(d.density>0 ? .628-.0012*d.density : .86)/area));
 var seed=d.seed;
 function rand(k){var t=Math.sin(761.492*seed+42.713*k+89.238)*14375.696;return t-Math.floor(t)}
 var targets=[[.50,.20],[.88,.22],[.48,.50],[.09,.51],[.16,.91],[.94,.95],[.25,.28],[.75,.58],[.95,.48],[.98,.69],[.43,.71],[.47,.01],[.97,.01],[.96,.83],[.06,.24],[.01,.70],[.025,.03],[.05,.36],[.66,.86],[.49,.78],[.27,.19],[.71,.40]];
 function pack(order,scale,mode){
  var free=[{l:0,r:W,t:0,b:H}],placed=[];
  for(var k=0;k<order.length;k++){
   var word=order[k],w=word.w*scale+gap,h=word.h*scale+gap;
   var best=Infinity,pos=null;
   var guide=targets[k%targets.length];
   var gx=seed||k>=targets.length?rand(k+1):guide[0],gy=seed||k>=targets.length?rand(k+131):guide[1];
   if(k===0&&words.length===1){gx=.5;gy=.5}
   var targetX=gx*W-w/2,targetY=gy*H-h/2;
   for(var j=0;j<free.length;j++){
    var a=free[j],dx=a.r-a.l-w,dy=a.b-a.t-h;
    if(dx<-.000001||dy<-.000001)continue;
    var x=Math.min(a.l+dx,Math.max(a.l,targetX)),y=Math.min(a.t+dy,Math.max(a.t,targetY));
    if(mode>0&&k>1){
     if(mode!==2||dx<W*.19)x=(targetX>a.l+dx/2?a.l+dx:a.l);
     if(mode!==3||dy<H*.16)y=(targetY>a.t+dy/2?a.t+dy:a.t)
    }
    var distance=Math.abs(x-targetX)/W+Math.abs(y-targetY)/H;
    var score=distance*(k<6?4:1)+(Math.min(dx/W,dy/H)+.1*(dx/W+dy/H))*(mode===1?2:.4);
    if(score<best){best=score;pos={l:x,r:x+w,t:y,b:y+h}}
   }
   if(!pos)return null;
   
   placed.push({i:word.i,text:word.text,color:word.color,opacity:1,size:word.size*scale,ink:word.ink,x:pad+pos.l,y:pad+pos.t,w:w-gap,h:h-gap,repeat:false});
   free=cutFree(free,pos)
  }
  return {placed:placed,free:free}
 }
 var bestSize=0,result=null,rounds=words.length<=40?9:2;
 for(var m=0;m<rounds;m++){
  var sortBy=Math.floor(m/3);
  var order=words.slice().sort(function(a,b){
   if(a.i===b.i)return 0;
   if(a.i===top)return -1;if(b.i===top)return 1;
   var av=sortBy===0?a.size:sortBy===1?a.w*a.h:a.w;
   var bv=sortBy===0?b.size:sortBy===1?b.w*b.h:b.w;
   return bv-av||a.i-b.i
  });
  var lo=bestSize,hi=bound;
  for(var iter=0;iter<9;iter++){
   var mid=(lo+hi)/2,items=pack(order,mid,m%3);
   if(items){lo=mid;if(mid>bestSize){result=items;bestSize=mid}}else hi=mid;
   if(hi-lo<bound*.001)break
  }
  if(bestSize>=bound*.996)break
 }
 if(!result||result.placed.some(function(x){return x.size<1}))throw Error('排不下了，请减小词距或增大尺寸');
 var placed=result.placed,free=result.free;
 // Larger spare rectangles go first. Reuse a term only as a secondary word.
 var limit=words.length<2?0:Math.min(250-words.length,Math.round(d.density*1.8));
 var floor=Math.max(3,Math.min(W,H)*(.013+.034*(1-d.density/100)));
 var cap=Math.min(bestSize*.25,Math.min(W,H)*.049);
 var counts=words.map(function(){return 0});
 for(var n=0;n<limit;n++){
  var score=-1,cell=null,item=null,fs=0;
  for(var j=0;j<free.length;j++){
   var a=free[j],availW=a.r-a.l-gap,availH=a.b-a.t-gap;
   if(availH<floor*.6||availW<floor*.7)continue;
   for(var i=0;i<words.length;i++){
    var w=words[i],ink=w.ink;
    var f=Math.min(availW/ink.w,availH/ink.h,cap,bestSize*w.size*.63);
    if(f<floor)continue;
    var coverage=f*f*ink.w*ink.h;
    var v=Math.sqrt(coverage)*(1+.55*coverage/(availW*availH))/(1+counts[i]*.52);
    if(v>score){
     var nearby=false;
     for(var u=0;u<placed.length;u++){
      var other=placed[u];
      if(other.text===w.text&&other.x+other.w+W*.045>a.l&&other.x-W*.045<a.r&&other.y+other.h+H*.065>a.t&&other.y-H*.065<a.b){nearby=true;break}
     }
     if(!nearby){score=v;cell=a;item=w;fs=f}
    }
   }
  }
  if(!cell)break;
  var ww=item.ink.w*fs,hh=item.ink.h*fs;
  var xx=cell.l+(cell.r-cell.l-ww-gap)*(rand(n+533)>.5?1:0),yy=cell.t+(cell.b-cell.t-hh-gap)*(rand(n+337)>.5?1:0);
  var tone=Math.floor(rand(6421+n)*d.colors.length);
  var color=d.words[item.i].color||d.colors[tone];
  var opacity=(.17+.53*rand(n+67))*(.75+.39*fs/cap);
  if(tone===2&&rand(142+n)>.4)opacity=.9;
  if(d.colors.join()===palettes[0].colors.join()||d.words[item.i].color)opacity=1;
  placed.push({i:item.i,text:item.text,color:color,opacity:opacity,size:fs,ink:item.ink,x:pad+xx,y:pad+yy,w:ww,h:hh,repeat:true});
  counts[item.i]++;
  free=cutFree(free,{l:xx,r:xx+ww+gap,t:yy,b:yy+hh+gap})
 }
 var l=W,t=H,r=0,b=0;
 placed.forEach(function(p){l=Math.min(l,p.x);t=Math.min(t,p.y);r=Math.max(r,p.x+p.w);b=Math.max(b,p.y+p.h)});
 placed.forEach(function(p){p.x+=(d.width-l-r)/2;p.y+=(d.height-t-b)/2});
 return {items:placed,width:d.width,height:d.height,data:d}
}

// GBY-Word Cloud. Only groups created by this plugin can be explicitly updated.
var sk=require('sketch/dom'),ui=require('sketch/ui'),store=require('sketch/settings');
var sessionKey='local.gby.sketch.cloud.shelf',dataKey='gbyCloud.v1';
function currentCloud(doc){
 if(!doc)return null;
 var layers=doc.selectedLayers.layers;
 if(layers.length!==1||['Group','Artboard','Frame'].indexOf(layers[0].type)<0)return null;
 var g=layers[0],data;
 try{data=store.layerSettingForKey(g,dataKey);if(!data)return null;data=checkCloud(data)}catch(e){return null}
 var w=gbyPixel(g.frame.width),h=gbyPixel(g.frame.height);
 if(w>=160&&w<=6000&&h>=100&&h<=6000){data.width=w;data.height=h}
 return {group:g,data:data,key:doc.id+'/'+g.id}
}
var widthCache=Object.create(null),cacheKeys=[];
function fontID(requested){
 if(NSFont.fontWithName_size(requested,100))return requested;
 return 'PingFangSC-Semibold'
}
function wordLayer(txt,font,size,color){
 var t=new sk.Text({name:txt,text:txt,style:{fontFamily:'PingFang SC',fontWeight:8,fontSize:size,textColor:color}});
 var f=NSFont.fontWithName_size(fontID(font),size);
 if(f)t.sketchObject.setFont(f);
 t.adjustToFit();t.name=txt;return t
}
function inkBox(t){
 var parts=t.sketchObject.copy().layersByConvertingToOutlines();
 var left=1e7,top=1e7,right=-1e7,bottom=-1e7;
 for(var j=0;j<parts.count();j++){
  var s=sk.fromNative(parts.objectAtIndex(j));
  if(s.adjustToFit)s.adjustToFit();
  var f=s.frame;
  left=Math.min(left,f.x);top=Math.min(top,f.y);
  right=Math.max(right,f.x+f.width);bottom=Math.max(bottom,f.y+f.height)
 }
 if(!(right>left&&bottom>top))throw Error('请检查「'+t.text+'」的字形');
 return {x:left-t.frame.x,y:top-t.frame.y,w:right-left,h:bottom-top}
}
function cloudMeasure(txt,font){
 var key=font+'|'+txt;
 if(widthCache[key])return widthCache[key];
 var box=inkBox(wordLayer(txt,font,100,'#333333'));
 var value={x:box.x/100,y:box.y/100,w:box.w/100,h:box.h/100};
 if(cacheKeys.length>=420)delete widthCache[cacheKeys.shift()];
 cacheKeys.push(key);widthCache[key]=value;return value
}
function makeCloud(raw){
 var sc=cloudLayout(raw,cloudMeasure),d=sc.data;
 var result=new sk.Group.Graphic({name:'GBY-Word Cloud / '+sc.items[0].text,frame:{x:0,y:0,width:d.width,height:d.height},style:{fills:[],borders:[]}});
 var nodes=sc.items.map(function(p){
  var node=wordLayer(p.text,d.font,p.size,p.color);
  node.frame.x=p.x-p.ink.x*p.size;node.frame.y=p.y-p.ink.y*p.size;
  if(p.opacity<1)node.style.opacity=p.opacity;return node
 });
 result.layers=nodes;result.style.fills=[];result.style.borders=[];return result
}
var latestPreview=null,latestData='';
function cloudPreview(d){
 var key=JSON.stringify(d);
 if(latestPreview&&key===latestData)return latestPreview;
 var g=makeCloud(d),scale=Math.min(520/g.frame.width,334/g.frame.height);
 var bytes=sk['export'](g,{formats:'png',output:false,scales:String(scale),trimmed:false});
 if(!bytes||bytes.length<10)throw Error('预览失败，请调整尺寸');
 latestPreview={url:'data:image/png;base64,'+bytes.toString('base64'),total:g.layers.length};latestData=key;return latestPreview
}
function placeCloud(doc,raw,updateKey){
 if(!doc)throw Error('请先打开一个 Sketch 文档');
 var data=checkCloud(raw),made=makeCloud(data),page=doc.selectedPage,sel=doc.selectedLayers.layers;
 var item=sel.length===1?sel[0]:null,target=updateKey?currentCloud(doc):null;
 var parent=page,x=0,y=0,zoom=false,index=-1;
 if(updateKey&&(!target||target.key!==updateKey))throw Error('选区已变化，请重新选择要更新的词云');
 if(item){
  for(var a=item;a&&a.type!=='Page';a=a.parent)if(a.locked)throw Error('请先解锁图层和父级');
 }
 if(target){
  parent=item.parent;index=item.index;
  x=item.frame.x+(item.frame.width-made.frame.width)/2;y=item.frame.y+(item.frame.height-made.frame.height)/2;
  made.name=item.name;made.transform=item.transform
 }else if(item&&item.isFrame&&!item.isGraphicFrame&&!currentCloud(doc)){
  parent=item;x=(item.frame.width-made.frame.width)/2;y=(item.frame.height-made.frame.height)/2;
 }else if(item&&item.parent&&['Page','Group','Artboard','SymbolMaster'].indexOf(item.parent.type)>=0){
  parent=item.parent;x=item.frame.x+item.frame.width+24;y=item.frame.y+(item.frame.height-made.frame.height)/2;
 }else{
  zoom=true;
  page.layers.forEach(function(l){x=Math.max(x,l.frame.x+l.frame.width+24)})
 }
 if(!parent||parent.stackLayout)throw Error('请在普通画框或页面上插入词云');
 made.frame.x=Math.round(x);made.frame.y=Math.round(y);
 var ctrl=doc.sketchObject.windowControllers().firstObject();
 var undo=doc.sketchObject.undoManager()||(ctrl&&ctrl.window()&&ctrl.window().undoManager());
 if(undo)undo.beginUndoGrouping();
 try{
  made.parent=parent;
  if(!made.parent||made.parent.id!==parent.id)throw Error('无法加入目标图层');
  made.style.fills=[];made.style.borders=[];
  store.setLayerSettingForKey(made,dataKey,data);
  if(target)made.index=index+1;
  doc.selectedLayers.layers=[made];
  if(undo)undo.setActionName(target?'更新词云':'生成词云');
  if(target)item.remove()
 }catch(e){
  if(made.parent)made.remove();
  try{doc.selectedLayers.layers=sel}catch(ignore){}
  throw e
 }finally{if(undo)undo.endUndoGrouping()}
 if(zoom){try{doc.centerOnLayer(made)}catch(ignore){}}
 return made
}


// The last expanded GBY panel owns the wide slot. No panel opens a peer.
var ownerKey='local.gby.sidebar.active.v1';
var peerKey='local.iconshelf.sketch.shelf2';
var isoKey='local.gby.sketch.projection25d.shelf';
var chartKey='local.gby.sketch.chart.shelf',splitKey='local.gby.sketch.splitshape.shelf',renameKey='local.gby.sketch.rename.shelf';
var lineKey='local.gby.sketch.line.shelf';
var railKey='local.pluginshelf.sketch.panel';
// All GBY panels occupy the same slot. Only the visible frame is limited by
// the current Sketch window. The rail and collapsed tabs never supply a width.
var gbyWidthKey='local.gby.sidebar.preferredWidth.v2';
var gbyPreferredWidth=248;
function gbyClampWidth(n){
 return Math.max(248,Math.min(1000,Math.round(n)))
}
function gbyStoreWidth(dict,width){
 dict.setObject_forKey(NSString.stringWithString(String(width)),gbyWidthKey);
 try{NSUserDefaults.standardUserDefaults().setInteger_forKey(width,gbyWidthKey)}catch(ignore){}
}
function gbyReadWidth(dict){
 var n=Number(dict.objectForKey(gbyWidthKey));
 if(!(n>=248&&n<=1000)){
  try{n=Number(NSUserDefaults.standardUserDefaults().integerForKey(gbyWidthKey))}catch(ignore){}
  if(!(n>=248&&n<=1000)){
   // Migrate once, before changing ownership, preferring the open panel.
   var active=String(dict.objectForKey(ownerKey));
   var view=gbySessions.indexOf(active)>=0?dict.objectForKey(active):null;
   n=view?Number(view.frame().size.width):0;
   if(!(n>=248)){
    try{n=Number(require('sketch/settings').settingForKey('gbyWidth.v1'))}catch(ignore){}
   }
   n=isFinite(n)&&n>0?gbyClampWidth(n):248;
   gbyStoreWidth(dict,n);
  }else{
   dict.setObject_forKey(NSString.stringWithString(String(n)),gbyWidthKey);
  }
 }
 gbyPreferredWidth=gbyClampWidth(n);
}
var gbySessions=["local.iconshelf.sketch.shelf2", "local.gby.sketch.projection25d.shelf", "local.gby.sketch.chart.shelf", "local.gby.sketch.splitshape.shelf", "local.gby.sketch.rename.shelf", "local.gby.sketch.line.shelf", "local.gby.sketch.cloud.shelf", "local.gby.sketch.bar.shelf", "local.gby.sketch.heat.shelf", "local.gby.sketch.thiings.shelf", "local.gby.sketch.chinalogo.shelf", "local.gby.sketch.jelly.shelf"];
function notifyPanels(dict){
  gbySessions.concat(railKey).forEach(function(key){
    if(key===sessionKey)return;
    var view=dict.objectForKey(key);
    if(view&&view.respondsToSelector('evaluateJavaScript:completionHandler:')){
      view.evaluateJavaScript_completionHandler('window.gbyLayoutSync && window.gbyLayoutSync()',null)
    }
  })
}
function setSlot(dict,expanded){
  if(expanded)gbyReadWidth(dict);
  if(expanded)dict.setObject_forKey(NSString.stringWithString(sessionKey),ownerKey);
  else if(String(dict.objectForKey(ownerKey))===sessionKey)dict.removeObjectForKey(ownerKey);
  notifyPanels(dict)
}
// Use the AppKit window and the visible split panes only. Never change a
// divider, Sketch's view constraints, or the size of a document view.
function activeHost(){
  var ctrl=NSDocumentController.sharedDocumentController();
  var doc=ctrl.currentDocument(),docs=ctrl.documents();
  if(!doc&&docs.count()===1)doc=docs.firstObject();
  if(!doc){
    var app=NSApplication.sharedApplication(),ordered=app.orderedWindows();
    for(var j=0;j<ordered.count();j++){
      var candidate=ordered.objectAtIndex(j);
      if(!candidate.isVisible()||!candidate.windowController())continue;
      var source=candidate.windowController().document();
      if(source&&docs.containsObject(source))return candidate;
    }
  }
  if(!doc)return null;
  var ctrls=doc.windowControllers();
  var main=NSApplication.sharedApplication().mainWindow(),visible=null;
  for(var i=0;i<ctrls.count();i++){
    var w=ctrls.objectAtIndex(i).window();
    if(w && w.isVisible()){
      if(main && w.windowNumber()===main.windowNumber())return w;
      if(!visible)visible=w;
    }
  }
  return visible;
}
// The same split can report [sidebar, canvas, inspector] or
// [sidebar, inspector, canvas]. Never infer geometry from subview indices.
function gbyCanvas(root){
  var bounds=root.bounds(),left=Number(bounds.origin.x),right=left+Number(bounds.size.width);
  function box(view){
    var f=view.convertRect_toView(view.bounds(),root);
    var x=Number(f.origin.x),width=Number(f.size.width);
    if(width<15 || x+width<=left || x>=right)return null;
    return {left:Math.max(left,x),right:Math.min(right,x+width)};
  }
  try{
    var host=root.window(),doc=host.windowController().document();
    var view=doc&&doc.contentDrawView();
    if(view&&view.window()&&view.window().isEqual(host)&&!view.isHidden()){
      var canvas=box(view);
      if(canvas)return canvas;
    }
  }catch(ignore){}
  // A document may still be attaching its drawing view during tab switches.
  var subs=root.subviews();
  for(var i=0;i<subs.count();i++){
    var split=subs.objectAtIndex(i);
    if(!split.isKindOfClass(NSSplitView.class())||!split.isVertical()||split.isHidden())continue;
    var items=split.subviews(),visible=[];
    for(var j=0;j<items.count();j++){
      var item=items.objectAtIndex(j);
      if(item.isHidden()||split.isSubviewCollapsed(item))continue;
      var rect=box(item);
      if(rect)visible.push(rect);
    }
    visible.sort(function(a,b){return a.left-b.left});
    if(visible.length===3)return visible[1];
    if(visible.length===2){
      var first=visible[0],last=visible[1];
      return first.right-first.left>last.right-last.left?first:last;
    }
    if(visible.length===1)return visible[0];
  }
  return {left:left,right:right-Math.min(262,(right-left)*.29)};
}

function shelfFrame(root,mini){
  var b=root.bounds(),canvas=gbyCanvas(root),edge=canvas.right,canvasLeft=canvas.left;
  var top=50,dock=NSThread.mainThread().threadDictionary(),rail=dock.objectForKey(railKey);
  var mounted=gbySessions.filter(function(k){return !!dock.objectForKey(k)});
  var room=Math.floor(edge-canvasLeft)-((rail||mounted.length>1)?44:0);
  if(mini){
    var active=String(dock.objectForKey(ownerKey));
    var other=mounted.indexOf(active)>=0?dock.objectForKey(active):null;
    if(other&&other.window()&&other.window().isEqual(root.window()))edge-=Math.max(248,Math.round(other.frame().size.width));
    var tabs=mounted.filter(function(k){return k!==active});
    top+=50*Math.max(0,tabs.indexOf(sessionKey));
    var handleY=b.origin.y+(root.isFlipped()?top:b.size.height-top-44);
    return NSMakeRect(Math.floor(edge-44),Math.round(handleY),44,44);
  }
  var width=gbyClampWidth(Math.min(gbyPreferredWidth,room));
  var y=b.origin.y+(root.isFlipped()?top:0);
  return NSMakeRect(Math.floor(edge-width),Math.round(y),width,Math.max(100,Math.floor(b.size.height-top)));
}
// Paint only the strip behind Sketch's own top controls. The two existing
// panes keep their positions, and the native toolbar stays above the strip.
function backdropHost(root,rect){
  var subs=root.subviews(),point=rect.origin.x+rect.size.width/2;
  var pane=null;
  for(var i=0;i<subs.count();i++){
    var split=subs.objectAtIndex(i);
    if(!split.isKindOfClass(NSSplitView.class())||!split.isVertical()||split.isHidden())continue;
    var sections=split.subviews();
    for(var j=0;j<sections.count();j++){
      var part=sections.objectAtIndex(j),frame=part.convertRect_toView(part.bounds(),root);
      if(!part.isHidden() && frame.origin.x<point && point<frame.origin.x+frame.size.width){pane=part;break}
    }
    break;
  }
  for(var depth=0;pane&&depth<6;depth++){
    var kids=pane.subviews(),base=null,sz=pane.bounds().size;
    for(var k=0;k<kids.count();k++){
      var child=kids.objectAtIndex(k);
      if(child.isHidden()||child.frame().size.width<sz.width*.94||child.frame().size.height<sz.height*.94)continue;
      if(base)return base;
      base=child;
    }
    pane=base;
  }
  return null;
}
// Ask the owning view to release its timers, native handles and layout slot.
// A second close, or closing a folded panel, must never toggle another tool.
function onClose(context){
  var view=NSThread.mainThread().threadDictionary().objectForKey(sessionKey);
  if(!view)return;
  view.evaluateJavaScript_completionHandler("window.webkit.messageHandlers.cloudView.postMessage(JSON.stringify({op:'close'}))",null);
}
function onRun(context){
  var dict=NSThread.mainThread().threadDictionary(),old=dict.objectForKey(sessionKey);
  if(old){old.evaluateJavaScript_completionHandler('window.toggleCloud && window.toggleCloud()',null);return}
  var hostWindow=activeHost();
  if(!hostWindow){ui.message('请先打开一个 Sketch 文档');return}
  gbyReadWidth(dict);
  var fiber=require('sketch/async').createFiber();
  var web,bridge,ctl,timer=null,dead=false,busy=false,lastKey=null,ready=false;
  var hostNum=null,prevBox='',mini=false,misses=0,nextPreview=0;
  var cap=null,capEdge=null,capKey='',night=false;
  function dropCap(){
    if(capEdge)capEdge.removeFromSuperview();
    if(cap)cap.removeFromSuperview();
    cap=null;capEdge=null;capKey='';
  }
  function paintStrip(back,frame,color){
    var box=NSBox.alloc().initWithFrame(frame);
    box.setTitlePosition(0);box.setBoxType(4);box.setBorderWidth(0);
    box.setCornerRadius(0);box.setTransparent(false);
    box.setFillColor(color);
    box.setAutoresizingMask(back.isFlipped()?33:9);
    back.addSubview(box);
    box.setFrame(frame);
    return box;
  }
  function updateCap(root,rect,token){
    if(mini){dropCap();return}
    var key=String(root.window().windowNumber())+':'+token+':'+String(night);
    if(cap&&capEdge&&capEdge.window()&&capKey===key&&cap.window()&&cap.window().isEqual(root.window()))return;
    try{
      var back=backdropHost(root,rect);
      if(back&&cap&&capEdge&&cap.superview()&&cap.superview().isEqual(back)&&capKey.split(':').pop()===String(night)){
        var bb=root.bounds(),yy=bb.origin.y+(root.isFlipped()?0:bb.size.height-50);
        cap.setFrame(back.convertRect_fromView(NSMakeRect(rect.origin.x,yy,rect.size.width,50),root));
        capEdge.setFrame(back.convertRect_fromView(NSMakeRect(rect.origin.x,yy,1,50),root));
        capKey=key;return
      }
      dropCap();
      if(!back)return;
      var b=root.bounds(),y=b.origin.y+(root.isFlipped()?0:b.size.height-50);
      var strip=NSMakeRect(rect.origin.x,y,rect.size.width,50);
      var mapped=back.convertRect_fromView(strip,root);
      var tone=night?NSColor.colorWithSRGBRed_green_blue_alpha(35/255,36/255,41/255,1):NSColor.whiteColor();
      cap=paintStrip(back,mapped,tone);
      // Continue the WebView's 1 pt --edge border under the toolbar.
      var line=night?NSColor.colorWithSRGBRed_green_blue_alpha(55/255,57/255,64/255,1):NSColor.colorWithSRGBRed_green_blue_alpha(237/255,237/255,237/255,1);
      capEdge=paintStrip(back,back.convertRect_fromView(NSMakeRect(strip.origin.x,strip.origin.y,1,strip.size.height),root),line);
      capKey=key;
    }catch(ignore){dropCap()}
  }

  function evalPanel(js){if(!dead&&web)web.evaluateJavaScript_completionHandler(js,null)}
  function clean(){
    if(dead)return;
    dead=true;dropCap();
    if(timer!==null){clearInterval(timer);timer=null}
    try{if(ctl)ctl.removeScriptMessageHandlerForName('cloudView')}catch(ignore){}
    if(web){web.stopLoading();web.removeFromSuperview()}
    if(dict.objectForKey(sessionKey)){
      dict.removeObjectForKey(sessionKey);setSlot(dict,false)
    }
  }
  function finish(){if(dead)return;clean();setTimeout(function(){fiber.cleanup()},20)}
  function update(force){
    if(dead||mini||!ready||busy)return;
    try{
      var selection=currentCloud(sk.getSelectedDocument()),key=selection?selection.key+'/'+selection.data.width+'x'+selection.data.height:'';
      if(!force&&key===lastKey)return;
      lastKey=key;
      var info=selection?{key:selection.key,data:selection.data}:null;
      evalPanel('window.cloudSelection('+JSON.stringify(info)+')')
    }catch(ignore){}
  }
  // The AppKit backing surface extends beyond the rounded HTML button.
  // Mask its two left corners (minX/minY and minX/maxY) only when folded.
  var clipped=false;
  function clipHandle(){
    if(mini===clipped)return;
    var layer=web.layer();
    if(!layer||!layer.respondsToSelector('setMaskedCorners:'))return;
    layer.setMaskedCorners(mini?5:15);
    layer.setCornerRadius(mini?11:0);
    layer.setMasksToBounds(mini);
    clipped=mini;
  }
  function gbyResize(data){
    if(mini||!web||!web.window()||String(dict.objectForKey(ownerKey))!==sessionKey)return;
    if(typeof data.width!=='number'||!isFinite(data.width))return;
    var requested=gbyClampWidth(data.width);
    if(requested!==gbyPreferredWidth){
      gbyPreferredWidth=requested;
      attach(web.window());
    }
    if(data.commit===true){
      gbyStoreWidth(dict,gbyPreferredWidth);
      notifyPanels(dict);
    }
  }
  function gbyTrackRail(rect,host){
    if(mini||String(dict.objectForKey(ownerKey))!==sessionKey)return;
    var rail=dict.objectForKey(railKey);
    if(!rail||!rail.superview()||!rail.superview().isEqual(host.contentView()))return;
    var f=rail.frame(),x=rect.origin.x-f.size.width;
    if(Number(f.origin.x)!==x)rail.setFrameOrigin(NSMakePoint(x,f.origin.y));
  }
  function attach(host){
    var folded=String(dict.objectForKey(ownerKey))!==sessionKey;
    if(mini!==folded){
      mini=folded;
      nextPreview=0;
      if(ready)evalPanel('window.syncCloud('+String(mini)+')');
    }
    var root=host.contentView(),rect=shelfFrame(root,mini);
    var token=String(NSStringFromRect(rect)),num=host.windowNumber();
    updateCap(root,rect,token);
    if(hostNum!==num || !web.superview() || !web.superview().isEqual(root)){
      web.removeFromSuperview();
      web.setAutoresizingMask(mini?(root.isFlipped()?33:9):17);
      web.setFrame(rect);
      root.addSubview(web);
      hostNum=num;
      prevBox=token;
    }else if(prevBox!==token || String(NSStringFromRect(web.frame()))!==token){
      web.setAutoresizingMask(mini?(root.isFlipped()?33:9):17);
      web.setFrame(rect);prevBox=token;
    }
    if(!mini)gbyTrackRail(rect,host);
    clipHandle();
  }

  function follow(){
    if(dead)return;
    try{
      var host=activeHost();
      if(!host){
        if(++misses>=5&&NSDocumentController.sharedDocumentController().documents().count()===0)finish();
        return;
      }
      attach(host);misses=0;
      if(!mini&&Date.now()>=nextPreview){
        nextPreview=Date.now()+480;
        update(false)
      }
    }catch(e){if(++misses>6)finish()}
  }
  function receive(body){
    if(dead||busy)return;
    var data=JSON.parse(String(body));
    if(data.op==='close'){finish();return}
    if(data.op==='ready'||data.op==='appearance'){
      night=!!data.night;
      if(data.op==='ready'){
        ready=true;
        var available=fonts.filter(function(f){return !!NSFont.fontWithName_size(f.id,100)});
        evalPanel('window.availableFonts('+JSON.stringify(available)+')')
      }
      if(web.window())attach(web.window());
      if(data.op==='ready'){evalPanel('window.syncCloud('+String(mini)+')');update(true)}
      return
    }
    if(data.op==='gbyWidth'){gbyResize(data);return}
    if(data.op==='syncDock'){follow();return}
    if(data.op==='shrink'){
      setSlot(dict,!data.value);
      follow();return
    }
    if(mini||String(dict.objectForKey(ownerKey))!==sessionKey)return;
    if(data.op==='preview'){
      try{
        var picture=cloudPreview(data.data);
        evalPanel('window.cloudImage('+JSON.stringify({seq:data.seq,url:picture.url,total:picture.total})+')')
      }catch(e){evalPanel('window.cloudImage('+JSON.stringify({seq:data.seq,error:String(e.message||'预览失败')})+')')}
      return
    }
    if(data.op!=='create')return;
    busy=true;
    try{
      var doc=sk.getSelectedDocument();
      placeCloud(doc,data.data,data.key);
      busy=false;update(true);
      evalPanel('window.completed(true,'+JSON.stringify(data.key?'已更新选中的词云':'已生成可编辑的词云')+')')
    }catch(e){
      busy=false;update(false);
      evalPanel('window.completed(false,'+JSON.stringify(String(e.message||'无法生成词云'))+')')
    }
  }
  try{
    var url=context.plugin.urlForResourceNamed('panel.html');
    if(!url)throw Error('找不到侧栏文件');
    var transferKey=sessionKey+'.widthUpgrade.v1';
    var retained=dict.objectForKey(transferKey);
    if(retained&&(!retained.isKindOfClass(WKWebView.class())||!retained.URL()||!retained.URL().isEqual(url)))retained=null;
    if(retained)night=String(retained.effectiveAppearance().name()).indexOf('Dark')!==-1;
    var conf=retained?retained.configuration():WKWebViewConfiguration.alloc().init();
    ctl=conf.userContentController();
    var ident='GBYCloudDock'+String(NSUUID.UUID().UUIDString()).split('-').join('');
    var factory=MOClassDescription.allocateDescriptionForClassWithName_superclass(ident,NSObject);
    factory.addInstanceMethodWithSelector_function('userContentController:didReceiveScriptMessage:',function(c,msg){
      if(!dead&&msg.frameInfo().isMainFrame())receive(msg.body())
    });
    factory.registerClass();
    bridge=NSClassFromString(ident).new();
    ctl.addScriptMessageHandler_name(bridge,'cloudView');
    web=retained||WKWebView.alloc().initWithFrame_configuration(shelfFrame(hostWindow.contentView(),false),conf);
    dict.setObject_forKey(web,sessionKey);setSlot(dict,true);
    fiber.onCleanup(function(){if(!dead)clean()});
    attach(hostWindow);timer=setInterval(follow,250);
    if(retained){
      dict.removeObjectForKey(transferKey);
      ready=true;
      var html=String(NSString.stringWithContentsOfURL_encoding_error(url,4,null));
      var addon=html.split('<!--GBY-WIDTH-START-->')[1].split('<!--GBY-WIDTH-END-->')[0];
      addon=addon.slice(addon.indexOf('>')+1,addon.lastIndexOf('<'));
      web.evaluateJavaScript_completionHandler(addon+'\nwindow.syncCloud(false);',null);
    }else web.loadFileURL_allowingReadAccessToURL(url,url.URLByDeletingLastPathComponent());
  }catch(e){clean();ui.alert('无法打开 GBY-Word Cloud',String(e));fiber.cleanup()}
}
