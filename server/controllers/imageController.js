import { uploadBase64Image, deleteImage } from '../utils/imageUtils.js';
import Profile from '../models/Profile.js';

// Upload image endpoint
export const uploadImage = async (req, res) => {
    try {
        const userId = req.userId;
        
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No image file provided'
            });
        }

        // Convert buffer to base64
        const base64String = req.file.buffer.toString('base64');
        const dataUri = `data:${req.file.mimetype};base64,${base64String}`;

        // Upload to Cloudinary using our utility function
        const uploadResult = await uploadBase64Image(dataUri, userId);
        
        if (!uploadResult.success) {
            return res.status(400).json({
                success: false,
                message: 'Failed to upload image to Cloudinary',
                error: uploadResult.error
            });
        }

        // Update profile with new image
        const profile = await Profile.findOneAndUpdate(
            { user: userId },
            { 
                avatar: uploadResult.url,
                avatarPublicId: uploadResult.publicId
            },
            { new: true, upsert: true }
        );

        res.status(200).json({
            success: true,
            message: 'Image uploaded successfully',
            data: {
                imageUrl: uploadResult.url,
                publicId: uploadResult.publicId,
                profile: profile
            }
        });

    } catch (error) {
        console.error('Error uploading image:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Delete image endpoint
export const deleteProfileImage = async (req, res) => {
    try {
        const userId = req.userId;
        
        // Find profile and get public ID
        const profile = await Profile.findOne({ user: userId });
        
        if (!profile || !profile.avatarPublicId) {
            return res.status(404).json({
                success: false,
                message: 'No image found to delete'
            });
        }

        // Delete from Cloudinary
        const deleteResult = await deleteImage(profile.avatarPublicId);
        
        if (deleteResult.success) {
            // Update profile to remove image
            profile.avatar = '';
            profile.avatarPublicId = '';
            await profile.save();

            res.status(200).json({
                success: true,
                message: 'Image deleted successfully'
            });
        } else {
            res.status(400).json({
                success: false,
                message: 'Failed to delete image from storage',
                error: deleteResult.error
            });
        }

    } catch (error) {
        console.error('Error deleting image:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};
