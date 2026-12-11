const express = require("express");
const router = express.Router();

const {
  register,
  sendRegistrationCode,
  verifyRegistrationCode,
  sendPasswordResetCode,
  resetPassword,
  login,
  googleAuth,
  getMe,
  getProfile,
  updateProfile,
  changePassword,
  uploadAvatar,
  removeAvatar,
} = require("../controllers/authController");

const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");

// Аватарын multer алдааг 400 болгож буцаана
const avatarUpload = (req, res, next) =>
  upload.avatar.single("avatar")(req, res, (error) =>
    error
      ? res.status(400).json({ success: false, message: error.message })
      : next(),
  );

router.post("/register", register);
router.post("/register/send-code", sendRegistrationCode);
router.post("/register/verify-code", verifyRegistrationCode);
router.post("/password/forgot", sendPasswordResetCode);
router.post("/password/reset", resetPassword);
router.post("/login", login);
router.post("/google", googleAuth);
router.get("/me", protect, getMe);

router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);
router.put("/password", protect, changePassword);
router.post("/avatar", protect, avatarUpload, uploadAvatar);
router.delete("/avatar", protect, removeAvatar);

module.exports = router;
