const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { protect } = require("../middleware/authMiddleware"); 
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// 💡 १. यूज़र मॉडल इम्पोर्ट करना ज़रूरी था भाई साहब
const User = require('../models/User'); 
const NotificationLog = require('../models/NotificationLog');

// 🔒 JWT वेरिफिकेशन मिडिलवेयर (इन-फाइल बैकअप के लिए)
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  console.log(`[MIDDLEWARE] Incoming Auth Header: ${authHeader}`);

  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    console.error("[MIDDLEWARE] Token missing in header!");
    return res.status(403).json({ message: "Token missing" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'bhaichara_secret_key');
    console.log(`[MIDDLEWARE] Token verified successfully for User ID: ${decoded._id || decoded.id}`);
    req.user = decoded;
    next();
  } catch (err) {
    console.error(`[MIDDLEWARE] Token verification failed: ${err.message}`);
    return res.status(401).json({ message: "Invalid Token" });
  }
};

// ==========================================
// 🛣️ ROUTES DEFINITION
// ==========================================

// Public routes
router.post("/refresh", authController.RefreshToken);

// Private routes
router.get("/profile", protect, authController.UserProfile);

// 🔑 लॉगिन एंडपॉइंट (टोकन + रिफ्रेश टोकन + कड़क लॉगिंग के साथ)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  console.log(`\n============== 🔐 LOGIN ATTEMPT ==============`);
  console.log(`[LOGIN] Email received: ${email}`);

  try {
    // 1. डेटाबेस से यूज़र निकालें
    const user = await User.findOne({ email });
    if (!user) {
      console.warn(`[LOGIN FAIL] User not found for email: ${email}`);
      return res.status(400).json({ message: "यूज़र नहीं मिला!" });
    }
    console.log(`[LOGIN] User found in DB. ID: ${user._id}`);

    // 2. पासवर्ड मैच करें
    // नोट: अगर आपके User Model में matchPassword मेथड बना है तो ठीक, 
    // नहीं तो आप सीधे bcrypt.compare(password, user.password) भी कर सकते हैं।
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      console.warn(`[LOGIN FAIL] Password incorrect for email: ${email}`);
      return res.status(400).json({ message: "गलत पासवर्ड!" });
    }
    console.log(`[LOGIN] Password verified successfully.`);

    // 3. 🎯 JWT टोकन जनरेशन लॉजिक (जो आपके कोड में गायब था)
    const jwtSecret = process.env.JWT_SECRET || 'bhaichara_secret_key';
    
    // मेन एक्सेस टोकन (उदा. 1 दिन के लिए वैलिड)
    const token = jwt.sign(
      { _id: user._id, email: user.email }, 
      jwtSecret, 
      { expiresIn: '1d' }
    );

    // 🔄 रिफ्रेश टोकन (जो आप बोल रहे थे कि पहले जाता था - 7 दिन के लिए वैलिड)
    const refreshToken = jwt.sign(
      { _id: user._id }, 
      jwtSecret, 
      { expiresIn: '7d' }
    );

    console.log(`[LOGIN SUCCESS] Access Token generated.`);
    console.log(`[LOGIN SUCCESS] Refresh Token generated.`);
    console.log(`==============================================\n`);

    // 4. रिस्पॉन्स भेजें (बिना किसी एरर के सब फ्रंटएंड पर जाएगा)
    return res.status(200).json({ 
      token: token, 
      refreshToken: refreshToken, 
      user: {
        _id: user._id,
        email: user.email,
        phone: user.phone,
        fullname: user.fullname,
        activeTripId: user.activeTripId || ''
      }
    });

  } catch (err) {
    console.error("❌ [LOGIN CRITICAL ERROR]:", err.bind ? err : err.message);
    return res.status(500).json({ error: err.message });
  }
});


router.post('/signup', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').replace(/[\s\-]/g, '');
    const fullname = String(req.body.fullname || req.body.name || '').trim() || email.split('@')[0];
    const activeTripId = req.body.activeTripId ? String(req.body.activeTripId).trim() : '';

    if (!email || !password || !phone) {
      return res.status(400).json({ message: 'ईमेल, फोन और पासवर्ड ज़रूरी हैं।' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'पासवर्ड कम से कम 6 अक्षर का होना चाहिए।' });
    }
    if (!/^\+?[0-9]{10,15}$/.test(phone)) {
      return res.status(400).json({ message: 'फ़ोन नंबर सही नहीं है।' });
    }

    // डुप्लिकेट यूज़र: ईमेल या फ़ोन पहले से मौजूद हो तो नया अकाउंट न बनाएं
    const existing = await User.findOne({ $or: [{ email }, { phone }] }).lean();
    if (existing) {
      return res.status(409).json({ message: 'इस ईमेल या फ़ोन नंबर से अकाउंट पहले से मौजूद है।' });
    }

    // पासवर्ड हैश करके यूज़र को असली डेटाबेस में सेव करें (User.matchPassword इसी हैश से मिलाता है)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      fullname,
      email,
      phone,
      password: hashedPassword,
      activeTripId: activeTripId || null
    });

    const jwtSecret = process.env.JWT_SECRET || 'bhaichara_secret_key';
    const token = jwt.sign({ _id: user._id, email: user.email }, jwtSecret, { expiresIn: '1d' });
    const refreshToken = jwt.sign({ _id: user._id }, jwtSecret, { expiresIn: '7d' });

    console.log(`👤 New User Registered in DB: [${email}]`);
    return res.status(201).json({
      token,
      refreshToken,
      user: {
        _id: user._id,
        email: user.email,
        phone: user.phone,
        fullname: user.fullname,
        activeTripId: user.activeTripId || ''
      }
    });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ message: 'इस ईमेल या फ़ोन नंबर से अकाउंट पहले से मौजूद है।' });
    }
    console.error('❌ Signup Error:', err.message);
    res.status(500).json({ message: err.message });
  }
});



// 🔄 4. फॉरगॉट पासवर्ड एंडपॉइंट (Fix Validation Error)
router.post('/forgot-password', async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({ message: "ईमेल और नया पासवर्ड दोनों ज़रूरी हैं भाई!" });
    }

    const User = require('../models/User'); // आपका यूज़र मॉडल

    // 1. नए पासवर्ड को पहले ही हैश कर लें
    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // 2. findOneAndUpdate का उपयोग करें जो स्कीमा वैलिडेशन को बाईपास कर देगा
    const updatedUser = await User.findOneAndUpdate(
      { email: email },
      { $set: { password: hashedPassword } },
      { new: true, runValidators: false } // runValidators: false ही जादू की चाबी है!
    );
    
    if (!updatedUser) {
      return res.status(404).json({ message: "यह ईमेल हमारे डेटाबेस में नहीं मिला भाई!" });
    }

    console.log(`🔒 Password successfully updated via findOneAndUpdate for: [${email}]`);
    return res.status(200).json({ message: "पासवर्ड सफलतापूर्वक बदल गया है! अब लॉगिन करें।" });

  } catch (err) {
    console.error("❌ Forgot Password Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
