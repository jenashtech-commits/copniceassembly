(function(){
 let removerPromise;
 window.nicRemoveMemorialBackground=async function(file){
  if(!removerPromise){
   removerPromise=import('https://esm.sh/@imgly/background-removal@1.5.5').then(m=>m.removeBackground).catch(err=>{removerPromise=null;throw err;});
  }
  const removeBackground=await removerPromise;
  const result=await removeBackground(file,{model:'medium',output:{format:'image/png',quality:0.95}});
  if(!(result instanceof Blob)||!result.type.includes('png'))throw new Error('Background removal did not return a PNG image');
  return result;
 };
})();