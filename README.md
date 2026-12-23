# HoangThinh Hotel

Trên Windows, nhấp đúp **Mo-HoangThinh.cmd** ở thư mục gốc. Giữ cửa sổ máy chủ mở trong khi sử dụng. Mở lại tệp sau khi khởi động lại máy. Nếu máy chủ đã chạy, tệp sẽ mở lại trang chủ. Trang nhân viên nằm tại http://127.0.0.1:3000/admin.

Dùng Node.js 24. Mở PowerShell trong thư mục dự án và chạy `node server.mjs`, sau đó truy cập http://127.0.0.1:3000. Dừng máy chủ bằng Ctrl+C. Không cần cài thêm thư viện. Trang cần máy chủ để truy vấn phòng và lưu đơn.

- Khách chọn ngày, số người, tìm phòng và gửi yêu cầu cho một phòng mỗi lần. Lưu mã để tra cứu cùng số điện thoại.
- Mở http://127.0.0.1:3000/admin hoặc chọn **Đăng nhập nhân viên** cuối trang. Tài khoản ban đầu gồm **admin** (quản lý, mật khẩu trong `data/admin.txt`) và **letan** (lễ tân, mật khẩu trong `data/letan.txt`). Đổi mật khẩu trong giao diện sau khi đăng nhập. Các tệp này chỉ dùng khi khởi tạo, sửa chúng không đổi mật khẩu trong SQLite. Phiên có hiệu lực 8 giờ hoặc đến khi máy chủ khởi động lại.
- Quản lý có toàn quyền của lễ tân và được xem tổng doanh thu, sửa giá, số lượng phòng, thêm nhân viên, phân quyền, khóa tài khoản và đặt lại mật khẩu.
- Đơn chờ duyệt đã giữ chỗ. Lễ tân xác nhận hoặc hủy đơn. Chỉ nhận phòng trong kỳ lưu trú. Trả phòng ghi nhận toàn bộ giá trị đơn vào doanh thu. Giá sửa sau khi đặt chỉ áp dụng cho đơn mới.
- Sao lưu thư mục `data` khi máy chủ đã dừng. Cơ sở dữ liệu SQLite nằm trong `data/hotel.db`. Không chia sẻ thư mục này.
- Bản đồ án chỉ chạy cục bộ. Thông tin liên hệ, địa điểm, hạng sao, dịch vụ, giá và số lượng phòng là ví dụ. Không xử lý thanh toán hoặc gửi email. Trước khi triển khai công khai cần thay dữ liệu mẫu, triển khai HTTPS, và hạn chế số lần đăng nhập.

## Ảnh minh họa từ Unsplash

- [0.jpg](https://images.unsplash.com/photo-1571896349842-33c89424de2d)
- [1.jpg](https://images.unsplash.com/photo-1540541338287-41700207dee6)
- [2.jpg](https://images.unsplash.com/photo-1566073771259-6a8506099945)
- [3.jpg](https://images.unsplash.com/photo-1611892440504-42a792e24d32)
- [4.jpg](https://images.unsplash.com/photo-1590490360182-c33d57733427)
- [5.jpg](https://images.unsplash.com/photo-1582719478250-c89cae4dc85b)
- [6.jpg](https://images.unsplash.com/photo-1566665797739-1674de7a421a)
- [7.jpg](https://images.unsplash.com/photo-1578683010236-d716f9a3f461)

- [9.jpg](https://images.unsplash.com/photo-1542314831-068cd1dbfeeb)



## Đặt phòng và thu tiền

- Mỗi đơn giữ một mã phòng cụ thể từ ngày nhận đến trước ngày trả. Ví dụ Deluxe King bắt đầu từ P201. Đơn chờ duyệt giữ phòng cho đến khi nhân viên xác nhận hoặc hủy. Kiểm tra các đơn chưa nộp cọc để giải phóng phòng khi cần.
- Chọn Đặt tại quầy để xem số phòng và mã phòng còn trống theo ngày, số khách. Chọn mã, nhập hồ sơ, chọn tiền mặt hoặc QR. Khách nhập số tiền và mã đơn khi chuyển khoản bằng QR tĩnh.
- Nhân viên kiểm tra tiền thực nhận rồi chọn Thu cọc và xác nhận. Khi trả phòng, thu phần còn lại theo kỳ đã đặt. Hóa đơn nội bộ có thể in ở mục Hóa đơn. Không tự động đối soát ngân hàng, chuyển tiền hoặc hoàn cọc.
- Hồ sơ khách hàng nhóm theo CCCD gốc. Chỉnh sửa hồ sơ không thay đổi thông tin gốc dùng để tra cứu đơn hoặc in hóa đơn. Đơn cũ chưa có CCCD được hiển thị riêng.
- Dữ liệu cá nhân trong SQLite và bản sao lưu chưa mã hóa. Dùng dữ liệu giả cho đồ án và giới hạn quyền truy cập thư mục data.

## Ảnh minh họa chi tiết phòng
- [22.jpg](https://images.unsplash.com/photo-1540932239986-30128078f3c5)
- [14.jpg](https://images.unsplash.com/photo-1507652313519-d4e9174996dd)
- [20.jpg](https://images.unsplash.com/photo-1600210492486-724fe5c67fb0)
- [12.jpg](https://images.unsplash.com/photo-1620626011761-996317b8d101)
- [25.jpg](https://images.unsplash.com/photo-1618221195710-dd6b41faaea6)
- [16.jpg](https://images.unsplash.com/photo-1584132967334-10e028bd69f7)
- [28.jpg](https://images.unsplash.com/photo-1584132915807-fd1f5fbc078f)
- [10.jpg](https://images.unsplash.com/photo-1584622650111-993a426fbf0a)
- [18.jpg](https://images.unsplash.com/photo-1595576508898-0ad5c879a061)
- [13.jpg](https://images.unsplash.com/photo-1564540583246-934409427776)
