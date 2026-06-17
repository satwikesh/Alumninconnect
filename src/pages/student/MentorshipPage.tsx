import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  User, Search, MessageCircle, Loader2, RefreshCw,
  Brain, Star, CheckCircle, Clock, Users, Send, ChevronRight,
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

const MentorshipPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [mentors, setMentors] = useState<any[]>([]);
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');
  const [sendingId, setSendingId] = useState<string | null>(null);

  const domains = ['All', 'Web Development', 'AI/ML', 'Data Science', 'Cloud', 'Mobile', 'Cybersecurity', 'DevOps'];

  // ========================================
  // FETCH — /users/alumni (FIXED endpoint)
  // ========================================
  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersRes, mentorshipRes] = await Promise.allSettled([
        api.get('/users/alumni'),     // ← FIXED: was /users?role=alumni
        api.get('/mentorship'),
      ]);

      if (usersRes.status === 'fulfilled') {
        const data = usersRes.value.data;
        // Backend returns { success, total, alumni: [...] }
        const list = data?.alumni || data?.users || (Array.isArray(data) ? data : []);
        setMentors(list);
      }

      if (mentorshipRes.status === 'fulfilled') {
        const data = mentorshipRes.value.data;
        const list = data?.mentorships || data?.data || (Array.isArray(data) ? data : []);
        setMyRequests(list);
      }
    } catch (error) {
      console.log('MENTORSHIP PAGE ERROR:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ========================================
  // CHECK IF ALREADY REQUESTED
  // ========================================
  const hasRequested = (alumniId: string) => {
    return myRequests.some((r) => {
      const aId = typeof r.alumni === 'string' ? r.alumni : r.alumni?._id;
      const mId = typeof r.mentor === 'string' ? r.mentor : r.mentor?._id;
      const id = aId || mId;
      return id === alumniId && (r.status === 'Pending' || r.status === 'pending' || r.status === 'Accepted' || r.status === 'accepted');
    });
  };

  // ========================================
  // SEND REQUEST
  // ========================================
  const sendRequest = async (alumniId: string, alumniName: string) => {
    try {
      setSendingId(alumniId);
      await api.post('/mentorship/request', {
        mentorId: alumniId,
        alumniId,
        message: `Hi ${alumniName}, I would like to request mentorship guidance from you.`,
        domain: user?.domain || '',
        mentorshipType: 'General Mentorship',
      });
      toast({ title: 'Request Sent!', description: `Mentorship request sent to ${alumniName}` });
      await fetchData();
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to send request';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setSendingId(null);
    }
  };

  const filteredMentors = useMemo(() => {
    return mentors.filter((m) => {
      const q = searchQuery.toLowerCase();
      const matchSearch = !q ||
        m.name?.toLowerCase().includes(q) ||
        m.domain?.toLowerCase().includes(q) ||
        m.company?.toLowerCase().includes(q) ||
        m.skills?.some((s: string) => s.toLowerCase().includes(q));
      const matchDomain = domainFilter === 'All' || m.domain?.toLowerCase().includes(domainFilter.toLowerCase());
      return matchSearch && matchDomain;
    });
  }, [mentors, searchQuery, domainFilter]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center h-[80vh]">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold">Loading Mentors...</h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 py-6">

        {/* HERO */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white shadow-2xl mb-8 p-8">
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <Brain className="h-8 w-8 text-yellow-300" />
                <Badge className="bg-white/20 border-0 text-white">Alumni Mentorship</Badge>
              </div>
              <h1 className="text-4xl font-bold mb-2">Find Your Mentor</h1>
              <p className="text-white/90 text-lg max-w-xl">
                Connect with expert alumni mentors and accelerate your career growth.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Total Mentors', value: mentors.length },
                { label: 'Available Now', value: mentors.filter(m => m.mentorshipAvailable).length },
                { label: 'My Requests', value: myRequests.length },
                { label: 'Accepted', value: myRequests.filter(r => r.status === 'Accepted' || r.status === 'accepted').length },
              ].map((stat) => (
                <div key={stat.label} className="bg-white/10 rounded-2xl p-4 text-center">
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-white/80 text-sm">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SEARCH + FILTER */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search mentors by name, domain, or skills..."
              className="pl-10 h-12 rounded-xl"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="h-12 rounded-xl border px-4 bg-background text-foreground"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            {domains.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <Button variant="outline" onClick={fetchData}>
            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* MENTOR LIST */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold">
              {filteredMentors.length} Mentor{filteredMentors.length !== 1 ? 's' : ''} Found
            </h2>

            {filteredMentors.length === 0 ? (
              <Card className="border-0 shadow-md">
                <CardContent className="py-16 text-center">
                  <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2">No Mentors Found</h3>
                  <p className="text-muted-foreground">
                    {searchQuery || domainFilter !== 'All'
                      ? 'Try different search terms or filters.'
                      : 'No alumni mentors registered yet.'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredMentors.map((mentor) => {
                const requested = hasRequested(mentor._id);
                const isSending = sendingId === mentor._id;
                return (
                  <Card key={mentor._id} className="border-0 shadow-md hover:shadow-xl transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="h-16 w-16 rounded-full bg-gradient-to-r from-primary to-purple-600 flex items-center justify-center flex-shrink-0">
                          {mentor.profileImage ? (
                            <img src={mentor.profileImage} className="h-16 w-16 rounded-full object-cover" />
                          ) : (
                            <User className="h-8 w-8 text-white" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="text-xl font-bold">{mentor.name}</h3>
                            {mentor.mentorshipAvailable ? (
                              <Badge className="bg-green-100 text-green-700">
                                <CheckCircle className="h-3 w-3 mr-1" /> Available
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                <Clock className="h-3 w-3 mr-1" /> Busy
                              </Badge>
                            )}
                            {mentor.isVerified && <Badge className="bg-blue-100 text-blue-700">Verified</Badge>}
                          </div>
                          <p className="text-muted-foreground mb-2">
                            {mentor.jobRole || 'Alumni'}{mentor.company ? ` at ${mentor.company}` : ''}
                          </p>
                          <div className="flex flex-wrap gap-2 mb-3 text-sm text-muted-foreground">
                            {mentor.domain && <span>📌 {mentor.domain}</span>}
                            {mentor.batch && <span>🎓 Batch {mentor.batch}</span>}
                            {mentor.branch && <span>🏛 {mentor.branch}</span>}
                          </div>
                          {mentor.skills?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-3">
                              {mentor.skills.slice(0, 5).map((s: string) => (
                                <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                              ))}
                              {mentor.skills.length > 5 && (
                                <Badge variant="outline" className="text-xs">+{mentor.skills.length - 5}</Badge>
                              )}
                            </div>
                          )}
                          <div className="flex gap-2 mt-3">
                            <Button
                              size="sm"
                              onClick={() => sendRequest(mentor._id, mentor.name)}
                              disabled={requested || isSending}
                            >
                              {isSending ? (
                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                              ) : (
                                <Send className="h-3 w-3 mr-1" />
                              )}
                              {requested ? 'Requested ✓' : 'Request Mentorship'}
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => navigate(`/student/chat/${mentor._id}`)}>
                              <MessageCircle className="h-3 w-3 mr-1" /> Message
                            </Button>
                          </div>
                        </div>
                        <div className="text-center hidden md:block">
                          <div className="h-14 w-14 rounded-full bg-yellow-50 border-2 border-yellow-200 flex items-center justify-center">
                            <Star className="h-6 w-6 text-yellow-500" />
                          </div>
                          <p className="text-sm font-bold mt-1">{mentor.trustScore || 40}</p>
                          <p className="text-xs text-muted-foreground">Score</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* MY REQUESTS SIDEBAR */}
          <div>
            <Card className="border-0 shadow-md sticky top-6">
              <CardContent className="p-6">
                <h3 className="text-xl font-bold mb-4">My Requests</h3>
                {myRequests.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No mentorship requests sent yet.</p>
                ) : (
                  <div className="space-y-3">
                    {myRequests.map((req) => {
                      const name =
                        req.mentor?.name || req.alumni?.name || req.alumniName || 'Alumni';
                      const status = req.status || 'pending';
                      return (
                        <div key={req._id} className="p-3 rounded-xl border bg-muted/30">
                          <div className="flex items-center justify-between mb-1">
                            <p className="font-semibold text-sm">{name}</p>
                            <Badge className={
                              status === 'accepted' || status === 'Accepted' ? 'bg-green-100 text-green-700' :
                              status === 'rejected' || status === 'Rejected' ? 'bg-red-100 text-red-700' :
                              'bg-yellow-100 text-yellow-700'
                            }>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {req.mentorshipType || 'General Mentorship'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
                <Button className="w-full mt-4" variant="outline" onClick={() => navigate('/student/guidance')}>
                  View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MentorshipPage;