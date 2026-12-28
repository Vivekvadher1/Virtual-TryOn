require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/user");
const AdminRoleGuard = require("../models/adminRoleGuard");

async function bootstrapAdmin() {
  const email = String(process.env.BOOTSTRAP_ADMIN_EMAIL || "")
    .trim()
    .toLowerCase();
  const name = String(process.env.BOOTSTRAP_ADMIN_NAME || "").trim();
  const password = String(process.env.BOOTSTRAP_ADMIN_PASSWORD || "");

  if (!email || !email.includes("@")) {
    throw new Error("Set a valid BOOTSTRAP_ADMIN_EMAIL.");
  }

  if (!password) {
    throw new Error("Set BOOTSTRAP_ADMIN_PASSWORD.");
  }

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI must be configured.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  const existingUser = await User.findOne({ email }).select("+passwordHash");

  if (existingUser) {
    if (!existingUser.verifyPassword(password)) {
      throw new Error(
        "An account already uses this email, but the supplied password does not match. No role was changed.",
      );
    }

    if (existingUser.role !== "admin") {
      existingUser.role = "admin";
      await existingUser.save();
      console.log(`Existing account ${email} was promoted to admin.`);
    } else {
      console.log(`Account ${email} is already an admin. No changes made.`);
    }
  } else {
    if (!name || name.length < 2) {
      throw new Error(
        "Set BOOTSTRAP_ADMIN_NAME (at least 2 characters) when creating a new account.",
      );
    }

    if (password.length < 12) {
      throw new Error(
        "A new admin password must contain at least 12 characters.",
      );
    }

    const user = await User.create({
      name,
      email,
      passwordHash: User.hashPassword(password),
      role: "admin",
    });

    console.log(`Admin account created for ${user.email}.`);
  }

  await AdminRoleGuard.updateOne(
    { _id: "global" },
    { $setOnInsert: { version: 0 } },
    { upsert: true },
  );
}

bootstrapAdmin()
  .catch((error) => {
    console.error("Admin bootstrap failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
