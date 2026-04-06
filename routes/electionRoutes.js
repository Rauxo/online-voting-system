import express from 'express';
import { verifyElectionCode, getElectionCandidates, getElectionResults } from '../controllers/electionController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/verify-code', protect, verifyElectionCode);
router.get('/:id/candidates', protect, getElectionCandidates);
router.get('/:id/results', protect, getElectionResults);

export default router;
