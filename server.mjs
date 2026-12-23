import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync, readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
mkdirSync('data',{recursive:true})
import {staff} from './staff.mjs'
const db=new DatabaseSync('data/hotel.db')
db.exec(`CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY,title TEXT,price INTEGER,stock INTEGER,capacity INTEGER);
CREATE TABLE IF NOT EXISTS bookings(code TEXT PRIMARY KEY,id INTEGER,arrive TEXT,depart TEXT,guests INTEGER,name TEXT,phone TEXT,email TEXT,note TEXT,total INTEGER,status TEXT)`)
;[['Deluxe King',1250000,5,2],['Premier Suite',2250000,3,3],['Garden Villa',3200000,2,4],['Superior Double',950000,6,2],['Family Suite',2650000,3,4]].forEach((row,i)=>db.prepare('INSERT OR IGNORE INTO rooms VALUES(?,?,?,?,?)').run(i,...row))
const rooms=()=>db.prepare('SELECT * FROM rooms ORDER BY id').all()
const today=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10)
const valid=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
function check(ok,msg='Dữ liệu không hợp lệ'){if(!ok)throw new Error(msg)}
function units(id,stock){
 return Array.from({length:stock},(_,i)=>'P'+(id+2)+String(i+1).padStart(2,'0'))
}
const active="status IN ('Chờ duyệt','Đã xác nhận','Đang ở')"
function free(r,a,b){
 const busy=new Set(db.prepare(`SELECT unit FROM bookings WHERE id=? AND ${active} AND arrive<? AND (depart>? OR (status='Đang ở' AND depart<? AND ?=?))`).all(r.id,b,a,today(),a,today()).map(o=>o.unit))
 return units(r.id,r.stock).filter(u=>!busy.has(u))
}
if(!db.prepare('PRAGMA table_info(bookings)').all().some(c=>c.name==='unit')){
 db.exec('BEGIN IMMEDIATE')
 for(const column of ['unit TEXT','cccd TEXT','address TEXT','method TEXT','deposit INTEGER DEFAULT 0','received TEXT','clerk TEXT','closed TEXT','cashier TEXT']){
  db.exec('ALTER TABLE bookings ADD COLUMN '+column)
 }
 for(const o of db.prepare(`SELECT * FROM bookings WHERE ${active} ORDER BY arrive`).all()){
  const unit=free(rooms()[o.id],o.arrive,o.depart)[0]
  check(unit,'Thiếu phòng cho đơn cũ')
  db.prepare('UPDATE bookings SET unit=? WHERE code=?').run(unit,o.code)
 }
 db.exec('COMMIT')
}
db.exec('CREATE TABLE IF NOT EXISTS customers(key TEXT PRIMARY KEY,name TEXT,phone TEXT,email TEXT,address TEXT,cccd TEXT)')
function validateGuest({name,phone,email,address,cccd}){
 check([name,phone,email,address,cccd].every(v=>typeof v==='string'&&v.length<=500)&&name.trim().length>=2&&address.trim().length>=3&&/^0\d{9}$/.test(phone)&&/^\d{12}$/.test(cccd)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Kiểm tra họ tên, địa chỉ, CCCD 12 số, điện thoại và email.')
}
function availability(a,b){
 check(valid(a)&&valid(b)&&a>=today()&&b>a,'Vui lòng kiểm tra ngày nhận và trả phòng.')
 return rooms().map(r=>{
  const available=free(r,a,b)
  return {...r,left:available.length,available}
 })
}
const authorize=staff(db)
function api(path,x,req,res){
 const {id,arrive:a,depart:b,guests,name,phone,email,note,code,status,price,stock}=x
 if(path==='/rooms')return availability(a,b)
 const auth=path==='/book'||path==='/lookup'?null:authorize(path,x,req,res)
 if(path==='/book'||path==='/counter'){
  const {address,cccd,method,unit}=x
  validateGuest(x)
  check(['QR','Tiền mặt'].includes(method),'Chọn cách đặt cọc.')
  const r=availability(a,b).find(r=>r.id===id)
  check(r?.left>0,'Hạng phòng đã hết. Vui lòng tìm lại.')
  check(price===r.price,'Giá đã thay đổi. Hãy đóng cửa sổ và tìm phòng lại.')
  check(Number.isInteger(guests)&&guests>=1&&guests<=r.capacity,'Số khách vượt sức chứa.')
  check(typeof note==='string'&&note.length<=500)
  check(r.available.includes(unit),'Phòng này đã được đặt. Hãy chọn lại phòng.')
  const ref='HT'+randomBytes(5).toString('hex').toUpperCase()
  const total=r.price*((Date.parse(b)-Date.parse(a))/86400000)
  const deposit=Math.round(total*0.3)
  check(deposit>0,'Giá phòng quá thấp để đặt cọc.')
  db.prepare('INSERT INTO bookings(code,id,arrive,depart,guests,name,phone,email,note,total,status,unit,address,cccd,method,deposit,clerk) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(ref,id,a,b,guests,name,phone,email,note,total,'Chờ duyệt',unit,address.trim(),cccd,method,deposit,auth?.username||null)
  return {code:ref,unit,method,deposit,total,status:'Chờ duyệt'}
 }
 if(path==='/lookup'){
  const row=db.prepare('SELECT * FROM bookings WHERE code=? AND phone=?').get(code,phone)
  check(row,'Không tìm thấy đơn. Kiểm tra mã và số điện thoại.')
  const {cccd,address,clerk,received,cashier,...visible}=row
  return visible
 }
 if(!auth.username)return auth
 if(path==='/customer'){
  validateGuest(x)
  const original=db.prepare('SELECT cccd FROM bookings WHERE code=?').get(code)
  check(original)
  const key=original.cccd||code
  db.prepare('INSERT OR REPLACE INTO customers VALUES(?,?,?,?,?,?)').run(key,name,phone,email,x.address,x.cccd)
 }else if(path==='/status'){
  const row=db.prepare('SELECT * FROM bookings WHERE code=?').get(code)
  check(row&&({'Chờ duyệt':['Đã xác nhận','Đã hủy'],'Đã xác nhận':['Đang ở','Đã hủy'],'Đang ở':['Đã trả phòng']})[row.status]?.includes(status),'Trạng thái đơn đã thay đổi.')
  check(status!=='Đang ở'||(row.arrive<=today()&&row.depart>today()),'Chỉ nhận phòng trong thời gian lưu trú.')
  check(status!=='Đã xác nhận'||row.depart>today(),'Đơn đã quá hạn.')
  if(status==='Đã xác nhận'&&row.deposit){
   check(x.paid===row.deposit,'Cần xác nhận đã thu đủ cọc.')
   db.prepare('UPDATE bookings SET received=? WHERE code=?').run(auth.username,code)
  }
  if(status==='Đang ở')check(!db.prepare("SELECT 1 FROM bookings WHERE unit=? AND status='Đang ở'").get(row.unit),'Phòng chưa được trả.')
  if(status==='Đã trả phòng'){
   check(x.balance===row.total-row.deposit,'Vui lòng xác nhận số tiền còn lại.')
   db.prepare('UPDATE bookings SET closed=?,cashier=? WHERE code=?').run(today(),auth.username,code)
  }
  db.prepare('UPDATE bookings SET status=? WHERE code=?').run(status,code)
 }else if(path==='/edit'){
  check(Number.isInteger(price)&&price>0&&price<=1e9&&Number.isInteger(stock)&&stock>=0&&stock<=999)
  const keep=units(id,stock)
  check(db.prepare(`SELECT unit FROM bookings WHERE id=? AND ${active} AND (depart>? OR status='Đang ở')`).all(id,today()).every(o=>keep.includes(o.unit)),'Không thể bỏ mã phòng đã có khách đặt.')
  db.prepare('UPDATE rooms SET stock=?,price=? WHERE id=?').run(stock,price,id)
 }else check(['/admin','/login','/staff'].includes(path))
 return {...auth,customers:db.prepare('SELECT * FROM customers').all(),today:today(),rooms:rooms(),orders:db.prepare('SELECT * FROM bookings ORDER BY rowid DESC').all()}
}
const port=Number(process.env.PORT||3000)
export const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
  const path=req.url.split('?')[0]
  if(req.method==='GET'&&path==='/health'){
   res.setHeader('Access-Control-Allow-Origin','*')
   res.setHeader('Content-Type','text/plain')
   return res.end('HoangThinh Hotel')
  }
  if(req.method==='POST'){
   check(req.headers['content-type']==='application/json')
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;check(body.length<10000)}
   res.setHeader('Content-Type','application/json')
   return res.end(JSON.stringify(api(path,JSON.parse(body),req,res)))
  }
  const file=path==='/'?'index.html':['/admin','/admin/'].includes(path)?'admin.html':path==='/admin/stay.js'?'stay.js':path==='/admin/admin.css'?'admin.css':path.slice(1)
  if(!/^(payment\.png|stay\.js|index\.html|admin\.(html|js|css)|style\.css|app\.js|[0-9]{1,2}\.jpg)$/.test(file)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',({html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png',jpg:'image/jpeg'})[file.split('.')[1]])
  res.end(readFileSync('public/'+file))
 }catch(e){res.statusCode=e.status||400;res.end(JSON.stringify({error:e.constructor===Error&&!e.code?e.message:'Không xử lý được yêu cầu.'}))}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+' | Mật khẩu quản lý trong data/admin.txt'))

