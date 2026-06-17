import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/utils/api";
import { Header } from "@/components/layout/Header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  ClipboardList,
  Loader2,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  CalendarDays,
  MessageCircle,
  UserCheck,
  Briefcase,
  Send,
} from "lucide-react";

interface GuidanceRequest {
  _id: string;
  studentName?: string;
  studentEmail?: string;
  studentId?: any;
  alumniName?: string;
  domain?: string;
  topic?: string;
  description?: string;
  category?: string;
  urgency?: string;
  status?: string;
  meetingLink?: string;
  scheduledDate?: string;
  mentorNotes?: string;
  createdAt?: string;
}

const statusColor = (status?: string) => {
  switch (status) {
    case "Accepted":
      return "bg-green-100 text-green-700 hover:bg-green-100";
    case "Scheduled":
      return "bg-blue-100 text-blue-700 hover:bg-blue-100";
    case "Completed":
      return "bg-purple-100 text-purple-700 hover:bg-purple-100";
    case "Rejected":
      return "bg-red-100 text-red-700 hover:bg-red-100";
    default:
      return "bg-yellow-100 text-yellow-700 hover:bg-yellow-100";
  }
};

const formatDate = (date?: string) => {
  if (!date) return "Not provided";
  return new Date(date).toLocaleDateString();
};

const GuidanceRequestsPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [requests, setRequests] = useState<GuidanceRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "all" | "pending" | "accepted" | "rejected" | "completed"
  >("all");

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(
    null
  );

  const [meetingLink, setMeetingLink] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [mentorNotes, setMentorNotes] = useState("");

  const fetchRequests = async () => {
    try {
      setLoading(true);

      const res = await api.get("/guidance/alumni");

      setRequests(res.data?.requests || []);
    } catch (error: any) {
      console.error("FETCH ALUMNI GUIDANCE ERROR:", error);

      toast({
        title: "Failed to load requests",
        description: error.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const updateStatus = async (
    requestId: string,
    status: string,
    includeSchedule = false
  ) => {
    try {
      setUpdatingId(requestId);

      const payload: any = {
        status,
      };

      if (includeSchedule) {
        payload.meetingLink = meetingLink;
        payload.scheduledDate = scheduledDate || null;
        payload.mentorNotes = mentorNotes;
      }

      const res = await api.put(`/guidance/${requestId}/status`, payload);

      setRequests((prev) =>
        prev.map((request) =>
          request._id === requestId ? res.data?.request || request : request
        )
      );

      toast({
        title: "Request updated",
        description: `Guidance request marked as ${status}.`,
      });

      setExpandedRequestId(null);
      setMeetingLink("");
      setScheduledDate("");
      setMentorNotes("");

      await fetchRequests();
    } catch (error: any) {
      toast({
        title: "Failed to update request",
        description: error.response?.data?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const openScheduleBox = (request: GuidanceRequest) => {
    if (expandedRequestId === request._id) {
      setExpandedRequestId(null);
      return;
    }

    setExpandedRequestId(request._id);
    setMeetingLink(request.meetingLink || "");
    setScheduledDate("");
    setMentorNotes(request.mentorNotes || "");
  };

  const filteredRequests = useMemo(() => {
    if (activeTab === "all") return requests;

    if (activeTab === "accepted") {
      return requests.filter((r) =>
        ["Accepted", "Scheduled"].includes(r.status || "")
      );
    }

    if (activeTab === "completed") {
      return requests.filter((r) => r.status === "Completed");
    }

    return requests.filter(
      (r) => String(r.status || "").toLowerCase() === activeTab
    );
  }, [requests, activeTab]);

  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === "Pending").length,
    accepted: requests.filter((r) =>
      ["Accepted", "Scheduled"].includes(r.status || "")
    ).length,
    rejected: requests.filter((r) => r.status === "Rejected").length,
    completed: requests.filter((r) => r.status === "Completed").length,
  };

  const renderRequest = (request: GuidanceRequest) => {
    const studentUserId =
      typeof request.studentId === "string"
        ? request.studentId
        : request.studentId?._id;

    const canRespond = request.status === "Pending";

    const canMessage = ["Accepted", "Scheduled", "Completed"].includes(
      request.status || ""
    );

    const isExpanded = expandedRequestId === request._id;

    return (
      <Card key={request._id} className="rounded-3xl border-0 shadow-xl">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <h3 className="text-2xl font-bold">{request.topic}</h3>

                <Badge className={`rounded-xl ${statusColor(request.status)}`}>
                  {request.status || "Pending"}
                </Badge>

                {request.urgency && (
                  <Badge variant="outline" className="rounded-xl">
                    {request.urgency} Priority
                  </Badge>
                )}
              </div>

              <p className="text-muted-foreground leading-7 mb-4">
                {request.description}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground mb-4">
                <p className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-primary" />
                  Student:{" "}
                  {request.studentName || request.studentId?.name || "Student"}
                </p>

                <p className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-primary" />
                  Domain: {request.domain || "Not provided"}
                </p>

                <p className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-primary" />
                  Category: {request.category || "General"}
                </p>

                <p className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Requested: {formatDate(request.createdAt)}
                </p>

                {request.scheduledDate && (
                  <p className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    Scheduled: {formatDate(request.scheduledDate)}
                  </p>
                )}
              </div>

              {request.mentorNotes && (
                <div className="rounded-2xl bg-muted/50 p-4">
                  <p className="font-semibold mb-1">Your Notes</p>
                  <p className="text-sm text-muted-foreground">
                    {request.mentorNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 min-w-[210px]">
              {canRespond && (
                <>
                  <Button
                    className="rounded-2xl"
                    disabled={updatingId === request._id}
                    onClick={() => updateStatus(request._id, "Accepted")}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Accept
                  </Button>

                  <Button
                    variant="destructive"
                    className="rounded-2xl"
                    disabled={updatingId === request._id}
                    onClick={() => updateStatus(request._id, "Rejected")}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </>
              )}

              {["Accepted", "Scheduled"].includes(request.status || "") && (
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => openScheduleBox(request)}
                >
                  <CalendarDays className="h-4 w-4 mr-2" />
                  Schedule
                </Button>
              )}

              {canMessage && studentUserId && (
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() =>
                    navigate(`/alumni/chat?userId=${studentUserId}`)
                  }
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Message
                </Button>
              )}

              {["Accepted", "Scheduled"].includes(request.status || "") && (
                <Button
                  variant="secondary"
                  className="rounded-2xl"
                  onClick={() => updateStatus(request._id, "Completed")}
                >
                  Mark Completed
                </Button>
              )}
            </div>
          </div>

          {isExpanded && (
            <div className="mt-6 pt-6 border-t">
              <h4 className="text-xl font-bold mb-4">Schedule Session</h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                <div className="space-y-2">
                  <Label>Scheduled Date</Label>
                  <Input
                    type="datetime-local"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="h-12 rounded-2xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Meeting Link</Label>
                  <Input
                    value={meetingLink}
                    onChange={(e) => setMeetingLink(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="h-12 rounded-2xl"
                  />
                </div>
              </div>

              <div className="space-y-2 mb-5">
                <Label>Mentor Notes</Label>
                <Textarea
                  value={mentorNotes}
                  onChange={(e) => setMentorNotes(e.target.value)}
                  placeholder="Add notes or preparation instructions for the student."
                  className="min-h-[120px] rounded-2xl resize-none"
                />
              </div>

              <Button
                disabled={updatingId === request._id}
                onClick={() => updateStatus(request._id, "Scheduled", true)}
                className="rounded-2xl"
              >
                {updatingId === request._id ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Save Schedule
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-10 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white p-8 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-3xl bg-white/20 flex items-center justify-center">
                <ClipboardList className="h-10 w-10" />
              </div>

              <div>
                <h1 className="text-4xl font-bold">Guidance Requests</h1>
                <p className="text-white/90 mt-2 text-lg">
                  Review student guidance requests and manage mentorship support.
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={fetchRequests}
              disabled={loading}
              className="rounded-2xl"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Refresh
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mb-8">
          <Button
            onClick={() => setActiveTab("all")}
            variant={activeTab === "all" ? "default" : "outline"}
            className="rounded-2xl"
          >
            All ({counts.all})
          </Button>

          <Button
            onClick={() => setActiveTab("pending")}
            variant={activeTab === "pending" ? "default" : "outline"}
            className="rounded-2xl"
          >
            <Clock className="h-4 w-4 mr-2" />
            Pending ({counts.pending})
          </Button>

          <Button
            onClick={() => setActiveTab("accepted")}
            variant={activeTab === "accepted" ? "default" : "outline"}
            className="rounded-2xl"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Accepted ({counts.accepted})
          </Button>

          <Button
            onClick={() => setActiveTab("rejected")}
            variant={activeTab === "rejected" ? "default" : "outline"}
            className="rounded-2xl"
          >
            <XCircle className="h-4 w-4 mr-2" />
            Rejected ({counts.rejected})
          </Button>

          <Button
            onClick={() => setActiveTab("completed")}
            variant={activeTab === "completed" ? "default" : "outline"}
            className="rounded-2xl"
          >
            Completed ({counts.completed})
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Loading guidance requests...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <Card className="rounded-3xl border-0 shadow-xl">
            <CardHeader className="text-center py-16">
              <ClipboardList className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <CardTitle>No guidance requests found</CardTitle>
              <CardDescription>
                Student requests sent to you will appear here.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="space-y-6">{filteredRequests.map(renderRequest)}</div>
        )}
      </main>
    </div>
  );
};

export default GuidanceRequestsPage;