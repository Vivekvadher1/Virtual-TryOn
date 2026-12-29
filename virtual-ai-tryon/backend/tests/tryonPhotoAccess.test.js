const test = require("node:test");
const assert = require("node:assert/strict");

const {
  createPhotoAccessToken,
  verifyPhotoAccessToken,
} = require("../utils/tryonPhotoAccess");

process.env.JWT_SECRET =
  "test-only-secret-that-is-at-least-32-characters-long";

const userId = "65f000000000000000000001";
const imageUrl =
  "https://res.cloudinary.com/example/image/upload/virtual-ai-tryon/user-photos/photo.jpg";

test("accepts a valid token for the same user and image", () => {
  const token = createPhotoAccessToken(userId, imageUrl);
  assert.equal(verifyPhotoAccessToken(token, userId, imageUrl), true);
});

test("rejects a token for a different user", () => {
  const token = createPhotoAccessToken(userId, imageUrl);
  assert.equal(
    verifyPhotoAccessToken(token, "65f000000000000000000002", imageUrl),
    false,
  );
});

test("rejects a token for a different image URL", () => {
  const token = createPhotoAccessToken(userId, imageUrl);
  assert.equal(
    verifyPhotoAccessToken(
      token,
      userId,
      "https://res.cloudinary.com/example/image/upload/virtual-ai-tryon/user-photos/other.jpg",
    ),
    false,
  );
});

test("rejects a tampered token", () => {
  const token = createPhotoAccessToken(userId, imageUrl);
  const tampered = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;
  assert.equal(verifyPhotoAccessToken(tampered, userId, imageUrl), false);
});

test("rejects malformed and missing tokens", () => {
  assert.equal(verifyPhotoAccessToken("", userId, imageUrl), false);
  assert.equal(verifyPhotoAccessToken("not-a-token", userId, imageUrl), false);
});
