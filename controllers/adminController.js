import User from '../models/User.js';
import Election from '../models/Election.js';
import Vote from '../models/Vote.js';
import crypto from 'crypto';

// @desc    Get Admin Dashboard Stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({ role: 'user' });
        const elections = await Election.find({});
        
        const upcomingCounts = elections.filter(e => e.status === 'upcoming').length;
        const activeCounts = elections.filter(e => e.status === 'active').length;
        const pastCounts = elections.filter(e => e.status === 'completed').length;

        // Group total votes by election for chart
        const votesAggregation = await Vote.aggregate([
            { $group: { _id: "$election", count: { $sum: 1 } } }
        ]);
        
        const electionVotes = {};
        votesAggregation.forEach(v => {
            if (v._id) electionVotes[v._id.toString()] = v.count;
        });

        const chartData = elections.map(e => ({
            title: e.title,
            votes: electionVotes[e._id.toString()] || 0
        }));

        res.json({
            totalUsers,
            elections: {
                total: elections.length,
                upcoming: upcomingCounts,
                active: activeCounts,
                past: pastCounts
            },
            chartData
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
    try {
        const users = await User.find({ role: 'user' }).select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Toggle user block status
// @route   PUT /api/admin/users/:id/block
// @access  Private/Admin
export const toggleBlockUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        user.isBlocked = !user.isBlocked;
        await user.save();
        res.json({ message: user.isBlocked ? 'User blocked' : 'User unblocked', user });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create new Election
// @route   POST /api/admin/elections
// @access  Private/Admin
export const createElection = async (req, res) => {
    try {
        const { title, startDate, endDate, parties, positions } = req.body;

        // Generate 6 char alphanumeric unique id
        const electionCode = crypto.randomBytes(3).toString('hex').toUpperCase();

        const parsedParties = parties.split(',').map(p => p.trim());
        const parsedPositions = positions.split(',').map(p => p.trim());

        const election = await Election.create({
            title,
            startDate,
            endDate,
            parties: parsedParties,
            positions: parsedPositions,
            electionCode,
            status: 'upcoming'
        });

        res.status(201).json(election);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add Candidate to Election
// @route   POST /api/admin/elections/:id/candidates
// @access  Private/Admin
export const addCandidate = async (req, res) => {
    try {
        const election = await Election.findById(req.params.id);
        if (!election) {
            return res.status(404).json({ message: 'Election not found' });
        }

        const { name, party, position } = req.body;
        // Check if image file exists
        const image = req.file ? `/uploads/${req.file.filename}` : '';

        const candidate = {
            name,
            party,
            position,
            image
        };

        election.candidates.push(candidate);
        await election.save();

        res.status(201).json(election);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update Election Status
// @route   PUT /api/admin/elections/:id/status
// @access  Private/Admin
export const updateElectionStatus = async (req, res) => {
    try {
        const { status } = req.body;
        const election = await Election.findById(req.params.id);
        if (!election) {
            return res.status(404).json({ message: 'Election not found' });
        }

        election.status = status;
        await election.save();
        res.json(election);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all elections (for admin panel)
// @route   GET /api/admin/elections
// @access  Private/Admin
export const getAllElectionsList = async (req, res) => {
    try {
         const elections = await Election.find({});
         res.json(elections);
    } catch (error) {
         res.status(500).json({ message: error.message });
    }
};

// @desc    Update Election Parties
export const updateElectionParties = async (req, res) => {
    try {
        const { parties } = req.body;
        const election = await Election.findById(req.params.id);
        if (!election) return res.status(404).json({ message: 'Election not found' });
        
        let parsedParties = [];
        if (Array.isArray(parties)) {
            parsedParties = parties;
        } else if (typeof parties === 'string') {
            parsedParties = parties.split(',').map(p => p.trim());
        }

        election.parties = parsedParties;
        await election.save();
        res.json({ message: 'Parties updated', election });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update Candidate
export const updateCandidate = async (req, res) => {
    try {
        const { electionId, candidateId } = req.params;
        const { name, party, position } = req.body;
        
        const election = await Election.findById(electionId);
        if (!election) return res.status(404).json({ message: 'Election not found' });

        const candidate = election.candidates.id(candidateId);
        if (!candidate) return res.status(404).json({ message: 'Candidate not found' });

        if (name) candidate.name = name;
        if (party) candidate.party = party;
        if (position) candidate.position = position;
        if (req.file) candidate.image = `/uploads/${req.file.filename}`;

        await election.save();
        res.json({ message: 'Candidate updated', candidate });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete Candidate
export const deleteCandidate = async (req, res) => {
    try {
        const { electionId, candidateId } = req.params;
        const election = await Election.findById(electionId);
        if (!election) return res.status(404).json({ message: 'Election not found' });

        const candidate = election.candidates.id(candidateId);
        if (!candidate) return res.status(404).json({ message: 'Candidate not found' });

        candidate.deleteOne();
        await election.save();

        res.json({ message: 'Candidate removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
