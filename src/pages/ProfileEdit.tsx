import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { User, Save, X, Plus, Sparkles, Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '@/utils/api';
import { useToast } from '@/hooks/use-toast';

// ── TYPES ──────────────────────────────────────────────────────────────────
interface ProfileType {
  name: string;
  email: string;
  branch: string;
  year: string;
  batch: string;
  domain: string;
  skills: string[];
  interests: string[];
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  bio: string;
  company: string;
  jobRole: string;
  experience: string;
  profileImage: string;
}

interface AnalyticsType {
  profileCompletion?: number;
  trustScore?: number;
  profileStrength?: string;
}

const DEFAULT_PROFILE: ProfileType = {
  name: '', email: '', branch: '', year: '', batch: '',
  domain: '', skills: [], interests: [],
  linkedinUrl: '', githubUrl: '', portfolioUrl: '',
  bio: '', company: '', jobRole: '', experience: '', profileImage: '',
};

// ── COMPONENT ──────────────────────────────────────────────────────────────
const ProfileEdit = () => {
  const { toast } = useToast();

  const [profile, setProfile]     = useState<ProfileType>(DEFAULT_PROFILE);
  const [analytics, setAnalytics] = useState<AnalyticsType>({});
  const [newSkill, setNewSkill]   = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [loading, setLoading]     = useState(false);
  const [fetching, setFetching]   = useState(true);

  // ── FETCH PROFILE ─────────────────────────────────────────────────────────
  const fetchProfile = async () => {
    try {
      setFetching(true);
      const response = await api.get('/profile/me');

      // backend returns { success, profile: {}, analytics: {} }
      const p = response.data?.profile || response.data;
      const a = response.data?.analytics || {};

      setProfile({
        ...DEFAULT_PROFILE,
        ...p,
        skills:    Array.isArray(p?.skills)    ? p.skills    : [],
        interests: Array.isArray(p?.interests) ? p.interests : [],
      });
      setAnalytics(a);
    } catch (err) {
      console.error(err);
      toast({ title: 'Unable to load profile', variant: 'destructive' });
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => { fetchProfile(); }, []);

  // ── SAVE PROFILE ──────────────────────────────────────────────────────────
  const handleSaveProfile = async () => {
    try {
      setLoading(true);
      const response = await api.put('/profile/update', profile);

      const p = response.data?.profile || response.data;
      const a = response.data?.analytics || {};

      setProfile({ ...DEFAULT_PROFILE, ...p,
        skills:    Array.isArray(p?.skills)    ? p.skills    : [],
        interests: Array.isArray(p?.interests) ? p.interests : [],
      });
      setAnalytics(a);

      toast({
        title: 'Profile Updated 🚀',
        description: 'Your profile has been saved successfully.',
      });
    } catch (err) {
      console.error(err);
      toast({ title: 'Unable to save profile', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  // ── SKILL HELPERS ─────────────────────────────────────────────────────────
  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !profile.skills.includes(s)) {
      setProfile((p) => ({ ...p, skills: [...p.skills, s] }));
      setNewSkill('');
    }
  };
  const removeSkill = (skill: string) =>
    setProfile((p) => ({ ...p, skills: p.skills.filter((s) => s !== skill) }));

  const addInterest = () => {
    const s = newInterest.trim();
    if (s && !profile.interests.includes(s)) {
      setProfile((p) => ({ ...p, interests: [...p.interests, s] }));
      setNewInterest('');
    }
  };
  const removeInterest = (interest: string) =>
    setProfile((p) => ({ ...p, interests: p.interests.filter((i) => i !== interest) }));

  const set = (field: keyof ProfileType) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setProfile((p) => ({ ...p, [field]: e.target.value }));

  // ── UI ────────────────────────────────────────────────────────────────────
  if (fetching) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center h-[80vh]">
          <div className="text-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading profile...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-8 max-w-5xl">

        {/* TITLE */}
        <div className="mb-10">
          <div className="flex items-center gap-4 mb-3">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-r from-primary to-purple-600 flex items-center justify-center shadow-lg">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold">Edit Profile</h1>
              <p className="text-muted-foreground text-lg">Personalize your AlumniConnect profile</p>
            </div>
          </div>
        </div>

        {/* ANALYTICS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {[
            { label: 'Profile Completion', value: `${analytics.profileCompletion ?? 0}%`,   color: 'text-primary'       },
            { label: 'Trust Score',        value: analytics.trustScore ?? 0,                color: 'text-green-600'     },
            { label: 'Profile Strength',   value: analytics.profileStrength ?? 'Beginner',  color: 'text-purple-600'    },
          ].map(({ label, value, color }) => (
            <Card key={label} className="rounded-2xl">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-2">{label}</h3>
                <p className={`text-3xl font-bold ${color}`}>{value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* PROFILE CARD */}
        <Card className="shadow-2xl rounded-3xl border-0 overflow-hidden mb-8">

          {/* TOP BANNER */}
          <div className="bg-gradient-to-r from-primary to-purple-600 text-white p-8">
            <div className="flex items-center gap-6">
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt="Profile"
                  className="h-28 w-28 rounded-full object-cover border-4 border-white"
                />
              ) : (
                <div className="h-28 w-28 rounded-full bg-white/20 flex items-center justify-center">
                  <User className="h-14 w-14" />
                </div>
              )}
              <div>
                <h2 className="text-3xl font-bold">{profile.name || 'Your Name'}</h2>
                <p className="text-white/90 mt-2">{profile.domain || 'Student / Alumni'}</p>
              </div>
            </div>
          </div>

          <CardContent className="p-8 space-y-8">

            {/* BASIC INFO */}
            <div>
              <h3 className="text-2xl font-bold mb-6">Basic Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input placeholder="Full Name"  value={profile.name}    onChange={set('name')}    />
                <Input placeholder="Email"      value={profile.email}   onChange={set('email')}   />
                <Input placeholder="Branch"     value={profile.branch}  onChange={set('branch')}  />
                <Input placeholder="Domain"     value={profile.domain}  onChange={set('domain')}  />
                <Input placeholder="Company"    value={profile.company} onChange={set('company')} />
                <Input placeholder="Job Role"   value={profile.jobRole} onChange={set('jobRole')} />
                <Input placeholder="Year"       value={profile.year}    onChange={set('year')}    />
                <Input placeholder="Batch"      value={profile.batch}   onChange={set('batch')}   />
              </div>
            </div>

            {/* BIO */}
            <div>
              <Label className="mb-2 block">Bio</Label>
              <Textarea
                className="rounded-2xl min-h-[140px]"
                value={profile.bio}
                onChange={set('bio')}
                placeholder="Tell us about yourself..."
              />
            </div>

            {/* SKILLS */}
            <div>
              <h3 className="text-xl font-bold mb-4">Skills</h3>
              <div className="flex flex-wrap gap-3 mb-4">
                {profile.skills.map((skill) => (
                  <Badge key={skill}>
                    {skill}
                    <button type="button" onClick={() => removeSkill(skill)} className="ml-2">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-3">
                <Input
                  placeholder="Add skill"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                />
                <Button type="button" onClick={addSkill}><Plus className="h-4 w-4" /></Button>
              </div>
            </div>

            {/* INTERESTS */}
            <div>
              <h3 className="text-xl font-bold mb-4">Interests</h3>
              <div className="flex flex-wrap gap-3 mb-4">
                {profile.interests.map((interest) => (
                  <Badge key={interest} variant="outline">
                    {interest}
                    <button type="button" onClick={() => removeInterest(interest)} className="ml-2">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-3">
                <Input
                  placeholder="Add interest"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addInterest(); } }}
                />
                <Button type="button" onClick={addInterest}><Plus className="h-4 w-4" /></Button>
              </div>
            </div>

            {/* SOCIAL LINKS */}
            <div>
              <h3 className="text-xl font-bold mb-5">Social Links</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <Input placeholder="LinkedIn URL"  value={profile.linkedinUrl}  onChange={set('linkedinUrl')}  />
                <Input placeholder="GitHub URL"    value={profile.githubUrl}    onChange={set('githubUrl')}    />
                <Input placeholder="Portfolio URL" value={profile.portfolioUrl} onChange={set('portfolioUrl')} />
              </div>
            </div>

            {/* SAVE */}
            <div className="flex justify-end gap-4 pt-5">
              <Button variant="outline" onClick={fetchProfile} disabled={loading}>
                Cancel
              </Button>
              <Button onClick={handleSaveProfile} disabled={loading}>
                {loading
                  ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                  : <><Save className="mr-2 h-4 w-4" /> Save Changes</>}
              </Button>
            </div>

          </CardContent>
        </Card>

      </main>
    </div>
  );
};

export default ProfileEdit;