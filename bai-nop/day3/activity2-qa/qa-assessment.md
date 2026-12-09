# QA Assessment - CT-01 "Thêm và xem danh sách chờ"

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Activity 2 - Bước 4: QA Assessment |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-09 |
| Đầu vào | QA Context (`qa-context.md`: QS, QR, QQ, D3-26); Test Execution Report (`test-execution-report.md`, số liệu cuối ở mục 10); Test Analysis Report (`test-analysis-report.md`: DF-01 đến DF-04, RT-01 đến RT-05, OI, IC, D3-29, D3-30); Development Handoff (`development-handoff.md`: HD5-01, KI-01 đến KI-14) |
| Đầu ra | File này: tổng hợp bằng chứng kiểm thử, mức xác minh từng BR và AC, rủi ro còn lại, khuyến nghị và quyết định đề xuất `HQA-01` |
| Bước kế tiếp | Trình bày Deliverables của Activity 2 (phụ lục A); thực hiện điều kiện của `HQA-01` trước giai đoạn phát hành |

**Quy ước**

- Mục 1 đến 6 là **AI đề xuất** (AI đóng vai QA Lead tổng hợp bằng chứng). Mục 7 là **Human Decision**. Điểm không có
  nguồn được ghi **Cần xác nhận**.
- Phạm vi đánh giá là phần chức năng đã kiểm thử: CT-01 (US-01 phần thêm và xem; API-01, API-02, ENT-01), không phải
  toàn bộ feature (US-02 đến US-06, CT-02 đến CT-10 chưa hiện thực; `qa-context.md:93`).
- Mã mới: `RK-xx` (rủi ro còn lại), `RC-xx` (khuyến nghị), `HQ4-xx` (Human Decision Bước 4), `HQA-01` (quyết định
  cuối cùng về mức sẵn sàng). Các mã khác giữ nguyên nguồn.
- Phiên bản đánh giá: nhánh `feature/waitlist`, HEAD `de48ace` cộng thay đổi D3-27 và test QA chưa commit. Số liệu
  theo `test-execution-report.md:319-331`, kiểm chứng lại ở `test-analysis-report.md` mục 1.
- Trạng thái xác minh: **Đã xác minh** (có ít nhất một kịch bản QA hoặc test hiện có đạt, theo tiêu chí kết thúc ở
  `qa-context.md:221`); **Đã xác minh (phần CT-01)** (vế còn lại thuộc task khác); **Đã xác minh một phần** (chính
  phần CT-01 còn khoảng trống bằng chứng).

**Prompt đã dùng** (prompt gợi ý của workbook, điền đầu vào cụ thể)

```text
Bạn là một QA Lead chịu trách nhiệm đánh giá kết quả Quality Assurance của feature.
Dựa trên:
- QA Context (bai-nop/day3/activity2-qa/qa-context.md: QS-01..QS-11, QR-01..QR-12, QQ-01..QQ-07, D3-26)
- Test Execution Report (test-execution-report.md: TS-01..TS-30; số liệu cuối ở mục 10)
- Test Analysis Report (test-analysis-report.md: DF-01..DF-04, RT-01..RT-05, OI-01..OI-09, D3-29, D3-30)
- Development Handoff (bai-nop/day3/activity1-development/development-handoff.md: HD5-01, KI-01..KI-14)
Hãy tổng hợp kết quả kiểm thử và đánh giá chất lượng của feature.
Đối với từng Business Rule hoặc Acceptance Criteria đã được kiểm thử, hãy chỉ rõ:
- Đã được xác minh hay chưa.
- Bằng chứng kiểm thử liên quan.
- Những rủi ro hoặc hạn chế còn tồn tại.
Cuối cùng, hãy đưa ra một trong các khuyến nghị sau:
- Ready for Next Stage
- Ready with Known Risks
- Not Ready
Giải thích rõ căn cứ cho khuyến nghị và các vấn đề cần được xử lý tiếp theo (nếu có).
```

**Trả lời năm câu hỏi của workbook**

| Câu hỏi | Trả lời ngắn | Mục |
| --- | --- | --- |
| BR và AC đã được xác minh đến mức nào? | AC-1.1 đến AC-1.7 (phần CT-01): 7/7 đã xác minh ở hai mức kiểm thử; BR-02, BR-03 c, BR-04, BR-14 (phần CT-01) đã xác minh; FR-025, NFR-01 xác minh một phần | 3 |
| Những loại kiểm thử nào đã được thực hiện? | Integration Testing (13 kịch bản), API Testing black-box trên máy chủ thật (17 kịch bản), cộng 50 test của nhóm phát triển và thăm dò ở Bước 3; không có E2E (D3-26) | 2 |
| Những rủi ro hoặc hạn chế nào còn tồn tại? | RK-01 đến RK-09; không rủi ro nào ở mức chặn; cao nhất là phiên bản chưa commit, chưa chạy CI | 4 |
| Những nội dung nào chưa được kiểm thử? | Môi trường CI `postgres:16`, migration nâng cấp, nhánh 500 trên máy chủ thật, hiệu năng, hồi quy tự động cho endpoint cũ, phần ngoài CT-01 | 2.3 |
| Feature đã sẵn sàng cho giai đoạn tiếp theo chưa? | AI đề xuất **Ready with Known Risks** cho phần CT-01, kèm hai điều kiện RC-01, RC-02 | 6 |

---

## 1. QA Summary

| Hạng mục | Kết quả | Nguồn |
| --- | --- | --- |
| Quality Gate đầu vào | HD5-01 PASS - Ready for QA (nhóm xác nhận 2026-12-09) | `development-handoff.md:215-216` |
| Loại kiểm thử | Integration Testing và API Testing black-box; không E2E | D3-26 (`qa-context.md:253`) |
| Kịch bản QA | 30/30 Pass sau khi sửa DF-01 (lần đầu 28/30) | `test-execution-report.md:219-227`, `:330` |
| `npm test` | 63/63, giống nhau qua 3 lần; kiểm chứng lại lần 4 ở Bước 3: 63/63 | `test-execution-report.md:325`; `test-analysis-report.md` mục 1 |
| Black-box trên máy chủ thật | 16/16 pha chính, 1/1 sau khởi động lại; log không có dòng lỗi | `test-execution-report.md:327` |
| Lint | `eslint .` mã thoát 0 | `test-execution-report.md:326` |
| Defects | DF-01 Medium: đã sửa, có test hồi quy; DF-03 Low: Known Issue; DF-02: Anomaly; DF-04 Low: đã sửa theo D3-29 (b), có test hồi quy RT-02, RT-03. Đang mở: 0 Critical, 0 High, 0 Medium, 0 Low | `test-analysis-report.md` mục 2.2 |
| Acceptance Criteria | 7/7 AC trong phạm vi đã xác minh | Mục 3 |
| Rủi ro còn lại | 9 rủi ro (RK-01 đến RK-09), không rủi ro chặn | Mục 4 |
| Khuyến nghị của AI | **Ready with Known Risks** (HQA-01, nhóm đã xác nhận ngày 2026-12-09) | Mục 6 |

## 2. Test Coverage Summary

### 2.1 Loại kiểm thử đã thực hiện

| Loại | Thực hiện | Số test | Môi trường | Kết quả cuối | Nguồn |
| --- | --- | ---: | --- | --- | --- |
| Unit Testing | Nhóm phát triển | 18 (U-01 đến U-18) | Repository giả lập | 18/18; độ phủ `waitingListService.js` 100% dòng, nhánh, hàm | `development-handoff.md:133-136` |
| Integration Testing | Nhóm phát triển | 18 (I-01 đến I-18) | PostgreSQL thật, trong tiến trình | 18/18 | `development-handoff.md:133-137` |
| Hồi quy endpoint cũ | Có sẵn | 14 | Như trên | 14/14 | `tests/api.test.js:47-191` |
| Integration Testing | QA | 13 (TS-01 đến TS-13) | PostgreSQL 16 thật, CSDL riêng, trong tiến trình | 13/13 | `tests/waitlist.qa.test.js`; `test-execution-report.md:325` |
| API Testing black-box | QA | 17 (TS-14 đến TS-30) | `node server.js` thật, CSDL mới, khởi động lại thật | 17/17 | `tests/qa/waitlist-api-smoke.js`; `test-execution-report.md:327` |
| Thăm dò phân tích | QA | 32 yêu cầu (8 header x 4 endpoint) | Trong tiến trình, CSDL tạm | 0 phản hồi 500, 0 log lỗi | `test-analysis-report.md` mục 3.2 |
| End-to-End | Không thực hiện | 0 | - | - | D3-26: CT-01 không có giao diện |
| Hiệu năng, tải | Không thực hiện | 0 | - | - | QS-10; QQ-01 |

### 2.2 Độ phủ theo rủi ro ưu tiên của QA Context

| QR | Mức | Bằng chứng | Kết quả |
| --- | --- | --- | --- |
| QR-01 Trùng mục khi đồng thời | Cao | TS-07 (10 yêu cầu), TS-08; I-05 | Đã phủ |
| QR-02 Vị trí hàng chờ bị thao túng | Cao | TS-02, TS-10, TS-11 | Đã phủ |
| QR-03 Lộ dữ liệu, sai phân quyền | Cao | TS-01, TS-06, TS-19 | Đã phủ |
| QR-04 Nhánh 401 | Trung bình | TS-04, TS-05, TS-23, TS-29 | Đã phủ; phát hiện và đóng DF-01 |
| QR-05 Thông báo lỗi không an toàn | Trung bình | TS-05, TS-25, TS-26, TS-29 | Đã phủ; DF-03 là Known Issue |
| QR-06 Thứ tự kiểm lỗi | Trung bình | TS-03 | Đã phủ |
| QR-07 Môi trường thật | Trung bình | TS-14 đến TS-24 | Đã phủ trên `postgres:16-alpine`; CI `postgres:16` và migration nâng cấp chưa phủ |
| QR-08 Ràng buộc ENT-01 | Trung bình | TS-09, TS-12 | Đã phủ (tiền điều kiện bằng SQL, QQ-03) |
| QR-09 Khởi động lại | Thấp | TS-13, TS-30 | Đã phủ |
| QR-10 Kiểm nhầm phần ngoài phạm vi | Thấp | TS-22, TS-27 | Đã phủ (chỉ kiểm ranh giới) |
| QR-11 Mất dữ liệu CSDL ứng dụng | Thấp | Quy trình: CSDL riêng, `DATABASE_URL` tường minh | Đã kiểm soát; CSDL `medbook` không bị đụng tới (`test-execution-report.md:217`, `:328`) |
| QR-12 Tiêm SQL | Thấp | TS-28 | Đã phủ |

### 2.3 Nội dung chưa được kiểm thử

| Nội dung | Lý do | Rủi ro liên quan |
| --- | --- | --- |
| Phần ngoài CT-01: vế slot của AC-1.2, phần gỡ của AC-1.7, AC-5.x, AC-6.x, API-03 đến API-06 | Ngoài phạm vi (QS-08) | KI-05, KI-06 |
| `npm test` trên CI `postgres:16`; PostgreSQL không có ICU | Chưa chạy CI; chỉ có image alpine cục bộ | RK-01, RK-03 |
| Migration nâng cấp từ CSDL có dữ liệu trước CT-01 | Chỉ kiểm CSDL trống và chạy lại | RK-04 |
| Nhánh 500 trên máy chủ thật (CSDL mất kết nối) | Không dừng container dùng chung | RK-05 |
| Hồi quy tự động cho 13 endpoint cũ sau bản sửa DF-01 | Ngoài QS-07; mới có thăm dò | RK-02 |
| Hiệu năng; nhiều tiến trình máy chủ; RR-06 | Không có ngưỡng; kiến trúc một tiến trình; không có endpoint xóa tham chiếu | RK-08, RK-09 |

## 3. Acceptance Criteria Verification

| Mã | Nội dung kiểm (phần CT-01) | Kết quả | Bằng chứng QA | Bằng chứng phát triển | Rủi ro, hạn chế còn lại |
| --- | --- | --- | --- | --- | --- |
| AC-1.1 | Thêm An vào Tim mạch mức `urgent`, không bác sĩ; mục `active` đủ thông tin, có trong danh sách | Đã xác minh | TS-01, TS-02, TS-14, TS-20 | I-01; U-09, U-14 | KI-01: `pendingOffer` luôn `null`; collation ICU mới kiểm trên image alpine (RK-03) |
| AC-1.2 | Thêm với bác sĩ Tuấn: mục ghi bác sĩ chỉ định | Đã xác minh (phần CT-01) | TS-15, TS-01 | I-02, I-16; U-10 | Vế "chỉ slot của bác sĩ Tuấn phù hợp" thuộc CT-02 (KI-06) |
| AC-1.3 | Mục thứ hai ở chuyên khoa khác được tạo | Đã xác minh | TS-06, TS-08 | I-03 | Không |
| AC-1.4 | Thêm lần nữa, kể cả đồng thời: một mục `active`, 409 tiếng Việt | Đã xác minh | TS-07, TS-09, TS-16, TS-30 | I-04, I-05; U-11 | Đồng thời chỉ kiểm trong một tiến trình; 409 dựa vào tên chỉ mục (`waitingListService.js:10-11`) nên migration nâng cấp cần kiểm (RK-04) |
| AC-1.5 | Thiếu trường hoặc `priority` sai: 400 chỉ rõ trường, không tạo mục | Đã xác minh | TS-03, TS-24, TS-25 | I-06, I-07; U-02, U-03 | Body JSON sai cú pháp trả thông báo tiếng Anh (DF-03, RK-06) |
| AC-1.6 | Tham chiếu không tồn tại hoặc bác sĩ khác chuyên khoa: từ chối, không lộ chi tiết | Đã xác minh | TS-03, TS-17, TS-18, TS-28 | I-08, I-09, I-17; U-04 đến U-08 | KI-12 (RR-06) chưa tạo được tình huống (RK-09) |
| AC-1.7 | Bệnh nhân thêm hoặc xem: 403 `Không đủ quyền` | Đã xác minh (phần CT-01) | TS-19, TS-27 | I-10; U-01, U-13 | Phần gỡ thuộc CT-07 (KI-05); xác thực demo giả mạo được (KI-13, constitution chấp nhận) |
| BR-02 | Chỉ nhân viên thêm; đúng ba mức; tối đa một mục `active` mỗi bệnh nhân mỗi chuyên khoa, kể cả đồng thời; không có endpoint sửa | Đã xác minh (phần CT-01) | TS-03, TS-06 đến TS-09, TS-16, TS-24, TS-27, TS-30 | I-01, I-03 đến I-07; U-01 đến U-03, U-09, U-11 | Vế "nhân viên gỡ được mục chờ" thuộc CT-07; thêm lại sau khi đóng dùng tiền điều kiện SQL (TS-09) |
| BR-03 (c) | Bác sĩ chỉ định thuộc chuyên khoa đã chọn (khi thêm) | Đã xác minh (phần CT-01) | TS-03, TS-17 | I-09; U-07 | Phần lọc ứng viên khi có slot thuộc CT-02 |
| BR-04 | Thời điểm vào do máy chủ ghi; danh sách theo tên chuyên khoa, hạng ưu tiên, `createdAt`, `id` | Đã xác minh (phần CT-01) | TS-02, TS-10, TS-11, TS-20 | I-01, I-12, I-18 | Thứ tự chọn ứng viên của Offer Engine thuộc CT-02; DF-02 không ảnh hưởng |
| BR-14 | Chỉ nhân viên xem danh sách chờ; chỉ tên, số điện thoại bệnh nhân | Đã xác minh (phần CT-01) | TS-01, TS-06, TS-19 | I-10; U-01, U-13 | Phần đề xuất thuộc CT-02 trở đi |
| BR-01, BR-13 | Thêm mục chờ không kích hoạt Offer Engine, không chạm slot, lịch hẹn (D3-06) | Đã xác minh | Không có kịch bản riêng (QS-06 chỉ kiểm ranh giới) | I-14 | KI-02: thêm mục không xét lại slot đang trống |
| FR-025, NFR-06 | Thông báo lỗi tiếng Việt, không lộ chi tiết; lỗi không lường trước là 500 `Lỗi máy chủ` | Đã xác minh một phần | TS-03, TS-05, TS-26, TS-28, TS-29 | I-08, I-15; U-12, U-17, U-18 | DF-03 (đã chấp nhận); nhánh 500 trên máy chủ thật chưa kiểm (RK-05) |
| Hợp đồng 401 | Thiếu hoặc sai `X-Demo-User-Id` trả 401 (`contracts/README.md:34-35`) | Đã xác minh sau khi sửa DF-01 | TS-04, TS-05, TS-23, TS-29; RT-01 đến RT-03 | I-11 | Không còn: DF-04 đã sửa (mục 8) |
| Hợp đồng API-02 | Lọc `status`, `specializationId`; 400 `Trạng thái mục chờ không hợp lệ` | Đã xác minh | TS-10, TS-21, TS-22 | I-13; U-15, U-16 | KI-03, KI-07 theo quyết định |
| NFR-01 | 16 endpoint cũ không đổi; 14/14 test cũ đạt | Đã xác minh, trừ ngoại lệ đã duyệt (mục 8) | RT-01 (13 endpoint dùng `demoAuth`), RT-02, RT-04 trong `npm test`; thăm dò Bước 3 | 14/14 `tests/api.test.js` | Lệch có chủ đích theo D3-27: header ngoài khoảng integer 500 -> 401 (ghi vào `contracts/README.md`) |
| Constitution | Khởi động lại không ghi đè mục chờ | Đã xác minh | TS-13, TS-30 | Không có | Không |
| AC-6.1 (vế "thêm lại", API-01) | Thêm lại sau khi mục cũ `removed` | Đã xác minh một phần | TS-09 (tiền điều kiện SQL) | Không có | Đường chuyển trạng thái thật thuộc CT-04, CT-07 |

## 4. Remaining Risks

| Mã | Rủi ro còn lại | Mức | Căn cứ | Xử lý đề xuất |
| --- | --- | --- | --- | --- |
| RK-01 | Phiên bản đạt 30/30 (gồm bản sửa mã xác thực dùng chung, làm sau HD5-01) chưa commit và chưa chạy CI: kết quả chưa tái lập được trên một mã commit. **Đã đóng** sau RC-01, RC-02 (mục 8) | Trung bình | OI-03 (`test-analysis-report.md` mục 6.1) | RC-01, RC-02 |
| RK-02 | Hồi quy của 13 endpoint cũ sau bản sửa DF-01 chỉ có bằng chứng thăm dò, chưa nằm trong `npm test` | Thấp | `test-analysis-report.md` mục 3.2; NFR-01 | **Đã đóng**: RT-01 đến RT-04 trong `npm test` (D3-30, mục 8) |
| RK-03 | CSDL triển khai khác image đã kiểm (CI `postgres:16`, PostgreSQL không ICU): API-01, API-02 trả 500 nếu thiếu `vi-x-icu`. Đã kiểm: image `postgres:16` của CI có `vi-x-icu` (mục 8); còn rủi ro với CSDL triển khai ngoài hai image đã kiểm | Thấp (hạ từ Trung bình) | KI-11; QQ-07; `.github/workflows/ci.yml:14` | RC-02 |
| RK-04 | Migration nâng cấp trên CSDL có dữ liệu trước CT-01 chưa kiểm | Thấp | `test-execution-report.md:275`; OI-06 | RC-06 |
| RK-05 | Nhánh 500 (CSDL mất kết nối) chỉ kiểm trong tiến trình (I-15) | Thấp | `test-execution-report.md:273`; OI-07 | Chấp nhận |
| RK-06 | Lỗi của `express.json()` trả thông báo tiếng Anh, lệch FR-025 | Thấp | DF-03; KI-04; D3-17, D3-24 | RC-05 (backlog) |
| RK-07 | Thông báo 401 đổi ở header `-2147483648` trên mọi endpoint dùng `demoAuth` | Thấp | DF-04 | **Đã đóng**: sửa theo D3-29 (b) (mục 8) |
| RK-08 | Hiệu năng chưa có ngưỡng; API-02 không phân trang (KI-10) | **Cần xác nhận** | QQ-01; NFR-13 | RC-06 |
| RK-09 | Known Issues kế thừa đã chấp nhận: KI-01, KI-02, KI-12 (RR-06), KI-13 (xác thực demo giả mạo được, endpoint cũ lộ thông báo PostgreSQL ở lỗi 500 khác); đồng thời nhiều tiến trình chưa kiểm | Thấp | `development-handoff.md:159-172` | Theo quyết định đã có |

## 5. Recommendations

| Mã | Việc cần làm | Thời điểm | Liên quan |
| --- | --- | --- | --- |
| RC-01 | Commit bản sửa DF-01 và mã test QA trên nhánh `feature/waitlist` (nhóm quyết định thời điểm và nội dung commit) | **Điều kiện** trước giai đoạn tiếp theo | RK-01 |
| RC-02 | Chạy RT-05: CI (`postgres:16`) và TS-14 đến TS-30 trên máy chủ thật với phiên bản đã commit; nếu có test hỏng thì đánh giá lại (có thể thành Not Ready) | **Đã thực hiện** (mục 8): chạy trên máy và trên GitHub Actions (PR #2, 69/69) | RK-01, RK-03 |
| RC-03 | Quyết định D3-29, D3-30; nếu chọn bổ sung, thêm RT-01 đến RT-04 và chạy lại `npm test` | **Đã thực hiện** (mục 8) | RK-02, RK-07 |
| RC-04 | Đồng bộ tài liệu: OI-04, IC-01 đến IC-05; ghi D3-26 đến D3-30, HQ1 đến HQ4 và HQA-01 vào bản tổng hợp quyết định | **Đã thực hiện** (mục 8) | `test-analysis-report.md` mục 6 |
| RC-05 | Giữ DF-03 cùng RV-08, KI-13 trong hạng mục backlog D3-17 (bộ xử lý lỗi chung và `express.json()`) | Backlog | RK-06 |
| RC-06 | Trả lời QQ-01 (hiệu năng) và OI-06 (migration nâng cấp) trước khi triển khai lên CSDL có dữ liệu thật | Trước triển khai | RK-04, RK-08 |

## 6. QA Assessment

**Khuyến nghị của AI: Ready with Known Risks** (cho phần chức năng CT-01; điều kiện RC-01, RC-02)

| Tiêu chí | Đánh giá | Căn cứ |
| --- | --- | --- |
| AC trong phạm vi có bằng chứng đạt | Đạt: 7/7, ở cả mức Integration và API black-box | Mục 3 |
| BR trong phạm vi | Đạt: BR-02, BR-03 c, BR-04, BR-14, BR-01, BR-13 (phần CT-01) | Mục 3 |
| Defect đang mở | 0 (DF-04 đã sửa theo D3-29) | `test-analysis-report.md` mục 2.2 |
| Defect đã sửa | DF-01 (test hồi quy TS-05, TS-29, RT-01, RT-03) và DF-04 (RT-02, RT-03), mỗi defect có RED, GREEN | `test-execution-report.md` mục 10, 11 |
| Độ ổn định | `npm test` 69/69 qua 3 lần trên `postgres:16-alpine` và 3 lần trên `postgres:16` (image CI); black-box 16/16 và 1/1 trên mã cuối; 30/30 kịch bản | Mục 8 |
| Tiêu chí kết thúc của QA Context | Đạt: mọi AC có kịch bản đạt; mọi kịch bản hỏng đã phân loại; lint sạch; CSDL tạm đã xóa, máy chủ tạm đã dừng | `qa-context.md:221-222`; `test-execution-report.md:211-217` |
| Rủi ro còn lại | Có, đã biết, không rủi ro chặn | Mục 4 |

**Vì sao không chọn Ready for Next Stage**

1. Phiên bản được đánh giá có thay đổi ở mã xác thực dùng chung, làm sau Quality Gate HD5-01; cần commit và chạy
   GitHub Actions trên mã commit (RK-01, RC-01, RC-02).
2. Còn câu hỏi mở ảnh hưởng tới triển khai trên dữ liệu thật: migration nâng cấp (OI-06, RK-04), ngưỡng hiệu năng
   (QQ-01, RK-08).
3. Còn Known Issue đã chấp nhận làm lệch FR-025 ở đầu vào bất thường (DF-03, RK-06) và phần chức năng ngoài CT-01
   (`pendingOffer` luôn `null`, KI-01).

**Vì sao không chọn Not Ready**

1. Không có AC hay BR trong phạm vi bị hỏng; mọi kịch bản QA đạt trên cả tiến trình máy chủ thật với CSDL mới.
2. Hai defect (DF-01 Medium, DF-04 Low) đã được sửa theo quyết định của nhóm, có bằng chứng RED, GREEN và test hồi quy.
3. Rủi ro còn lại ở mức Thấp hoặc Trung bình, thuộc môi trường, tài liệu hoặc Known Issue đã được chấp nhận.

Nếu RC-02 cho kết quả hỏng, khuyến nghị cần được đánh giá lại (có thể chuyển sang Not Ready). **Đã xác nhận** (nhóm, 2026-12-09).

## 7. Human Decision

| Câu hỏi Human Review (workbook) | Kết luận đề xuất | Căn cứ và quyết định |
| --- | --- | --- |
| **HQ4-01** Review QA Assessment | Đạt: tổng hợp đủ bằng chứng của Bước 1 đến Bước 3, trả lời năm câu hỏi của workbook, mọi điểm thiếu nguồn ghi **Cần xác nhận** | Mục 1 đến 6. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ4-02** Đánh giá các rủi ro còn lại | Chấp nhận RK-01 đến RK-09 với điều kiện RC-01, RC-02; RK-01, RK-03 là hai rủi ro cần xử lý trước | Mục 4, 5. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ4-03** Xác nhận mức độ đáp ứng Acceptance Criteria | AC-1.1 đến AC-1.7 (phần CT-01) đạt 7/7; BR trong phạm vi đạt; FR-025, NFR-01 và vế "thêm lại" của AC-6.1 đạt một phần | Mục 3. **Đã xác nhận** (nhóm, 2026-12-09) |
| **HQ4-04** Quyết định cuối cùng về mức độ sẵn sàng | Ready with Known Risks cho CT-01, điều kiện RC-01, RC-02 | Mục 6. **Đã xác nhận** (nhóm, 2026-12-09) |

**Quyết định cuối cùng của Human**: **Ready with Known Risks** (AI đề xuất; nhóm xác nhận ngày 2026-12-09). Mã quyết định:
**HQA-01**. Điều kiện đi kèm: RC-01, RC-02. Nếu nhóm chọn **Ready for Next Stage** hoặc **Not Ready**, ghi lý do và
việc cần làm tại đây.

## 8. Cập nhật sau khi thực hiện RC-02, RC-03, RC-04 (2026-12-09)

| Việc | Kết quả | Bằng chứng |
| --- | --- | --- |
| D3-29 (DF-04) | Sửa theo phương án (b): kiểm đúng khoảng integer (`isPostgresInt`), `-2147483648` trở lại thông báo cũ | `test-execution-report.md` mục 11; `authService.js:35-41` |
| D3-30 | Nhóm chọn (a): thêm `tests/auth.unit.test.js` (RT-03) và `tests/auth.regression.test.js` (RT-01, RT-02, RT-04); RT-01 phủ đủ 13 endpoint dùng `demoAuth` thay vì 4 endpoint đại diện | `test-execution-report.md` mục 11 |
| RT-05 trên máy | `npm test` 69/69 x 3 trên `postgres:16-alpine`; theo đúng các bước của CI trên container tạm `postgres:16` (16.16 Debian): 69/69 x 3, có `vi-x-icu`; black-box 16/16, 1/1 trên mã cuối | `test-execution-report.md` mục 11 |
| RC-04 | OI-04: ghi thay đổi `authService.js` vào `development-handoff.md` mục 11, `api-specification.md`, `contracts/README.md`; IC-01 (DF-01 thành Major), IC-02, IC-03 (13 endpoint), IC-04 (số dòng) đã sửa trong `test-execution-report.md`; IC-05: bản tổng hợp `human-decisions.md` của Activity 2 | Các file nêu |
| RC-01 | Đã commit trên `feature/waitlist`: `43e81ba` (bản sửa DF-01, DF-04 và RT-01 đến RT-04), `99cdf4b` (mã kiểm thử QA), `327ed12` (tài liệu) | `git log` |
| RC-02 (GitHub Actions) | PR #2: GitHub Actions run `48311128000` trên `7667113` đạt 69/69; sau khi merge vào `main` (`804419b`), run `48311339276` đạt 69/69 | `gh run list`, `gh run view --log` |
| Còn lại | RC-05, RC-06 theo backlog | Mục 5 |

Khuyến nghị giữ nguyên **Ready with Known Risks**: các điều kiện kỹ thuật đã đạt trên máy; rủi ro còn lại là RK-01 (chờ
commit), RK-04, RK-05, RK-06, RK-08, RK-09. **Đã xác nhận** (nhóm, 2026-12-09).

Cập nhật cùng ngày sau RC-02: mã đã commit qua CI trên GitHub (69/69, image `postgres:16`), nên RK-01 đóng; HQA-01 giữ
nguyên Ready with Known Risks với rủi ro còn lại RK-04, RK-05, RK-06, RK-08, RK-09.

---

## Phụ lục A. Nội dung trình bày Deliverables (5 phút)

| Nội dung | Tóm tắt | Nguồn |
| --- | --- | --- |
| QA Strategy | Integration Testing (API với PostgreSQL thật, kiểm cả trạng thái CSDL) và API Testing black-box trên tiến trình `node server.js` thật với CSDL mới; không E2E vì CT-01 không có giao diện. Tập trung vào khoảng trống mà 50 test của nhóm phát triển để lại | D3-26; `test-execution-report.md:135-155` |
| QA Findings | DF-01: header ngoài giới hạn `integer` trả 500 thay vì 401, đã sửa (30/30, 63/63); DF-03: thông báo tiếng Anh của `express.json()` (Known Issue); DF-02: `id` có khoảng trống (không phải lỗi); DF-04: phát hiện khi đọc mã bản sửa | `test-analysis-report.md` mục 2 |
| Human-AI Collaboration | AI hỗ trợ tốt nhất ở thiết kế kịch bản phủ khoảng trống, chạy kiểm thử, tìm lỗi ở giá trị biên và phân tích ảnh hưởng mã. Human quyết định D3-26 (loại kiểm thử), D3-27 (sửa ngay, khác đề xuất của AI), D3-28, D3-29, D3-30, mức độ defect và HQA-01 | `test-execution-report.md:298-299`; mục 7 |
| QA Assessment | Ready with Known Risks: AC trong phạm vi đạt, không còn defect mở; còn rủi ro về migration nâng cấp, hiệu năng và Known Issue đã chấp nhận | Mục 6, 8 |
