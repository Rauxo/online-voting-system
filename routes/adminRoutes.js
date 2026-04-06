import express from 'express';
import { 
    getStats, getUsers, toggleBlockUser, deleteUser, 
    createElection, addCandidate, updateElectionStatus, getAllElectionsList,
    updateElectionParties, deleteCandidate, updateCandidate
} from '../controllers/adminController.js';
import { protect, admin } from '../middleware/authMiddleware.js';
import upload from '../utils/upload.js';

const router = express.Router();

router.get('/stats', protect, admin, getStats);
router.get('/users', protect, admin, getUsers);
router.put('/users/:id/block', protect, admin, toggleBlockUser);
router.delete('/users/:id', protect, admin, deleteUser);

router.post('/elections', protect, admin, createElection);
router.get('/elections', protect, admin, getAllElectionsList);
router.put('/elections/:id/status', protect, admin, updateElectionStatus);
router.post('/elections/:id/candidates', protect, admin, upload.single('image'), addCandidate);

router.put('/elections/:id/parties', protect, admin, updateElectionParties);
router.put('/elections/:electionId/candidates/:candidateId', protect, admin, upload.single('image'), updateCandidate);
router.delete('/elections/:electionId/candidates/:candidateId', protect, admin, deleteCandidate);

export default router;
