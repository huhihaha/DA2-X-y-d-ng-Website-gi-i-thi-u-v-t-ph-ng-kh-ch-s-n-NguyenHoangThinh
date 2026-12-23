import {spawn} from 'node:child_process'

const url='http://127.0.0.1:3000'
function openHome(){
  console.log(url+' | '+url+'/admin')
  if(process.env.HT_NO_BROWSER==='1')return
  spawn('explorer.exe',[url],{stdio:'ignore'}).on('error',()=>console.log('Mở '+url+' trong trình duyệt.')).unref()
}
const response=await fetch(url+'/health',{signal:AbortSignal.timeout(2000)}).catch(()=>null)
if(response){
  if((await response.text())!=='HoangThinh Hotel'){
    console.error('Cổng 3000 đang được ứng dụng khác sử dụng.')
    process.exitCode=1
  }else openHome()
}else{
  const {server}=await import('./server.mjs')
  if(server.listening)openHome()
  else server.once('listening',openHome)
}
