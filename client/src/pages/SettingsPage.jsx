import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { authAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import { User, Lock, Bell, Palette, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    timezone: user?.timezone || 'UTC',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [settings, setSettings] = useState(user?.settings || {
    theme: 'system',
    notifications: true,
    dailyBriefing: true,
  });

  const profileMutation = useMutation({
    mutationFn: (data) => authAPI.updateProfile(data),
    onSuccess: ({ data }) => {
      updateUser(data.user);
      toast.success('Profile updated!');
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Update failed'),
  });

  const passwordMutation = useMutation({
    mutationFn: (data) => authAPI.changePassword(data),
    onSuccess: () => {
      toast.success('Password changed!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Password change failed'),
  });

  const settingsMutation = useMutation({
    mutationFn: (s) => authAPI.updateProfile({ settings: s }),
    onSuccess: ({ data }) => { updateUser(data.user); toast.success('Settings saved!'); },
  });

  const handleProfileSave = (e) => {
    e.preventDefault();
    profileMutation.mutate(profileForm);
  };

  const handlePasswordSave = (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (passwordForm.newPassword.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }
    passwordMutation.mutate({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
  };

  const TABS = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'preferences', label: 'Preferences', icon: Palette },
  ];

  return (
    <div className="space-y-5 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Settings</h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Manage your account and preferences</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b" style={{ borderColor: 'var(--border)' }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px"
            style={{
              color: activeTab === id ? 'var(--aura)' : 'var(--text-secondary)',
              borderColor: activeTab === id ? 'var(--aura)' : 'transparent',
            }}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="card p-6">
          {/* Avatar */}
          <div className="flex items-center gap-4 mb-6">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-semibold text-white"
              style={{ background: user?.presenceColor || 'var(--aura)' }}
            >
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}
              </p>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Full name</label>
              <input
                className="input-base"
                value={profileForm.name}
                onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Bio</label>
              <textarea
                className="input-base resize-none"
                rows={3}
                placeholder="Tell us about yourself..."
                value={profileForm.bio}
                onChange={e => setProfileForm(f => ({ ...f, bio: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Timezone</label>
              <select
                className="input-base"
                value={profileForm.timezone}
                onChange={e => setProfileForm(f => ({ ...f, timezone: e.target.value }))}
              >
                {['UTC','America/New_York','America/Los_Angeles','America/Chicago','Europe/London',
                  'Europe/Paris','Asia/Kolkata','Asia/Tokyo','Australia/Sydney'].map(tz => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="btn-primary flex items-center gap-2"
              disabled={profileMutation.isPending}
            >
              <Save size={14} />
              {profileMutation.isPending ? 'Saving...' : 'Save profile'}
            </button>
          </form>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="card p-6">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Change password</h2>
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Current password</label>
              <input
                type="password"
                className="input-base"
                placeholder="••••••••"
                value={passwordForm.currentPassword}
                onChange={e => setPasswordForm(f => ({ ...f, currentPassword: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>New password</label>
              <input
                type="password"
                className="input-base"
                placeholder="Min 6 characters"
                value={passwordForm.newPassword}
                onChange={e => setPasswordForm(f => ({ ...f, newPassword: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Confirm new password</label>
              <input
                type="password"
                className="input-base"
                placeholder="••••••••"
                value={passwordForm.confirmPassword}
                onChange={e => setPasswordForm(f => ({ ...f, confirmPassword: e.target.value }))}
              />
            </div>
            <button
              type="submit"
              className="btn-primary flex items-center gap-2"
              disabled={passwordMutation.isPending}
            >
              <Lock size={14} />
              {passwordMutation.isPending ? 'Changing...' : 'Change password'}
            </button>
          </form>
        </div>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="card p-6 space-y-5">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>App preferences</h2>

          {[
            { key: 'notifications', label: 'Push notifications', desc: 'Get notified about due tasks and reminders' },
            { key: 'dailyBriefing', label: 'Daily AI briefing', desc: 'Receive a personalized morning briefing from Aura AI' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{desc}</p>
              </div>
              <button
                className="w-12 h-6 rounded-full transition-all flex-shrink-0 relative"
                style={{ background: settings[key] ? 'var(--aura)' : 'var(--bg-secondary)' }}
                onClick={() => setSettings(s => ({ ...s, [key]: !s[key] }))}
              >
                <div
                  className="absolute top-1 w-4 h-4 bg-white rounded-full transition-all"
                  style={{ left: settings[key] ? '26px' : '4px' }}
                />
              </button>
            </div>
          ))}

          <div>
            <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>Theme</p>
            <div className="flex gap-2">
              {['system', 'dark', 'light'].map(t => (
                <button
                  key={t}
                  className="px-4 py-2 rounded-xl text-sm font-medium transition-all"
                  style={{
                    background: settings.theme === t ? 'var(--aura)' : 'var(--bg-secondary)',
                    color: settings.theme === t ? '#fff' : 'var(--text-secondary)',
                    border: '1px solid var(--border)',
                  }}
                  onClick={() => setSettings(s => ({ ...s, theme: t }))}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <button
            className="btn-primary flex items-center gap-2"
            onClick={() => settingsMutation.mutate(settings)}
            disabled={settingsMutation.isPending}
          >
            <Save size={14} />
            {settingsMutation.isPending ? 'Saving...' : 'Save preferences'}
          </button>
        </div>
      )}
    </div>
  );
}
