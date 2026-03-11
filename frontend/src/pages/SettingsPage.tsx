import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { User, Lock, Bell, Database, Zap } from 'lucide-react';
import { authApi } from '@/utils/api';
import { useAuthStore } from '@/store/authStore';
import { getInitials } from '@/utils/helpers';

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [activeTab, setActiveTab] = useState('profile');

  const updateProfileMutation = useMutation({
    mutationFn: (data: { name: string }) => authApi.updateProfile(data),
    onSuccess: ({ data }) => {
      updateUser(data.user);
      toast.success('Profile updated');
    },
    onError: () => toast.error('Failed to update profile'),
  });

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'integrations', label: 'Integrations', icon: Database },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your account and preferences</p>
      </div>

      <div className="flex flex-col md:flex-row gap-5">
        {/* Sidebar tabs */}
        <div className="md:w-44 flex-shrink-0">
          <nav className="space-y-0.5">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === id
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1">
          {activeTab === 'profile' && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 mb-5">Profile Information</h2>

              {/* Avatar */}
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
                <div className="w-16 h-16 bg-brand-600 rounded-full flex items-center justify-center text-white text-xl font-semibold">
                  {getInitials(user?.name || 'U')}
                </div>
                <div>
                  <div className="font-medium text-gray-900">{user?.name}</div>
                  <div className="text-sm text-gray-500">{user?.email}</div>
                  <div className="text-xs text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full inline-block mt-1 capitalize">{user?.role}</div>
                </div>
              </div>

              <div className="space-y-4 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Full name</label>
                  <input
                    className="input"
                    value={profileForm.name}
                    onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
                  <input type="email" className="input" value={profileForm.email} disabled />
                  <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
                </div>
                <button
                  className="btn-primary"
                  disabled={updateProfileMutation.isPending}
                  onClick={() => updateProfileMutation.mutate({ name: profileForm.name })}
                >
                  {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 mb-5">Security</h2>
              <div className="space-y-4 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Current password</label>
                  <input type="password" className="input" placeholder="Enter current password" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">New password</label>
                  <input type="password" className="input" placeholder="Enter new password" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm new password</label>
                  <input type="password" className="input" placeholder="Confirm new password" />
                </div>
                <button className="btn-primary">Update Password</button>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 mb-5">Notifications</h2>
              <div className="space-y-4 max-w-md">
                {[
                  { label: 'New contact assigned', desc: 'Get notified when a contact is assigned to you' },
                  { label: 'Deal stage changes', desc: 'Updates when deals move through the pipeline' },
                  { label: 'Email replies', desc: 'When contacts reply to your emails' },
                  { label: 'Weekly summary', desc: 'A weekly digest of your CRM activity' },
                ].map(({ label, desc }) => (
                  <div key={label} className="flex items-start justify-between py-3 border-b border-gray-50 last:border-0">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{label}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{desc}</div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer ml-4">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-9 h-5 bg-gray-200 peer-checked:bg-brand-600 rounded-full transition-colors peer-checked:after:translate-x-4 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'integrations' && (
            <div className="card p-6">
              <h2 className="font-semibold text-gray-900 mb-5">Integrations</h2>
              <div className="space-y-3">
                {[
                  { name: 'PostgreSQL', desc: 'Primary database', icon: '🗄️', connected: true },
                  { name: 'Redis', desc: 'Caching & sessions', icon: '⚡', connected: true },
                  { name: 'Nodemailer / SMTP', desc: 'Email delivery', icon: '📧', connected: !!import.meta.env.VITE_SMTP_CONFIGURED },
                  { name: 'Slack', desc: 'Team notifications', icon: '💬', connected: false },
                  { name: 'Google Calendar', desc: 'Meeting sync', icon: '📅', connected: false },
                ].map(({ name, desc, icon, connected }) => (
                  <div key={name} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{icon}</span>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{name}</div>
                        <div className="text-xs text-gray-500">{desc}</div>
                      </div>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${connected ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {connected ? 'Connected' : 'Not connected'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
