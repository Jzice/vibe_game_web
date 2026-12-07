;const{nXL:a,Maf:T}=$Ss;
var O=`function sealWorldWorker(names,lane,realm){
var own=""+sealWorldWorker;
var owns=Object.prototype.hasOwnProperty;
var protoOf=Object.getPrototypeOf;
var define=Object.defineProperty;
var apply=Reflect.apply;
var construct=Reflect.construct;
var drop=Reflect.deleteProperty;
var spell=String;
var iterator=Symbol.iterator;
var none=[];
var fixed=function(value,open){
return{__proto__:null,value:value,writable:!!open,configurable:!!open,enumerable:false};
};
var HostLane=realm.BroadcastChannel;
var removed=[];
for(var i=0;i<names.length;i+=1){
var key=names[i].split(".");
var holder=key.length>1?realm[key[0]]:realm;
key=key[key.length-1];
if(holder==null)continue;
var found=false;
for(var owner=holder;owner!==null;owner=protoOf(owner)){
if(!apply(owns,owner,[key]))continue;
found=true;
if(!drop(owner,key)){
try{
define(owner,key,fixed(undefined));
}catch(held){}
}
}
if(found&&holder[key]===undefined)removed[removed.length]=names[i];
}
var laneNow=typeof lane==="function"?function(){
return"spawn.world-lane:"+lane()+":";
}:function(){
return lane;
};
laneNow();
var stood=false;
if(lane!=null&&typeof HostLane==="function"){
var Lane=function BroadcastChannel(name){
var word=spell(name);
var made=construct(HostLane,arguments.length?[spell(laneNow())+word]:none,new.target);
define(made,"name",{__proto__:null,value:word,writable:false,configurable:false,enumerable:true});
return made;
};
Lane.prototype=HostLane.prototype;
try{
define(HostLane.prototype,"constructor",fixed(Lane,true));
}catch(held){}
try{
define(realm,"BroadcastChannel",fixed(Lane));
stood=true;
}catch(held){}
}
var Host=realm.Worker;
if(typeof Host!=="function")return{__proto__:null,removed:removed,lane:stood};
var UrlClass=URL;
var objectUrl=URL.createObjectURL;
var hrefOf=Object.getOwnPropertyDescriptor(URL.prototype,"href").get;
var BlobClass=Blob;
var quote=JSON.stringify;
var place=realm.location;
var base=place?spell(place.href):undefined;
var callNow=function(){
return"("+own+")("+quote(names)+", "+quote(laneNow())+", self);\\n";
};
var sealModule=null;
var sealCall=null;
var addressOf=function(text){
var given=false;
var next=function(){
if(given)return{__proto__:null,done:true,value:undefined};
given=true;
return{__proto__:null,done:false,value:text};
};
var parts=[text];
define(parts,iterator,fixed(function(){
return{__proto__:null,next:next};
}));
var blob=new BlobClass(parts,{__proto__:null,type:"text/javascript",endings:"transparent"});
return spell(apply(objectUrl,UrlClass,[blob]));
};
var admit=function(url,options){
var href=spell(url);
try{
href=spell(apply(hrefOf,new UrlClass(href,base),none));
}catch(unparsed){}
var module=!!options&&options.type==="module";
var born={__proto__:null,type:module?"module":"classic"};
if(options&&options.name!==undefined)born.name=spell(options.name);
if(options&&options.credentials!==undefined)born.credentials=spell(options.credentials);
var call=callNow();
if(!module)return[addressOf(call+"importScripts("+quote(href)+");\\n"),born];
if(sealCall!==call)sealModule=addressOf(sealCall=call);
return[addressOf("import "+quote(sealModule)+";\\nimport "+quote(href)+";\\n"),born];
};
var Born=function Worker(url,options){
return construct(Host,admit(url,options),new.target||Born);
};
Born.prototype=Host.prototype;
try{
define(Host.prototype,"constructor",fixed(Born,true));
}catch(held){}
define(realm,"Worker",fixed(Born));
return{__proto__:null,removed:removed,lane:stood};
}`;var j=function(i,s,c){return a(`return ${O}`)()(s,c,i)};var N=Symbol.for("spawn.realmGlobal"),o=function(){let i=Reflect.get(globalThis,N);return T(i)?i:globalThis},f=function(i,s,c){Object.defineProperty(i,s,{value:c,writable:!1,configurable:!1,enumerable:!1})},p=Symbol.for("spawn.realmSealReport"),u=function(i){return Reflect.get(i,p)??null},F=u(o()),v=()=>F,B=(i)=>F??=u(i),C=function(i,s){return f(s,p,i),F=i};;
Object.assign($Ss,{A5t:o,DmT:j,J_w:N,N5$:C,jrE:v,kbz:f,rYR:B});

;import{S as $Ss}from"./8470e5fcd747a5a5.mjs";export{B as rYR,C as N5$,N as J_w,f as kbz,j as DmT,o as A5t,v as jrE};
