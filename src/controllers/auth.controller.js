// src/controllers/auth.controller.js
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../model/user.model.js";
import { Op } from "sequelize";

const SECRET_KEY = "MY_SECRET_KEY";

// SIGNUP
export const signUp = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const checkUser = await User.findOne({
      where: {
        [Op.or]: [{ email }, { phone }],
      },
    });

    if (checkUser) {
      return res.status(400).json({ message: "Email or Phone already exists" });
    }

    const hashedPass = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email,
      phone,
      password: hashedPass,
    });

    res.status(201).json({
      message: "Signup successful",
      data: newUser,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// LOGIN (email/phone + password → OTP generate)
export const login = async (req, res) => {
  try {
    const { emailOrPhone, password } = req.body;

    // find user by email or phone
    const user = await User.findOne({
      where: {
        [Op.or]: [{ email: emailOrPhone }, { phone: emailOrPhone }],
      },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid email or phone" });
    }

    // IF–ELSE password check
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect password" });
    } else {
      // password correct: generate OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();

      user.otp = otp;
      user.otpExpires = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
      await user.save();

      return res.status(200).json({
        message: "OTP sent successfully",
        otp, // later SMS/email through service
      });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// VERIFY LOGIN
export const verifyOtp = async (req, res) => {
  try {
    const { emailOrPhone, otp } = req.body;

    const user = await User.findOne({
      where: {
        [Op.or]: [{ email: emailOrPhone }, { phone: emailOrPhone }],
      },
    });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    // OTP check
    if (user.otp !== otp) {
      return res.status(400).json({ message: "Incorrect OTP" });
    }

    // OTP expiry check
    if (user.otpExpires < new Date()) {
      return res.status(400).json({ message: "OTP expired" });
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email },
      SECRET_KEY,
      { expiresIn: "1h" }
    );

    user.otp = null;
    user.otpExpires = null;
    await user.save();

    res.status(200).json({
      message: "OTP verified successfully",
      token,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PROFILE
export const readProfile = (req, res) => {
  res.json({
    message: "Profile fetched",
    user: req.user,
  });
};

// UPDATE

export const updateUser = async (req, res) => {
  try {
    const { id } = req.body;
    const { name, email, phone, password } = req.body;

    // 1. Check user exists
    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // 2. Check duplicate email/phone (except itself)
    const duplicateUser = await User.findOne({
      where: {
        [Op.or]: [{ email }, { phone }],
        id: { [Op.ne]: id }, // apne ko ignore kare
      },
    });

    if (duplicateUser) {
      return res
        .status(400)
        .json({ message: "Email or Phone already used by another user" });
    }

    // 3. Update fields
    user.name = name || user.name;
    user.email = email || user.email;
    user.phone = phone || user.phone;

    // Password update → hash required
    if (password) {
      const hashedPass = await bcrypt.hash(password, 10);
      user.password = hashedPass;
    }

    await user.save();

    res.json({
      message: "User updated successfully",
      data: user,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
