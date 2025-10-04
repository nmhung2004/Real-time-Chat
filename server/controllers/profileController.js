import Profile from '../models/Profile.js';
import User from '../models/User.js';
import { uploadBase64Image, deleteImage } from '../utils/imageUtils.js';

// Get user profile
export const getProfile = async (req, res) => {
    try {
        const userId = req.userId;

        // Find or create profile
        let profile = await Profile.findOne({ user: userId }).populate('user', 'username email avatar isOnline');
        
        if (!profile) {
            // Create default profile if doesn't exist
            profile = new Profile({
                user: userId,
                fullName: '',
                bio: '',
                birthDate: null,
                gender: '',
                country: '',
                phone: '',
                website: '',
                avatar: '',
                isPublic: true
            });
            await profile.save();
        }

        res.status(200).json({
            success: true,
            data: {
                profile: {
                    fullName: profile.fullName,
                    bio: profile.bio,
                    birthDate: profile.birthDate,
                    gender: profile.gender,
                    country: profile.country,
                    phone: profile.phone,
                    website: profile.website,
                    avatar: profile.avatar,
                    isPublic: profile.isPublic,
                    age: profile.age
                },
                user: {
                    id: profile.user._id,
                    username: profile.user.username,
                    email: profile.user.email,
                    avatar: profile.user.avatar,
                    isOnline: profile.user.isOnline
                }
            }
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Update user profile
export const updateProfile = async (req, res) => {
    try {
        const userId = req.userId;
        const { fullName, bio, birthDate, gender, country, phone, website, avatar, isPublic } = req.body;
        
        // Handle image upload if avatar is provided
        let avatarUrl = '';
        let avatarPublicId = '';
        
        if (avatar && avatar.startsWith('data:image/')) {
            // Delete old image if exists
            const existingProfile = await Profile.findOne({ user: userId });
            if (existingProfile && existingProfile.avatarPublicId) {
                await deleteImage(existingProfile.avatarPublicId);
            }
            
            // Upload new image
            const uploadResult = await uploadBase64Image(avatar, userId);
            if (uploadResult.success) {
                avatarUrl = uploadResult.url;
                avatarPublicId = uploadResult.publicId;
            } else {
                return res.status(400).json({
                    success: false,
                    message: 'Failed to upload image',
                    error: uploadResult.error
                });
            }
        }

        // Validation
        if (fullName && fullName.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Full name cannot exceed 100 characters'
            });
        }

        if (bio && bio.length > 500) {
            return res.status(400).json({
                success: false,
                message: 'Bio cannot exceed 500 characters'
            });
        }

        if (birthDate) {
            const birth = new Date(birthDate);
            const today = new Date();
            const age = today.getFullYear() - birth.getFullYear();
            if (age < 13 || age > 120) {
                return res.status(400).json({
                    success: false,
                    message: 'Age must be between 13 and 120 years'
                });
            }
        }

        // Find existing profile or create new one
        let profile = await Profile.findOne({ user: userId });
        
        if (!profile) {
            profile = new Profile({ user: userId });
        }

        // Update profile fields
        if (fullName !== undefined) profile.fullName = fullName;
        if (bio !== undefined) profile.bio = bio;
        if (birthDate !== undefined) profile.birthDate = birthDate ? new Date(birthDate) : null;
        if (gender !== undefined) profile.gender = gender;
        if (country !== undefined) profile.country = country;
        if (phone !== undefined) profile.phone = phone;
        if (website !== undefined) profile.website = website;
        if (avatarUrl) {
            profile.avatar = avatarUrl;
            profile.avatarPublicId = avatarPublicId;
        } else if (avatar !== undefined) {
            profile.avatar = avatar;
        }
        if (isPublic !== undefined) profile.isPublic = isPublic;

        await profile.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: {
                profile: {
                    fullName: profile.fullName,
                    bio: profile.bio,
                    birthDate: profile.birthDate,
                    gender: profile.gender,
                    country: profile.country,
                    phone: profile.phone,
                    website: profile.website,
                    avatar: profile.avatar,
                    isPublic: profile.isPublic,
                    age: profile.age
                }
            }
        });

    } catch (error) {
        console.error('Update profile error:', error);
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const validationErrors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: validationErrors
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Delete user profile
export const deleteProfile = async (req, res) => {
    try {
        const userId = req.userId;

        const profile = await Profile.findOneAndDelete({ user: userId });
        
        if (!profile) {
            return res.status(404).json({
                success: false,
                message: 'Profile not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Profile deleted successfully'
        });

    } catch (error) {
        console.error('Delete profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get public profiles (for discovery)
export const getPublicProfiles = async (req, res) => {
    try {
        const { page = 1, limit = 10, country, gender } = req.query;
        const skip = (page - 1) * limit;

        // Build filter
        const filter = { isPublic: true };
        if (country) filter.country = new RegExp(country, 'i');
        if (gender) filter.gender = gender;

        const profiles = await Profile.find(filter)
            .populate('user', 'username email avatar isOnline')
            .select('fullName bio country gender avatar isPublic')
            .skip(skip)
            .limit(parseInt(limit))
            .sort({ createdAt: -1 });

        const total = await Profile.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: {
                profiles,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / limit),
                    totalProfiles: total,
                    hasNext: page * limit < total,
                    hasPrev: page > 1
                }
            }
        });

    } catch (error) {
        console.error('Get public profiles error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};
