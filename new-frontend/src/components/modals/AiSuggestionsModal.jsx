import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, LightbulbIcon } from "lucide-react";

export function AiSuggestionsModal({ isOpen, onClose, suggestions, isLoading }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px] dark:bg-gray-900 dark:border-gray-700 gap-0 md:gap-4">
        <DialogHeader>
          <DialogTitle className="flex items-center text-lg text-center justify-center md:text-xl">
            <Sparkles className="h-6 w-6 text-amber-500 mr-2" />
            <span>Finmate Advisor</span>
          </DialogTitle>
          <DialogDescription className="text-gray-600 dark:text-gray-400 text-center text-xs sm:text-sm">
            Smart suggestions based on your spending patterns and financial goals
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-amber-500 mb-6"></div>
              <p className="text-gray-600 dark:text-gray-400 text-center">
                Analyzing your financial data and generating personalized suggestions...
              </p>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/10 p-4 md:p-6 rounded-lg border border-amber-200 dark:border-amber-800/50 shadow-inner overflow-scroll ">
              <div className="flex flex-col gap-2 md:flex-row items-center justify-center ">
                <LightbulbIcon className="h-8 w-8 text-amber-500 md:mr-3 mt-1 flex-shrink-0" />
                <p className="text-gray-800 dark:text-gray-200 whitespace-pre-line text-sm md:text- base leading-relaxed">{suggestions}</p>
              </div>
            </div>
          )}
        </div>
        
        <DialogFooter className="gap-2">
          <Button onClick={onClose} className="w-full sm:w-auto bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white dark:from-finmate-primary/80 dark:to-finmate-secondary/80">
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
} 