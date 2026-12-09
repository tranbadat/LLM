// Client HTTP dùng chung cho kiểm thử QA của CT-01: test tích hợp (tests/waitlist.qa.test.js) và script black-box
// (tests/qa/waitlist-api-smoke.js). Chỉ dùng fetch có sẵn của Node 20, không thêm dependency (Nguyên tắc II).
const { USERS, ENTRY_STATUSES } = require("./waitlist-qa-data");

const WAITING_LIST_PATH = "/api/waiting-list";
const JSON_HEADERS = Object.freeze({ "Content-Type": "application/json" });
const DEMO_USER_HEADER = "X-Demo-User-Id";

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function withDemoUser(headers, userId) {
  return userId === undefined ? headers : { ...headers, [DEMO_USER_HEADER]: String(userId) };
}

function createClient(baseUrl) {
  // Gửi yêu cầu thô: body và header được truyền nguyên trạng để kiểm cả trường hợp sai định dạng.
  async function send(path, { method = "GET", userId, headers = {}, body } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: withDemoUser(headers, userId),
      body,
    });
    const text = await response.text();
    return {
      status: response.status,
      contentType: response.headers.get("content-type"),
      body: parseJson(text),
      text,
    };
  }

  function addEntry(payload, userId = USERS.MAI_STAFF) {
    return send(WAITING_LIST_PATH, {
      method: "POST",
      userId,
      headers: JSON_HEADERS,
      body: JSON.stringify(payload),
    });
  }

  function listEntries(query = "", userId = USERS.MAI_STAFF) {
    return send(`${WAITING_LIST_PATH}${query}`, { userId });
  }

  // Mọi mục chờ ở cả ba trạng thái, đọc qua API-02 (không truy cập CSDL).
  async function listAllStatuses(userId = USERS.MAI_STAFF) {
    const results = await Promise.all(
      ENTRY_STATUSES.map((status) => listEntries(`?status=${status}`, userId)),
    );
    return results.flatMap((result) => result.body.data);
  }

  return { send, addEntry, listEntries, listAllStatuses };
}

module.exports = { createClient, WAITING_LIST_PATH, JSON_HEADERS };
