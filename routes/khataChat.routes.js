const router = require('express').Router();
const KhataMessage = require('../models/KhataMessage');
const Khata = require('../models/Wallet'); // आपका मुख्य वॉलेट/लेज़र सिंक मॉडल
const verifyToken = require('../middleware/auth');
const KhataLedger = require('../models/KhataLedger');
const { syncKhataWithWallet } = require('../utils/khataSyncEngine');

// 📥 1. चैट हिस्ट्री फेच करने की एपीआई
router.get('/history/:phone', verifyToken, async (req, res) => {
  try {
	console.log("=================HELO GET")
    const messages = await KhataMessage.find({
      userId: req.user._id,
      personPhone: req.params.phone
    }).sort({ createdAt: 1 }).lean();

    res.status(200).json({ status: 'success', data: messages });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// 📤 2. नया मैसेज या न्यू लेज़र एंट्री भेजने की एपीआई
// router.post('/send', verifyToken, async (req, res) => {
//   try {
// 	console.log("=================HELO POST")
//     const { personPhone, messageType, text, amount, type, reason } = req.body;
//     const userId = req.user._id;

//     const newMessage = new KhataMessage({
//       userId,
//       personPhone,
//       messageType,
//       sender: 'USER',
//       text: messageType === 'TEXT' ? text : '',
//       khataDetails: messageType === 'KHATA_ENTRY' ? { amount, type, reason } : undefined
//     });

//     await newMessage.save();

//     // 💥 रीयल-टाइम सॉकेट ब्रॉडकास्ट (व्हाट्सएप की तरह लाइव रेंडर होगा)
//     if (global.io) {
//       global.io.to(userId.toString()).emit('new-chat-msg', newMessage);
//     }

//     res.status(201).json({ status: 'success', data: newMessage });
//   } catch (err) {
//     res.status(500).json({ status: 'error', message: err.message });
//   }
// });


router.post('/send', verifyToken, async (req, res) => {
  try {
    console.log("================= DYNAMIC LEDGER BALANCE ENGINE =================");
    const { personPhone, messageType, text, amount, type, reason } = req.body;
    const userId = req.user._id;

    // 1. हमेशा की तरह चैट हिस्ट्री के लिए मैसेज को ऑब्जेक्ट में तैयार करें
    const newMessage = new KhataMessage({
      userId,
      personPhone,
      messageType,
      sender: 'USER',
      text: messageType === 'TEXT' ? text : '',
      khataDetails: messageType === 'KHATA_ENTRY' ? { amount, type, reason } : undefined
    });

    // 2. 🎯 मुख्य लेज़र को बिना नई रो बनाए उसी रिकॉर्ड में एडजस्ट करें
    if (messageType === 'KHATA_ENTRY') {
      if (!amount || amount <= 0) {
        return res.status(400).json({ status: 'error', message: 'वैध राशि (Amount) आवश्यक है।' });
      }

      // इस पर्टिकुलर चैट एंट्री का वास्तविक प्रभाव (Impact) कैलकुलेट करें
      const inputAmount = Number(amount);
      
      // 🔍 डेटाबेस में इस कांटेक्ट का मौजूदा खाता ढूंढें
      let existingLedger = await KhataLedger.findOne({ userId, personPhone });

      if (existingLedger) {
        // 🧮 चरण A: पुराना नेट बैलेंस (Sign के साथ) निकालें
        // 'will-get' मतलब मार्केट से पैसा लेना है (+), 'will-give' मतलब देना है (-)
        let currentRunningBalance = (existingLedger.khataType === 'will-get') 
          ? existingLedger.amount 
          : -existingLedger.amount;

        // 🧮 चरण B: नई चैट एंट्री का प्रभाव जोड़ें या घटाएं
        // अगर इस बार चैट में 'will-get' चुना है तो बैलेंस में प्लस होगा, 'will-give' चुना है तो माइनस
        if (type === 'will-get') {
          currentRunningBalance += inputAmount;
        } else if (type === 'will-give') {
          currentRunningBalance -= inputAmount;
        }

        // 🧮 चरण C: फाइनल रिजल्ट के आधार पर 'khataType' और 'amount' को री-सेट करें
        if (currentRunningBalance > 0) {
          // अगर रिजल्ट 0 से बड़ा है, तो इसका मतलब अभी भी सामने वाले से पैसा "लेना है"
          existingLedger.amount = currentRunningBalance;
          existingLedger.khataType = 'will-get';
        } else if (currentRunningBalance < 0) {
          // अगर रिजल्ट माइनस में चला गया, तो इसका मतलब अब हमें सामने वाले को पैसा "देना है"
          existingLedger.amount = Math.abs(currentRunningBalance); // माइनस का निशान हटाकर केवल एब्सोल्यूट वैल्यू रखेंगे
          existingLedger.khataType = 'will-give';
        } else {
          // अगर हिसाब बिल्कुल बराबर (0) हो गया
          existingLedger.amount = 0;
          existingLedger.khataType = 'will-get'; // डिफ़ॉल्ट न्यूट्रल स्टेट
        }

        // अन्य आवश्यक फ़ील्ड्स को अपडेट करें
        existingLedger.reason = reason || 'Chat Counter Entry';
        existingLedger.date = new Date();
        existingLedger.notificationSentStatus = 'sent';

        await existingLedger.save();
        console.log(`📊 Ledger Adjusted -> Type: ${existingLedger.khataType}, Amount: ${existingLedger.amount}`);

      } else {
        // 🆕 अगर इस बंदे का पहले से कोई खाता मौजूद नहीं है, तो पहली बार एंट्री बनेगी
        const resolvedName = req.body.personName || "अज्ञात ग्राहक";

        existingLedger = new KhataLedger({
          userId,
          personName: resolvedName,
          personPhone: personPhone,
          amount: inputAmount,
          khataType: type, // पहली बार में जो फ्रंटएंड से आया (will-get या will-give)
          reason: reason || 'Initial Chat Entry',
          paymentMode: 'online',
          notificationSentStatus: 'sent',
          date: new Date()
        });

        await existingLedger.save();
        console.log("📥 New Contact Ledger initialized via Chat!");
      }
    }

    // 3. चैट डाक्यूमेंट को सेव करें
    await newMessage.save();

    // 💥 रीयल-टाइम सॉकेट ब्रॉडकास्ट इंजन
    if (global.io) {
      global.io.to(userId.toString()).emit('new-chat-msg', newMessage);
      
      // फ्रंटएंड लेज़र डैशबोर्ड को लाइव री-फेच करने का सिग्नल भेजें
      if (messageType === 'KHATA_ENTRY') {
        global.io.to(userId.toString()).emit('khata-ledger-updated', { personPhone });
      }
    }

    res.status(201).json({ status: 'success', data: newMessage });
  } catch (err) {
    console.error("❌ Error in Dynamic Balance Sync:", err.message);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

module.exports = router;