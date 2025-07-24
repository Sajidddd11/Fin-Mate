import React, { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useTransactions, useAccounts } from "@/hooks/useApi";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { Camera, Receipt, Upload, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScanReceiptButton } from "@/components/transactions/ScanReceiptButton";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";

// Common transaction categories
const categories = [
  // Income categories
  { type: "income", value: "salary", label: "Salary" },
  { type: "income", value: "freelance", label: "Freelance" },
  { type: "income", value: "investment", label: "Investment" },
  { type: "income", value: "gift", label: "Gift" },
  { type: "income", value: "other_income", label: "Other Income" },

  // Expense categories
  { type: "expense", value: "all", label: "All Categories" },
  { type: "expense", value: "food", label: "Food & Dining" },
  { type: "expense", value: "shopping", label: "Shopping" },
  { type: "expense", value: "housing", label: "Housing" },
  { type: "expense", value: "transportation", label: "Transportation" },
  { type: "expense", value: "utilities", label: "Utilities" },
  { type: "expense", value: "entertainment", label: "Entertainment" },
  { type: "expense", value: "healthcare", label: "Healthcare" },
  { type: "expense", value: "education", label: "Education" },
  { type: "expense", value: "personal", label: "Personal" },
  { type: "expense", value: "other_expense", label: "Other Expense" },

  // Transfer category
  { type: "transfer", value: "transfer", label: "Transfer" },
];

export const AddTransactionModal = ({ isOpen, onClose }) => {
  const { toast } = useToast();
  const {
    createTransaction,
    isCreating,
    scanReceipt,
    isScanningReceipt,
    scanReceiptData,
    scanReceiptReset,
  } = useTransactions();
  const { accounts, isLoading: accountsLoading } = useAccounts();
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    category: "",
    type: "expense",
    from_account_id: "",
    to_account_id: "",
    date: new Date().toISOString().split("T")[0],
<<<<<<< HEAD
    time: new Date().toTimeString().slice(0, 5), // HH:MM
=======
    time: new Date().toTimeString().slice(0,5), // HH:MM
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
    notes: "",
  });

  // Scan-related state
  const [scanMode, setScanMode] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.amount) {
      toast({
        title: "Error",
        description: "Please enter an amount",
        variant: "destructive",
      });
      return;
    }

    // Check account selection based on transaction type
    if (formData.type === "expense" && !formData.from_account_id) {
      toast({
        title: "Error",
        description: "Please select the source account for this expense",
        variant: "destructive",
      });
      return;
    }

    if (formData.type === "income" && !formData.to_account_id) {
      toast({
        title: "Error",
        description: "Please select the destination account for this income",
        variant: "destructive",
      });
      return;
    }

    if (
      formData.type === "transfer" &&
      (!formData.from_account_id || !formData.to_account_id)
    ) {
      toast({
        title: "Error",
        description:
          "Please select both source and destination accounts for this transfer",
        variant: "destructive",
      });
      return;
    }

    if (!formData.category) {
      toast({
        title: "Error",
        description: "Please select a category",
        variant: "destructive",
      });
      return;
    }

    // Prepare data for API - match the format expected by the backend
    const transactionData = {
      type: formData.type,
      amount: parseFloat(formData.amount),
      description: formData.description || "",
      category: formData.category || "",
      date: formData.date,
      from_account_id: formData.from_account_id || null,
      to_account_id: formData.to_account_id || null,
<<<<<<< HEAD
      created_at: new Date(
        `${formData.date}T${formData.time}:00`,
      ).toISOString(),
=======
      created_at: new Date(`${formData.date}T${formData.time}:00`).toISOString(),
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
    };

    createTransaction(transactionData);

    // Reset form and close modal
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setFormData({
      description: "",
      amount: "",
      category: "",
      type: "expense",
      from_account_id: "",
      to_account_id: "",
      date: new Date().toISOString().split("T")[0],
<<<<<<< HEAD
      time: new Date().toTimeString().slice(0, 5),
=======
      time: new Date().toTimeString().slice(0,5),
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
      notes: "",
    });
    setCapturedImage(null);
    setScanMode(false);
    setShowConfirmation(false);
    scanReceiptReset();
    stopCamera();
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Filter categories based on selected transaction type
  const filteredCategories = categories.filter(
    (category) =>
      category.type === formData.type ||
      (category.type === "transfer" && formData.type === "transfer"),
  );

  // Scan-related functions
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64String = event.target.result.split(",")[1];
      setCapturedImage(event.target.result);
      processImage(base64String);
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    try {
      setIsCapturing(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error("Error accessing camera:", error);
      toast({
        title: "Camera Error",
        description: "Could not access camera. Please check permissions.",
        variant: "destructive",
      });
      setIsCapturing(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCapturing(false);
  };

  const captureImage = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

    const imageDataUrl = canvas.toDataURL("image/jpeg");
    setCapturedImage(imageDataUrl);

    // Extract base64 data
    const base64String = imageDataUrl.split(",")[1];
    processImage(base64String);

    stopCamera();
  };

  const processImage = (base64String) => {
    scanReceipt(base64String, {
      onSuccess: (data) => {
        if (data.transaction) {
          // Update form with the extracted data
          setFormData({
<<<<<<< HEAD
            description: data.transaction.description || "",
            amount: data.transaction.amount?.toString() || "",
            category: data.transaction.category || "",
            type: data.transaction.type || "expense",
            from_account_id: data.transaction.from_account_id || "",
            to_account_id: data.transaction.to_account_id || "",
            date:
              data.transaction.date || new Date().toISOString().split("T")[0],
            time:
              data.transaction.time || new Date().toTimeString().slice(0, 5),
            notes: "",
=======
            description: data.transaction.description || '',
            amount: data.transaction.amount?.toString() || '',
            category: data.transaction.category || '',
            type: data.transaction.type || 'expense',
            from_account_id: data.transaction.from_account_id || '',
            to_account_id: data.transaction.to_account_id || '',
            date: data.transaction.date || new Date().toISOString().split('T')[0],
            time: data.transaction.time || new Date().toTimeString().slice(0,5),
            notes: '',
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
          });

          // Show confirmation dialog
          setShowConfirmation(true);
        } else {
          toast({
            title: "Processing Error",
            description: "Could not extract transaction data from the image.",
            variant: "destructive",
          });
        }
      },
    });
  };

  const handleCloseModal = () => {
    resetForm();
    onClose();
  };

  const handleConfirmScan = () => {
    setShowConfirmation(false);
    setScanMode(false);
  };

  const handleCancelScan = () => {
    setShowConfirmation(false);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleCloseModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Transaction</DialogTitle>
          </DialogHeader>

          {!scanMode ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => {
                      handleChange("type", value);
                      // Reset account fields based on new type
                      if (value === "income") {
                        handleChange("from_account_id", "");
                      } else if (value === "expense") {
                        handleChange("to_account_id", "");
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="transfer">Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amount">Amount *</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => handleChange("amount", e.target.value)}
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>

<<<<<<< HEAD
              <div className="grid grid-cols-2 gap-4 items-center">
                <div className="space-y-1">
                  <Label htmlFor="date">Date</Label>
                  <div className="relative flex items-center">
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => handleChange("date", e.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-transparent pl-3 pr-2 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      style={{
                        direction: "ltr",
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => handleChange("category", value)}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredCategories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>{" "}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(formData.type === "expense" ||
                  formData.type === "transfer") && (
=======
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <div className="flex gap-2">
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleChange("date", e.target.value)}
                  />
                  <Input
                    id="time"
                    type="time"
                    value={formData.time}
                    onChange={(e) => handleChange("time", e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(formData.type === "expense" || formData.type === "transfer") && (
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
                  <div className="space-y-2">
                    <Label htmlFor="fromAccount">
                      From Account {formData.type === "expense" ? "*" : ""}
                    </Label>
                    <Select
                      value={formData.from_account_id}
                      onValueChange={(value) =>
                        handleChange("from_account_id", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts &&
                          accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name} ({account.type})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
<<<<<<< HEAD
                {(formData.type === "income" ||
                  formData.type === "transfer") && (
                  <div className="space-y-2">
                    <Label htmlFor="toAccount">
                      To Account {formData.type !== "expense" ? "*" : ""}
                    </Label>
=======
                {(formData.type === "income" || formData.type === "transfer") && (
                  <div className="space-y-2">
                    <Label htmlFor="toAccount">To Account {formData.type !== "expense" ? "*" : ""}</Label>
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
                    <Select
                      value={formData.to_account_id}
                      onValueChange={(value) =>
                        handleChange("to_account_id", value)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select account" />
                      </SelectTrigger>
                      <SelectContent>
                        {accounts &&
                          accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name} ({account.type})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
<<<<<<< HEAD
=======
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => handleChange("category", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredCategories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Transaction description"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => handleChange("notes", e.target.value)}
                  placeholder="Additional notes"
                />
              </div>

              <DialogFooter className="flex justify-between">
                <ScanReceiptButton onTransactionCreated={onClose} />
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? "Adding..." : "Add Transaction"}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <div className="space-y-4">
              <Tabs defaultValue="camera" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="camera">Camera</TabsTrigger>
                  <TabsTrigger value="upload">Upload</TabsTrigger>
                </TabsList>

                <TabsContent value="camera" className="space-y-4">
                  <div className="relative bg-black rounded-md overflow-hidden aspect-video">
                    {isCapturing ? (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : capturedImage ? (
                      <div className="relative">
                        <img
                          src={capturedImage}
                          alt="Captured receipt"
                          className="w-full h-full object-cover"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute top-2 right-2 bg-white/80 hover:bg-white"
                          onClick={() => {
                            setCapturedImage(null);
                            setIsCapturing(false);
                          }}
                        >
                          <X size={16} />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full p-6">
                        <Camera size={48} className="text-gray-400 mb-2" />
                        <p className="text-gray-400 text-center text-sm">
                          Click the button below to activate your camera
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-center">
                    {!isCapturing && !capturedImage ? (
                      <Button
                        onClick={startCamera}
                        className="flex items-center gap-2"
                      >
                        <Camera size={16} />
                        Start Camera
                      </Button>
                    ) : isCapturing ? (
                      <div className="flex gap-2">
                        <Button
                          onClick={captureImage}
                          className="flex items-center gap-2"
                        >
                          <Camera size={16} />
                          Capture
                        </Button>
                        <Button variant="outline" onClick={stopCamera}>
                          Cancel
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </TabsContent>

                <TabsContent value="upload" className="space-y-4">
                  <div
                    className="border-2 border-dashed border-gray-300 rounded-md p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {capturedImage ? (
                      <div className="relative">
                        <img
                          src={capturedImage}
                          alt="Uploaded receipt"
                          className="max-h-[200px] mx-auto object-contain"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute top-2 right-2 bg-white/80 hover:bg-white"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCapturedImage(null);
                          }}
                        >
                          <X size={16} />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Upload
                          size={48}
                          className="mx-auto text-gray-400 mb-2"
                        />
                        <p className="text-sm text-gray-500">
                          Click to upload a receipt image or drag and drop
                        </p>
                      </>
                    )}
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileUpload}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <DialogFooter className="flex justify-between">
                <Button
                  variant="outline"
                  onClick={() => {
                    setScanMode(false);
                    stopCamera();
                    setCapturedImage(null);
                  }}
                >
                  Back to Form
                </Button>
                <Button
                  disabled={!capturedImage || isScanningReceipt}
                  onClick={() => {
                    if (capturedImage) {
                      const base64String = capturedImage.split(",")[1];
                      processImage(base64String);
                    }
                  }}
                >
                  {isScanningReceipt ? "Processing..." : "Process Receipt"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Transaction</AlertDialogTitle>
            <AlertDialogDescription>
              We've extracted the following transaction details from your
              receipt. Please review and edit if necessary.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="py-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="confirm-type">Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => handleChange("type", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Expense</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="transfer">Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-amount">Amount</Label>
                <Input
                  id="confirm-amount"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => handleChange("amount", e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-date">Date</Label>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Select date"
                  value={formData.date ? new Date(formData.date) : null}
                  onChange={(date) => {
                    if (date) {
                      const yyyyMMdd = date.toISOString().split("T")[0];
                      handleChange("date", yyyyMMdd);
                    } else {
                      handleChange("date", "");
                    }
                  }}
                  slotProps={{
                    textField: {
                      size: "small",
                      variant: "outlined",
                      sx: { minWidth: 120, background: "white" },
                    },
                  }}
                  maxDate={new Date()}
                />
              </LocalizationProvider>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {(formData.type === "expense" ||
                formData.type === "transfer") && (
                <div className="space-y-2">
                  <Label htmlFor="confirm-fromAccount">From Account</Label>
                  <Select
                    value={formData.from_account_id}
                    onValueChange={(value) =>
                      handleChange("from_account_id", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts &&
                        accounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name} ({account.type})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {(formData.type === "income" || formData.type === "transfer") && (
                <div className="space-y-2">
                  <Label htmlFor="confirm-toAccount">To Account</Label>
                  <Select
                    value={formData.to_account_id}
                    onValueChange={(value) =>
                      handleChange("to_account_id", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts &&
                        accounts.map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            {account.name} ({account.type})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => handleChange("category", value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {filteredCategories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
<<<<<<< HEAD

            <div className="space-y-2">
=======
          
          <div className="space-y-2">
>>>>>>> 346005bc03929397451fb9348527f3410aa09e0d
              <Label htmlFor="confirm-description">Description</Label>
              <Input
                id="confirm-description"
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
              />
            </div>
          </div>

          <AlertDialogFooter>
            <Button variant="outline" onClick={handleCancelScan}>
              Edit More
            </Button>
            <Button onClick={handleConfirmScan}>Confirm</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
