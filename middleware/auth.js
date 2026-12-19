const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  // नोट: Authorization हेडर (JWT) को लॉग नहीं करना है
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: "टोकन गायब है, एक्सेस डिनाइड!" });
  }
  jwt.verify(token, process.env.JWT_SECRET || 'bhaichara_secret_key', (err, decoded) => {
    if (err) {
      // 401 = सेशन खत्म (फ्रंटएंड लॉगआउट करेगा); 403 सिर्फ़ "अनुमति नहीं" (जैसे ग्रुप का सदस्य न होना) के लिए
      return res.status(401).json({ message: "टोकन इनवैलिड या एक्सपायर हो चुका है!" });
    }
    req.user = decoded; 
    next();
  });
};

module.exports = verifyToken;