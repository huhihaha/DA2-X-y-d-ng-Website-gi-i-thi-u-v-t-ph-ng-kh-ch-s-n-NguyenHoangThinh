const $=s=>document.querySelector(s)
const icons={
 order:'M7 5H4v16h16V5h-3 M8 3h8v4H8z M8 12h8M8 16h6',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',arrow:'M2 12h20m-7-7 7 7-7 7',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 date:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2 M7 3v4m10-4v4M3 10h18 M7 14h1m3 0h1m3 0h1m-9 3h1m3 0h1',
 people:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 4a4 4 0 0 1 0 8m2 2q4 1 4 6'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon))
$('#menu').onclick=()=>$('nav').classList.toggle('open')
$('nav').onclick=()=>$('nav').classList.remove('open')
let slide=0
function showSlide(n){
 slide=(n+3)%3
 $('#scene').src=[0,1,9][slide]+'.jpg'
 $('#scene').alt=['Hồ bơi lúc chạng vạng','Toàn cảnh khu nghỉ dưỡng ven biển','Khu nghỉ dưỡng về đêm'][slide]
 $('#dots').innerHTML=[0,1,2].map(i=>`<button aria-label="Ảnh ${i+1}" class="${i===slide?'on':''}" onclick="showSlide(${i})"></button>`).join('')
}
$('.prev').onclick=()=>showSlide(slide-1)
$('.next').onclick=()=>showSlide(slide+1)
showSlide(0)
const money=n=>n.toLocaleString('vi-VN')+' ₫'
const fmt=d=>d.split('-').reverse().join('/')
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const modal=$('dialog'),content=$('#content'),error=$('#error')
function openBox(html,wide=false){
 error.textContent=''
 modal.classList.toggle('wide',wide)
 content.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
$('#close').onclick=()=>modal.close()
modal.onclose=()=>{content.innerHTML=''}
async function api(path,data){
 const res=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const result=await res.json().catch(()=>null)
 if(!result||typeof result!=='object')throw Error('Máy chủ không trả về dữ liệu hợp lệ. Hãy mở http://127.0.0.1:3000 sau khi chạy node server.mjs.')
 if(!res.ok)throw Error(result.error)
 return result
}
function submit(form,fn){
 form.onsubmit=async e=>{
  e.preventDefault()
  const btn=form.querySelector('button')
  btn.disabled=true
  error.textContent=''
  try{await fn(Object.fromEntries(new FormData(form)))}
  catch(err){error.textContent=err.message;error.scrollIntoView({block:'nearest'})}
  finally{btn.disabled=false}
 }
}
const a=$('#arrive'),b=$('#depart'),g=$('#guests')
const iso=t=>new Date(t).toISOString().slice(0,10)
const day=86400000
a.value=a.min=iso(Date.now()+7*3600000)
const stay=()=>({arrive:a.value,depart:b.value,guests:+g.value})
let rooms=[],mode='featured',request=0
function update(){
 if(!a.value)a.value=a.min
 b.min=iso(Date.parse(a.value)+day)
 if(b.value<b.min)b.value=b.min
 $('#start').textContent=fmt(a.value)
 $('#end').textContent=fmt(b.value)
 $('#count').textContent=g.value+' khách'
 loadRooms()
}
for(const input of [a,b,g])input.onchange=update
for(const input of [a,b])input.onclick=()=>input.showPicker?.()
const details=[
 [6,36,'1 giường King','Tông gỗ trầm, giường cỡ lớn và ánh đèn dịu nhẹ tạo một góc nghỉ ngơi riêng tư cho hai người.'],
 [7,65,'King và sofa giường','Không gian mở với khu tiếp khách riêng, bồn tắm và cửa kính lớn đón ánh sáng tự nhiên.'],
 [3,90,'2 giường đôi','Biệt thự hướng vườn với hai phòng ngủ và hiên riêng, phù hợp cho kỳ nghỉ gia đình.'],
 [5,30,'1 giường đôi','Căn phòng ấm cúng với ban công, góc làm việc và ghế đọc sách cạnh cửa sổ.'],
 [4,72,'2 giường đôi','Phòng rộng dành cho gia đình, có khu vực sinh hoạt chung và bàn ăn nhỏ.']
]
function spec(r){return details[r.id][1]+' m² · '+r.capacity+' khách · '+details[r.id][2]}
async function loadRooms(){
 const token=++request
 const cards=$('#cards')
 try{
  const data=await api('rooms',stay())
  if(token!==request)return
  rooms=data
  const list=mode==='featured'?rooms.slice(0,3):mode==='all'?rooms:rooms.filter(r=>r.left&&r.capacity>=+g.value)
  $('#heading').textContent=mode==='search'?'Phòng trống':'Phòng & Suite'
  $('#more').innerHTML=(mode==='all'?'Thu gọn':'Xem tất cả phòng')+' <i>'+icon('arrow')+'</i>'
  cards.innerHTML=list.map(r=>`<button class="card" onclick="detail(${r.id})"><img src="${details[r.id][0]}.jpg" alt="${r.title}"><span class="info"><span class="title">${r.title}</span><span class="spec">${spec(r)}</span><span class="row"><span class="price">${r.left?money(r.price)+' / đêm':'Hết phòng'}</span>${icon('arrow')}</span></span></button>`).join('')||'<p>Không có phòng phù hợp. Vui lòng đổi ngày hoặc số khách.</p>'
 }catch(err){if(token===request)cards.textContent=err.message}
}
update()
$('#search').onsubmit=async e=>{e.preventDefault();mode='search';await loadRooms();$('#rooms').scrollIntoView({behavior:'smooth'})}
$('#more').onclick=()=>{mode=mode==='all'?'featured':'all';loadRooms()}
function detail(id){
 const r=rooms[id],d=details[id]
 const available=r.left&&r.capacity>=+g.value
 openBox(`<img class="hero" src="${d[0]}.jpg" alt="${r.title}"><h2>${r.title}</h2><b>${spec(r)}</b><p>${d[3]}</p><p>Wi-Fi miễn phí · Điều hòa · Minibar · Bữa sáng · Hồ bơi</p><div class="price">${money(r.price)} / đêm</div><p>${fmt(a.value)} – ${fmt(b.value)} · ${g.value} khách</p><button class="primary" id="reserve">${available?'Đặt phòng ngay':r.left?'Vượt sức chứa · Đổi số khách':'Hết phòng · Đổi ngày'}</button>`)
 $('#reserve').onclick=()=>{
  if(!available){modal.close();$('#search').scrollIntoView({block:'center'});return}
  const dates=stay(),nights=(Date.parse(b.value)-Date.parse(a.value))/day
  openBox(`<div class="tag">Đặt phòng</div><h2>${r.title}</h2>${fmt(a.value)} – ${fmt(b.value)} · ${nights} đêm · ${g.value} khách<p class="price">Tổng cộng · ${money(r.price*nights)}</p>
  <form><label>Chọn phòng · còn ${r.left} phòng trống<select name="unit" required>${r.available.map(u=>'<option>'+u+'</option>').join('')}</select></label>
  ${guestFields()}
  <label>Yêu cầu đặc biệt (tùy chọn)<textarea name="note" maxlength="500"></textarea></label>
  ${paymentFields(r.price*nights)}<button class="primary">Gửi yêu cầu đặt phòng</button></form>`)
  submit($('#content form'),async values=>{
   const result=await api('book',{id,price:r.price,...dates,...values})
   openBox(`<h2>Đã gửi yêu cầu</h2><h3 class="price">${result.code} · ${result.unit}</h3>${paymentInfo(result)}<p>${r.title} · ${fmt(dates.arrive)} – ${fmt(dates.depart)}</p><p>Đơn đang chờ khách sạn xác nhận. Hãy lưu mã trên và dùng cùng số điện thoại để tra cứu.</p><button class="primary" onclick="modal.close()">Hoàn tất</button>`)
   loadRooms()
  })
 }
}
const phoneField='<label>Số điện thoại<input required type="tel" name="phone" autocomplete="tel" pattern="0[0-9]{9}" placeholder="10 chữ số, bắt đầu bằng 0"></label>'
function summary(o){
 return `<b>${o.code} · ${o.unit||""} · ${o.status}</b>${paymentInfo(o)}<p>${rooms[o.id].title} · ${fmt(o.arrive)} – ${fmt(o.depart)} · ${o.guests} khách · ${money(o.total)}<br>${escapeText(o.name)} · ${o.phone} · ${escapeText(o.email)}<br>${escapeText(o.note)}</p>`
}
$('#lookup').onclick=()=>{
 openBox(`<h2>Tra cứu đặt phòng</h2><form><label>Mã đặt phòng<input name="code" required></label>${phoneField}<button class="primary">Tra cứu</button></form>`)
 submit($('#content form'),async x=>{
  const row=await api('lookup',{...x,code:x.code.trim().toUpperCase()})
  openBox('<h2>Thông tin đặt phòng</h2>'+summary(row))
 })
}
