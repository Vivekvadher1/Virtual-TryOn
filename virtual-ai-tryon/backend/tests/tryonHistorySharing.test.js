const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const express = require("express");
const crypto = require("node:crypto");

const OWNER_ID = "65f000000000000000000001";
const OTHER_USER_ID = "65f000000000000000000002";
const LOOK_ID = "65f000000000000000000010";
const RESULT_URL = "https://res.cloudinary.com/example/image/upload/result.jpg";
const GARMENT_URL = "https://res.cloudinary.com/example/image/upload/garment.jpg";

let record;

function createRecord(overrides = {}) {
  return {
    _id: LOOK_ID,
    user: OWNER_ID,
    product: null,
    productName: "Test look",
    color: "Sage",
    size: "M",
    resultImageUrl: RESULT_URL,
    cloudinaryPublicId: "history/result",
    garmentImageUrl: GARMENT_URL,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    shareToken: undefined,
    ...overrides,
  };
}

function documentFor(data) {
  if (!data) return null;
  const doc = { ...data };
  doc.enableSharing = function () {
    this.shareToken = crypto.randomBytes(32).toString("hex");
    return this.shareToken;
  };
  doc.save = async function () {
    record = { ...this };
    return this;
  };
  doc.deleteOne = async function () {
    record = null;
  };
  return doc;
}

class FakeQuery {
  constructor(value, projection = "") {
    this.value = value;
    this.projection = projection;
  }
  select(projection) {
    this.projection = projection;
    return this;
  }
  sort() {
    return this;
  }
  lean() {
    if (Array.isArray(this.value)) {
      return Promise.resolve(this.value.map((item) => this.toLean(item)));
    }
    return Promise.resolve(this.toLean(this.value));
  }
  toLean(value) {
    if (!value) return null;
    if (this.projection.includes("+shareToken")) return { ...value };
    if (this.projection.includes("productName")) {
      const {
        _id, product, productName, color, size, resultImageUrl,
        garmentImageUrl, createdAt,
      } = value;
      return { _id, product, productName, color, size, resultImageUrl, garmentImageUrl, createdAt };
    }
    return { ...value };
  }
  then(resolve, reject) {
    return Promise.resolve(documentFor(this.value)).then(resolve, reject);
  }
}

const fakeHistory = {
  findOne(filter) {
    if (!record) return new FakeQuery(null);
    const matches = Object.entries(filter).every(([key, value]) => record[key] === value);
    return new FakeQuery(matches ? record : null);
  },
  find(filter) {
    return new FakeQuery(record && record.user === filter.user ? [record] : []);
  },
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "../models/tryonHistory" && parent?.filename?.endsWith("tryonHistoryRoutes.js")) {
    return fakeHistory;
  }
  if (request === "../config/cloudinary" && parent?.filename?.endsWith("tryonHistoryRoutes.js")) {
    return { uploader: { destroy: async () => ({ result: "ok" }), upload: async () => ({ secure_url: RESULT_URL, public_id: "history/result" }) } };
  }
  if (request === "../middleware/authmiddleware" && parent?.filename?.endsWith("tryonHistoryRoutes.js")) {
    return {
      requireAuth(req, res, next) {
        const userId = req.get("x-test-user");
        if (!userId) return res.status(401).json({ success: false, message: "Authentication required." });
        req.user = { _id: userId };
        next();
      },
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const router = require("../routes/tryonHistoryRoutes");
Module._load = originalLoad;

const app = express();
app.use(express.json());
app.use("/api/tryon-history", router);

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/tryon-history`;
});

test.after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

function auth(userId = OWNER_ID) {
  return { "x-test-user": userId };
}

test.beforeEach(() => {
  record = createRecord();
});

test("history API responses are not cacheable", async () => {
  const response = await fetch(baseUrl, { headers: auth() });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("history listing requires authentication", async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 401);
});

test("an authenticated user only receives their own history", async () => {
  const response = await fetch(baseUrl, { headers: auth(OTHER_USER_ID) });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(body.data, []);
});

test("public sharing rejects malformed and unknown tokens without exposing a record ID", async () => {
  for (const token of ["bad-token", "a".repeat(64)]) {
    const response = await fetch(`${baseUrl}/share/${token}`);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});

test("only the owning user can enable a public share link", async () => {
  const response = await fetch(`${baseUrl}/${LOOK_ID}/share`, {
    method: "POST",
    headers: auth(OTHER_USER_ID),
  });
  assert.equal(response.status, 404);
  assert.equal(record.shareToken, undefined);
});

test("owner can explicitly enable sharing and public response omits private fields", async () => {
  const enableResponse = await fetch(`${baseUrl}/${LOOK_ID}/share`, {
    method: "POST",
    headers: auth(),
  });
  const enabled = await enableResponse.json();
  assert.equal(enableResponse.status, 200);
  assert.match(enabled.data.shareToken, /^[a-f0-9]{64}$/);

  const publicResponse = await fetch(`${baseUrl}/share/${enabled.data.shareToken}`);
  const publicBody = await publicResponse.json();
  assert.equal(publicResponse.status, 200);
  assert.equal(publicResponse.headers.get("cache-control"), "no-store");
  assert.equal(publicBody.data.productName, "Test look");
  assert.equal("user" in publicBody.data, false);
  assert.equal("shareToken" in publicBody.data, false);
  assert.equal("cloudinaryPublicId" in publicBody.data, false);
});

test("only the owner can revoke sharing and revocation invalidates the public token", async () => {
  record.shareToken = crypto.randomBytes(32).toString("hex");
  const token = record.shareToken;

  const forbidden = await fetch(`${baseUrl}/${LOOK_ID}/share`, {
    method: "DELETE",
    headers: auth(OTHER_USER_ID),
  });
  assert.equal(forbidden.status, 404);
  assert.equal(record.shareToken, token);

  const revoked = await fetch(`${baseUrl}/${LOOK_ID}/share`, {
    method: "DELETE",
    headers: auth(),
  });
  assert.equal(revoked.status, 200);
  assert.equal(record.shareToken, undefined);

  const publicResponse = await fetch(`${baseUrl}/share/${token}`);
  assert.equal(publicResponse.status, 404);
});

test("deleting a saved look removes its active public share", async () => {
  record.shareToken = crypto.randomBytes(32).toString("hex");
  const token = record.shareToken;

  const deleted = await fetch(`${baseUrl}/${LOOK_ID}`, {
    method: "DELETE",
    headers: auth(),
  });
  assert.equal(deleted.status, 200);
  assert.equal(record, null);

  const publicResponse = await fetch(`${baseUrl}/share/${token}`);
  assert.equal(publicResponse.status, 404);
});
