import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useTransactions, useAccounts } from "@/hooks/useApi";
import { Camera, Receipt, Upload, X } from "lucide-react";
import { isNative, takePicture, vibrate } from "@/services/capacitor-service";

export const ScanReceiptButton = ({ onTransactionCreated }) => {
  const { toast } = useToast();
  const { createTransaction, scanReceipt, isScanningReceipt, scanReceiptReset } = useTransactions();
  const { accounts, isLoading: accountsLoading } = useAccounts();
  
  // State variables
  const [isOpen, setIsOpen] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    category: "",
    type: "expense",
    from_account_id: "",
    to_account_id: "",
    date: new Date().toISOString().split("T")[0],
    notes: "",
  });
  
  // Refs
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  
  // Common transaction categories
  const categories = [
    // Expense categories
    { type: 'expense', value: 'food', label: 'Food & Dining' },
    { type: 'expense', value: 'shopping', label: 'Shopping' },
    { type: 'expense', value: 'housing', label: 'Housing' },
    { type: 'expense', value: 'transportation', label: 'Transportation' },
    { type: 'expense', value: 'utilities', label: 'Utilities' },
    { type: 'expense', value: 'entertainment', label: 'Entertainment' },
    { type: 'expense', value: 'healthcare', label: 'Healthcare' },
    { type: 'expense', value: 'education', label: 'Education' },
    { type: 'expense', value: 'personal', label: 'Personal' },
    { type: 'expense', value: 'other_expense', label: 'Other Expense' },
  ];
  
  // Filter categories based on selected transaction type
  const filteredCategories = categories.filter(
    category => category.type === formData.type
  );
  
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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
      notes: "",
    });
    setCapturedImage(null);
    setIsCapturing(false);
    setShowConfirmation(false);
    scanReceiptReset?.();
    stopCamera();
  };
  
  const handleCloseModal = () => {
    resetForm();
    setIsOpen(false);
  };
  
  // Camera functions
  const startCamera = async () => {
    // If running on native platform, use Capacitor camera
    if (isNative()) {
      try {
        setIsCapturing(true);
        const imageDataUrl = await takePicture();
        
        if (imageDataUrl) {
          // Compress image before setting
          const compressedImage = await compressImage(imageDataUrl);
          setCapturedImage(compressedImage);
          
          // Extract base64 data
          const base64String = compressedImage.split(',')[1];
          processImage(base64String);
          
          // Provide haptic feedback
          vibrate('light');
        }
        
        setIsCapturing(false);
      } catch (error) {
        console.error('Error using Capacitor camera:', error);
        toast({
          title: "Camera Error",
          description: "Failed to access camera. Please check your permissions and try again.",
          variant: "destructive",
        });
        setIsCapturing(false);
      }
      return;
    }
    
    // Web implementation for camera
    try {
      setIsCapturing(true);
      
      // Check if mediaDevices is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Browser does not support camera access. Try using a modern browser like Chrome, Firefox, or Edge.');
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      let errorMessage = "Could not access camera. ";
      
      // Provide more specific error messages based on the error
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage += "Camera permission was denied. Please check your browser settings and allow camera access.";
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage += "No camera device was found on your device.";
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage += "Camera is already in use by another application.";
      } else if (error.name === 'OverconstrainedError') {
        errorMessage += "Camera doesn't meet the requested constraints.";
      } else if (error.name === 'SecurityError') {
        errorMessage += "Camera access is blocked due to security restrictions. Try using HTTPS.";
      } else {
        errorMessage += error.message || "Please check your browser permissions and try again.";
      }
      
      toast({
        title: "Camera Error",
        description: errorMessage,
        variant: "destructive",
      });
      setIsCapturing(false);
    }
  };
  
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCapturing(false);
  };
  
  // Add image compression function
  const compressImage = (imageDataUrl, maxSizeMB = 1) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        // Calculate max dimensions to maintain aspect ratio
        let { width, height } = img;
        const MAX_WIDTH = 1200;
        const MAX_HEIGHT = 1200;
        
        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }
        
        if (height > MAX_HEIGHT) {
          width = Math.round((width * MAX_HEIGHT) / height);
          height = MAX_HEIGHT;
        }
        
        // Create canvas and draw resized image
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Get compressed data URL
        const quality = 0.7; // Adjust quality (0.7 = 70% quality)
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        
        // Check if the image is still too large
        const sizeInMB = (compressedDataUrl.length * 0.75) / (1024 * 1024);
        if (sizeInMB > maxSizeMB) {
          // Try again with lower quality
          resolve(compressImage(compressedDataUrl, maxSizeMB));
        } else {
          resolve(compressedDataUrl);
        }
      };
      img.src = imageDataUrl;
    });
  };
  
  // Update captureImage function
  const captureImage = async () => {
    // If on native platform, this shouldn't be called
    if (isNative()) return;
    
    if (!videoRef.current) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    
    const imageDataUrl = canvas.toDataURL('image/jpeg');
    
    try {
      // Compress image before setting
      const compressedImage = await compressImage(imageDataUrl);
      setCapturedImage(compressedImage);
      
      // Extract base64 data
      const base64String = compressedImage.split(',')[1];
      processImage(base64String);
      
      stopCamera();
    } catch (error) {
      console.error('Error compressing image:', error);
      toast({
        title: "Image Processing Error",
        description: "Failed to process the captured image. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  // Update handleFileUpload function
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Check file size
    const MAX_SIZE_MB = 5;
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > MAX_SIZE_MB) {
      toast({
        title: "File Too Large",
        description: `Image size (${fileSizeMB.toFixed(2)}MB) exceeds the maximum allowed size of ${MAX_SIZE_MB}MB. Please select a smaller image or use the camera option.`,
        variant: "destructive",
      });
      return;
    }
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        // Compress image before setting
        const compressedImage = await compressImage(event.target.result);
        setCapturedImage(compressedImage);
        
        // Extract base64 data
        const base64String = compressedImage.split(',')[1];
        processImage(base64String);
      } catch (error) {
        console.error('Error compressing image:', error);
        toast({
          title: "Image Processing Error",
          description: "Failed to process the uploaded image. Please try a different image.",
          variant: "destructive",
        });
      }
    };
    reader.readAsDataURL(file);
  };
  
  const processImage = (base64String) => {
    scanReceipt(base64String, {
      onSuccess: (data) => {
        if (data?.transaction) {
          // Update form with the extracted data
          setFormData({
            description: data.transaction.description || '',
            amount: data.transaction.amount?.toString() || '',
            category: data.transaction.category || '',
            type: data.transaction.type || 'expense',
            from_account_id: data.transaction.from_account_id || '',
            to_account_id: data.transaction.to_account_id || '',
            date: data.transaction.date || new Date().toISOString().split('T')[0],
            notes: '',
          });
          
          // Show confirmation dialog
          setShowConfirmation(true);
        } else {
          toast({
            title: "Processing Error",
            description: "Could not extract transaction data from the image. Please try a clearer image of a receipt.",
            variant: "destructive",
          });
        }
      },
      onError: (error) => {
        console.error('Receipt scanning error:', error);
        let errorMessage = "Failed to process the receipt.";
        
        if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        if (error.response?.data?.details) {
          errorMessage += " " + error.response.data.details;
        } else if (error.response?.data?.suggestion) {
          errorMessage += " " + error.response.data.suggestion;
        }
        
        toast({
          title: "Scan Failed",
          description: errorMessage,
          variant: "destructive",
        });
      }
    });
  };
  
  const handleConfirmTransaction = () => {
    // Prepare data for API
    const transactionData = {
      type: formData.type,
      amount: parseFloat(formData.amount),
      description: formData.description || '',
      category: formData.category || '',
      date: formData.date,
      from_account_id: formData.from_account_id || null,
      to_account_id: formData.to_account_id || null,
    };

    createTransaction(transactionData, {
      onSuccess: () => {
        onTransactionCreated?.();
        resetForm();
        setShowConfirmation(false);
        setIsOpen(false);
      }
    });
  };

  return (
    <>
      <Button 
        variant="outline" 
        className="flex items-center gap-2"
        onClick={() => setIsOpen(true)}
      >
        <Receipt size={16} />
        Scan Receipt
      </Button>
      
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Scan Receipt</DialogTitle>
          </DialogHeader>
          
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
                      <p className="text-gray-400 text-center text-xs mt-2">
                        Note: You'll need to grant camera permission when prompted
                      </p>
                    </div>
                  )}
                </div>
                
                <div className="flex flex-col items-center gap-2">
                  {!isCapturing && !capturedImage ? (
                    <>
                      <Button onClick={startCamera} className="flex items-center gap-2">
                        <Camera size={16} />
                        Start Camera
                      </Button>
                      <p className="text-xs text-gray-500 text-center mt-1">
                        If you have issues with camera access, try using the Upload tab instead
                      </p>
                    </>
                  ) : isCapturing ? (
                    <div className="flex gap-2">
                      <Button onClick={captureImage} className="flex items-center gap-2">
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
                      <Upload size={48} className="mx-auto text-gray-400 mb-2" />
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
                onClick={handleCloseModal}
              >
                Cancel
              </Button>
              <Button 
                disabled={!capturedImage || isScanningReceipt} 
                onClick={() => {
                  if (capturedImage) {
                    const base64String = capturedImage.split(',')[1];
                    processImage(base64String);
                  }
                }}
              >
                {isScanningReceipt ? "Processing..." : "Process Receipt"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Transaction</AlertDialogTitle>
            <AlertDialogDescription>
              We've extracted the following transaction details from your receipt.
              Please review and edit if necessary.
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
              <Input
                id="confirm-date"
                type="date"
                value={formData.date}
                onChange={(e) => handleChange("date", e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              {(formData.type === "expense" || formData.type === "transfer") && (
                <div className="space-y-2">
                  <Label htmlFor="confirm-fromAccount">From Account</Label>
                  <Select
                    value={formData.from_account_id}
                    onValueChange={(value) => handleChange("from_account_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts && accounts.map((account) => (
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
                    onValueChange={(value) => handleChange("to_account_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts && accounts.map((account) => (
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
            
            <div className="space-y-2">
              <Label htmlFor="confirm-description">Description</Label>
              <Input
                id="confirm-description"
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
              />
            </div>
          </div>
          
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Edit More
            </Button>
            <Button onClick={handleConfirmTransaction}>
              Confirm Transaction
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}; 