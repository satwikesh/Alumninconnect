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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarDays,
  Search,
  MapPin,
  Video,
  Users,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Share2,
  Clock,
  ExternalLink,
  CalendarCheck,
  CalendarX,
} from "lucide-react";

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
  organizer?: any;
  organizerName?: string;
  tags?: string[];
  status?: string;
  isSaved?: boolean;
  isRegistered?: boolean;
  totalSaved?: number;
  totalRegistrations?: number;
  attendees?: any[];
  createdAt?: string;
}

const INTERNAL_EVENT = "Internal Event – Create event and post it";
const EXTERNAL_EVENT = "External Event – Post/share outside event";

const formatDate = (date?: string | null) => {
  if (!date) return "Not provided";
  return new Date(date).toLocaleDateString();
};

const isPastEvent = (date?: string) => {
  if (!date) return false;

  const eventDate = new Date(date);
  const today = new Date();

  eventDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return eventDate < today;
};

const EventsPage = () => {
  const [activeTab, setActiveTab] = useState<
    "all" | "saved" | "registered" | "past"
  >("all");

  const [events, setEvents] = useState<EventItem[]>([]);
  const [savedEvents, setSavedEvents] = useState<EventItem[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<EventItem[]>([]);

  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");

  const [savingEventId, setSavingEventId] = useState<string | null>(null);
  const [registeringEventId, setRegisteringEventId] = useState<string | null>(
    null
  );

  const { toast } = useToast();

  const fetchAllEvents = async () => {
    try {
      setLoading(true);

      const res = await api.get("/events");

      setEvents(res.data?.events || []);
    } catch (err: any) {
      console.error("FETCH EVENTS ERROR:", err);

      toast({
        title: "Failed to load events",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedEvents = async () => {
    try {
      const res = await api.get("/events/saved");
      setSavedEvents(res.data?.events || []);
    } catch (err) {
      console.error("FETCH SAVED EVENTS ERROR:", err);
    }
  };

  const fetchRegisteredEvents = async () => {
    try {
      const res = await api.get("/events/registered");
      setRegisteredEvents(res.data?.events || []);
    } catch (err) {
      console.error("FETCH REGISTERED EVENTS ERROR:", err);
    }
  };

  const refreshAll = async () => {
    await Promise.all([
      fetchAllEvents(),
      fetchSavedEvents(),
      fetchRegisteredEvents(),
    ]);
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const filteredEvents = useMemo(() => {
    let source: EventItem[] = [];

    if (activeTab === "saved") {
      source = savedEvents;
    } else if (activeTab === "registered") {
      source = registeredEvents;
    } else if (activeTab === "past") {
      source = events.filter(
        (event) => isPastEvent(event.date) || event.status === "Completed"
      );
    } else {
      source = events.filter(
        (event) => !isPastEvent(event.date) && event.status !== "Completed"
      );
    }

    if (!keyword.trim()) return source;

    const q = keyword.toLowerCase();

    return source.filter((event) => {
      return (
        event.title?.toLowerCase().includes(q) ||
        event.description?.toLowerCase().includes(q) ||
        event.type?.toLowerCase().includes(q) ||
        event.mode?.toLowerCase().includes(q) ||
        event.location?.toLowerCase().includes(q) ||
        event.externalOrganizer?.toLowerCase().includes(q) ||
        event.organizerName?.toLowerCase().includes(q) ||
        event.tags?.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [activeTab, events, savedEvents, registeredEvents, keyword]);

  const updateEventInLists = (
    eventId: string,
    changes: Partial<EventItem>
  ) => {
    const update = (event: EventItem) =>
      event._id === eventId ? { ...event, ...changes } : event;

    setEvents((prev) => prev.map(update));
    setSavedEvents((prev) => prev.map(update));
    setRegisteredEvents((prev) => prev.map(update));
  };

  const saveEvent = async (eventId: string) => {
    try {
      setSavingEventId(eventId);

      const res = await api.post(`/events/${eventId}/save`);

      const isSaved = Boolean(res.data?.saved);
      const totalSaved = Number(res.data?.totalSaved || 0);

      updateEventInLists(eventId, {
        isSaved,
        totalSaved,
      });

      if (isSaved) {
        const eventToSave =
          events.find((event) => event._id === eventId) ||
          savedEvents.find((event) => event._id === eventId);

        if (eventToSave) {
          setSavedEvents((prev) => {
            const exists = prev.some((event) => event._id === eventId);

            if (exists) {
              return prev.map((event) =>
                event._id === eventId
                  ? { ...event, isSaved: true, totalSaved }
                  : event
              );
            }

            return [{ ...eventToSave, isSaved: true, totalSaved }, ...prev];
          });
        }
      } else {
        setSavedEvents((prev) =>
          prev.filter((event) => event._id !== eventId)
        );
      }

      toast({
        title: isSaved ? "Event saved" : "Event removed",
        description: isSaved
          ? "You can view this under Saved Events."
          : "Event removed from Saved Events.",
      });

      await fetchSavedEvents();
      await fetchAllEvents();
    } catch (err: any) {
      console.error("SAVE EVENT ERROR:", err);

      toast({
        title: "Failed to save event",
        description: err.response?.data?.message || "Please check backend.",
        variant: "destructive",
      });
    } finally {
      setSavingEventId(null);
    }
  };

  const registerEvent = async (event: EventItem) => {
    try {
      setRegisteringEventId(event._id);

      const res = await api.post(`/events/${event._id}/register`);

      updateEventInLists(event._id, {
        isRegistered: true,
        totalRegistrations:
          res.data?.totalRegistrations || (event.totalRegistrations || 0) + 1,
      });

      setRegisteredEvents((prev) => {
        const exists = prev.some((item) => item._id === event._id);
        if (exists) return prev;

        return [{ ...event, isRegistered: true }, ...prev];
      });

      toast({
        title: "Registered successfully",
        description: "You can view this under Registered Events.",
      });

      await fetchRegisteredEvents();
      await fetchAllEvents();
    } catch (err: any) {
      console.error("REGISTER EVENT ERROR:", err);

      const message = err.response?.data?.message || "Please check backend.";

      toast({
        title:
          message === "Already registered"
            ? "Already registered"
            : "Failed to register",
        description: message,
        variant: message === "Already registered" ? "default" : "destructive",
      });
    } finally {
      setRegisteringEventId(null);
    }
  };

  const shareEvent = async (event: EventItem) => {
    const text = `${event.title} - ${formatDate(event.date)} ${
      event.time || ""
    }`;

    try {
      await navigator.clipboard.writeText(text);

      toast({
        title: "Event copied",
        description: "Event details copied to clipboard.",
      });
    } catch {
      toast({
        title: "Share",
        description: text,
      });
    }
  };

  const renderEventCard = (event: EventItem) => {
    const isSaved = Boolean(event.isSaved);
    const isRegistered = Boolean(event.isRegistered);
    const past = isPastEvent(event.date) || event.status === "Completed";

    const isExternal = event.eventPostingType === EXTERNAL_EVENT;
    const sourceLabel = isExternal ? "External Event" : "Internal Event";

    const organizer =
      event.externalOrganizer ||
      event.organizerName ||
      event.organizer?.name ||
      "Alumni";

    return (
      <Card
        key={event._id}
        className="rounded-3xl shadow-lg border-0 overflow-hidden"
      >
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <h3 className="text-2xl font-bold">{event.title}</h3>

                <Badge className="rounded-xl">{event.type || "Event"}</Badge>

                <Badge
                  variant={isExternal ? "outline" : "secondary"}
                  className="rounded-xl"
                >
                  {sourceLabel}
                </Badge>

                <Badge
                  variant={past ? "outline" : "secondary"}
                  className="rounded-xl"
                >
                  {past ? "Past" : event.status || "Upcoming"}
                </Badge>

                {isRegistered && !isExternal && (
                  <Badge variant="secondary" className="rounded-xl">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Registered
                  </Badge>
                )}

                {isSaved && (
                  <Badge variant="outline" className="rounded-xl">
                    <BookmarkCheck className="h-3 w-3 mr-1" />
                    Saved
                  </Badge>
                )}
              </div>

              <p className="text-muted-foreground leading-7 mb-4 line-clamp-3">
                {event.description}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-muted-foreground mb-4">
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
                  {event.mode || "Online"} • {event.location || "Online"}
                </p>

                <p className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  {isExternal
                    ? "Registration: External"
                    : `Registered: ${event.totalRegistrations || 0}/${
                        event.maxAttendees || 100
                      }`}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                {event.tags?.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="rounded-xl capitalize"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>

              <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4" />
                  Saved by {event.totalSaved || 0}
                </span>

                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Organizer: {organizer}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 min-w-[210px]">
              <Button
                variant={isSaved ? "default" : "outline"}
                className="rounded-2xl"
                disabled={savingEventId === event._id}
                onClick={() => saveEvent(event._id)}
              >
                {savingEventId === event._id ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : isSaved ? (
                  <BookmarkCheck className="h-4 w-4 mr-2" />
                ) : (
                  <Bookmark className="h-4 w-4 mr-2" />
                )}
                {isSaved ? "Saved" : "Save Event"}
              </Button>

              {isExternal ? (
                <Button
                  className="rounded-2xl"
                  disabled={!event.externalLink}
                  onClick={() => window.open(event.externalLink, "_blank")}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Register Externally
                </Button>
              ) : (
                <Button
                  className="rounded-2xl"
                  disabled={
                    isRegistered || past || registeringEventId === event._id
                  }
                  onClick={() => registerEvent(event)}
                >
                  {registeringEventId === event._id ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : isRegistered ? (
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                  ) : (
                    <CalendarCheck className="h-4 w-4 mr-2" />
                  )}
                  {isRegistered ? "Registered" : past ? "Closed" : "Register"}
                </Button>
              )}

              {!isExternal && event.meetingLink && (
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => window.open(event.meetingLink, "_blank")}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Link
                </Button>
              )}

              <Button
                variant="ghost"
                className="rounded-2xl"
                onClick={() => shareEvent(event)}
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const savedCount = savedEvents.length;
  const registeredCount = registeredEvents.length;

  const pastCount = events.filter(
    (event) => isPastEvent(event.date) || event.status === "Completed"
  ).length;

  const allCount = events.filter(
    (event) => !isPastEvent(event.date) && event.status !== "Completed"
  ).length;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-10 rounded-3xl overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-700 text-white shadow-2xl">
          <div className="p-8 md:p-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div>
                <div className="flex items-center gap-4 mb-5">
                  <div className="h-20 w-20 rounded-3xl bg-white/20 flex items-center justify-center">
                    <CalendarDays className="h-10 w-10" />
                  </div>

                  <div>
                    <h1 className="text-4xl md:text-5xl font-bold">
                      Student Events
                    </h1>
                    <p className="text-white/90 mt-2 text-lg">
                      Discover internal alumni events and external opportunities shared by alumni.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Badge className="bg-white/20 border-0 text-white">
                    All Events: {allCount}
                  </Badge>
                  <Badge className="bg-white/20 border-0 text-white">
                    Saved: {savedCount}
                  </Badge>
                  <Badge className="bg-white/20 border-0 text-white">
                    Registered: {registeredCount}
                  </Badge>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 w-full lg:w-[350px]">
                <h3 className="font-bold text-2xl mb-4">Event Flow</h3>

                <div className="space-y-3">
                  <p className="flex items-center gap-3">
                    <Search className="h-5 w-5" />
                    Explore internal and external events
                  </p>

                  <p className="flex items-center gap-3">
                    <BookmarkCheck className="h-5 w-5" />
                    Save events for later
                  </p>

                  <p className="flex items-center gap-3">
                    <CalendarCheck className="h-5 w-5" />
                    Register internally or externally
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SEARCH */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 h-5 w-5 text-muted-foreground" />

            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search by event title, type, location, organizer, or tag..."
              className="pl-12 h-12 rounded-2xl"
            />
          </div>

          <Button
            variant="outline"
            onClick={refreshAll}
            disabled={loading}
            className="h-12 rounded-2xl px-6"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Refresh
          </Button>
        </div>

        {/* TABS */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <Button
            onClick={() => setActiveTab("all")}
            variant={activeTab === "all" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <CalendarDays className="h-4 w-4 mr-2" />
            All Events ({allCount})
          </Button>

          <Button
            onClick={() => setActiveTab("saved")}
            variant={activeTab === "saved" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <BookmarkCheck className="h-4 w-4 mr-2" />
            Saved Events ({savedCount})
          </Button>

          <Button
            onClick={() => setActiveTab("registered")}
            variant={activeTab === "registered" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Registered Events ({registeredCount})
          </Button>

          <Button
            onClick={() => setActiveTab("past")}
            variant={activeTab === "past" ? "default" : "outline"}
            className="h-12 rounded-2xl px-6 font-semibold"
          >
            <CalendarX className="h-4 w-4 mr-2" />
            Past Events ({pastCount})
          </Button>
        </div>

        {/* LIST */}
        {loading ? (
          <div className="text-center py-20">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Loading events...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <Card className="rounded-3xl shadow-lg border-0">
            <CardHeader className="text-center py-16">
              <CalendarDays className="h-16 w-16 mx-auto text-muted-foreground mb-4" />

              <CardTitle className="text-2xl">
                {activeTab === "saved"
                  ? "No saved events yet"
                  : activeTab === "registered"
                  ? "No registered events yet"
                  : activeTab === "past"
                  ? "No past events"
                  : "No events found"}
              </CardTitle>

              <CardDescription className="text-base">
                {activeTab === "saved"
                  ? "Click Save Event on any event to view it here."
                  : activeTab === "registered"
                  ? "Register for internal events to track them here."
                  : activeTab === "past"
                  ? "Completed events will appear here."
                  : "Events posted by alumni will appear here."}
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="space-y-6">{filteredEvents.map(renderEventCard)}</div>
        )}
      </main>
    </div>
  );
};

export default EventsPage;