// const express = require("express");
// const dotenv = require("dotenv");
// const connectDB = require("./config/db");
// const cors = require("cors");
// const path = require('path');

// dotenv.config();
// connectDB();

// const app = express();
// // app.use(express.json());
// // app.use(cors());
// // app.use(express.json({ limit: '50mb' }));
// // app.use(express.urlencoded({ limit: '50mb', extended: true }));

// app.use(cors());
// app.use(express.json({ limit: '50mb' })); 
// app.use(express.urlencoded({ limit: '50mb', extended: true }));

// // 2. IMAGE SAVE DIRECTORY
// const UPLOAD_DIR = process?.env?.UPLOAD_DIR || "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";

// app.get("/", (req, res) => {
//   res.send("Backend API is running...");
// });

// app.use("/api/auth", require("./routes/auth.routes"));

// const vendorRoutes = require("./routes/vendor.routes");
// app.use("/api/vendors", vendorRoutes);
// const userProfileRoute = require("./routes/profile-user-vender.routes");
// app.use("/api/user-profile", userProfileRoute);
// const permissionRoutes = require('./routes/permissions.routes');
// app.use('/api/permissions', permissionRoutes);

// const card = require('./routes/card.routes');
// app.use('/api/card', permissionRoutes);

// const venues = require('./routes/venue.routes');
// app.use('/api/venues/', venues);

// const emailRoutes = require('./routes/email.routes');

// app.use('/api/email', emailRoutes);

// const emailService = require('./services/email.service');

// app.use('/api/chat', require('./routes/chat.routes'));


// // (async () => {
// //   try {
// //     await emailService.sendMail({
// //       to: 'dhirajmathankar@gmail.com',
// //       subject: 'Direct Test Email',
// //       message: 'Email service working without API endpoint 🚀'
// //     });
// //     console.log('✅ Direct email test successful');
// //   } catch (err) {
// //     console.error('❌ Direct email test failed:', err.message);
// //   }
// // })();

// // THIS IS FOR THE USER PAYMENT NOTIFICATION ROUTE THERE IM HANDLING THIS FUNCTIONALITY
// app.use('/api/notifications', require('./routes/notification.routes'));

// // const path = require('path');

// // Sabse safe tarika: Direct absolute path use karein
// const IMAGES_FOLDER = "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";

// // Express ko batayein ki is folder ki files ko /images URL par serve kare
// app.use('/images', express.static(IMAGES_FOLDER));

// // Check karne ke liye ki server sahi folder dekh raha hai
// console.log("Images are being served from:", IMAGES_FOLDER);



// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));



// THIS IS NEW UPDATED CODE ... 


// const express = require("express");
// const dotenv = require("dotenv");
// const connectDB = require("./config/db");
// const cors = require("cors");
// const path = require('path');
// const http = require('http'); // 🔥 सॉकेट सर्वर के लिए http मॉड्यूल जोड़ा

// dotenv.config();
// connectDB();

// const app = express();
// // app.use(express.json());
// // app.use(cors());
// // app.use(express.json({ limit: '50mb' }));
// // app.use(express.urlencoded({ limit: '50mb', extended: true }));

// app.use(cors());
// app.use(express.json({ limit: '50mb' })); 
// app.use(express.urlencoded({ limit: '50mb', extended: true }));

// // ⚡ 1. CREATE HTTP SERVER FOR SOCKET.IO
// const server = http.createServer(app); 
// const io = require('socket.io')(server, {
//   cors: {
//     origin: "*", // प्रोडक्शन में इसे अपने एंगुलर ऐप के यूआरएल से रिप्लेस कर सकते हैं
//     methods: ["GET", "POST"]
//   }
// });

// // 2. IMAGE SAVE DIRECTORY
// const UPLOAD_DIR = process?.env?.UPLOAD_DIR || "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";

// app.get("/", (req, res) => {
//   res.send("Backend API is running...");
// });

// app.use("/api/auth", require("./routes/auth.routes"));

// const vendorRoutes = require("./routes/vendor.routes");
// app.use("/api/vendors", vendorRoutes);
// const userProfileRoute = require("./routes/profile-user-vender.routes");
// app.use("/api/user-profile", userProfileRoute);
// const permissionRoutes = require('./routes/permissions.routes');
// app.use('/api/permissions', permissionRoutes);

// const card = require('./routes/card.routes');
// app.use('/api/card', permissionRoutes);

// const venues = require('./routes/venue.routes');
// app.use('/api/venues/', venues);

// const emailRoutes = require('./routes/email.routes');

// app.use('/api/email', emailRoutes);

// const emailService = require('./services/email.service');

// app.use('/api/chat', require('./routes/chat.routes'));


// // (async () => {
// //   try {
// //     await emailService.sendMail({
// //       to: 'dhirajmathankar@gmail.com',
// //       subject: 'Direct Test Email',
// //       message: 'Email service working without API endpoint 🚀'
// //     });
// //     console.log('✅ Direct email test successful');
// //   } catch (err) {
// //     console.error('❌ Direct email test failed:', err.message);
// //   }
// // })();

// // THIS IS FOR THE USER PAYMENT NOTIFICATION ROUTE THERE IM HANDLING THIS FUNCTIONALITY
// app.use('/api/notifications', require('./routes/notification.routes'));

// // const path = require('path');

// // Sabse safe tarika: Direct absolute path use karein
// const IMAGES_FOLDER = "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";

// // Express ko batayein ki is folder ki files ko /images URL par serve kare
// app.use('/images', express.static(IMAGES_FOLDER));

// // Check karne ke liye ki server sahi folder dekh raha hai
// console.log("Images are being served from:", IMAGES_FOLDER);


// // 🌐 3. SMART MULTI-USER SOCKET.IO LOGIC INTEGRATION
// const NotificationLog = require('./models/NotificationLog');
// const { parseNotificationText } = require('./utils/parser');

// io.on("connection", (socket) => {
//   // एंड्रॉइड ऐप और वेब ऐप से क्रेडेंशियल्स कैप्चर करना
//   const { userId, activeTripId } = socket.handshake.auth;

//   if (userId) {
//     // यूज़र को उसके यूनिक प्राइवेट रूम में जॉइन करवाएं
//     socket.join(`user_${userId}`);
//     console.log(`👤 User Connected: ${userId} attached to private room [user_${userId}]`);

//     // अगर कोई एक्टिव ट्रिप असाइंड है, तो ट्रिप वाले रूम में भी डालो
//     if (activeTripId) {
//       socket.join(`trip_${activeTripId}`);
//       console.log(`✈️ User ${userId} joined Group Trip Room [trip_${activeTripId}]`);
//     }
//   }

//   // फ्रंटएंड (Angular) से डायनेमिकली ट्रिप रूम स्विच करने का हैंडलर
//   socket.on("join_trip_room", ({ tripId }) => {
//     if (tripId) {
//       socket.join(`trip_${tripId}`);
//       console.log(`🔄 Socket context switched to Trip Room: trip_${tripId}`);
//     }
//   });

//   // 📥 एंड्रॉइड ऐप से आने वाला लाइव नोटिफिकेशन ट्रिगर इवेंट
//   socket.on("live_notification_trigger", async (data) => {
//     try {
//       console.log(`📥 Live Pay Notification Captured for User [${userId}]:`, data.body);

//       // टेक्स्ट मैसेज में से अमाउंट और मर्चेंट का नाम फिल्टर करना (Regex Parser)
//       const parsedInfo = parseNotificationText(data.body);

//       // 💾 MongoDB में एंट्री को प्रॉपर स्टोर करना
//       const newLog = new NotificationLog({
//         userId: userId,
//         activeTripId: activeTripId || null,
//         appPackage: data.appPackage,
//         title: data.title,
//         rawBody: data.body,
//         amount: parsedInfo.amount,
//         merchant: parsedInfo.merchant,
//         isGroupExpense: !!activeTripId,
//         timestamp: data.timestamp || Date.now()
//       });

//       const savedLog = await newLog.save();
//       console.log("💾 Notification Data successfully backed up in MongoDB!");

//       // पेलोड जो एंगुलर फ्रंटएंड को भेजा जाएगा
//       const uiPayload = {
//         logId: savedLog._id,
//         appPackage: savedLog.appPackage,
//         title: savedLog.title,
//         rawBody: savedLog.rawBody,
//         amount: savedLog.amount,
//         merchant: savedLog.merchant,
//         timestamp: savedLog.timestamp,
//         isGroupExpense: savedLog.isGroupExpense
//       };

//       // 📢 लाइव ब्रॉडकास्ट (सुरक्षित रूप से केवल संबंधित कमरे में)
//       if (activeTripId) {
//         // पूरे ग्रुप के दोस्तों को एक साथ सिंक करें
//         io.to(`trip_${activeTripId}`).emit("ui_notification_update", uiPayload);
//         console.log(`📢 Group Room (trip_${activeTripId}) updated live!`);
//       } else {
//         // सिर्फ उस सिंगल यूज़र की वेब स्क्रीन पर सेंड करें
//         io.to(`user_${userId}`).emit("ui_notification_update", uiPayload);
//         console.log(`🔒 Private User Screen (user_${userId}) updated live!`);
//       }

//     } catch (err) {
//       console.error("❌ Notification interception failed:", err.message);
//     }
//   });

//   socket.on("disconnect", () => {
//     console.log(`🔌 Socket connection closed for user: ${userId}`);
//   });
// });



// const PORT = process.env.PORT || 5000;
// // 🚨 नोट: सॉकेट कनेक्टिविटी के लिए अब ऐप को 'server.listen' के ज़रिये रन करना ज़रूरी है, 'app.listen' से नहीं।
// server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));




// THIS IS NEW NEW UPDATED CODE AND FINAL STRUCTURE  





// const express = require("express");
// const dotenv = require("dotenv");
// const connectDB = require("./config/db");
// const cors = require("cors");
// const path = require('path');
// const http = require('http'); // ⚡ सॉकेट सर्वर के लिए http मॉड्यूल

// dotenv.config();
// connectDB();

// const app = express();

// // ⚙️ मिडिलवेयर्स
// app.use(cors());
// app.use(express.json({ limit: '50mb' })); 
// app.use(express.urlencoded({ limit: '50mb', extended: true }));

// // ⚡ 1. CREATE HTTP SERVER AND INTEGRATE SOCKET.IO WITH CORS SETTINGS
// const server = http.createServer(app); 
// const io = require('socket.io')(server, {
//   cors: {
//     origin: "*", 
//     methods: ["GET", "POST"]
//   }
// });

// // इमेज सेव डायरेक्टरी
// const UPLOAD_DIR = process?.env?.UPLOAD_DIR || "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";

// app.get("/", (req, res) => {
//   res.send("Backend API is running...");
// });

// // 📌 एपीआई राउट्स बाइंडिंग
// app.use("/api/auth", require("./routes/auth.routes"));
// app.use("/api/vendors", require("./routes/vendor.routes"));
// app.use("/api/user-profile", require("./routes/profile-user-vender.routes"));
// app.use("/api/permissions", require('./routes/permissions.routes'));
// app.use('/api/card', require('./routes/permissions.routes')); // कार्ड राउट्स
// app.use('/api/venues', require('./routes/venue.routes'));
// app.use('/api/email', require('./routes/email.routes'));
// app.use('/api/chat', require('./routes/chat.routes'));
// app.use('/api/notifications', require('./routes/notification.routes'));
// app.use('/api/dashboard', require('./routes/dashboard.routes'));

// // स्टैटिक इमेजेस सर्व करने का फोल्डर
// const IMAGES_FOLDER = "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";
// app.use('/images', express.static(IMAGES_FOLDER));
// console.log("Images are being served from:", IMAGES_FOLDER);

// // 🌐 2. CORE SOCKET.IO IMPLEMENTATION (SINGLE SINGLETON BLOCK - NO DUPLICATES)
// const NotificationLog = require('./models/NotificationLog');
// const { parseNotificationText } = require('./utils/parser');

// io.on("connection", (socket) => {
//   // फ्रंटएंड (Angular) और एंड्रॉइड (Kotlin) दोनों से क्रेडेंशियल्स कैप्चर करना
//   const { userId, email, phone, activeTripId } = socket.handshake.auth;

//   if (userId) {
//     // 🔒 प्रत्येक यूजर को उसकी यूनिक आईडी के प्राइवेट रूम में अटैच करना
//     socket.join(userId);
//     console.log(`👤 User Room Activated: [${userId}] for ${email || 'Android App'}`);

//     // ✈️ ग्रुप ट्रिप हैंडलिंग: यदि यूजर किसी एक्टिव ट्रिप में है, तभी रूम जॉइन करवाए
//     if (activeTripId && activeTripId.trim() !== "") {
//       socket.join(activeTripId);
//       console.log(`✈️ User attached to Active Group Trip: [${activeTripId}]`);
//     } else {
//       console.log(`ℹ️ User [${email || userId}] वर्तमान में किसी भी ट्रip का हिस्सा नहीं है (पर्सनल मोड सक्रिय)`);
//     }
//   }

//   // 🔄 फ्रंटएंड (Angular) से डायनेमिकली ट्रिप रूम स्विच या नया रूम जॉइन करने का हैंडलर
//   socket.on("join_trip_room", ({ tripId }) => {
//     if (tripId && tripId.trim() !== "") {
//       socket.join(tripId);
//       console.log(`🔄 Socket context switched to Trip Room: ${tripId}`);
//     }
//   });

//   // 📥 एंड्रॉइड ऐप से आने वाला लाइव नोटिफिकेशन लिस्नर
//   // socket.on("live_notification_trigger", async (data) => {
//   //   try {
//   //     console.log(`📥 Live Pay Notification Captured for User [${userId}]:`, data.body);

//   //     // टेक्स्ट मैसेज में से अमाउंट और मर्चेंट का नाम फिल्टर करना (Regex Parser)
//   //     const parsedInfo = parseNotificationText(data.body);
//   //     const isDebit = data.body.toLowerCase().includes('sent') || data.body.toLowerCase().includes('debited');
//   //     // 💾 MongoDB में एंट्री को प्रॉपर स्टोर करना
//   //     const newLog = new NotificationLog({
//   //       userId: userId,
//   //       activeTripId: (activeTripId && activeTripId.trim() !== "") ? activeTripId : null,
//   //       appPackage: data.appPackage,
//   //       title: data.title,
//   //       rawBody: data.body,
//   //       amount: parsedInfo.amount,
//   //       merchant: parsedInfo.merchant,
//   //       type: isDebit ? 'debit' : 'credit',
//   //       isGroupExpense: !!(activeTripId && activeTripId.trim() !== ""),
//   //       timestamp: data.timestamp || Date.now()
//   //     });

//   //     const savedLog = await newLog.save();
//   //     console.log("💾 Notification Data successfully backed up in MongoDB!");

//   //     // पेलोड जो एंगुलर फ्रंटएंड को रीयल-टाइम रेंडर करने के लिए भेजा जाएगा
//   //     const uiPayload = {
//   //       logId: savedLog._id,
//   //       appPackage: savedLog.appPackage,
//   //       title: savedLog.title,
//   //       rawBody: savedLog.rawBody,
//   //       amount: savedLog.amount,
//   //       merchant: savedLog.merchant,
//   //       timestamp: savedLog.timestamp,
//   //       type: savedLog.type,
//   //       isGroupExpense: savedLog.isGroupExpense
//   //     };

//   //     // 📢 लाइव ब्रॉडकास्ट डिसीजन मेकर
//   //     if (activeTripId && activeTripId.trim() !== "") {
//   //       // पूरे ग्रुप के दोस्तों की एंगुलर स्क्रीन पर एक साथ सिंक करें
//   //       io.to(activeTripId).emit("ui_notification_update", uiPayload);
//   //       console.log(`📢 Group Room (${activeTripId}) updated live!`);
//   //     } else {
//   //       // सिर्फ उस सिंगल यूज़र की वेब स्क्रीन पर सेंड करें
//   //       io.to(userId).emit("ui_notification_update", uiPayload);
//   //       console.log(`🔒 Private User Screen (${userId}) updated live!`);
//   //     }

//   //   } catch (err) {
//   //     console.error("❌ Notification interception failed:", err.message);
//   //   }
//   // });



//   // 📥 एंड्रॉइड ऐप से आने वाला लाइव नोटिफिकेशन लिस्नर (server.js के अंदर इसे रिप्लेस करें)
// socket.on("live_notification_trigger", async (data) => {
//   try {
//     console.log(`📥 Live Pay Notification Captured for User [${userId}]:`, data.body);

//     const parsedInfo = parseNotificationText(data.body);
//     const isDebit = data.body.toLowerCase().includes('sent') || data.body.toLowerCase().includes('debited') || data.body.toLowerCase().includes('paid');

//     // 💾 MongoDB में लॉग सुरक्षित करें
//     const newLog = new NotificationLog({
//       userId: userId,
//       activeTripId: (activeTripId && activeTripId.trim() !== "") ? activeTripId : null,
//       appPackage: data.appPackage,
//       title: data.title,
//       rawBody: data.body,
//       amount: parsedInfo.amount,
//       merchant: parsedInfo.merchant,
//       type: isDebit ? 'debit' : 'credit',
//       isGroupExpense: !!(activeTripId && activeTripId.trim() !== ""),
//       timestamp: data.timestamp || Date.now()
//     });

//     const savedLog = await newLog.save();
//     console.log("💾 Notification Data successfully backed up in MongoDB!");

//     // 🔥 प्रो-आर्किटेक्चर मैजिक: बैकग्राउंड वॉलेट को तुरंत अपडेट करें!
//     const { updateWalletBalance } = require('./utils/balanceEngine');
//     await updateWalletBalance(userId);

//     const uiPayload = {
//       logId: savedLog._id,
//       appPackage: savedLog.appPackage,
//       title: savedLog.title,
//       rawBody: savedLog.rawBody,
//       amount: savedLog.amount,
//       merchant: savedLog.merchant,
//       timestamp: savedLog.timestamp,
//       type: savedLog.type,
//       isGroupExpense: savedLog.isGroupExpense
//     };

//     // 📢 लाइव ब्रॉडकास्ट डेसिशन
//     if (activeTripId && activeTripId.trim() !== "") {
//       io.to(activeTripId).emit("ui_notification_update", uiPayload);
//       console.log(`📢 Group Room (${activeTripId}) updated live!`);
//     } else {
//       io.to(userId).emit("ui_notification_update", uiPayload);
//       console.log(`🔒 Private User Screen (${userId}) updated live!`);
//     }

//   } catch (err) {
//     console.error("❌ Notification interception failed:", err.message);
//   }
// });
//   socket.on("disconnect", () => {
//     console.log(`🔌 Socket connection closed for user: ${userId}`);
//   });
// });

// // 🚀 SERVER LISTEN (IMPORTANT: सॉकेट के लिए 'server.listen' ही इस्तेमाल होना चाहिए)
// const PORT = process.env.PORT || 5000;
// server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));




const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const cors = require("cors");
const path = require('path');
const http = require('http'); // ⚡ सॉकेट सर्वर के लिए http मॉड्यूल
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

dotenv.config();
connectDB();

const app = express();

// ⚙️ मिडिलवेयर्स
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ⚡ 1. HTTP SERVER + SOCKET.IO
const server = http.createServer(app);
const io = require('socket.io')(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// इमेज सेव डायरेक्टरी
const UPLOAD_DIR = process?.env?.UPLOAD_DIR || "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";

app.get("/", (req, res) => {
  res.send("Backend API is running...");
});

// 📌 एपीआई राउट्स बाइंडिंग
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/api/vendors", require("./routes/vendor.routes"));
app.use("/api/user-profile", require("./routes/profile-user-vender.routes"));
app.use("/api/permissions", require('./routes/permissions.routes'));
app.use('/api/card', require('./routes/permissions.routes'));
app.use('/api/venues', require('./routes/venue.routes'));
app.use('/api/email', require('./routes/email.routes'));
app.use('/api/chat', require('./routes/chat.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/dashboard', require('./routes/dashboard.routes'));
app.use('/api/khata', require('./routes/khata.routes'));
app.use('/api/v1/wallet', require('./routes/wallet.routes'));
app.use('/api/v1/transactions', require('./routes/tx.routes'));
app.use('/api/v1/khata-chat', require('./routes/khataChat.routes'));
app.use('/api/group-khata', require('./routes/group-khata.routes'));


const IMAGES_FOLDER = "D:/Project New/APP_LOGIN_PAGE/ALL-IMAGE-PROJECT";
app.use('/images', express.static(IMAGES_FOLDER));
console.log("Images are being served from:", IMAGES_FOLDER);

// 🌐 2. SOCKET.IO
const NotificationLog = require('./models/NotificationLog');
const Trip = require('./models/Trip');
const KhataGroup = require('./models/KhataGroup');
const { parseNotificationText } = require('./utils/parser');
const { updateWalletBalance } = require('./utils/balanceEngine');

global.io = io;

const JWT_SECRET = process.env.JWT_SECRET || 'bhaichara_secret_key';
const isObjectIdString = (value) => typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);

// 🔐 सॉकेट ऑथेंटिकेशन:
//  - फ्रंटएंड (Angular) JWT `token` भेजता है -> सर्वर उसे वेरिफाई करके userId तय करता है।
//  - Android (legacy) केवल `userId` भेज सकता है -> उसे सिर्फ़ तभी स्वीकार करें जब टोकन न हो।
io.use((socket, next) => {
  const auth = socket.handshake.auth || {};

  if (auth.token) {
    try {
      const decoded = jwt.verify(auth.token, JWT_SECRET);
      const verifiedUserId = String(decoded._id || decoded.id || '');
      if (!isObjectIdString(verifiedUserId)) {
        return next(new Error('INVALID_TOKEN_PAYLOAD'));
      }
      socket.data.userId = verifiedUserId;
      socket.data.authSource = 'token';
      return next();
    } catch (err) {
      return next(new Error('INVALID_TOKEN'));
    }
  }

  if (typeof auth.userId === 'string' && isObjectIdString(auth.userId.trim())) {
    socket.data.userId = auth.userId.trim();
    socket.data.authSource = 'legacy';
    return next();
  }

  return next(new Error('AUTH_REQUIRED'));
});

// यूज़र उस ट्रिप का सदस्य है या नहीं (रूम जॉइन करने से पहले जाँच)
async function userIsTripMember(userId, tripId) {
  if (!isObjectIdString(tripId) || !isObjectIdString(userId)) return false;
  return !!(await Trip.exists({ _id: tripId, members: userId }));
}

// यूज़र उस ग्रुप का सदस्य है या नहीं (सक्रिय ग्रुप)
async function userIsGroupMember(userId, groupId) {
  if (!isObjectIdString(groupId) || !isObjectIdString(userId)) return false;
  return !!(await KhataGroup.exists({ _id: groupId, isActive: true, 'members.userId': userId }));
}

io.on("connection", async (socket) => {
  const userId = socket.data.userId;
  console.log(`🔌 Socket connected: ${socket.id} user=${userId} auth=${socket.data.authSource}`);

  // 🔒 पर्सनल रूम: हमेशा सर्वर-वेरिफाइड userId से
  socket.join(userId);

  // ✈️ एक्टिव ट्रिप रूम: सिर्फ़ तभी जब यूज़र उसका सदस्य हो
  const requestedTripId = socket.handshake.auth?.activeTripId;
  if (requestedTripId && await userIsTripMember(userId, requestedTripId)) {
    socket.data.activeTripId = String(requestedTripId);
    socket.join(socket.data.activeTripId);
  }

  // 🔄 ट्रिप स्विच (सदस्यता जाँच के साथ)
  socket.on("join_trip_room", async (payload) => {
    const tripId = payload?.tripId;
    if (await userIsTripMember(userId, tripId)) {
      socket.data.activeTripId = String(tripId);
      socket.join(String(tripId));
    } else {
      console.warn(`⛔ join_trip_room denied for user=${userId} trip=${tripId}`);
    }
  });

  // 👥 ग्रुप रूम (सदस्यता जाँच के साथ)
  socket.on('join-group-room', async (groupId) => {
    if (await userIsGroupMember(userId, groupId)) {
      socket.join(String(groupId));
    } else {
      console.warn(`⛔ join-group-room denied for user=${userId} group=${groupId}`);
    }
  });

  socket.on('leave-group-room', (groupId) => {
    if (isObjectIdString(groupId)) socket.leave(String(groupId));
  });

  // 📥 एंड्रॉइड ऐप से आने वाला लाइव नोटिफिकेशन
  socket.on("live_notification_trigger", async (data) => {
    try {
      const body = data?.body || data?.rawBody || "";
      const targetTripId = socket.data.activeTripId || null;

      // 🧠 पार्सर: अमाउंट, मर्चेंट, बैंक नेम
      const parsedInfo = parseNotificationText(body);

      const lower = body.toLowerCase();
      const isDebit = lower.includes('sent') || lower.includes('debited') || lower.includes('paid');

      // 💾 1. लॉग सेव करें
      const newLog = new NotificationLog({
        userId: userId,
        activeTripId: targetTripId,
        appPackage: data.appPackage,
        title: data.title || parsedInfo.bankName,
        rawBody: body,
        amount: parsedInfo.amount,
        merchant: parsedInfo.merchant,
        senderName: parsedInfo.senderName,
        receiverName: parsedInfo.receiverName,
        type: isDebit ? 'debit' : 'credit',
        isGroupExpense: !!targetTripId,
        timestamp: data.timestamp || Date.now()
      });

      const savedLog = await newLog.save();
      console.log(`💾 [MONGO_SUCCESS] Log saved. Bank identified: ${parsedInfo.bankName}`);

      // 📊 2. वॉलेट सिंक
      const updatedWallet = await updateWalletBalance(userId, {
        ...parsedInfo,
        type: isDebit ? 'debit' : 'credit'
      });

      // 📢 3. लाइव पेलोड
      const uiPayload = {
        logId: savedLog._id,
        appPackage: savedLog.appPackage,
        title: savedLog.title,
        rawBody: savedLog.rawBody,
        amount: savedLog.amount,
        merchant: savedLog.merchant,
        senderName: savedLog.senderName,
        receiverName: savedLog.receiverName,
        type: savedLog.type,
        isGroupExpense: savedLog.isGroupExpense,
        timestamp: savedLog.timestamp,
        walletSummary: {
          totalBalance: updatedWallet ? updatedWallet.totalBalance : 0,
          youWillGet: updatedWallet ? updatedWallet.youWillGet : 0,
          youWillGive: updatedWallet ? updatedWallet.youWillGive : 0,
          banksBreakdown: updatedWallet ? updatedWallet.banks : []
        }
      };

      // ब्रॉडकास्ट
      if (targetTripId) {
        io.to(targetTripId).emit("ui_notification_update", uiPayload);
      } else {
        io.to(userId).emit("ui_notification_update", uiPayload);
      }
    } catch (err) {
      console.error("❌ [CRITICAL_INTERCEPT_ERROR]:", err.message);
    }
  });

  socket.on("disconnect", (reason) => {
    console.log(`🔌 Socket disconnected: ${socket.id} user=${userId} reason=${reason}`);
  });
});

// 🚀 SERVER LISTEN
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Multi-User Dynamic Server running on port ${PORT}`));
