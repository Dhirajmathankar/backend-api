const mongoose = require('mongoose');
const KhataGroup = require('../models/KhataGroup');
const KhataGroupMessage = require('../models/KhataGroupMessage');
const User = require('../models/User');

// ==========================================
// 🧰 सहायक फ़ंक्शन
// ==========================================
const MAX_TEXT_LENGTH = 2000;
const MAX_EXPENSE_CENTS = 10000000 * 100; // ₹1 करोड़
const MAX_GROUP_MEMBERS = 50;
const GROUP_TYPES = ['TRIP', 'GENERAL', 'BUSINESS'];
const PAYMENT_MODES = ['UPI', 'CASH'];

const isObjectId = (value) => typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
const sameId = (a, b) => !!a && !!b && String(a) === String(b);

// सारा हिसाब पैसे (paise/cents) में करते हैं ताकि फ़्लोटिंग पॉइंट गड़बड़ी न हो
const toCents = (amount) => Math.round(Number(amount) * 100);
const fromCents = (cents) => Math.round(cents) / 100;

const normalizePhone = (phone) => String(phone || '').replace(/[\s\-()]/g, '').replace(/^\+?91(?=\d{10}$)/, '');

const sendError = (res, status, message) => res.status(status).json({ status: 'error', message });

const emitGroupEvent = (groupId, eventName, payload) => {
  if (global.io) global.io.to(String(groupId)).emit(eventName, payload);
};

// लॉगिन यूज़र का नाम/फ़ोन डेटाबेस से (JWT में नाम नहीं होता)
async function getActor(req) {
  const userId = req.user && req.user._id;
  if (!isObjectId(String(userId || ''))) return null;
  const user = await User.findById(userId).select('fullname phone').lean();
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.fullname || 'सदस्य',
    phone: normalizePhone(user.phone)
  };
}

// ग्रुप लोड करके जाँचें कि यूज़र उसका सक्रिय सदस्य है
async function loadGroupForMember(groupId, actorId) {
  if (!isObjectId(String(groupId || ''))) {
    return { error: { status: 400, message: 'ग्रुप आईडी मान्य नहीं है।' } };
  }
  const group = await KhataGroup.findOne({ _id: groupId, isActive: true });
  if (!group) return { error: { status: 404, message: 'ग्रुप नहीं मिला।' } };

  const actorMember = group.members.find((m) => sameId(m.userId, actorId));
  if (!actorMember) return { error: { status: 403, message: 'आप इस ग्रुप के सदस्य नहीं हैं।' } };

  return { group, actorMember };
}

// नया सदस्य बनाएं: फ़ोन से मौजूदा यूज़र मिले तो userId जोड़ें, नहीं तो सिर्फ़ नाम/फ़ोन
async function buildMember(raw) {
  const phone = normalizePhone(raw && raw.phone);
  if (!/^[0-9]{10}$/.test(phone)) {
    return { ok: false, message: 'सदस्य का 10 अंकों का मोबाइल नंबर दें।' };
  }

  const registered = await User.findOne({
    phone: { $in: [phone, `+91${phone}`, `91${phone}`] }
  }).select('fullname').lean();

  const providedName = String((raw && raw.name) || '').trim();
  return {
    ok: true,
    value: {
      userId: registered ? registered._id : undefined,
      name: (providedName || (registered && registered.fullname) || 'सदस्य').slice(0, 60),
      phone,
      isAdmin: false
    }
  };
}

// हर सदस्य का शुद्ध बैलेंस (cents में)
// net > 0 => बाक़ी सदस्य इसे देंगे, net < 0 => इसे बाक़ी को देना है
function computeBalances(group, messages) {
  const keyOf = (memberId, userId) => {
    if (memberId) return String(memberId);
    const byUser = group.members.find((m) => sameId(m.userId, userId));
    return byUser ? String(byUser._id) : null;
  };

  const stats = new Map();
  const ensure = (key) => {
    if (!stats.has(key)) stats.set(key, { paid: 0, share: 0, settledOut: 0, settledIn: 0 });
    return stats.get(key);
  };

  let totalExpenseCents = 0;

  messages.forEach((msg) => {
    if (msg.messageType === 'GROUP_EXPENSE' && msg.groupKhataDetails) {
      const details = msg.groupKhataDetails;
      const total = toCents(details.totalAmount);
      totalExpenseCents += total;

      const payerKey = keyOf(details.paidByMemberId, details.paidBy);
      if (payerKey) ensure(payerKey).paid += total;

      (details.splitDetails || []).forEach((split) => {
        const key = keyOf(split.memberId, split.userId);
        if (key) ensure(key).share += toCents(split.shareAmount);
      });
    }

    if (msg.messageType === 'PAYMENT_SETTLE' && msg.paymentDetails) {
      const pay = msg.paymentDetails;
      const amount = toCents(pay.amountPaid);
      const payerKey = keyOf(pay.payerMemberId, pay.payerId);
      const receiverKey = keyOf(pay.receiverMemberId, pay.receiverId);
      if (payerKey) ensure(payerKey).settledOut += amount;
      if (receiverKey) ensure(receiverKey).settledIn += amount;
    }
  });

  const members = group.members.map((m) => {
    const s = stats.get(String(m._id)) || { paid: 0, share: 0, settledOut: 0, settledIn: 0 };
    const netCents = s.paid - s.share + s.settledOut - s.settledIn;
    return {
      memberId: String(m._id),
      userId: m.userId ? String(m.userId) : null,
      name: m.name,
      phone: m.phone,
      isAdmin: !!m.isAdmin,
      totalPaid: fromCents(s.paid),
      totalShare: fromCents(s.share),
      net: fromCents(netCents)
    };
  });

  return { members, totalExpense: fromCents(totalExpenseCents) };
}

// ==========================================
// 👥 ग्रुप मैनेजमेंट
// ==========================================

// ➕ ग्रुप बनाएं (क्रिएटर अपने आप एडमिन होता है)
exports.createGroup = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const groupName = String(req.body.groupName || '').trim();
    if (!groupName || groupName.length > 60) {
      return sendError(res, 400, 'ग्रुप का नाम (1 से 60 अक्षर) ज़रूरी है।');
    }
    const groupDescription = String(req.body.groupDescription || '').trim().slice(0, 200);
    const groupType = GROUP_TYPES.includes(req.body.groupType) ? req.body.groupType : 'GENERAL';

    const rawMembers = Array.isArray(req.body.members) ? req.body.members : [];
    if (rawMembers.length + 1 > MAX_GROUP_MEMBERS) {
      return sendError(res, 400, `एक ग्रुप में अधिकतम ${MAX_GROUP_MEMBERS} सदस्य हो सकते हैं।`);
    }

    const members = [{ userId: actor.id, name: actor.name, phone: actor.phone, isAdmin: true }];
    const seenPhones = new Set([actor.phone]);

    for (const raw of rawMembers) {
      const built = await buildMember(raw);
      if (!built.ok) return sendError(res, 400, built.message);
      if (seenPhones.has(built.value.phone)) continue;
      seenPhones.add(built.value.phone);
      members.push(built.value);
    }

    const group = await KhataGroup.create({
      groupName,
      groupDescription,
      createdBy: actor.id,
      groupType,
      members
    });

    return res.status(201).json({ status: 'success', data: group });
  } catch (err) {
    console.error('❌ createGroup:', err.message);
    return sendError(res, 500, err.message);
  }
};

// 📋 मेरे सभी सक्रिय ग्रुप
exports.listMyGroups = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const groups = await KhataGroup.find({ 'members.userId': actor.id, isActive: true })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({ status: 'success', data: groups });
  } catch (err) {
    console.error('❌ listMyGroups:', err.message);
    return sendError(res, 500, err.message);
  }
};

// 🔎 एक ग्रुप की जानकारी (सिर्फ़ सदस्य देख सकते हैं)
exports.getGroup = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.params.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);

    return res.status(200).json({ status: 'success', data: loaded.group });
  } catch (err) {
    console.error('❌ getGroup:', err.message);
    return sendError(res, 500, err.message);
  }
};

// ➕ सदस्य जोड़ें (कोई भी सदस्य जोड़ सकता है)
exports.addMember = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.params.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);
    const { group } = loaded;

    if (group.members.length + 1 > MAX_GROUP_MEMBERS) {
      return sendError(res, 400, `एक ग्रुप में अधिकतम ${MAX_GROUP_MEMBERS} सदस्य हो सकते हैं।`);
    }

    const built = await buildMember(req.body);
    if (!built.ok) return sendError(res, 400, built.message);

    if (group.members.some((m) => normalizePhone(m.phone) === built.value.phone)) {
      return sendError(res, 409, 'यह मोबाइल नंबर पहले से ग्रुप में है।');
    }

    group.members.push(built.value);
    await group.save();

    return res.status(201).json({ status: 'success', data: group });
  } catch (err) {
    console.error('❌ addMember:', err.message);
    return sendError(res, 500, err.message);
  }
};

// ➖ सदस्य हटाएं (सिर्फ़ एडमिन; एडमिन और बकाया वाले सदस्य को नहीं हटा सकते)
exports.removeMember = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.params.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);
    const { group, actorMember } = loaded;

    if (!actorMember.isAdmin) return sendError(res, 403, 'सिर्फ़ एडमिन सदस्य हटा सकता है।');

    const target = group.members.id(req.params.memberId);
    if (!target) return sendError(res, 404, 'सदस्य ग्रुप में नहीं मिला।');
    if (target.isAdmin) return sendError(res, 400, 'एडमिन को नहीं हटाया जा सकता।');

    const messages = await KhataGroupMessage.find({
      groupId: group._id,
      isDeleted: { $ne: true },
      messageType: { $in: ['GROUP_EXPENSE', 'PAYMENT_SETTLE'] }
    }).lean();
    const { members } = computeBalances(group, messages);
    const targetBalance = members.find((m) => m.memberId === String(target._id));
    if (targetBalance && Math.abs(targetBalance.net) > 0.001) {
      return sendError(res, 409, 'बकाया बैलेंस शून्य होने के बाद ही सदस्य हटाया जा सकता है।');
    }

    group.members.pull({ _id: target._id });
    await group.save();

    return res.status(200).json({ status: 'success', data: group });
  } catch (err) {
    console.error('❌ removeMember:', err.message);
    return sendError(res, 500, err.message);
  }
};

// ==========================================
// 💬 मैसेज, खर्च और सेटलमेंट
// ==========================================

// खर्च का स्प्लिट बनाएं और जाँचें (कुल योग = मूल राशि)
function buildExpenseMessage(body, group, actorMember, actor) {
  if (group.groupType === 'BUSINESS' && !actorMember.isAdmin) {
    return { error: { status: 403, message: 'केवल एडमिन ही बिज़नेस बिल बना सकता है।' } };
  }

  const totalCents = toCents(body.totalAmount);
  if (!Number.isFinite(totalCents) || totalCents <= 0) {
    return { error: { status: 400, message: 'राशि 0 से ज़्यादा होनी चाहिए।' } };
  }
  // टाइपिंग गलती से बचाव: एक खर्च की अधिकतम सीमा ₹1 करोड़
  if (totalCents > MAX_EXPENSE_CENTS) {
    return { error: { status: 400, message: 'राशि बहुत ज़्यादा है (अधिकतम ₹1 करोड़)। सही राशि जाँचें।' } };
  }

  const description = String(body.description || '').trim().slice(0, 200);

  let payer = actorMember;
  if (body.paidByMemberId) {
    payer = group.members.id(body.paidByMemberId);
    if (!payer) return { error: { status: 400, message: 'भुगतान करने वाला सदस्य ग्रुप में नहीं है।' } };
  }

  const splitType = body.splitType === 'EXACT' ? 'EXACT' : 'EQUAL';
  let shares = [];

  if (splitType === 'EQUAL') {
    const n = group.members.length;
    const base = Math.floor(totalCents / n);
    let remainder = totalCents - base * n; // पैसे का बचा हिस्सा पहले सदस्यों में बाँटें
    shares = group.members.map((member) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      return { member, cents: base + extra };
    });
  } else {
    const details = Array.isArray(body.splitDetails) ? body.splitDetails : [];
    if (details.length === 0) {
      return { error: { status: 400, message: 'EXACT स्प्लिट के लिए हर सदस्य का हिस्सा दें।' } };
    }
    const seen = new Set();
    let sum = 0;
    for (const d of details) {
      const memberKey = String(d && d.memberId);
      if (seen.has(memberKey)) return { error: { status: 400, message: 'एक सदस्य दो बार स्प्लिट में है।' } };
      seen.add(memberKey);

      const member = group.members.id(d && d.memberId);
      if (!member) return { error: { status: 400, message: 'स्प्लिट में ग्रुप से बाहर का सदस्य है।' } };

      const cents = toCents(d.shareAmount);
      if (!Number.isFinite(cents) || cents < 0) {
        return { error: { status: 400, message: 'हिस्सा 0 या उससे ज़्यादा होना चाहिए।' } };
      }
      sum += cents;
      shares.push({ member, cents });
    }
    if (sum !== totalCents) {
      return {
        error: {
          status: 400,
          message: `स्प्लिट का कुल (₹${fromCents(sum)}) मूल राशि (₹${fromCents(totalCents)}) के बराबर होना चाहिए।`
        }
      };
    }
  }

  return {
    message: {
      messageType: 'GROUP_EXPENSE',
      text: description,
      groupKhataDetails: {
        totalAmount: fromCents(totalCents),
        description,
        paidBy: payer.userId,
        paidByMemberId: payer._id,
        paidByName: payer.name,
        splitType,
        splitDetails: shares.map((s) => ({
          memberId: s.member._id,
          userId: s.member.userId,
          memberName: s.member.name,
          shareAmount: fromCents(s.cents)
        }))
      }
    }
  };
}

// 📨 ग्रुप में टेक्स्ट या खर्च भेजें
exports.sendGroupExpense = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.body.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);
    const { group, actorMember } = loaded;

    let built;
    if (req.body.messageType === 'TEXT') {
      const text = String(req.body.text || '').trim();
      if (!text) return sendError(res, 400, 'संदेश खाली नहीं हो सकता।');
      if (text.length > MAX_TEXT_LENGTH) return sendError(res, 400, 'संदेश बहुत लंबा है।');
      built = { message: { messageType: 'TEXT', text } };
    } else if (req.body.messageType === 'GROUP_EXPENSE') {
      built = buildExpenseMessage(req.body, group, actorMember, actor);
    } else {
      return sendError(res, 400, 'अमान्य मैसेज प्रकार।');
    }

    if (built.error) return sendError(res, built.error.status, built.error.message);

    const saved = await KhataGroupMessage.create({
      groupId: group._id,
      senderId: actor.id,
      senderName: actor.name,
      ...built.message
    });

    emitGroupEvent(group._id, 'new-group-msg', saved);
    if (saved.messageType === 'GROUP_EXPENSE') {
      emitGroupEvent(group._id, 'group-balance-refreshed', { groupId: String(group._id) });
    }

    return res.status(201).json({ status: 'success', data: saved });
  } catch (err) {
    console.error('❌ sendGroupExpense:', err.message);
    return sendError(res, 500, err.message);
  }
};

// 💳 सेटलमेंट दर्ज करें (सिर्फ़ भुगतान करने वाला या पाने वाला)
// डुप्लिकेट: उसी ग्रुप में वही transactionId पहले से हो तो नया रिकॉर्ड नहीं बनता।
exports.settleGroupPayment = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.body.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);
    const { group, actorMember } = loaded;

    const payer = req.body.payerMemberId ? group.members.id(req.body.payerMemberId) : actorMember;
    const receiver = group.members.id(req.body.receiverMemberId);
    if (!payer || !receiver) return sendError(res, 400, 'भुगतान करने वाला या पाने वाला सदस्य ग्रुप में नहीं है।');
    if (String(payer._id) === String(receiver._id)) {
      return sendError(res, 400, 'भुगतान करने वाला और पाने वाला अलग-अलग होने चाहिए।');
    }
    if (!sameId(actorMember._id, payer._id) && !sameId(actorMember._id, receiver._id)) {
      return sendError(res, 403, 'सिर्फ़ भुगतान करने वाला या पाने वाला ही सेटलमेंट दर्ज कर सकता है।');
    }

    const amountCents = toCents(req.body.amountPaid);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      return sendError(res, 400, 'सेटलमेंट राशि 0 से ज़्यादा होनी चाहिए।');
    }

    const transactionId = String(req.body.transactionId || '').trim().slice(0, 100);
    if (transactionId) {
      const duplicate = await KhataGroupMessage.findOne({
        groupId: group._id,
        'paymentDetails.transactionId': transactionId
      }).lean();
      if (duplicate) {
        return res.status(200).json({ status: 'success', duplicate: true, data: duplicate });
      }
    }

    const paymentMode = PAYMENT_MODES.includes(req.body.paymentMode) ? req.body.paymentMode : 'UPI';

    const saved = await KhataGroupMessage.create({
      groupId: group._id,
      senderId: actor.id,
      senderName: actor.name,
      messageType: 'PAYMENT_SETTLE',
      paymentDetails: {
        payerId: payer.userId,
        receiverId: receiver.userId,
        payerMemberId: payer._id,
        receiverMemberId: receiver._id,
        payerName: payer.name,
        receiverName: receiver.name,
        amountPaid: fromCents(amountCents),
        paymentMode,
        transactionId: transactionId || undefined,
        status: 'success'
      }
    });

    emitGroupEvent(group._id, 'new-group-msg', saved);
    emitGroupEvent(group._id, 'group-balance-refreshed', { groupId: String(group._id) });

    return res.status(201).json({ status: 'success', data: saved });
  } catch (err) {
    console.error('❌ settleGroupPayment:', err.message);
    return sendError(res, 500, err.message);
  }
};

// 📜 ग्रुप चैट/हिस्ट्री (पुराने से नए, पेजिनेशन के साथ)
exports.getGroupHistory = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.params.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);
    const { group } = loaded;

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 200);
    const filter = { groupId: group._id, isDeleted: { $ne: true } };

    if (isObjectId(req.query.before)) {
      const pivot = await KhataGroupMessage.findById(req.query.before).select('createdAt').lean();
      if (pivot) filter.createdAt = { $lt: pivot.createdAt };
    }

    const rows = await KhataGroupMessage.find(filter).sort({ createdAt: -1 }).limit(limit).lean();
    rows.reverse();

    return res.status(200).json({
      status: 'success',
      data: rows,
      hasMore: rows.length === limit
    });
  } catch (err) {
    console.error('❌ getGroupHistory:', err.message);
    return sendError(res, 500, err.message);
  }
};

// 📊 ग्रुप का बैलेंस (हर सदस्य का शुद्ध हिसाब, सेटलमेंट के साथ)
// 📊 मेरा ग्रुप ओवरव्यू: हर ग्रुप में मेरा बैलेंस + कुल उधारी + हाल की गतिविधि
exports.getOverview = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const groups = await KhataGroup.find({ 'members.userId': actor.id, isActive: true }).lean();
    if (groups.length === 0) {
      return res.status(200).json({ status: 'success', data: { groups: [], totals: { youWillGet: 0, youWillGive: 0 }, recentActivity: [] } });
    }

    const groupIds = groups.map((g) => g._id);
    const messages = await KhataGroupMessage.find({ groupId: { $in: groupIds }, isDeleted: { $ne: true } })
      .sort({ createdAt: -1 })
      .lean();

    let totalGet = 0;
    let totalGive = 0;
    const overview = groups.map((g) => {
      const own = messages.filter((m) => String(m.groupId) === String(g._id));
      const relevant = own.filter((m) => m.messageType === 'GROUP_EXPENSE' || m.messageType === 'PAYMENT_SETTLE');
      const { members, totalExpense } = computeBalances(g, relevant);
      const me = g.members.find((m) => sameId(m.userId, actor.id));
      const mine = members.find((m) => m.memberId === String(me._id));
      const net = mine ? mine.net : 0;
      if (net > 0) totalGet += net; else totalGive += -net;
      return {
        groupId: String(g._id),
        groupName: g.groupName,
        groupType: g.groupType,
        memberCount: g.members.length,
        myNet: net,
        totalExpense,
        lastActivity: own[0] ? own[0].createdAt : g.updatedAt
      };
    });

    const recentActivity = messages.slice(0, 8).map((m) => {
      const g = groups.find((x) => String(x._id) === String(m.groupId));
      return {
        id: String(m._id),
        groupId: String(m.groupId),
        groupName: g ? g.groupName : '',
        messageType: m.messageType,
        senderName: m.senderName,
        text: m.text,
        amount: m.messageType === 'GROUP_EXPENSE' ? m.groupKhataDetails?.totalAmount
          : m.messageType === 'PAYMENT_SETTLE' ? m.paymentDetails?.amountPaid : undefined,
        createdAt: m.createdAt
      };
    });

    return res.status(200).json({
      status: 'success',
      data: {
        groups: overview.sort((a, b) => Math.abs(b.myNet) - Math.abs(a.myNet)),
        totals: { youWillGet: fromCents(toCents(totalGet)), youWillGive: fromCents(toCents(totalGive)) },
        recentActivity
      }
    });
  } catch (err) {
    console.error('❌ getOverview:', err.message);
    return sendError(res, 500, err.message);
  }
};

// 🗑️ मैसेज/खर्च डिलीट: सिर्फ़ भेजने वाला या एडमिन; सेटलमेंट सिर्फ़ उसी के पक्षकार हटा सकें
exports.deleteGroupMessage = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.params.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);
    const { group, actorMember } = loaded;

    if (!isObjectId(req.params.messageId)) return sendError(res, 400, 'मैसेज आईडी मान्य नहीं है।');
    const message = await KhataGroupMessage.findOne({ _id: req.params.messageId, groupId: group._id, isDeleted: { $ne: true } });
    if (!message) return sendError(res, 404, 'मैसेज नहीं मिला।');

    const isSender = sameId(message.senderId, actor.id);
    const isParty = message.messageType === 'PAYMENT_SETTLE' &&
      (sameId(message.paymentDetails?.payerMemberId, actorMember._id) || sameId(message.paymentDetails?.receiverMemberId, actorMember._id));
    if (!isSender && !actorMember.isAdmin && !isParty) {
      return sendError(res, 403, 'इस मैसेज को सिर्फ़ भेजने वाला या एडमिन हटा सकता है।');
    }

    message.isDeleted = true;
    await message.save();

    emitGroupEvent(group._id, 'group-message-deleted', { groupId: String(group._id), messageId: String(message._id) });
    emitGroupEvent(group._id, 'group-balance-refreshed', { groupId: String(group._id) });

    return res.status(200).json({ status: 'success', data: { messageId: String(message._id) } });
  } catch (err) {
    console.error('❌ deleteGroupMessage:', err.message);
    return sendError(res, 500, err.message);
  }
};

exports.getGroupSummary = async (req, res) => {
  try {
    const actor = await getActor(req);
    if (!actor) return sendError(res, 401, 'यूज़र नहीं मिला। फिर से लॉगिन करें।');

    const loaded = await loadGroupForMember(req.params.groupId, actor.id);
    if (loaded.error) return sendError(res, loaded.error.status, loaded.error.message);
    const { group } = loaded;

    const messages = await KhataGroupMessage.find({
      groupId: group._id,
      isDeleted: { $ne: true },
      messageType: { $in: ['GROUP_EXPENSE', 'PAYMENT_SETTLE'] }
    }).lean();

    const { members, totalExpense } = computeBalances(group, messages);

    return res.status(200).json({
      status: 'success',
      data: {
        groupId: String(group._id),
        totalExpense,
        members,
        generatedAt: new Date()
      }
    });
  } catch (err) {
    console.error('❌ getGroupSummary:', err.message);
    return sendError(res, 500, err.message);
  }
};
