const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const auth = require('../controllers/authController');
const contacts = require('../controllers/contactsController');
const deals = require('../controllers/dealsController');
const email = require('../controllers/emailController');

// Auth routes
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/logout', authenticate, auth.logout);
router.get('/auth/me', authenticate, auth.getMe);
router.put('/auth/profile', authenticate, auth.updateProfile);

// Dashboard
router.get('/dashboard/stats', authenticate, deals.getDashboardStats);

// Contacts routes
router.get('/contacts', authenticate, contacts.getContacts);
router.get('/contacts/:id', authenticate, contacts.getContact);
router.post('/contacts', authenticate, contacts.createContact);
router.put('/contacts/:id', authenticate, contacts.updateContact);
router.delete('/contacts/:id', authenticate, authorize('admin', 'manager'), contacts.deleteContact);

// Deals/Pipeline routes
router.get('/deals', authenticate, deals.getDeals);
router.get('/pipeline/board', authenticate, deals.getPipelineBoard);
router.post('/deals', authenticate, deals.createDeal);
router.put('/deals/:id', authenticate, deals.updateDeal);
router.delete('/deals/:id', authenticate, authorize('admin', 'manager'), deals.deleteDeal);

// Email routes
router.get('/emails', authenticate, email.getEmails);
router.post('/emails/send', authenticate, email.sendEmail);
router.post('/emails/draft', authenticate, email.saveDraft);
router.get('/emails/templates', authenticate, email.getEmailTemplates);

module.exports = router;
