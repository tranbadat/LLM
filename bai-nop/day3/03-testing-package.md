# Testing Package - Bước 22 (CT-10): Kiểm thử bổ sung từ tiêu chí chấp nhận

| Mục | Nội dung |
| --- | --- |
| Hoạt động | WB-3 - Day 3 Phần B - Bước 22: Bổ sung kiểm thử từ tiêu chí chấp nhận (coding task CT-10, task T132 đến T138) |
| Thành viên nhóm | Trần Bá Đạt |
| MSSV | 20252129M |
| Hình thức | Nhóm |
| Ngày | 2026-12-11 |
| Chức năng | Dynamic Appointment Rescheduling & Waiting List Management (MedBook), tính năng `001-waiting-list` |
| Đầu vào | `specs/001-waiting-list/spec.md` (53 AC, SC-001 đến SC-008), `specs/001-waiting-list/tasks.md` (Phase 13, ma trận phủ AC, các ghi chú checkpoint), `specs/001-waiting-list/quickstart.md` (K-2 đến K-7b), `research.md` R-10, quyết định D-44, D-45, D-54 |
| Đầu ra | `tests/offerFlows.test.js` (12 test mới), `tests/helpers/sweepFixtures.js` (nhận `setExpiresIn`), đổi tên hai test API-02 (tiền tố MA-04), cột Trạng thái của ma trận phủ AC trong `tasks.md`, file này |
| Bước kế tiếp | Bước 23: code review (`bai-nop/day3/04-code-review-report.md` theo hướng dẫn) |

**Quy ước**

- Mục 1 đến 5 là số liệu đo được và **AI đề xuất**; mục 6 tách riêng phần **Human quyết định** và các AI đề xuất
  của bước 22 cùng trạng thái duyệt. Điểm chưa có căn cứ được ghi **Cần xác nhận**.
- Mọi lần chạy test dùng cơ sở dữ liệu kiểm thử riêng tạo mới trong container `medbook-db-1` (không bao giờ dùng CSDL
  `medbook`, HT-GAP-14) và xóa sau khi chạy.
- Mã mới của tài liệu này: `MU-xx` (đột biến của bước 22). Mã `M-xx` của `unit-test-report.md` (Activity 1) giữ nguyên
  nghĩa cũ.
- Tên test được trích nguyên văn (tiếng Anh, theo quy ước của repo); mỗi tên mang mã AC, MA hoặc SC mà test chứng minh
  (Nguyên tắc VIII).

**Khác biệt so với hướng dẫn bước 22** (`HUONG-DAN-DAY-DU.md`, mục "Bước 22")

- Hướng dẫn ghi test mới nằm ở `tests/waitlist.test.js`. `tasks.md` (T132 đến T135) chỉ định
  `tests/offerFlows.test.js` cho phần xuyên story; test của từng coding task đã viết trong chính CT đó, ở các file
  riêng theo thành phần (`offerEngine`, `offerTriggers`, `offerAccept`, `offerDecline`, `offerSweeper`,
  `offerSweeperLocking`, `myOffers`, `waitlistMonitor`, `waitlistRemove`). `tests/waitlist.test.js` chỉ đổi tên một
  test (T137).
- Hướng dẫn đo coverage bằng `node --test --experimental-test-coverage tests/*.test.js`. Lệnh này chạy các file song
  song trên cùng một CSDL nên các file khóa bảng ngược thứ tự và xóa dữ liệu của nhau; xem mục 4.

## 1. Bảng AC -> test

Nguồn: `grep -ohE "AC-[1-6]\.[0-9]+" tests/*.test.js | sort -u` cho đủ 53 mã, trùng khớp tập mã AC của `spec.md`
(đối chiếu bằng `comm`, không lệch mã nào). Bảng dưới đây dựng tự động từ tên test (`test("...")`) của
`tests/*.test.js` ngày 2026-12-11: cột "File test" ghi số test có mã trong tên ở từng file; cột "Test tiêu biểu" là
test đầu tiên có mã theo thứ tự tên file, bỏ qua `tests/offerFlows.test.js` khi mã còn có test ở file khác; cột "CT-10" đánh dấu mã có thêm test chuỗi đầu cuối hoặc đồng thời ở
`tests/offerFlows.test.js`.

| Mã | Story | File test (số test có mã trong tên) | Test tiêu biểu | CT-10 |
| --- | --- | --- | --- | --- |
| AC-1.1 | US-01 | `waitlist.test.js` (1), `waitlist.unit.test.js` (2) | `waitlist.test.js`: "AC-1.1 staff adds a patient without a doctor and sees the active entry in the list" |  |
| AC-1.2 | US-01 | `waitlist.test.js` (1), `waitlist.unit.test.js` (1) | `waitlist.test.js`: "AC-1.2 staff adds a patient with a doctor of the same specialization" |  |
| AC-1.3 | US-01 | `waitlist.qa.test.js` (1), `waitlist.test.js` (1) | `waitlist.qa.test.js`: "TS-08 AC-1.3 BR-02 concurrent adds for different specializations or different patients all succeed" |  |
| AC-1.4 | US-01 | `waitlist.qa.test.js` (1), `waitlist.test.js` (2), `waitlist.unit.test.js` (1) | `waitlist.qa.test.js`: "TS-07 AC-1.4 FR-002 NFR-04 ten concurrent adds for one patient and specialization store exactly one entry" |  |
| AC-1.5 | US-01 | `waitlist.test.js` (2), `waitlist.unit.test.js` (2) | `waitlist.test.js`: "AC-1.5 missing required fields are rejected with a Vietnamese message naming the field" |  |
| AC-1.6 | US-01 | `waitlist.test.js` (2), `waitlist.unit.test.js` (5) | `waitlist.test.js`: "AC-1.6 unknown patient, specialization or doctor is rejected without technical details" |  |
| AC-1.7 | US-01 | `waitlist.test.js` (1), `waitlist.unit.test.js` (2), `waitlistRemove.test.js` (1) | `waitlist.test.js`: "AC-1.7 a patient can neither add to nor view the waiting list" |  |
| AC-2.1 | US-02 | `myOffers.test.js` (1), `offerEngine.test.js` (1), `offerFlows.test.js` (1), `offerTriggers.test.js` (1) | `myOffers.test.js`: "AC-2.1 BR-11 FR-014 D-07 after Linh cancels her appointment for S, An's GET /api/my-offers shows the pending offer with every offer field, ISO 8601 UTC times and 0 < remainingSeconds <= 900" | có |
| AC-2.2 | US-02 | `offerTriggers.test.js` (4) | `offerTriggers.test.js`: "AC-2.2 BR-01 R-04 staff blocking then reopening S keeps the HT-API-11 responses and gives An one pending offer" |  |
| AC-2.3 | US-02 | `offerTriggers.test.js` (1) | `offerTriggers.test.js`: "AC-2.3 BR-01 HT-GAP-19 cancelling a confirmed appointment, by the patient or by staff, creates the offer as for a booked one" |  |
| AC-2.4 | US-02 | `offerEngine.test.js` (3), `offerFlows.test.js` (1) | `offerEngine.test.js`: "AC-2.4 BR-04 the highest priority wins, then the earliest entry time within the same priority" | có |
| AC-2.5 | US-02 | `offerEngine.test.js` (1) | `offerEngine.test.js`: "AC-2.5 D-40 entries of another specialization or another designated doctor are skipped and stay unchanged" |  |
| AC-2.6 | US-02 | `offerEngine.test.js` (1) | `offerEngine.test.js`: "AC-2.6 BR-03 d a patient with an overlapping active appointment at another doctor is skipped" |  |
| AC-2.7 | US-02 | `offerEngine.test.js` (2) | `offerEngine.test.js`: "AC-2.7 BR-03 f BR-15 a patient holding a pending offer overlapping S through another entry is skipped" |  |
| AC-2.8 | US-02 | `offerEngine.test.js` (4), `offerFlows.test.js` (1) | `offerEngine.test.js`: "AC-2.8 BR-16 a slot starting in 20 minutes gets no offer and stays available" | có |
| AC-2.9 | US-02 | `offerEngine.test.js` (1), `offerTriggers.test.js` (2) | `offerEngine.test.js`: "AC-2.9 BR-13 reasons outside the five trigger reasons never create an offer" |  |
| AC-2.10 | US-02 | `offerEngine.test.js` (1), `offerTriggers.test.js` (4) | `offerEngine.test.js`: "AC-2.10 BR-12 FR-013 with no matching active entry no offer is created and S stays available" |  |
| AC-2.11 | US-02 | `offerEngine.test.js` (3), `offerFlows.test.js` (1) | `offerEngine.test.js`: "AC-2.11 BR-05 a concurrent and repeated evaluations of S keep the existing pending offer of An unchanged" | có |
| AC-2.12 | US-02 | `offerTriggers.test.js` (2) | `offerTriggers.test.js`: "AC-2.12 FR-024 D-32 an Engine failure after the cancel commit keeps the HT-API-16 success, leaves S available without offer and logs slotId and reason" |  |
| AC-2.13 | US-02 | `myOffers.test.js` (3) | `myOffers.test.js`: "AC-2.13 BR-11 BR-14 FR-021 D-14 D-22 An only sees her own offers, newest createdAt first then higher id first, with no waiting-list, priority or other-patient field" |  |
| AC-2.14 | US-02 | `offerEngine.test.js` (3) | `offerEngine.test.js`: "AC-2.14 BR-05 b an entry holding a pending offer for a non-overlapping T is skipped and the next candidate gets S" |  |
| AC-2.15 | US-02 | `offerEngine.test.js` (2) | `offerEngine.test.js`: "AC-2.15 BR-05 the patient gets a separate offer for U through another specialization when U does not overlap T" |  |
| AC-2.16 | US-02 | `offerEngine.test.js` (2) | `offerEngine.test.js`: "AC-2.16 D-31 an appointment 08:00-08:30 only touches S 08:30-09:00 at the edge and does not block the offer" |  |
| AC-2.17 | US-02 | `offerEngine.test.js` (2) | `offerEngine.test.js`: "AC-2.17 D-28 a direct booking keeps the entry active and does not block a non-overlapping S" |  |
| AC-3.1 | US-03 | `offerAccept.test.js` (1), `offerFlows.test.js` (1) | `offerAccept.test.js`: "AC-3.1 BR-07 FR-015 An accepting in person books S atomically: appointment booked, S booked, entry fulfilled, offer accepted" | có |
| AC-3.2 | US-03 | `offerAccept.test.js` (2), `offerFlows.test.js` (1) | `offerAccept.test.js`: "AC-3.2 BR-10 FR-019 FR-032 D-34 when Linh has already booked S, An's accept gets 409 Khung giờ không còn khả dụng and the offer becomes superseded (slot_taken)" | có |
| AC-3.3 | US-03 | `offerAccept.test.js` (2), `offerFlows.test.js` (1) | `offerAccept.test.js`: "AC-3.3 BR-10 D-18 when staff has blocked S, An's accept gets 409 Khung giờ không còn khả dụng and the offer becomes superseded (slot_taken)" | có |
| AC-3.4 | US-03 | `offerAccept.test.js` (1), `offerFlows.test.js` (1) | `offerAccept.test.js`: "AC-3.4 BR-10 HT-BR-07 HT-BR-08 An accepting while Linh books S at the same moment: exactly one wins, S has one active appointment, no 500" | có |
| AC-3.5 | US-03 | `offerAccept.test.js` (1), `offerFlows.test.js` (1) | `offerAccept.test.js`: "AC-3.5 BR-07 R-13 two concurrent accepts by An create exactly one appointment, the other gets 409 Đề xuất không còn hiệu lực and the offer stays accepted" | có |
| AC-3.6 | US-03 | `offerAccept.test.js` (2), `offerFlows.test.js` (1), `offerService.unit.test.js` (1) | `offerAccept.test.js`: "AC-3.6 BR-06 BR-09 FR-018 accepting after the deadline, before any sweep, gets 409 Đề xuất đã hết hạn and creates nothing" | có |
| AC-3.7 | US-03 | `offerAccept.test.js` (1), `offerDecline.test.js` (1), `offerService.unit.test.js` (2) | `offerAccept.test.js`: "AC-3.7 AC-3.9 BR-14 FR-021 D-22 Linh or a staff member accepting An's offer gets 403 Không đủ quyền with only an error field, and the offer stays pending" |  |
| AC-3.8 | US-03 | `offerAccept.test.js` (4), `offerService.unit.test.js` (3) | `offerAccept.test.js`: "AC-3.8 FR-020 an unknown, non-numeric, partly numeric or out-of-range offer id gets 404 Không tìm thấy đề xuất and nothing changes" |  |
| AC-3.9 | US-03 | `offerAccept.test.js` (2), `offerDecline.test.js` (2) | `offerAccept.test.js`: "AC-3.7 AC-3.9 BR-14 FR-021 D-22 Linh or a staff member accepting An's offer gets 403 Không đủ quyền with only an error field, and the offer stays pending" |  |
| AC-3.10 | US-03 | `offerAccept.test.js` (1) | `offerAccept.test.js`: "AC-3.10 FR-026 D-26 accepting with online gives the same result and an online appointment" |  |
| AC-3.11 | US-03 | `offerAccept.test.js` (2), `offerService.unit.test.js` (1) | `offerAccept.test.js`: "AC-3.11 FR-026 D-26 a missing or unknown type gets 400 in Vietnamese, nothing is booked and the offer stays pending" |  |
| AC-3.12 | US-03 | `offerAccept.test.js` (6), `offerDecline.test.js` (1), `offerFlows.test.js` (2) | `offerAccept.test.js`: "AC-3.2 AC-3.12 R-13 a taken slot is reported before an overlapping appointment: the offer becomes superseded" | có |
| AC-4.1 | US-04 | `offerDecline.test.js` (2), `offerFlows.test.js` (1) | `offerDecline.test.js`: "AC-4.1 BR-08 FR-016 D-08 An declining returns 200 with the declined offer, Huy gets a new 15-minute offer for S and An stays on the waiting list" | có |
| AC-4.2 | US-04 | `offerDecline.test.js` (2) | `offerDecline.test.js`: "AC-4.2 BR-03 e BR-08 D-08 after An declines S, S freed again when Huy accepts then cancels is not offered to An, while An still gets another Tim mạch slot" |  |
| AC-4.3 | US-04 | `offerFlows.test.js` (1), `offerSweeper.test.js` (1), `offerSweeper.unit.test.js` (1) | `offerSweeper.test.js`: "AC-4.3 BR-09 FR-017 D-09 D-33 a sweep turns An's overdue offer into expired, Huy gets a new 15-minute offer for S, An stays active and is not offered S again" | có |
| AC-4.4 | US-04 | `offerFlows.test.js` (1), `offerSweeper.test.js` (2) | `offerSweeper.test.js`: "AC-4.4 BR-12 FR-013 D-11 when An lets the offer expire and Huy declines, no pending offer is left for S and S stays available" | có |
| AC-4.5 | US-04 | `offerSweeper.test.js` (1) | `offerSweeper.test.js`: "AC-4.5 BR-16 FR-009 an offer that expires when S starts in 25 minutes becomes expired and no new offer is made, even with Huy waiting" |  |
| AC-4.6 | US-04 | `offerAccept.test.js` (1), `offerFlows.test.js` (1), `offerSweeper.test.js` (1) | `offerAccept.test.js`: "AC-4.6 R-13 the locked re-read keeps the offer row until commit: a concurrent conditional status change without the slot lock waits, the accept wins and the change updates nothing" | có |
| AC-4.7 | US-04 | `offerFlows.test.js` (1), `offerSweeper.test.js` (1) | `offerSweeper.test.js`: "AC-4.7 BR-05 BR-09 two overlapping sweeps on the same overdue offer expire it once and S gets at most one new pending offer" | có |
| AC-4.8 | US-04 | `offerDecline.test.js` (1), `offerService.unit.test.js` (1) | `offerDecline.test.js`: "AC-4.8 BR-08 FR-020 declining an offer that is expired, accepted or declined gets 409 Đề xuất không còn hiệu lực and nothing changes" |  |
| AC-4.9 | US-04 | `offerDecline.test.js` (1), `offerFlows.test.js` (2), `offerSweeper.test.js` (3) | `offerDecline.test.js`: "AC-4.9 BR-10 FR-032 D-34 declining after Linh booked S gets 409 Khung giờ không còn khả dụng, the offer becomes superseded (slot_taken), Huy gets nothing and the Engine is not called" | có |
| AC-4.10 | US-04 | `myOffers.test.js` (2), `offerDecline.test.js` (2), `offerFlows.test.js` (1), `waitlistRemove.test.js` (1) | `myOffers.test.js`: "AC-4.10 FR-014 FR-032 D-34 D-35 superseded (slot_taken), declined and expired offers stay in An's list with remainingSeconds 0, and only superseded has a supersededReason" | có |
| AC-4.11 | US-04 | `offerConfig.startup.test.js` (2), `offerConfig.unit.test.js` (4) | `offerConfig.unit.test.js`: "AC-4.11 OFFER_TTL_MINUTES of 0, 30, 15.5 or abc is rejected with the 1 to 29 minute range, never defaulted" |  |
| AC-5.1 | US-05 | `waitlistMonitor.test.js` (2) | `waitlistMonitor.test.js`: "AC-5.1 BR-14 FR-022 D-36 the entry holding a pending offer shows pendingOffer with id, slotId, doctorName, date, startTime, endTime, expiresAt and remainingSeconds; other entries show pendingOffer null" |  |
| AC-5.2 | US-05 | `offerFlows.test.js` (1), `waitlistMonitor.test.js` (1) | `waitlistMonitor.test.js`: "AC-5.2 BR-07 HT-BR-10 HT-BR-11 after An accepts, staff see her booked appointment for the date of S, confirm and cancel work as before, An's entry moves to fulfilled and Huy then holds the offer for S" | có |
| AC-5.3 | US-05 | `waitlistMonitor.test.js` (2) | `waitlistMonitor.test.js`: "AC-5.3 BR-14 FR-022 D-13 after An declines, only Huy's entry shows the current pending offer for S, An's shows null and no entry carries an offer history field" |  |
| AC-6.1 | US-06 | `waitlist.qa.test.js` (1), `waitlistRemove.test.js` (2) | `waitlist.qa.test.js`: "TS-09 BR-02 AC-6.1 FR-030 an entry closed as removed or fulfilled no longer blocks a new active entry" |  |
| AC-6.2 | US-06 | `waitlistRemove.test.js` (1) | `waitlistRemove.test.js`: "AC-6.2 BR-02 FR-020 removing a fulfilled or an already removed entry gets 409 Chỉ gỡ được mục chờ đang hoạt động and nothing changes" |  |
| AC-6.3 | US-06 | `offerFlows.test.js` (1), `waitlistRemove.test.js` (1) | `waitlistRemove.test.js`: "AC-6.3 BR-02 BR-10 FR-029 D-29 removing An's entry while she holds a pending offer for S marks the entry removed and the offer superseded (entry_removed) in one transaction, Huy then gets a pending offer for S and An accepting the old offer gets 409" | có |
| MA-03 | - | `offerSweeper.test.js` (1) | `offerSweeper.test.js`: "MA-03 D-50 after a restart both pending offers survive, and the first sweep, run at once by startSweeper, expires only the overdue offer and offers its slot to the next candidate" |  |
| MA-04 | - | `offerDecline.test.js` (4), `offerService.unit.test.js` (2), `waitlist.test.js` (1), `waitlist.unit.test.js` (1), `waitlistRemove.test.js` (2) | `offerDecline.test.js`: "MA-04 D-44 an unknown, partly numeric, non-numeric or out-of-range offer id gets 404 Không tìm thấy đề xuất and nothing changes" |  |
| MA-05 | - | `myOffers.test.js` (2) | `myOffers.test.js`: "MA-05 BR-13 R-26 staff only change the time of S while An holds a pending offer: no new offer, An's offer keeps id, status and expiresAt, and API-04 shows the new time of S" |  |
| MA-06 | - | `offerEngine.test.js` (2) | `offerEngine.test.js`: "MA-06 D-39 a superseded (slot_taken) offer does not exclude the patient when S is free again" |  |
| MA-07 | - | `offerFlows.test.js` (1), `waitlistRemove.test.js` (1) | `waitlistRemove.test.js`: "MA-07 EF-14 RSK-12 IS-12 An accepting while staff remove her entry ends with exactly one success, never a 500 or a deadlock, and never an appointment for a removed entry" | có |
| MA-08 | - | `offerFlows.test.js` (1), `waitlistRemove.test.js` (1) | `waitlistRemove.test.js`: "MA-08 D-35 AC-4.10 after removal An's GET /api/my-offers shows the offer as superseded (entry_removed) with remainingSeconds 0, and accepting or declining it gets 409 Đề xuất không còn hiệu lực" | có |

**Kết luận mục 1**

- Không còn AC nào thiếu test: 53/53 AC có ít nhất một test mang đúng mã trong tên; 6/6 điểm MA-03 đến MA-08 cũng
  vậy. Hai test API-02 hiện có được thêm tiền tố `MA-04` (T137, chỉ đổi tên, nội dung không đổi):
  "MA-04 API-02 filters by status (default active) and specializationId, and rejects an unknown status"
  (`tests/waitlist.test.js`) và "MA-04 API-02 listEntries accepts fulfilled and removed and rejects any other status"
  (`tests/waitlist.unit.test.js`).
- Ma trận phủ AC cuối `tasks.md` (cột Trạng thái, T137): 51/53 AC "Đã có" hoặc "Đã xong"; AC-4.10, AC-5.1 và MA-08
  còn "Một phần" chỉ vì phần thử tay giao diện T141 (Phase 14, chưa làm). Phần API của ba mã này đã có test xanh.
- Test mới của bước 22 trong `tests/offerFlows.test.js`:

| Task | Kịch bản | Tên test |
| --- | --- | --- |
| T132 | K-2 -> K-3 | "AC-2.1 AC-3.1 AC-5.2 SC-001 SC-002 K-2 then K-3 over HTTP: Linh cancels S, An sees exactly one pending offer on her next GET /api/my-offers, accepts in person, staff see the booked appointment and confirm it, and An's entry is fulfilled" |
| T133 | K-5 | "AC-2.4 AC-4.1 AC-4.4 BR-12 K-5 over HTTP: Huy and Nhi both normal, Huy joined first and gets S; Huy declines and Nhi gets S for 15 minutes; Nhi lets it expire and after a sweep S has no pending offer, stays available and both entries stay active" |
| T134 | K-4 | "AC-3.2 K-4 over HTTP: Linh books S directly while An holds the offer; An's accept gets 409 Khung giờ không còn khả dụng, API-04 shows the offer superseded and Linh's booking is untouched" |
| T134 | K-4 | "AC-3.3 K-4 over HTTP: staff block S while An holds the offer; An's accept gets 409 Khung giờ không còn khả dụng and API-04 shows the offer superseded (slot_taken)" |
| T134 | K-4b | "AC-3.12 D-27 K-4b over HTTP: after An books another doctor at 09:15-09:45, accepting S (09:00-09:30) gets 409 Đã có lịch hẹn khác trùng giờ, the offer stays pending, S stays available and An can still decline" |
| T134 | K-4b | "AC-3.12 D-31 FR-031 K-4b over HTTP: a direct booking at 09:30-10:00 only touches S at the edge, so accepting S succeeds" |
| T134 | K-5b | "AC-4.9 AC-4.10 D-34 K-5b over HTTP: after Linh books S, An's decline gets 409 Khung giờ không còn khả dụng, the offer becomes superseded (slot_taken), Huy gets nothing, An stays active, API-04 still lists the offer and responding again gets 409 Đề xuất không còn hiệu lực" |
| T134 | K-5b | "AC-4.9 D-34 K-5b over HTTP, no action from An: once Linh has booked S the next sweep turns the offer into superseded (slot_taken) and makes no new offer for Huy" |
| T134 | K-6 | "AC-3.6 AC-4.3 BR-09 K-6 over HTTP: once An's offer is overdue, accepting it before any sweep gets 409 Đề xuất đã hết hạn and books nothing; the sweep then expires it, Huy gets a new 15-minute offer for S and An stays active without S again" |
| T134 | K-7 | "AC-2.8 BR-16 K-7 over HTTP: a slot created by staff to start in 20 minutes gets no offer after Linh books and cancels it and stays available, one starting in 40 minutes gets an offer" |
| T134 | K-7b | "AC-6.3 MA-08 D-29 D-35 K-7b over HTTP: removing An's entry while she holds the offer marks it removed and the offer superseded (entry_removed), Huy then gets a pending offer for S and An's accept of the old offer gets 409 Đề xuất không còn hiệu lực" |
| T135 | Trộn đồng thời | "SC-004 AC-2.11 AC-3.4 AC-3.5 AC-4.6 AC-4.7 MA-07 cancel, reopen, direct booking, block, accept, decline, sweep and removal mixed on one slot in a seeded pseudo-random order keep every invariant, give only contract outcomes, never a 500 and never deadlock" |

Cách viết (AI đề xuất, Human duyệt ngày 2026-12-11): mọi thao tác của người dùng đi qua HTTP như ở `quickstart.md` (slot tạo bằng
`POST /api/slots` của nhân viên); SQL chỉ dùng để kiểm kết quả, tính ngày giờ theo `Asia/Ho_Chi_Minh` và đẩy hạn phản
hồi về quá khứ (`expireOffer`); lượt quét gọi trực tiếp `sweepOnce()` thay cho chờ hẹn giờ. T135: 50 vòng
(`MIXED_CONCURRENCY_ROUNDS`), hạt giống cố định 20261211; mỗi vòng reset dữ liệu, dựng một trong ba trạng thái đầu
(S có đề xuất `pending` còn hạn, còn `EXPIRY_EDGE_MS` hoặc đã quá hạn; S `booked`; S bị chặn giờ), gửi đồng thời 3 đến
5 thao tác; kết quả kiểm bằng `assertInvariants()` (I-W1 đến I-W7, I-H1), tập kết quả được phép của từng thao tác theo
hợp đồng, không có `console.error` (500, lỗi Engine, 40P01), hạn 10 giây mỗi vòng (treo nghĩa là bế tắc), không cố
định bên thắng. Kế hoạch 50 vòng được kiểm trước khi chạy là có đủ tình huống của từng mã trong tên test.

## 2. Kết quả chạy test

| Lệnh | Kết quả |
| --- | --- |
| `npm test`, lần 1 (CSDL mới `medbook_ct10_run1`) | `tests 275`, `pass 275`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 28135`; mã thoát 0 |
| `npm test`, lần 2 (CSDL mới `medbook_ct10_run2`) | `tests 275`, `pass 275`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 27999`; mã thoát 0 |
| `npm test`, lần 3 và 4 (CSDL mới `medbook_ct10_run3`, `medbook_ct10_run4`; sau khi sửa chú thích đầu `tests/offerFlows.test.js`) | 275/275 xanh cả hai lần, `skipped 0`, `duration_ms` 28859 và 29133; mã thoát 0 |
| Phân rã | 263 test có từ trước bước 22 (số của commit `3a0b843`) + 12 test của `tests/offerFlows.test.js` |
| `tests/offerFlows.test.js` trong hai lần trên | 12/12 xanh; tổng 4,2 và 4,4 giây; riêng T135 3,6 và 3,9 giây |
| `node --test tests/offerFlows.test.js` (chạy riêng, CSDL `medbook_ct10`) | 12/12 xanh, 4,5 giây |
| `node --test tests/offerSweeper.test.js` (sau khi chuyển `setExpiresIn` ra helper) | 15/15 xanh |
| `node --test tests/waitlist.test.js`, `tests/waitlist.unit.test.js` (sau khi đổi tên hai test) | 18/18 và 18/18 xanh |
| `npx eslint .` | sạch, mã thoát 0 |
| `git diff 7667113 -- tests/api.test.js` | rỗng (SC-006: 14 test hiện có không đổi, vẫn xanh) |

- **Test hỏng ở bản cuối**: không có. Không phát hiện lỗi của code tính năng trong bước 22; không sửa file nào trong
  `src/`.
- **SC-006 (T136)**: `git diff 7667113 -- src/routes server.js` cho thấy `auth.routes.js`, `doctors.routes.js`,
  `appointments.routes.js` không đổi; `server.js` chỉ thêm gắn `offers.routes.js`, kiểm cấu hình đề xuất và
  `startSweeper()` trong `start()`; `waitingList.routes.js` chỉ thêm API-03 và ánh xạ `URIError` trong router danh
  sách chờ. Bản sửa 500 -> 401 của D3-27, D3-29 có test hồi quy RT-01, RT-02, RT-04 (`tests/auth.regression.test.js`)
  và RT-03 (`tests/auth.unit.test.js`), đều xanh.
- Test MA-05 thứ hai tự bỏ qua trong khoảng 23:20 đến 23:50 giờ Việt Nam (ghi chú checkpoint sau Phase 11 của
  `tasks.md`); hai lần chạy trên diễn ra ngoài khoảng đó nên `skipped 0`.

## 3. Test AI viết đúng và test phải sửa

### 3.1 Bước 22: test xanh ngay, chứng minh bằng đột biến

Mười hai test của bước 22 xanh ngay ở lần chạy đầu vì hành vi đã có từ CT-02 đến CT-08, nên không có pha đỏ tự nhiên.
Theo yêu cầu của bước, mỗi nhóm test được chứng minh có thể đỏ bằng đột biến: sao lưu file nguồn ra thư mục tạm, sửa
một điểm, chạy `node --test --test-name-pattern=<mẫu> tests/offerFlows.test.js` trên CSDL kiểm thử riêng, khôi phục,
so sha256 (cả 14 đột biến đều khôi phục byte cho byte; `src/` không đổi sau cùng).

| Mã | Task | Đột biến | Kết quả |
| --- | --- | --- | --- |
| MU-01 | T132 | Bỏ lời gọi Engine sau khi hủy lịch (`src/services/appointmentService.js`) | Bắt: "người dùng 1 phải thấy đúng một đề xuất pending cho slot 13" |
| MU-02 | T133 | Đảo thứ tự vào trước thành `w.created_at desc` trong truy vấn ứng viên (`src/repositories/offerRepository.js`) | Bắt: Nhi nhận S trước Huy ("người dùng 4 phải thấy ...") |
| MU-03 | T133 | Bỏ lời gọi Engine sau khi từ chối (`src/services/offerService.js`) | Bắt: Nhi không nhận S ("người dùng 5 phải thấy ...") |
| MU-04 | T134 K-4 | `acceptLocked` bỏ kiểm slot còn `available` | Bắt cả hai test K-4 (500 do chỉ mục `one_active_appointment_per_slot`) |
| MU-05 | T134 K-4b | Bỏ kiểm trùng giờ trong `assertSlotBookable` | Bắt test D-27 (mong 409 `Đã có lịch hẹn khác trùng giờ`) |
| MU-06 | T134 K-4b | Tính chạm mép là trùng (`<` thành `<=` trong `src/repositories/slotOverlap.js`) | Bắt test D-31 (nhận 409 thay cho 200) |
| MU-07 | T134 K-5b | `declineLocked` bỏ kiểm slot | Bắt test K-5b từ chối (nhận 200 thay cho 409) |
| MU-08 | T134 K-5b | Lượt quét bỏ bước `superseded` (`src/engine/offerSweeper.js`) | Bắt test K-5b không thao tác |
| MU-09 | T134 K-6 | Lượt quét không gọi Engine sau bước `expired` | Bắt test K-6 (Huy không nhận S) |
| MU-10 | T134 K-7 | `LEAD_TIME_MINUTES` bằng 0 (`src/engine/offerConfig.js`) | Bắt test K-7 (slot bắt đầu sau 20 phút vẫn có đề xuất) |
| MU-11 | T134 K-7b | Gỡ mục chờ không đổi đề xuất sang `superseded` (`src/services/waitingListService.js`) | Bắt test K-7b |
| MU-12 | T135 | Mở lại slot dù còn lịch hoạt động (bỏ kiểm đếm trong `src/services/slotService.js`) | Bắt ở vòng 6: "R-04: S có lịch hoạt động" |
| MU-13 | T135 | Đảo thứ tự khóa thành bệnh nhân -> slot trong `acceptLocked` | **T135 không bắt** (3/3 lần chạy xanh); bị bắt bởi "MA-07 EF-14 RSK-12 IS-12 An accepting while staff remove her entry ..." (`tests/waitlistRemove.test.js`, bế tắc thật `40P01`) và "AC-3.5 BR-07 R-13 two concurrent accepts by An ..." (`tests/offerAccept.test.js`: hàng rào của test chỉ nhận 1/2 lượt, phản hồi 500) |
| MU-14 | T135 | Bỏ lượt đọc lại đề xuất dưới khóa trong `acceptLocked` | **T135 không bắt** (3/3 lần chạy xanh); bị bắt bởi "AC-4.6 R-13 the locked re-read keeps the offer row until commit ..." (`tests/offerAccept.test.js`) |

Nhận xét (AI đề xuất): T135 là lưới an toàn xác suất. Các cửa sổ tranh khóa ngắn hơn độ lệch thời gian của HTTP nên
T135 không tái hiện được bế tắc của MU-13 hay lần chấp nhận chồng của MU-14; hai lỗi này do các test đích có hàng rào,
cổng khóa ở CT-04 và CT-07 bảo vệ. Ghi chú T082 của `tasks.md` từng chuyển việc phát hiện đảo thứ tự khóa sang "T112,
T135 (MA-07)"; số liệu trên cho thấy T112 bắt được, T135 thì không. Đã thử cho một phần hoặc mọi vòng gửi thao tác cùng
lúc (độ trễ 0): với hạt giống hiện tại MU-13 vẫn không bị bắt, nên không giữ thay đổi đó.

**Ghi nhận trong phiên bước 22** (AI tự sửa trước khi nộp, không phải lỗi của code):

- Bản nháp đầu của test K-4 (AC-3.2) có một câu khẳng định dùng biến chưa khai báo; ESLint báo trước khi chạy, câu này
  được viết lại để so lịch hẹn của Linh theo `id`.
- Lần đo đầu của T135 cho thấy phép trộn yếu: trong 50 vòng, thao tác chấp nhận bị bỏ qua 21 lần (không thấy đề xuất
  `pending`), đặt trực tiếp chỉ thành công 1 lần và chưa có lần chấp nhận nào nhận 409 `Khung giờ không còn khả dụng`.
  Sau khi chọn kịch bản có đề xuất gấp đôi và cho An làm mới danh sách tối đa 3 lần, lần đo lại có chấp nhận: 200 (4),
  409 `Đề xuất không còn hiệu lực` (9), 409 `Đề xuất đã hết hạn` (6), 409 `Khung giờ không còn khả dụng` (2), bỏ qua
  (12); đặt trực tiếp 201 (6); lượt quét chuyển `expired` (5).

### 3.2 Test đúng đã phát hiện lỗi thật của code (các đợt trước)

| Khi nào | Lỗi | Test phát hiện hoặc tái hiện | Cách xử lý | Nguồn |
| --- | --- | --- | --- | --- |
| Checkpoint T042 (CT-02) | Engine giữ khóa bệnh nhân của ứng viên bị loại tới hết giao dịch; hai lượt xét song song bế tắc `40P01`, slot trống không có đề xuất | Rà soát độc lập nêu finding M1; test của Engine đỏ trước khi sửa (bế tắc `40P01`, khóa của ứng viên bị loại không được nhả) | Human chốt D-47: mỗi ứng viên xét trong một savepoint | `tasks.md` T042; `spec.md` (Q về D-47); commit `cc52e72` |
| Checkpoint T042 | Lỗi rollback che lỗi gốc (L1) | Test đỏ trước khi sửa | Lỗi rollback chỉ ghi log, lỗi gốc được ném lại | `tasks.md` T042 |
| Checkpoint T082 (CT-04) | `URIError` của Express cho mã đề xuất không giải mã được (`%E0`) trả 400 | Hai test F1 đỏ (400 `Failed to decode param '%E0'`) | Router đổi thành 404 `Không tìm thấy đề xuất` | `tasks.md` T082, F1 |
| Checkpoint T082 | Đọc phản hồi lỗi sau commit làm Engine không chạy | Hai test F2 đỏ (spy Engine 0 lời gọi, cần đúng 1) | Gọi Engine trong `finally` | `tasks.md` T082, F2 |
| Checkpoint sau Phase 11 (CT-05) | Lượt quét đọc trạng thái slot không khóa nên hủy lịch hoặc mở lại chạy xen có thể để S trống không có đề xuất | Rà soát độc lập nêu finding F1; ba test mới ở `tests/offerSweeperLocking.test.js` đỏ trước khi sửa | Human chốt D-51 (`for update skip locked`) | `tasks.md` checkpoint sau Phase 11, F1; commit `7c22e0d` |
| Thử tay K-8 (T131) | `src/db/pool.js` không có `pool.on("error")`, CSDL cắt kết nối rảnh làm tiến trình sập | Lỗi P-1 gặp khi thử tay; `tests/dbPool.test.js` đỏ trước khi sửa (`Unhandled 'error' event`, `57P01`) | Human quyết định sửa ngay, có test | `tasks.md` ghi chú P-1 dưới T131; commit `3a0b843` |

Test viết đúng ngay và giữ vai trò bảo vệ hồi quy, chứng minh bằng đột biến: 5 đột biến ở T042 (mỗi đột biến làm đúng
test tương ứng đỏ); ba test F4 của T082 về bộ lọc trùng giờ (mỗi đột biến làm đúng một test đỏ); test F3 sau Phase 11
"D-49 R-07 the lock_timeout a sweep sets stays local to its transactions ..." (xanh trên code có sẵn, đột biến đổi
`true` thành `false` trong `set_config` làm test đỏ); bảy đột biến của T117 (gỡ mục chờ). Nguồn: các dòng T042, T082,
T117 và ghi chú F3 của checkpoint sau Phase 11 trong `tasks.md`.

### 3.3 Test AI viết sai và phải sửa (lỗi của test, code không đổi)

| Task | Triệu chứng | Nguyên nhân | Cách sửa | Nguồn |
| --- | --- | --- | --- | --- |
| T042 (M2) | Nhánh loại ứng viên chưa có test tất định | Test đồng thời T036, T037 không buộc hai giao dịch chạy chồng lên nhau, nên nhánh "loại ứng viên, xét người kế tiếp" có thể không được chạy tới mà test vẫn xanh | Thêm test tất định: `findTopCandidate` giả lập cùng một barrier để cả hai lượt xét chọn xong ứng viên rồi mới khóa | `tasks.md` T042; commit `cc52e72` |
| T042 (L6) | Thời hạn đề xuất đo được 1200 giây khi shell đặt `OFFER_TTL_MINUTES=20` | Test phụ thuộc biến `OFFER_*` của shell | Test không còn phụ thuộc biến `OFFER_*` của shell | `tasks.md` T042 |
| T055, T063 | Lần chạy đầu sau T068 đỏ | So `my-appointments` với mảng một phần tử trong khi seed đã có lịch của Linh | So theo `id` | `tasks.md` T055, T063 |
| T062 | Lần chạy đầu sau T068 đỏ | Ca `body: undefined` rơi về thân mặc định của helper nên đề xuất bị chấp nhận | Dùng `request()` không gửi thân | `tasks.md` T062 |
| T069 | Lần chạy đầu sau T081 đỏ | `OFFER_FIELDS` chưa được xuất từ helper | Chuyển `OFFER_FIELDS`, `HUNG_DETAILS` vào `tests/helpers/offerFixtures.js` | `tasks.md` T069 |
| T082 (F5) | Helper `changeOfferAfterLockedReread` không kết thúc khi bước đọc lại lỗi | Promise chỉ resolve ở nhánh thành công | Resolve trong `finally`; thêm `LOCK_TEST_TIMEOUT_MS` (30 giây) cho 13 test đồng thời | `tasks.md` T082 |
| T082 (I-W7) | Bốn test dừng ở `I-W7 bị vi phạm` | Truy vấn I-W7 của helper so mọi đề xuất với giờ slot hiện tại, trong khi I-W7 chỉ bảo đảm lúc tạo (R-26) | `assertInvariants({ skip, reason })`, bắt buộc có lý do | `tasks.md` T082; commit `a22329f` |
| T109 | Lần chạy đầu sau T118 test thứ tự kiểm tra đỏ | Tham số mặc định thay `undefined` bằng nhân viên nên vế không có tài khoản vẫn gửi header | Hằng `ANONYMOUS = null` | `tasks.md` T109 |
| T089 (F7) | Cổng của test AC-4.7 không còn bảo đảm hai lượt quét chồng nhau sau D-51 | Lượt thứ hai bỏ qua slot đang khóa thay vì chờ | Cổng mới `overlapTwoSweeps` theo `pg_stat_activity` | `tasks.md` checkpoint sau Phase 11, F7 |
| T094 (D-50) | Test chạy riêng đỏ không ổn định ("phải có đúng một đề xuất pending", mong 1, thực 0) | Dừng tiến trình con ngay khi đề xuất `expired`, trước khi Engine tạo đề xuất cho người kế tiếp | Chờ tới khi S có đề xuất `pending` rồi mới dừng | `tasks.md` checkpoint sau Phase 11 |

## 4. Báo cáo coverage

**Cách đo (Human D-54, CX-04)**: trên CSDL kiểm thử riêng mới (Node 20.9.0, cờ thử nghiệm có sẵn, không thêm
dependency, không thêm script npm):

```text
DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_ct10_cov \
  node --experimental-test-coverage tests/run-serial.js
```

Ngưỡng: mỗi file đích đạt ít nhất 80% số dòng **và** ít nhất 80% số nhánh. Lần đo: 275/275 xanh, `duration_ms 29522`.

**Vì sao không dùng lệnh của hướng dẫn**: `node --test --experimental-test-coverage tests/*.test.js` chạy các file
song song trong nhiều tiến trình trên cùng một CSDL. Các file cùng gọi `migrateAndSeed({ reset: true })`: giao dịch
migrate của file này và `TRUNCATE` của file kia khóa bảng theo thứ tự ngược nhau nên PostgreSQL báo bế tắc `40P01`, và
một file xóa dữ liệu khi test của file kia đang chạy (`research.md` R-10, quyết định D3-11, HT-GAP-14).
`activity1-development/unit-test-report.md` mục 6, 7 ghi lại 6/6 lần chạy theo cách song song đều hỏng 14 test với
`deadlock detected`, `code: '40P01'`. Vì vậy `npm test` chạy qua `tests/run-serial.js` (mỗi lúc một file) và D-54 đo
coverage qua chính runner này.

| File đích | Dòng % | Nhánh % | Hàm % | Dòng chưa phủ | Đạt (>= 80 / >= 80) |
| --- | ---: | ---: | ---: | --- | --- |
| `src/engine/offerConfig.js` | 100.00 | 100.00 | 100.00 | | Đạt |
| `src/engine/offerEngine.js` | 98.66 | 95.56 | 100.00 | 31, 32 (ném lỗi khi `slotId` không hợp lệ) | Đạt |
| `src/engine/offerSweeper.js` | 96.91 | 87.50 | 100.00 | 29, 30, 31 (nhánh rollback lỗi của `rollbackQuietly`) | Đạt |
| `src/services/offerService.js` | 100.00 | 100.00 | 100.00 | | Đạt |
| `src/services/waitingListService.js` | 100.00 | 97.56 | 100.00 | | Đạt |
| `src/repositories/offerRepository.js` | 100.00 | 91.89 | 100.00 | | Đạt |
| `src/repositories/offerRemainingSeconds.js` | 100.00 | 100.00 | 100.00 | | Đạt |
| `src/repositories/slotOverlap.js` | 100.00 | 100.00 | 100.00 | | Đạt |
| `src/repositories/waitingListRepository.js` | 100.00 | 83.33 | 100.00 | | Đạt |

- Kết quả: 9/9 file đích đạt ngưỡng của D-54.
- Số tổng của công cụ (dòng "all files", gồm cả file test và mọi file `src/`): dòng 98.48%, nhánh 95.61%, hàm 95.47%.
- Tham khảo, ngoài phạm vi D-54: các file có sẵn từ bản gốc như `src/repositories/doctorRepository.js` (dòng 38.30%),
  `src/routes/doctors.routes.js` (dòng 64.86%), `src/db/pool.js` (dòng 66.67%) thấp hơn vì các nhánh của chúng không
  thuộc tính năng 001 và không có test mới.
- T138 là task quy trình (finding G4 của `/speckit-analyze`): số liệu dùng cho code review ở bước 23, không chứng minh
  AC nào.

## 5. Giới hạn

- **Giao diện không có test tự động**: repo không có framework kiểm thử giao diện và Nguyên tắc II không cho thêm
  dependency. Giao diện CT-09 được kiểm bằng kiểm trình duyệt không giao diện 88/88 (commit `3a0b843`) và lần thử tay
  K-8 Human xác nhận đạt ngày 2026-12-11 (ghi chú T131). T141 (thử tay K-8 kèm đo SC-007, SC-008) thuộc Phase 14, chưa
  làm, nên AC-4.10, AC-5.1, MA-08 còn "Một phần" ở ma trận.
- **Khoảng trống ngoài phạm vi**: HT-GAP-01 (seed khi khởi động lại có thể đụng chỉ mục
  `one_active_appointment_per_slot`) và HT-GAP-05 (tạo được nhiều slot trùng giờ cho cùng bác sĩ) gặp khi thử K-8;
  Human quyết định ngày 2026-12-11 ghi nhận, giữ ngoài phạm vi tính năng 001 (ghi chú T131). Bước 22 không thêm test
  cho hai điểm này.
- **Test tự bỏ qua theo giờ**: test MA-05 thứ hai tự bỏ qua trong khoảng 23:20 đến 23:50 giờ Việt Nam vì
  `PUT /api/slots/:id` không đổi ngày; chạy trong khoảng đó sẽ có `skipped 1`.
- **T135 là lưới xác suất**: kế hoạch cố định theo hạt giống nhưng thứ tự thực tế ở CSDL phụ thuộc thời gian; MU-13,
  MU-14 cho thấy lỗi thứ tự khóa và thiếu đọc lại dưới khóa cần các test đích có hàng rào (mục 3.1).
- **Coverage**: cờ `--experimental-test-coverage` của Node 20.9 còn ở mức thử nghiệm; số liệu là của công cụ, chưa
  đối chiếu bằng công cụ thứ hai.
- **Cơ sở dữ liệu kiểm thử**: test xóa sạch mọi bảng của `DATABASE_URL` hiện hành (HT-GAP-14); phải chạy trên CSDL
  riêng như mọi lần chạy trong tài liệu này.

## 6. AI đề xuất và Human quyết định

**Human quyết định (đã ghi trong `spec.md`, `tasks.md`)**

| Mã | Nội dung | Nguồn |
| --- | --- | --- |
| D-44 | Cách kiểm thử MA-03 đến MA-08: không thêm AC, mỗi điểm một task kiểm thử riêng | `tasks.md` ma trận phủ AC; `research.md` R-10 |
| D-45 | Ngưỡng và cách đo SC-001 đến SC-008 (áp vào T083, T084, T132, T141) | `tasks.md` dòng Human quyết định |
| D-54 | Đo coverage bằng `node --experimental-test-coverage tests/run-serial.js`, ngưỡng 80% dòng và 80% nhánh cho mỗi file đích | `spec.md` phiên 2026-12-10; `tasks.md` CX-04, T138 |
| D3-11 | Chạy test tuần tự qua `tests/run-serial.js` | `activity1-development/development-context.md` |
| 2026-12-11 | K-8 đạt; HT-GAP-01, HT-GAP-05 ngoài phạm vi; sửa P-1 có test | `tasks.md` ghi chú T131 |
| 2026-12-11 | Duyệt AI đề xuất 1 đến 4 của bước 22 (danh sách bên dưới), sau khi xem kết quả kiểm chứng bước 22 | `tasks.md` T132, T134, T135 |

**AI đề xuất trong bước 22** (ghi tại các dòng T132 đến T137 của `tasks.md`). Đề xuất 1 đến 4: **Human duyệt ngày
2026-12-11**. Đề xuất 5 không nằm trong danh sách đã trình Human duyệt nên vẫn là AI đề xuất.

1. Viết T132 đến T134 qua HTTP như `quickstart.md`, SQL chỉ để kiểm và tính ngày; gọi `sweepOnce()` trực tiếp.
2. K-7 dùng Huy làm ứng viên (Huy không có lịch mẫu nên kết quả không phụ thuộc giờ chạy); thêm mã MA-08 vào tên test
   K-7b và cột Test của dòng MA-08 trong ma trận.
3. Thiết kế T135: hạt giống 20261211, bộ sinh đồng dư tuyến tính 32 bit, 3 đến 5 thao tác mỗi vòng, độ trễ gửi 0 đến
   8 ms, kịch bản có đề xuất chọn gấp đôi, An làm mới danh sách tối đa 3 lần cách 10 ms, hạn 10 giây mỗi vòng, tập kết
   quả được phép của từng thao tác (chấp nhận không có 409 trùng giờ vì An không có lịch trùng S trong vòng), kiểm
   thêm ngoài bất biến (R-04; số lần chấp nhận 200 bằng số đề xuất `accepted`, AC-3.5; S không còn `pending` khi đã có
   lịch từ đề xuất, AC-4.6; không đề xuất nào bị hai lượt quét cùng đổi, AC-4.7).
4. Chuyển `setExpiresIn` từ `tests/offerSweeper.test.js` sang `tests/helpers/sweepFixtures.js` để T135 dùng chung
   (thân hàm giữ nguyên).
5. Không tách `tests/offerFlows.test.js` (680 dòng, dưới giới hạn 800).

Chưa có điểm nào cần Human quyết định thêm để đóng bước 22. Không có lỗi của code được báo cáo trong bước này.
