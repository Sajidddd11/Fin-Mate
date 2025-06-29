// Add these routes to your existing routes/auth.js file

// Get current user profile
router.get("/user-profile", auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: user, error } = await supabase
      .from("users")
      .select("id, email, name, created_at")
      .eq("id", userId)
      .single();

    if (error || !user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.name?.split(" ")[0] || "",
      lastName: user.name?.split(" ").slice(1).join(" ") || "",
      name: user.name,
      createdAt: user.created_at,
    });
  } catch (error) {
    console.error("Get user profile error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Update user profile
router.put("/user-profile", auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, email } = req.body;

    if (!name && !email) {
      return res.status(400).json({ message: "Name or email is required" });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;
    updateData.updated_at = new Date().toISOString();

    const { data: user, error } = await supabase
      .from("users")
      .update(updateData)
      .eq("id", userId)
      .select("id, email, name, created_at")
      .single();

    if (error) throw error;

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.name?.split(" ")[0] || "",
      lastName: user.name?.split(" ").slice(1).join(" ") || "",
      name: user.name,
      createdAt: user.created_at,
    });
  } catch (error) {
    console.error("Update user profile error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});
