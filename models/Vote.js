import mongoose from 'mongoose';

const VoteSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    election: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Election',
        required: true
    },
    candidate: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    position: {
        type: String,
        required: true
    }
}, { timestamps: true });

// Prevent multiple votes for the same position by the same user in a specific election
VoteSchema.index({ user: 1, election: 1, position: 1 }, { unique: true });

export default mongoose.model('Vote', VoteSchema);
