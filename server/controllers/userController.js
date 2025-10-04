import User from '../models/User.js';
import Profile from '../models/Profile.js';

// Get all users (for chat list)
export const getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 20, search = '', onlineOnly = false } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Build query
        let query = {};
        
        // Exclude current user from results
        query._id = { $ne: req.userId };
        
        // Search functionality
        if (search) {
            query.$and = [
                { _id: { $ne: req.userId } }, // Ensure current user is excluded
                {
                    $or: [
                        { username: { $regex: search, $options: 'i' } },
                        { email: { $regex: search, $options: 'i' } }
                    ]
                }
            ];
        }

        // Online status filter
        if (onlineOnly === 'true') {
            query.isOnline = true;
        }

        // Get users with pagination
        const users = await User.find(query)
            .select('-password') // Exclude password
            .sort({ isOnline: -1, username: 1 }) // Online users first, then alphabetically
            .skip(skip)
            .limit(parseInt(limit));


        // Get total count for pagination
        const totalUsers = await User.countDocuments(query);

        // Get profiles for users (optional, for additional info)
        const userIds = users.map(user => user._id);
        const profiles = await Profile.find({ user: { $in: userIds } })
            .select('user fullName bio avatar country');

        // Combine user data with profile data
        const usersWithProfiles = users.map(user => {
            const profile = profiles.find(p => p.user.toString() === user._id.toString());
            return {
                _id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar,
                isOnline: user.isOnline,
                lastSeen: user.lastSeen,
                profile: profile ? {
                    fullName: profile.fullName,
                    bio: profile.bio,
                    avatar: profile.avatar,
                    country: profile.country
                } : null
            };
        });

        res.status(200).json({
            success: true,
            data: {
                users: usersWithProfiles,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(totalUsers / parseInt(limit)),
                    totalUsers,
                    hasNext: (parseInt(page) * parseInt(limit)) < totalUsers,
                    hasPrev: parseInt(page) > 1
                }
            }
        });

    } catch (error) {
        console.error('Error getting users:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get user by ID
export const getUserById = async (req, res) => {
    try {
        const { userId } = req.params;

        const user = await User.findById(userId).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get user's profile
        const profile = await Profile.findOne({ user: userId })
            .select('fullName bio avatar country phone website');

        res.status(200).json({
            success: true,
            data: {
                user: {
                    _id: user._id,
                    username: user.username,
                    email: user.email,
                    avatar: user.avatar,
                    isOnline: user.isOnline,
                    lastSeen: user.lastSeen,
                    profile: profile
                }
            }
        });

    } catch (error) {
        console.error('Error getting user:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Update user online status
export const updateOnlineStatus = async (req, res) => {
    try {
        const userId = req.userId;
        const { isOnline } = req.body;

        const user = await User.findByIdAndUpdate(
            userId,
            { 
                isOnline: isOnline,
                lastSeen: isOnline ? null : new Date()
            },
            { new: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Online status updated',
            data: {
                user: {
                    _id: user._id,
                    username: user.username,
                    isOnline: user.isOnline,
                    lastSeen: user.lastSeen
                }
            }
        });

    } catch (error) {
        console.error('Error updating online status:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Search users
export const searchUsers = async (req, res) => {
    try {
        const { q, limit = 10 } = req.query;

        if (!q || q.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: 'Search query must be at least 2 characters'
            });
        }

        const users = await User.find({
            _id: { $ne: req.userId }, // Exclude current user
            $or: [
                { username: { $regex: q, $options: 'i' } },
                { email: { $regex: q, $options: 'i' } }
            ]
        })
        .select('-password')
        .sort({ isOnline: -1, username: 1 })
        .limit(parseInt(limit));

        // Get profiles for users to include fullName and other profile info
        const userIds = users.map(user => user._id);
        const profiles = await Profile.find({ user: { $in: userIds } })
            .select('user fullName bio avatar country');

        // Combine user data with profile data (same as getAllUsers)
        const usersWithProfiles = users.map(user => {
            const profile = profiles.find(p => p.user.toString() === user._id.toString());
            return {
                _id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar,
                isOnline: user.isOnline,
                lastSeen: user.lastSeen,
                profile: profile ? {
                    fullName: profile.fullName,
                    bio: profile.bio,
                    avatar: profile.avatar,
                    country: profile.country
                } : null
            };
        });

        res.status(200).json({
            success: true,
            data: {
                users: usersWithProfiles
            }
        });

    } catch (error) {
        console.error('Error searching users:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};
