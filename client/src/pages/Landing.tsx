import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            Surgical Case Manager
          </CardTitle>
          <CardDescription>
            Track and analyze surgical cases with intelligent suggestions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-blue-600 rounded-full"></div>
              <span>Manage surgical case records</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-blue-600 rounded-full"></div>
              <span>Get AI-powered equipment suggestions</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-blue-600 rounded-full"></div>
              <span>Track historical data and patterns</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-blue-600 rounded-full"></div>
              <span>Chat with surgical equipment assistant</span>
            </div>
          </div>
          <Button 
            onClick={handleLogin}
            className="w-full"
            data-testid="button-login"
          >
            Sign In to Get Started
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Sign in with Google, GitHub, or email
          </p>
        </CardContent>
      </Card>
    </div>
  );
}