const mongoose = require('mongoose');

const KhataGroupMessageSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'KhataGroup', required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  messageType: { type: String, enum: ['TEXT', 'GROUP_EXPENSE', 'PAYMENT_SETTLE'], required: true },
  text: { type: String, default: '' },
  // सॉफ़्ट डिलीट: डिलीट हुआ मैसेज हिस्ट्री और बैलेंस दोनों से बाहर
  isDeleted: { type: Boolean, default: false },

  // 🧮 परिदृश्य 1: जब कोई खर्च डाला जाए (Trip Expenses / Bills)
  // memberId = KhataGroup.members के सब-डॉक्युमेंट का _id (user और non-user दोनों सदस्यों के लिए)
  groupKhataDetails: {
    totalAmount: { type: Number },
    description: { type: String },
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    paidByMemberId: { type: mongoose.Schema.Types.ObjectId },
    paidByName: { type: String },
    splitType: { type: String, enum: ['EQUAL', 'EXACT'], default: 'EQUAL' },
    splitDetails: [{
      memberId: { type: mongoose.Schema.Types.ObjectId },
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      memberName: { type: String },
      shareAmount: { type: Number }
    }]
  },

  // 💳 परिदृश्य 2: जब कोई पेमेंट सेटल करे (UPI / Cash)
  paymentDetails: {
    payerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    payerMemberId: { type: mongoose.Schema.Types.ObjectId },
    receiverMemberId: { type: mongoose.Schema.Types.ObjectId },
    payerName: { type: String },
    receiverName: { type: String },
    amountPaid: { type: Number },
    paymentMode: { type: String, enum: ['UPI', 'CASH'], default: 'UPI' },
    transactionId: { type: String }, // UPI UTR या Txn ID (डुप्लिकेट सबमिशन रोकने के लिए)
    status: { type: String, enum: ['pending', 'success', 'failed'], default: 'success' }
  }
}, { timestamps: true });

KhataGroupMessageSchema.index({ groupId: 1, createdAt: 1 });
KhataGroupMessageSchema.index({ groupId: 1, 'paymentDetails.transactionId': 1 }, { sparse: true });

module.exports = mongoose.model('KhataGroupMessage', KhataGroupMessageSchema);
