import React from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Code, Database, Key } from "lucide-react";

const ApiExplorerPage = () => {
  return (
    <ResponsiveLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              API Explorer
            </h1>
            <p className="text-gray-600 mt-1">
              Test and explore Fin-Mate API endpoints
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-xs">
              API Version 1.0
            </Badge>
            <Button variant="outline" size="sm">
              <Key className="h-4 w-4 mr-2" />
              API Keys
            </Button>
          </div>
        </div>

        <GlassCard variant="premium" className="text-center py-20">
          <Code className="h-16 w-16 text-finmate-primary mx-auto mb-6" />
          <h3 className="text-2xl font-semibold text-gray-900 mb-4">
            API Documentation
          </h3>
          <p className="text-gray-600 mb-8 max-w-md mx-auto">
            Interactive API testing interface with authentication, accounts, and
            transaction endpoints. Test requests and view responses in
            real-time.
          </p>
          <div className="flex items-center justify-center space-x-4">
            <Button variant="outline">
              <Database className="h-4 w-4 mr-2" />
              View Endpoints
            </Button>
            <Button variant="outline">
              <Key className="h-4 w-4 mr-2" />
              Authentication
            </Button>
          </div>
        </GlassCard>
      </div>
    </ResponsiveLayout>
  );
};

export default ApiExplorerPage;
