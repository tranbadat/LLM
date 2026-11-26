# Business Problem - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 1 - Bước 1: Build Business Context |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước kế tiếp | `BusinessRules.md` (Bước 2: Requirement Clarification) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | Đề bài WB-2: mục "Hiện trạng hệ thống", "Business Problem", "Business Goal", Activity 1 Bước 1 | Mục tiêu nghiệp vụ, quy trình thủ công, mẫu Canvas |
| 2 | `context/yeu-cau-chuc-nang-moi.md` | Yêu cầu thô: tiêu chí chọn, phản hồi trong X phút, chuyển người kế tiếp |
| 3 | `context/boi-canh-chung/README.md`, `01-pham-vi-va-boi-canh.md` | Chức năng có và không có, actor, công nghệ |
| 4 | `context/boi-canh-chung/02-quy-tac-nghiep-vu.md` | Luật hiện có HT-BR-01 đến HT-BR-16 |
| 5 | `context/boi-canh-chung/05-api.md` | Mã endpoint HT-API-01 đến HT-API-16 |
| 6 | `context/boi-canh-chung/08-khoang-trong.md` | HT-GAP-03, 10, 12, 19, 21, 23; bảng đối chiếu đề bài với code |
| 7 | `context/boi-canh-chung/09-truy-vet.md` | Mức bảo vệ của 14 test hiện có |
| 8 | `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` | Nguyên tắc I đến VIII, ràng buộc kỹ thuật |
| 9 | Quyết định của Human D-01 đến D-23, D-25 đến D-31, D-34 (Clarification Log ở `BusinessRules.md` mục 2) | Cập nhật Canvas sau Bước 2 (xem ghi chú đầu mục 3) |

**Quy ước:** "AI đề xuất" là nội dung AI (vai trò Business Analyst) tổng hợp từ nguồn; "Human checkpoint" là phần Human (học viên) xác nhận hoặc sửa. Nội dung không có nguồn ghi "Cần xác nhận". Mã `HT-xx` thuộc hệ thống hiện tại (`context/boi-canh-chung/`); mã `D-xx` là quyết định của Human; mã `Q-xx` là câu hỏi trong Requirement Clarification Log.

**Prompt đã dùng**

```text
Bạn là một Senior Business Analyst. Task Goal: hiểu bài toán nghiệp vụ của chức năng Dynamic
Appointment Rescheduling & Waiting List Management cho MedBook. Đọc đề bài WB-2,
context/yeu-cau-chuc-nang-moi.md và context/boi-canh-chung/ (README, 01, 02, 08, 09, 10).
Trước khi đề xuất yêu cầu, hãy: (1) xác định mục tiêu nghiệp vụ; (2) tóm tắt quy trình hiện tại
liên quan, theo hệ thống thật (code) và theo cách nhân viên đang làm thủ công; (3) pain points
theo từng stakeholder; (4) stakeholder; (5) phạm vi thay đổi; (6) giả định và thông tin còn thiếu.
Đối chiếu đoạn "Hiện trạng hệ thống" của đề bài với 08-khoang-trong.md, chỉ ra câu nào không đúng
với code. Sau đó lập Business Problem Canvas 9 dòng theo mẫu. Chỉ dùng thông tin có trong case
study, không tạo Business Rule mới, không sinh User Story hay giải pháp; nội dung chưa đủ căn cứ
ghi "Cần xác nhận".
```

---

## 1. Business Context (AI đề xuất)

### 1.1 Mục tiêu nghiệp vụ

| ID | Mục tiêu | Nguồn |
| --- | --- | --- |
| G-01 | Tự động xác định bệnh nhân phù hợp trong danh sách chờ khi một khung giờ khám trở nên trống | WB-2 Business Goal; `yeu-cau-chuc-nang-moi.md` |
| G-02 | Đề xuất khung giờ trống cho bệnh nhân, nhận phản hồi trong X phút; từ chối hoặc không phản hồi thì chuyển người kế tiếp | `yeu-cau-chuc-nang-moi.md` |
| G-03 | Giảm thời gian điều phối thủ công của nhân viên | WB-2 Business Goal |
| G-04 | Tăng tỷ lệ sử dụng lịch khám (giảm khung giờ bị bỏ trống) | WB-2 Business Goal |
| G-05 | Cải thiện trải nghiệm bệnh nhân | WB-2 Business Goal |
| G-06 | Xử lý xung đột lịch, thông báo đầy đủ cho các bên | `yeu-cau-chuc-nang-moi.md` |

Tiêu chí chọn bệnh nhân nêu trong yêu cầu thô: mức độ ưu tiên y tế, thời gian chờ, sự phù hợp chuyên khoa / bác sĩ. Cách kết hợp các tiêu chí: Cần xác nhận.

### 1.2 Quy trình hiện tại liên quan

**a) Trên hệ thống MedBook (theo code)**

| Bước | Actor | Hành động | Kết quả trên hệ thống | Nguồn |
| ---: | --- | --- | --- | --- |
| 1 | Patient | Tìm bác sĩ theo chuyên khoa và/hoặc tên | Danh sách bác sĩ kèm số slot trống từ hôm nay | HT-API-06, HT-BR-13 |
| 2 | Patient | Xem slot còn trống của một bác sĩ theo ngày | Chỉ slot `available` có ngày từ hôm nay (ngày UTC) | HT-API-07, HT-BR-12 |
| 3 | Patient | Đặt lịch (trực tiếp hoặc online) | Lịch hẹn `booked` và slot `booked` trong cùng giao dịch; slot đã đặt -> 409 | HT-API-12, HT-BR-05, 06, 07 |
| 4 | Staff | Xác nhận lịch | `booked` -> `confirmed`; không gửi thông báo nào | HT-API-15, HT-BR-10 |
| 5 | Patient hoặc Staff | Hủy lịch (patient chỉ hủy lịch của mình) | Lịch `cancelled`, slot về `available` trong cùng giao dịch; hủy được cả lịch `confirmed` | HT-API-16, HT-BR-09, HT-GAP-19 |
| 6 | Staff | Chặn giờ hoặc mở lại slot | Slot chuyển giữa `available` và `booked`; không mở lại slot còn lịch hoạt động (409) | HT-API-11, HT-BR-15, 16 |
| 7 | Hệ thống | Sau khi slot về `available` | Không làm gì thêm; slot chỉ xuất hiện lại trong danh sách tìm kiếm, ai đặt trước thì được | HT-BR-12; `01-pham-vi-va-boi-canh.md` §4 |

Hệ thống hiện **không có**: danh sách chờ, đề xuất khung giờ, đổi lịch, thông báo dưới mọi hình thức, tác vụ nền, nhật ký thao tác, xử lý múi giờ (`01-pham-vi-va-boi-canh.md` §4).

**b) Quy trình thủ công của nhân viên khi có slot trống (ngoài hệ thống)**

| Bước | Hành động | Cách làm hiện tại | Ghi chú | Nguồn |
| ---: | --- | --- | --- | --- |
| 1 | Phát hiện slot trống (bệnh nhân hủy, bác sĩ đổi lịch làm việc, bệnh viện điều chỉnh kế hoạch) | Xem màn hình Lịch hẹn / Lịch làm việc của staff | Không có cảnh báo khi slot trống | WB-2 Business Problem; HT-API-09, 14 |
| 2 | Rà soát danh sách chờ | Ngoài hệ thống | MedBook không có danh sách chờ; hình thức lưu hiện tại: Cần xác nhận | WB-2; `01` §4 |
| 3 | So sánh từng bệnh nhân | Thủ công | Tiêu chí so sánh không được ghi lại | WB-2 |
| 4 | Liên hệ từng người | Gọi điện hoặc nhắn tin | Tuần tự, từng người một | `yeu-cau-chuc-nang-moi.md` |
| 5 | Xử lý phản hồi | Thủ công | Trong lúc liên hệ, slot vẫn `available`, người khác có thể đặt trước | Suy ra từ HT-BR-05, 12 |
| 6 | Cập nhật lịch khám | Bệnh nhân tự đặt trên ứng dụng | Staff không đặt lịch thay bệnh nhân được (403); chỉ chặn giờ được, không tạo lịch hẹn. Cách làm thực tế: Cần xác nhận | HT-BR-03, HT-BR-16 |
| 7 | Thông báo | Ngoài hệ thống | Hệ thống không có thông báo | `01` §4 |

### 1.3 Pain points theo stakeholder

| ID | Stakeholder | Pain point | Nguồn |
| --- | --- | --- | --- |
| P-01 | Patient (đang chờ) | Chờ lâu dù có slot trống; chỉ biết có slot khi được gọi hoặc tự vào xem | WB-2; `01` §4 |
| P-02 | Patient (đang chờ) | Thứ tự được mời không minh bạch, phụ thuộc người gọi | Suy ra từ WB-2 ("dễ xảy ra sai sót khi điều phối") |
| P-03 | Medical Staff | Rà soát, so sánh, liên hệ từng người thủ công; khối lượng tăng vào giai đoạn cao điểm | WB-2 |
| P-04 | Medical Staff | Dễ sai sót: bỏ sót người ưu tiên cao, mời người đã có lịch trùng giờ (hệ thống không chặn trùng giờ) | WB-2; HT-GAP-03 |
| P-05 | Medical Staff | Không có dữ liệu danh sách chờ trong hệ thống; không đặt lịch thay bệnh nhân được | `01` §4; HT-BR-03 |
| P-06 | Bác sĩ | Khung giờ khám bị bỏ trống, lãng phí công suất khám; không thao tác trong hệ thống nên không chủ động lấp slot | WB-2; `01` §2. Ý kiến trực tiếp của bác sĩ: Cần xác nhận |
| P-07 | Ban quản lý bệnh viện | Tỷ lệ sử dụng lịch khám thấp, chất lượng dịch vụ không ổn định; không có số liệu đo (không có nhật ký thao tác) | WB-2; `01` §4 |

### 1.4 Stakeholders

| Stakeholder | Trong hệ thống | Mức ảnh hưởng | Quan tâm chính | Nguồn |
| --- | --- | --- | --- | --- |
| Patient (bệnh nhân) | Vai trò `patient`, có đăng nhập | Trực tiếp | Được mời khám sớm, phản hồi dễ, dữ liệu riêng tư | `01` §2 |
| Medical Staff (nhân viên điều phối) | Vai trò `staff`, có đăng nhập | Trực tiếp | Giảm thao tác thủ công, kiểm soát danh sách chờ và mức ưu tiên | `01` §2 |
| Bác sĩ | Chỉ là dữ liệu (bảng `doctors`), không đăng nhập | Gián tiếp | Slot của mình được lấp | `01` §2 |
| Ban quản lý bệnh viện (Product Owner) | Không có trong hệ thống | Gián tiếp, chủ sở hữu mục tiêu | Tỷ lệ sử dụng slot, chất lượng dịch vụ, phạm vi phát hành | WB-2 Business Goal |
| Hội đồng chuyên môn (bác sĩ phụ trách) | Không có trong hệ thống | Gián tiếp | Tiêu chí phân loại mức ưu tiên y tế: Cần xác nhận | Suy ra (AI đề xuất): yêu cầu thô nêu tiêu chí "mức độ ưu tiên y tế" (`yeu-cau-chuc-nang-moi.md`) nhưng không nêu ai định nghĩa; stakeholder này là suy luận, Cần xác nhận |
| Software Architect / đội phát triển | Không có trong hệ thống | Gián tiếp | Nguyên tắc I đến VIII, an toàn đồng thời | `10-nguyen-tac-va-rang-buoc.md` |
| Admin | Không tồn tại (chỉ 2 vai trò) | Không áp dụng | Đề bài WB-2 nêu, hệ thống không có | HT-GAP-21; `migrate.js:16` |

### 1.5 Phạm vi thay đổi (AI đề xuất, trước Human checkpoint)

| Hạng mục | Loại thay đổi | Ghi chú |
| --- | --- | --- |
| Danh sách chờ | Thêm mới | Hệ thống chưa có; ai đưa bệnh nhân vào: Cần xác nhận |
| Chọn bệnh nhân khi slot trống | Thêm mới | Điểm kích hoạt khả dĩ: hủy lịch (HT-API-16), mở lại slot (HT-API-11); phạm vi kích hoạt: Cần xác nhận |
| Đề xuất có thời hạn phản hồi, chuyển người kế tiếp | Thêm mới | Cần cơ chế hết hạn; hệ thống chưa có tác vụ nền (`01` §4) |
| Thông báo cho bệnh nhân | Thêm mới | Hệ thống chưa có thông báo; kênh: Cần xác nhận |
| Xử lý xung đột lịch | Thêm mới | Luật trùng giờ chưa có trong code (HT-GAP-03) |
| Luồng tìm, đặt, hủy, xác nhận lịch, quản lý slot | Giữ nguyên, chỉ là điểm tích hợp | 16 endpoint không đổi (Nguyên tắc I) |
| Đổi lịch trực tiếp, Admin, thông báo cho bác sĩ, quản lý bệnh nhân / bác sĩ | Cần xác nhận | Tên chức năng có "Rescheduling" nhưng hệ thống chưa có đổi lịch (HT-GAP-21) |

### 1.6 Giả định và thông tin còn thiếu

| ID | Nội dung | Vì sao quan trọng | Trạng thái | Chuyển sang |
| --- | --- | --- | --- | --- |
| A-01 | "Rescheduling" có gồm đổi lịch trực tiếp (chuyển lịch hẹn sang slot khác) không | Quyết định phạm vi phát hành | Cần xác nhận | Q-01, Q-10 |
| A-02 | "Slot trở nên khả dụng" gồm trường hợp nào: hủy lịch `booked`, hủy lịch `confirmed`, mở lại slot, slot mới tạo, seed | Quyết định điểm kích hoạt | Cần xác nhận | Q-02 |
| A-03 | Mức ưu tiên y tế: bao nhiêu mức, ai gán, theo tiêu chí lâm sàng nào | Tiêu chí chọn chính | Cần xác nhận | Q-03, Q-07 |
| A-04 | Cách kết hợp ưu tiên y tế, thời gian chờ, phù hợp chuyên khoa / bác sĩ; xử lý khi bằng nhau | Tránh tự đặt thứ tự chọn (Nguyên tắc VI) | Cần xác nhận | Q-04, Q-05, Q-06 |
| A-05 | Ai đưa bệnh nhân vào danh sách chờ; mỗi bệnh nhân được bao nhiêu mục | Quyền actor, chống trùng | Cần xác nhận | Q-08, Q-09 |
| A-06 | X phút là bao nhiêu, có cấu hình được không | Hạn phản hồi | Cần xác nhận | Q-13, Q-14 |
| A-07 | Kênh thông báo; "tất cả các bên" gồm ai | Hệ thống chưa có thông báo | Cần xác nhận | Q-22, Q-23, Q-24 |
| A-08 | Luật "không đặt hai lịch trùng giờ" có áp dụng cho chức năng mới không (đề bài nói có, code không có) | Xung đột lịch | Cần xác nhận | Q-19, Q-20, Q-21 |
| A-09 | Múi giờ chuẩn để tính hạn phản hồi và khoảng cách tới giờ khám (server chạy UTC, giờ slot không kèm múi giờ) | Tính thời gian có thể lệch 7 giờ (HT-GAP-23) | Cần xác nhận (Human bổ sung) | Q-16 |
| A-10 | Slot sắp tới giờ khám có còn được đề xuất không | Bệnh nhân không kịp đến khám | Cần xác nhận (Human bổ sung) | Q-15 |
| A-11 | Mục tiêu số và số liệu nền: tỷ lệ slot bỏ trống, thời gian điều phối hiện tại | Đo Success Criteria nghiệp vụ; hệ thống không có nhật ký thao tác | Cần xác nhận | Q-27, Q-28 |

---

## 2. Đối chiếu hiện trạng: đề bài WB-2 so với hệ thống thật

Đoạn "Hiện trạng hệ thống" của đề bài WB-2 mô tả một số chức năng và luật mà code không có (HT-GAP-21, mức High). Tài liệu này lấy Current System Context (`context/boi-canh-chung/`, suy ngược từ code, có chạy thử) làm sự thật; câu nào của đề bài không khớp code thì không được dùng làm "luật hiện có" hay "chức năng tái sử dụng".

| Đề bài WB-2 nói | Hệ thống thật | Bằng chứng | Cách xử lý trong tài liệu này |
| --- | --- | --- | --- |
| Chức năng "Đổi lịch"; luật "Nhân viên có thể đổi lịch" | Không có; chỉ hủy rồi đặt lại | HT-GAP-21; `01` §4 | Không coi là chức năng có sẵn; đổi lịch trực tiếp ghi Out of Scope (D-23) |
| Chức năng "Thông báo lịch khám"; bước "Thông báo" trong quy trình | Không có thông báo dưới mọi hình thức | HT-GAP-21; `01` §4 | Thông báo là phần xây mới, chỉ trong ứng dụng (D-07) |
| Luật "Lịch đã xác nhận phải thông báo cho bác sĩ" | Không có; bác sĩ không đăng nhập | HT-GAP-21 | Không dùng làm luật hiện có; thông báo cho bác sĩ ghi Out of Scope (D-23) |
| Luật "Một bệnh nhân không được đặt hai lịch trùng giờ" | Không có; đã đặt được hai lịch cùng giờ ở hai bác sĩ khác nhau (Probe) | HT-GAP-03 | Không dùng làm luật hiện có; kiểm trùng giờ là luật MỚI, chỉ áp dụng khi lọc ứng viên (BR-03 d); luồng đặt trực tiếp giữ nguyên |
| Actor "Admin" | Chỉ `patient` và `staff` | HT-GAP-21; `01` §2 | Không dùng actor Admin |
| Chức năng "Quản lý bệnh nhân", "Quản lý bác sĩ" | Không có thêm / sửa; bệnh nhân do seed nạp, bác sĩ chỉ đọc | HT-GAP-21 | Dùng dữ liệu bệnh nhân, bác sĩ hiện có; không mở rộng |
| Quy trình "Hệ thống kiểm tra -> Xác nhận -> Thông báo" | Kiểm tra slot trống khi đặt có (HT-BR-05); xác nhận là thao tác thủ công của staff (HT-BR-10); không có thông báo | `02-quy-tac-nghiep-vu.md`; `01` §4 | Quy trình mô tả theo code ở mục 1.2 a |
| Quy trình hủy "Nhân viên gọi điện -> Tìm bệnh nhân khác -> Đổi lịch -> Thông báo" | Toàn bộ nằm ngoài hệ thống; staff không đặt lịch thay bệnh nhân | HT-BR-03; `01` §4 | Mô tả là quy trình thủ công ở mục 1.2 b; là pain point chính |
| Các luật đặt, hủy, xác nhận, mở lại slot, chỉ 2 vai trò | Có | HT-BR-05 đến 10, HT-BR-15 | Dùng làm luật hiện có; luật mới không được mâu thuẫn |

Tổng hợp theo `08-khoang-trong.md` §2: 20 dòng đối chiếu gồm 11 dòng đúng, 3 dòng đúng một phần, 6 dòng không đúng với code.

---

## 3. Business Problem Canvas

Canvas do AI lập từ mục 1 và mục 2, đã cập nhật theo Human checkpoint (mục 4).

**Canvas cập nhật sau Bước 2.** Bản đầu tiên (trước Bước 2) ghi mọi điểm chưa rõ là "Cần xác nhận" (giả định A-01 đến A-11). Sau khi Clarification Log có câu trả lời, các ô dưới đây được cập nhật bằng mã `D-xx`; câu hỏi và câu trả lời gốc ở `BusinessRules.md` mục 2:

| Ô của Canvas | Quyết định dùng |
| --- | --- |
| In Scope | D-01 đến D-10, D-15 đến D-22, D-25, D-26, D-29, D-34 |
| Out of Scope | D-05, D-07, D-13, D-14, D-18, D-19, D-23 |
| Success Criteria (và bảng 3.1) | D-01, D-03, D-05, D-07, D-09, D-10, D-12, D-16, D-17, D-18, D-22; Q-28 (Open) |
| Business Problem, Pain Points, Business Goal, Stakeholders, Expected Value, Constraints | Không dùng mã D; lấy từ đề bài, yêu cầu thô, Current System Context và constitution |

| Nội dung | Kết quả |
| --- | --- |
| **Business Problem** - Vấn đề nghiệp vụ hiện tại là gì? | Khi một khung giờ khám trở về trống (bệnh nhân hoặc nhân viên hủy lịch, nhân viên mở lại slot), MedBook không có danh sách chờ, không có cơ chế chọn và mời bệnh nhân, không có thông báo (`01` §4). Nhân viên điều phối thủ công ngoài hệ thống (rà soát danh sách chờ, so sánh, gọi điện từng người, xử lý phản hồi), trong khi slot vẫn mở cho bất kỳ ai đặt. Hệ quả: khung giờ bị bỏ trống, bệnh nhân chờ lâu, khối lượng việc của nhân viên tăng, điều phối dễ sai sót, chất lượng dịch vụ không ổn định (WB-2). |
| **Pain Points** - Những khó khăn chính của bệnh nhân, nhân viên y tế và bác sĩ? | Patient: chờ lâu dù có slot trống; không được báo khi có slot; thứ tự mời không minh bạch (P-01, P-02).<br>Medical Staff: thao tác thủ công nhiều bước, quá tải giờ cao điểm; dễ mời nhầm người đã có lịch trùng giờ hoặc bỏ sót người ưu tiên cao; không có dữ liệu danh sách chờ trong hệ thống, không đặt lịch thay bệnh nhân được (P-03 đến P-05).<br>Bác sĩ: khung giờ bị bỏ trống, lãng phí công suất khám (P-06; ý kiến trực tiếp: Cần xác nhận). |
| **Business Goal** - Bệnh viện muốn đạt được điều gì? | Xây dựng chức năng Dynamic Appointment Rescheduling & Waiting List Management để: tự động xác định bệnh nhân phù hợp; đề xuất khung giờ phù hợp; giảm thời gian điều phối; tăng tỷ lệ sử dụng lịch khám; cải thiện trải nghiệm bệnh nhân (WB-2; G-01 đến G-06). |
| **Stakeholders** - Những bên nào bị ảnh hưởng? | Trực tiếp: Patient, Medical Staff (2 vai trò có đăng nhập).<br>Gián tiếp: Bác sĩ (dữ liệu, không đăng nhập); Ban quản lý bệnh viện (Product Owner); Hội đồng chuyên môn (tiêu chí ưu tiên y tế); Software Architect / đội phát triển.<br>Không áp dụng: Admin (không tồn tại, HT-GAP-21). |
| **Expected Value** - Chức năng mới mang lại giá trị gì? | Slot trống được mời lại tự động ngay khi phát sinh, giảm khung giờ bỏ trống.<br>Nhân viên không phải gọi điện từng người; chỉ quản lý danh sách chờ và mức ưu tiên.<br>Bệnh nhân ưu tiên cao được khám sớm hơn; thứ tự chọn nhất quán, giải thích được.<br>Luồng đặt lịch đang chạy không bị phá; mỗi đề xuất có trạng thái để theo dõi. |
| **In Scope** - Những nội dung nằm trong phạm vi thay đổi | - Nhân viên thêm bệnh nhân vào danh sách chờ theo chuyên khoa (tùy chọn bác sĩ cụ thể), gán mức ưu tiên urgent / high / normal; tối đa một mục chờ đang hoạt động mỗi chuyên khoa (D-02, D-19, D-20).<br>- Nhân viên gỡ bệnh nhân khỏi danh sách chờ khi không còn nhu cầu (vòng đời mục chờ, D-29).<br>- Tự động chọn ứng viên khi slot về trống do hủy lịch hẹn đang hoạt động hoặc nhân viên mở lại slot, theo điều kiện và thứ tự đã chốt (D-03 đến D-06, D-10, D-15, D-16, D-25).<br>- Bệnh nhân xem đề xuất trong ứng dụng, chấp nhận (chọn hình thức khám) hoặc từ chối trong thời hạn 15 phút; quá hạn thì đề xuất tự hết hiệu lực và chuyển người kế tiếp (D-01, D-07, D-08, D-09, D-17, D-26).<br>- Xử lý tranh chấp slot giữa đề xuất và đặt trực tiếp: khi đồng thời, đúng một bên giữ được slot; đề xuất của slot đã có chủ hết hiệu lực (D-18, D-34).<br>- Nhân viên xem danh sách chờ và trạng thái đề xuất; chỉ bệnh nhân sở hữu mới xem và phản hồi được đề xuất của mình (D-22).<br>- Múi giờ chuẩn Asia/Ho_Chi_Minh cho mọi phép tính thời gian (D-21). |
| **Out of Scope** - Những nội dung chưa xử lý trong phiên bản này | Won't (current release):<br>- Đổi lịch trực tiếp; bác sĩ đổi lịch hàng loạt; vai trò Admin; đăng nhập cho bác sĩ; thông báo cho bác sĩ (D-23).<br>- SMS, email, push (D-07).<br>- Bệnh nhân tự đăng ký vào danh sách chờ (D-19).<br>- Lịch sử từ chối / hết hạn cho nhân viên (D-13); trạng thái đã đọc / chưa đọc (D-14).<br>- Kích hoạt từ slot mới tạo hoặc dữ liệu seed (D-05).<br>- Sửa 16 endpoint hiện có, kể cả thêm kiểm tra trùng giờ vào luồng đặt trực tiếp (D-18, Nguyên tắc I).<br>- Quản lý bệnh nhân / bác sĩ; xác thực thật; sửa các HT-GAP không liên quan. |
| **Constraints** - Các ràng buộc cần tuân thủ | - Nguyên tắc I: giữ nguyên 16 endpoint (HT-API-01 đến 16), 14 test cũ luôn xanh; chỉ thêm endpoint mới.<br>- II: không thêm dependency runtime ngoài `express`, `pg`; chạy bằng một lệnh `docker compose up`.<br>- III: route -> service -> repository; service không gọi service khác.<br>- IV: SQL thuần, tham số hóa.<br>- V: thay đổi trạng thái slot phải an toàn khi có thao tác đồng thời (HT-GAP-10).<br>- VI: mọi luật có mã và nguồn quyết định; thiếu thì ghi Cần xác nhận.<br>- VII: tài liệu trước, code sau. VIII: kiểm thử suy từ Acceptance Criteria, có test đồng thời.<br>- Mức bảo vệ của test hiện có: 3 trong 16 quy tắc hiện có không có test nào bảo vệ, 9 chỉ được bảo vệ một phần (`09-truy-vet.md` §1; README §5), nên "14 test cũ xanh" là bảo đảm yếu; luật hiện có mà tính năng chạm tới cần test bổ sung.<br>- Kỹ thuật: Node.js 20, Express 4, PostgreSQL 16, frontend thuần; xác thực demo giả mạo được nên kiểm quyền sở hữu ở tầng service (HT-GAP-12); lỗi tiếng Việt, không lộ SQL (HT-GAP-06); seed chạy lại được, không ghi đè dữ liệu người dùng (HT-GAP-01).<br>- Nghiệp vụ: chỉ 2 vai trò `patient`, `staff`; server và DB chạy UTC, giờ slot không kèm múi giờ (HT-GAP-23). |
| **Success Criteria** - Làm thế nào để biết được giải pháp đã thành công | BSC-01 đến BSC-08 (cách đo ở mục 3.1): 100% slot trống hợp lệ có đề xuất cho đúng ứng viên đứng đầu; không cần gọi điện hoặc nhắn tin để tìm người lấp slot; bệnh nhân thấy đề xuất ở lần mở danh sách đề xuất kế tiếp; đề xuất quá hạn được xử lý trong tối đa 60 giây; không slot nào có hơn một lịch hẹn hoặc hơn một đề xuất đang chờ; 100% truy cập đề xuất của người khác bị từ chối; mọi chức năng đang dùng giữ nguyên hành vi; KPI tỷ lệ lấp slot đo được, mục tiêu số: Cần xác nhận (Q-28). |

### 3.1 Đo lường Success Criteria

Mã `BSC-xx` (Business Success Criteria) dùng cho Canvas, tránh trùng với `SC-001` đến `SC-008` của `spec.md`; cột cuối ánh xạ sang SC của spec khi có.

| ID | Tiêu chí | Ngưỡng | Cách đo | Nguồn | SC tương ứng trong `spec.md` |
| --- | --- | --- | --- | --- | --- |
| BSC-01 | Slot trống hợp lệ được đề xuất tự động | 100% trường hợp slot về trống do hủy lịch hoạt động hoặc mở lại, bắt đầu sau ít nhất 30 phút, có ít nhất một ứng viên hợp lệ: có đúng một đề xuất đang chờ cho ứng viên đứng đầu | Test tích hợp suy từ Acceptance Criteria | D-03, D-05, D-10, D-16 | SC-001 |
| BSC-02 | Không cần gọi điện hoặc nhắn tin để tìm người lấp slot | 0 cuộc gọi hoặc tin nhắn để tìm người lấp slot sau khi bệnh nhân đã ở trong danh sách chờ; nhân viên vẫn xác nhận lịch hẹn theo luồng hiện có (D-17) và gỡ mục chờ khi cần | Kiểm thử luồng từ hủy lịch tới chấp nhận đề xuất | G-03; D-17 | SC-001, SC-008 |
| BSC-03 | Bệnh nhân thấy đề xuất | Hiển thị ở lần mở hoặc làm mới danh sách đề xuất kế tiếp sau khi đề xuất được tạo | Test tích hợp trên chức năng xem đề xuất | D-07, D-12 | SC-002 |
| BSC-04 | Đề xuất quá hạn được xử lý | Hết hiệu lực trong tối đa 60 giây sau hạn 15 phút; ứng viên kế tiếp được xét | Test với thời hạn cấu hình rút ngắn | D-01, D-09, D-12 | SC-003 |
| BSC-05 | Toàn vẹn slot khi tranh chấp | Không slot nào có hơn một lịch hẹn hoạt động hoặc hơn một đề xuất đang chờ; khi đặt và chấp nhận đồng thời, đúng một bên giữ được slot | Test đồng thời (Nguyên tắc VIII) | D-16, D-18; HT-BR-07 | SC-004 |
| BSC-06 | Quyền riêng tư | 100% yêu cầu xem hoặc phản hồi đề xuất của người khác bị từ chối | Test tích hợp | D-22 | SC-005 |
| BSC-07 | Không ảnh hưởng hoạt động hiện có | Mọi chức năng đang dùng giữ nguyên hành vi | `npm test` (14/14 test cũ xanh); đối chiếu 16 endpoint; so sánh `package.json` (0 dependency runtime mới) | Nguyên tắc I, II | SC-006 |
| BSC-08 | KPI nghiệp vụ: tỷ lệ slot được lấp lại sau khi trống; thời gian từ lúc slot trống tới khi có lịch hẹn mới | Đo được; mục tiêu số và baseline: Cần xác nhận | Báo cáo sau triển khai từ thời điểm tạo và phản hồi của đề xuất | Q-28 (Open) | Không có |

---

## 4. Human checkpoint

| Câu hỏi checkpoint | Kết luận của Human | Human đã sửa / xác nhận |
| --- | --- | --- |
| Business Context đã phản ánh đúng bài toán chưa? | Đạt, sau một lần sửa | Bản nháp đầu của AI lấy đoạn "Hiện trạng hệ thống" của WB-2 làm nguồn, coi "Đổi lịch", "Thông báo lịch khám", Admin và luật không trùng giờ là có sẵn. Human yêu cầu đối chiếu với `08-khoang-trong.md` (HT-GAP-21, HT-GAP-03), viết lại quy trình hiện tại theo code (mục 1.2 a) và thêm mục 2. Human xác nhận vấn đề cốt lõi: slot trống không được lấp kịp vì điều phối thủ công ngoài hệ thống. |
| Có thông tin nghiệp vụ quan trọng nào AI bỏ sót không? | Có, đã bổ sung | (a) Múi giờ: server UTC, giờ slot không kèm múi giờ (HT-GAP-23), thêm A-09. (b) Hủy lịch `confirmed` cũng trả slot về trống (HT-GAP-19), đưa vào A-02. (c) Slot sát giờ khám, thêm A-10. (d) Staff không đặt lịch thay bệnh nhân (HT-BR-03), nên bước "cập nhật lịch khám" thủ công không có chức năng hỗ trợ, thêm vào mục 1.2 b và P-05. (e) 14 test cũ chỉ bảo vệ một phần luật hiện có: 3 trong 16 quy tắc không có test nào, 9 chỉ được bảo vệ một phần (`09-truy-vet.md` §1), đã ghi vào ô Constraints của Canvas. |
| Có giả định nào cần xác nhận với stakeholder? | Có, A-01 đến A-11 | Toàn bộ chuyển sang Requirement Clarification Log (`BusinessRules.md` mục 2). Không quyết định nào được đưa ra trước khi có câu hỏi tương ứng; In Scope, Out of Scope và Success Criteria của Canvas được cập nhật sau Bước 2 bằng các câu trả lời D-xx (bảng đầu mục 3). Còn cần stakeholder thật: tiêu chí lâm sàng phân loại mức ưu tiên (Q-07), mục tiêu số của KPI (Q-28), ý kiến trực tiếp của bác sĩ về P-06, hình thức lưu danh sách chờ thủ công hiện tại (không chặn phân tích). |
| Business Problem Canvas đã đủ để chuyển sang Requirement Clarification chưa? | Đủ | Bản đầu có 9 ô với nguồn, điểm chưa rõ ghi "Cần xác nhận" (A-01 đến A-11); Constraints khớp Nguyên tắc I đến VIII. Human phê duyệt chuyển sang Bước 2. Sau Bước 2, Canvas được cập nhật (bảng đầu mục 3); Success Criteria có ngưỡng đo được, riêng mục tiêu số của BSC-08 còn Open (Q-28) và không chặn MVP. |
