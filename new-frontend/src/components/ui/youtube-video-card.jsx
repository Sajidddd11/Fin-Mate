import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Play, X } from "lucide-react";

export const YouTubeVideoCard = ({ 
  videoId, 
  title, 
  description, 
  duration = "2:45", 
  category = "Tutorial",
  subCategory = "iOS Setup",
  className = "",
  showModal = true,
  imageUrl = null
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const videoUrl = `https://www.youtube.com/embed/${videoId}`;
  
  // Use custom image URL if provided, otherwise fall back to YouTube thumbnail
  const thumbnailUrl = `https://i.ibb.co/KpRgDB8T/Screenshot-2025-08-03-122821.png`;

  const handleCardClick = () => {
    if (showModal) {
      setIsModalOpen(true);
    } else {
      // Open in new tab if modal is disabled
      const tutorialUrl = `https://www.youtube.com/shorts/${videoId}`;
      window.open(tutorialUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <>
      {/* YouTube Video Card */}
      <div 
        onClick={handleCardClick}
        className={`cursor-pointer group transition-all duration-300 hover:scale-[1.00] active:scale-[0.98] ${className}`}
      >
        <div className="shadow-none rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-gray-900 text-amber-800 dark:text-amber-200 p-0 overflow-hidden">
          <div className="flex flex-col lg:flex-row w-full">
            {/* Thumbnail Section - Left/Top */}
            <div className="w-full lg:w-1/3 h-48 lg:h-auto relative bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
              {/* YouTube-style play button overlay */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors duration-300 z-10">
                <div className="bg-white text-red-600 rounded-full p-4 sm:p-6 shadow-lg transform group-hover:scale-110 transition-transform duration-300">
                  <Play className="h-8 w-8 sm:h-10 sm:w-10 ml-1" fill="currentColor" />
                </div>
              </div>
              
              {/* Video thumbnail image */}
              <img
                src={thumbnailUrl}
                alt="Video thumbnail"
                className="w-full h-full object-cover"
                loading="lazy"
                onError={(e) => {
                  // Fallback to gradient if image fails to load
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
              
              {/* Fallback gradient background */}
              <div className="w-full h-full bg-gradient-to-br from-red-400 to-red-500 flex items-center justify-center absolute inset-0" style={{ display: 'none' }}>
                <div className="text-white text-center">
                  <Play className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-medium">Tutorial Video</p>
                </div>
              </div>
            </div>
            
            {/* Description Section - Right/Bottom */}
            <div className="w-full lg:w-2/3 p-6 flex flex-col justify-center">
              <div className="space-y-3">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {title}
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                  {description}
                </p>
                
                
                
                {/* Action hint */}
                <div className="flex items-center space-x-2 text-sm text-red-600 dark:text-red-400 font-medium">
                  <Play className="h-4 w-4" />
                  <span>Click to watch tutorial</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* YouTube Modal */}
      {showModal && (
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-4xl w-[95vw] h-[80vh] p-0 bg-black">
            <DialogHeader className="absolute top-2 right-2 z-10">
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-full bg-black/50 text-white p-2 hover:bg-black/70 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </DialogHeader>
            
            <div className="relative w-full h-full">
              <iframe
                src={videoUrl}
                title="YouTube video player"
                className="w-full h-full rounded-lg"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}; 