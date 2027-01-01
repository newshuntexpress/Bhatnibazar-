import React, { useState } from 'react';
import { Crown, Edit3, Plus, Shield, Trash2, UserCheck, UserX, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { deleteStaffRoleAdmin, saveStaffRoleAdmin } from '../../lib/firestoreService';
import { PRIMARY_ADMIN_EMAIL, ROLE_META, STAFF_ROLES, emailToStaffId, getRoleLabel } from '../../lib/roles';
import { isValidEmail } from '../../lib/validation';
import type { StaffAssignment, StaffRole } from '../../lib/types';

export function TeamRolesTab({
  staff,
  onReload,
}: {
  staff: StaffAssignment[];
  onReload: () => Promise<void>;
}) {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<StaffRole>('manager');
  const [assignedBranch, setAssignedBranch] = useState('Bhatni Main Branch');
  const [assignedArea, setAssignedArea] = useState('274701');
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setRole('manager');
    setAssignedBranch('Bhatni Main Branch');
    setAssignedArea('274701');
    setIsActive(true);
  };

  const startEdit = (item: StaffAssignment) => {
    setEditingId(item.staffId);
    setFullName(item.fullName);
    setEmail(item.email);
    setPhone(item.phone);
    setRole(item.role);
    setAssignedBranch(item.assignedBranch);
    setAssignedArea(item.assignedArea);
    setIsActive(item.isActive);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      showToast(
        lang === 'hi'
          ? 'मुख्य एडमिन (newshuntexpress@gmail.com) पहले से स्थायी रूप से सेट हैं।'
          : 'Primary admin (newshuntexpress@gmail.com) is already permanently assigned.',
        'info'
      );
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      showToast(lang === 'hi' ? 'कृपया सही ईमेल पता दर्ज करें।' : 'Please enter a valid email address.', 'error');
      return;
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(emailToStaffId(cleanEmail))) {
      showToast(
        lang === 'hi'
          ? 'इस ईमेल में विशेष चिह्न (जैसे +) हैं। कृपया सामान्य Gmail/ईमेल उपयोग करें।'
          : 'This email contains unsupported special characters (such as +). Please use a standard email address.',
        'error'
      );
      return;
    }
    if (fullName.trim().length < 2) {
      showToast(lang === 'hi' ? 'कृपया पूरा नाम दर्ज करें।' : 'Please enter full name.', 'error');
      return;
    }
    setBusy(true);
    try {
      await saveStaffRoleAdmin(
        {
          fullName,
          email: cleanEmail,
          phone,
          role,
          assignedBranch,
          assignedArea,
          isActive,
          createdByUid: user.uid,
        },
        !editingId
      );
      showToast(
        editingId
          ? lang === 'hi'
            ? 'स्टाफ रोल अपडेट हो गया।'
            : 'Staff role updated.'
          : lang === 'hi'
          ? `${getRoleLabel(role, 'hi')} सफलतापूर्वक जोड़ा गया।`
          : `${getRoleLabel(role, 'en')} added successfully.`,
        'success'
      );
      resetForm();
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save staff role.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (item: StaffAssignment) => {
    try {
      await saveStaffRoleAdmin(
        {
          fullName: item.fullName,
          email: item.email,
          phone: item.phone,
          role: item.role,
          assignedBranch: item.assignedBranch,
          assignedArea: item.assignedArea,
          isActive: !item.isActive,
          createdByUid: item.createdByUid,
        },
        false
      );
      showToast(
        !item.isActive
          ? lang === 'hi'
            ? 'खाता सक्रिय किया गया।'
            : 'Account activated.'
          : lang === 'hi'
          ? 'खाता निष्क्रिय किया गया।'
          : 'Account deactivated.',
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleRemove = async (item: StaffAssignment) => {
    try {
      await deleteStaffRoleAdmin(item.staffId);
      setConfirmRemoveId(null);
      showToast(lang === 'hi' ? 'स्टाफ रोल हटाया गया।' : 'Staff role removed.', 'success');
      if (editingId === item.staffId) resetForm();
      await onReload();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Locked Primary Admin Card */}
      <div className="hero-panel-3d rounded-3xl p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FACC15] text-[#14532D] flex items-center justify-center shrink-0 shadow-[0_4px_0_#b88606]">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-lg">
                {lang === 'hi' ? 'मुख्य एडमिन (Primary Super Admin)' : 'Primary Super Admin'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FACC15] text-[#14532D] text-[11px] font-bold">
                {lang === 'hi' ? 'स्थायी व सुरक्षित' : 'Protected'}
              </span>
            </div>
            <p className="text-sm text-white/90 font-medium mt-0.5 break-all">
              {PRIMARY_ADMIN_EMAIL}
            </p>
          </div>
        </div>
        <div className="text-xs text-white/80 max-w-xs">
          {lang === 'hi'
            ? 'मुख्य एडमिन नया Admin, Manager, Branch Manager और Area Manager जोड़ या हटा सकते हैं।'
            : 'Can appoint or remove Admins, Managers, Branch Managers, and Area Managers anytime.'}
        </div>
      </div>

      {/* Role Permission Guide */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {STAFF_ROLES.map((r) => {
          const meta = ROLE_META[r];
          return (
            <div key={r} className="surface-3d rounded-2xl p-4 space-y-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${meta.badgeClass}`}>
                <Shield className="w-3.5 h-3.5" />
                {lang === 'hi' ? meta.labelHi : meta.labelEn}
              </span>
              <p className="text-xs text-[#4B5B51] leading-relaxed">
                {lang === 'hi' ? meta.descHi : meta.descEn}
              </p>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Staff Role Form */}
      <form onSubmit={handleSubmit} className="surface-3d rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-lg text-[#142019] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#14532D]" />
            <span>
              {editingId
                ? lang === 'hi'
                  ? 'स्टाफ रोल अपडेट करें'
                  : 'Edit Staff Member Role'
                : lang === 'hi'
                ? 'नया Admin / Manager / Branch / Area Manager जोड़ें'
                : 'Add New Admin, Manager, Branch or Area Manager'}
            </span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="btn-3d-soft px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            >
              {lang === 'hi' ? 'रद्द करें' : 'Cancel Edit'}
            </button>
          )}
        </div>

        <p className="text-xs text-[#4B5B51]">
          {lang === 'hi'
            ? 'जिस व्यक्ति को आप जोड़ेंगे, वह अपने उसी सत्यापित ईमेल (Google लॉगिन) से Admin Login पेज पर लॉगिन करके अपना पैनल खोल पाएगा।'
            : 'Once saved, that person can sign in with Google using the exact email below on the Admin Login page to access their assigned role.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
            </label>
            <input
              required
              minLength={2}
              maxLength={80}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={lang === 'hi' ? 'जैसे: राहुल वर्मा' : 'e.g. Rahul Verma'}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'ईमेल पता (Google Email) *' : 'Email Address (Google) *'}
            </label>
            <input
              required
              type="email"
              maxLength={120}
              readOnly={Boolean(editingId)}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@gmail.com"
              className={`w-full h-11 px-3 rounded-xl border border-[#DCE5DE] text-sm ${
                editingId ? 'bg-[#EEF3EF]' : 'bg-white'
              }`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'मोबाइल नंबर' : 'Phone Number'}
            </label>
            <input
              type="tel"
              maxLength={16}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'रोल चुनें *' : 'Select Role *'}
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm font-semibold text-[#14532D]"
            >
              <option value="admin">{lang === 'hi' ? 'Admin (एडमिन)' : 'Admin'}</option>
              <option value="manager">{lang === 'hi' ? 'Manager (मैनेजर)' : 'Manager'}</option>
              <option value="branch_manager">{lang === 'hi' ? 'Branch Manager (ब्रांच मैनेजर)' : 'Branch Manager'}</option>
              <option value="area_manager">{lang === 'hi' ? 'Area Manager (एरिया मैनेजर)' : 'Area Manager'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'ब्रांच का नाम' : 'Assigned Branch'}
            </label>
            <input
              maxLength={80}
              value={assignedBranch}
              onChange={(e) => setAssignedBranch(e.target.value)}
              placeholder="Bhatni Main Branch"
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142019] mb-1">
              {lang === 'hi' ? 'एरिया / पिन कोड' : 'Assigned Area / PIN'}
            </label>
            <input
              maxLength={80}
              value={assignedArea}
              onChange={(e) => setAssignedArea(e.target.value)}
              placeholder="274701"
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#DCE5DE] text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#142019] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#14532D]"
            />
            <span>{lang === 'hi' ? 'खाता सक्रिय रखें (Active)' : 'Account Active'}</span>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="btn-3d-primary px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>
              {busy
                ? '...'
                : editingId
                ? lang === 'hi'
                  ? 'रोल अपडेट करें'
                  : 'Update Role'
                : lang === 'hi'
                ? 'टीम सदस्य जोड़ें'
                : 'Assign Role'}
            </span>
          </button>
        </div>
      </form>

      {/* Assigned Staff Table */}
      <div className="surface-3d rounded-3xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#EEF3EF] text-xs font-semibold text-[#4B5B51] border-b border-[#DCE5DE]">
            <tr>
              <th className="p-4">{lang === 'hi' ? 'नाम / ईमेल' : 'Name / Email'}</th>
              <th className="p-4">{lang === 'hi' ? 'रोल' : 'Role'}</th>
              <th className="p-4">{lang === 'hi' ? 'ब्रांच / एरिया' : 'Branch / Area'}</th>
              <th className="p-4">{lang === 'hi' ? 'स्थिति' : 'Status'}</th>
              <th className="p-4 text-right">{lang === 'hi' ? 'कार्रवाई' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE5DE]">
            {staff.map((m) => (
              <tr key={m.staffId}>
                <td className="p-4">
                  <div className="font-semibold text-[#142019]">{m.fullName}</div>
                  <div className="text-xs text-[#4B5B51] break-all">{m.email}</div>
                  {m.phone && <div className="text-xs text-[#4B5B51] tabular-nums">{m.phone}</div>}
                </td>
                <td className="p-4">
                  <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${ROLE_META[m.role].badgeClass}`}>
                    {getRoleLabel(m.role, lang)}
                  </span>
                </td>
                <td className="p-4 text-xs text-[#4B5B51]">
                  <div className="font-medium text-[#142019]">{m.assignedBranch || '—'}</div>
                  <div>{m.assignedArea || '—'}</div>
                </td>
                <td className="p-4 text-xs font-bold">
                  <span className={m.isActive ? 'text-[#15803D]' : 'text-red-700'}>
                    {m.isActive ? (lang === 'hi' ? 'सक्रिय' : 'Active') : lang === 'hi' ? 'निष्क्रिय' : 'Inactive'}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      title="Edit Role"
                      onClick={() => startEdit(m)}
                      className="btn-3d-soft p-2 rounded-lg cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title={m.isActive ? 'Deactivate' : 'Activate'}
                      onClick={() => toggleActive(m)}
                      className={`p-2 rounded-lg cursor-pointer ${
                        m.isActive ? 'btn-3d-amber' : 'btn-3d-fresh'
                      }`}
                    >
                      {m.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                    </button>
                    {confirmRemoveId === m.staffId ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRemove(m)}
                          className="btn-3d-danger px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          {lang === 'hi' ? 'हटाएं' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(null)}
                          className="btn-3d-soft px-2 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          {lang === 'hi' ? 'नहीं' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        title="Remove Role"
                        onClick={() => setConfirmRemoveId(m.staffId)}
                        className="btn-3d-danger p-2 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-[#4B5B51]">
                  {lang === 'hi'
                    ? 'अभी कोई अतिरिक्त Admin, Manager, Branch Manager या Area Manager जोड़ा नहीं गया है।'
                    : 'No additional Admin, Manager, Branch Manager, or Area Manager assigned yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
