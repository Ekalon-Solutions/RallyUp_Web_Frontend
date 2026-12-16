"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Search, MessageCircle, Book, Video, Mail, Phone, ExternalLink, RefreshCw, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { apiClient } from "@/lib/api"
import { useAuth } from "@/contexts/auth-context"

const faqData = [
  {
    question: "How do I add members to my club?",
    answer:
      "You can add members through the Members section using four different methods: individual email entry, bulk CSV upload, registration forms, or sharing QR codes/links for open access.",
  },
  {
    question: "Can I customize my club website?",
    answer:
      "Yes! Visit the Club Website section to configure navigation, content sections, social media links, and publish your hosted website at wingman-pro.com/yourclub.",
  },
  {
    question: "How do I create and manage events?",
    answer:
      "Use the Events & Tickets section to create events, set up ticketing, manage registrations, and track attendance. You can also create coupons and manage volunteer access.",
  },
  {
    question: "How do member packages work?",
    answer:
      "Packages are membership tiers that can include auto-renewal, expiration dates, and different access levels. Members can only buy one package per email per season.",
  },
]

const quickLinks = [
  { title: "Getting Started Guide", icon: Book, description: "Complete setup walkthrough" },
  { title: "Video Tutorials", icon: Video, description: "Step-by-step video guides" },
  { title: "API Documentation", icon: ExternalLink, description: "For advanced integrations" },
  // { title: "Community Forum", icon: MessageCircle, description: "Connect with other clubs" },
]

interface ServiceStatus {
  name: string;
  status: 'operational' | 'degraded' | 'down' | 'checking';
  message?: string;
  responseTime?: number;
}

export default function HelpPage() {
  const { user, activeClubId } = useAuth();
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High">("Low");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [systemStatus, setSystemStatus] = useState<{
    status: 'operational' | 'degraded' | 'down';
    services: ServiceStatus[];
    timestamp?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Redirect super_admin users away from the help page
  useEffect(() => {
    if (user?.role === 'super_admin') {
      router.push('/dashboard');
    }
  }, [user, router]);

  const fetchSystemStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await apiClient.getSystemStatus();
      
      if (response.success && response.data) {
        setSystemStatus({
          status: response.data.status,
          services: response.data.services,
          timestamp: response.data.timestamp
        });
        setLastUpdated(new Date());
      } else {
        setError(response.error || 'Failed to fetch system status');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch system status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'super_admin') return;
    fetchSystemStatus();
    
    // Refresh status every 30 seconds
    const interval = setInterval(() => {
      fetchSystemStatus();
    }, 30000);

    return () => clearInterval(interval);
  }, [user?.role]);

  // Don't render the page for super_admin users
  if (user?.role === 'super_admin') {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h3 className="text-lg font-semibold">Access Denied</h3>
            <p className="text-muted-foreground">This page is not available for your role.</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const handleSubmitTicket = async () => {
    if (!subject.trim() || !message.trim()) {
      toast.error("Please fill in subject and message");
      return;
    }
    if (!activeClubId) {
      toast.error("No club selected", { description: "Please select a club and try again." });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiClient.createSupportTicket({
        clubId: activeClubId,
        subject: subject.trim(),
        priority,
        message: message.trim(),
      });
      if (response.success) {
        toast.success("Ticket submitted", { description: "Our team will get back to you soon." });
        setSubject("");
        setMessage("");
        setPriority("Low");
      } else {
        toast.error("Couldn't submit ticket", {
          description: response.error || response.message || "Please email us at support@wingman-pro.com",
        });
      }
    } catch {
      toast.error("Couldn't submit ticket", {
        description: "Please email us at support@wingman-pro.com",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'operational':
        return 'default';
      case 'degraded':
        return 'secondary';
      case 'down':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'operational':
        return 'bg-green-500 hover:bg-green-600';
      case 'degraded':
        return 'bg-yellow-500 hover:bg-yellow-600';
      case 'down':
        return 'bg-red-500 hover:bg-red-600';
      case 'checking':
        return 'bg-gray-400 hover:bg-gray-500';
      default:
        return 'bg-gray-400 hover:bg-gray-500';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'operational':
        return 'Operational';
      case 'degraded':
        return 'Degraded';
      case 'down':
        return 'Down';
      case 'checking':
        return 'Checking...';
      default:
        return 'Unknown';
    }
  };

  const getDisplayName = (serviceName: string): string => {
    const nameMap: Record<string, string> = {
      'Database': 'Database',
      'API Services': 'API Services',
      'Payment Processing': 'Payment Processing',
      'Website Hosting': 'Website Hosting'
    };
    return nameMap[serviceName] || serviceName;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Help & Support</h1>
          <p className="text-muted-foreground">Find answers to common questions and get support for your club</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* FAQ */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Frequently Asked Questions</CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {faqData.map((faq, index) => (
                    <AccordionItem key={index} value={`item-${index}`}>
                      <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>

            {/* Submit Ticket */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Submit a Support Ticket</CardTitle>
                <CardDescription>Can't find what you're looking for? Send us a detailed message</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <label htmlFor="subject" className="text-sm font-medium">
                    Subject
                  </label>
                  <Input
                    id="subject"
                    placeholder="Describe your issue briefly"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <label htmlFor="priority" className="text-sm font-medium">
                    Priority
                  </label>
                  <select
                    id="priority"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as "Low" | "Medium" | "High")}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div className="grid gap-2">
                  <label htmlFor="message" className="text-sm font-medium">
                    Message
                  </label>
                  <Textarea
                    id="message"
                    placeholder="Please provide detailed information about your issue..."
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
                <Button className="w-full" onClick={handleSubmitTicket} disabled={isSubmitting}>
                  <MessageCircle className="w-4 h-4 mr-2" />
                  {isSubmitting ? "Submitting..." : "Submit Ticket"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* System Status */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>System Status</CardTitle>
                <CardDescription>
                  Real-time status of our services
                  {lastUpdated && (
                    <span className="ml-2 text-xs">
                      (Last updated: {lastUpdated.toLocaleTimeString()})
                    </span>
                  )}
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchSystemStatus}
                disabled={loading}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading && !systemStatus ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">Checking system status...</span>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-8 text-red-500">
                <AlertCircle className="h-5 w-5 mr-2" />
                <span>{error}</span>
              </div>
            ) : systemStatus ? (
              <>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-4">
                  {systemStatus.services.map((service) => (
                    <div
                      key={service.name}
                      className="flex flex-col gap-2 p-4 border rounded-lg"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {getDisplayName(service.name)}
                        </span>
                        <Badge
                          variant={getStatusBadgeVariant(service.status)}
                          className={getStatusBadgeColor(service.status)}
                        >
                          {getStatusLabel(service.status)}
                        </Badge>
                      </div>
                      {service.message && (
                        <p className="text-xs text-muted-foreground">
                          {service.message}
                        </p>
                      )}
                      {service.responseTime !== undefined && (
                        <p className="text-xs text-muted-foreground">
                          Response time: {service.responseTime}ms
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {systemStatus.status === 'down' && (
                  <div className="mt-4 p-3 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
                    <div className="flex items-center gap-2 text-red-800 dark:text-red-200">
                      <AlertCircle className="h-5 w-5" />
                      <span className="font-medium">Some services are experiencing issues</span>
                    </div>
                  </div>
                )}
                {systemStatus.status === 'degraded' && (
                  <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                    <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
                      <AlertCircle className="h-5 w-5" />
                      <span className="font-medium">Some services are experiencing degraded performance</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No status information available
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
