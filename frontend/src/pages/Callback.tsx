import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useUserType } from '@/contexts/UserTypeContext';

const CallbackPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { userType } = useUserType();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log('Handling callback...');
        
        // Get the authorization code from URL parameters
        const code = searchParams.get('code');
        const state = searchParams.get('state');
        
        if (!code) {
          console.error('No authorization code found');
          navigate('/auth');
          return;
        }

        console.log('Authorization code received:', code);
        console.log('State:', state);

        // Send the authorization code to backend for token exchange
        const response = await fetch('http://localhost:5000/auth/token', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code,
            redirect_uri: 'http://localhost:8080/callback'
          })
        });
console.log(response.json+"from callback")
        if (!response.ok) {
          const errorData = await response.json();
          console.error('Token exchange failed:', errorData);
          navigate('/auth');
          return;
        }

        const tokenData = await response.json();
        console.log('Token exchange successful:', tokenData);

        // Store tokens in localStorage
        localStorage.setItem('access_token', tokenData.access_token);
        localStorage.setItem('id_token', tokenData.id_token);
        localStorage.setItem('refresh_token', tokenData.refresh_token);
        localStorage.setItem('token_type', tokenData.token_type);
        localStorage.setItem('expires_in', tokenData.expires_in);

        // For vendors, check if they're already registered
        if (userType === 'vendor') {
          try {
            const profileResponse = await fetch('http://localhost:5000/api/vendor/profile', {
              headers: {
                'Authorization': `Bearer ${tokenData.access_token}`
              }
            });

            if (profileResponse.ok) {
              const profileData = await profileResponse.json();
              if (profileData.registered) {
                // User is already registered, go to dashboard
                console.log('Vendor already registered, redirecting to dashboard');
                navigate('/vendor-dashboard');
              } else {
                // User needs to register, go to registration
                console.log('Vendor not registered, redirecting to registration');
                navigate('/vendor/registration');
              }
            } else {
              // If profile check fails, go to registration as fallback
              console.log('Profile check failed, redirecting to registration');
              navigate('/vendor/registration');
            }
          } catch (error) {
            console.error('Error checking vendor profile:', error);
            // On error, go to registration as fallback
            navigate('/vendor/registration');
          }
        } else {
          // For customers, go directly to dashboard
          console.log('Redirecting customer to dashboard');
          navigate('/customer-dashboard');
        }

      } catch (error) {
        console.error('Error handling callback:', error);
        navigate('/auth');
      }
    };

    handleCallback();
  }, [navigate, userType, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">Completing authentication...</p>
      </div>
    </div>
  );
};

export default CallbackPage; 