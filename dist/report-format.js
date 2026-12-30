(function(root){
 'use strict';
 function percentCeil(value){
  if(value===null||value===undefined||!Number.isFinite(value))return '—';
  const percent=value*100;
  return Math.ceil(percent-Number.EPSILON*Math.max(1,Math.abs(percent))*4)+'%';
 }
 const api={percentCeil};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 root.ReportFormat=api;
})(globalThis);
