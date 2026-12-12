import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  BloodGroup,
  BloodRequest,
  DonationApplicationStatus,
  Donor,
  DonorBadge,
  Hospital,
  SiteSettings,
  SuccessStory,
  UrgencyLevel,
} from '../types';
import { ALL_DISTRICTS } from '../data/bangladeshLocations';
import { DEFAULT_SITE_SETTINGS } from '../services/firestoreService';
import { toBengaliNumber } from '../utils/translations';
import {
  Shield,
  Users,
  AlertTriangle,
  Flag,
  Trash2,
  Lock,
  Unlock,
  Check,
  Building2,
  Heart,
  Settings,
  Megaphone,
  Wrench,
  Edit3,
  Plus,
  Search,
  Eye,
  X,
  RefreshCw,
  BadgeCheck,
  UserPlus,
  Save,
  RotateCcw,
  Sliders,
  Phone,
  Mail,
  MapPin,
  Droplets,
  Calendar,
  Clock,
  CheckCircle2,
} from 'lucide-react';

type AdminTab = 'overview' | 'users' | 'requests' | 'donations' | 'hospitals' | 'stories' | 'reports';

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const AdminView: React.FC = () => {
  const {
    donors,
    requests,
    hospitals,
    stories,
    reports,
    allDonationApplications,
    admins,
    siteSettings,
    language,
    isAdmin,
    isSuperAdmin,
    setActiveTab,
    refreshData,
    saveSiteSettings,
    adminGetDonorPrivateInfo,
    adminUpdateDonor,
    adminDeleteDonor,
    adminUpdateBloodRequest,
    deleteRequest,
    updateDonationApplicationStatus,
    deleteDonationApplication,
    setPostRequestModalOpen,
    addHospital,
    adminUpdateHospital,
    adminDeleteHospital,
    addSuccessStory,
    adminUpdateStory,
    adminDeleteStory,
    resolveReport,
    adminSetReportStatus,
    adminDeleteReport,
    addCoAdmin,
    removeCoAdmin,
    showToast,
  } = useApp();

  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Site Settings Draft State
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(siteSettings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  useEffect(() => {
    setDraftSettings(siteSettings);
  }, [siteSettings]);

  // Co-Admin Form State
  const [coAdminUid, setCoAdminUid] = useState('');
  const [coAdminEmail, setCoAdminEmail] = useState('');
  const [coAdminName, setCoAdminName] = useState('');
  const [addingCoAdmin, setAddingCoAdmin] = useState(false);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [userGroupFilter, setUserGroupFilter] = useState<string>('');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'blocked' | 'unverified'>('all');

  const [reqSearch, setReqSearch] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState<'all' | 'open' | 'fulfilled' | 'cancelled'>('all');

  const [donationSearch, setDonationSearch] = useState('');
  const [donationStatusFilter, setDonationStatusFilter] = useState<'all' | DonationApplicationStatus>('all');

  const [hospSearch, setHospSearch] = useState('');
  const [storySearch, setStorySearch] = useState('');
  const [reportFilter, setReportFilter] = useState<'all' | 'pending' | 'resolved' | 'dismissed'>('all');

  // Donor Edit / View Private Info Modal
  const [editingDonor, setEditingDonor] = useState<Donor | null>(null);
  const [donorForm, setDonorForm] = useState({
    name: '',
    bloodGroup: 'O+' as BloodGroup,
    district: 'ঢাকা',
    upazila: '',
    totalDonations: 0,
    badge: 'bronze' as DonorBadge,
    isAvailable: true,
    isVerified: true,
    isBlocked: false,
    phone: '',
    email: '',
    address: '',
  });
  const [loadingDonorPrivate, setLoadingDonorPrivate] = useState(false);
  const [savingDonor, setSavingDonor] = useState(false);

  // Request Edit Modal
  const [editingRequest, setEditingRequest] = useState<BloodRequest | null>(null);
  const [reqForm, setReqForm] = useState({
    patientName: '',
    bloodGroup: 'O+' as BloodGroup,
    bagsNeeded: 1,
    hospitalName: '',
    district: 'ঢাকা',
    upazila: '',
    urgency: 'critical_today' as UrgencyLevel,
    contactPhone: '',
    reason: '',
    status: 'open' as BloodRequest['status'],
    isVerified: true,
  });
  const [savingRequest, setSavingRequest] = useState(false);

  // Hospital Create / Edit Modal
  const [hospitalModalOpen, setHospitalModalOpen] = useState(false);
  const [editingHospital, setEditingHospital] = useState<Hospital | null>(null);
  const [hospForm, setHospForm] = useState({
    name: '',
    nameEn: '',
    type: 'blood_bank' as Hospital['type'],
    district: 'ঢাকা',
    address: '',
    emergencyHotline: '',
    phone: '',
    is24x7: true,
    servicesText: 'রক্ত সংগ্রহ, ক্রস ম্যাচিং, প্লাজমা সেবা',
  });
  const [savingHospital, setSavingHospital] = useState(false);

  // Story Create / Edit Modal
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<SuccessStory | null>(null);
  const [storyForm, setStoryForm] = useState({
    donorName: '',
    patientName: '',
    bloodGroup: 'O+' as BloodGroup,
    hospital: '',
    district: 'ঢাকা',
    date: new Date().toISOString().split('T')[0],
    unitsGiven: 1,
    likes: 0,
    storyText: '',
  });
  const [savingStory, setSavingStory] = useState(false);

  // Delete confirmation modal
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'donor' | 'request' | 'donation_app' | 'hospital' | 'story' | 'report' | 'coadmin';
    id: string;
    label: string;
  } | null>(null);
  const [deletingItem, setDeletingItem] = useState(false);

  if (!isAdmin) return null;

  // Derived metrics
  const totalDonors = donors.length;
  const availableDonors = donors.filter(d => d.isAvailable && !d.isBlocked).length;
  const activeRequests = requests.filter(r => r.status === 'open').length;
  const pendingDonationApps = allDonationApplications.filter(a => a.status === 'submitted').length;
  const pendingReports = reports.filter(r => r.status === 'pending').length;
  const blockedUsers = donors.filter(d => d.isBlocked).length;

  // Filtered Lists
  const filteredUsers = donors.filter(d => {
    if (userGroupFilter && d.bloodGroup !== userGroupFilter) return false;
    if (userStatusFilter === 'active' && d.isBlocked) return false;
    if (userStatusFilter === 'blocked' && !d.isBlocked) return false;
    if (userStatusFilter === 'unverified' && d.isVerified) return false;
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        (d.phone || '').toLowerCase().includes(q) ||
        d.district.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredRequests = requests.filter(r => {
    if (reqStatusFilter !== 'all' && r.status !== reqStatusFilter) return false;
    if (reqSearch.trim()) {
      const q = reqSearch.toLowerCase();
      return (
        r.patientName.toLowerCase().includes(q) ||
        r.bloodGroup.toLowerCase().includes(q) ||
        r.hospitalName.toLowerCase().includes(q) ||
        r.district.toLowerCase().includes(q) ||
        r.contactPhone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredDonationApps = allDonationApplications.filter(app => {
    if (donationStatusFilter !== 'all' && app.status !== donationStatusFilter) return false;
    if (donationSearch.trim()) {
      const q = donationSearch.toLowerCase();
      return (
        app.donorName.toLowerCase().includes(q) ||
        app.bloodGroup.toLowerCase().includes(q) ||
        app.district.toLowerCase().includes(q) ||
        app.contactPhone.toLowerCase().includes(q) ||
        (app.preferredHospital || '').toLowerCase().includes(q) ||
        (app.targetPatientName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredHospitals = hospitals.filter(h => {
    if (!hospSearch.trim()) return true;
    const q = hospSearch.toLowerCase();
    return (
      h.name.toLowerCase().includes(q) ||
      h.nameEn.toLowerCase().includes(q) ||
      h.district.toLowerCase().includes(q) ||
      h.address.toLowerCase().includes(q)
    );
  });

  const filteredStories = stories.filter(s => {
    if (!storySearch.trim()) return true;
    const q = storySearch.toLowerCase();
    return (
      s.donorName.toLowerCase().includes(q) ||
      s.patientName.toLowerCase().includes(q) ||
      s.hospital.toLowerCase().includes(q) ||
      s.storyText.toLowerCase().includes(q)
    );
  });

  const filteredReports = reports.filter(rep => {
    if (reportFilter !== 'all' && rep.status !== reportFilter) return false;
    return true;
  });

  // Handlers
  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    await refreshData();
    setIsRefreshing(false);
    showToast(language === 'bn' ? 'সকল ডেটা রিফ্রেশ করা হয়েছে।' : 'Data refreshed.');
  };

  const handleSaveSettings = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsSavingSettings(true);
    await saveSiteSettings(draftSettings);
    setIsSavingSettings(false);
  };

  const handleResetSettings = async () => {
    setDraftSettings(DEFAULT_SITE_SETTINGS);
    setIsSavingSettings(true);
    await saveSiteSettings(DEFAULT_SITE_SETTINGS);
    setIsSavingSettings(false);
  };

  const handleQuickToggleSetting = async (patch: Partial<SiteSettings>) => {
    const next: SiteSettings = { ...draftSettings, ...patch };
    setDraftSettings(next);
    await saveSiteSettings(next);
  };

  const handleQuickToggleFeature = async (key: keyof SiteSettings['features']) => {
    const next: SiteSettings = {
      ...draftSettings,
      features: {
        ...draftSettings.features,
        [key]: !draftSettings.features[key],
      },
    };
    setDraftSettings(next);
    await saveSiteSettings(next);
  };

  const handleAddCoAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coAdminUid.trim() || !coAdminEmail.trim()) return;
    setAddingCoAdmin(true);
    const ok = await addCoAdmin({
      uid: coAdminUid.trim(),
      email: coAdminEmail.trim(),
      name: coAdminName.trim() || 'Co-Admin',
    });
    setAddingCoAdmin(false);
    if (ok) {
      setCoAdminUid('');
      setCoAdminEmail('');
      setCoAdminName('');
    }
  };

  const openDonorModal = async (donor: Donor) => {
    setEditingDonor(donor);
    setDonorForm({
      name: donor.name,
      bloodGroup: donor.bloodGroup,
      district: donor.district || 'ঢাকা',
      upazila: donor.upazila || '',
      totalDonations: donor.totalDonations || 0,
      badge: donor.badge || 'bronze',
      isAvailable: donor.isAvailable,
      isVerified: donor.isVerified,
      isBlocked: Boolean(donor.isBlocked),
      phone: donor.phone || '',
      email: donor.email || '',
      address: donor.address || '',
    });
    setLoadingDonorPrivate(true);
    const priv = await adminGetDonorPrivateInfo(donor.id);
    setLoadingDonorPrivate(false);
    if (priv) {
      setDonorForm(prev => ({
        ...prev,
        phone: priv.phone || prev.phone,
        email: priv.email || prev.email,
        address: priv.address || prev.address,
      }));
    }
  };

  const handleSaveDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDonor) return;
    setSavingDonor(true);
    const ok = await adminUpdateDonor(
      editingDonor.id,
      {
        name: donorForm.name,
        bloodGroup: donorForm.bloodGroup,
        district: donorForm.district,
        upazila: donorForm.upazila,
        totalDonations: Number(donorForm.totalDonations) || 0,
        badge: donorForm.badge,
        isAvailable: donorForm.isAvailable,
        isVerified: donorForm.isVerified,
        isBlocked: donorForm.isBlocked,
      },
      {
        phone: donorForm.phone,
        email: donorForm.email,
        address: donorForm.address,
      }
    );
    setSavingDonor(false);
    if (ok) setEditingDonor(null);
  };

  const openRequestModal = (req: BloodRequest) => {
    setEditingRequest(req);
    setReqForm({
      patientName: req.patientName,
      bloodGroup: req.bloodGroup,
      bagsNeeded: req.bagsNeeded,
      hospitalName: req.hospitalName,
      district: req.district,
      upazila: req.upazila || '',
      urgency: req.urgency,
      contactPhone: req.contactPhone,
      reason: req.reason || '',
      status: req.status,
      isVerified: req.isVerified,
    });
  };

  const handleSaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    setSavingRequest(true);
    const ok = await adminUpdateBloodRequest(editingRequest.id, {
      ...reqForm,
      bagsNeeded: Number(reqForm.bagsNeeded) || 1,
    });
    setSavingRequest(false);
    if (ok) setEditingRequest(null);
  };

  const openHospitalModal = (hosp?: Hospital) => {
    if (hosp) {
      setEditingHospital(hosp);
      setHospForm({
        name: hosp.name,
        nameEn: hosp.nameEn || '',
        type: hosp.type,
        district: hosp.district || 'ঢাকা',
        address: hosp.address,
        emergencyHotline: hosp.emergencyHotline,
        phone: hosp.phone || '',
        is24x7: hosp.is24x7,
        servicesText: (hosp.services || []).join(', '),
      });
    } else {
      setEditingHospital(null);
      setHospForm({
        name: '',
        nameEn: '',
        type: 'blood_bank',
        district: 'ঢাকা',
        address: '',
        emergencyHotline: '',
        phone: '',
        is24x7: true,
        servicesText: 'রক্ত সংগ্রহ, ক্রস ম্যাচিং, প্লাজমা সেবা',
      });
    }
    setHospitalModalOpen(true);
  };

  const handleSaveHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHospital(true);
    const services = hospForm.servicesText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    if (editingHospital) {
      const ok = await adminUpdateHospital(editingHospital.id, {
        name: hospForm.name,
        nameEn: hospForm.nameEn || hospForm.name,
        type: hospForm.type,
        district: hospForm.district,
        address: hospForm.address,
        emergencyHotline: hospForm.emergencyHotline,
        phone: hospForm.phone,
        is24x7: hospForm.is24x7,
        services,
      });
      setSavingHospital(false);
      if (ok) setHospitalModalOpen(false);
    } else {
      const created = await addHospital({
        name: hospForm.name,
        nameEn: hospForm.nameEn || hospForm.name,
        type: hospForm.type,
        district: hospForm.district,
        address: hospForm.address,
        emergencyHotline: hospForm.emergencyHotline,
        phone: hospForm.phone,
        is24x7: hospForm.is24x7,
        services,
      });
      setSavingHospital(false);
      if (created) setHospitalModalOpen(false);
    }
  };

  const openStoryModal = (story?: SuccessStory) => {
    if (story) {
      setEditingStory(story);
      setStoryForm({
        donorName: story.donorName,
        patientName: story.patientName,
        bloodGroup: story.bloodGroup,
        hospital: story.hospital,
        district: story.district || 'ঢাকা',
        date: story.date || new Date().toISOString().split('T')[0],
        unitsGiven: story.unitsGiven || 1,
        likes: story.likes || 0,
        storyText: story.storyText,
      });
    } else {
      setEditingStory(null);
      setStoryForm({
        donorName: '',
        patientName: '',
        bloodGroup: 'O+',
        hospital: '',
        district: 'ঢাকা',
        date: new Date().toISOString().split('T')[0],
        unitsGiven: 1,
        likes: 0,
        storyText: '',
      });
    }
    setStoryModalOpen(true);
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (storyForm.storyText.trim().length < 5) {
      showToast('গল্প কমপক্ষে ৫ অক্ষরের হতে হবে।', 'error');
      return;
    }
    setSavingStory(true);
    if (editingStory) {
      const ok = await adminUpdateStory(editingStory.id, {
        donorName: storyForm.donorName,
        patientName: storyForm.patientName,
        bloodGroup: storyForm.bloodGroup,
        hospital: storyForm.hospital,
        district: storyForm.district,
        date: storyForm.date,
        unitsGiven: Number(storyForm.unitsGiven) || 1,
        likes: Number(storyForm.likes) || 0,
        storyText: storyForm.storyText,
      });
      setSavingStory(false);
      if (ok) setStoryModalOpen(false);
    } else {
      const created = await addSuccessStory({
        donorName: storyForm.donorName,
        patientName: storyForm.patientName,
        bloodGroup: storyForm.bloodGroup,
        hospital: storyForm.hospital,
        district: storyForm.district,
        date: storyForm.date,
        unitsGiven: Number(storyForm.unitsGiven) || 1,
        storyText: storyForm.storyText,
      });
      setSavingStory(false);
      if (created) setStoryModalOpen(false);
    }
  };

  const executeConfirmedDelete = async () => {
    if (!confirmDelete) return;
    setDeletingItem(true);
    const { type, id } = confirmDelete;
    if (type === 'donor') await adminDeleteDonor(id);
    if (type === 'request') await deleteRequest(id);
    if (type === 'donation_app') await deleteDonationApplication(id);
    if (type === 'hospital') await adminDeleteHospital(id);
    if (type === 'story') await adminDeleteStory(id);
    if (type === 'report') await adminDeleteReport(id);
    if (type === 'coadmin') await removeCoAdmin(id);
    setDeletingItem(false);
    setConfirmDelete(null);
  };

  const tabs: { id: AdminTab; labelBn: string; labelEn: string; count?: number; Icon: any }[] = [
    { id: 'overview', labelBn: 'সাইট কন্ট্রোল ও সেটিংস', labelEn: 'Site Control', Icon: Settings },
    { id: 'users', labelBn: 'রক্তদাতা', labelEn: 'Donors', count: donors.length, Icon: Users },
    { id: 'requests', labelBn: 'অনুরোধ', labelEn: 'Requests', count: requests.length, Icon: AlertTriangle },
    { id: 'donations', labelBn: 'রক্তদানের ফরম', labelEn: 'Donation Forms', count: allDonationApplications.length, Icon: Droplets },
    { id: 'hospitals', labelBn: 'ব্লাড ব্যাংক', labelEn: 'Hospitals', count: hospitals.length, Icon: Building2 },
    { id: 'stories', labelBn: 'সফলতার গল্প', labelEn: 'Stories', count: stories.length, Icon: Heart },
    { id: 'reports', labelBn: 'রিপোর্ট', labelEn: 'Reports', count: pendingReports, Icon: Flag },
  ];

  return (
    <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/20">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                {language === 'bn' ? 'সম্পূর্ণ ওয়েবসাইট অ্যাডমিন কন্ট্রোল' : 'Full Website Admin Console'}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold">
                {isSuperAdmin ? 'সুপার অ্যাডমিন' : 'সহ-অ্যাডমিন'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'bn'
                ? 'ব্র্যান্ডিং, ফিচার টগল, মেইনটেন্যান্স, রক্তদাতা, জরুরি পোস্ট, ব্লাড ব্যাংক, গল্প ও রিপোর্ট নিয়ন্ত্রণ করুন।'
                : 'Control site branding, feature flags, maintenance mode, donors, requests, hospitals, stories, and reports.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{language === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
          <button
            onClick={() => setActiveTab('home')}
            className="min-h-[40px] rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-2 text-xs font-bold hover:opacity-90 transition-opacity"
          >
            {language === 'bn' ? 'সাইট দেখুন' : 'View Live Site'}
          </button>
        </div>
      </div>

      {/* Live Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <button
          onClick={() => setActiveAdminTab('users')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-rose-300 transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-500">মোট রক্তদাতা</span>
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {toBengaliNumber(totalDonors)}
          </p>
          <span className="text-[10px] text-emerald-600 font-semibold">সক্রিয় {toBengaliNumber(availableDonors)}</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('requests')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-rose-300 transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-500">চলমান অনুরোধ</span>
          <p className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
            {toBengaliNumber(activeRequests)}
          </p>
          <span className="text-[10px] text-slate-400">মোট {toBengaliNumber(requests.length)}</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('donations')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-emerald-300 transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-500">রক্তদানের ফরম</span>
          <p className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
            {toBengaliNumber(allDonationApplications.length)}
          </p>
          <span className="text-[10px] text-amber-600 font-semibold">অপেক্ষমাণ {toBengaliNumber(pendingDonationApps)}</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('hospitals')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-rose-300 transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-500">ব্লাড ব্যাংক</span>
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {toBengaliNumber(hospitals.length)}
          </p>
          <span className="text-[10px] text-slate-400">প্রতিষ্ঠান তালিকা</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('stories')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-rose-300 transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-500">সফলতার গল্প</span>
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {toBengaliNumber(stories.length)}
          </p>
          <span className="text-[10px] text-slate-400">কমিউনিটি পোস্ট</span>
        </button>

        <button
          onClick={() => setActiveAdminTab('reports')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-amber-300 transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-500">পেন্ডিং রিপোর্ট</span>
          <p className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
            {toBengaliNumber(pendingReports)}
          </p>
          <span className="text-[10px] text-slate-400">মোট {toBengaliNumber(reports.length)}</span>
        </button>

        <button
          onClick={() => {
            setActiveAdminTab('users');
            setUserStatusFilter('blocked');
          }}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs hover:border-rose-300 transition-colors"
        >
          <span className="text-[11px] font-medium text-slate-500">ব্লকড ইউজার</span>
          <p className="mt-1 text-2xl font-black text-slate-600 dark:text-slate-300 tabular-nums">
            {toBengaliNumber(blockedUsers)}
          </p>
          <span className="text-[10px] text-rose-500">মডারেশন</span>
        </button>
      </div>

      {/* Scrollable Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800 pb-2">
        {tabs.map(t => {
          const IconComp = t.Icon;
          const active = activeAdminTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveAdminTab(t.id)}
              className={`min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                active
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <IconComp className="h-4 w-4 shrink-0" />
              <span>{language === 'bn' ? t.labelBn : t.labelEn}</span>
              {t.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {language === 'bn' ? toBengaliNumber(t.count) : t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: SITE CONTROL, SETTINGS & CO-ADMINS ================= */}
      {activeAdminTab === 'overview' && (
        <div className="space-y-6">
          {/* Quick Instant Switches */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Maintenance & Announcement Quick Controls */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xs">
              <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                <Wrench className="h-4 w-4 text-amber-500" />
                <span>তাৎক্ষণিক সাইট মোড ও ঘোষণা নিয়ন্ত্রণ</span>
              </div>

              {/* Maintenance Mode Toggle */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-3.5">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">মেইনটেন্যান্স মোড (Maintenance Mode)</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    চালু করলে শুধুমাত্র অ্যাডমিনরা সাইট দেখতে পাবেন, সাধারণ ব্যবহারকারীরা আপডেট বার্তা দেখবেন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickToggleSetting({ maintenanceMode: !draftSettings.maintenanceMode })}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black transition-colors min-w-[78px] ${
                    draftSettings.maintenanceMode
                      ? 'bg-amber-500 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {draftSettings.maintenanceMode ? 'চালু আছে' : 'বন্ধ'}
                </button>
              </div>

              {/* Announcement Banner Toggle */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-3.5">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Megaphone className="h-3.5 w-3.5 text-rose-600" />
                    <span>গ্লোবাল নোটিশ ব্যানার (Announcement Bar)</span>
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    পুরো ওয়েবসাইটের একদম উপরে জরুরি ঘোষণা বা নোটিশ প্রদর্শন করুন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickToggleSetting({ announcementEnabled: !draftSettings.announcementEnabled })}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-black transition-colors min-w-[78px] ${
                    draftSettings.announcementEnabled
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {draftSettings.announcementEnabled ? 'চালু আছে' : 'বন্ধ'}
                </button>
              </div>

              <div className="space-y-2.5 pt-1 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-1">
                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">ব্যানারের ধরণ</label>
                    <select
                      value={draftSettings.announcementType}
                      onChange={e =>
                        setDraftSettings(prev => ({
                          ...prev,
                          announcementType: e.target.value as SiteSettings['announcementType'],
                        }))
                      }
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs"
                    >
                      <option value="info">সাধারণ নোটিশ (Info)</option>
                      <option value="warning">সতর্কতা (Warning)</option>
                      <option value="urgent">অতি জরুরি (Urgent)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">মেইনটেন্যান্স বার্তা</label>
                    <input
                      type="text"
                      value={draftSettings.maintenanceMessageBn}
                      onChange={e =>
                        setDraftSettings(prev => ({ ...prev, maintenanceMessageBn: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">নোটিশ ব্যানার টেক্সট (বাংলা)</label>
                  <input
                    type="text"
                    value={draftSettings.announcementTextBn}
                    onChange={e => setDraftSettings(prev => ({ ...prev, announcementTextBn: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Feature Toggles */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-2xs">
              <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                <Sliders className="h-4 w-4 text-rose-600" />
                <span>ওয়েবসাইট মডিউল ও ফিচার কন্ট্রোল</span>
              </div>
              <p className="text-[11px] text-slate-500">
                যে কোনো সময় ওয়েবসাইটের যেকোনো সেকশন সাধারণ ভিজিটরদের জন্য চালু বা বন্ধ করতে পারবেন।
              </p>

              <div className="space-y-2.5 pt-1">
                {[
                  { key: 'registration' as const, label: 'নতুন রক্তদাতা নিবন্ধন (Registration)', desc: 'হোমপেজ ও হেডারে রক্তদাতা নিবন্ধন বাটন' },
                  { key: 'requests' as const, label: 'জরুরি রক্তের অনুরোধ বোর্ড (Blood Requests)', desc: 'অনুরোধ তালিকা ও নতুন অনুরোধ পোস্ট' },
                  { key: 'chat' as const, label: 'রিয়েল-টাইম মেসেঞ্জার চ্যাট (Live Chat)', desc: 'দাতা ও গ্রহীতার সরাসরি চ্যাটিং সিস্টেম' },
                  { key: 'hospitals' as const, label: 'ব্লাড ব্যাংক ও হাসপাতাল ডিরেক্টরি', desc: 'ব্লাড ব্যাংক তালিকা ও নতুন কেন্দ্র যুক্ত করা' },
                  { key: 'stories' as const, label: 'সফলতার গল্প বিভাগ (Success Stories)', desc: 'রক্তদানের অনুপ্রেরণামূলক গল্প ও লাইক' },
                ].map(item => {
                  const enabled = draftSettings.features[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.label}</p>
                        <p className="text-[10px] text-slate-500 truncate">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickToggleFeature(item.key)}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-black transition-colors min-w-[68px] ${
                          enabled
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {enabled ? 'চালু' : 'বন্ধ'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Branding, Hero & Footer CMS Form */}
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  ব্র্যান্ডিং, হোমপেজ হেডলাইন ও ফুটার কন্টেন্ট এডিটর
                </h3>
                <p className="text-[11px] text-slate-500">
                  এখান থেকে ওয়েবসাইটের নাম, স্লোগান, হোমপেজ শিরোনাম ও ফুটারের লেখা পরিবর্তন করে লাইভ আপডেট করুন।
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetSettings}
                  disabled={isSavingSettings}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>ডিফল্ট রিসেট</span>
                </button>
                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-1.5 text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{isSavingSettings ? 'সংরক্ষণ হচ্ছে...' : 'সব পরিবর্তন সেভ করুন'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">সাইটের নাম (বাংলা)</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={draftSettings.siteNameBn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, siteNameBn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Site Name (EN)</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={draftSettings.siteNameEn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, siteNameEn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">ট্যাগলাইন (বাংলা)</label>
                <input
                  type="text"
                  maxLength={150}
                  value={draftSettings.taglineBn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, taglineBn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">Tagline (EN)</label>
                <input
                  type="text"
                  maxLength={150}
                  value={draftSettings.taglineEn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, taglineEn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">হিরো ব্যাজ টেক্সট (বাংলা)</label>
                <input
                  type="text"
                  maxLength={150}
                  value={draftSettings.heroBadgeBn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, heroBadgeBn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">হোমপেজ মূল শিরোনাম (বাংলা)</label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={draftSettings.heroTitleBn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, heroTitleBn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">হোমপেজ বিবরণ (বাংলা)</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={draftSettings.heroSubtitleBn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, heroSubtitleBn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-400 mb-1">ফুটার বিবরণ ও নীতিমালা (বাংলা)</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={draftSettings.footerAboutBn}
                  onChange={e => setDraftSettings(prev => ({ ...prev, footerAboutBn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
            </div>
          </form>

          {/* Co-Admin Access Control */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-amber-500" />
                  <span>অ্যাডমিন টিম ও অ্যাক্সেস কন্ট্রোল</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  মূল সুপার অ্যাডমিন: <strong className="text-slate-800 dark:text-slate-200">tan2131rrtyuwer@gmail.com</strong>
                </p>
              </div>
            </div>

            {isSuperAdmin && (
              <form onSubmit={handleAddCoAdmin} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                <input
                  type="text"
                  required
                  placeholder="User UID (ডোনার তালিকা থেকে নিন)"
                  value={coAdminUid}
                  onChange={e => setCoAdminUid(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
                <input
                  type="email"
                  required
                  placeholder="গুগল ইমেইল (Email)"
                  value={coAdminEmail}
                  onChange={e => setCoAdminEmail(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="নাম (Name)"
                  value={coAdminName}
                  onChange={e => setCoAdminName(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
                <button
                  type="submit"
                  disabled={addingCoAdmin}
                  className="min-h-[40px] rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2 transition-colors disabled:opacity-50"
                >
                  {addingCoAdmin ? 'যুক্ত হচ্ছে...' : '+ সহ-অ্যাডমিন যুক্ত করুন'}
                </button>
              </form>
            )}

            {admins.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">কোনো অতিরিক্ত সহ-অ্যাডমিন যুক্ত করা হয়নি।</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {admins.map(a => (
                  <div
                    key={a.uid}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-800/30"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{a.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{a.email}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">UID: {a.uid}</p>
                    </div>
                    {isSuperAdmin && (
                      <button
                        onClick={() => setConfirmDelete({ type: 'coadmin', id: a.uid, label: a.email })}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 shrink-0"
                        title="Remove Co-Admin"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: DONORS MANAGEMENT ================= */}
      {activeAdminTab === 'users' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              নিবন্ধিত রক্তদাতা সম্পূর্ণ নিয়ন্ত্রণ ({toBengaliNumber(filteredUsers.length)} জন)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full lg:w-auto">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="নাম, জেলা বা UID..."
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 pl-8 pr-3 py-2 text-xs"
                />
              </div>
              <select
                value={userGroupFilter}
                onChange={e => setUserGroupFilter(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="">সকল রক্তের গ্রুপ</option>
                {BLOOD_GROUPS.map(bg => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
              <select
                value={userStatusFilter}
                onChange={e => setUserStatusFilter(e.target.value as any)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">সকল স্ট্যাটাস</option>
                <option value="active">সক্রিয়</option>
                <option value="blocked">ব্লকড</option>
                <option value="unverified">আনভেরিফাইড</option>
              </select>
            </div>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-3">
            {filteredUsers.map(u => (
              <div key={u.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white font-black text-xs">
                      {u.bloodGroup}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{u.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {u.upazila ? `${u.upazila}, ` : ''}{u.district} • {toBengaliNumber(u.totalDonations)} বার
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      u.isBlocked
                        ? 'bg-rose-100 text-rose-700'
                        : u.isVerified
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {u.isBlocked ? 'ব্লকড' : u.isVerified ? 'ভেরিফাইড' : 'সাধারণ'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-mono truncate">UID: {u.id}</p>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    onClick={() => openDonorModal(u)}
                    className="min-h-[38px] rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> এডিট
                  </button>
                  <button
                    onClick={() => adminUpdateDonor(u.id, { isBlocked: !u.isBlocked })}
                    className={`min-h-[38px] rounded-lg text-xs font-bold flex items-center justify-center gap-1 ${
                      u.isBlocked
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {u.isBlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    {u.isBlocked ? 'আনব্লক' : 'ব্লক'}
                  </button>
                  <button
                    onClick={() => setConfirmDelete({ type: 'donor', id: u.id, label: u.name })}
                    className="min-h-[38px] rounded-lg bg-rose-50 text-rose-600 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> মুছুন
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5 font-bold">রক্তদাতা ও UID</th>
                  <th className="px-3 py-2.5 font-bold">গ্রুপ</th>
                  <th className="px-3 py-2.5 font-bold">অবস্থান</th>
                  <th className="px-3 py-2.5 font-bold">দান / ব্যাজ</th>
                  <th className="px-3 py-2.5 font-bold">স্ট্যাটাস</th>
                  <th className="px-3 py-2.5 font-bold text-right">সম্পূর্ণ নিয়ন্ত্রণ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map(u => (
                  <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <span>{u.name}</span>
                        {u.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">{u.id}</p>
                    </td>
                    <td className="px-3 py-2.5 font-black text-rose-600 dark:text-rose-400">{u.bloodGroup}</td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                      {u.upazila ? `${u.upazila}, ` : ''}{u.district}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-bold tabular-nums">{toBengaliNumber(u.totalDonations)} বার</span>
                      <span className="ml-1.5 text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {u.badge}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 space-x-1">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          u.isBlocked ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {u.isBlocked ? 'স্থগিত' : 'সক্রিয়'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openDonorModal(u)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-semibold inline-flex items-center gap-1"
                          title="বিস্তারিত দেখুন ও এডিট করুন"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>তথ্য/এডিট</span>
                        </button>
                        <button
                          onClick={() => adminUpdateDonor(u.id, { isVerified: !u.isVerified })}
                          className={`px-2 py-1.5 rounded-lg font-semibold ${
                            u.isVerified
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                          title="ভেরিফিকেশন টগল"
                        >
                          <BadgeCheck className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => adminUpdateDonor(u.id, { isBlocked: !u.isBlocked })}
                          className={`px-2 py-1.5 rounded-lg font-semibold ${
                            u.isBlocked
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                          }`}
                          title={u.isBlocked ? 'আনব্লক করুন' : 'ব্লক করুন'}
                        >
                          {u.isBlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          onClick={() => setConfirmDelete({ type: 'donor', id: u.id, label: u.name })}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          title="প্রোফাইল মুছুন"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 3: REQUESTS CONTROL ================= */}
      {activeAdminTab === 'requests' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              জরুরি রক্তের অনুরোধ কন্ট্রোল ({toBengaliNumber(filteredRequests.length)}টি)
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="রোগী, হাসপাতাল বা গ্রুপ..."
                value={reqSearch}
                onChange={e => setReqSearch(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs w-full sm:w-48"
              />
              <select
                value={reqStatusFilter}
                onChange={e => setReqStatusFilter(e.target.value as any)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">সকল স্ট্যাটাস</option>
                <option value="open">সক্রিয় (Open)</option>
                <option value="fulfilled">সম্পন্ন (Fulfilled)</option>
                <option value="cancelled">বাতিল (Cancelled)</option>
              </select>
              <button
                onClick={() => setPostRequestModalOpen(true)}
                className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" /> নতুন অনুরোধ
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredRequests.map(r => (
              <div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white font-black text-xs">
                      {r.bloodGroup}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {r.patientName} ({toBengaliNumber(r.bagsNeeded)} ব্যাগ)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {r.hospitalName}, {r.district} • {r.contactPhone}
                      </p>
                    </div>
                  </div>
                  <select
                    value={r.status}
                    onChange={e =>
                      adminUpdateBloodRequest(r.id, { status: e.target.value as BloodRequest['status'] })
                    }
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold border ${
                      r.status === 'fulfilled'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : r.status === 'cancelled'
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    <option value="open">সক্রিয়</option>
                    <option value="fulfilled">সম্পন্ন</option>
                    <option value="cancelled">বাতিল</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => adminUpdateBloodRequest(r.id, { isVerified: !r.isVerified })}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 ${
                      r.isVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    <span>{r.isVerified ? 'ভেরিফাইড' : 'আনভেরিফাইড'}</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openRequestModal(r)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold flex items-center gap-1"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> এডিট
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ type: 'request', id: r.id, label: r.patientName })}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> মুছুন
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 3B: DONATION APPLICATIONS ================= */}
      {activeAdminTab === 'donations' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                ইউজারদের জমা দেওয়া রক্তদানের ফরম ({toBengaliNumber(filteredDonationApps.length)}টি)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                রক্তদাতাদের স্বাস্থ্য-তথ্য যাচাই করে অনুমোদন, সম্পন্ন বা বাতিল করুন।
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="নাম, জেলা, গ্রুপ বা ফোন..."
                  value={donationSearch}
                  onChange={e => setDonationSearch(e.target.value)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 pl-8 pr-3 py-2 text-xs w-full sm:w-52"
                />
              </div>
              <select
                value={donationStatusFilter}
                onChange={e => setDonationStatusFilter(e.target.value as any)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs"
              >
                <option value="all">সকল স্ট্যাটাস</option>
                <option value="submitted">জমা দেওয়া (Submitted)</option>
                <option value="approved">অনুমোদিত (Approved)</option>
                <option value="completed">সম্পন্ন (Completed)</option>
                <option value="cancelled">বাতিল (Cancelled)</option>
              </select>
            </div>
          </div>

          {filteredDonationApps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-10 text-center text-xs text-slate-500">
              এই বিভাগে এখনো কোনো রক্তদানের ফরম পাওয়া যায়নি।
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredDonationApps.map(app => {
                const slotLabel =
                  app.preferredTimeSlot === 'morning'
                    ? 'সকাল (৮টা–১২টা)'
                    : app.preferredTimeSlot === 'afternoon'
                    ? 'দুপুর/বিকাল (১২টা–৫টা)'
                    : app.preferredTimeSlot === 'evening'
                    ? 'সন্ধ্যা/রাত (৫টা–৯টা)'
                    : 'যেকোনো সময়';

                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white font-black text-xs">
                            {app.bloodGroup}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {app.donorName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              বয়স {toBengaliNumber(app.age)} বছর • ওজন {toBengaliNumber(app.weightKg)} কেজি
                            </p>
                          </div>
                        </div>

                        <select
                          value={app.status}
                          onChange={e =>
                            updateDonationApplicationStatus(
                              app.id,
                              e.target.value as DonationApplicationStatus
                            )
                          }
                          className={`rounded-lg px-2 py-1 text-[11px] font-bold border shrink-0 ${
                            app.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : app.status === 'approved'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : app.status === 'cancelled'
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          <option value="submitted">জমা দেওয়া</option>
                          <option value="approved">অনুমোদিত</option>
                          <option value="completed">সম্পন্ন</option>
                          <option value="cancelled">বাতিল</option>
                        </select>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold ${
                            app.donationType === 'request_response'
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          }`}
                        >
                          {app.donationType === 'request_response'
                            ? `আবেদনে সাড়া${app.targetPatientName ? `: ${app.targetPatientName}` : ''}`
                            : 'স্বেচ্ছায় রক্তদানের অঙ্গীকার'}
                        </span>
                        {app.healthConfirmed && app.voluntaryConsent && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            স্বাস্থ্য ও সম্মতি নিশ্চিত
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          {app.contactPhone}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          {app.upazila ? `${app.upazila}, ` : ''}{app.district}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          সম্ভাব্য তারিখ: {app.preferredDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          {slotLabel}
                        </span>
                      </div>

                      {app.preferredHospital && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          পছন্দের হাসপাতাল/কেন্দ্র: {app.preferredHospital}
                        </p>
                      )}
                      {app.notes && (
                        <p className="text-[11px] italic text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-lg px-2.5 py-1.5">
                          "{app.notes}"
                        </p>
                      )}
                      <p className="text-[10px] font-mono text-slate-400 truncate">
                        দাতা UID: {app.donorUserId}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {app.status === 'submitted' && (
                          <button
                            onClick={() => updateDonationApplicationStatus(app.id, 'approved')}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Check className="h-3.5 w-3.5" /> অনুমোদন
                          </button>
                        )}
                        {(app.status === 'submitted' || app.status === 'approved') && (
                          <button
                            onClick={() => updateDonationApplicationStatus(app.id, 'completed')}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> সম্পন্ন
                          </button>
                        )}
                      </div>
                      <button
                        onClick={() =>
                          setConfirmDelete({
                            type: 'donation_app',
                            id: app.id,
                            label: `${app.donorName} (${app.bloodGroup})`,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> মুছুন
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 4: HOSPITALS & BLOOD BANKS ================= */}
      {activeAdminTab === 'hospitals' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              ব্লাড ব্যাংক ও হাসপাতাল ব্যবস্থাপনা ({toBengaliNumber(filteredHospitals.length)}টি)
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="নাম বা জেলা খুঁজুন..."
                value={hospSearch}
                onChange={e => setHospSearch(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs w-full sm:w-56"
              />
              <button
                onClick={() => openHospitalModal()}
                className="min-h-[38px] shrink-0 inline-flex items-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold"
              >
                <Plus className="h-4 w-4" /> নতুন যুক্ত করুন
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHospitals.map(h => (
              <div key={h.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{h.name}</h4>
                    <button
                      onClick={() => adminUpdateHospital(h.id, { is24x7: !h.is24x7 })}
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        h.is24x7 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {h.is24x7 ? '২৪/৭ চালু' : 'সীমিত সময়'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{h.address}, {h.district}</p>
                  <p className="text-xs font-semibold text-rose-600 mt-1">জরুরি: {h.emergencyHotline}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => openHospitalModal(h)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> এডিট
                  </button>
                  <button
                    onClick={() => setConfirmDelete({ type: 'hospital', id: h.id, label: h.name })}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> মুছুন
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 5: SUCCESS STORIES MODERATION ================= */}
      {activeAdminTab === 'stories' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              সফলতার গল্প মডারেশন ({toBengaliNumber(filteredStories.length)}টি)
            </h3>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="রক্তদাতা, রোগী বা গল্প খুঁজুন..."
                value={storySearch}
                onChange={e => setStorySearch(e.target.value)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs w-full sm:w-56"
              />
              <button
                onClick={() => openStoryModal()}
                className="min-h-[38px] shrink-0 inline-flex items-center gap-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 text-xs font-bold"
              >
                <Plus className="h-4 w-4" /> নতুন গল্প
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStories.map(s => (
              <div key={s.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white font-black text-xs">{s.bloodGroup}</span>
                    <span className="text-[11px] text-slate-400">{s.date}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    দাতা: {s.donorName} → রোগী: {s.patientName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 italic">"{s.storyText}"</p>
                  <p className="text-[11px] text-slate-500">{s.hospital}, {s.district} • ❤️ {toBengaliNumber(s.likes)}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => openStoryModal(s)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> এডিট
                  </button>
                  <button
                    onClick={() => setConfirmDelete({ type: 'story', id: s.id, label: s.donorName })}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> মুছুন
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= TAB 6: REPORTS & SAFETY ================= */}
      {activeAdminTab === 'reports' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              অভিযোগ ও নিরাপত্তা কিউ ({toBengaliNumber(filteredReports.length)}টি)
            </h3>
            <select
              value={reportFilter}
              onChange={e => setReportFilter(e.target.value as any)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-xs self-start sm:self-auto"
            >
              <option value="all">সকল রিপোর্ট</option>
              <option value="pending">অমীমাংসিত (Pending)</option>
              <option value="resolved">ব্লক ও মীমাংসিত</option>
              <option value="dismissed">খারিজকৃত</option>
            </select>
          </div>

          {filteredReports.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">এই বিভাগে কোনো রিপোর্ট পাওয়া যায়নি।</p>
          ) : (
            <div className="space-y-3">
              {filteredReports.map(rep => (
                <div
                  key={rep.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">
                        অভিযুক্ত: {rep.donorName || rep.reportedUserId}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                        {rep.reason}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          rep.status === 'pending'
                            ? 'bg-rose-100 text-rose-700'
                            : rep.status === 'resolved'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {rep.status === 'pending' ? 'অমীমাংসিত' : rep.status === 'resolved' ? 'ব্লকড/মীমাংসিত' : 'খারিজ'}
                      </span>
                    </div>
                    {rep.details && <p className="text-xs text-slate-600 dark:text-slate-300">"{rep.details}"</p>}
                    <p className="text-[10px] text-slate-400">
                      অভিযোগকারী ফোন: {rep.reportedByPhone || 'N/A'} • রিপোর্টার UID: {rep.reporterId}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {rep.status === 'pending' ? (
                      <>
                        <button
                          onClick={() => resolveReport(rep.id, 'dismiss')}
                          className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          খারিজ করুন
                        </button>
                        <button
                          onClick={() => resolveReport(rep.id, 'block')}
                          className="px-3 py-1.5 text-xs font-bold rounded-lg bg-rose-600 text-white hover:bg-rose-700"
                        >
                          প্রোফাইল ব্লক করুন
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => adminSetReportStatus(rep.id, 'pending')}
                        className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        পুনরায় খুলুন
                      </button>
                    )}
                    <button
                      onClick={() => setConfirmDelete({ type: 'report', id: rep.id, label: rep.donorName || rep.id })}
                      className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg"
                      title="রিপোর্ট লগ মুছুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= MODAL 1: EDIT DONOR & PRIVATE PII ================= */}
      {editingDonor && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto shadow-2xl border dark:border-slate-800">
            <button
              onClick={() => setEditingDonor(null)}
              className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black text-slate-900 dark:text-white pr-10">
              রক্তদাতা প্রোফাইল ও গোপন তথ্য নিয়ন্ত্রণ
            </h3>
            <p className="text-[11px] font-mono text-slate-400 mb-4">UID: {editingDonor.id}</p>

            {loadingDonorPrivate ? (
              <p className="text-xs text-slate-500 py-6 text-center">ব্যক্তিগত যোগাযোগের তথ্য লোড হচ্ছে...</p>
            ) : (
              <form onSubmit={handleSaveDonor} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">নাম *</label>
                    <input
                      type="text"
                      required
                      value={donorForm.name}
                      onChange={e => setDonorForm(p => ({ ...p, name: e.target.value }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">রক্তের গ্রুপ</label>
                    <select
                      value={donorForm.bloodGroup}
                      onChange={e => setDonorForm(p => ({ ...p, bloodGroup: e.target.value as BloodGroup }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                    >
                      {BLOOD_GROUPS.map(bg => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">জেলা</label>
                    <select
                      value={donorForm.district}
                      onChange={e => setDonorForm(p => ({ ...p, district: e.target.value }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                    >
                      {ALL_DISTRICTS.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">উপজেলা / এলাকা</label>
                    <input
                      type="text"
                      value={donorForm.upazila}
                      onChange={e => setDonorForm(p => ({ ...p, upazila: e.target.value }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">মোট রক্তদান</label>
                    <input
                      type="number"
                      min={0}
                      max={500}
                      value={donorForm.totalDonations}
                      onChange={e => setDonorForm(p => ({ ...p, totalDonations: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">ব্যাজ</label>
                    <select
                      value={donorForm.badge}
                      onChange={e => setDonorForm(p => ({ ...p, badge: e.target.value as DonorBadge }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                    >
                      <option value="bronze">Bronze</option>
                      <option value="silver">Silver</option>
                      <option value="gold">Gold</option>
                      <option value="platinum">Platinum</option>
                    </select>
                  </div>
                </div>

                {/* Private PII Section */}
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 space-y-2.5 border border-slate-200/60 dark:border-slate-700">
                  <p className="text-[11px] font-black text-slate-600 dark:text-slate-300">
                    ব্যক্তিগত যোগাযোগের তথ্য (শুধুমাত্র অ্যাডমিন ও ইউজার দেখতে পান)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="flex items-center gap-1 font-semibold mb-1"><Phone className="h-3 w-3" /> ফোন নম্বর</label>
                      <input
                        type="text"
                        value={donorForm.phone}
                        onChange={e => setDonorForm(p => ({ ...p, phone: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1 font-semibold mb-1"><Mail className="h-3 w-3" /> ইমেইল</label>
                      <input
                        type="email"
                        value={donorForm.email}
                        onChange={e => setDonorForm(p => ({ ...p, email: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-1 font-semibold mb-1"><MapPin className="h-3 w-3" /> ঠিকানা</label>
                    <input
                      type="text"
                      value={donorForm.address}
                      onChange={e => setDonorForm(p => ({ ...p, address: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2.5 py-1.5"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold">
                    <input
                      type="checkbox"
                      checked={donorForm.isAvailable}
                      onChange={e => setDonorForm(p => ({ ...p, isAvailable: e.target.checked }))}
                    />
                    <span>রক্তদানে প্রস্তুত</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-emerald-700 dark:text-emerald-400">
                    <input
                      type="checkbox"
                      checked={donorForm.isVerified}
                      onChange={e => setDonorForm(p => ({ ...p, isVerified: e.target.checked }))}
                    />
                    <span>ভেরিফাইড ডোনার</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-rose-600">
                    <input
                      type="checkbox"
                      checked={donorForm.isBlocked}
                      onChange={e => setDonorForm(p => ({ ...p, isBlocked: e.target.checked }))}
                    />
                    <span>অ্যাকাউন্ট ব্লকড</span>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditingDonor(null)}
                    className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 font-bold"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={savingDonor}
                    className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 font-bold disabled:opacity-50"
                  >
                    {savingDonor ? 'সেভ হচ্ছে...' : 'পরিবর্তন সেভ করুন'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 2: EDIT REQUEST ================= */}
      {editingRequest && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto shadow-2xl border dark:border-slate-800">
            <button
              onClick={() => setEditingRequest(null)}
              className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-4 pr-10">
              জরুরি রক্তের অনুরোধ সম্পাদনা
            </h3>
            <form onSubmit={handleSaveRequest} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">রোগীর নাম *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.patientName}
                    onChange={e => setReqForm(p => ({ ...p, patientName: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">গ্রুপ</label>
                    <select
                      value={reqForm.bloodGroup}
                      onChange={e => setReqForm(p => ({ ...p, bloodGroup: e.target.value as BloodGroup }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                    >
                      {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">ব্যাগ</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={reqForm.bagsNeeded}
                      onChange={e => setReqForm(p => ({ ...p, bagsNeeded: Number(e.target.value) }))}
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">হাসপাতালের নাম *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.hospitalName}
                    onChange={e => setReqForm(p => ({ ...p, hospitalName: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">জেলা</label>
                  <select
                    value={reqForm.district}
                    onChange={e => setReqForm(p => ({ ...p, district: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  >
                    {ALL_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">ফোন নম্বর *</label>
                  <input
                    type="text"
                    required
                    value={reqForm.contactPhone}
                    onChange={e => setReqForm(p => ({ ...p, contactPhone: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">জরুরি মাত্রা</label>
                  <select
                    value={reqForm.urgency}
                    onChange={e => setReqForm(p => ({ ...p, urgency: e.target.value as UrgencyLevel }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                  >
                    <option value="critical_today">আজই জরুরি</option>
                    <option value="within_24h">২৪ ঘণ্টার মধ্যে</option>
                    <option value="normal">সাধারণ</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">স্ট্যাটাস</label>
                  <select
                    value={reqForm.status}
                    onChange={e => setReqForm(p => ({ ...p, status: e.target.value as BloodRequest['status'] }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                  >
                    <option value="open">সক্রিয়</option>
                    <option value="fulfilled">সম্পন্ন</option>
                    <option value="cancelled">বাতিল</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">কারণ / বিবরণ</label>
                <textarea
                  rows={2}
                  value={reqForm.reason}
                  onChange={e => setReqForm(p => ({ ...p, reason: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRequest(null)}
                  className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingRequest}
                  className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 font-bold disabled:opacity-50"
                >
                  {savingRequest ? 'সেভ হচ্ছে...' : 'আপডেট করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: CREATE / EDIT HOSPITAL ================= */}
      {hospitalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto shadow-2xl border dark:border-slate-800">
            <button
              onClick={() => setHospitalModalOpen(false)}
              className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-4 pr-10">
              {editingHospital ? 'ব্লাড ব্যাংক তথ্য এডিট করুন' : 'নতুন ব্লাড ব্যাংক / হাসপাতাল যুক্ত করুন'}
            </h3>
            <form onSubmit={handleSaveHospital} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">প্রতিষ্ঠানের নাম (বাংলা) *</label>
                <input
                  type="text"
                  required
                  value={hospForm.name}
                  onChange={e => setHospForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">নাম (ইংরেজি)</label>
                <input
                  type="text"
                  value={hospForm.nameEn}
                  onChange={e => setHospForm(p => ({ ...p, nameEn: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">ধরণ</label>
                  <select
                    value={hospForm.type}
                    onChange={e => setHospForm(p => ({ ...p, type: e.target.value as Hospital['type'] }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                  >
                    <option value="blood_bank">ব্লাড ব্যাংক</option>
                    <option value="hospital">হাসপাতাল</option>
                    <option value="red_crescent">রেড ক্রিসেন্ট</option>
                    <option value="quantum">কোয়ান্টাম / স্বেচ্ছাসেবী</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">জেলা</label>
                  <select
                    value={hospForm.district}
                    onChange={e => setHospForm(p => ({ ...p, district: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                  >
                    {ALL_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">ঠিকানা *</label>
                <input
                  type="text"
                  required
                  value={hospForm.address}
                  onChange={e => setHospForm(p => ({ ...p, address: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">জরুরি নম্বর *</label>
                  <input
                    type="text"
                    required
                    value={hospForm.emergencyHotline}
                    onChange={e => setHospForm(p => ({ ...p, emergencyHotline: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">সাধারণ নম্বর</label>
                  <input
                    type="text"
                    value={hospForm.phone}
                    onChange={e => setHospForm(p => ({ ...p, phone: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">সেবাসমূহ (কমা দিয়ে)</label>
                <input
                  type="text"
                  value={hospForm.servicesText}
                  onChange={e => setHospForm(p => ({ ...p, servicesText: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer font-semibold pt-1">
                <input
                  type="checkbox"
                  checked={hospForm.is24x7}
                  onChange={e => setHospForm(p => ({ ...p, is24x7: e.target.checked }))}
                />
                <span>২৪/৭ জরুরি সেবা চালু</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setHospitalModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingHospital}
                  className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 font-bold disabled:opacity-50"
                >
                  {savingHospital ? 'সংরক্ষণ হচ্ছে...' : editingHospital ? 'আপডেট করুন' : 'যুক্ত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: CREATE / EDIT STORY ================= */}
      {storyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto shadow-2xl border dark:border-slate-800">
            <button
              onClick={() => setStoryModalOpen(false)}
              className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-black text-slate-900 dark:text-white mb-4 pr-10">
              {editingStory ? 'সফলতার গল্প এডিট করুন' : 'নতুন সফলতার গল্প প্রকাশ করুন'}
            </h3>
            <form onSubmit={handleSaveStory} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">রক্তদাতার নাম *</label>
                  <input
                    type="text"
                    required
                    value={storyForm.donorName}
                    onChange={e => setStoryForm(p => ({ ...p, donorName: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">রোগীর নাম *</label>
                  <input
                    type="text"
                    required
                    value={storyForm.patientName}
                    onChange={e => setStoryForm(p => ({ ...p, patientName: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">গ্রুপ</label>
                  <select
                    value={storyForm.bloodGroup}
                    onChange={e => setStoryForm(p => ({ ...p, bloodGroup: e.target.value as BloodGroup }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                  >
                    {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">জেলা</label>
                  <select
                    value={storyForm.district}
                    onChange={e => setStoryForm(p => ({ ...p, district: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                  >
                    {ALL_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">ব্যাগ</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={storyForm.unitsGiven}
                    onChange={e => setStoryForm(p => ({ ...p, unitsGiven: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-2 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">হাসপাতালের নাম *</label>
                <input
                  type="text"
                  required
                  value={storyForm.hospital}
                  onChange={e => setStoryForm(p => ({ ...p, hospital: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">গল্প / অভিজ্ঞতা *</label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={storyForm.storyText}
                  onChange={e => setStoryForm(p => ({ ...p, storyText: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStoryModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 font-bold"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingStory}
                  className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 font-bold disabled:opacity-50"
                >
                  {savingStory ? 'সংরক্ষণ হচ্ছে...' : editingStory ? 'আপডেট করুন' : 'প্রকাশ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 5: CONFIRM DELETE ================= */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl border dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-950">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 dark:text-white">স্থায়ীভাবে মুছে ফেলবেন?</h4>
                <p className="text-xs text-slate-500">"{confirmDelete.label}" স্থায়ীভাবে ডিলিট হবে।</p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={deletingItem}
                className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold"
              >
                না, থাকুক
              </button>
              <button
                onClick={executeConfirmedDelete}
                disabled={deletingItem}
                className="min-h-[40px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-bold disabled:opacity-50"
              >
                {deletingItem ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, মুছে ফেলুন'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
