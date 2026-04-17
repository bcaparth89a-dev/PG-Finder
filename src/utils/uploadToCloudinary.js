const CLOUDINARY_CLOUD_NAME = "dzwophihp";
const CLOUDINARY_UPLOAD_PRESET = "pg_finder";

/**
 * Upload a single image to Cloudinary with organization in specific folders
 * @param {File} imageFile - The image file to upload
 * @param {string} userType - "admin" | "owner" | "tenant"
 * @param {string} userEmail - User's email, used for folder naming
 * @param {string} photoType - "id-photo" | "pg-photo" | "payment-screenshot"
 * @param {number} photoIndex - Optional index for multiple PG photos
 * @returns {string|null} - Returns the secure URL on success, else null
 */
export const uploadImageToCloudinary = async (
  imageFile,
  userType,
  userEmail,
  photoType,
  photoIndex = null
) => {
  if (!imageFile) return null;
  const formData = new FormData();
  formData.append("file", imageFile);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  // Organize folder path
  const sanitizedEmail = userEmail.replace(/[@.]/g, "_");
  let folderPath = `pg-finder/${userType}/${sanitizedEmail}`;
  if (photoType === "pg-photo") folderPath += "/pg-photos";
  if (photoType === "payment-screenshot") folderPath += "/payment-screenshot";
  if (photoType === "id-photo") folderPath += "/id-photo";

  formData.append("folder", folderPath);

  // Public ID filtering
  if (photoType === "id-photo") {
    formData.append("public_id", "id-photo");
  } else if (photoType === "pg-photo" && photoIndex !== null) {
    formData.append("public_id", `pg-photo-${photoIndex + 1}`);
  } else if (photoType === "payment-screenshot") {
    formData.append("public_id", "payment-screenshot");
  }

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );
    const data = await response.json();

    if (data.error) {
      console.error("Cloudinary error:", data.error);
      return null;
    }

    return data.secure_url || null;
  } catch (err) {
    console.error("Upload error:", err);
    return null;
  }
};

/**
 * Upload multiple images (PG images), returns array of URLs
 * @param {File[]} imageFiles - Array of image files
 * @param {string} userType
 * @param {string} userEmail
 * @param {string} photoType - "pg-photo"
 * @returns {Promise<string[]>} - Array of successfully uploaded URLs
 */
export const uploadMultipleImagesToCloudinary = async (
  imageFiles,
  userType,
  userEmail,
  photoType
) => {
  if (!imageFiles || imageFiles.length === 0)
    return [];

  const uploadPromises = imageFiles.map((file, index) =>
    uploadImageToCloudinary(file, userType, userEmail, photoType, index)
  );

  const results = await Promise.all(uploadPromises);
  // Filter out nulls (failed uploads)
  return results.filter((url) => url != null);
};
