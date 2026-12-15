// FR-018 (D-07, D-35; T104, AI đề xuất tách như slotOverlap.js của checkpoint T082, F6): định nghĩa duy nhất của
// remainingSeconds cho đối tượng Đề xuất (API-04, API-05, API-06) và pendingOffer của mục chờ (API-02). Tính tại máy
// chủ theo now() của CSDL, làm tròn xuống giây; bằng 0 khi đề xuất không còn pending hoặc đã quá expires_at mà lượt quét
// chưa chạy. Alias `o` là bảng appointment_offers trong câu SQL của người dùng hằng số này. Tách file riêng vì
// waitingListRepository không require được offerRepository (offerRepository đã require waitingListRepository).
const REMAINING_SECONDS_SQL = `case when o.status = 'pending' and o.expires_at > now()
        then floor(extract(epoch from o.expires_at - now()))::int else 0 end`;

module.exports = { REMAINING_SECONDS_SQL };
