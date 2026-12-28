# Báo cáo audit dữ liệu Synergy (28/12/2026)

## Luồng dữ liệu

```
js/campuses.js  (số liệu + manifest + kiểm tra)
   ├── Workspace: js/energy.js (tính toán) → Overview, Audit, Compare Actions, Report, Compiled Report, CSV
   └── Landing:   field/campus-data.js → field/site.js
js/bills.js  → hóa đơn người dùng nhập (chỉ trong phiên) → sessionDataset() → dataIssues()
js/data.js   → benchmark theo giờ (SeoulTech, CU-BEMS), tách riêng, không trộn vào số của 3 trường
data/*.csv, *.geojson → mái nhà và mẫu CSV
```

Số hiển thị sẵn trong `index.html` và `js/public.js` vẫn là chữ viết cứng. Test `tests/data.test.mjs` so chúng với kết quả engine, lệch thì test đỏ.

## Manifest dữ liệu

| Trường | Kỳ | Tổng | Trạng thái | Phạm vi công tơ | Hình và 3D |
|---|---|---:|---|---|---|
| VKU | 1–12/2024 | 1,391,056 kWh | Thực tế | Toàn trường | Đà Nẵng |
| JNU | 9/2025–8/2026 | 2,821,834 kWh | Thực tế | Ara, lô 1 | Jeju |
| KMUTNB | 1–12/2024 | 900,331 kWh | **Mô phỏng** | 3 tòa giả lập, Bangkok | **Rayong** (lệch) |

Đơn vị: kWh. MWh và GWh đổi qua `toKwh()`, đơn vị lạ bị từ chối.

## (a) Bất cập và mức ưu tiên

| Mức | Vấn đề | Công cụ bị ảnh hưởng | Trạng thái |
|---|---|---|---|
| P0 | Hóa đơn nhập tay trộn vào dữ liệu gốc: giữ nguyên mảng nắng và nhiệt độ theo **vị trí**, không theo tháng | Audit, Compare Actions, Report | Đã sửa, có cảnh báo và test |
| P0 | KMUTNB vẫn là số mô phỏng, chưa có số đo thật | Mọi màn, slide | **Còn mở**: cần file số thật. Không đổi nhãn khi chưa có |
| P1 | Trang chủ giữ bản sao số liệu riêng (`field/campus-data.js`) | Landing | Đã sửa, đọc từ `js/campuses.js` |
| P1 | JNU chỉ dùng 8 tháng dù bộ dữ liệu có 44 tháng | Mọi màn | Đã sửa |
| P1 | Không có manifest hay kiểm tra metadata | Mọi màn | Đã thêm, xem ở "Evidence & formulas" → "Data checks" |
| P1 | Video và 3D KMUTNB là cơ sở Rayong, số liệu ghi Bangkok | Landing, Workspace | Gắn cờ `scope-mismatch`, **còn mở** |
| P2 | Dự báo chỉ có hai cách đơn giản, không mô hình hóa mùa vụ | Audit, Overview | Còn mở |
| P2 | Số trên `index.html`, `js/public.js` và câu chữ trong `field/site.js` vẫn viết tay | Landing, Choose campus | Có test chặn lệch số |
| P2 | Standee in số cũ: tổng 4.19M kWh, WAPE 8.7%–15.2% | Sự kiện | **Còn mở**: web giờ là 5.11M kWh, JNU 8.8% |

### Về XGBoost

Repo **không có XGBoost** và không có mã huấn luyện mô hình nào.

* Dự báo tháng (3 trường): lặp lại tháng trước, hoặc trung bình ngày tích lũy. App chọn cách sai ít hơn trên các tháng đã qua.
* Benchmark theo giờ: điểm "Gradient boosting" được tính sẵn và lưu trong `js/data.js`. Nó thắng ở SeoulTech (15.84% so với 17.18%) và thua ở CU-BEMS (44.95% so với 39.05%).

Với JNU (42 tháng kiểm thử): lặp tháng trước WAPE 8.84%, MAPE 8.99%; trung bình ngày 12.15%. Lấy đúng tháng này năm trước cho 9.58% trên 32 tháng, không tốt hơn 8.86% của cách lặp tháng trước trên cùng 32 tháng. Muốn dùng XGBoost cần đưa mã huấn luyện vào repo và phải thắng các mốc này trên cùng tập kiểm thử.

## (b) Patch và test case

| Thay đổi | Test |
|---|---|
| `js/campuses.js`: manifest, `validateDataset`, `dataIssues`, `toKwh`, nhãn tháng theo lịch | manifest đủ và không lệch; thiếu hoặc sai metadata thì gắn cờ; đổi đơn vị |
| `js/campuses.js`: `sessionDataset` cho hóa đơn nhập tay | khớp nắng và nhiệt độ theo tháng; không giữ lịch sử gốc |
| `js/energy.js`: dự báo dùng toàn bộ lịch sử, thêm MAPE | JNU: Sep 2026 = 252,421 kWh, 42 tháng kiểm thử |
| Landing và trang chọn trường cập nhật JNU | số in ra khớp engine |
| Compare Actions | cùng 3,200 kWh ở 3 trường, CO₂ chỉ khi có hệ số |

Chạy: `node --test "tests/*.test.mjs"`.

## (c) Cần xác nhận từ dữ liệu gốc

1. **KMUTNB:** có số điện đo thật không? Cần CSV theo tháng, nguồn, tòa nào, cơ sở nào (Bangkok hay Rayong).
2. **JNU:** ba địa chỉ (102, 64-29, 124 Jejudaehak-ro) có cùng một công tơ không?
3. **JNU:** chỉ 1–8/2026 đã được đối chiếu với CSV gốc; 9–12/2025 chưa.
4. **VKU:** số tháng 2/2024 (58,048 kWh) thấp hơn hẳn, cần xác nhận với hóa đơn.
5. **Hệ số phát thải:** Hàn Quốc tính CO₂e, Việt Nam và Thái Lan tính CO₂. Không so trực tiếp.
