<a id="readme-top"></a>

<br />
<div align="center">
  <a href="https://vlqm2008.github.io/synergy/">
    <img src="assets/synergy-logo.png" alt="Synergy logo" width="120" height="120">
  </a>

  <h1 align="center">Synergy</h1>

  <p align="center">
    <b>Biến hóa đơn điện của trường đại học thành một việc tiết kiệm điện có thể kiểm chứng.</b>
    <br />
    Energy monitoring and decision support for low-carbon campuses, built by Team 06 for the Global Net-Zero AI Co-Lab &amp; Hackathon 2026.
    <br />
    <br />
    <a href="https://vlqm2008.github.io/synergy/"><strong>View live demo »</strong></a>
    &middot;
    <a href="docs/Team6_Synergy_Final_Presentation.pdf">Presentation</a>
    &middot;
    <a href="#getting-started">Get started</a>
    &middot;
    <a href="https://github.com/vlqm2008/synergy/issues/new?labels=bug">Report Bug</a>
    &middot;
    <a href="https://github.com/vlqm2008/synergy/issues/new?labels=enhancement">Request Feature</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Campuses-3-1E4D2B?style=for-the-badge" alt="3 campuses">
    <img src="https://img.shields.io/badge/VKU_forecast_WAPE-15.2%25-FA9628?style=for-the-badge" alt="VKU forecast WAPE 15.2%">
    <img src="https://img.shields.io/badge/Roof_outlines-107-4C8E43?style=for-the-badge" alt="107 roof outlines">
    <img src="https://img.shields.io/badge/Build_step-none-0D2614?style=for-the-badge" alt="No build step">
  </p>

  <a href="https://vlqm2008.github.io/synergy/"><img src=".github/assets/landing-preview.webp" alt="Synergy landing page with an aerial view of the VKU campus" width="760"></a>
  <p align="center"><sub>Landing page. Trang chủ với cảnh quay trên cao của ba trường.</sub></p>
</div>

<a id="award"></a>

## Award / Giải thưởng

<div align="center">
  <img src=".github/assets/merit-award.webp" alt="Merit Award board (USD 150) and crystal trophy from the Global Net-Zero AI Co-Lab &amp; Hackathon 2026" width="480">
  <p><b>🏆 Merit Award (USD 150)</b><br />Korea - Vietnam - Thailand Global Net-Zero AI Co-Lab &amp; Hackathon 2026, Da Nang, December 2026<br />Synergy đạt giải Merit Award tại cuộc thi.</p>
  <p><a href="docs/Team6_Synergy_Final_Presentation.pdf"><b>View our final presentation (PDF, 14 slides) »</b></a><br /><sub>Xem bài thuyết trình chung kết của Team 06.</sub></p>
</div>

[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li><a href="#award">Award</a></li>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#screens">Screens</a></li>
        <li><a href="#built-with">Built With</a></li>
        <li><a href="#project-structure">Project Structure</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
    <li><a href="#usage">Usage</a></li>
    <li>
      <a href="#data">Data</a>
      <ul>
        <li><a href="#emission-factors">Emission Factors</a></li>
      </ul>
    </li>
    <li><a href="#evaluation">Evaluation</a></li>
    <li><a href="#documentation">Documentation</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#collaborators">Collaborators</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

<a id="about-the-project"></a>

## About The Project / Giới thiệu

University facility managers often have past electricity bills but no clear view of what to do next. **Synergy** turns those records into a forecast, a carbon estimate, and one action they can test on a small circuit before spending money.

Người quản lý cơ sở vật chất thường có hóa đơn điện nhưng chưa biết nên làm gì trước. **Synergy** dùng các số liệu đó để dự báo tháng tới, ước tính phát thải CO₂ và chọn một việc có thể thử ở quy mô nhỏ trước khi đầu tư.

> **Note / Lưu ý:** Savings are *estimates*, not measured results. KMUTNB electricity data is **simulated**, and JNU is a single site meter. Mức tiết kiệm là *ước tính*, chưa phải kết quả đo. Số liệu điện của KMUTNB là **mô phỏng**, còn JNU là một công tơ khu đất.

### Features / Tính năng

| Feature | What it does | Chức năng |
|---|---|---|
| **Landing page** | Campus videos, monthly evidence, a before/after lighting lab, and 3D buildings you can turn 360°. English and Vietnamese | Video ba trường, số liệu từng tháng, thử thay đèn và mô hình 3D xoay 360°. Có tiếng Anh và tiếng Việt |
| **Energy audit** | Monthly chart, peak month, next-month forecast, and carbon. Click a card to see its details on the right | Biểu đồ theo tháng, tháng cao điểm, dự báo tháng tới và CO₂. Bấm vào từng thẻ để xem chi tiết ở bên phải |
| **Compare actions** | Lighting retrofit or schedule change with the formula shown, plus hotter-month and equipment reuse scenarios | Thay đèn hoặc chỉnh giờ dùng điện, có công thức; thử thêm tháng nóng hơn và tái sử dụng thiết bị |
| **Decision report** | A4 report per campus, or **1–3 campuses on one page**. Save as PDF; single reports also export CSV | Báo cáo A4 cho từng trường, hoặc **gộp 1–3 trường vào một trang**. Lưu PDF; báo cáo từng trường xuất được CSV |
| **Solar map** | 107 named roofs on satellite images, editable corners, 3D preview, and usable solar panel area | 107 mái nhà có tên trên ảnh vệ tinh, chỉnh góc mái, xem 3D và tính diện tích lắp pin |
| **Your own data** | Monthly bills from CSV, PDF, or photos, and hourly meter CSV. Files stay in the browser | Nhập hóa đơn từ CSV, PDF, ảnh và số liệu theo giờ. File không rời khỏi trình duyệt |
| **AI advisor** | Runs the calculations offline. Gemini explanations are optional and use your own key | Tính toán ngay trên máy. Có thể bật Gemini để giải thích bằng key của bạn |

### How it works / Quy trình

```mermaid
flowchart LR
    A[Electricity bills] --> B[Energy audit and forecast]
    B --> C[Compare actions]
    R[Roof map] --> P[Solar and budget planner]
    B --> P
    C --> D[A4 decision report]
    D --> E[Measure a pilot circuit]
```

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="screens"></a>

### Screens / Giao diện

| 3D story / Mô hình 3D | Energy audit / Phân tích điện năng |
|---|---|
| <img src=".github/assets/story-3d.webp" alt="3D model of the VKU administrative building"> | <img src="assets/workspace-preview.webp" alt="VKU energy audit: monthly chart and one card per finding"> |
| **Compare actions / So sánh phương án** | **Compiled report / Báo cáo gộp** |
| <img src=".github/assets/compare-actions.webp" alt="Lighting and schedule options with their savings"> | <img src=".github/assets/compiled-report.webp" alt="Report builder with VKU, JNU and KMUTNB selected"> |

The 3D buildings are approximations made from photos. The KMUTNB video and model show the Rayong campus, while its data scenario is for Bangkok. Mô hình 3D dựng gần đúng từ ảnh. Video và mô hình KMUTNB là cơ sở Rayong, còn số liệu mô phỏng dành cho Bangkok.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="built-with"></a>

### Built With / Công nghệ

* [![HTML5][HTML5-shield]][HTML5-url]
* [![CSS][CSS-shield]][CSS-url]
* [![JavaScript][JavaScript-shield]][JavaScript-url]
* [![Three.js][Three.js-shield]][Three.js-url]
* [![GSAP][GSAP-shield]][GSAP-url]
* [![Leaflet][Leaflet-shield]][Leaflet-url]
* [![Tesseract.js][Tesseract.js-shield]][Tesseract.js-url]
* [![PDF.js][PDF.js-shield]][PDF.js-url]
* [![Gemini][Gemini-shield]][Gemini-url]

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="project-structure"></a>

### Project Structure / Cấu trúc dự án

```txt
.
├── index.html              # landing page
├── workspace.html          # campus workspace
├── field/                  # landing page scripts, styles, 3D models, and videos
├── js/
│   ├── energy.js           # energy, forecast, and carbon calculations
│   ├── scenario.js         # the saved scenario every page shares
│   ├── campuses.js         # electricity data and grid factors of the 3 campuses
│   ├── decision.js         # energy audit, compare actions, and decision report
│   ├── topics.js           # cards and their details
│   ├── compile-report.js   # 1-3 campuses on one A4 page
│   ├── planner.js          # overview, advanced planner, and solar map pages
│   ├── roof.js             # roof map and corner editing
│   ├── bills.js            # bill reading in the browser (PDF.js + Tesseract.js)
│   ├── meter.js            # hourly meter import and next-day forecast
│   ├── agent.js            # offline and Gemini advisor
│   └── i18n.js             # landing page texts in English and Vietnamese
├── css/                    # workspace styles
├── data/                   # roof outlines and sample data
├── tests/                  # calculation tests and UI tests in a real browser
├── docs/                   # design, demo, and test notes
├── supabase/               # database schema for a future sign-in, not connected
├── assets/                 # logos, fonts, and preview image
└── vendor/                 # bundled libraries and their licenses
```

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="getting-started"></a>

## Getting Started / Bắt đầu

<a id="prerequisites"></a>

### Prerequisites / Yêu cầu

* A modern web browser
* Python 3, or any other static web server
* Only for the tests: Node.js 22 or newer and Chrome or Chromium

<a id="installation"></a>

### Installation / Cài đặt

There is nothing to build or install. Không cần build hay cài thư viện:

```sh
git clone https://github.com/vlqm2008/synergy.git
cd synergy
python3 -m http.server 8080
```

Then open `http://localhost:8080`. Sau đó mở `http://localhost:8080`.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="usage"></a>

## Usage / Sử dụng

Choose a campus, then follow the four steps. Each page shows the main figures; use the arrows to open the details. Chọn trường rồi đi theo bốn bước. Mỗi trang chỉ hiện số chính, bấm mũi tên để xem chi tiết:

| Step | Page | What to do / Việc cần làm |
|---|---|---|
| 1 | [Overview](https://vlqm2008.github.io/synergy/workspace.html#home) | Check the period, total electricity, and CO₂. Xem kỳ dữ liệu, tổng điện và CO₂ |
| 2 | [Energy audit](https://vlqm2008.github.io/synergy/workspace.html#audit) | Find the peak month and the forecast error. Tìm tháng cao điểm và sai số dự báo |
| 3 | [Compare actions](https://vlqm2008.github.io/synergy/workspace.html#plan) | Enter your own numbers and pick an action. Nhập số thật của trường và chọn phương án |
| 4 | [Decision report](https://vlqm2008.github.io/synergy/workspace.html#report) | Save the A4 report, or [compile 1–3 campuses](https://vlqm2008.github.io/synergy/workspace.html#report?view=compile). Lưu báo cáo A4 hoặc gộp 1–3 trường |

More tools / Công cụ khác:

* **[Advanced planner](https://vlqm2008.github.io/synergy/workspace.html#plan?view=detail):** combine savings with solar panels and a budget.
* **[Solar map](https://vlqm2008.github.io/synergy/workspace.html#solar):** choose a building, adjust its roof corners, and use the area in your plan.
* **[Meter CSV import](https://vlqm2008.github.io/synergy/workspace.html#import):** load at least 35 full days from one meter (15, 30, or 60-minute readings, UTC+7) and test a next-day forecast.
* **[AI advisor](https://vlqm2008.github.io/synergy/workspace.html#agent):** ask questions offline or turn on Gemini. The page shows what is sent; raw bills and roof outlines are never included.
* **[Reference benchmarks](https://vlqm2008.github.io/synergy/workspace.html#forecasts):** hourly forecasts on public datasets, kept apart from campus totals.

### How savings are calculated / Cách tính tiết kiệm

| Action | Formula | Example |
|---|---|---|
| Lighting / Thay đèn | `fixtures × (W before − W after) × hours ÷ 1,000` | 100 lamps, 40 W → 24 W, 2,000 h = **3,200 kWh** |
| Schedule / Giờ dùng điện | `kW × hours avoided` | 8 kW × 200 h = **1,600 kWh** |

With Vietnam's 2023 grid factor, 3,200 kWh is about 2.109 t CO₂. These example numbers are also the starting values for every campus, so replace them with real ones before using a report. Every page uses the same scenario, and solar counts only after you set a roof area. Các con số ví dụ này cũng là giá trị mặc định của cả ba trường, vì vậy hãy nhập số thật trước khi dùng báo cáo. Mọi trang dùng chung một kịch bản, và pin mặt trời chỉ được tính sau khi bạn nhập diện tích mái.

### Tests / Kiểm thử

```sh
node --test "tests/*.test.mjs"
```

The tests cover the calculations, the shared scenario, the layout at several screen sizes, the 3D building, every workspace page, and the one-page PDF. See [tests/README.md](tests/README.md).

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="data"></a>

## Data / Dữ liệu

| Dataset | Coverage | Status |
|---|---|---|
| VKU, Da Nang | 1,391,056 kWh, 12 months of 2024 ([University of Danang Decision 5495](https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045)) | Reported |
| JNU Ara Lot 1, Jeju | 9,393,973 kWh across 44 months, Jan 2023 to Aug 2026 (MOLIT Architecture HUB) | Reported |
| Roof outlines | 107 named buildings (12 VKU, 56 JNU, 39 KMUTNB) from [OpenStreetMap](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | Not surveyed |
| Sunlight | [NASA POWER](https://power.larc.nasa.gov/) monthly averages, 2001–2025 | Reference |

* JNU lists three street addresses under one lot ID, so the meter boundary still needs checking.
* Figures and their sources live in [js/campuses.js](js/campuses.js). The [data audit](docs/AUDIT-REPORT.md) lists what is still open.
* See the [roof data notes](data/README.md) for methods and limits.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="emission-factors"></a>

### Emission Factors / Hệ số phát thải

CO₂ is electricity multiplied by the national grid factor (Scope 2). You can change the factor in the advanced planner.

| Grid | Factor | Source |
|---|---:|---|
| Vietnam 2023 (default for VKU) | 0.6592 kg CO₂/kWh | [DCC / Quacert](https://quacert.gov.vn/tin-tuc/chi-tiet/2539) |
| Vietnam 2026 (optional) | 0.6187 kg CO₂/kWh | MAE Letter 11232/BNNMT-BĐKH |
| South Korea 2023 (default for JNU) | 0.4173 kg CO₂e/kWh | [MCEE](https://mcee.go.kr/home/web/board/read.do?boardId=1829260&boardMasterId=939&menuId=10598) |
| Thailand 2026 (optional) | 0.5562 kg CO₂/kWh | TGO |

The Korean factor uses CO₂e. The Vietnam and Thailand factors use CO₂.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="evaluation"></a>

## Evaluation / Đánh giá

Scores are WAPE: total error divided by total electricity, lower is better. **Bold** marks the method the app uses. Điểm là WAPE, càng thấp càng tốt; **chữ đậm** là cách ứng dụng đang dùng.

**Next-month forecast / Dự báo tháng tới.** Each test uses only earlier months.

| Campus | Test months | Repeat last month | Average daily use | Last month, adjusted for days |
|---|---:|---:|---:|---:|
| VKU 2024 | 10 | **15.23%** | 18.26% | 15.41% |
| JNU Ara, Jan 2023–Aug 2026 | 42 | **8.84%** | 12.15% | 8.25% |

The app picks between the first two methods; the third is only a benchmark, even though it scores better on JNU. Most records are short and the same months were used to pick the method, so treat the scores as a rough guide.

**Next-day hourly forecast / Dự báo theo giờ.** Two public datasets, not data from the three campuses.

| Dataset | Gradient boosting | Best simple method | Better |
|---|---:|---:|---|
| SeoulTech, Mirae Hall | 15.84% | 17.18% (weekly median) | Gradient boosting |
| CU-BEMS Bangkok, Floor 4 lighting | 44.95% | 39.05% (historical profile) | Simple method |

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="documentation"></a>

## Documentation / Tài liệu

| Topic | Documents |
|---|---|
| Demo | [2-minute demo script](docs/DEMO-SCRIPT.md) &middot; [Demo 2 phút (VI)](docs/DEMO-2-PHUT.md) |
| Design | [UX audit](docs/UX-AUDIT.md) &middot; [UX redesign](docs/UX-REDESIGN.md) &middot; [Design system](docs/DESIGN-SYSTEM.md) &middot; [Motion design](docs/MOTION-DESIGN.md) |
| Quality | [Data audit](docs/AUDIT-REPORT.md) &middot; [Workspace guide](docs/WORKSPACE-GUIDE.md) &middot; [UI tests](tests/README.md) &middot; [Earlier test results](docs/TEST-RESULTS.md) &middot; [Performance](docs/PERFORMANCE.md) |
| Credits | [Asset and dataset credits](docs/ASSET-CREDITS.md) &middot; [Image credits](field/credits.html) |
| Team notes (VI) | [Tiến độ](docs/PROGRESS.md) &middot; [Bàn giao UX/UI](docs/UX-UI-HANDOFF.md) &middot; [Cấu hình đăng nhập (đã gỡ)](docs/AUTH-SETUP.md) |

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="roadmap"></a>

## Roadmap / Lộ trình

- [x] Overview, energy audit, action comparison, and decision report
- [x] Forecast tests for all three campuses
- [x] Solar map with 107 named roofs and corner editing
- [x] 3D campus story and English / Vietnamese landing page
- [x] One-page report for 1–3 campuses
- [x] UI tests in a real browser
- [ ] Check roof outlines against field surveys
- [ ] Add measured KMUTNB data and building-level meters
- [ ] Sign-in and saved scenarios

See the [open issues](https://github.com/vlqm2008/synergy/issues) for proposed features and known issues.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="contributing"></a>

## Contributing / Đóng góp

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Run the tests (`node --test "tests/*.test.mjs"`)
4. Commit your Changes (`git commit -m 'feat: add some AmazingFeature'`)
5. Push to the Branch (`git push origin feature/AmazingFeature`)
6. Open a Pull Request

Keep data labels (reported, partial, simulated) and sources with every number. Vui lòng giữ nhãn dữ liệu và nguồn đi kèm mọi con số.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="license"></a>

## License / Giấy phép

No license file is included for the project code. Contact the authors for permission to use it. Repo chưa có file giấy phép, vui lòng liên hệ nhóm để xin phép sử dụng.

Libraries, fonts, map data, photos, videos, and logos belong to their owners. Permission to reuse the campus videos and logos has not been recorded; see the [credits](docs/ASSET-CREDITS.md).

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="contact"></a>

## Contact / Liên hệ

Team 06 - [@vlqm2008](https://github.com/vlqm2008) &middot; [@khgngx](https://github.com/khgngx)

Project Link: [https://github.com/vlqm2008/synergy](https://github.com/vlqm2008/synergy)

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="collaborators"></a>

## Collaborators / Thành viên

**Team 06:** five students from Vietnam, Thailand, and South Korea. Năm sinh viên đến từ Việt Nam, Thái Lan và Hàn Quốc.

| Member | University | Major |
|---|---|---|
| Vo Le Quang Minh | VKU, Vietnam | AI & Data Science |
| Nguyen Van Khang | VKU, Vietnam | AI & Data Science |
| Nawaporn Noksawang | KMUTNB, Thailand | Energy Technology and Management |
| Peeraphat Intharadet | KMUTNB, Thailand | Data Science and Computational for Business and Industry |
| Kim Sujeong | JNU, South Korea | Tourism Development |

<p>
  <a href="https://github.com/vlqm2008"><img src="https://github.com/vlqm2008.png?size=160" width="80" alt="@vlqm2008"></a>&nbsp;&nbsp;&nbsp;<a href="https://github.com/khgngx"><img src="https://github.com/khgngx.png?size=160" width="80" alt="Khang (@khgngx)"></a>
</p>

Coding assistants: [Antigravity](https://antigravity.google/) and [Claude Code](https://claude.ai/).

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

<a id="acknowledgments"></a>

## Acknowledgments / Lời cảm ơn

* Participating organizations: VKU, Jeju National University, KMUTNB, Dev Plus, Jeju Glocal University Project, Center for AI Convergence, and SW Korea
* [OpenStreetMap](https://www.openstreetmap.org/copyright) and [NASA POWER](https://power.larc.nasa.gov/)
* [SpringWave](https://www.springwave.io.vn/explore.html), a reference for tool discovery
* [Best-README-Template](https://github.com/othneildrew/Best-README-Template)

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

[forks-shield]: https://img.shields.io/github/forks/vlqm2008/synergy.svg?style=for-the-badge
[forks-url]: https://github.com/vlqm2008/synergy/network/members
[stars-shield]: https://img.shields.io/github/stars/vlqm2008/synergy.svg?style=for-the-badge
[stars-url]: https://github.com/vlqm2008/synergy
[issues-shield]: https://img.shields.io/github/issues/vlqm2008/synergy.svg?style=for-the-badge
[issues-url]: https://github.com/vlqm2008/synergy/issues
[HTML5-shield]: https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white
[HTML5-url]: https://developer.mozilla.org/docs/Web/HTML
[CSS-shield]: https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white
[CSS-url]: https://developer.mozilla.org/docs/Web/CSS
[JavaScript-shield]: https://img.shields.io/badge/JavaScript-323330?style=for-the-badge&logo=javascript&logoColor=white
[JavaScript-url]: https://developer.mozilla.org/docs/Web/JavaScript
[Three.js-shield]: https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white
[Three.js-url]: https://threejs.org/
[Leaflet-shield]: https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white
[Leaflet-url]: https://leafletjs.com/
[Tesseract.js-shield]: https://img.shields.io/badge/Tesseract.js-333333?style=for-the-badge&logo=webassembly&logoColor=white
[Tesseract.js-url]: https://tesseract.projectnaptha.com/
[PDF.js-shield]: https://img.shields.io/badge/PDF.js-B30B00?style=for-the-badge
[PDF.js-url]: https://mozilla.github.io/pdf.js/
[GSAP-shield]: https://img.shields.io/badge/GSAP-0AE448?style=for-the-badge&logo=greensock&logoColor=white
[GSAP-url]: https://gsap.com/
[Gemini-shield]: https://img.shields.io/badge/Gemini_API-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white
[Gemini-url]: https://ai.google.dev/
