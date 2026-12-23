const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const money = (n) => n.toLocaleString("vi-VN") + " ₫";
const date = (d) => d.split("-").reverse().join("/");
const roles = { manager: "Quản lý", desk: "Lễ tân" };
const actions = {
  "Chờ duyệt": [
    ["Thu cọc và xác nhận", "Đã xác nhận"],
    ["Hủy đơn", "Đã hủy"],
  ],
  "Đã xác nhận": [
    ["Nhận phòng", "Đang ở"],
    ["Hủy đơn", "Đã hủy"],
  ],
  "Đang ở": [["Trả phòng", "Đã trả phòng"]],
};
let data,
  tab = "home",
  filter = "",
  query = "",
  timer;
const view = $("#view");
function notify(text) {
  clearTimeout(timer);
  $("#message").textContent = text;
  $("#message").hidden = !text;
  timer = setTimeout(() => ($("#message").hidden = true), 4200);
}
function signOut() {
  data = null;
  view.innerHTML = "";
  $("#dashboard").hidden = true;
  $("#login").hidden = false;
  $("#signin").reset();
  $("#account").textContent = "";
  tab = "home";
  filter = query = "";
}
async function run(path, body = {}, silent = false) {
  try {
    const response = await fetch("/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => null);
    if (!result || typeof result !== "object") {
      if (response.status === 401) signOut();
      throw Error(
        "Máy chủ không trả về dữ liệu hợp lệ. Hãy mở http://127.0.0.1:3000/admin sau khi chạy node server.mjs.",
      );
    }
    if (!response.ok) {
      if (response.status === 401 && path !== "login") signOut();
      if (silent && response.status === 401) return;
      throw Error(result.error);
    }
    notify("");
    if (path === "logout" || path === "password") {
      signOut();
      if (path === "password")
        notify("Đã đổi mật khẩu. Vui lòng đăng nhập lại.");
      return;
    }
    if(path==='counter'){
      tab='orders';filter=query=''
      await run('admin')
      if(data){
        view.insertAdjacentHTML('afterbegin','<section class="panel"><h2>Đã tạo đơn '+result.code+' · '+result.unit+'</h2>'+paymentInfo(result)+'</section>')
        window.scrollTo(0,0)
      }
      return
    }
    data = result;
    $("#signin").reset();
    $("#login").hidden = true;
    $("#dashboard").hidden = false;
    $("#account").textContent = data.username + " · " + roles[data.role];
    $("#date").textContent = "HoangThinh Hotel · " + date(data.today);
    for (const key of ["rooms", "staff"])
      $("[data-tab=" + key + "]").hidden = data.role !== "manager";
    render();
    if (["staff", "edit", "status","customer"].includes(path)) notify("Đã lưu thay đổi.");
  } catch (err) {
    notify(err.message);
  }
}
function bind(form, fn) {
  form.onsubmit = (e) => {
    e.preventDefault();
    fn(Object.fromEntries(new FormData(form)));
  };
}
if (staticSite) {
  $("#signin p").textContent = "Đăng nhập cần máy chủ khách sạn. GitHub Pages không kết nối cơ sở dữ liệu trên máy của bạn.";
  $("#signin").onsubmit = e => e.preventDefault();
  for (const field of document.querySelectorAll("#signin input, #signin button")) field.disabled = true;
} else {
  bind($("#signin"), (x) => run("login", x));
}
$("#logout").onclick = () => run("logout");
$("#refresh").onclick = () => run("admin");
function go(key, value = "") {
  tab = key;
  filter = value;
  query = "";
  render();
}
document
  .querySelectorAll("[data-tab]")
  .forEach((b) => (b.onclick = () => go(b.dataset.tab)));
function render() {
  const { orders, rooms, staff, role, today } = data;
  const manager = role === "manager";
  const current = $("[data-tab=" + tab + "]");
  $("header h1").textContent = current.textContent;
  document
    .querySelectorAll("[data-tab]")
    .forEach((b) => b.classList.toggle("active", b === current));
  if (tab === "home") {
    const stats = ["Chờ duyệt", "Đã xác nhận", "Đang ở"].map((s) => [
      s,
      orders.filter((o) => o.status === s).length,
      s,
    ]);
    if (manager)
      stats.push([
        "Doanh thu tích lũy",
        money(
          orders.reduce(
            (n, o) => n + (o.status === "Đã trả phòng" ? o.total : 0),
            0,
          ),
        ),
        "Đã trả phòng",
      ]);
    view.innerHTML =
      '<div class="stats">' +
      stats
        .map(
          ([label, n, s]) =>
            `<button data-filter="${s}">${label}<strong>${n}</strong></button>`,
        )
        .join("") +
      "</div>" +
      '<section class="panel"><div class="line"><h2>Đơn đặt gần đây</h2><button class="secondary" id="all">Xem tất cả →</button></div><div id="list"></div></section>' +
      '<section class="panel"><h2>Lịch hôm nay</h2>' +
      ["Nhận phòng", "Trả phòng"]
        .map((s, i) => {
          const rows = orders.filter((o) =>
            i
              ? o.depart === today && o.status === "Đang ở"
              : o.arrive === today && o.status === "Đã xác nhận",
          );
          return (
            '<div class="record"><b>' +
            s +
            " (" +
            rows.length +
            ")</b>" +
            rows
              .map((o) => esc(o.name) + " · " + rooms[o.id].title)
              .join(", ") +
            "</div>"
          );
        })
        .join("") +
      "</section>";
    $("#all").onclick = () => go("orders");
    document
      .querySelectorAll("[data-filter]")
      .forEach((b) => (b.onclick = () => go("orders", b.dataset.filter)));
    list(orders.slice(0, 5));
  }
  if(tab==='counter')counter()
  if(tab==='customers')customers()
  if(tab==='invoices')invoices()
  if (tab === "orders") {
    view.innerHTML = `<section class="panel"><div class="tools"><input type="search" placeholder="Tên, điện thoại, mã đơn" aria-label="Tìm đơn"><select aria-label="Trạng thái"><option value="">Tất cả trạng thái</option>${[...Object.keys(actions), "Đã trả phòng", "Đã hủy"].map((s) => "<option>" + s + "</option>").join("")}</select></div><div id="list"></div></section>`;
    const search = $(".tools input"),
      select = $(".tools select");
    search.value = query;
    select.value = filter;
    function apply() {
      query = search.value;
      filter = select.value;
      list(
        orders.filter(
          (o) =>
            (!filter || o.status === filter) &&
            [o.name, o.phone, o.code,o.unit]
              .join(" ")
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        ),
      );
    }
    search.oninput = select.onchange = apply;
    apply();
  }
  if (tab === "rooms" && manager) {
    view.innerHTML =
      '<section class="panel"><h2>Giá và số lượng phòng</h2><p>Giá mới áp dụng cho các đơn đặt sau khi lưu.</p>' +
      rooms
        .map(
          (r) =>
            `<form class="record"><b>${r.title}</b><label>Giá mỗi đêm (₫)<input name="price" type="number" min="1" required value="${r.price}"></label><label>Tổng số phòng<input name="stock" type="number" min="0" required value="${r.stock}"></label><button>Lưu</button></form>`,
        )
        .join("") +
      "</section>";
    view
      .querySelectorAll("form")
      .forEach((f, i) =>
        bind(f, (x) =>
          run("edit", { id: rooms[i].id, price: +x.price, stock: +x.stock }),
        ),
      );
  }
  if (tab === "staff" && manager) {
    function fields(u) {
      return `<form class="record">${u ? "<b>" + esc(u.username) + "</b>" : '<label>Tên đăng nhập<input name="username" required minlength="3"></label>'}
   <label>Quyền<select name="role"><option value="desk">Lễ tân</option><option value="manager" ${u?.role === "manager" ? "selected" : ""}>Quản lý</option></select></label>
   ${u ? '<label>Trạng thái<select name="state"><option value="on">Hoạt động</option><option value="off" ' + (!u.enabled ? "selected" : "") + ">Khóa</option></select></label>" : ""}
   <label>${u ? "Đặt lại mật khẩu" : "Mật khẩu"}<input name="password" type="password" autocomplete="new-password" minlength="8" ${u ? 'placeholder="Để trống nếu giữ"' : 'required placeholder="Ít nhất 8 ký tự"'}></label><button>${u ? "Lưu" : "Thêm nhân viên"}</button></form>`;
    }
    const others = staff.filter((u) => u.username !== data.username);
    view.innerHTML =
      '<section class="panel"><h2>Tạo tài khoản</h2>' +
      fields() +
      '</section><section class="panel"><h2>Danh sách nhân viên</h2><p>' +
      esc(data.username) +
      " · Quản lý (bạn)</p>" +
      others.map(fields).join("") +
      "</section>";
    view.querySelectorAll("form").forEach((f, i) =>
      bind(f, (x) =>
        run("staff", {
          create: i === 0,
          username: i ? others[i - 1].username : x.username,
          role: x.role,
          password: x.password,
          enabled: x.state !== "off",
        }),
      ),
    );
  }
  if (tab === "password") {
    view.innerHTML =
      '<form class="panel single"><label>Mật khẩu mới<input name="password" type="password" required autocomplete="new-password" minlength="8" placeholder="Ít nhất 8 ký tự"></label><label>Nhập lại mật khẩu<input name="repeat" type="password" required autocomplete="new-password"></label><button>Lưu và đăng xuất</button></form>';
    bind(view.querySelector("form"), (x) =>
      x.password === x.repeat
        ? run("password", x)
        : notify("Hai mật khẩu không khớp."),
    );
  }
}
function list(rows) {
  $("#list").innerHTML =
    rows
      .map(
        (
          o,
        ) => `<article class="record"><div><b>${esc(o.name)} · ${o.code}</b><span class="badge ${o.status === "Chờ duyệt" ? "pending" : ""}">${o.status}</span>
 <p><b>${o.unit||""}</b> · ${data.rooms[o.id].title} · ${date(o.arrive)} – ${date(o.depart)} · ${o.guests} khách · ${money(o.total)}</p>
 <p>${o.clerk?'Tại quầy · '+esc(o.clerk):'Trực tuyến'} · ${o.method?o.method+' · '+(o.received?'Đã thu cọc':o.status==='Đã hủy'?'Đã hủy':'Cần thu cọc')+' '+money(o.deposit):'Đơn cũ · chưa ghi nhận cọc'}</p>
 ${o.method==='QR'&&o.status==='Chờ duyệt'?'<details><summary>Hiện mã QR đặt cọc</summary>'+paymentInfo(o)+'</details>':''}
 <details><summary>Liên hệ và yêu cầu</summary>${esc(o.phone)} · ${esc(o.email)}<br>${esc(o.note)}</details></div>
 <div class="line">${(actions[o.status] || []).map(([label, status], i) => `<button class="${i ? "secondary" : ""}" data-code="${o.code}" data-status="${status}">${label}</button>`).join("")}</div></article>`,
      )
      .join("") || "<p>Chưa có đơn phù hợp.</p>";
  document.querySelectorAll("[data-code]").forEach(
    (b) =>
      (b.onclick = () => {
        const o=data.orders.find(o=>o.code===b.dataset.code)
        const {status,code}=b.dataset
        let prompt=b.textContent+' cho đơn '+code+'?'
        if(status==='Đã xác nhận')prompt='Đã thực nhận '+money(o.deposit)+' qua '+o.method+' cho '+code+'? Chỉ xác nhận sau khi kiểm tra tiền.'
        if(status==='Đã trả phòng')prompt='Đã thu đủ '+money(o.total-o.deposit)+' còn lại cho '+o.unit+'? Xác nhận trả phòng và lập hóa đơn.'
        if(status==='Đã hủy'&&o.received)prompt+=' Đã thu cọc '+money(o.deposit)+'. Việc hoàn cọc cần xử lý riêng.'
        if(confirm(prompt))run('status',{code,status,paid:o.deposit,balance:o.total-o.deposit})
      }),
  );
}
if (!staticSite) run("admin", {}, true);

function counter(){
 const tomorrow=new Date(Date.parse(data.today)+86400000).toISOString().slice(0,10)
 view.innerHTML=`<section class="panel"><form id="dates" class="tools">
 <label>Nhận phòng<input required name="arrive" type="date" min="${data.today}" value="${data.today}"></label>
 <label>Trả phòng<input required name="depart" type="date" min="${tomorrow}" value="${tomorrow}"></label>
 <label>Số khách<input required name="guests" type="number" min="1" max="4" value="1"></label>
 <button>Tìm phòng</button></form><div id="available"></div></section><div id="walkin"></div>`
 const form=$('#dates'),box=$('#available'),area=$('#walkin')
 let version=0
 form.oninput=()=>{version++;box.innerHTML=area.innerHTML=''}
 bind(form,async x=>{
  const request=++version
  area.innerHTML=''
  try{
   const response=await fetch('/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(x)})
   const rows=await response.json()
   if(version!==request)return
   if(!response.ok)throw Error(rows.error)
   const choices=rows.filter(r=>r.capacity>=+x.guests)
   box.innerHTML='<h2>'+choices.reduce((n,r)=>n+r.left,0)+' phòng trống phù hợp</h2>'+choices.map(r=>`<div class="record"><div><b>${r.title} · ${r.left}/${r.stock}</b><p>${money(r.price)} / đêm</p></div><div class="line">${r.available.map(u=>'<button class="secondary" data-unit="'+u+'">'+u+'</button>').join('')||'Hết phòng'}</div></div>`).join('')
   box.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
    const unit=btn.dataset.unit,r=choices.find(r=>r.available.includes(unit))
    const total=r.price*((Date.parse(x.depart)-Date.parse(x.arrive))/86400000)
    area.innerHTML=`<form class="panel"><h2>${unit} · ${r.title}</h2><p>${date(x.arrive)} – ${date(x.depart)} · Tổng cộng ${money(total)}</p>
    <div class="fields">${guestFields()}<label>Ghi chú<input name="note" maxlength="500"></label></div>${paymentFields(total)}<button>Tạo đơn tại quầy</button></form>`
    area.scrollIntoView({block:'start'})
    const booking=area.querySelector('form')
    bind(booking,async values=>{
     booking.querySelector('button').disabled=true
     await run('counter',{...x,guests:+x.guests,...values,unit,id:r.id,price:r.price})
     booking.querySelector('button').disabled=false
    })
   })
  }catch(e){notify(e.message)}
 })
 form.requestSubmit()
}
function directory(title,entries,html){
 view.innerHTML='<section class="panel"><h2>'+title+' ('+entries.length+')</h2><input id="find" type="search" placeholder="Tên, điện thoại, mã phòng…" aria-label="Tìm kiếm"><div id="results"></div></section>'
 const input=$('#find')
 function apply(){
  const needle=input.value.trim().toLowerCase()
  $('#results').innerHTML=entries.filter(e=>e.search.toLowerCase().includes(needle)).map(html).join('')||'<p>Chưa có dữ liệu phù hợp.</p>'
 }
 input.oninput=apply
 apply()
}
function customers(){
 const profiles=new Map(data.customers.map(c=>[c.key,c]))
 const people=new Map()
 for(const o of data.orders){
  const key=o.cccd||o.code
  if(!people.has(key))people.set(key,{...(profiles.get(key)||o),code:o.code,history:[]})
  people.get(key).history.push(o)
 }
 const entries=[...people.values()]
 for(const c of entries)c.search=[c.name,c.phone,c.email,c.cccd,...c.history.map(o=>o.unit+' '+o.code)].join(' ')
 directory('Hồ sơ khách hàng',entries,c=>`<details class="person"><summary><b>${esc(c.name)}</b> · ${esc(c.phone)} · ${c.history.length} đơn</summary>
 <p>${esc(c.email)} · ${esc(c.address||'Chưa có địa chỉ')} · CCCD ${esc(c.cccd||'Chưa có')}</p>
 ${c.history.map(o=>'<p>'+date(o.arrive)+' – '+date(o.depart)+' · '+o.unit+' · '+o.code+' · '+o.status+'</p>').join('')}
 <button data-profile="${c.code}">Sửa hồ sơ</button></details>`)
 $('#results').onclick=e=>{
  const c=entries.find(c=>c.code===e.target.dataset.profile)
  if(!c)return
  const parent=e.target.parentElement
  e.target.remove()
  parent.insertAdjacentHTML('beforeend','<form class="fields">'+guestFields()+'<button>Lưu hồ sơ</button></form>')
  const f=parent.querySelector('form')
  for(const input of f.querySelectorAll('input'))input.value=c[input.name]||''
  bind(f,x=>run('customer',{...x,code:c.code}))
 }
}
function invoices(){
 const entries=data.orders.filter(o=>o.status==='Đã trả phòng').map(o=>({...o,search:[o.name,o.phone,o.unit,'HD-'+o.code,o.closed].join(' ')})).sort((a,b)=>(b.closed||'').localeCompare(a.closed||''))
 directory('Hóa đơn đã thanh toán',entries,o=>`<article class="receipt"><div class="line"><h2>HD-${o.code}</h2><span class="badge">Đã thanh toán</span></div>
 <p>HoangThinh Hotel · ${date(o.closed||o.depart)} · Thu ngân ${esc(o.cashier||'')}</p>
 <b>${esc(o.name)} · ${o.unit} · ${data.rooms[o.id].title}</b>
 <p>${date(o.arrive)} – ${date(o.depart)} · ${(Date.parse(o.depart)-Date.parse(o.arrive))/86400000} đêm · ${o.guests} khách</p>
 <div class="record"><span>Đã cọc ${esc(o.method||'')} · ${money(o.deposit)}</span><span>Thu khi trả phòng · ${money(o.total-o.deposit)}</span><strong>Tổng tiền · ${money(o.total)}</strong><button>In hóa đơn</button></div></article>`)
 $('#results').onclick=e=>{
  if(e.target.tagName!=='BUTTON')return
  const receipt=e.target.closest('article')
  receipt.classList.add('printing')
  window.print()
  receipt.classList.remove('printing')
 }
}
