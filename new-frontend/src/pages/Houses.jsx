import React, { useState, useEffect } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import {
  Plus,
  Search,
  RefreshCw,
  Home,
  Users,
  ArrowRight,
  MoreVertical,
  PencilIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "react-router-dom";
import { useHouses } from "@/hooks/useApi";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card } from "@/components/ui/card";

const Houses = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedHouse, setSelectedHouse] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
  });
  const [errors, setErrors] = useState({});

  // Use the houses hook
  const { houses, isLoading, isRefetching, createHouse, updateHouse, refetch } = useHouses();

  // Filter houses based on search term
  const filteredHouses = houses.filter((house) => {
    if (!searchTerm) return true;
    return (
      house.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (house.address &&
        house.address.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  });

  const resetForm = () => {
    setFormData({
      name: "",
      address: "",
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = "House name is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateHouse = () => {
    if (!validateForm()) return;

    createHouse(formData, {
      onSuccess: () => {
        setIsCreateDialogOpen(false);
        resetForm();
        toast({
          title: "House Created! 🏠",
          description: "Your house has been successfully created.",
        });
        refetch();
      },
    });
  };

  // Populate form when editing
  useEffect(() => {
    if (selectedHouse) {
      setFormData({
        name: selectedHouse.name || "",
        address: selectedHouse.address || "",
      });
      setErrors({});
    }
  }, [selectedHouse]);

  const handleEditHouse = () => {
    if (!validateForm() || !selectedHouse) return;
    updateHouse({ id: selectedHouse.id, data: formData }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        setSelectedHouse(null);
        resetForm();
        toast({
          title: "House Updated! 🏠",
          description: "Your house has been successfully updated.",
        });
        refetch();
      },
    });
  };

  const handleViewHouse = (houseId) => {
    navigate(`/houses/${houseId}`);
  };

  return (
    <ResponsiveLayout >
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">
              Bachelor Houses
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage shared expenses with your roommates
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isRefetching}
            >
              {isRefetching ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Refresh
            </Button>
            <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create House
            </Button>
          </div>
        </div>

        {/* Search Bar */}
        <GlassCard variant="premium" className="shadow-none hover:shadow-none hover:scale-[1.00] border border-gray-400 dark:border-gray-800 hover:border-blue-300 dark:hover:border-sky-800 transition-all">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search houses by name or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </GlassCard>

        {/* Houses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 w-full">
          {isLoading || isRefetching ? (
            <GlassCard className="col-span-full flex items-center justify-center p-12">
              <RefreshCw className="h-8 w-8 animate-spin text-gray-400 dark:text-gray-500" />
            </GlassCard>
          ) : filteredHouses.length === 0 ? (
            <GlassCard className="col-span-full p-12 ">
              <Home className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-100 mb-2">
                No Houses Found
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                Create a new house to start managing expenses with your roommates
              </p>
              <Button
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create House
              </Button>
            </GlassCard>
          ) : (
            filteredHouses.map((house) => (
              <Card
                key={house.id}
                className="p-5 space-y-4 dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 dark:border-gray-700 hover:shadow-md dark:shadow-blue-900 shadow-none hover:scale-[1.00] max-w-full cursor-pointer bg-white/60 dark:bg-gray-900/10 backdrop-blur-md"
                onClick={() => handleViewHouse(house.id)}
              >
                <div className="flex justify-between items-start">
                  <div className="max-w-[80%]">
                    <div className="flex items-center">
                      <Home className="h-5 w-5 mr-2 text-gray-600 dark:text-gray-400" />
                      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 break-words">
                        {house.name}
                      </h3>
                    </div>
                    {house.address && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 break-words">
                        {house.address}
                      </p>
                    )}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {house.is_admin ? (
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation(); // Prevent triggering parent onClick
                            setSelectedHouse(house);
                            setIsEditDialogOpen(true);
                          }}
                        >
                          <PencilIcon className="h-4 w-4 mr-2" />
                          Edit House
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            // TODO: Implement leave house logic
                            alert('Leave House clicked!');
                          }}
                          className="bg-red-500 text-white hover:bg-red-600 focus:bg-red-600 cursor-pointer"
                        >
                          <ArrowRight className="h-4 w-4 mr-2" />
                          Leave House
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Member count */}
                <div className="flex items-center mt-4 text-sm text-gray-600 dark:text-gray-400">
                  <Users className="h-4 w-4 mr-2" />
                  <span>
                    {house.members?.length || 0} Member{house.members?.length !== 1 ? "s" : ""}
                  </span>
                </div>

                <Separator className="my-4" />

                <div className="flex justify-between items-center">
                  <div className="space-x-2">
                    <Badge variant="outline">House</Badge>
                    {house.is_active ? (
                      <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-200 dark:border-green-700">
                        Active
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700">
                        Inactive
                      </Badge>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleViewHouse(house.id)}
                    className="text-finmate-primary hover:text-finmate-secondary dark:text-finmate-primary dark:hover:text-finmate-secondary"
                  >
                    Details
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Create House Dialog */}
        <Dialog
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New House</DialogTitle>
              <DialogDescription>
                Create a new house to manage expenses with your roommates
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">House Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter house name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-sm text-red-500 dark:text-red-400">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address (Optional)</Label>
                <Input
                  id="address"
                  placeholder="Enter house address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateHouse}
                disabled={isLoading}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Create House
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit House Dialog */}
        <Dialog
          open={isEditDialogOpen}
          onOpenChange={(open) => {
            setIsEditDialogOpen(open);
            if (!open) {
              setSelectedHouse(null);
              resetForm();
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit House</DialogTitle>
              <DialogDescription>
                Update your house information
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">House Name *</Label>
                <Input
                  id="edit-name"
                  placeholder="Enter house name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-sm text-red-500 dark:text-red-400">{errors.name}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-address">Address (Optional)</Label>
                <Input
                  id="edit-address"
                  placeholder="Enter house address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditDialogOpen(false);
                  setSelectedHouse(null);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleEditHouse}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ResponsiveLayout>
  );
};

export default Houses; 