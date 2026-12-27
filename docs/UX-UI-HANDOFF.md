# Bàn giao UX/UI · Synergy

Synergy giúp người phụ trách cơ sở vật chất xem số liệu điện, so sánh cách tiết kiệm và xuất một phương án có thể kiểm chứng. Giám khảo có thể thử một kịch bản ngay trên trang chủ. Giao diện sản phẩm dùng tiếng Anh.

## Những màn hình cần thiết kế

| Màn | Người dùng cần làm gì | Ưu tiên thiết kế |
| --- | --- | --- |
| [Landing Page / Field Lab](https://vlqm2008.github.io/synergy/index.html) | Hiểu mục đích, xem ba campus, đổi mô hình 3D và thử kịch bản chiếu sáng, nắng nóng hoặc tái sử dụng | Nổi bật một nút thử kịch bản. Đặt mở Workspace và chọn ảnh campus ở cấp phụ |
| [Explore Tools](https://vlqm2008.github.io/synergy/workspace.html#tools) | Tìm công cụ theo tên hoặc nhóm, chọn campus trước khi mở | Gom tìm kiếm, nhóm công cụ và campus thành một cụm. Hiện số kết quả và cách đặt lại bộ lọc |
| [Chọn campus](https://vlqm2008.github.io/synergy/workspace.html#choose) · [Case Study VKU](https://vlqm2008.github.io/synergy/workspace.html#case) | Chọn bộ dữ liệu đúng hoặc xem ví dụ VKU | Nhìn ngay loại dữ liệu và kỳ đo. Case Study dẫn thẳng vào thử một phương án |
| [Overview](https://vlqm2008.github.io/synergy/workspace.html#home?campus=vku) · [Energy Audit](https://vlqm2008.github.io/synergy/workspace.html#audit?campus=vku) | Xem tổng quan rồi đọc biểu đồ và sai số dự báo | Overview chỉ cần kỳ dữ liệu, tổng điện và bước tiếp theo. Số liệu theo tháng, nguồn và sai số đặt trong Audit |
| [Compare Actions](https://vlqm2008.github.io/synergy/workspace.html#plan?campus=vku) · [Decision Report](https://vlqm2008.github.io/synergy/workspace.html#report?campus=vku) | Nhập giả định, chọn phương án và xuất báo cáo | Đặt kết quả cạnh ô nhập. Báo cáo mở đầu bằng phương án, mức tiết kiệm ước tính và việc cần đo, sau đó mới đến chi tiết và CSV/PDF |
| [Solar Map](https://vlqm2008.github.io/synergy/workspace.html#solar?campus=vku) · [Advisor](https://vlqm2008.github.io/synergy/workspace.html#agent?campus=vku) | Tìm tòa nhà, chỉnh hoặc vẽ mái, hoặc hỏi về kết quả tính toán | Hiện rõ mái đang chọn và nút chỉnh tay. Đặt chế độ Gemini tùy chọn cạnh thông tin về dữ liệu gửi đi |

## Điều kiện bàn giao

- Thiết kế trước luồng **chọn campus → Energy Audit → Compare Actions → Decision Report** trên desktop và mobile. Giữ campus hiện tại và bước đang làm nhìn thấy được. Nút, bộ lọc và thao tác chính cần dùng được bằng bàn phím.
- Giữ công thức, dữ liệu gốc, nhãn đơn vị và nguồn. VKU là số liệu toàn trường, JNU Ara có 8 tháng và KMUTNB là mô phỏng. Kết quả dự báo cần hiện sai số và số tháng kiểm thử. Mô hình 3D là xấp xỉ. Bản đồ có 107 mái nhà có tên từ OpenStreetMap, chỉnh góc bằng tay và chưa được xác minh thực địa.
- Khi đổi giao diện, giữ các luồng nhập CSV, xuất CSV/PDF, chỉnh mái bằng tay và liên kết chia sẻ theo campus. Trang ghi nguồn ảnh cần vẫn truy cập được. Việc bỏ nhãn nguồn đè lên ảnh có trong checkout và chưa phát hành. Đăng nhập thật chưa được cấu hình.
- Bàn giao bản thiết kế có trạng thái tải, lỗi, trống và thiếu dữ liệu. Dùng dữ liệu hiện có để dựng ví dụ thay vì điền thêm số liệu chưa được xác minh.
