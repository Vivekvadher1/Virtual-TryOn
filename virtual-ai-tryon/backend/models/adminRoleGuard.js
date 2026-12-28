const mongoose = require("mongoose");

const adminRoleGuardSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: "global",
    },
    version: {
      type: Number,
      default: 0,
    },
  },
  {
    versionKey: false,
  },
);

module.exports =
  mongoose.models.AdminRoleGuard ||
  mongoose.model("AdminRoleGuard", adminRoleGuardSchema);
