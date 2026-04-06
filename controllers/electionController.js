import Election from '../models/Election.js';
import Vote from '../models/Vote.js';
import mongoose from 'mongoose';

// @desc    Verify election code and get election info
// @route   POST /api/elections/verify-code
// @access  Private
export const verifyElectionCode = async (req, res) => {
    try {
        const { electionCode, isResultCheck } = req.body;
        const election = await Election.findOne({ electionCode: electionCode.toUpperCase() }).select('-candidates');
        
        if (!election) {
            return res.status(404).json({ message: 'Invalid Election Code' });
        }
        
        if (isResultCheck) {
            if (election.status === 'upcoming') {
                return res.status(400).json({ message: 'Election is currently upcoming' });
            }
        } else {
            if (election.status !== 'active') {
                return res.status(400).json({ message: `Election is currently ${election.status}` });
            }
        }

        res.json(election);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get candidates by election ID
// @route   GET /api/elections/:id/candidates
// @access  Private
export const getElectionCandidates = async (req, res) => {
    try {
        const election = await Election.findById(req.params.id);
        
        if (!election) {
            return res.status(404).json({ message: 'Election not found' });
        }

        // We can group candidates by position to make frontend rendering easier
        const groupedCandidates = election.candidates.reduce((acc, candidate) => {
            if (!acc[candidate.position]) {
                acc[candidate.position] = [];
            }
            acc[candidate.position].push(candidate);
            return acc;
        }, {});

        res.json({ title: election.title, groupedCandidates, status: election.status });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get election results
// @route   GET /api/elections/:id/results
// @access  Private
export const getElectionResults = async (req, res) => {
    try {
        const election = await Election.findById(req.params.id);
        if (!election) {
            return res.status(404).json({ message: 'Election not found' });
        }

        // Calculate votes for each candidate
        const votes = await Vote.aggregate([
            { $match: { election: new mongoose.Types.ObjectId(req.params.id) } },
            { $group: { _id: "$candidate", count: { $sum: 1 } } }
        ]);

        const voteCountMap = {};
        votes.forEach(v => {
            voteCountMap[v._id.toString()] = v.count;
        });

        // Add vote counts and lead info
        const resultByPosition = {};
        election.candidates.forEach(candidate => {
            const pos = candidate.position;
            if (!resultByPosition[pos]) {
                resultByPosition[pos] = [];
            }
            
            resultByPosition[pos].push({
                id: candidate._id,
                name: candidate.name,
                party: candidate.party,
                image: candidate.image,
                votes: voteCountMap[candidate._id.toString()] || 0
            });
        });

        // Sort descending by votes inside each position to find the leader
        Object.keys(resultByPosition).forEach(pos => {
            resultByPosition[pos].sort((a, b) => b.votes - a.votes);
            if (resultByPosition[pos].length > 0) {
                // Determine lead status
                const maxVotes = resultByPosition[pos][0].votes;
                resultByPosition[pos].forEach(c => c.isLeading = c.votes === maxVotes && c.votes > 0);
            }
        });

        res.json({
            title: election.title,
            status: election.status,
            results: resultByPosition
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
