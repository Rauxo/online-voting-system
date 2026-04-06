import mongoose from 'mongoose';

const CandidateSchema = new mongoose.Schema({
    name: { type: String, required: true },
    party: { type: String, required: true },
    image: { type: String }, // URL or path to image
    position: { type: String, required: true }
});

const ElectionSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    electionCode: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    status: {
        type: String,
        enum: ['upcoming', 'active', 'completed'],
        default: 'upcoming'
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    parties: [{
        type: String
    }],
    positions: [{
        type: String
    }],
    candidates: [CandidateSchema]
}, { timestamps: true });

export default mongoose.model('Election', ElectionSchema);
