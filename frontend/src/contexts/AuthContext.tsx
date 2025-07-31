import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  getCurrentUser, 
  fetchUserAttributes, 
  signIn, 
  signUp, 
  signOut,
  signInWithRedirect,
  fetchAuthSession
} from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import '@aws-amplify/ui-react/styles.css';

// Generic user and session types for provider-agnostic context
interface Profile {
  id: string;
  user_id: string;
  email: string;
  role: 'vendor' | 'customer';
  first_name?: string;
  last_name?: string;
  company_name?: string;
}

interface AuthContextType {
  user: any | null; // Replace 'any' with Cognito user type later
  session: any | null; // Replace 'any' with Cognito session type later
  profile: Profile | null;
  loading: boolean;
  signUp: (email: string, password: string, userData: { role: 'vendor' | 'customer'; first_name?: string; last_name?: string; company_name?: string }) => Promise<{ error: any }>; // Update return type later
  signIn: (email: string, password: string, expectedRole: 'vendor' | 'customer') => Promise<{ error: any }>;
  signInWithRedirect: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null); // Replace 'any' with Cognito user type
  const [session, setSession] = useState<any | null>(null); // Replace 'any' with Cognito session type
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (cognitoUser: any) => {
    try {
      const userAttributes = await fetchUserAttributes();
      
      setProfile({
        id: cognitoUser.userId,
        user_id: cognitoUser.userId,
        email: userAttributes.email || '',
        role: (userAttributes['custom:role'] as 'vendor' | 'customer') || 'customer',
        first_name: userAttributes['custom:first_name'],
        last_name: userAttributes['custom:last_name'],
        company_name: userAttributes['custom:company_name']
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
      setProfile(null);
    }
  };

  useEffect(() => {
    const checkUser = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        await fetchProfile(currentUser);
      } catch (error) {
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    checkUser();

    const hubListener = (data: any) => {
      switch (data.payload.event) {
        case 'signedIn':
          setUser(data.payload.data);
          fetchProfile(data.payload.data);
          break;
        case 'signedOut':
          setUser(null);
          setProfile(null);
          break;
      }
    };

    const unsubscribe = Hub.listen('auth', hubListener);

    return () => {
      unsubscribe();
    };
  }, []);

  const handleSignUp = async (
    email: string,
    password: string,
    userData: { role: 'vendor' | 'customer'; first_name?: string; last_name?: string; company_name?: string }
  ) => {
    try {
      await signUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            'custom:role': userData.role,
            'custom:first_name': userData.first_name || '',
            'custom:last_name': userData.last_name || '',
            'custom:company_name': userData.company_name || ''
          }
        }
      });
      
      return { error: null };
    } catch (error: any) {
      return { error: { message: error.message } };
    }
  };

  const handleSignIn = async (
    email: string,
    password: string
  ) => {
    try {
      await signIn({ username: email, password });
      return { error: null };
    } catch (error: any) {
      // Role check must be done post-login using user attributes
      if (error.name === 'UserNotConfirmedException') {
         return { error: { message: 'User is not confirmed. Please check your email for a verification code.'} };
      }
      return { error: { message: error.message } };
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleSignInWithRedirect = async () => {
    try {
      await signInWithRedirect();
    } catch (error) {
      console.error('Error signing in with redirect:', error);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session: user, // In v6, the user object often serves as the session object
      profile,
      loading,
      signUp: handleSignUp,
      signIn: handleSignIn,
      signInWithRedirect: handleSignInWithRedirect,
      signOut: handleSignOut
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};