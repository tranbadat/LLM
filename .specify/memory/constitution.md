<!--
Sync Impact Report (1.0.3, 2026-12-10)
- Version change: 1.0.2 -> 1.0.3 (PATCH: làm rõ phụ thuộc được phép của sweeper trong Nguyên tắc III; không thêm,
  bỏ hay định nghĩa lại nguyên tắc nào).
- Nguyên tắc sửa: III. Kiến trúc phân lớp, không nhảy tầng: gạch đầu dòng về tầng con `src/engine/` đổi vế
  "sweeper chỉ gọi Engine và repository" thành "sweeper được gọi Engine, repository, `db/pool` và cấu hình của
  chính tầng con `src/engine/`, KHÔNG gọi service hay route".
- Lý do và nguồn: finding F4 của rà soát độc lập đợt 3 (tính năng 001-waiting-list, checkpoint sau Phase 11):
  câu chữ v1.0.2 không khớp thiết kế đã duyệt. Sweeper mở giao dịch ngắn riêng bằng `getClient` của `db/pool`
  (research R-07, Human D-49, D-51) và đọc chu kỳ quét từ `src/engine/offerConfig.js` (Human D-41, task T093).
  Quy tắc cốt lõi giữ nguyên: tầng con không gọi ngược lên service hay route, không có vòng phụ thuộc.
- Human phê duyệt: nhóm (Trần Bá Đạt), 2026-12-10, ở checkpoint sau Phase 11 của
  `specs/001-waiting-list/tasks.md`.
- Template phụ thuộc: plan-template.md, spec-template.md, tasks-template.md, checklist-template.md: OK, không
  cần sửa.
- Tài liệu phụ thuộc đã cập nhật: doc/adr/008-offer-engine-in-process.md (mục Tầng con `src/engine/`),
  specs/001-waiting-list/plan.md (Constitution Check, dòng III; cột phụ thuộc của CMP-02), tasks.md (dòng Input,
  ghi chú checkpoint sau Phase 11), src/engine/offerSweeper.js (chú thích đầu file).
- Tài liệu đã rà, không cần sửa: specs/001-waiting-list/research.md R-02 (chỉ nói về Engine, không nêu phụ thuộc
  của sweeper), doc/adr/README.md, bai-nop/day2/design-context/ArchitectureDecision.md mục 9 (bài nộp Day 2, ghi
  lịch sử quyết định D-24, giữ nguyên).
- TODO hoãn lại: không có.

Sync Impact Report (1.0.2, 2026-12-09)
- Version change: 1.0.1 -> 1.0.2 (PATCH: làm rõ Nguyên tắc III cho tầng con `src/engine/`; không thêm, bỏ hay định
  nghĩa lại nguyên tắc nào).
- Nguyên tắc sửa: III. Kiến trúc phân lớp, không nhảy tầng: thêm một gạch đầu dòng về tầng con `src/engine/`.
- Lý do và nguồn: Human D-24 (2026-11-25) chấp thuận tầng con `src/engine/` cùng quy tắc gọi một chiều và ghi việc
  tiếp theo là soạn ADR-008 và làm rõ Nguyên tắc III trước `/speckit-tasks`
  (`bai-nop/day2/design-context/ArchitectureDecision.md` mục 9, 11). Việc này bị sót tới khi rà CX-03 ngày 2026-12-09.
- Human phê duyệt: nội dung theo D-24; câu chữ sửa đổi chờ nhóm duyệt ở Human checkpoint T042 của
  `specs/001-waiting-list/tasks.md`.
- Template phụ thuộc: plan-template.md, spec-template.md, tasks-template.md, checklist-template.md: OK, không
  cần sửa.
- Tài liệu phụ thuộc đã cập nhật: doc/adr/008-offer-engine-in-process.md (mới), doc/adr/README.md,
  specs/001-waiting-list/plan.md, tasks.md.
- TODO hoãn lại: không có.

Sync Impact Report (1.0.1, 2026-12-09)
- Version change: 1.0.0 -> 1.0.1 (PATCH: làm rõ phạm vi "hợp đồng" của Nguyên tắc I; không thêm, bỏ hay định
  nghĩa lại nguyên tắc nào).
- Nguyên tắc sửa: I. Không phá hợp đồng đang chạy: thêm một gạch đầu dòng: sửa một phản hồi lỗi 500 ngoài ý muốn
  để endpoint trả đúng mã lỗi mà hợp đồng hiện trạng đã mô tả không tính là sửa hợp đồng, kèm ba điều kiện.
- Lý do: finding C1 của `/speckit-analyze` ngày 2026-12-09 (tính năng 001-waiting-list): bản sửa DF-01, DF-04 của
  Day 3 (D3-27, D3-29) đổi 500 -> 401 ở 13 endpoint dùng `demoAuth` khi header `X-Demo-User-Id` nằm ngoài khoảng
  integer, đúng HT-BR-02. Human chọn làm rõ constitution thay vì ghi ngoại lệ ở Complexity Tracking.
- Human phê duyệt: nhóm (Trần Bá Đạt), 2026-12-09.
- Template phụ thuộc: plan-template.md, spec-template.md, tasks-template.md, checklist-template.md: OK, không
  cần sửa.
- Tài liệu phụ thuộc đã cập nhật: specs/001-waiting-list/plan.md (Constitution Check), spec.md (FR-024, SC-006),
  tasks.md (T136).
- TODO hoãn lại: không có.

Sync Impact Report (1.0.0, 2026-11-25)
- Version change: (template chưa điền, chưa có phiên bản) -> 1.0.0
- Lý do tăng phiên bản: lần ban hành đầu tiên. Toàn bộ placeholder của template được thay bằng
  8 nguyên tắc I-VIII lấy từ context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md.
- Nguyên tắc (placeholder -> tên mới):
  - PRINCIPLE_1_NAME -> I. Không phá hợp đồng đang chạy
  - PRINCIPLE_2_NAME -> II. Không thêm dependency runtime
  - PRINCIPLE_3_NAME -> III. Kiến trúc phân lớp, không nhảy tầng
  - PRINCIPLE_4_NAME -> IV. SQL thuần, tham số hóa, không ORM
  - PRINCIPLE_5_NAME -> V. Đổi trạng thái đồng thời phải an toàn
  - (thêm mới, template chỉ có 5 chỗ) -> VI. Không quy tắc nghiệp vụ nào thiếu mã và nguồn quyết định
  - (thêm mới) -> VII. Tài liệu trước, code sau
  - (thêm mới) -> VIII. Kiểm thử từ tiêu chí chấp nhận, không từ code
- Mục thêm: SECTION_2_NAME -> Ràng buộc kỹ thuật bổ sung;
  SECTION_3_NAME -> Quy trình phát triển và cổng chất lượng; Governance (điền nội dung).
- Mục bỏ: không có.
- Template phụ thuộc:
  - .specify/templates/plan-template.md: OK, mục Constitution Check đọc constitution lúc chạy, không cần sửa.
  - .specify/templates/spec-template.md: OK, không cần sửa.
  - .specify/templates/tasks-template.md: OK, không cần sửa.
  - .specify/templates/checklist-template.md: OK, không cần sửa.
- Tham chiếu bị loại bỏ có chủ ý: các mã K-xx, NT-xx và thư mục WB-2 trong tài liệu nguồn
  (không tồn tại trong repo này). Chỉ giữ mã HT-xx của context/boi-canh-chung/.
- TODO hoãn lại: không có.
-->
# MedBook Constitution

**Người soạn**: Trần Bá Đạt - MSSV 20252129M - Cá nhân - IT5433, Day 2 (WB-2)

**Nguồn**: `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` (CTX-NT v0.1) và các mã `HT-GAP-xx`,
`HT-API-xx`, `HT-BR-xx` của `context/boi-canh-chung/`.

Tám nguyên tắc dưới đây ràng buộc MỌI đặc tả, thiết kế, task và code viết thêm cho MedBook, không
riêng một tính năng nào. Mỗi nguyên tắc nêu quy tắc bất biến, lý do và bằng chứng trong hệ thống
đang chạy.

## Core Principles

### I. Không phá hợp đồng đang chạy

- 16 endpoint hiện có (`HT-API-01` đến `HT-API-16`: 15 endpoint dưới `/api` và `/health`) PHẢI giữ
  nguyên request, response và mã lỗi.
- Thay đổi chỉ được THÊM endpoint mới; KHÔNG được sửa hợp đồng của endpoint cũ.
- Hợp đồng là hành vi đã mô tả trong `context/boi-canh-chung/` (HT-API, HT-BR). Sửa một phản hồi lỗi 500
  ngoài ý muốn để endpoint trả đúng mã lỗi mà hợp đồng đã mô tả KHÔNG tính là sửa hợp đồng, với ba điều
  kiện: Human phê duyệt bằng một quyết định có mã; thay đổi được ghi vào `contracts/` của tính năng; có
  kiểm thử hồi quy cho mọi endpoint bị ảnh hưởng.
- 14 test tích hợp hiện có trong `tests/api.test.js` PHẢI luôn xanh. Một phần việc làm đỏ bất kỳ
  test nào trong 14 test này bị coi là chưa xong, bất kể phần mới đã đúng đến đâu.

**Lý do**: đây là bản demo dạy học, không có môi trường thử riêng; hỏng hệ thống đang chạy là hỏng
buổi học. Nguồn: `05-api.md` (HT-API-01 đến 16), `09-truy-vet.md` §2.

### II. Không thêm dependency runtime

- Dependency runtime chỉ gồm `express` và `pg`.
- Thêm bất kỳ thư viện runtime nào, kể cả để tiện, là thay đổi một quyết định kiến trúc: PHẢI được
  ghi lại, giải thích và được Human phê duyệt bằng một bản sửa đổi constitution; KHÔNG được tự quyết
  ở mức một task.

**Lý do**: dự án cam kết chạy bằng một lệnh `docker compose up`, không có bước build, không có ma
trận tương thích cần bảo trì. Nguồn: `01-pham-vi-va-boi-canh.md` §5.

### III. Kiến trúc phân lớp, không nhảy tầng

- Route chỉ nhận và trả HTTP rồi gọi service; route KHÔNG viết SQL và KHÔNG chứa luật nghiệp vụ.
- Service chứa luật nghiệp vụ và giao dịch; service KHÔNG đụng đối tượng request/response.
- Repository chỉ chứa SQL tham số hóa; repository KHÔNG quyết định mã HTTP và KHÔNG chứa luật
  nghiệp vụ.
- Service KHÔNG được gọi service khác; chỉ gọi xuống repository, để tránh vòng phụ thuộc.
- Tầng con `src/engine/` (Offer Engine và sweeper, Human D-24) nằm dưới tầng service: service được gọi Engine một
  chiều, sau `commit`; Engine chỉ gọi repository, `db/pool`, `errors` và cấu hình của chính nó, KHÔNG gọi service
  hay route; sweeper được gọi Engine, repository, `db/pool` và cấu hình của chính tầng con `src/engine/`, KHÔNG
  gọi service hay route. Engine không phải service nên service gọi Engine không phạm quy tắc trên. Chi tiết:
  `doc/adr/008-offer-engine-in-process.md`.

**Lý do**: bốn endpoint chỉ đọc hiện gọi thẳng repository từ route là một sai lệch đã biết, không
phải mẫu để nhân rộng. Nguồn: `HT-GAP-20`, `06-thanh-phan-va-luong.md` §4.

### IV. SQL thuần, tham số hóa, không ORM

- Mọi câu lệnh SQL PHẢI dùng tham số (`$1, $2, ...`).
- Nối chuỗi giá trị do người dùng cung cấp vào SQL bị từ chối ngay khi rà soát, không có ngoại lệ.
- KHÔNG đưa ORM hay query builder vào dự án.

**Lý do**: đơn giản, minh bạch cho mục đích giảng dạy, tránh lớp trừu tượng che giấu lỗi tiêm SQL.
Nguồn: `07-phi-chuc-nang-va-cau-hinh.md` §3.

### V. Đổi trạng thái đồng thời phải an toàn

- Mọi thao tác đổi `slots.status` PHẢI nằm trong một giao dịch, khóa dòng (`select ... for update`)
  trước khi đọc và ghi.
- Mọi phép chuyển trạng thái đơn lẻ khác PHẢI dùng câu lệnh cập nhật có điều kiện (chỉ đổi khi đúng
  trạng thái nguồn, trả về dòng đã đổi), KHÔNG đọc rồi mới ghi.
- Ràng buộc nghiệp vụ sống còn PHẢI có một chỉ mục duy nhất ở cơ sở dữ liệu làm lớp phòng thủ cuối,
  không chỉ dựa vào kiểm tra ở tầng service.

**Lý do**: thao tác sửa slot hiện tại kiểm tra rồi ghi bằng hai câu lệnh riêng, không giao dịch, để
lại một khe hở đồng thời thật; phần việc mới không được lặp lại lỗi này. Nguồn: `HT-GAP-10`,
`HT-BR-07`, `HT-BR-08`.

### VI. Không quy tắc nghiệp vụ nào thiếu mã và nguồn quyết định

- Mọi quy tắc nghiệp vụ PHẢI có một mã ổn định, một nguồn quyết định (ai, khi nào, dựa trên gì) và
  một thành phần chịu trách nhiệm duy nhất.
- Mã chỉ cấp một lần; quy tắc bị loại thì đánh dấu bỏ, KHÔNG xóa và KHÔNG tái sử dụng mã.
- Khi thiếu thông tin để quyết một quy tắc, PHẢI dừng lại, gắn nhãn CẦN XÁC NHẬN (Open Question) và
  nêu rõ: thiếu gì, vì sao quan trọng, ai nên trả lời. KHÔNG được tự đặt ra quy tắc rồi trình bày như
  đã chốt.
- Mọi tài liệu yêu cầu PHẢI tách rõ phần "AI đề xuất" khỏi phần "Human quyết định".

**Lý do**: đây là điểm dễ tự bịa nhất khi đặc tả còn mơ hồ (ví dụ thứ tự ưu tiên chọn bệnh nhân);
một quy tắc bịa ra mà không ai chịu trách nhiệm là quy tắc không tin được. Nguồn: `02-quy-tac-nghiep-vu.md`
(mỗi `HT-BR` có bằng chứng), `08-khoang-trong.md` (HT-GAP-03, HT-GAP-21: luật được mô tả nhưng
không tồn tại).

### VII. Tài liệu trước, code sau

- Phát hiện tài liệu yêu cầu hoặc thiết kế sai hay thiếu trong lúc viết code PHẢI dừng lại, sửa tài
  liệu, đưa qua đúng cổng xác nhận của nó, rồi mới sửa code theo tài liệu đã sửa.
- KHÔNG được sửa code cho "đúng ý" rồi để tài liệu lệch lại phía sau.

**Lý do**: đứt gãy thông tin giữa tài liệu và code là nguyên nhân khiến việc rà soát tốn gấp đôi
thời gian. Nguồn: `07-phi-chuc-nang-va-cau-hinh.md` §9 (tài liệu nói một đằng, code làm một nẻo).

### VIII. Kiểm thử từ tiêu chí chấp nhận, không từ code

- Mỗi tiêu chí chấp nhận PHẢI có ít nhất một ca kiểm thử trỏ đúng về mã của nó.
- Ca kiểm thử được viết để chứng minh tiêu chí, KHÔNG được viết bằng cách quan sát code rồi mô tả
  lại hành vi của code.
- Luồng nào chạm tới ràng buộc duy nhất ở cơ sở dữ liệu PHẢI có kiểm thử đồng thời (nhiều yêu cầu
  cùng lúc).

**Lý do**: 3 trong 16 quy tắc hiện có không có kiểm thử nào bảo vệ, 9 quy tắc chỉ được bảo vệ một
phần; "kiểm thử cũ vẫn xanh" là một bảo đảm yếu nếu phần việc mới không chủ động lấp khoảng trống.
Nguồn: `09-truy-vet.md` §1, `HT-GAP-18`.

## Ràng buộc kỹ thuật bổ sung

- **Ngăn xếp cố định**: Node.js 20, Express 4, PostgreSQL 16 (SQL thuần qua `pg`), giao diện
  HTML/CSS/JavaScript thuần (ES module, không framework, không bước build).
- **Xác thực demo**: xác thực bằng header `X-Demo-User-Id` là yếu có chủ ý (giả mạo được) và KHÔNG
  được thay bằng cơ chế xác thực thật trong phạm vi bài tập (`HT-GAP-12`).
- **Quyền sở hữu dữ liệu**: mọi kiểm tra "dữ liệu này có thuộc người đang gọi không" PHẢI nằm ở tầng
  service; KHÔNG được dựa vào vai trò hay vào header để bảo đảm an toàn.
- **Thông báo lỗi**: PHẢI bằng tiếng Việt, ngắn, KHÔNG lộ câu lệnh SQL, tên bảng, tên ràng buộc hay
  dấu vết kỹ thuật. Việc lỗi 500 hiện lộ nguyên văn thông báo của PostgreSQL (`HT-GAP-06`) là sai lệch
  đã biết, KHÔNG được nhân rộng sang endpoint mới.
- **Dữ liệu mẫu**: khởi tạo và nạp dữ liệu mẫu PHẢI chạy lại được nhiều lần không lỗi và KHÔNG BAO GIỜ
  ghi đè dữ liệu do người dùng hoặc một phiên chạy trước tạo ra (`HT-GAP-01`, `HT-GAP-02`).

## Quy trình phát triển và cổng chất lượng

- **Nguồn sự thật về hệ thống đang chạy**: `context/boi-canh-chung/` (có dẫn chứng dòng code). Mọi
  thiết kế chạm vào luồng đặt lịch, hủy lịch hoặc trạng thái slot PHẢI đọc thư mục này trước. Khi một
  mô tả khác (ví dụ đề bài) mâu thuẫn với nó, mô tả dựa trên code thắng và mâu thuẫn PHẢI được ghi lại
  (`HT-GAP-21`).
- **Thứ tự Spec-Kit**: constitution -> specify -> clarify -> plan -> checklist -> tasks -> analyze ->
  implement -> converge. Không bước nào được bỏ qua cổng xác nhận của Human ở bước trước.
- **Định nghĩa hoàn thành** của một phần việc: không thêm dependency runtime; 14 test cũ vẫn xanh;
  mọi quy tắc được giao có vị trí hiện thực và kiểm thử tương ứng; kiểm tra quyền sở hữu ở tầng
  service đã có kiểm thử; mọi giả định trong lúc làm đã được Human xác nhận hoặc ghi lại thành câu
  hỏi mở (CẦN XÁC NHẬN), không để ngầm định.
- **Rà soát**: mỗi `plan.md` PHẢI có mục Constitution Check đối chiếu đủ tám nguyên tắc trước và
  sau thiết kế; `/speckit-analyze` chạy trước `/speckit-implement`.

## Governance

- Constitution này có hiệu lực cao hơn các tài liệu tham khảo khác trong repo khi có mâu thuẫn về
  ràng buộc bất biến nêu trên; các tài liệu khác vẫn là nguồn đúng cho chi tiết nghiệp vụ và thiết kế
  không được nêu ở đây.
- Vi phạm một nguyên tắc PHẢI được giải thích rõ lý do và vì sao phương án đơn giản hơn bị bỏ qua
  (mục Complexity Tracking của `plan.md`); KHÔNG được vi phạm âm thầm.
- **Sửa đổi**: đề xuất sửa đổi PHẢI ghi rõ nội dung, lý do, tác động lên template và tài liệu phụ
  thuộc; PHẢI được Human phê duyệt; PHẢI cập nhật Sync Impact Report ở đầu file.
- **Phiên bản** theo semantic versioning: MAJOR khi bỏ hoặc định nghĩa lại một nguyên tắc theo cách
  không tương thích; MINOR khi thêm nguyên tắc hoặc mục, hoặc mở rộng đáng kể hướng dẫn; PATCH khi
  làm rõ câu chữ, sửa lỗi chính tả, không đổi ngữ nghĩa.
- **Tuân thủ**: mọi rà soát yêu cầu, thiết kế, task và code PHẢI kiểm tra sự tuân thủ tám nguyên tắc;
  phát hiện vi phạm chưa được giải thích là finding mức CRITICAL.

**Version**: 1.0.3 | **Ratified**: 2026-11-25 | **Last Amended**: 2026-12-10
