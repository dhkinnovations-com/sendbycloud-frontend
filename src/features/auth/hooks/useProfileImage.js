import { useState } from 'react';
import {
    useDirectUploadProfileImageMutation,
    useGenerateProfileUploadUrlMutation,
    useUpdateProfilePictureMutation
} from '../api/auth';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

export const useProfileImage = () => {
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState(null);

    const [directUpload] = useDirectUploadProfileImageMutation();
    const [generateUploadUrl] = useGenerateProfileUploadUrlMutation();
    const [updateProfileInDb] = useUpdateProfilePictureMutation();

    const validateFile = (file) => {
        if (!file) throw new Error('No file selected');
        if (!ALLOWED_TYPES.includes(file.type)) {
            throw new Error('Invalid file type. Please upload an image (JPG, PNG, GIF, or WEBP).');
        }
        if (file.size > MAX_FILE_SIZE) {
            throw new Error('File is too large. Maximum size is 5MB.');
        }
        return true;
    };

    /**
     * Flow 1: Direct Multipart Upload
     * POST /api/user/upload-profile-image
     */
    const uploadProfileImage = async (file) => {
        setIsUploading(true);
        setError(null);
        try {
            validateFile(file);

            const formData = new FormData();
            formData.append('file', file);

            const response = await directUpload(formData).unwrap();

            // Response usually contains { status, msg, profilePicture, ... }
            return response;
        } catch (err) {
            const msg = err.data?.msg || err.message || 'Upload failed';
            setError(msg);
            throw new Error(msg);
        } finally {
            setIsUploading(false);
        }
    };

    /**
     * Flow 2: Presigned Upload
     * Step A: Generate URL (POST /api/user/generate-upload-image-url)
     * Step B: PUT to storage
     * Step C: Persist in DB (PATCH /api/user/profile-picture)
     */
    const uploadProfileImageViaPresign = async (file) => {
        setIsUploading(true);
        setError(null);
        try {
            validateFile(file);

            // Step A: Generate URL
            const { uploadUrl, publicUrl } = await generateUploadUrl({
                fileName: file.name,
                fileType: file.type
            }).unwrap();

            // Step B: PUT to storage
            const putResponse = await fetch(uploadUrl, {
                method: 'PUT',
                body: file,
                headers: {
                    'Content-Type': file.type
                }
            });

            if (!putResponse.ok) {
                throw new Error('Failed to upload image to storage');
            }

            // Step C: Persist in DB
            const dbResponse = await updateProfileInDb({ publicUrl }).unwrap();

            return dbResponse;
        } catch (err) {
            const msg = err.data?.msg || err.message || 'Presigned upload failed';
            setError(msg);
            throw new Error(msg);
        } finally {
            setIsUploading(false);
        }
    };

    return {
        uploadProfileImage,
        uploadProfileImageViaPresign,
        isUploading,
        error,
        setError
    };
};
