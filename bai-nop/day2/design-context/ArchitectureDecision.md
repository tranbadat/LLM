# Architecture Decision - Dynamic Appointment Rescheduling & Waiting List Management

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-2 - Activity 2 - Bước 3: Architecture Evaluation and Decision |
| Học viên | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Cá nhân |
| Ngày | 2026-11-25 |
| Bước trước | `ArchitectureAlternatives.md` (Bước 2) |
| Bước kế tiếp | `ComponentDesign.md`, `InteractionFlow.md`, `ApiEventCatalogue.md`, `DataModel.md`, `StateTransition.md` (Bước 4) |

**Input used**

| # | Nguồn | Dùng cho |
| ---: | --- | --- |
| 1 | `ImpactAnalysis.md` | Thành phần bị ảnh hưởng, HT-GAP liên quan |
| 2 | `ArchitectureAlternatives.md` | Option A, B, C |
| 3 | `specs/001-waiting-list/research.md` R-01 | Ma trận 8 tiêu chí của Spec-Kit (A 2.03, B 4.43, C 3.12), quyết định D-24, điều kiện chuyển sang C |
| 4 | `requirement-context/RequirementReview.md`, `PrioritizedBacklog.md` | Rủi ro R-14 đến R-22; Must US-01 đến US-04 |
| 5 | `.specify/memory/constitution.md`; `doc/adr/` ADR-002 đến ADR-007 | Ràng buộc bất biến và quyết định kiến trúc đang có hiệu lực |
| 6 | `context/boi-canh-chung/07-phi-chuc-nang-va-cau-hinh.md` | Hiện trạng vận hành: một tiến trình, không có giám sát, không có tác vụ nền |

**Quy ước:** Mục 1 đến 7 là **AI đề xuất** (phân tích, ma trận, khuyến nghị, phản biện). Mục 8 đến 10 là **Human quyết định** (D-24 và các ràng buộc đi kèm). Mục 11 là **Human checkpoint**. AI không đưa ra quyết định cuối cùng.

**Prompt đã dùng** (theo đề bài)

```text
Bạn là Software Architect đang đánh giá các phương án mở rộng kiến trúc cho hệ thống MedBook.
Dựa trên Impact Analysis, Requirement Context và 03 Architecture Alternatives, hãy so sánh các phương
án. Trước tiên, xác định những tiêu chí thực sự quan trọng đối với quyết định kiến trúc trong bối cảnh
này. Không sử dụng tiêu chí chỉ vì nó có trong danh sách nếu tiêu chí đó không có ý nghĩa đối với bài
toán. Với mỗi phương án: phân tích điểm mạnh và hạn chế; chỉ ra trade-off quan trọng; giải thích bằng
Requirement, Impact Analysis hoặc Current System Context tương ứng; xác định Risk hoặc Assumption có
thể ảnh hưởng đến quyết định; chỉ ra thông tin còn thiếu cần Human xác nhận. Sau đó, hãy đưa ra
recommendation và giải thích rationale.
```

```text
Prompt phản biện: Đóng vai một Software Architecture Reviewer độc lập. Hãy phản biện kết quả đánh giá
ở trên bằng cách: chỉ ra các giả định chưa hợp lý; phát hiện các rủi ro còn bỏ sót; nêu những trường
hợp mà một phương án khác sẽ phù hợp hơn; đề xuất các câu hỏi mà Software Architect nên xem xét trước
khi đưa ra quyết định cuối cùng.
```

---

## 1. Tiêu chí thực sự quan trọng trong bối cảnh này (AI đề xuất)

| Tiêu chí (đề bài) | Dùng không | Cách dùng | Lý do và bằng chứng |
| --- | :---: | --- | --- |
| Mức độ đáp ứng Requirement | Có | **Tiêu chí cổng** (Đạt / Không đạt), mục 2 | Một phương án không đáp ứng Must (US-04 hết hạn, AC-4.3) thì điểm cao ở tiêu chí khác cũng không bù được |
| Mức độ thay đổi hệ thống hiện tại; Reuse và backward compatibility | Có, trọng số cao | Tiêu chí "Phù hợp kiến trúc hiện tại" | Nguyên tắc I (16 endpoint, 14 test), III (phân lớp), ADR-006; HT-API-11, HT-API-16 là điểm tích hợp |
| Reliability và Data Consistency | Có, trọng số cao | Tiêu chí "Độ tin cậy" | Tranh chấp đồng thời AC-3.4, AC-4.6, AC-4.7; khởi động lại khi có đề xuất `pending`; OQ-07; hết hạn đúng hạn không phụ thuộc request (D-12) |
| Implementation và Operational Complexity | Có | "Độ đơn giản triển khai", "Chi phí vận hành", "Thời gian triển khai" | Bài cá nhân, thời lượng khóa học ngắn; hệ thống không có giám sát, không có tác vụ nền (`07` §2) |
| Maintainability | Có | "Khả năng bảo trì" | Nguyên tắc VI: một luật một thành phần chịu trách nhiệm; tránh logic chọn ứng viên ở hai service |
| Security và Privacy | Có, trọng số thấp | "Security & Privacy" | Cả ba phương án đều kiểm quyền sở hữu ở service (D-22) và cùng chịu HT-GAP-12; khác biệt nhỏ (C thêm bề mặt broker) |
| Scalability | Có, trọng số thấp | "Khả năng mở rộng" | Quy mô demo (5 bệnh nhân, 12 slot); không có NFR về tải. Giữ để chỉ ra khi nào C tốt hơn |
| Mức độ phù hợp với đội ngũ; Khả năng rollback | Có, trọng số thấp | Hai tiêu chí cùng tên | Ngăn xếp cố định Node, Express, SQL thuần (ADR-001, ADR-007); khả năng tắt Engine khi có sự cố |
| Hiệu năng ở tải cao | Không dùng riêng | Gộp vào "Khả năng mở rộng" | Không có yêu cầu hiệu năng đo được (`07` §6) |

## 2. Tiêu chí cổng: mức độ đáp ứng Requirement và ràng buộc bất biến (AI đề xuất)

| Tiêu chí cổng | Option A | Option B | Option C |
| --- | :---: | :---: | :---: |
| Hết hạn theo thời gian, không phụ thuộc request (FR-017, AC-4.3, AC-4.7; D-09, D-12) | Không đạt | Đạt | Đạt |
| Kết quả hủy và mở lại không đổi khi xét đề xuất lỗi; 16 endpoint giữ nguyên (FR-024, AC-2.12; Nguyên tắc I) | Đạt nếu bọc phần chọn ứng viên bằng `SAVEPOINT` | Đạt | Đạt |
| Không thêm dependency runtime, chạy bằng một lệnh (Nguyên tắc II) | Đạt | Đạt | Không đạt |
| An toàn đồng thời bằng khóa dòng và chỉ mục duy nhất (Nguyên tắc V; BR-05, BR-10) | Đạt | Đạt | Đạt nếu worker idempotent |
| **Kết luận cổng** | **Không đạt (1 tiêu chí: hết hạn theo thời gian)** | **Đạt** | **Không đạt (1 tiêu chí: Nguyên tắc II)** |

## 3. Phân tích từng phương án (AI đề xuất)

| Khía cạnh | Option A - Đồng bộ trong service hiện có | Option B - Offer Engine in-process, sweeper | Option C - Broker và worker |
| --- | --- | --- | --- |
| Điểm mạnh | Ít thành phần; nhất quán tuyệt đối giữa hủy và đề xuất; không cần tác vụ nền | Đáp ứng đủ US-01 đến US-06; chỉ thêm, không đổi hợp đồng; lỗi Engine cô lập khỏi HT-API-16, HT-API-11; trạng thái trong CSDL nên khởi động lại không mất (Edge Case của spec); một thành phần chịu trách nhiệm BR-01, BR-03, BR-04, BR-05, BR-12, BR-13, BR-15, BR-16 (research R-02) | Không mất sự kiện nhờ outbox; mở rộng ngang; nền tảng cho kênh ngoài |
| Hạn chế | Hết hạn chỉ xảy ra khi có request (trái D-12); lỗi chọn ứng viên rollback thao tác hủy (trái FR-024) trừ khi bọc bằng `SAVEPOINT`; logic nghiệp vụ mới nằm trong service hiện có, lặp ở hai service hoặc service gọi service (trái Nguyên tắc III); khóa lịch hẹn và slot giữ lâu hơn trong F-2 | Trễ hết hạn tới một chu kỳ quét; lời gọi sau `commit` có thể bị bỏ lỡ (OQ-07); mỗi bản sao đều quét; phản hồi của hủy và mở lại chậm thêm vài truy vấn (research R-03) | Dependency và hạ tầng mới (trái Nguyên tắc II); phải có idempotency, giám sát broker; khó kiểm thử bằng `node --test` trên một CSDL (research R-10) |
| Trade-off quan trọng | Đơn giản đổi lấy vi phạm Must và Nguyên tắc I | Một tác vụ nền đơn giản đổi lấy độ trễ có giới hạn và rủi ro bỏ lỡ kích hoạt | Độ tin cậy và mở rộng đổi lấy chi phí vận hành, thời gian, ràng buộc bất biến |
| Bằng chứng | `ImpactAnalysis.md` dòng `cancelAppointment`, `updateSlot`; HT-GAP-10; `01` §4 (không có tác vụ nền) | research R-01 đến R-07; `plan.md` Constitution Check PASS | `docker-compose.yml` chỉ có `db` và `app`; `package.json` chỉ `express`, `pg` |
| Risk hoặc Assumption ảnh hưởng quyết định | Nếu Human nới D-09, D-12 thì A khả thi hơn | Giả định một tiến trình; OQ-07, OQ-05 chưa quyết | Giả định được sửa constitution: chưa có nguồn |
| Thông tin còn thiếu cần Human xác nhận | Không cần (A không qua cổng) | OQ-07 (chấp nhận bỏ lỡ kích hoạt?), OQ-05 (khoảng TTL), số tiến trình dự kiến, ai đọc log lỗi Engine, chu kỳ polling của giao diện | Có sửa Nguyên tắc II không; chọn broker nào |

## 4. Recommendation và rationale (AI đề xuất)

**Khuyến nghị: Option B.** Rationale:

1. B là phương án duy nhất qua cả bốn tiêu chí cổng (mục 2).
2. B có tổng điểm cao nhất ở ma trận trade-off (mục 6) và ở ma trận 8 tiêu chí của research R-01.
3. Các rủi ro còn lại của B (bỏ lỡ kích hoạt, trễ một chu kỳ quét) có thể giới hạn bằng thiết kế (câu lệnh có điều kiện, chỉ mục duy nhất, ghi log) và cần Human quyết định mức chấp nhận ở Bước 5.1, không đòi đổi kiến trúc.
4. Đường nâng cấp sang C (outbox, worker) không phải viết lại bảng `appointment_offers` và chỉ mục duy nhất (research R-01, "Lộ trình chuyển đổi").

## 5. Phản biện độc lập (AI, vai Software Architecture Reviewer)

### 5.1 Giả định chưa hợp lý

| # | Giả định trong đánh giá | Phản biện |
| ---: | --- | --- |
| 1 | "A bị loại vì không xử lý được timeout" và "A đổi kết quả HT-API-16 khi lỗi" | Chưa công bằng với A ở hai điểm. (a) Lỗi chọn ứng viên trong giao dịch hủy cô lập được bằng `SAVEPOINT` (lỗi thì `rollback to savepoint`, hủy vẫn `commit`), nên lý do "đổi kết quả HT-API-16" không còn đứng vững. (b) A có thể ghép thêm một cơ chế định kỳ cho hết hạn, nhưng khi đó A mang đúng thành phần nền của B mà vẫn giữ nhược điểm riêng. Lý do trung thực còn lại để loại A: không xử lý được timeout nếu không có cơ chế định kỳ riêng (D-09, D-12); giữ khóa lịch hẹn và slot lâu hơn trong F-2; logic nghiệp vụ mới nằm trong service hiện có, lặp ở hai nơi hoặc service gọi service (Nguyên tắc III). Lý do loại phải ghi đúng để không bị bác bỏ sau này |
| 2 | "Ứng dụng chạy một tiến trình" | Đúng với `docker-compose.yml` hiện tại nhưng chưa được Human xác nhận cho vòng đời phiên bản; ADR-005 ghi chạy nhiều bản sao làm hỏng seed, nên giả định này đang dựa vào một hạn chế, không phải một yêu cầu |
| 3 | "Chu kỳ quét 30 giây bảo đảm trễ tối đa 60 giây" | Research R-07 cho phép chu kỳ tới 60 giây; khi đó trễ thực tế = chu kỳ + thời gian chạy lượt quét, có thể vượt 60 giây của D-12, SC-003 |
| 4 | "Polling đủ để bệnh nhân thấy đề xuất" | Là giả định hành vi người dùng (D-07, D-12). Ma trận không có tiêu chí trải nghiệm người dùng, nên tỉ lệ đề xuất hết hạn vì không ai mở ứng dụng không được phản ánh |
| 5 | Trọng số do AI chọn | "Phù hợp kiến trúc hiện tại" và "Độ tin cậy" chiếm 40%; thay trọng số có thể đảo thứ hạng (mục 7). Kết luận phụ thuộc bối cảnh demo, không phổ quát |
| 6 | Đánh giá độc lập với khuyến nghị có sẵn | Ba phương án do AI sinh trong `/speckit-plan`, và `research.md` R-01 đã kèm khuyến nghị B trước Bước 3. Đánh giá ở Bước 3 có nguy cơ bị neo vào khuyến nghị đó. Cách giảm: tiêu chí cổng, ma trận 10 tiêu chí của đề bài, phản biện này và phân tích độ nhạy được lập trước khi Human chốt; Human giữ quyết định tới Bước 3 (D-24) |

### 5.2 Rủi ro còn bỏ sót

| # | Rủi ro | Ghi chú |
| ---: | --- | --- |
| 1 | Tiến trình dừng giữa `commit` của thao tác hủy và lời gọi Engine | Không chỉ "Engine ném lỗi": kích hoạt mất mà không có log. Cùng bản chất OQ-07 |
| 2 | Sweeper ngừng âm thầm (lỗi không bắt trong callback của `setInterval`) | Không đề xuất nào hết hạn, chuỗi đề xuất tắc; `GET /health` không phản ánh |
| 3 | "Quét bù" ngây thơ cho OQ-07 (quét mọi slot `available` có ứng viên) | Sẽ tạo đề xuất cho slot mới tạo hoặc slot seed, vi phạm BR-13. Muốn bù đúng phải ghi lại chính sự kiện kích hoạt (transactional outbox) |
| 4 | Khóa dòng `patients` dùng chung giữa Engine và chấp nhận | Luồng đặt trực tiếp không khóa dòng bệnh nhân, nên kiểm trùng giờ lúc chấp nhận vẫn có khe hở hẹp (research R-13) |
| 5 | Seed đặt lại dữ liệu mẫu khi khởi động (HT-GAP-01, HT-GAP-02) | Lịch tạo từ đề xuất trên slot mẫu có thể làm ứng dụng không khởi động lại được |
| 6 | Test mới chạy song song trên một CSDL (research R-10, HT-GAP-14) | Có thể bế tắc hoặc xóa dữ liệu phát triển |

### 5.3 Khi nào một phương án khác phù hợp hơn

| Phương án | Phù hợp hơn B khi |
| --- | --- |
| C | Ứng dụng chạy nhiều bản sao và cần một điểm điều phối; D-07 đổi sang SMS, email, push cần gửi lại và bảo đảm giao; D-12 đổi sang SLA cứng vài giây; có hệ thống khác cần tiêu thụ sự kiện slot (D-23 đổi); Nguyên tắc II được sửa. Mục 7 cho thấy với trọng số của kịch bản này, C vượt B |
| A | Yêu cầu hết hạn được nới (ví dụ nhân viên tự đóng đề xuất thủ công) và chấp nhận thao tác hủy thất bại khi chọn ứng viên lỗi; hoặc bản dựng thử dùng một lần |
| B kèm transactional outbox (biến thể B') | Human không chấp nhận bỏ lỡ kích hoạt (OQ-07) nhưng vẫn giữ Nguyên tắc II: bảng ghi sự kiện kích hoạt trong cùng giao dịch hủy hoặc mở lại, sweeper xử lý lại sự kiện chưa xử lý |

### 5.4 Câu hỏi Software Architect nên xem xét trước khi quyết định

1. Có chấp nhận việc bỏ lỡ một lần kích hoạt khi Engine lỗi hoặc tiến trình dừng sau `commit` không (OQ-07)? Nếu không, chọn B' ngay.
2. Khoảng hợp lệ của `OFFER_TTL_MINUTES` và cách xử lý giá trị sai (OQ-05)?
3. Trong vòng đời phiên bản này ứng dụng có chạy nhiều bản sao không?
4. Ai đọc log lỗi của Engine và sweeper; có cần `GET /health` phản ánh trạng thái sweeper không?
5. Thời gian phản hồi của thao tác hủy và mở lại tăng thêm bao nhiêu thì chấp nhận được?
6. Chu kỳ polling của giao diện bao nhiêu giây là chấp nhận được về tải và trải nghiệm?
7. Có cần đo tỉ lệ đề xuất `superseded`, `expired` để xem lại trade-off Fairness D-18 (R-22) không?

## 6. Trade-off Matrix (AI đề xuất, Human rà soát)

Thang điểm 1 (kém) đến 5 (tốt). Trọng số tính theo phần trăm, tổng 100. Ô ghi "điểm (điểm nhân trọng số)". Tổng có trọng số = tổng (điểm nhân trọng số) chia 100, quy về thang 5. "Độ đơn giản triển khai", "Chi phí vận hành", "Thời gian triển khai" chấm theo hướng càng ít tốn càng cao điểm.

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C |
| --- | ---: | :---: | :---: | :---: |
| Phù hợp kiến trúc hiện tại | 20 | 2 (40) | 5 (100) | 1 (20) |
| Độ đơn giản triển khai | 10 | 4 (40) | 4 (40) | 1 (10) |
| Khả năng bảo trì | 10 | 2 (20) | 4 (40) | 2 (20) |
| Khả năng mở rộng | 5 | 2 (10) | 3 (15) | 5 (25) |
| Độ tin cậy | 20 | 1 (20) | 4 (80) | 4 (80) |
| Security & Privacy | 5 | 4 (20) | 4 (20) | 3 (15) |
| Chi phí vận hành | 10 | 5 (50) | 4 (40) | 1 (10) |
| Khả năng rollback | 5 | 2 (10) | 5 (25) | 2 (10) |
| Mức độ phù hợp với đội ngũ | 5 | 4 (20) | 5 (25) | 2 (10) |
| Thời gian triển khai | 10 | 4 (40) | 4 (40) | 1 (10) |
| **Tổng điểm** | **100** | **2.70** | **4.25** | **2.10** |

Lý do chấm điểm chính:

- **Phù hợp kiến trúc hiện tại**: B chỉ THÊM endpoint, Engine là thành phần lá không gọi ngược lên service, Constitution Check PASS (`plan.md`). A đặt logic nghiệp vụ mới trong service hiện có (lặp hoặc service gọi service, Nguyên tắc III) và kéo dài thời gian giữ khóa trong F-2; lỗi chọn ứng viên chỉ cô lập được nếu dùng `SAVEPOINT`. C thêm broker, worker và dependency.
- **Độ tin cậy** (gồm xử lý hết hạn đúng hạn, an toàn đồng thời, không mất trạng thái khi khởi động lại): A được 1 vì không có tác nhân chuyển đề xuất quá hạn khi không có request. B được 4 (không phải 5) vì có thể bỏ lỡ một lần kích hoạt (OQ-07). C được 4 dù có outbox vì thêm điểm lỗi (broker, giao trùng).
- **Security & Privacy**: cả ba kiểm quyền sở hữu ở service và cùng chịu HT-GAP-12 nên không phương án nào được 5; C bị trừ vì sự kiện mang dữ liệu bệnh nhân đi qua broker.
- **Chi phí vận hành**: A không thêm gì (5). B chạy trong cùng tiến trình nhưng cần đọc log lỗi Engine và sweeper (4). C cần vận hành broker và worker (1).
- **Mức độ phù hợp với đội ngũ**: B dùng đúng mẫu giao dịch và câu lệnh có điều kiện đang có trong code (`06` §2); C cần kiến thức broker không có trong ngăn xếp cố định.

**Human sửa so với bản AI:** AI chấm B 5 điểm ở "Chi phí vận hành" (tổng 4.35). Human sửa thành 4 vì B cần người đọc log lỗi của Engine và sweeper khi hệ thống không có giám sát (`07` §2); tổng của B còn 4.25. Thứ hạng không đổi.

### 6.1 So sánh với ma trận 8 tiêu chí của research R-01

| Tiêu chí research R-01 (trọng số) | Tương ứng ở ma trận đề bài (trọng số) |
| --- | --- |
| Đáp ứng chức năng: hết hạn, chuyển người kế tiếp (25) | Tách thành tiêu chí cổng (mục 2); phần "hết hạn đúng hạn" nằm trong Độ tin cậy (20) |
| Tuân thủ constitution và chạy bằng một lệnh (20) | Phù hợp kiến trúc hiện tại (20) |
| Độ tin cậy (15) | Độ tin cậy (20) |
| Độ phức tạp (10) | Độ đơn giản triển khai (10) |
| Khả năng bảo trì (10) | Khả năng bảo trì (10) |
| Hiệu năng: tác động lên luồng hủy, đặt (8) | Gộp vào Khả năng mở rộng (5) và Phù hợp kiến trúc hiện tại |
| Khả năng mở rộng (7) | Khả năng mở rộng (5) |
| Rollback (5) | Khả năng rollback (5) |
| Không có | Security & Privacy (5), Chi phí vận hành (10), Mức độ phù hợp với đội ngũ (5), Thời gian triển khai (10) |

| Kết quả | A | B | C |
| --- | :---: | :---: | :---: |
| Research R-01 (8 tiêu chí) | 2.03 | 4.43 | 3.12 |
| Ma trận đề bài (10 tiêu chí, mục 6) | 2.70 | 4.25 | 2.10 |

**Giải thích khác biệt:** kết luận giống nhau, B cao nhất ở cả hai ma trận. Thứ hạng của A và C đảo nhau vì: (1) ma trận đề bài thêm Chi phí vận hành, Thời gian triển khai, Mức độ phù hợp với đội ngũ, đều bất lợi cho C; (2) "Đáp ứng chức năng" (25% ở research, A được 1) không còn là tiêu chí có trọng số mà thành tiêu chí cổng, nên điểm của A tăng. A vẫn không đủ điều kiện vì không qua cổng; điểm 2.70 của A không có nghĩa A tốt hơn C về khả năng đáp ứng yêu cầu.

## 7. Phân tích độ nhạy (AI, phục vụ phản biện)

Kịch bản giả định: ứng dụng phải chạy nhiều bản sao, kênh thông báo ngoài được yêu cầu, Nguyên tắc II được sửa. Trọng số đổi: Phù hợp kiến trúc hiện tại 10, Độ đơn giản triển khai 5, Khả năng bảo trì 10, Khả năng mở rộng 25, Độ tin cậy 25, Security & Privacy 5, Chi phí vận hành 5, Khả năng rollback 5, Mức độ phù hợp với đội ngũ 5, Thời gian triển khai 5 (tổng 100). Điểm đổi: B Khả năng mở rộng 2, Độ tin cậy 3 (quét trùng giữa bản sao, kênh ngoài cần gửi lại); C Phù hợp kiến trúc hiện tại 3, Độ tin cậy 5; điểm của A giữ nguyên.

Phép tính (trọng số nhân điểm, theo thứ tự 10 tiêu chí ở mục 6):

- A: 10x2 + 5x4 + 10x2 + 25x2 + 25x1 + 5x4 + 5x5 + 5x2 + 5x4 + 5x4 = 20 + 20 + 20 + 50 + 25 + 20 + 25 + 10 + 20 + 20 = 230, tức 2.30.
- B: 10x5 + 5x4 + 10x4 + 25x2 + 25x3 + 5x4 + 5x4 + 5x5 + 5x5 + 5x4 = 50 + 20 + 40 + 50 + 75 + 20 + 20 + 25 + 25 + 20 = 345, tức 3.45.
- C: 10x3 + 5x1 + 10x2 + 25x5 + 25x5 + 5x3 + 5x1 + 5x2 + 5x2 + 5x1 = 30 + 5 + 20 + 125 + 125 + 15 + 5 + 10 + 10 + 5 = 350, tức 3.50.

Bản trước của tài liệu ghi A là 2.50 do cộng sai; giá trị đúng là 2.30, không đổi thứ hạng.

| Kịch bản | A | B | C |
| --- | :---: | :---: | :---: |
| Bối cảnh hiện tại (mục 6) | 2.70 | **4.25** | 2.10 |
| Nhiều bản sao, kênh ngoài, Nguyên tắc II được sửa | 2.30 | 3.45 | **3.50** |

Kết luận: B chỉ thắng trong bối cảnh hiện tại; khi các điều kiện ở mục 10 xảy ra, C trở thành lựa chọn tốt hơn. Đây là căn cứ của điều kiện chuyển đổi.

---

## 8. Architecture Decision (Human quyết định)

Mẫu đề bài ghi cột "Quyết định của nhóm" và dòng "Phương án nhóm lựa chọn"; bài làm cá nhân nên Human là học viên.

| Nội dung | Quyết định của nhóm (Human) |
| --- | --- |
| Phương án AI đề xuất cao nhất | **Option B** - Offer Engine in-process, CSDL là nguồn sự thật, sweeper `setInterval`. Duy nhất qua cả bốn tiêu chí cổng; tổng 4.25 (AI chấm 4.35 trước khi Human sửa) so với A 2.70, C 2.10; cũng cao nhất ở research R-01 (4.43) |
| Phương án lựa chọn | **Option B** (Human quyết định **D-24**) |
| Lý do lựa chọn | (1) Đáp ứng đủ Must US-01 đến US-04, kể cả hết hạn theo thời gian (D-09, D-12) mà A không đáp ứng. (2) Giữ nguyên 16 endpoint và 14 test, lỗi Engine không đổi kết quả hủy, mở lại (Nguyên tắc I, FR-024). (3) Không thêm dependency, chạy bằng một lệnh (Nguyên tắc II), điều C vi phạm. (4) Phù hợp nguồn lực thực tế: bài cá nhân, thời lượng khóa học ngắn, không có ngân sách hạ tầng, ngăn xếp cố định (ADR-001, ADR-006, ADR-007). (5) Có đường nâng cấp sang B' hoặc C mà không viết lại dữ liệu |
| Trade-off chấp nhận | (1) Hết hạn trễ tối đa một chu kỳ quét, không SLA cứng (D-12). (2) Slot vẫn `available` khi có đề xuất `pending`; người đặt trực tiếp có thể thắng người đang chờ, kể cả mức `urgent` (Fairness, D-18, R-22). (3) Phản hồi của hủy và mở lại chậm thêm vài truy vấn vì service chờ Engine chạy xong (research R-03). (4) Mọi bản sao đều quét nếu chạy nhiều bản sao (đúng nhờ câu lệnh có điều kiện nhưng tốn việc). (5) Một lần kích hoạt có thể bị bỏ lỡ nếu Engine lỗi sau `commit` (OQ-07; mức chấp nhận quyết ở Bước 5.1: D-32) |
| Rủi ro còn lại | OQ-07 bỏ lỡ kích hoạt (-> D-32); OQ-05 thời hạn vượt lead time (-> D-33); giả định một tiến trình; sweeper ngừng âm thầm; khe hở trùng giờ khi bệnh nhân tự đặt đúng lúc chấp nhận (research R-13); seed khi khởi động lại (HT-GAP-01, HT-GAP-02); chu kỳ quét tối đa 60 giây có thể làm trễ vượt 60 giây; đề xuất của slot đã bị đặt trực tiếp còn hiện `pending` tới một chu kỳ quét (xử lý theo D-34); ba hạn chế đã biết của MVP R-24, R-25, R-26. Chi tiết và quyết định ở `SecurityReliabilityReview.md` |

## 9. Ràng buộc thiết kế đi kèm D-24 (Human quyết định)

| # | Ràng buộc | Lý do |
| ---: | --- | --- |
| 1 | Gọi Offer Engine SAU `commit` và NGOÀI giao dịch của service gọi nó | Kết quả thao tác cũ không đổi khi Engine lỗi (Nguyên tắc I, FR-024) |
| 2 | Không giữ trạng thái nghiệp vụ trong bộ nhớ; CSDL là nguồn sự thật | Khởi động lại không mất đề xuất; nhiều lượt quét vẫn đúng |
| 3 | Engine chỉ gọi xuống repository, không `require` service hay route | Không có service gọi service, không vòng phụ thuộc (Nguyên tắc III) |
| 4 | `AppointmentOffer` là thực thể độc lập, không phải trạng thái của `appointments` | Không đổi CHECK và vòng đời của HT-ENT-06 mà 16 endpoint đang dùng |
| 5 | Thông báo trong ứng dụng qua `GET /api/my-offers` | D-07 |
| 6 | Chỉ THÊM endpoint mới, không sửa endpoint cũ | Nguyên tắc I |

Phương án A bị loại (lý do viết lại theo phản biện mục 5.1 số 1, Human đồng ý): A không xử lý được timeout nếu không thêm một cơ chế định kỳ riêng (D-09, D-12), mà khi thêm thì A mang đúng thành phần nền của B; A giữ khóa lịch hẹn và slot lâu hơn trong F-2; logic nghiệp vụ mới nằm trong service hiện có, lặp ở hai nơi hoặc service gọi service (Nguyên tắc III). Việc lỗi chọn ứng viên làm đổi kết quả HT-API-16 KHÔNG còn là lý do loại, vì `SAVEPOINT` tránh được. Phương án C bị loại vì vi phạm ràng buộc không thêm dependency (Nguyên tắc II) và "chạy bằng một lệnh".

**`src/engine/` là một tầng con được Human chấp thuận theo D-24.** Constitution (Nguyên tắc III) chỉ nêu ba tầng route, service, repository. Human chấp thuận thêm tầng con `src/engine/` dưới tầng service với quy tắc: service được gọi Engine (một chiều, sau `commit`); Engine chỉ gọi repository, `db/pool`, `errors` và cấu hình của chính nó, KHÔNG BAO GIỜ gọi service hay route; sweeper thuộc cùng tầng con và chỉ gọi Engine, repository. Việc tiếp theo cho Day 3, trước `/speckit-tasks`: soạn ADR-008 (bản nháp ở mục 10.1) và một đoạn làm rõ Nguyên tắc III trong constitution (bản sửa đổi PATCH theo mục Governance, cần Human duyệt) để tầng con này không bị hiểu là vi phạm.

## 10. Điều kiện chuyển sang Option C (AI đề xuất, Human duyệt)

Xem lại D-24 khi xảy ra ít nhất một điều kiện (research R-01):

1. Ứng dụng phải chạy nhiều bản sao và việc mọi bản sao cùng quét gây tải đáng kể lên CSDL, hoặc cần một điểm điều phối duy nhất.
2. Human đổi D-07: cần SMS, email, push với gửi lại và bảo đảm giao.
3. Human đổi D-12: cần SLA cứng vài giây cho việc chuyển người kế tiếp.
4. Một lượt quét thường xuyên kéo dài quá 30 giây, hoặc đề xuất quá hạn tồn đọng làm vi phạm ngưỡng 60 giây.
5. Có hệ thống khác cần tiêu thụ sự kiện slot hoặc đề xuất (ví dụ thông báo cho bác sĩ nếu D-23 đổi).
6. Constitution được sửa đổi (Nguyên tắc II) cho phép dependency runtime và hạ tầng mới.

Bước trung gian trước C: nếu chỉ độ tin cậy của kích hoạt không đủ (tỉ lệ lỗi Engine thực tế cao), chuyển sang B' (transactional outbox, không broker), đúng như cải tiến Should Have mà Human ghi ở D-32. Lộ trình chuyển đổi giữ CSDL làm nguồn sự thật, bảng `appointment_offers` và các chỉ mục duy nhất, nên BR-05, BR-10 không phải viết lại.

### 10.1 Bản ghi ADR đề xuất (AI soạn, Human duyệt)

`RequirementReview.md` (R-22) yêu cầu đưa trade-off Fairness vào ADR ở Activity 2. Nội dung dưới đây theo mẫu `doc/adr/README.md`; đề xuất lưu thành `doc/adr/008-offer-engine-in-process.md` ở bước hiện thực (không tạo trong bài nộp này vì `doc/` nằm ngoài thư mục nộp).

| Mục ADR | Nội dung |
| --- | --- |
| Tiêu đề | ADR-008: Offer Engine in-process, CSDL là nguồn sự thật, sweeper `setInterval` |
| Trạng thái | Chấp nhận (Human D-24, 2026-11-25) |
| Bối cảnh | Slot trống cần được đề xuất tự động; hai điểm kích hoạt trong luồng đang chạy; hết hạn 15 phút không gắn với request; không được thêm dependency, không đổi 16 endpoint |
| Phương án đã cân nhắc | A đồng bộ trong service; B Engine in-process; C broker và worker (mục 2 đến 7) |
| Quyết định | B kèm 6 ràng buộc ở mục 9; `src/engine/` là tầng con dưới service (Engine chỉ gọi repository, không gọi service) |
| Hệ quả tích cực | Đáp ứng đủ Must; cô lập lỗi; không hạ tầng mới; dễ tắt |
| Hệ quả tiêu cực | Trễ một chu kỳ quét; bỏ lỡ kích hoạt khi Engine lỗi (D-32); Fairness: người đặt trực tiếp có thể thắng người đang chờ (D-18) |
| Khi nào xem lại | Sáu điều kiện ở mục 10; tỉ lệ đề xuất `superseded` cao (R-22); tỉ lệ lỗi Engine thực tế cao (D-32) |

---

## 11. Human checkpoint - Architecture Decision

| Câu hỏi checkpoint (đề bài) | Kết luận của Human | Human đã xác nhận / sửa / bác bỏ |
| --- | --- | --- |
| Rà soát kết quả đánh giá của AI | Đạt, sau khi sửa | Xác nhận tiêu chí cổng và lý do chấm điểm. Sửa điểm "Chi phí vận hành" của B từ 5 xuống 4 (mục 6). Đồng ý với phản biện 5.1 số 1: lý do loại A được viết lại trung thực (`SAVEPOINT` cô lập được lỗi chọn ứng viên; lý do còn lại là hết hạn cần cơ chế định kỳ riêng, khóa lâu hơn trong F-2, Nguyên tắc III), ghi ở mục 9. Đồng ý với phản biện số 6: quyết định được giữ tới bước này dù research R-01 đã có khuyến nghị B. Sửa phép tính độ nhạy của A thành 2.30 (mục 7). Xác nhận giải thích khác biệt với research R-01 (mục 6.1). |
| Thảo luận các trade-offs giữa các phương án | Đạt | Trade-off chính được cân: đơn giản (A) với đáp ứng Must; độ tin cậy và mở rộng (C) với chi phí vận hành và ràng buộc bất biến; với B: độ trễ có giới hạn, Fairness (D-18), bỏ lỡ kích hoạt (OQ-07). Phân tích độ nhạy (mục 7) được dùng để viết điều kiện chuyển đổi. |
| Xem xét các yếu tố thực tế như nguồn lực, thời gian, ngân sách và chiến lược phát triển hệ thống | Đạt | Nguồn lực: một học viên. Thời gian: Day 2 thiết kế, Day 3 hiện thực. Ngân sách: không có hạ tầng ngoài `db`, `app` của `docker-compose.yml`. Chiến lược: MedBook là bản demo dạy học, ngăn xếp cố định (ADR-007), ưu tiên không phá hệ thống đang chạy (Nguyên tắc I). Cả bốn yếu tố đều nghiêng về B. |
| Quyết định phương án kiến trúc cuối cùng | Đã quyết định | **D-24: Option B** cùng 6 ràng buộc ở mục 9 và tầng con `src/engine/` được chấp thuận; A, C bị loại với lý do ghi ở mục 9. Việc tiếp theo cho Day 3: ADR-008 và đoạn làm rõ Nguyên tắc III. |
| Ghi nhận các rủi ro được chấp nhận và các giả định cần theo dõi trong quá trình triển khai | Đạt | Chấp nhận: trễ một chu kỳ quét (D-12), Fairness (D-18). Chuyển Bước 5.1 để quyết mức chấp nhận: OQ-07 (kết quả D-32), OQ-05 (kết quả D-33). Giả định cần theo dõi: một tiến trình ứng dụng theo `docker-compose.yml` hiện có (nhiều bản sao là điều kiện 1 ở mục 10); chu kỳ quét đủ nhỏ để giữ ngưỡng 60 giây; tỉ lệ đề xuất `expired`, `superseded` khi có số liệu (R-16, R-22, Q-28). |
