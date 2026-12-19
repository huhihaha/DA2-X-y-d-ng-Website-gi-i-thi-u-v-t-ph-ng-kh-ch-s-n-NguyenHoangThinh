import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {existsSync,writeFileSync,readFileSync} from 'node:fs'

function reject(message,status=400){
 throw Object.assign(new Error(message),{status})
}
export function staff(db){
 db.exec('CREATE TABLE IF NOT EXISTS staff(username TEXT PRIMARY KEY,role TEXT,salt TEXT,hash TEXT,enabled INTEGER)')
 const sessions=new Map()
 const get=username=>db.prepare('SELECT * FROM staff WHERE username=?').get(username)
 function save(username,role,password,enabled){
  const old=get(username)
  const salt=password?randomBytes(16).toString('hex'):old.salt
  const hash=password?scryptSync(password,salt,64).toString('hex'):old.hash
  db.prepare('INSERT OR REPLACE INTO staff VALUES(?,?,?,?,?)').run(username,role,salt,hash,+enabled)
  for(const [token,s] of sessions)if(s.username===username)sessions.delete(token)
 }
 if(!db.prepare('SELECT 1 FROM staff').get()){
  for(const [username,role] of [['admin','manager'],['letan','desk']]){
   const file='data/'+username+'.txt'
   if(!existsSync(file))writeFileSync(file,randomBytes(10).toString('hex'))
   save(username,role,readFileSync(file,'utf8').trim()||reject('Thiếu mật khẩu '+username),true)
  }
 }
 return (path,x,req,res)=>{
  const token=req.headers.cookie?.match(/(?:^|; *)ht_session=([a-f0-9]+)/)?.[1]
  const cookie=(id,ttl)=>res.setHeader('Set-Cookie','ht_session='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+ttl)
  if(path==='/logout'){
   sessions.delete(token)
   cookie('',0)
   return {}
  }
  for(const [id,s] of sessions)if(s.until<Date.now())sessions.delete(id)
  let username=sessions.get(token)?.username
  if(path==='/login'){
   username=String(x.username).trim().toLowerCase()
   const user=get(username)
   if(!user?.enabled||typeof x.password!=='string'||!timingSafeEqual(scryptSync(x.password,user.salt,64),Buffer.from(user.hash,'hex')))
    reject('Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.',401)
   sessions.delete(token)
   const id=randomBytes(32).toString('hex')
   sessions.set(id,{username,until:Date.now()+28800000})
   cookie(id,28800)
  }
  if(!username)reject('Vui lòng đăng nhập lại.',401)
  const {role}=get(username)
  if(!['/login','/admin','/status','/password','/customer','/counter'].includes(path)&&role!=='manager')reject('Chỉ quản lý có quyền thực hiện thao tác này.',403)
  if(path==='/staff'||path==='/password'){
   const self=path==='/password'
   const target=self?username:String(x.username||'').trim().toLowerCase()
   const existing=get(target)
   if(!/^[a-z0-9_.-]{3,32}$/.test(target))reject('Tên đăng nhập gồm 3–32 ký tự không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.')
   if(!self){
    if(username===target)reject('Không thể sửa quyền của chính mình.')
    if(x.create&&existing)reject('Tên đăng nhập đã tồn tại.')
    if(!x.create&&!existing)reject('Không tìm thấy nhân viên.')
    if(!['desk','manager'].includes(x.role)||typeof x.enabled!=='boolean')reject('Thông tin quyền không hợp lệ.')
   }
   if(typeof x.password!=='string'||((self||!existing||x.password)&&x.password.trim().length<8))reject('Mật khẩu cần ít nhất 8 ký tự.')
   save(target,self?role:x.role,x.password,self||x.enabled)
   if(self){cookie('',0);return {}}
  }
  return {username,role,staff:role==='manager'?db.prepare('SELECT username,role,enabled FROM staff ORDER BY username').all():undefined}
 }
}

