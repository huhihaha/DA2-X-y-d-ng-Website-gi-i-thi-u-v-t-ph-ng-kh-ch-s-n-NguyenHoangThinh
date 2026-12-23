const staticSite=location.hostname.endsWith('.github.io')
async function startHotel(app){
 if(staticSite){
  for(const link of document.querySelectorAll('a[href="/"]'))link.href='./'
  const login=document.querySelector('a[href="/admin.html"]')
  if(login)login.href='./admin.html'
 }
 const preview=location.protocol==='file:' ||
   (['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&/^55\d\d$/.test(location.port))
 if(!preview){
  const script=document.createElement('script')
  script.src=(staticSite?'./':'/')+app+'.js'
  document.head.append(script)
  return
 }
 const host='http://127.0.0.1:3000'
 document.body.innerHTML='<section style="margin:12vh auto;padding:28px;max-width:520px;background:white;border-radius:12px"><h2>HoangThinh Hotel</h2><p id="connection">Đang kiểm tra máy chủ…</p><button id="retry" class="primary" style="display:none">Thử lại</button></section>'
 try{
  const res=await fetch(host+'/health',{signal:AbortSignal.timeout(3000)})
  if(res.ok&&await res.text()==='HoangThinh Hotel'){
   location.replace(host+(app==='admin'?'/admin':'/')+location.hash)
   return
  }
 }catch{}
 document.querySelector('#connection').textContent='Chưa kết nối được máy chủ. Nhấp đúp Mo-HoangThinh.cmd trong thư mục dự án, giữ cửa sổ đó mở rồi bấm Thử lại.'
 const retry=document.querySelector('#retry')
 retry.style.display='block'
 retry.onclick=()=>startHotel(app)
}
startHotel(document.currentScript.dataset.app)

function guestFields(){
 return `<label>Họ và tên<input required name="name" autocomplete="name" minlength="2" maxlength="90"></label>
 <label>Số điện thoại<input required name="phone" type="tel" autocomplete="tel" pattern="0[0-9]{9}" placeholder="10 chữ số, bắt đầu bằng 0"></label>
 <label>Email<input required type="email" name="email" autocomplete="email"></label>
 <label>CCCD<input required name="cccd" inputmode="numeric" autocomplete="off" maxlength="12" pattern="[0-9]{12}" placeholder="12 chữ số"></label>
 <label>Địa chỉ<input required name="address" autocomplete="street-address" minlength="3" maxlength="250" placeholder="Số nhà, đường, xã/phường, tỉnh/thành"></label>`
}
function paymentFields(total){
 const deposit=Math.round(total*0.3)
 return `<label>Cách đặt cọc<select name="method" required><option value="">Chọn phương thức</option><option>Tiền mặt</option><option value="QR">Chuyển khoản QR</option></select></label>
 <div class="bill">Cọc 30% <strong>${money(deposit)}</strong><br>Còn lại khi trả phòng · ${money(total-deposit)}
 <p>Nộp tiền tại quầy hoặc quét QR sau khi nhận mã đơn. Khách sạn chỉ xác nhận phòng khi đã nhận đủ cọc.</p></div>`
}
function paymentInfo(o){
 if(!o.method)return ''
 if(o.status==='Đã hủy')return '<p>Đơn đã hủy. Không chuyển tiền cho đơn này.</p>'
 if(o.status!=='Chờ duyệt')return '<p>Đã nhận cọc '+money(o.deposit)+' · '+o.method+(o.closed?' · Đã thanh toán':' · Còn lại '+money(o.total-o.deposit))+'</p>'
 return `<div class="bill"><b>Chờ nhận cọc 30% · ${money(o.deposit)}</b>
 ${o.method==='QR'?`<div style="width:min(100%,290px);aspect-ratio:1;overflow:hidden;margin:12px auto"><img src="/payment.png" alt="VietQR VietinBank" style="display:block;width:165.6%;max-width:none;transform:translate(-19.8%,-21.4%)"></div>
 <b>VietinBank · NGUYEN HOANG THINH</b><br>STK 103882784983<br>Nhập số tiền <b>${money(o.deposit)}</b> và nội dung <b>${o.code}</b>.<p>Nếu đã chuyển khoản, vui lòng chờ đối soát và không chuyển lại.</p>`:'<p>Nộp tiền mặt tại quầy lễ tân và cung cấp mã đơn '+o.code+'.</p>'}
 Còn lại khi trả phòng · ${money(o.total-o.deposit)}</div>`
}

function catalogRooms(){
 return [
  ['Deluxe King',1250000,5,2],
  ['Premier Suite',2250000,3,3],
  ['Garden Villa',3200000,2,4],
  ['Superior Double',950000,6,2],
  ['Family Suite',2650000,3,4]
 ].map(([title,price,stock,capacity],id)=>({
  id,title,price,capacity,left:stock,
  available:Array.from({length:stock},(_,i)=>'P'+(id+2)+String(i+1).padStart(2,'0'))
 }))
}
