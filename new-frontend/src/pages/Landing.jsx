import React from "react";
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
  Menu,
  Code,
  Brain,
  Palette,
  Smartphone as Mobile,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { useAuthContext } from "@/contexts/AuthContext";

const Landing = () => {
  const { user, isAuthenticated } = useAuthContext();

  const features = [
    {
      icon: BarChart3,
      title: "Smart Analytics",
      description:
        "Get insights into your spending patterns with AI-powered analytics",
    },
    {
      icon: Shield,
      title: "Bank-Level Security",
      description: "Your financial data is protected with 256-bit encryption",
    },
    {
      icon: Target,
      title: "Goal Tracking",
      description:
        "Set and achieve financial goals with visual progress tracking",
    },
    {
      icon: Smartphone,
      title: "Multi-Platform",
      description: "Access your finances anywhere with our responsive design",
    },
  ];

  const benefits = [
    "Track expenses across multiple accounts",
    "Set custom budgets and alerts",
    "Visualize spending with interactive charts",
    "Export data for tax preparation",
    "Get personalized financial insights",
    "Secure cloud sync across devices",
  ];

  const teamMembers = [
    {
      name: "Sajid Shahriar Islam",
      role: "Backend & AI",
      description: "Full-stack developer specializing in AI integration and backend architecture",
      icon: Brain,
      color: "from-purple-500 to-pink-500"
    },
    {
      name: "Arman Hossain",
      role: "Frontend+QA",
      description: "Backend developer focused on API development and database optimization",
      icon: Code,
      color: "from-blue-500 to-cyan-500"
    },
    {
      name: "Md Saleh Sadiq Tanim",
      role: "Backend+DevOps",
      description: "Frontend developer creating beautiful and responsive user interfaces",
      icon: Palette,
      color: "from-green-500 to-emerald-500"
    },
    {
      name: "Md. Omur Faruque Talukder",
      role: "Frontend",
      description: "Frontend developer specializing in mobile-first design and UX",
      icon: Mobile,
      color: "from-orange-500 to-red-500"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="h-8 w-8 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-lg flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900 dark:text-gray-100">Fin‑Mate</span>
            </div>
            {isAuthenticated ? (
              <>
                <div className="hidden md:flex items-center space-x-4">
                  <span className="text-gray-700 dark:text-gray-300 font-semibold">Welcome Back{user?.name ? `, ${user.name}` : ""}!</span>
                  <Button
                    asChild
                    className="bg-finmate-primary hover:bg-finmate-primary/90"
                  >
                    <Link to="/dashboard">Go to Dashboard</Link>
                  </Button>
                </div>
                <Button
                  asChild
                  size="sm"
                  className="md:hidden bg-finmate-primary hover:bg-finmate-primary/90"
                >
                  <Link to="/dashboard">Dashboard</Link>
                </Button>
              </>
            ) : (
              <>
                <div className="hidden md:flex items-center space-x-4">
                  <Button variant="ghost" asChild>
                    <Link to="/auth">Sign In</Link>
                  </Button>
                  <Button
                    asChild
                    className="bg-finmate-primary hover:bg-finmate-primary/90"
                  >
                    <Link to="/dashboard">Get Started</Link>
                  </Button>
                </div>
                <div className="flex items-center space-x-2 md:hidden">
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/auth">Sign In</Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    className="bg-finmate-primary hover:bg-finmate-primary/90"
                  >
                    <Link to="/dashboard">Get Started</Link>
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-12 md:pt-20 pb-16 md:pb-32 px-4 md:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 md:mb-16">
            <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-gray-100 mb-6 leading-tight">
              Take Control of Your
              <span className="bg-gradient-to-r from-finmate-primary to-finmate-secondary bg-clip-text text-transparent">
                {" "}
                Financial Future
              </span>
            </h1>
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto leading-relaxed">
              Fin‑Mate is the modern personal finance app that helps you track
              expenses, set budgets, and achieve your financial goals with
              elegant simplicity.
            </p>
            <div className="flex flex-col md:flex-row items-center justify-center space-y-4 md:space-y-0 md:space-x-4">
              <Button
                size="lg"
                asChild
                className="w-full md:w-auto bg-gradient-to-r from-finmate-primary to-finmate-secondary hover:from-finmate-primary/90 hover:to-finmate-secondary/90 text-white px-8 py-3 text-lg shadow-lg"
              >
                <Link to="/dashboard">
                  Start Free Trial
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full md:w-auto px-8 py-3 text-lg"
              >
                Watch Demo
              </Button>
            </div>
          </div>

          {/* Hero Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 md:mb-20">
            <GlassCard variant="premium" className="text-center">
              <CreditCard className="h-12 w-12 text-finmate-primary mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Smart Tracking</h3>
              <p className="text-gray-600">
                Automatically categorize and track all your transactions
              </p>
            </GlassCard>
            <GlassCard variant="premium" className="text-center">
              <PieChart className="h-12 w-12 text-finmate-secondary mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Visual Insights</h3>
              <p className="text-gray-600">
                Beautiful charts and analytics for better understanding
              </p>
            </GlassCard>
            <GlassCard variant="premium" className="text-center">
              <Target className="h-12 w-12 text-finmate-accent mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Goal Achievement</h3>
              <p className="text-gray-600">
                Set and track progress towards your financial goals
              </p>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 md:py-20 bg-white/50 dark:bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Everything You Need to Manage Your Money
            </h2>
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300">
              Powerful features designed for modern financial management
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <GlassCard
                key={index}
                variant="subtle"
                className="text-center h-full"
              >
                <feature.icon className="h-10 w-10 text-finmate-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-3 dark:text-gray-100">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-300">{feature.description}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-6">
                Why Choose Fin‑Mate?
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-8">
                Join thousands of users who have transformed their financial
                habits with our comprehensive money management platform.
              </p>
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="h-5 w-5 text-finmate-secondary flex-shrink-0" />
                    <span className="text-gray-700 dark:text-gray-300">{benefit}</span>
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

      {/* CTA Section */}
      <section className="py-12 md:py-20 bg-gradient-to-r from-finmate-primary to-finmate-secondary">
        <div className="max-w-4xl mx-auto text-center px-4 md:px-6">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Take Control of Your Finances?
          </h2>
          <p className="text-lg md:text-xl text-white/90 mb-8">
            Start your free trial today and see how Fin‑Mate can transform your
            financial life.
          </p>
          <Button
            size="lg"
            asChild
            className="bg-white text-finmate-primary hover:bg-gray-100 px-8 py-3 text-lg font-semibold"
          >
            <Link to="/dashboard">
              Get Started Free
              <ChevronRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-12 md:py-20 bg-white/50 dark:bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
              Meet Our Team
            </h2>
            <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300">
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
                <div className={`w-16 h-16 bg-gradient-to-br ${member.color} rounded-full flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg transition-shadow duration-300`}>
                  <member.icon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2 dark:text-gray-100">{member.name}</h3>
                <p className="text-finmate-primary font-medium mb-3">{member.role}</p>
                <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">{member.description}</p>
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
              © 2024 Fin‑Mate. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
