const crypto = require("crypto");

const MAX_PHOTO_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

function getSigningSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return secret;
}

function encode(value) {
  return Buffer.from(value).toString("base64url");
}

function createPhotoAccessToken(
  userId,
  imageUrl,
  expiresInSeconds = MAX_PHOTO_ACCESS_TOKEN_TTL_SECONDS,
) {
  if (
    !Number.isSafeInteger(expiresInSeconds) ||
    expiresInSeconds < 1 ||
    expiresInSeconds > MAX_PHOTO_ACCESS_TOKEN_TTL_SECONDS
  ) {
    throw new RangeError(
      `Photo access token lifetime must be between 1 and ${MAX_PHOTO_ACCESS_TOKEN_TTL_SECONDS} seconds.`,
    );
  }

  if (
    userId === undefined ||
    userId === null ||
    !String(userId).trim() ||
    typeof imageUrl !== "string" ||
    !imageUrl.trim()
  ) {
    throw new TypeError("A user ID and image URL are required.");
  }

  const payload = {
    sub: String(userId),
    imageHash: crypto.createHash("sha256").update(imageUrl).digest("hex"),
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
  };
  const encodedPayload = encode(JSON.stringify(payload));
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

function verifyPhotoAccessToken(token, userId, imageUrl) {
  try {
    if (
      typeof token !== "string" ||
      token.length > 2048 ||
      typeof imageUrl !== "string" ||
      !imageUrl.trim() ||
      userId === undefined ||
      userId === null
    ) {
      return false;
    }

    const parts = token.split(".");
    if (parts.length !== 2) return false;

    const [encodedPayload, signature] = parts;
    if (!encodedPayload || !signature) return false;

    const expectedSignature = crypto
      .createHmac("sha256", getSigningSecret())
      .update(encodedPayload)
      .digest("base64url");

    const actual = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);
    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    ) {
      return false;
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    );
    const imageHash = crypto
      .createHash("sha256")
      .update(imageUrl)
      .digest("hex");

    return (
      payload.sub === String(userId) &&
      Number.isInteger(payload.exp) &&
      payload.exp > Math.floor(Date.now() / 1000) &&
      payload.imageHash === imageHash
    );
  } catch {
    return false;
  }
}

module.exports = { createPhotoAccessToken, verifyPhotoAccessToken };
