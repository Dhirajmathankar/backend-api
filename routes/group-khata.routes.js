const router = require('express').Router();
const controller = require('../controllers/group-khata.controller');
const verifyToken = require('../middleware/auth');

// ग्रुप मैनेजमेंट
router.get('/', verifyToken, controller.listMyGroups);
router.post('/', verifyToken, controller.createGroup);
router.get('/overview', verifyToken, controller.getOverview); // ⚠️ /:groupId से पहले
router.get('/:groupId', verifyToken, controller.getGroup);
router.post('/:groupId/members', verifyToken, controller.addMember);
router.delete('/:groupId/members/:memberId', verifyToken, controller.removeMember);

// मैसेज, खर्च और सेटलमेंट
router.post('/expense/send', verifyToken, controller.sendGroupExpense);
router.post('/payment/settle', verifyToken, controller.settleGroupPayment);
router.get('/history/:groupId', verifyToken, controller.getGroupHistory);
router.get('/summary/:groupId', verifyToken, controller.getGroupSummary);
router.delete('/:groupId/messages/:messageId', verifyToken, controller.deleteGroupMessage);

module.exports = router;
