import React, { useState } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { cn } from "@/lib/utils";
import { useAuthContext } from "@/contexts/AuthContext";
import { SubscriptionCard } from "@/components/subscription/SubscriptionCard";

const initialProfile = {
  name: "",
  image: null,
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
      <div className="mx-auto py-4 px-4 space-y-6 text-gray-900 dark:text-white">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Profile
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              Manage your personal information
            </p>
          </div>
        </div>
        {/* Profile Card */}
        <GlassCard className="w-full p-4 sm:p-6 md:p-8 rounded-xl shadow-lg flex flex-col items-center relative dark:bg-gray-900 dark:border dark:border-gray-700">
          {/* Edit Button */}
          {!editMode && (
            <Button
              variant="outline"
              size="sm"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 dark:border-gray-600 dark:text-white"
              onClick={handleEdit}
            >
              Edit
            </Button>
          )}
          {/* Avatar */}
          <div className="flex flex-col sm:flex-row gap-4 items-center w-full">
            <div className="flex flex-col items-center mb-4 sm:mb-6">
              <div
                className={cn(
                  "w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-finmate-primary/20 to-finmate-secondary/20 flex items-center justify-center border-2 border-finmate-primary/30 overflow-hidden shadow-md transition-all duration-200 dark:border-gray-700 dark:bg-gray-800"
                )}
              >
                {user?.image || user?.photoURL ? (
                  <img
                    src={user.image || user.photoURL}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-gray-400 dark:text-gray-500 text-4xl">+</span>
                )}
              </div>
            </div>
            {/* Name */}
            <div className="mb-2 text-center sm:text-left w-full">
              {editMode ? (
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white focus:outline-none focus:border-finmate-primary bg-transparent dark:bg-gray-800 px-2 py-1 mb-1 border-b border-gray-300 dark:border-gray-600 w-full text-center sm:text-left"
                />
              ) : (
                <div className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1 text-center sm:text-left">
                  {profile.name}
                </div>
              )}
            </div>
          </div>
          {/* Email (always read-only) */}
          <div className="w-full flex flex-col sm:flex-row sm:items-center gap-2 mb-4">
            <span className="font-medium text-gray-600 dark:text-gray-300 w-full sm:w-32 md:w-40">
              Email:
            </span>
            <span className="text-gray-800 dark:text-white break-all">{user?.email}</span>
          </div>
          {/* Save/Cancel Buttons */}
          {editMode && (
            <div className="flex flex-col sm:flex-row gap-3 mt-6 w-full justify-center sm:justify-end">
              <Button 
                type="button" 
                variant="outline" 
                className="dark:border-gray-600 dark:text-white w-full sm:w-auto" 
                onClick={handleCancel}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white w-full sm:w-auto"
                onClick={handleSave}
              >
                Save
              </Button>
            </div>
          )}
        </GlassCard>

        {/* Subscription Management */}
        <SubscriptionCard />
      </div>
    </ResponsiveLayout>
  );
};

export default Profile;
