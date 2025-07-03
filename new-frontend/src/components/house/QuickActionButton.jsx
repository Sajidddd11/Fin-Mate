import React from "react";
import { Button } from "@/components/ui/button";

const QuickActionButton = ({ 
  icon: Icon, 
  label, 
  onClick, 
  variant = "outline",
  className = "h-12"
}) => {
  return (
    <Button 
      variant={variant} 
      className={className} 
      onClick={onClick}
    >
      <Icon className="h-4 w-4 mr-2" />
      {label}
    </Button>
  );
};

export default QuickActionButton; 