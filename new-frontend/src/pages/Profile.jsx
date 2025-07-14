import React, { useState } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";
import { useAuthContext } from "@/contexts/AuthContext";

const initialProfile = {
  name: "",
  image: null,
  contact: "",
  bkash: "",
  account: "",
};

const Profile = () => {
  const { user } = useAuthContext();
  const [profile, setProfile] = useState({
    ...initialProfile,
    name: user?.name || "",
    email: user?.email || "",
  });
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({
    ...initialProfile,
    name: user?.name || "",
    email: user?.email || "",
  });
  const [preview, setPreview] = useState(null);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === "image" && files && files[0]) {
      setForm({ ...form, image: files[0] });
      setPreview(URL.createObjectURL(files[0]));
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleEdit = () => {
    setEditMode(true);
    setForm({ ...profile, email: user?.email || "" });
    setPreview(null);
  };

  const handleCancel = () => {
    setEditMode(false);
    setPreview(null);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setProfile({
      ...form,
      image: preview || form.image,
      email: user?.email || "",
    });
    setEditMode(false);
    setPreview(null);
    // TODO: Integrate with API to update profile
  };

  return (
    <ResponsiveLayout>
      <div className="mx-auto py-0 px-2 space-y-8 text-gray-900 dark:text-white">
        {/* Header (Dashboard style) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              Profile
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              Manage your personal information
            </p>
          </div>
        </div>
        {/* Profile Card */}
        <GlassCard className="w-full p-6 md:p-10 rounded-2xl shadow-xl flex flex-col items-center relative dark:bg-gray-900 dark:border dark:border-gray-700 hover:scale-[1.00]">
          {/* Edit Button */}
          {!editMode && (
            <Button
              variant="outline"
              size="sm"
              className="absolute top-4 right-4 dark:border-gray-600 dark:text-white"
              onClick={handleEdit}
            >
              Edit
            </Button>
          )}
          {/* Avatar */}
          <div className="flex gap-4 items-center">
            <div className="flex flex-col items-center mb-6">
              <label
                htmlFor="image-upload"
                className={cn(
                  "w-24 h-24 rounded-full bg-gradient-to-br from-finmate-primary/20 to-finmate-secondary/20 flex items-center justify-center border-2 border-finmate-primary/30 overflow-hidden shadow-md transition-all duration-200 dark:border-gray-700 dark:bg-gray-800",
                  editMode ? "cursor-pointer hover:scale-105" : "",
                )}
              >
                {editMode ? (
                  <>
                    {preview ? (
                      <img
                        src={preview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : profile.image ? (
                      <img
                        src={profile.image}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500 text-4xl">+</span>
                    )}
                    <input
                      id="image-upload"
                      type="file"
                      name="image"
                      accept="image/*"
                      onChange={handleChange}
                      className="hidden"
                    />
                  </>
                ) : profile.image ? (
                  <img
                    src={profile.image}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-gray-400 dark:text-gray-500 text-4xl">+</span>
                )}
              </label>
            </div>
            {/* Name */}
            <div className="mb-2">
              {editMode ? (
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white focus:outline-none focus:border-finmate-primary bg-transparent dark:bg-gray-800 px-2 py-1 mb-1 border-b border-gray-300 dark:border-gray-600"
                />
              ) : (
                <div className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1">
                  {profile.name}
                </div>
              )}
            </div>
          </div>
          {/* Email (always read-only) */}
          <div className="w-full flex flex-col md:flex-row md:items-center md:gap-2 mb-2">
            <span className="font-medium text-gray-600 dark:text-gray-300 w-40 md:w-48">
              Email:
            </span>
            <span className="text-gray-800 dark:text-white break-all">{user?.email}</span>
          </div>
          {/* Details */}
          <div className="w-full flex flex-col gap-3 mb-2">
            <div className="flex flex-col md:flex-row md:items-center md:gap-2">
              <span className="font-medium text-gray-600 dark:text-gray-300 w-40 md:w-48">
                Contact Number:
              </span>
              {editMode ? (
                <input
                  type="text"
                  name="contact"
                  value={form.contact}
                  onChange={handleChange}
                  className="flex-1 border rounded-lg px-3 py-2 focus:ring-2 focus:ring-finmate-primary focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                />
              ) : (
                <span className="text-gray-800 dark:text-white">{profile.contact}</span>
              )}
            </div>
            <div className="flex flex-col md:flex-row md:items-center md:gap-2">
              <span className="font-medium text-gray-600 dark:text-gray-300 w-40 md:w-48">
                bKash Number:
              </span>
              {editMode ? (
                <input
                  type="text"
                  name="bkash"
                  value={form.bkash}
                  onChange={handleChange}
                  className="flex-1 border rounded-lg px-3 py-2 focus:ring-2 focus:ring-finmate-primary focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                />
              ) : (
                <span className="text-gray-800 dark:text-white">{profile.bkash}</span>
              )}
            </div>
            <div className="flex flex-col md:flex-row md:items-center md:gap-2">
              <span className="font-medium text-gray-600 dark:text-gray-300 w-40 md:w-48">
                Account Details:
              </span>
              {editMode ? (
                <textarea
                  name="account"
                  value={form.account}
                  onChange={handleChange}
                  className="flex-1 border rounded-lg px-3 py-2 focus:ring-2 focus:ring-finmate-primary focus:outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
                  rows={2}
                />
              ) : (
                <span className="text-gray-800 dark:text-white">{profile.account}</span>
              )}
            </div>
          </div>
          {/* Save/Cancel Buttons */}
          {editMode && (
            <div className="flex gap-3 mt-4 w-full justify-end">
              <Button type="button" variant="outline" className="dark:border-gray-600 dark:text-white" onClick={handleCancel}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
                onClick={handleSave}
              >
                Save
              </Button>
            </div>
          )}
        </GlassCard>
      </div>
    </ResponsiveLayout>
  );
};

export default Profile;
