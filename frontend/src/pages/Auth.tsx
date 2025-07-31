import React, { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useUserType } from '@/contexts/UserTypeContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { LogIn, UserPlus } from 'lucide-react';

const AuthPage = () => {
  const { user, loading, signInWithRedirect } = useAuth();
  const { userType } = useUserType();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  const handleSignIn = async () => {
    try {
      // Construct the OAuth authorization URL
      const region = 'ap-south-1';
      const userPoolId = 'ap-south-1_Tc6g6RyT7';
      const clientId = '1p6pgm5gtpfc071orsrd1obues';
      const redirectUri = 'http://localhost:8080/callback';
      const scope = 'openid email profile';
      
      // Remove underscore from userPoolId for domain construction
      const domainUserPoolId = userPoolId.replace('_', '');
      
      const authUrl = `https://${domainUserPoolId}.auth.${region}.amazoncognito.com/oauth2/authorize?` +
        `response_type=code&` +
        `client_id=${clientId}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `scope=${encodeURIComponent(scope)}&` +
        `state=${Math.random().toString(36).substring(7)}`;
      
      console.log('Redirecting to Cognito:', authUrl);
      window.location.href = authUrl;
    } catch (error) {
      console.error('Error initiating sign in:', error);
      toast.error('Failed to initiate sign in');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            Welcome to BillBox
          </CardTitle>
          <p className="text-muted-foreground">
            Sign in as {userType === 'vendor' ? 'Vendor' : 'Customer'}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={handleSignIn} 
            className="w-full" 
            size="lg"
          >
            <LogIn className="w-4 h-4 mr-2" />
            Sign In with Amazon Cognito
          </Button>
          
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              You'll be redirected to Amazon Cognito's secure login page
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthPage;