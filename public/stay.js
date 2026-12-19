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
