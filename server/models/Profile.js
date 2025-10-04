import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    fullName: {
        type: String,
        trim: true,
        maxlength: [100, 'Full name cannot exceed 100 characters']
    },
    bio: {
        type: String,
        trim: true,
        maxlength: [500, 'Bio cannot exceed 500 characters']
    },
    birthDate: {
        type: Date,
        validate: {
            validator: function(value) {
                if (!value) return true; // Allow empty
                const today = new Date();
                const age = today.getFullYear() - value.getFullYear();
                return age >= 13 && age <= 120; // Age between 13 and 120
            },
            message: 'Age must be between 13 and 120 years'
        }
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other', 'prefer-not-to-say', ''],
        default: ''
    },
    country: {
        type: String,
        trim: true,
        maxlength: [100, 'Country name cannot exceed 100 characters']
    },
    phone: {
        type: String,
        trim: true,
        match: [/^[\+]?[0-9][\d]{0,15}$/, 'Please enter a valid phone number']
    },
    website: {
        type: String,
        trim: true,
        match: [/^https?:\/\/.+/, 'Please enter a valid website URL starting with http:// or https://']
    },
    avatar: {
        type: String,
        default: ''
    },
    avatarPublicId: {
        type: String,
        default: ''
    },
    isPublic: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Index for faster queries
profileSchema.index({ user: 1 });

// Virtual for age calculation
profileSchema.virtual('age').get(function() {
    if (!this.birthDate) return null;
    const today = new Date();
    const age = today.getFullYear() - this.birthDate.getFullYear();
    const monthDiff = today.getMonth() - this.birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < this.birthDate.getDate())) {
        return age - 1;
    }
    return age;
});

// Ensure virtual fields are serialized
profileSchema.set('toJSON', { virtuals: true });

const Profile = mongoose.model('Profile', profileSchema);

export default Profile;
