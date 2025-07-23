import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
// import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  TrendingUp, 
  FileText, 
  Download, 
  BarChart3, 
  Calendar, 
  UserCheck, 
  UserX, 
  Home, 
  CreditCard, 
  User, 
  LogOut,
  DollarSign
} from 'lucide-react';

interface DashboardStats {
  totalCustomers: number;
  monthlyVisits: number;
  repeatedCustomers: number;
  nonRepeatedCustomers: number;
  totalBills: number;
  monthlyRevenue: number;
  totalRevenue: number;
}

interface RecentBill {
  id: string;
  customer_email: string;
  amount: number | null;
  filename: string;
  created_at: string;
}

const VendorDashboard = () => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [stats, setStats] = useState<DashboardStats>({
    totalCustomers: 0,
    monthlyVisits: 0,
    repeatedCustomers: 0,
    nonRepeatedCustomers: 0,
    totalBills: 0,
    monthlyRevenue: 0,
    totalRevenue: 0
  });
  const [recentBills, setRecentBills] = useState<RecentBill[]>([]);

  useEffect(() => {
    if (profile?.role === 'vendor') {
      fetchDashboardStats();
    }
  }, [profile]);

  const fetchDashboardStats = async () => {
    try {
      // Get total customers
      // const { data: customers } = await supabase
      //   .from('customers')
      //   .select('id, visit_count')
      //   .eq('vendor_id', profile?.id);

      // Get monthly visits (current month)
      const currentMonth = new Date();
      const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      
      // const { data: monthlyVisits } = await supabase
      //   .from('customers')
      //   .select('visit_count')
      //   .eq('vendor_id', profile?.id)
      //   .gte('last_visit', firstDay.toISOString());

      // Get repeated customers (visit_count > 1)
      // const repeatedCustomers = customers?.filter(c => c.visit_count > 1) || [];
      
      // Get non-repeated customers (visit_count = 1)
      // const nonRepeatedCustomers = customers?.filter(c => c.visit_count === 1) || [];

      // Get all bills for revenue calculation
      // const { data: bills } = await supabase
      //   .from('bills')
      //   .select('id, amount, purchase_date')
      //   .eq('vendor_id', profile?.id);

      // Calculate monthly revenue
      // const monthlyBills = bills?.filter(bill => 
      //   new Date(bill.purchase_date) >= firstDay
      // ) || [];
      // const monthlyRevenue = monthlyBills.reduce((sum, bill) => sum + (bill.amount || 0), 0);
      // const totalRevenue = bills?.reduce((sum, bill) => sum + (bill.amount || 0), 0) || 0;

      // Get recent bills
      // const { data: recentBillsData } = await supabase
      //   .from('bills')
      //   .select('id, customer_email, amount, filename, created_at')
      //   .eq('vendor_id', profile?.id)
      //   .order('created_at', { ascending: false })
      //   .limit(5);

      setStats({
        totalCustomers: 0, // customers?.length || 0,
        monthlyVisits: 0, // monthlyVisits?.reduce((sum, customer) => sum + customer.visit_count, 0) || 0,
        repeatedCustomers: 0,
        nonRepeatedCustomers: 0,
        totalBills: 0,
        monthlyRevenue: 0,
        totalRevenue: 0
      });

      setRecentBills([]); // recentBillsData || []
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      toast.error('Failed to load dashboard statistics');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  if (profile?.role !== 'vendor') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Access denied. This dashboard is for vendors only.</p>
      </div>
    );
  }

  const sidebarItems = [
    { id: 'dashboard', title: 'Dashboard', icon: Home },
    { id: 'reports', title: 'Reports', icon: BarChart3 },
    { id: 'payment', title: 'Payment', icon: DollarSign },
  ];

  const renderDashboardContent = () => (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold">Good morning, {profile.first_name || profile.company_name || 'Vendor'}!</h1>
        <p className="text-muted-foreground">Here's what's happening with your business today.</p>
      </div>

      {/* Download BillBox Software Card */}
      <Card className="bg-gradient-to-r from-primary to-primary/90 text-primary-foreground">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <h3 className="text-xl font-semibold">Install BillBox Software</h3>
              <p className="text-sm opacity-90">Get started with our desktop application to manage your bills efficiently</p>
            </div>
            <Button variant="secondary" className="bg-white text-primary hover:bg-white/90">
              <Download className="w-4 h-4 mr-2" />
              Download Now
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Customer Insights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Visitors</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.monthlyVisits}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Repeat Customers</CardTitle>
            <UserCheck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.repeatedCustomers}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Customers</CardTitle>
            <UserX className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.nonRepeatedCustomers}</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCustomers}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Report Chart Placeholder */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Monthly Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-48 flex items-center justify-center border-2 border-dashed border-muted-foreground/25 rounded-lg">
              <div className="text-center space-y-2">
                <TrendingUp className="h-8 w-8 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Chart coming soon</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Bills */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentBills.length > 0 ? (
                recentBills.map((bill) => (
                  <div key={bill.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{bill.filename}</p>
                      <p className="text-xs text-muted-foreground">{bill.customer_email}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        {bill.amount ? formatCurrency(bill.amount) : 'N/A'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(bill.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <FileText className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">No bills uploaded yet</p>
                  <p className="text-xs text-muted-foreground">Install BillBox software to start</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderReportsContent = () => (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports & Analytics</h1>
        <p className="text-muted-foreground">Track your business performance and customer behavior</p>
      </div>

      {/* Monthly Reports */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <h3 className="font-semibold">Revenue This Month</h3>
              <p className="text-2xl font-bold text-primary">{formatCurrency(stats.monthlyRevenue)}</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <h3 className="font-semibold">Repeated Customers</h3>
              <p className="text-2xl font-bold text-green-600">{stats.repeatedCustomers}</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <h3 className="font-semibold">New Customers</h3>
              <p className="text-2xl font-bold text-blue-600">{stats.nonRepeatedCustomers}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Customer Analytics */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 border rounded-lg">
              <span>Total Customers (All Time)</span>
              <span className="font-bold">{stats.totalCustomers}</span>
            </div>
            <div className="flex justify-between items-center p-4 border rounded-lg">
              <span>Total Revenue (All Time)</span>
              <span className="font-bold">{formatCurrency(stats.totalRevenue)}</span>
            </div>
            <div className="flex justify-between items-center p-4 border rounded-lg">
              <span>Monthly Visitors</span>
              <span className="font-bold">{stats.monthlyVisits}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Report Chart Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Revenue Trends
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center border-2 border-dashed border-muted-foreground/25 rounded-lg">
            <div className="text-center space-y-2">
              <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Analytics charts coming soon</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPaymentContent = () => (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Payment Information</h1>
        <p className="text-muted-foreground">Manage your payment settings and view transaction history</p>
      </div>

      {/* Payment Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Total Revenue</span>
                <span className="font-bold">{formatCurrency(stats.totalRevenue)}</span>
              </div>
              <div className="flex justify-between">
                <span>This Month</span>
                <span className="font-bold">{formatCurrency(stats.monthlyRevenue)}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Bills</span>
                <span className="font-bold">{stats.totalBills}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              Configure your payment preferences and billing information.
            </p>
            <Button variant="outline" className="w-full">
              Update Payment Settings
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Payment History Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Payment History</h3>
            <p className="text-muted-foreground">Payment management features coming soon</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboardContent();
      case 'reports':
        return renderReportsContent();
      case 'payment':
        return renderPaymentContent();
      default:
        return renderDashboardContent();
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Sidebar */}
      <div className="w-64 bg-card border-r border-border h-screen fixed left-0 top-0 z-40">
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold">Vendor Portal</h2>
          <p className="text-sm text-muted-foreground">
            {profile?.company_name || profile?.first_name || 'Welcome'}
          </p>
        </div>
        
        <div className="p-6">
          <nav className="space-y-2">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeSection === item.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="font-medium">{item.title}</span>
                </button>
              );
            })}
            
            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-5 w-5" />
              <span className="font-medium">Logout</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 flex-1">
        <div className="p-6">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default VendorDashboard;