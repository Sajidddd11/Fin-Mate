import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  DollarSign,
  Shield,
  BarChart3,
  Target,
  ChevronRight,
  CheckCircle,
  ArrowRight,
  Smartphone,
  CreditCard,
  PieChart,
  MessageSquare,
  Brain,
  Palette,
  Code,
  Sparkles,
  Plus,
  Home,
  Download,
  X,
  Menu,
  Rocket,
  AirVent,
  ServerCog,
  MonitorSmartphone,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { useAuthContext } from "@/contexts/AuthContext";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Features", href: "#features" },
  { label: "FinmateAi", href: "#finmateai" },
  { label: "Benefits", href: "#benefits" },
  { label: "About US", href: "#aboutus" },
];

const Landing = () => {
  const { user, isAuthenticated } = useAuthContext();
  const [isDownloadDialogOpen, setIsDownloadDialogOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Key features from codebase
  const features = [
    {
      icon: BarChart3,
      title: "Smart Analytics",
      description:
        "AI-powered insights into your spending patterns and habits.",
    },
    {
      icon: RefreshCw,
      title: "Auto Bank Sync",
      description: "Securely connect your bank accounts for automatic transaction import.",
    },
    {
      icon: Target,
      title: "Goal Tracking",
      description: "Set, track, and achieve your financial goals visually.",
    },
    {
      icon: Smartphone,
      title: "Multi-Platform",
      description: "Access your finances anywhere with responsive design.",
    },
    {
      icon: CreditCard,
      title: "Smart Tracking",
      description: "Automatically categorize and track all your transactions.",
    },
    {
      icon: PieChart,
      title: "Visual Insights",
      description: "Beautiful charts and analytics for better understanding.",
    },
  ];

  // Benefits
  const benefits = [
    "Track expenses across multiple accounts",
    "Set custom budgets and alerts",
    "Visualize spending with interactive charts",
    "Export data for tax preparation",
    "Get personalized financial insights",
    "Secure cloud sync across devices",
  ];

  // Team
  const teamMembers = [
    {
      name: "Sajid Shahriar Islam",
      role: "Full Stack",
      description:
        "Specialized backend developer with expertise in AI integration and scalable system design.",
      icon: ServerCog,
      color: "from-purple-500 to-pink-500",
    },
    {
      name: "Arman Hossain",
      role: "Frontend+QA",
      description:
        "Frontend developer with expertise in UI refinement, API integration, and comprehensive feature testing.",
      icon: MonitorSmartphone,
      color: "from-blue-500 to-cyan-500",
    },
    {
      name: "Md Saleh Sadiq Tanim",
      role: "Backend",
      description:
        "Developed an AI-based chatbot and managed backend development operations with a focus on robust, scalable solutions.",
      icon: ServerCog,
      color: "from-green-500 to-emerald-500",
    },
    {
      name: "Md. Omur Faruque Talukder",
      role: "Frontend",
      description:
        "Specializing in mobile-first design and UX. Built the main skeleton of the frontend and contributed to a user friendly, scalable user interface.",
      icon: MonitorSmartphone,
      color: "from-orange-500 to-red-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 via-blue-50 to-blue-200 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      {/* Top Navigation Bar */}
      <nav className="w-full px-3 md:px-8 py-3 md:py-4 flex items-center justify-between bg-transparent relative z-30">
        <div className="flex gap-2 items-center">
          <div className="h-7 w-7 md:h-10 md:w-10 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-lg flex items-center justify-center mr-1 md:mr-2">
            <DollarSign className="h-4 w-4 md:h-6 md:w-6 text-white" />
          </div>
          <div className="flex items-center">
            <span className="font-bold text-xl text-gray-900 dark:text-gray-100">
              Fin‑Mate
            </span>
            
          </div>
        </div>

        {/* Center Menu - Desktop Only */}
        <div className="hidden md:flex items-center justify-center absolute left-1/2 transform -translate-x-1/2 space-x-6 z-10">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-gray-700 dark:text-gray-200 hover:text-finmate-primary transition-colors font-medium"
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Right Side Items */}
        <div className="flex items-center space-x-1 sm:space-x-3 md:space-x-4">
          {/* <button
            onClick={() => setIsDownloadDialogOpen(true)}
            className="hidden md:flex items-center space-x-1 text-finmate-primary hover:text-finmate-primary/80 transition-colors font-medium text-sm"
            aria-label="Download App"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Download App</span>
          </button> */}
          {isAuthenticated ? (
            <>
              <span className="text-gray-700 dark:text-gray-200 font-semibold hidden md:inline-block text-sm">
                Welcome {user?.name?.split(" ")[0] || "User"}
              </span>
              <Button
                asChild
                className="bg-finmate-primary hover:bg-finmate-primary/90 text-sm h-6 md:h-9 px-4 py-4"
              >
                <Link to="/dashboard">Dashboard</Link>
              </Button>
              <ThemeToggle className="p-0.5 md:p-1" />
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden p-0.5"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <Menu className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                asChild
                className="hidden md:inline-block text-sm py-1 h-8"
              >
                <Link to="/auth">Login</Link>
              </Button>
              <Button
                asChild
                className="bg-finmate-primary hover:bg-finmate-primary/90 text-xs md:text-sm py-0.5 h-6 md:h-9 px-1.5 md:px-3"
              >
                <Link to="/register">Signup</Link>
              </Button>
              <ThemeToggle className="p-0.5 md:p-1" />
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden p-0.5"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <Menu className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-gray-900/95 backdrop-blur-sm animate-in fade-in slide-in-from-top duration-300">
          <div className="flex justify-between items-center p-3 border-b border-gray-800">
            <div className="flex items-center space-x-2">
              <div className="h-7 w-7 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-lg flex items-center justify-center">
                <DollarSign className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-2xl text-gray-100">Fin‑Mate</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="p-1 text-gray-200 hover:text-white"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="p-4 flex flex-col space-y-3">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-gray-200 hover:text-white transition-colors font-medium py-3 border-b border-gray-800 flex justify-between items-center"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.label}
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </a>
            ))}

            <a
              href="#"
              className="text-finmate-primary hover:text-finmate-primary/80 transition-colors font-medium py-3 border-b border-gray-800 flex justify-between items-center"
              onClick={(e) => {
                e.preventDefault();
                setIsDownloadDialogOpen(true);
                setIsMobileMenuOpen(false);
              }}
            >
              <div className="flex items-center space-x-2">
                <Download className="h-4 w-4" />
                <span>Download App</span>
              </div>
              <ChevronRight className="h-4 w-4 text-gray-400" />
            </a>

            {!isAuthenticated && (
              <div className="flex flex-col space-y-3 pt-3">
                <Button
                  asChild
                  variant="outline"
                  className="w-full border-gray-700 text-gray-200"
                >
                  <Link to="/auth" onClick={() => setIsMobileMenuOpen(false)}>
                    Login
                  </Link>
                </Button>
                <Button
                  asChild
                  className="w-full bg-finmate-primary hover:bg-finmate-primary/90"
                >
                  <Link to="/auth" onClick={() => setIsMobileMenuOpen(false)}>
                    Signup
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* App Download Dialog */}
      <Dialog
        open={isDownloadDialogOpen}
        onOpenChange={setIsDownloadDialogOpen}
      >
        <DialogContent className="sm:max-w-md max-w-[95vw] p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              Download Fin-Mate App
            </DialogTitle>
            <DialogDescription className="text-gray-600 dark:text-gray-400 mt-2">
              Get the beta version of our Android app and manage your finances
              on the go.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col space-y-4 py-4">
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-md p-3 text-sm text-amber-800 dark:text-amber-300">
              <p className="font-medium mb-1">Beta Version Notice</p>
              <p>
                This is a beta version of the Fin-Mate app. It may contain bugs
                and is still under active development. A more stable version
                will be available soon.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Features in this beta:</p>
              <ul className="text-sm space-y-1 grid grid-cols-1 sm:grid-cols-2 gap-1">
                <li className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-500 flex-shrink-0" />
                  <span>Auto update bank synced transactions</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-500 flex-shrink-0" />
                  <span>Share screenshot to make transaction</span>
                </li>
                <li className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-green-500 flex-shrink-0" />
                  <span>Pocket Friendly Ui</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                className="w-full bg-finmate-primary hover:bg-finmate-primary/90"
                onClick={() =>
                  window.open(
                    "https://woaceodfbdvklulceycf.supabase.co/storage/v1/object/public/app/Finmate%20Beta%201.0.7.apk",
                    "_blank",
                  )
                }
              >
                <Download className="h-4 w-4 mr-2" />
                Download APK (10.2 MB)
              </Button>

              <Button
                variant="outline"
                className="w-full"
                onClick={() =>
                  navigator.clipboard &&
                  navigator.clipboard.writeText(
                    "https://woaceodfbdvklulceycf.supabase.co/storage/v1/object/public/app/Finmate%20Beta%201.0.7.apk",
                  )
                }
              >
                Copy Download Link
              </Button>
            </div>

            <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
              <p className="font-medium">Installation Instructions:</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Download the APK file</li>
                <li>
                  Enable "Install from Unknown Sources" in your device settings
                </li>
                <li>Open the downloaded file to install</li>
                <li>Follow the on-screen instructions</li>
              </ol>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Hero Section */}
      <section className="pt-4 md:pt-8 pb-16 md:pb-32 px-4 md:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-10 md:gap-0">
          {/* Left: Headline, subheadline, buttons */}
          <div className="w-full md:w-1/2 flex flex-col items-start justify-center text-left">
            <h1 className="text-3xl md:text-6xl font-extrabold text-gray-900 dark:text-gray-100 mb-6 leading-tight">
              Manage Intelligently,
              <br />
              Live Freely
            </h1>
            <p className="text-sm md:text-base text-gray-450 dark:text-gray-300 mb-8 max-w-xl leading-relaxed">
              Your all-in-one solution to smarter money management. Track
              spending, set goals, and make informed financial decisions with
              clarity and ease.
            </p>
            <div className="flex gap-4 w-full h-full items-center">
            <Button
                size="lg"
                asChild
                onClick={(e) => {
                  e.preventDefault();
                  setIsDownloadDialogOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="bg-finmate-primary h-full hover:bg-finmate-primary/90 text-white px-5 py-3 text-lg shadow-lg"
              >
                <Link
                 
                  class="w-auto bg-finmate-primary hover:bg-finmate-primary/90  text-white rounded-lg inline-flex items-center justify-start px-4 py-2.5 "
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    x="0px"
                    y="0px"
                    viewBox="0 0 50 50"
                    
                    style={{
                      width: '30px',
                      height: '30px',
                      minWidth: '30px',
                      minHeight: '20px'
                    }}
                  >
                    <path
                      d="M 16.28125 0.03125 C 16.152344 0.0546875 16.019531 0.078125 15.90625 0.15625 C 15.449219 0.464844 15.347656 1.105469 15.65625 1.5625 L 17.8125 4.78125 C 14.480469 6.546875 11.996094 9.480469 11.1875 13 L 38.8125 13 C 38.003906 9.480469 35.519531 6.546875 32.1875 4.78125 L 34.34375 1.5625 C 34.652344 1.105469 34.550781 0.464844 34.09375 0.15625 C 33.632813 -0.152344 32.996094 -0.0195313 32.6875 0.4375 L 30.3125 3.9375 C 28.664063 3.335938 26.875 3 25 3 C 23.125 3 21.335938 3.335938 19.6875 3.9375 L 17.3125 0.4375 C 17.082031 0.09375 16.664063 -0.0429688 16.28125 0.03125 Z M 19.5 8 C 20.328125 8 21 8.671875 21 9.5 C 21 10.332031 20.328125 11 19.5 11 C 18.667969 11 18 10.332031 18 9.5 C 18 8.671875 18.667969 8 19.5 8 Z M 30.5 8 C 31.332031 8 32 8.671875 32 9.5 C 32 10.332031 31.332031 11 30.5 11 C 29.671875 11 29 10.332031 29 9.5 C 29 8.671875 29.671875 8 30.5 8 Z M 8 15 C 6.34375 15 5 16.34375 5 18 L 5 32 C 5 33.65625 6.34375 35 8 35 C 8.351563 35 8.6875 34.925781 9 34.8125 L 9 15.1875 C 8.6875 15.074219 8.351563 15 8 15 Z M 11 15 L 11 37 C 11 38.652344 12.347656 40 14 40 L 36 40 C 37.652344 40 39 38.652344 39 37 L 39 15 Z M 42 15 C 41.648438 15 41.3125 15.074219 41 15.1875 L 41 34.8125 C 41.3125 34.921875 41.648438 35 42 35 C 43.65625 35 45 33.65625 45 32 L 45 18 C 45 16.34375 43.65625 15 42 15 Z M 15 42 L 15 46 C 15 48.207031 16.792969 50 19 50 C 21.207031 50 23 48.207031 23 46 L 23 42 Z M 27 42 L 27 46 C 27 48.207031 28.792969 50 31 50 C 33.207031 50 35 48.207031 35 46 L 35 42 Z"
                      className="transition-colors duration-300"
                      style={{
                        fill: "var(--svg-download-icon-color, #FFFFFF)",
                      }}
                    />
                  </svg>
                  <style>
                    {`
                      @media (prefers-color-scheme: dark) {
                        :root {
                          --svg-download-icon-color: #FFFFFF;
                        }
                      }
                      @media (prefers-color-scheme: light) {
                        :root {
                          --svg-download-icon-color: #FFFFFF;
                        }
                      }
                    `}
                  </style>
                  <div class="text-left">
                    <div class="mb-1 text-xs">Download our</div>
                    <div class="-mt-1 font-sans text-base font-semibold">
                      App Now
                    </div>
                  </div>
                </Link>
              </Button>
              <Button
                size="lg"
                asChild
                className="bg-finmate-primary h-full hover:bg-finmate-primary/90 text-white px-6 py-3 text-lg shadow-lg"
              >
                <Link
                  to="/dashboard"
                  className="w-auto rounded-lg inline-flex items-center justify-start px-4 py-3 
                    bg-gradient-to-br from-white via-gray-100 to-gray-200 
                    dark:from-gray-800 dark:via-gray-900 dark:to-gray-700 
                    text-gray-900 dark:text-white transition-colors duration-300"
                >
                  {/* Use Lucide's Rocket icon for "Get Started" */}
                  <Rocket
                    style={{ width: "25px", height: "30px" }}
                    className="transition-colors duration-300 mr-1 text-gray-950 dark:text-white"
                  />
                  
                  <div class="text-left text-gray-800 dark:text-white">
                    <div class="mb-1 text-xs font-bold">Get</div>
                    <div class="-mt-1 font-sans text-base font-semibold">
                      Started
                    </div>
                  </div>
                </Link>
              </Button>
            </div>
          </div>
          {/* Right: Phone mockup */}
          <div className="w-full md:w-1/2 flex items-center justify-center mb-10 md:mb-0">
            <div
              className={`
                relative w-[320px] h-[640px] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border-4 border-gray-200 dark:border-gray-800
                flex flex-col items-center justify-end overflow-hidden
                transition-all duration-400
                hover:shadow-lg hover:scale-100
                hover:rotate-0
                group
                will-change-transform
                cursor-pointer
                hover:z-20
              `}
              style={{
                transform:
                  "perspective(1200px) rotateY(-18deg) rotateX(8deg) scale(1.04)",
                transition:
                  "transform 0.5s cubic-bezier(.4,2,.3,1), box-shadow 0.5s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform =
                  "perspective(1200px) rotateY(0deg) rotateX(0deg) scale(1)";
                e.currentTarget.style.boxShadow =
                  "0 8px 32px 0 rgba(31, 38, 135, 0.25)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform =
                  "perspective(1200px) rotateY(-18deg) rotateX(8deg) scale(1.04)";
                e.currentTarget.style.boxShadow = "";
              }}
            >
              {/* Status Bar */}
              <div className="absolute top-0 left-0 w-full flex items-center justify-between px-4 h-7 z-20">
                <span className="text-xs font-semibold text-gray-900 dark:text-white">
                  9:41
                </span>
                <div className="flex items-center gap-1 text-gray-400 dark:text-gray-300 text-xs">
                  <span>📶</span>
                  <span>📡</span>
                  <span>🔋</span>
                </div>
              </div>
              {/* Notch */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-gray-300 dark:bg-gray-700 rounded-b-2xl z-10" />
              {/* Mock dashboard UI */}
              <div className="w-full h-full flex flex-col justify-between p-4 pt-10 pb-20">
                {/* Monthly Expenses Card */}
                <div className="bg-white dark:bg-[#181c2a] rounded-xl p-4 mb-3 shadow border border-gray-200 dark:border-gray-800 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-blue-600 dark:text-blue-300 font-medium flex items-center gap-1">
                      <BarChart3 className="h-4 w-4" /> Monthly Expenses
                    </span>
                    <div className="bg-gray-100 dark:bg-[#23263a] rounded-full p-2">
                      <ArrowRight className="h-4 w-4 text-green-600 dark:text-green-400 rotate-90" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    ৳ 5,100.00
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-green-600 dark:text-green-400 text-sm font-semibold">
                      +100%
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      vs last month
                    </span>
                  </div>
                </div>
                {/* Savings Rate Card */}
                <div className="bg-white dark:bg-[#181c2a] rounded-xl p-4 mb-3 shadow border border-gray-200 dark:border-gray-800 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-purple-600 dark:text-purple-300 font-medium flex items-center gap-1">
                      <PieChart className="h-4 w-4" /> Savings Rate
                    </span>
                    <div className="bg-gray-100 dark:bg-[#23263a] rounded-full p-2">
                      <Target className="h-4 w-4 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">
                    -5000.0%
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-green-600 dark:text-green-400 text-sm font-semibold">
                      +100%
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      improvement
                    </span>
                  </div>
                </div>
                {/* Account Balances */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Account Balances
                    </span>
                    <a
                      href="#"
                      className="text-xs text-blue-600 dark:text-blue-400 font-medium"
                    >
                      View All
                    </a>
                  </div>
                  <div className="bg-white dark:bg-[#181c2a] rounded-xl p-4 shadow border border-gray-200 dark:border-gray-800 flex flex-col gap-1 mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Rifat Hossain
                      </span>
                      <span className="text-xs bg-gray-100 dark:bg-[#23263a] text-gray-900 dark:text-white px-2 py-1 rounded">
                        Savings
                      </span>
                    </div>
                    <div className="text-xl font-bold text-red-500 dark:text-red-400">
                      ৳ 4,750.00
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Last updated: 23/07/2025
                    </div>
                  </div>
                </div>
                {/* Quick Actions */}
                <div className="mt-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    Quick Actions
                  </span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400 mb-2">
                    Get started with these common tasks
                  </span>
                  <div className="relative bg-white dark:bg-[#181c2a] rounded-xl p-4 shadow border border-gray-200 dark:border-gray-800 flex items-center gap-3">
                    <Button className="rounded-full w-10 h-10 p-0 flex items-center justify-center bg-finmate-primary absolute -top-5 left-4 shadow-lg">
                      <Plus className="h-5 w-5 text-white" />
                    </Button>
                    <div className="ml-12">
                      <span className="text-gray-900 dark:text-white font-medium">
                        Add Transaction
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              {/* Bottom Navigation Bar */}
              <div className="absolute bottom-0 left-0 w-full h-16 bg-white dark:bg-[#181c2a] flex items-center justify-between px-4 border-t border-gray-200 dark:border-gray-800">
                <div className="flex flex-col items-center text-finmate-primary">
                  <BarChart3 className="h-5 w-5" />
                  <span className="text-xs mt-1">Dashboard</span>
                </div>
                <div className="flex flex-col items-center text-gray-400">
                  <CreditCard className="h-5 w-5" />
                  <span className="text-xs mt-1">Accounts</span>
                </div>
                <div className="flex flex-col items-center text-gray-400">
                  <Home className="h-5 w-5" />
                  <span className="text-xs mt-1">Houses</span>
                </div>
                <div className="flex flex-col items-center text-gray-400">
                  <Sparkles className="h-5 w-5" />
                  <span className="text-xs mt-1">FinmateAI</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features Section */}
      <section
        id="features"
        className="py-12 md:py-20 bg-white/50 dark:bg-gray-900/50"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Everything You Need to Manage Your Money
            </h2>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-300">
              Powerful features designed for modern financial management
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <GlassCard
                key={index}
                variant="subtle"
                className="text-center h-full"
              >
                <feature.icon className="h-10 w-10 text-finmate-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-3 dark:text-gray-100">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {feature.description}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* Special Feature: FinmateAI */}
      <section
        id="finmateai"
        className="py-12 md:py-20 bg-gradient-to-br from-finmate-primary/10 to-finmate-secondary/10 dark:from-gray-900/60 dark:to-gray-900/80"
      >
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4 flex items-center justify-center gap-2">
              <Sparkles className="h-6 w-6 text-finmate-primary" /> Meet{" "}
              <span className="text-finmate-primary">FinmateAI</span>
            </h2>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Your personal AI-powered finance assistant. Chat with FinmateAI to
              get instant insights, track expenses, add transactions, and
              receive smart suggestions for your financial goals.
            </p>
          </div>
          {/* Mock Chat UI */}
          <div className="mx-auto max-w-xl bg-white dark:bg-gray-900 rounded-2xl shadow-lg p-6 border border-gray-200 dark:border-gray-800">
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-2">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-finmate-primary flex items-center justify-center">
                  <MessageSquare className="h-5 w-5 text-white" />
                </div>
                <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-2xl shadow-sm max-w-[80%]">
                  <span className="text-gray-800 dark:text-gray-200">
                    Hello! I’m FinmateAI. How can I help you with your finances
                    today?
                  </span>
                </div>
              </div>
              <div className="flex items-end gap-2 justify-end">
                <div className="bg-finmate-primary text-white p-3 rounded-2xl shadow-sm max-w-[80%]">
                  <span>Show me my recent transactions</span>
                </div>
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-finmate-primary flex items-center justify-center">
                  <DollarSign className="h-5 w-5 text-white" />
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-finmate-primary flex items-center justify-center">
                  <MessageSquare className="h-5 w-5 text-white" />
                </div>
                <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-2xl shadow-sm max-w-[80%]">
                  <span className="text-gray-800 dark:text-gray-200">
                    Here are your 3 most recent transactions:
                  </span>
                  <ul className="mt-2 text-sm text-gray-700 dark:text-gray-300 list-disc list-inside">
                    <li>Groceries: $45.20</li>
                    <li>Salary: $2,000.00</li>
                    <li>Utilities: $120.00</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-6">
                Why Choose Fin‑Mate?
              </h2>
              <p className="text-sm md:text-base text-gray-600 dark:text-gray-300 mb-8">
                Join thousands of users who have transformed their financial
                habits with our comprehensive money management platform.
              </p>
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="h-5 w-5 text-finmate-secondary flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-300">
                      {benefit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <GlassCard
                variant="premium"
                size="lg"
                className="transform rotate-2 hover:rotate-0 transition-transform duration-300"
              >
                <div className="bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-lg p-6 text-white">
                  <h3 className="text-xl font-semibold mb-4">
                    Monthly Overview
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Income</span>
                      <span className="font-semibold">$5,200.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Expenses</span>
                      <span className="font-semibold">$3,840.00</span>
                    </div>
                    <div className="border-t border-white/20 pt-3">
                      <div className="flex justify-between text-lg font-bold">
                        <span>Saved</span>
                        <span>$1,360.00</span>
                      </div>
                    </div>
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section
        id="aboutus"
        className="py-12 md:py-20 bg-white/50 dark:bg-gray-900/50"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Meet Our Team
            </h2>
            <p className="text-sm md:text-base text-gray-600 dark:text-gray-300">
              The talented developers behind Fin‑Mate
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {teamMembers.map((member, index) => (
              <GlassCard
                key={index}
                variant="subtle"
                className="text-center h-full group hover:scale-105 transition-transform duration-300"
              >
                <div
                  className={`w-16 h-16 bg-gradient-to-br ${member.color} rounded-full flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg transition-shadow duration-300`}
                >
                  <member.icon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2 dark:text-gray-100">
                  {member.name}
                </h3>
                <p className="text-finmate-primary font-medium mb-3">
                  {member.role}
                </p>
                <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">
                  {member.description}
                </p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <div className="h-8 w-8 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-lg flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl">Fin‑Mate</span>
            </div>
            <p className="text-gray-400 text-center md:text-right">
              © 2025 Fin‑Mate. All rights reserved by Team Ginger.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
