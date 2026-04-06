import Election from '../models/Election.js';
import Vote from '../models/Vote.js';

// @desc    Cast a vote
// @route   POST /api/votes/cast
// @access  Private
export const castVote = async (req, res) => {
    try {
        const { electionId, candidateId, position } = req.body;
        const userId = req.user._id;

        // Check if election exists and is active
        const election = await Election.findById(electionId);
        if (!election) {
            return res.status(404).json({ message: 'Election not found' });
        }
        
        if (election.status !== 'active') {
            return res.status(400).json({ message: 'This election is not currently active' });
        }

        // Check if candidate exists for this position in this election
        const candidateExists = election.candidates.find(
            c => c._id.toString() === candidateId && c.position === position
        );

        if (!candidateExists) {
            return res.status(400).json({ message: 'Invalid candidate or position' });
        }

        // Check if user already voted for this position in this election
        const existingVote = await Vote.findOne({
            user: userId,
            election: electionId,
            position
        });

        if (existingVote) {
            return res.status(400).json({ message: `You have already voted for the position: ${position}` });
        }

        // Create vote
        await Vote.create({
            user: userId,
            election: electionId,
            candidate: candidateId,
            position
        });

        res.status(201).json({ message: 'Vote cast successfully!' });
    } catch (error) {
        if (error.code === 11000) {
             res.status(400).json({ message: 'You have already voted for this position' });
        } else {
             res.status(500).json({ message: error.message });
        }
    }
};
