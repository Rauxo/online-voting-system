import User from '../models/User.js';
import bcrypt from 'bcrypt';

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        if (user) {
            res.json(user);
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update user password
// @route   PUT /api/users/change-password
// @access  Private
export const updatePassword = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (user) {
            const { oldPassword, newPassword } = req.body;
            
            if (await user.matchPassword(oldPassword)) {
                user.password = newPassword; // Will be hashed in pre-save hook
                await user.save();
                res.json({ message: 'Password updated successfully' });
            } else {
                res.status(400).json({ message: 'Invalid old password' });
            }
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
