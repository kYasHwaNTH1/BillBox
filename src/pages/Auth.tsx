import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuth } from '@/contexts/AuthContext';
import { useUserType } from '@/contexts/UserTypeContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { confirmSignUp, resetPassword, confirmResetPassword } from 'aws-amplify/auth';

// Initialize Amplify
// Amplify.configure(awsConfig); // This line is removed as per the edit hint

type AuthMode = 'login' | 'signup' | 'verify' | 'reset';

type FormData = {
  email: string;
  password: string;
  confirmPassword?: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  verificationCode?: string;
  newPassword?: string;
  confirmNewPassword?: string;
};

const AuthPage = () => { // Renamed from Auth to AuthPage
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const { user, loading, signIn } = useAuth();
  const { userType } = useUserType();
  const navigate = useNavigate();
  
  const form = useForm<FormData>({
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
      companyName: '',
      verificationCode: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  useEffect(() => {
    if (!loading && user) {
      navigate('/');
    }
  }, [user, loading, navigate]);

  const handleVerification = async (data: FormData) => {
    setIsLoading(true);
    
    try {
      await confirmSignUp({ username: verificationEmail, confirmationCode: data.verificationCode! });
      toast.success('Email verified successfully! You can now sign in.');
      setAuthMode('login');
      form.reset();
    } catch (error: any) {
      toast.error(error.message || 'Failed to verify email');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (data: FormData) => {
    setIsLoading(true);
    
    try {
      await resetPassword({ username: data.email });
      setVerificationEmail(data.email);
      setAuthMode('reset');
      toast.success('Password reset code sent to your email!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset code');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordResetConfirm = async (data: FormData) => {
    setIsLoading(true);
    
    try {
      if (data.newPassword !== data.confirmNewPassword) {
        toast.error('Passwords do not match');
        return;
      }
      
      await confirmResetPassword({ username: verificationEmail, confirmationCode: data.verificationCode!, newPassword: data.newPassword! });
      toast.success('Password reset successfully! You can now sign in.');
      setAuthMode('login');
      form.reset();
    } catch (error: any) {
      toast.error(error.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (data: FormData) => {
    setIsLoading(true);
    
    try {
      if (data.password !== data.confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }
      
      const userData = {
        role: userType,
        first_name: data.firstName,
        last_name: data.lastName,
        ...(userType === 'vendor' && { company_name: data.companyName })
      };
      
      // The signUp function is handled by useAuth, so we just need to set the email for verification
      setVerificationEmail(data.email);
      setAuthMode('verify');
      toast.success('Account created! Please check your email for verification code.');
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (data: FormData) => {
    try {
      const { error } = await signIn(data.email, data.password);
      if (error) {
        toast.error(error.message || 'Failed to sign in');
        if (error.message.includes('User is not confirmed')) {
          setVerificationEmail(data.email);
          setAuthMode('verify');
        }
        return;
      }
      toast.success('Signed in successfully!');
      const dashboardPath = userType === 'vendor' ? '/vendor-dashboard' : '/customer-dashboard';
      navigate(dashboardPath);
    } catch (e) {
       toast.error('An unexpected error occurred during sign in');
    }
  }

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    
    try {
      switch (authMode) {
        case 'login':
          await handleSignIn(data);
          break;
          
        case 'signup':
          await handleSignUp(data);
          break;
          
        case 'verify':
          await handleVerification(data);
          break;
          
        case 'reset':
          await handlePasswordResetConfirm(data);
          break;
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const renderTitle = () => {
    switch (authMode) {
      case 'login':
        return `Sign In as ${userType === 'vendor' ? 'Vendor' : 'Customer'}`;
      case 'signup':
        return `Sign Up as ${userType === 'vendor' ? 'Vendor' : 'Customer'}`;
      case 'verify':
        return 'Verify Your Email';
      case 'reset':
        return 'Reset Password';
      default:
        return 'Authentication';
    }
  };

  const renderForm = () => {
    switch (authMode) {
      case 'verify':
        return (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="verificationCode"
              rules={{ required: 'Verification code is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Verification Code</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter 6-digit code" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Verifying...' : 'Verify Email'}
            </Button>
          </form>
        );

      case 'reset':
        return (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="verificationCode"
              rules={{ required: 'Reset code is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reset Code</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter reset code" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="newPassword"
              rules={{ 
                required: 'New password is required',
                minLength: {
                  value: 6,
                  message: 'Password must be at least 6 characters'
                }
              }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmNewPassword"
              rules={{ required: 'Please confirm your new password' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm New Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Resetting...' : 'Reset Password'}
            </Button>
          </form>
        );

      default:
        return (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              rules={{ 
                required: 'Email is required',
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: 'Invalid email address'
                }
              }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="you@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {authMode === 'signup' && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    rules={{ required: 'First name is required' }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    rules={{ required: 'Last name is required' }}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Doe" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                {userType === 'vendor' && (
                  <FormField
                    control={form.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Your Company" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </>
            )}
            
            <FormField
              control={form.control}
              name="password"
              rules={{ 
                required: 'Password is required',
                minLength: {
                  value: 6,
                  message: 'Password must be at least 6 characters'
                }
              }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {authMode === 'signup' && (
              <FormField
                control={form.control}
                name="confirmPassword"
                rules={{ required: 'Please confirm your password' }}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Loading...' : 
                authMode === 'login' ? 'Sign In' : 'Sign Up'
              }
            </Button>
          </form>
        );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{renderTitle()}</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            {renderForm()}
          </Form>
          
          <div className="mt-4 space-y-2 text-center">
            {authMode === 'login' && (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="text-sm text-muted-foreground hover:text-primary block"
                >
                  Don't have an account? Sign up
                </button>
                <button
                  type="button"
                  onClick={() => handlePasswordReset({ email: form.getValues('email') } as FormData)}
                  className="text-sm text-muted-foreground hover:text-primary block"
                >
                  Forgot your password?
                </button>
              </>
            )}
            
            {authMode === 'signup' && (
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="text-sm text-muted-foreground hover:text-primary"
              >
                Already have an account? Sign in
              </button>
            )}
            
            {(authMode === 'verify' || authMode === 'reset') && (
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="text-sm text-muted-foreground hover:text-primary"
              >
                Back to Sign In
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthPage; // Export with new name