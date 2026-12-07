;
function t(){let i=globalThis.location?.origin;return i!==void 0&&/^https?:\/\//.test(i)?i:null}var n={name:null,lockDoor:null},l=function(i){n={name:typeof i.pageName==="string"?i.pageName:n.name,lockDoor:typeof i.lockDoor==="string"&&i.lockDoor!==""?i.lockDoor:null}},u=()=>n.lockDoor,b=()=>n.name??=globalThis[Symbol.for("spawn.page-lock-scope")]??=globalThis.crypto.getRandomValues(new Uint32Array(4)).join("-");;
Object.assign($Ss,{Q9_:u,Qaf:b,hU2:l,kHH:t});

;import{S as $Ss}from"./8470e5fcd747a5a5.mjs";export{b as Qaf,l as hU2,t as kHH,u as Q9_};
