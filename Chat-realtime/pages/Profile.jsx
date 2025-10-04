import React, { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { getAuthConfig } from '../utils/authUtils'
import { profileRoute } from '../utils/APIRoutes'
import assets from '../assets/assets'
import { toast } from 'react-toastify'
import { countries as localCountries } from '../data/countries'

const Profile = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [countries, setCountries] = useState(localCountries);
  const [formData, setFormData] = useState({
    fullName: '',
    bio: '',
    birthDate: '',
    gender: '',
    country: '',
    phone: '',
    website: ''
  });
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Load user profile on component mount
  useEffect(() => {
    loadUserProfile();
  }, []);


  const loadUserProfile = async () => {
    try {
      const response = await fetch(profileRoute, getAuthConfig());
      const data = await response.json();
      if (data.success && data.data.profile) {
        const profile = data.data.profile;
        setFormData({
          fullName: profile.fullName || '',
          bio: profile.bio || '',
          birthDate: profile.birthDate ? profile.birthDate.split('T')[0] : '',
          gender: profile.gender || '',
          country: profile.country || '',
          phone: profile.phone || '',
          website: profile.website || ''
        });
        
        // Set avatar preview if exists
        if (profile.avatar) {
          setImagePreview(profile.avatar);
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['image/png', 'image/jpg', 'image/jpeg'];
      if (!validTypes.includes(file.type)) {
        toast.error('Please select a valid image file (PNG, JPG, JPEG)');
        return;
      }

      // Validate file size (max 2MB for better performance)
      const maxSize = 2 * 1024 * 1024; // 2MB
      if (file.size > maxSize) {
        toast.error('Image size must be less than 2MB. Please choose a smaller image.');
        return;
      }

      setSelectedImage(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    // Reset the file input
    const fileInput = document.getElementById('images');
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        // Compress the image before sending
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          // Set maximum dimensions
          const maxWidth = 800;
          const maxHeight = 800;
          
          let { width, height } = img;
          
          // Calculate new dimensions
          if (width > height) {
            if (width > maxWidth) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          
          // Draw and compress
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8); // 80% quality
          resolve(compressedDataUrl);
        };
        img.src = reader.result;
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let submitData = { ...formData };

      // If an image is selected, convert it to base64
      if (selectedImage) {
        const base64Image = await convertToBase64(selectedImage);
        submitData.avatar = base64Image;
      }

      console.log('Sending profile data:', submitData);
      const response = await fetch(profileRoute, {
        method: 'PUT',
        ...getAuthConfig(),
        body: JSON.stringify(submitData)
      });

      // Check if response is JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        toast.error('Server error: ' + response.status + ' ' + response.statusText);
        return;
      }

      const data = await response.json();
      console.log('Profile update response:', data);
      
      if (data.success) {
        toast.success('Profile updated successfully!');
        // Clear selected image after successful save
        setSelectedImage(null);
      } else {
        console.error('Profile update failed:', data);
        toast.error(data.message || 'Failed to update profile');
        if (data.errors) {
          data.errors.forEach(error => toast.error(error));
        }
      }
    } catch (error) {
      console.error('Profile update error:', error);
      if (error.message.includes('413')) {
        toast.error('Image too large. Please choose a smaller image.');
      } else if (error.message.includes('Unexpected token')) {
        toast.error('Server error. Please try again.');
      } else {
        toast.error('An error occurred while updating profile');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='bg-blue-300 flex justify-center items-center min-h-[100vh] gap-3 overflow-y-scroll p-4'>
      <div className='bg-white flex flex-col lg:flex-row items-center justify-center min-w-[800px] rounded-2xl p-10 gap-10'>
        <form onSubmit={handleSubmit} className='flex flex-col gap-4 p-10 w-full max-w-md'>
          <h3 className='text-2xl font-bold text-center mb-4'>Profile Details</h3>

          {/* Full Name */}
          <div className='flex flex-col gap-2'>
            <label className='text-gray-700 font-medium'>Full Name</label>
            <input
              className='border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleInputChange}
              placeholder='Enter your full name...'
              required
            />
          </div>

          {/* Bio */}
          <div className='flex flex-col gap-2'>
            <label className='text-gray-700 font-medium'>Bio</label>
            <textarea
              className='border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
              name="bio"
              value={formData.bio}
              onChange={handleInputChange}
              placeholder='Write your profile bio...'
              rows="3"
            />
          </div>

          {/* Birth Date */}
          <div className='flex flex-col gap-2'>
            <label className='text-gray-700 font-medium'>Birth Date</label>
            <input
              className='border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
              type="date"
              name="birthDate"
              value={formData.birthDate}
              onChange={handleInputChange}
            />
          </div>

          {/* Gender */}
          <div className='flex flex-col gap-2'>
            <label className='text-gray-700 font-medium'>Gender</label>
            <select
              className='border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
              name="gender"
              value={formData.gender}
              onChange={handleInputChange}
            >
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer-not-to-say">Prefer not to say</option>
            </select>
          </div>

          {/* Country */}
          <div className='flex flex-col gap-2'>
            <label className='text-gray-700 font-medium'>Country</label>
            <select
              className='border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
              name="country"
              value={formData.country}
              onChange={handleInputChange}
            >
              <option value="">Select Country</option>
              {countries.map((country, index) => (
                <option key={index} value={country}>{country}</option>
              ))}
            </select>
          </div>

          {/* Phone */}
          <div className='flex flex-col gap-2'>
            <label className='text-gray-700 font-medium'>Phone Number</label>
            <input
              className='border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              placeholder='Enter your phone number...'
            />
          </div>

          {/* Website */}
          <div className='flex flex-col gap-2'>
            <label className='text-gray-700 font-medium'>Website</label>
            <input
              className='border rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500'
              type="url"
              name="website"
              value={formData.website}
              onChange={handleInputChange}
              placeholder='https://your-website.com'
            />
          </div>

          <button
            className='bg-blue-500 text-white rounded-lg py-2 px-4 hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
            type='submit'
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Profile'}
          </button>
        </form>



        {/* Profile Preview */}
        <div className='flex flex-col items-center gap-4 p-6 bg-gray-50 rounded-lg'>
          <div className='flex flex-col items-center gap-4 m-3 pb-4'>
            <input 
              type="file" 
              id='images' 
              accept='.png, .jpg, .jpeg' 
              hidden 
              onChange={handleImageChange}
            />
            <div className='relative'>
              <img 
                className='border rounded-full min-w-[200px] h-[200px] object-cover cursor-pointer' 
                src={imagePreview || assets.avatar_icon} 
                alt="Profile"
                onClick={() => document.getElementById('images').click()}
              />
              {imagePreview && (
                <button
                  type="button"
                  onClick={removeImage}
                  className='absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600'
                >
                  ×
                </button>
              )}
            </div>
            <p className='text-gray-600 pb-4 cursor-pointer' onClick={() => document.getElementById('images').click()}>
              {imagePreview ? 'Change image' : 'Upload your image'}
            </p>
          </div>
          <div className='text-center'>
            <h4 className='text-xl font-semibold'>{formData.fullName || 'Your Name'}</h4>
            <p className='text-gray-600'>{formData.bio || 'Your bio will appear here'}</p>
            <div className='mt-2 text-sm text-gray-500'>
              {formData.country && <p>📍 {formData.country}</p>}
              {formData.phone && <p>📞 {formData.phone}</p>}
              {formData.website && <p>🌐 {formData.website}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile