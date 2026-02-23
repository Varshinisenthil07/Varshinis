
import React, { useState } from 'react';
import { AuthUser } from '../types';

interface ProfileSetupProps {
  user: AuthUser;
  onComplete: (updatedUser: AuthUser) => void;
}

const ProfileSetup: React.FC<ProfileSetupProps> = ({ user, onComplete }) => {
  const [formData, setFormData] = useState({
    age: user.age || 25,
    gender: user.gender || 'Female',
    surgicalHistory: user.surgicalHistory || '',
    chronicConditions: user.chronicConditions || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete({
      ...user,
      ...formData,
      profileCompleted: true
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl p-8 md:p-12 border border-slate-100">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-black text-slate-800 leading-tight">Permanent Health Profile</h2>
          <p className="text-slate-500 mt-2 text-sm">Vital details for accurate AI-driven medical assistance.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2 ml-1">Current Age</label>
              <input 
                type="number" 
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
                value={formData.age}
                onChange={e => setFormData({...formData, age: parseInt(e.target.value)})}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2 ml-1">Gender</label>
              <select 
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                value={formData.gender}
                onChange={e => setFormData({...formData, gender: e.target.value})}
              >
                <option>Female</option>
                <option>Male</option>
                <option>Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2 ml-1">Previous Surgeries Undergone</label>
            <textarea 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px] text-sm"
              placeholder="Example: Appendix removal (2018), Dental surgery..."
              value={formData.surgicalHistory}
              onChange={e => setFormData({...formData, surgicalHistory: e.target.value})}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2 ml-1">Chronic Conditions</label>
            <textarea 
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px] text-sm"
              placeholder="Example: High BP, Diabetes, Asthma..."
              value={formData.chronicConditions}
              onChange={e => setFormData({...formData, chronicConditions: e.target.value})}
            />
          </div>

          <button 
            type="submit" 
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-xl shadow-blue-100 transition-all active:scale-[0.98]"
          >
            Create Permanent Record
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfileSetup;
