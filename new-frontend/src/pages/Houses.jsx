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
  DollarSign,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Calendar,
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
import { useHouses, useHouseExpenses } from "@/hooks/useApi";
import { formatCurrency } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Houses = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
  });
  const [errors, setErrors] = useState({});

  // Use the houses hook
  const { houses, isLoading, createHouse, refetch } = useHouses();

  // Calculate global overview from all houses
  const calculateGlobalOverview = () => {
    let totalGroupExpenses = 0;
    let youHaveToGive = 0;
    let youWillReceive = 0;
    let alreadySettled = 0;

    houses.forEach(house => {
      // This would need to be calculated from house expense data
      // For now, using placeholder values
      totalGroupExpenses += 12000; // Placeholder
      youHaveToGive += 3400; // Placeholder
      youWillReceive += 2000; // Placeholder
      alreadySettled += 9000; // Placeholder
    });

    return {
      totalGroupExpenses,
      youHaveToGive,
      youWillReceive,
      alreadySettled
    };
  };

  const globalOverview = calculateGlobalOverview();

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

  const handleViewHouse = (houseId) => {
    navigate(`/houses/${houseId}`);
  };

  return (
    <ResponsiveLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                House Overview
              </h1>
              <p className="text-gray-600 mt-1">
                Manage shared expenses with your roommates
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isLoading}
              >
                {isLoading ? (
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
                Create New House
              </Button>
            </div>
          </div>
        </div>

        {/* Global Overview Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassCard variant="premium" className="text-center">
            <DollarSign className="h-8 w-8 text-finmate-primary mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">Total Group Expenses</h3>
            <p className="text-2xl font-bold text-gray-900">
              {formatCurrency(globalOverview.totalGroupExpenses)}
            </p>
          </GlassCard>
          
          <GlassCard variant="premium" className="text-center">
            <TrendingDown className="h-8 w-8 text-red-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">You Have to Give</h3>
            <p className="text-2xl font-bold text-red-600">
              {formatCurrency(globalOverview.youHaveToGive)}
            </p>
          </GlassCard>
          
          <GlassCard variant="premium" className="text-center">
            <TrendingUp className="h-8 w-8 text-green-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">You Will Receive</h3>
            <p className="text-2xl font-bold text-green-600">
              {formatCurrency(globalOverview.youWillReceive)}
            </p>
          </GlassCard>
          
          <GlassCard variant="premium" className="text-center">
            <CheckCircle className="h-8 w-8 text-blue-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2">Already Settled</h3>
            <p className="text-2xl font-bold text-blue-600">
              {formatCurrency(globalOverview.alreadySettled)}
            </p>
          </GlassCard>
        </div>

        {/* Search Bar */}
        <GlassCard variant="premium">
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
          {isLoading ? (
            <GlassCard className="col-span-full flex items-center justify-center p-12">
              <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
            </GlassCard>
          ) : filteredHouses.length === 0 ? (
            <GlassCard className="col-span-full p-12 text-center">
              <Home className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Houses Found
              </h3>
              <p className="text-gray-500 mb-6">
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
              <GlassCard
                key={house.id}
                className="hover:shadow-lg transition-shadow max-w-full"
              >
                <div className="flex justify-between items-start">
                  <div className="max-w-[80%]">
                    <h3 className="text-lg font-semibold text-gray-800 break-words">
                      {house.name}
                    </h3>
                    {house.address && (
                      <p className="text-sm text-gray-500 mt-1 break-words">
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
                      <DropdownMenuItem
                        onClick={() => handleViewHouse(house.id)}
                      >
                        View Details
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* House Summary */}
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Spent:</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(6500)} {/* Placeholder - would come from API */}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Members:</span>
                    <span className="font-semibold text-gray-900">
                      {house.members?.length || 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Last Activity:</span>
                    <span className="text-sm text-gray-500">
                      {new Date().toLocaleDateString()} {/* Placeholder */}
                    </span>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="flex justify-between items-center">
                  <div className="space-x-2">
                    <Badge variant="outline">House</Badge>
                    {house.is_active ? (
                      <Badge className="bg-green-100 text-green-800 border-green-200">
                        Active
                      </Badge>
                    ) : (
                      <Badge className="bg-gray-100 text-gray-800 border-gray-200">
                        Inactive
                      </Badge>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleViewHouse(house.id)}
                    className="text-finmate-primary hover:text-finmate-secondary"
                  >
                    View
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </GlassCard>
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
                  <p className="text-sm text-red-500">{errors.name}</p>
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
      </div>
    </ResponsiveLayout>
  );
};

export default Houses; 