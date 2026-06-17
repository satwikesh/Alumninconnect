import { useEffect, useMemo, useState } from "react";
import api from "@/utils/api";
import { Header } from "@/components/layout/Header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarDays,
  MapPin,
  Video,
  Users,
  Loader2,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Eye,
  UserCheck,
  Mail,
  Clock,
  Link as LinkIcon,
  FileText,
  Tags,
  ClipboardList,
  CalendarPlus,
  Building2,
  ExternalLink,
} from "lucide-react";

const INTERNAL_EVENT = "Internal Event – Create event and post it";
const EXTERNAL_EVENT = "External Event – Post/share outside event";

const eventTypes = [
  "Workshop",
  "Webinar",
  "Networking",
  "Hackathon",
  "Mentorship",
  "Seminar",
  "Placement Drive",
  "Alumni Meet",
  "Career Talk",
  "Technical Session",
];

const eventModes = ["Online", "Offline", "Hybrid"];

const toArray = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const formatDate = (date?: string | null) => {
  if (!date) return "Not provided";
  return new Date(date).toLocaleDateString();
};

interface Attendee {
  _id: string;
  student?: any;
  studentName?: string;
  studentEmail?: string;
  registeredAt?: string;
  attended?: boolean;
  certificateIssued?: boolean;
}

interface EventItem {
  _id: string;
  title: string;
  description: string;
  type: string;
  eventPostingType?: string;
  externalOrganizer?: string;
  externalLink?: string;
  date: string;
  time?: string;
  duration?: number;
  location?: string;
  mode?: string;
  meetingLink?: string;
  maxAttendees?: number;
  registrationDeadline?: string;
  organizerName?: string;
  tags?: string[];
  status?: string;
  totalRegistrations?: number;
  totalSaved?: number;
  attendees?: Attendee[];
  createdAt?: string;
}

const CreateEventPage = () => {
  const params = new URLSearchParams(window.location.search);
  const initialTab = params.get("tab") === "events" ? "events" : "post";

  const [activeTab, setActiveTab] = useState<"post" | "events">(initialTab);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("Workshop");

  const [eventPostingType, setEventPostingType] = useState(INTERNAL_EVENT);
  const [externalOrganizer, setExternalOrganizer] = useState("");
  const [externalLink, setExternalLink] = useState("");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState("60");
  const [mode, setMode] = useState("Online");
  const [location, setLocation] = useState("Online");
  const [meetingLink, setMeetingLink] = useState("");
  const [maxAttendees, setMaxAttendees] = useState("100");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [tags, setTags] = useState("");

  const [loading, setLoading] = useState(false);
  const [myEvents, setMyEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);

  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [attendeesByEvent, setAttendeesByEvent] = useState<
    Record<string, Attendee[]>
  >({});
  const [attendeesLoading, setAttendeesLoading] = useState<
    Record<string, boolean>
  >({});

  const { toast } = useToast();

  const tagPreview = useMemo(() => toArray(tags), [tags]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setType("Workshop");

    setEventPostingType(INTERNAL_EVENT);
    setExternalOrganizer("");
    setExternalLink("");

    setDate("");
    setTime("");
    setDuration("60");
    setMode("Online");
    setLocation("Online");
    setMeetingLink("");
    setMaxAttendees("100");
    setRegistrationDeadline("");
    setTags("");
  };

  const fetchMyEvents = async () => {
    try {
      setEventsLoading(true);

      const res = await api.get("/events/my-events");

      setMyEvents(res.data?.events || []);
    } catch (err: any) {
      console.error("FETCH MY EVENTS ERROR:", err);

      toast({
        title: "Failed to load events",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setEventsLoading(false);
    }
  };

  const fetchAttendees = async (eventId: string) => {
    try {
      setAttendeesLoading((prev) => ({ ...prev, [eventId]: true }));

      const res = await api.get(`/events/${eventId}/attendees`);

      setAttendeesByEvent((prev) => ({
        ...prev,
        [eventId]: res.data?.attendees || [],
      }));
    } catch (err: any) {
      console.error("FETCH ATTENDEES ERROR:", err);

      toast({
        title: "Failed to load attendees",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setAttendeesLoading((prev) => ({ ...prev, [eventId]: false }));
    }
  };

  const toggleAttendees = async (eventId: string) => {
    if (expandedEventId === eventId) {
      setExpandedEventId(null);
      return;
    }

    setExpandedEventId(eventId);

    if (!attendeesByEvent[eventId]) {
      await fetchAttendees(eventId);
    }
  };

  const deleteEvent = async (eventId: string) => {
    const confirmed = window.confirm("Are you sure you want to delete this event?");
    if (!confirmed) return;

    try {
      await api.delete(`/events/${eventId}`);

      setMyEvents((prev) => prev.filter((event) => event._id !== eventId));

      toast({
        title: "Event deleted",
        description: "The event has been removed successfully.",
      });
    } catch (err: any) {
      console.error("DELETE EVENT ERROR:", err);

      toast({
        title: "Failed to delete event",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    }
  };

  const submit = async () => {
    if (!title.trim() || !description.trim() || !date) {
      toast({
        title: "Missing fields",
        description: "Please fill event title, description, and date.",
        variant: "destructive",
      });
      return;
    }

    if (eventPostingType === EXTERNAL_EVENT && !externalLink.trim()) {
      toast({
        title: "External link required",
        description: "Please add the outside event registration link.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      await api.post("/events", {
        title: title.trim(),
        description: description.trim(),
        type,

        eventPostingType,
        externalOrganizer: externalOrganizer.trim(),
        externalLink: externalLink.trim(),

        date,
        time,
        duration: Number(duration) || 60,
        mode,
        location: location.trim() || "Online",
        meetingLink: meetingLink.trim(),
        maxAttendees: Number(maxAttendees) || 100,
        registrationDeadline: registrationDeadline || null,
        tags: toArray(tags),
      });

      toast({
        title: "Event posted successfully",
        description:
          eventPostingType === EXTERNAL_EVENT
            ? "External event is now visible to students."
            : "Students can now register for this internal event.",
      });

      resetForm();
      await fetchMyEvents();
      openTab("events");
    } catch (err: any) {
      console.error("CREATE EVENT ERROR:", err);

      toast({
        title: "Failed to post event",
        description:
          err.response?.data?.message ||
          "Server error. Please check backend terminal.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const openTab = (tab: "post" | "events") => {
    setActiveTab(tab);

    window.history.replaceState(
      null,
      "",
      tab === "events"
        ? "/alumni/create-event?tab=events"
        : "/alumni/create-event"
    );
  };

  useEffect(() => {
    fetchMyEvents();
  }, []);

  const totalInternal = myEvents.filter(
    (event) => event.eventPostingType !== EXTERNAL_EVENT
  ).length;

  const totalExternal = myEvents.filter(
    (event) => event.eventPostingType === EXTERNAL_EVENT
  ).length;

  const totalRegistrations = myEvents.reduce(
    (acc, event) => acc + (event.totalRegistrations || 0),
    0
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-10 rounded-3xl overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white shadow-2xl">
          <div className="p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <div className="flex items-center gap-4 mb-5">
                  <div className="h-20 w-20 rounded-3xl bg-white/20 flex items-center justify-center">
                    <CalendarPlus className="h-10 w-10" />
                  </div>

                  <div>
                    <h1 className="text-4xl md:text-5xl font-bold">
                      Alumni Events
                    </h1>
                    <p className="text-white/90 mt-2 text-lg">
                      Create internal events or share external opportunities with students.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Badge className="bg-white/20 border-0 text-white">
                    Posted Events: {myEvents.length}
                  </Badge>

                  <Badge className="bg-white/20 border-0 text-white">
                    Internal: {totalInternal}
                  </Badge>

                  <Badge className="bg-white/20 border-0 text-white">
                    External: {totalExternal}
                  </Badge>

                  <Badge className="bg-white/20 border-0 text-white">
                    Registrations: {totalRegistrations}
                  </Badge>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 w-full lg:w-[350px]">
                <h3 className="font-bold text-2xl mb-5">Event Workflow</h3>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <CalendarPlus className="h-5 w-5" />
                    <span>Create or share event</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Users className="h-5 w-5" />
                    <span>Students save or register</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Track internal registrations</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <Button
            onClick={() => openTab("post")}
            variant={activeTab === "post" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <CalendarPlus className="h-4 w-4 mr-2" />
            Post Event
          </Button>

          <Button
            onClick={() => openTab("events")}
            variant={activeTab === "events" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <ClipboardList className="h-4 w-4 mr-2" />
            Posted Events & Registrations
          </Button>
        </div>

        {activeTab === "post" && (
          <Card className="shadow-2xl rounded-3xl border-0">
            <CardHeader>
              <CardTitle className="text-3xl">Post Event</CardTitle>
              <CardDescription className="text-base">
                Post an internal AlumniConnect event or share an external event opportunity.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-8">
              <div className="space-y-3">
                <Label>Event Posting Type *</Label>

                <select
                  value={eventPostingType}
                  onChange={(e) => setEventPostingType(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-input bg-background px-4"
                >
                  <option value={INTERNAL_EVENT}>
                    Internal Event – Create event and post it
                  </option>

                  <option value={EXTERNAL_EVENT}>
                    External Event – Post/share outside event
                  </option>
                </select>

                <p className="text-xs text-muted-foreground">
                  Choose Internal if you are hosting the event inside AlumniConnect. Choose External if you are sharing an outside event link.
                </p>
              </div>

              <div className="space-y-3">
                <Label>Event Title *</Label>

                <div className="relative">
                  <CalendarDays className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />

                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      eventPostingType === EXTERNAL_EVENT
                        ? "Google AI Webinar"
                        : "Data Science Career Talk"
                    }
                    className="pl-11 h-12 rounded-2xl"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label>Description *</Label>

                <div className="relative">
                  <FileText className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />

                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the event, topic, speaker, and what students will learn."
                    className="pl-11 min-h-[140px] rounded-2xl resize-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <Label>Event Type</Label>

                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full h-12 rounded-2xl border border-input bg-background px-4"
                  >
                    {eventTypes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <Label>Mode</Label>

                  <select
                    value={mode}
                    onChange={(e) => {
                      setMode(e.target.value);

                      if (e.target.value === "Online") {
                        setLocation("Online");
                      }
                    }}
                    className="w-full h-12 rounded-2xl border border-input bg-background px-4"
                  >
                    {eventModes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-3">
                  <Label>Max Attendees</Label>

                  <div className="relative">
                    <Users className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />

                    <Input
                      type="number"
                      value={maxAttendees}
                      onChange={(e) => setMaxAttendees(e.target.value)}
                      disabled={eventPostingType === EXTERNAL_EVENT}
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>

                  {eventPostingType === EXTERNAL_EVENT && (
                    <p className="text-xs text-muted-foreground">
                      External event registration is handled outside AlumniConnect.
                    </p>
                  )}
                </div>
              </div>

              {eventPostingType === EXTERNAL_EVENT && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <Label>External Organizer / Company</Label>

                    <Input
                      value={externalOrganizer}
                      onChange={(e) => setExternalOrganizer(e.target.value)}
                      placeholder="Google, Microsoft, IEEE, AWS, TCS..."
                      className="h-12 rounded-2xl"
                    />
                  </div>

                  <div className="space-y-3">
                    <Label>External Event Link *</Label>

                    <Input
                      value={externalLink}
                      onChange={(e) => setExternalLink(e.target.value)}
                      placeholder="https://event-registration-link.com"
                      className="h-12 rounded-2xl"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="space-y-3">
                  <Label>Date *</Label>

                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="h-12 rounded-2xl"
                  />
                </div>

                <div className="space-y-3">
                  <Label>Time</Label>

                  <Input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="h-12 rounded-2xl"
                  />
                </div>

                <div className="space-y-3">
                  <Label>Duration</Label>

                  <Input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="60"
                    className="h-12 rounded-2xl"
                  />
                </div>

                <div className="space-y-3">
                  <Label>Registration Deadline</Label>

                  <Input
                    type="date"
                    value={registrationDeadline}
                    onChange={(e) => setRegistrationDeadline(e.target.value)}
                    disabled={eventPostingType === EXTERNAL_EVENT}
                    className="h-12 rounded-2xl"
                  />

                  {eventPostingType === EXTERNAL_EVENT && (
                    <p className="text-xs text-muted-foreground">
                      Use the external link deadline details in description if needed.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Location</Label>

                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />

                    <Input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Online / Seminar Hall / Auditorium"
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>
                    {eventPostingType === EXTERNAL_EVENT
                      ? "Optional Meeting / Info Link"
                      : "Meeting Link"}
                  </Label>

                  <div className="relative">
                    <LinkIcon className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />

                    <Input
                      value={meetingLink}
                      onChange={(e) => setMeetingLink(e.target.value)}
                      placeholder="https://meet.google.com/..."
                      className="pl-11 h-12 rounded-2xl"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label>Tags</Label>

                <div className="relative">
                  <Tags className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />

                  <Input
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="career, data science, placement, webinar"
                    className="pl-11 h-12 rounded-2xl"
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  Separate tags with commas.
                </p>

                {tagPreview.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {tagPreview.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="rounded-xl"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button
                  onClick={submit}
                  disabled={loading}
                  className="h-12 rounded-2xl px-8 text-base font-semibold"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Posting...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5" />
                      Post Event
                    </span>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  disabled={loading}
                  className="h-12 rounded-2xl px-8 text-base font-semibold"
                >
                  Clear Form
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === "events" && (
          <Card className="shadow-2xl rounded-3xl border-0">
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle className="text-3xl">
                    Posted Events & Registrations
                  </CardTitle>

                  <CardDescription className="text-base mt-2">
                    View events posted by you and manage internal registrations.
                  </CardDescription>
                </div>

                <Button
                  variant="outline"
                  onClick={fetchMyEvents}
                  disabled={eventsLoading}
                  className="rounded-2xl"
                >
                  {eventsLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4 mr-2" />
                  )}
                  Refresh
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {eventsLoading ? (
                <div className="text-center py-16">
                  <Loader2 className="h-10 w-10 animate-spin mx-auto text-primary mb-4" />
                  <p className="text-muted-foreground">
                    Loading your events...
                  </p>
                </div>
              ) : myEvents.length === 0 ? (
                <div className="text-center py-16">
                  <CalendarDays className="h-16 w-16 mx-auto text-muted-foreground mb-4" />

                  <h3 className="text-2xl font-bold mb-2">
                    No events posted yet
                  </h3>

                  <p className="text-muted-foreground mb-6">
                    Post your first internal or external event for students.
                  </p>

                  <Button onClick={() => openTab("post")} className="rounded-2xl">
                    Post Event
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  {myEvents.map((event) => {
                    const isExpanded = expandedEventId === event._id;
                    const attendees = attendeesByEvent[event._id] || [];
                    const attendeeCount =
                      event.totalRegistrations || event.attendees?.length || 0;
                    const isExternal = event.eventPostingType === EXTERNAL_EVENT;

                    return (
                      <div
                        key={event._id}
                        className="rounded-3xl border bg-background p-6 shadow-sm"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                          <div className="flex-1">
                            <div className="flex flex-wrap items-center gap-3 mb-3">
                              <h3 className="text-2xl font-bold">
                                {event.title}
                              </h3>

                              <Badge className="rounded-xl">{event.type}</Badge>

                              <Badge
                                variant={isExternal ? "outline" : "secondary"}
                                className="rounded-xl"
                              >
                                {isExternal ? "External Event" : "Internal Event"}
                              </Badge>

                              <Badge variant="secondary" className="rounded-xl">
                                {event.status || "Upcoming"}
                              </Badge>
                            </div>

                            <p className="text-muted-foreground leading-7 mb-4 line-clamp-2">
                              {event.description}
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground">
                              <p className="flex items-center gap-2">
                                <CalendarDays className="h-4 w-4" />
                                {formatDate(event.date)}
                              </p>

                              <p className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                {event.time || "Time not provided"}
                              </p>

                              <p className="flex items-center gap-2">
                                {event.mode === "Online" ? (
                                  <Video className="h-4 w-4" />
                                ) : (
                                  <MapPin className="h-4 w-4" />
                                )}
                                {event.mode} • {event.location || "Online"}
                              </p>

                              <p className="flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                {isExternal
                                  ? "Registration: External"
                                  : `Registered: ${attendeeCount}/${
                                      event.maxAttendees || 100
                                    }`}
                              </p>

                              <p className="flex items-center gap-2">
                                <Building2 className="h-4 w-4" />
                                Saved by: {event.totalSaved || 0}
                              </p>

                              {isExternal && event.externalOrganizer && (
                                <p className="flex items-center gap-2">
                                  <Building2 className="h-4 w-4" />
                                  External Organizer: {event.externalOrganizer}
                                </p>
                              )}
                            </div>

                            {event.tags && event.tags.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-4">
                                {event.tags.map((tag) => (
                                  <Badge
                                    key={tag}
                                    variant="outline"
                                    className="rounded-xl capitalize"
                                  >
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row lg:flex-col gap-3">
                            {isExternal ? (
                              <Button
                                variant="outline"
                                className="rounded-2xl"
                                disabled={!event.externalLink}
                                onClick={() =>
                                  window.open(event.externalLink, "_blank")
                                }
                              >
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Open External Link
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                className="rounded-2xl"
                                onClick={() => toggleAttendees(event._id)}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                {isExpanded
                                  ? "Hide Attendees"
                                  : "View Attendees"}
                              </Button>
                            )}

                            <Button
                              variant="destructive"
                              className="rounded-2xl"
                              onClick={() => deleteEvent(event._id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </div>

                        {isExpanded && !isExternal && (
                          <div className="mt-6 pt-6 border-t">
                            <h4 className="text-xl font-bold mb-4">
                              Registered Students
                            </h4>

                            {attendeesLoading[event._id] ? (
                              <div className="py-8 text-center">
                                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                              </div>
                            ) : attendees.length === 0 ? (
                              <div className="rounded-2xl bg-muted/40 p-6 text-center">
                                <Users className="h-10 w-10 mx-auto text-muted-foreground mb-3" />

                                <p className="font-semibold">
                                  No registrations yet
                                </p>

                                <p className="text-sm text-muted-foreground">
                                  Student registrations will appear here.
                                </p>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                {attendees.map((attendee) => (
                                  <div
                                    key={attendee._id}
                                    className="rounded-2xl border p-5 bg-muted/20"
                                  >
                                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                                      <div>
                                        <h5 className="text-lg font-bold flex items-center gap-2">
                                          <UserCheck className="h-5 w-5 text-primary" />
                                          {attendee.studentName ||
                                            attendee.student?.name ||
                                            "Student"}
                                        </h5>

                                        <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                                          <Mail className="h-4 w-4" />
                                          {attendee.studentEmail ||
                                            attendee.student?.email ||
                                            "Email not provided"}
                                        </p>

                                        <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                                          <Clock className="h-4 w-4" />
                                          Registered:{" "}
                                          {formatDate(attendee.registeredAt)}
                                        </p>
                                      </div>

                                      <div className="flex flex-wrap gap-2">
                                        <Badge className="rounded-xl">
                                          {attendee.attended
                                            ? "Attended"
                                            : "Not Attended"}
                                        </Badge>

                                        <Badge
                                          variant="secondary"
                                          className="rounded-xl"
                                        >
                                          Certificate:{" "}
                                          {attendee.certificateIssued
                                            ? "Issued"
                                            : "Not Issued"}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default CreateEventPage;