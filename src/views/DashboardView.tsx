import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  BloodGroup,
  DonationApplicationStatus,
  DonationApplicationType,
  PreferredTimeSlot,
  UrgencyLevel,
} from '../types';
import { BANGLADESH_DIVISIONS } from '../data/bangladeshLocations';
import { toBengaliNumber, isEligibleToDonate, getBadgeDetails } from '../utils/translations';
import {
  User,
  Heart,
  Clock,
  Award,
  CheckCircle2,
  AlertCircle,
  Plus,
  ShieldCheck,
  Edit3,
  Save,
  Droplet,
  FileText,
  Trash2,
  XCircle,
  Phone,
  Building2,
  Calendar,
} from 'lucide-react';

type DashboardTab = 'apply_request' | 'donate_form' | 'overview' | 'history' | 'notifications';

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const TIME_SLOT_LABELS: Record<PreferredTimeSlot, { bn: string; en: string }> = {
  anytime: { bn: 'যেকোনো সময় (জরুরি)', en: 'Anytime (Emergency)' },
  morning: { bn: 'সকাল (৮টা – ১২টা)', en: 'Morning (8AM – 12PM)' },
  afternoon: { bn: 'দুপুর / বিকেল (১২টা – ৫টা)', en: 'Afternoon (12PM – 5PM)' },
  evening: { bn: 'সন্ধ্যা / রাত (৫টা – ১০টা)', en: 'Evening (5PM – 10PM)' },
};

const APP_STATUS_STYLES: Record<DonationApplicationStatus, { bn: string; en: string; cls: string }> = {
  submitted: {
    bn: 'জমা হয়েছে',
    en: 'Submitted',
    cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
  },
  approved: {
    bn: 'গৃহীত / প্রস্তুত',
    en: 'Approved',
    cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  completed: {
    bn: 'রক্তদান সম্পন্ন',
    en: 'Completed',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  cancelled: {
    bn: 'বাতিল',
    en: 'Cancelled',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
  },
};

export const DashboardView: React.FC = () => {
  const {
    currentUser,
    firebaseUser,
    donationRecords,
    donationApplications,
    incomingDonationApplications,
    updateProfile,
    toggleAvailability,
    addDonationRecord,
    requests,
    postBloodRequest,
    markRequestFulfilled,
    cancelRequest,
    deleteRequest,
    submitDonationApplication,
    updateDonationApplicationStatus,
    deleteDonationApplication,
    notifications,
    clearNotifications,
    language,
    setAuthModalOpen,
    setAuthModalTab,
    setCertificateModalDonor,
    showToast,
  } = useApp();

  const [dashTab, setDashTab] = useState<DashboardTab>('apply_request');

  // Edit profile state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDistrict, setEditDistrict] = useState('ঢাকা');
  const [editUpazila, setEditUpazila] = useState('ধানমন্ডি');
  const [editAddress, setEditAddress] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editLastDate, setEditLastDate] = useState('');

  // Profile Blood Request Form State (রক্তের আবেদন ফরম)
  const [reqPatientName, setReqPatientName] = useState('');
  const [reqBloodGroup, setReqBloodGroup] = useState<BloodGroup>('A+');
  const [reqBagsNeeded, setReqBagsNeeded] = useState(1);
  const [reqUrgency, setReqUrgency] = useState<UrgencyLevel>('critical_today');
  const [reqHospitalName, setReqHospitalName] = useState('');
  const [reqHospitalAddress, setReqHospitalAddress] = useState('');
  const [reqDivision, setReqDivision] = useState('ঢাকা');
  const [reqDistrict, setReqDistrict] = useState('ঢাকা');
  const [reqUpazila, setReqUpazila] = useState('শাহবাগ');
  const [reqContactPhone, setReqContactPhone] = useState('');
  const [reqAltPhone, setReqAltPhone] = useState('');
  const [reqPostedByName, setReqPostedByName] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  // Profile Blood Donation Form State (রক্তদানের ফরম)
  const [donType, setDonType] = useState<DonationApplicationType>('voluntary_pledge');
  const [donTargetRequestId, setDonTargetRequestId] = useState('');
  const [donName, setDonName] = useState('');
  const [donBloodGroup, setDonBloodGroup] = useState<BloodGroup>('O+');
  const [donPhone, setDonPhone] = useState('');
  const [donAge, setDonAge] = useState<number>(24);
  const [donWeightKg, setDonWeightKg] = useState<number>(58);
  const [donDivision, setDonDivision] = useState('ঢাকা');
  const [donDistrict, setDonDistrict] = useState('ঢাকা');
  const [donUpazila, setDonUpazila] = useState('মিরপুর');
  const [donPreferredDate, setDonPreferredDate] = useState(new Date().toISOString().split('T')[0]);
  const [donTimeSlot, setDonTimeSlot] = useState<PreferredTimeSlot>('anytime');
  const [donHospital, setDonHospital] = useState('');
  const [donHealthConfirmed, setDonHealthConfirmed] = useState(false);
  const [donVoluntaryConsent, setDonVoluntaryConsent] = useState(false);
  const [donNotes, setDonNotes] = useState('');
  const [isSubmittingDonationForm, setIsSubmittingDonationForm] = useState(false);

  // Add past donation modal state
  const [showAddDonationModal, setShowAddDonationModal] = useState(false);
  const [donationDate, setDonationDate] = useState(new Date().toISOString().split('T')[0]);
  const [hospitalName, setHospitalName] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [units, setUnits] = useState(1);

  useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.name || '');
      setEditPhone(currentUser.phone || '');
      setEditEmail(currentUser.email || '');
      setEditDistrict(currentUser.district || 'ঢাকা');
      setEditUpazila(currentUser.upazila || '');
      setEditAddress(currentUser.address || '');
      setEditBio(currentUser.bio || '');
      setEditLastDate(currentUser.lastDonationDate || '');

      // Pre-fill profile request & donation forms
      setReqContactPhone(prev => prev || currentUser.phone || '');
      setReqPostedByName(prev => prev || currentUser.name || '');
      if (currentUser.division) setReqDivision(currentUser.division);
      if (currentUser.district) setReqDistrict(currentUser.district);
      if (currentUser.upazila) setReqUpazila(currentUser.upazila);

      setDonName(prev => prev || currentUser.name || '');
      setDonBloodGroup(currentUser.bloodGroup || 'O+');
      setDonPhone(prev => prev || currentUser.phone || '');
      if (currentUser.age && currentUser.age >= 18) setDonAge(currentUser.age);
      if (currentUser.division) setDonDivision(currentUser.division);
      if (currentUser.district) setDonDistrict(currentUser.district);
      if (currentUser.upazila) setDonUpazila(currentUser.upazila);
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400 mb-4">
          <User className="h-8 w-8" />
        </div>
        <h2 className="text-xl font-bold text-neutral-900 dark:text-white">
          {firebaseUser
            ? language === 'bn'
              ? 'রক্তদাতা প্রোফাইল সম্পূর্ণ করুন'
              : 'Complete Your Donor Profile'
            : language === 'bn'
            ? 'আপনার প্রোফাইল থেকে আবেদন করতে লগইন করুন'
            : 'Sign in to access your profile'}
        </h2>
        <p className="text-xs text-neutral-500 mt-1.5 mb-6 leading-relaxed">
          {firebaseUser
            ? language === 'bn'
              ? 'আপনি গুগল অ্যাকাউন্টে লগইন আছেন। নিজের প্রোফাইল থেকে রক্তের আবেদন ও রক্তদানের ফরম পূরণ করতে রক্তের গ্রুপ ও ঠিকানা যুক্ত করুন।'
              : 'Add your blood group and location to submit blood requests and donation forms from your profile.'
            : language === 'bn'
            ? 'নিজের প্রোফাইল থেকে রক্তের আবেদন, রক্তদানের ফরম পূরণ এবং রক্তদানের ইতিহাস দেখতে গুগল দিয়ে লগইন করুন।'
            : 'Sign in with Google to submit blood requests, fill donation forms, and manage your profile.'}
        </p>
        <button
          onClick={() => {
            setAuthModalTab(firebaseUser ? 'register' : 'login');
            setAuthModalOpen(true);
          }}
          className="min-h-[44px] rounded-xl bg-rose-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-rose-700 transition-colors shadow-md shadow-rose-600/20"
        >
          {firebaseUser
            ? language === 'bn'
              ? 'প্রোফাইল তৈরি করুন'
              : 'Create Profile'
            : language === 'bn'
            ? 'লগইন বা নিবন্ধন করুন'
            : 'Log In or Register'}
        </button>
      </div>
    );
  }

  const eligibility = isEligibleToDonate(currentUser.lastDonationDate);
  const badge = getBadgeDetails(currentUser.badge, language);
  const myRequests = requests.filter(r => r.postedByUserId === currentUser.id);
  const openOtherRequests = requests.filter(r => r.status === 'open');
  const progressPercent = Math.min(100, Math.round((eligibility.daysPassed / 90) * 100));

  const reqDivObj =
    BANGLADESH_DIVISIONS.find(d => d.division === reqDivision) || BANGLADESH_DIVISIONS[0];
  const reqDistObj =
    reqDivObj.districts.find(d => d.name === reqDistrict) || reqDivObj.districts[0];

  const donDivObj =
    BANGLADESH_DIVISIONS.find(d => d.division === donDivision) || BANGLADESH_DIVISIONS[0];
  const donDistObj =
    donDivObj.districts.find(d => d.name === donDistrict) || donDivObj.districts[0];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      name: editName,
      phone: editPhone,
      email: editEmail,
      district: editDistrict,
      upazila: editUpazila,
      address: editAddress,
      bio: editBio,
      lastDonationDate: editLastDate,
    });
    setIsEditing(false);
  };

  const handleSubmitProfileRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqPatientName.trim() || !reqHospitalName.trim() || reqContactPhone.trim().length < 6) {
      showToast(
        language === 'bn'
          ? 'রোগীর নাম, হাসপাতালের নাম এবং সঠিক ফোন নম্বর দিন।'
          : 'Please enter patient name, hospital, and valid phone.',
        'error'
      );
      return;
    }

    setIsSubmittingRequest(true);
    const created = await postBloodRequest({
      patientName: reqPatientName.trim(),
      bloodGroup: reqBloodGroup,
      bagsNeeded: Math.max(1, Math.min(10, Math.round(Number(reqBagsNeeded) || 1))),
      hospitalName: reqHospitalName.trim(),
      hospitalAddress: reqHospitalAddress.trim() || `${reqHospitalName.trim()}, ${reqDistrict}`,
      district: reqDistrict,
      upazila: reqUpazila,
      urgency: reqUrgency,
      contactPhone: reqContactPhone.trim(),
      altPhone: reqAltPhone.trim(),
      reason: reqReason.trim() || 'জরুরি চিকিৎসার জন্য রক্ত প্রয়োজন।',
      postedByName: reqPostedByName.trim() || currentUser.name,
    });
    setIsSubmittingRequest(false);

    if (created) {
      setReqPatientName('');
      setReqHospitalName('');
      setReqHospitalAddress('');
      setReqAltPhone('');
      setReqReason('');
    }
  };

  const handleSelectTargetRequest = (requestId: string) => {
    setDonTargetRequestId(requestId);
    const match = openOtherRequests.find(r => r.id === requestId);
    if (match) {
      setDonHospital(match.hospitalName);
      if (match.district) setDonDistrict(match.district);
      if (match.upazila) setDonUpazila(match.upazila);
    }
  };

  const handleSubmitDonationForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donName.trim() || donPhone.trim().length < 6) {
      showToast(
        language === 'bn' ? 'দয়া করে সঠিক নাম ও মোবাইল নম্বর দিন।' : 'Enter valid name and phone number.',
        'error'
      );
      return;
    }
    const parsedAge = Math.round(Number(donAge));
    const parsedWeight = Math.round(Number(donWeightKg));
    if (parsedAge < 18 || parsedAge > 65) {
      showToast(
        language === 'bn' ? 'রক্তদানের জন্য বয়স ১৮ থেকে ৬৫ বছরের মধ্যে হতে হবে।' : 'Age must be between 18 and 65.',
        'error'
      );
      return;
    }
    if (parsedWeight < 45) {
      showToast(
        language === 'bn' ? 'নিরাপদ রক্তদানের জন্য ওজন কমপক্ষে ৪৫ কেজি হতে হবে।' : 'Weight must be at least 45 kg.',
        'error'
      );
      return;
    }
    if (donType === 'request_response' && !donTargetRequestId) {
      showToast(
        language === 'bn' ? 'দয়া করে কোন রোগীর জন্য রক্ত দেবেন তা সিলেক্ট করুন।' : 'Select a target blood request.',
        'error'
      );
      return;
    }
    if (!donHealthConfirmed || !donVoluntaryConsent) {
      showToast(
        language === 'bn'
          ? 'অনুগ্রহ করে স্বাস্থ্যগত যোগ্যতা ও স্বেচ্ছায় রক্তদানের সম্মতি বক্সে টিক দিন।'
          : 'Please confirm health eligibility and voluntary consent.',
        'error'
      );
      return;
    }

    const selectedReq =
      donType === 'request_response'
        ? openOtherRequests.find(r => r.id === donTargetRequestId)
        : undefined;

    setIsSubmittingDonationForm(true);
    const created = await submitDonationApplication({
      donorName: donName.trim(),
      bloodGroup: donBloodGroup,
      contactPhone: donPhone.trim(),
      age: parsedAge,
      weightKg: parsedWeight,
      division: donDivision,
      district: donDistrict,
      upazila: donUpazila,
      donationType: donType,
      targetRequestId: selectedReq?.id,
      targetRequestOwnerId: selectedReq?.postedByUserId,
      targetPatientName: selectedReq?.patientName,
      preferredDate: donPreferredDate,
      preferredTimeSlot: donTimeSlot,
      preferredHospital: donHospital.trim() || selectedReq?.hospitalName || '',
      healthConfirmed: true,
      voluntaryConsent: true,
      notes: donNotes.trim(),
    });
    setIsSubmittingDonationForm(false);

    if (created) {
      setDonTargetRequestId('');
      setDonHospital('');
      setDonNotes('');
      setDonHealthConfirmed(false);
      setDonVoluntaryConsent(false);
    }
  };

  const handleAddDonationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospitalName.trim()) {
      showToast(language === 'bn' ? 'হাসপাতালের নাম দিন' : 'Hospital name is required', 'error');
      return;
    }
    await addDonationRecord({
      donorId: currentUser.id,
      date: donationDate,
      hospital: hospitalName.trim(),
      recipientName: recipientName.trim() || (language === 'bn' ? 'অজ্ঞাত রোগী' : 'Patient'),
      units: Number(units) || 1,
      notes: '',
    });
    setShowAddDonationModal(false);
    setHospitalName('');
    setRecipientName('');
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8 space-y-5 sm:space-y-6">
      {/* 1. HERO USER PROFILE CARD */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white font-black text-2xl">
              {currentUser.bloodGroup}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white truncate">
                  {currentUser.name}
                </h1>
                {currentUser.isVerified && (
                  <span title="Verified">
                    <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {currentUser.phone || (language === 'bn' ? 'নম্বর যুক্ত নেই' : 'No phone')} ·{' '}
                {currentUser.upazila ? `${currentUser.upazila}, ` : ''}
                {currentUser.district}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 mt-1.5 tabular-nums">
                <span className="font-semibold text-rose-600 dark:text-rose-400">{badge.label}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {language === 'bn' ? 'মোট রক্তদান: ' : 'Donations: '}
                  <strong className="text-neutral-900 dark:text-white">
                    {language === 'bn' ? toBengaliNumber(currentUser.totalDonations) : currentUser.totalDonations} বার
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {language === 'bn' ? 'আবেদন: ' : 'Requests: '}
                  <strong className="text-neutral-900 dark:text-white">
                    {language === 'bn' ? toBengaliNumber(myRequests.length) : myRequests.length}টি
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Availability & Certificate */}
          <div className="flex flex-wrap items-center gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-neutral-100 dark:border-neutral-800">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 px-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-800/50 flex items-center gap-3">
              <button
                type="button"
                onClick={toggleAvailability}
                aria-label="Toggle availability"
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  currentUser.isAvailable ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    currentUser.isAvailable ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-xs font-bold text-neutral-900 dark:text-white whitespace-nowrap">
                {currentUser.isAvailable
                  ? language === 'bn'
                    ? 'রক্ত দিতে প্রস্তুত'
                    : 'Ready to Donate'
                  : language === 'bn'
                  ? 'বিশ্রামে আছেন'
                  : 'Resting'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCertificateModalDonor(currentUser)}
              className="min-h-[42px] flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 transition-colors whitespace-nowrap"
            >
              <Award className="h-4 w-4 text-amber-600" />
              <span>{language === 'bn' ? 'সম্মাননা সনদ' : 'Certificate'}</span>
            </button>
          </div>
        </div>

        {/* Profile Primary Action Strip: Apply for Blood + Fill Donation Form */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => setDashTab('apply_request')}
            className={`min-h-[52px] flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
              dashTab === 'apply_request'
                ? 'border-rose-600 bg-rose-600 text-white'
                : 'border-rose-200 bg-rose-50/70 text-rose-900 hover:bg-rose-100/70 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Droplet className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold truncate">
                  {language === 'bn' ? 'রক্তের জন্য আবেদন করুন' : 'Apply for Blood'}
                </p>
                <p className={`text-[11px] truncate ${dashTab === 'apply_request' ? 'text-rose-100' : 'text-rose-700/80 dark:text-rose-300/80'}`}>
                  {language === 'bn' ? 'রোগীর জন্য জরুরি রক্ত চেয়ে আবেদন পোস্ট করুন' : 'Submit an urgent blood request'}
                </p>
              </div>
            </div>
            <Plus className="h-4 w-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setDashTab('donate_form')}
            className={`min-h-[52px] flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
              dashTab === 'donate_form'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100/70 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold truncate">
                  {language === 'bn' ? 'রক্ত দেওয়ার ফরম ফিলাপ করুন' : 'Fill Blood Donation Form'}
                </p>
                <p className={`text-[11px] truncate ${dashTab === 'donate_form' ? 'text-emerald-100' : 'text-emerald-700/80 dark:text-emerald-300/80'}`}>
                  {language === 'bn' ? 'স্বাস্থ্যগত সম্মতিসহ রক্তদানের আবেদন জমা দিন' : 'Complete health screening & pledge'}
                </p>
              </div>
            </div>
            <Heart className="h-4 w-4 shrink-0" />
          </button>
        </div>

        {/* 90-Day Cooldown & Eligibility Meter */}
        <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-800/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                <span>{language === 'bn' ? 'রক্তদানের রিমাইন্ডার ও যোগ্যতা মিটার' : 'Donation Cooldown & Eligibility Meter'}</span>
              </span>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                {eligibility.eligible
                  ? language === 'bn'
                    ? 'অভিনন্দন! আপনার শেষ রক্তদানের ৯০ দিন পার হয়েছে। আপনি সুস্থ থাকলে এখনই রক্ত দিতে পারেন।'
                    : 'You are eligible to donate blood now!'
                  : language === 'bn'
                  ? `শেষ রক্তদানের পর শরীর পুনরুদ্ধারের জন্য আরও ${toBengaliNumber(eligibility.daysRemaining)} দিন বিশ্রাম নিন।`
                  : `${eligibility.daysRemaining} days remaining for your 90-day cooldown period.`}
              </p>
            </div>
            <span className="text-xs font-extrabold text-neutral-900 dark:text-white tabular-nums">
              {progressPercent}% {language === 'bn' ? 'প্রস্তুত' : 'Ready'}
            </span>
          </div>

          <div className="mt-2.5 h-2 w-full rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                eligibility.eligible ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. DASHBOARD NAVIGATION TABS */}
      <div className="flex border-b border-neutral-200 dark:border-neutral-800 gap-4 sm:gap-6 overflow-x-auto">
        <button
          onClick={() => setDashTab('apply_request')}
          className={`pb-3 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
            dashTab === 'apply_request'
              ? 'border-rose-600 text-rose-600 dark:text-rose-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
          }`}
        >
          {language === 'bn' ? 'রক্তের আবেদন' : 'Apply for Blood'} ({toBengaliNumber(myRequests.length)})
        </button>

        <button
          onClick={() => setDashTab('donate_form')}
          className={`pb-3 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
            dashTab === 'donate_form'
              ? 'border-rose-600 text-rose-600 dark:text-rose-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
          }`}
        >
          {language === 'bn' ? 'রক্তদানের ফরম' : 'Donation Form'} ({toBengaliNumber(donationApplications.length)})
        </button>

        <button
          onClick={() => setDashTab('overview')}
          className={`pb-3 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
            dashTab === 'overview'
              ? 'border-rose-600 text-rose-600 dark:text-rose-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
          }`}
        >
          {language === 'bn' ? 'প্রোফাইল সেটিংস' : 'Profile Settings'}
        </button>

        <button
          onClick={() => setDashTab('history')}
          className={`pb-3 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
            dashTab === 'history'
              ? 'border-rose-600 text-rose-600 dark:text-rose-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
          }`}
        >
          {language === 'bn' ? 'রক্তদানের ইতিহাস' : 'History'} ({toBengaliNumber(donationRecords.length)})
        </button>

        <button
          onClick={() => setDashTab('notifications')}
          className={`pb-3 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors border-b-2 ${
            dashTab === 'notifications'
              ? 'border-rose-600 text-rose-600 dark:text-rose-400'
              : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
          }`}
        >
          {language === 'bn' ? 'নোটিফিকেশন' : 'Notifications'} ({toBengaliNumber(notifications.length)})
        </button>
      </div>

      {/* ================= TAB 1: APPLY FOR BLOOD + MY REQUESTS ================= */}
      {dashTab === 'apply_request' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Blood Application Form */}
          <div className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                {language === 'bn' ? 'রক্তের জন্য আবেদন ফরম' : 'Apply for Blood Request'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {language === 'bn'
                  ? 'আপনার বা আপনার পরিচিত রোগীর জন্য জরুরি রক্তের আবেদন এখান থেকে সরাসরি প্রকাশ করুন।'
                  : 'Submit a verified blood request directly from your profile.'}
              </p>
            </div>

            <form onSubmit={handleSubmitProfileRequest} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'প্রয়োজনীয় রক্তের গ্রুপ' : 'Required Blood Group'} *
                  </label>
                  <select
                    value={reqBloodGroup}
                    onChange={e => setReqBloodGroup(e.target.value as BloodGroup)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm font-bold text-rose-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-rose-400"
                  >
                    {BLOOD_GROUPS.map(bg => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'কত ব্যাগ রক্ত লাগবে?' : 'Bags Needed'} *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={reqBagsNeeded}
                    onChange={e => setReqBagsNeeded(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm font-semibold tabular-nums dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'জরুরিতার মাত্রা' : 'Urgency Level'} *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'critical_today' as UrgencyLevel, bn: 'আজই জরুরি', en: 'Critical Today' },
                    { id: 'within_24h' as UrgencyLevel, bn: '২৪ ঘণ্টার মধ্যে', en: 'Within 24h' },
                    { id: 'normal' as UrgencyLevel, bn: 'পরিকল্পিত / সময় আছে', en: 'Scheduled' },
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setReqUrgency(item.id)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border font-bold text-xs transition-colors ${
                        reqUrgency === item.id
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {language === 'bn' ? item.bn : item.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'রোগীর নাম' : 'Patient Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="যেমন: মোছাঃ সালমা বেগম"
                    value={reqPatientName}
                    onChange={e => setReqPatientName(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'আবেদনকারীর নাম' : 'Applicant Name'}
                  </label>
                  <input
                    type="text"
                    placeholder="আপনার নাম"
                    value={reqPostedByName}
                    onChange={e => setReqPostedByName(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'হাসপাতালের নাম' : 'Hospital Name'} *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: ঢাকা মেডিকেল কলেজ হাসপাতাল"
                  value={reqHospitalName}
                  onChange={e => setReqHospitalName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'বিভাগ' : 'Division'}
                  </label>
                  <select
                    value={reqDivision}
                    onChange={e => {
                      const div = e.target.value;
                      setReqDivision(div);
                      const m = BANGLADESH_DIVISIONS.find(d => d.division === div);
                      if (m && m.districts.length > 0) {
                        setReqDistrict(m.districts[0].name);
                        setReqUpazila(m.districts[0].upazilas[0] || '');
                      }
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {BANGLADESH_DIVISIONS.map(d => (
                      <option key={d.division} value={d.division}>
                        {d.division}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'জেলা' : 'District'}
                  </label>
                  <select
                    value={reqDistrict}
                    onChange={e => {
                      const dist = e.target.value;
                      setReqDistrict(dist);
                      const md = reqDivObj.districts.find(d => d.name === dist);
                      if (md && md.upazilas.length > 0) {
                        setReqUpazila(md.upazilas[0]);
                      }
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {reqDivObj.districts.map(d => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'উপজেলা / এলাকা' : 'Area'}
                  </label>
                  <select
                    value={reqUpazila}
                    onChange={e => setReqUpazila(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {reqDistObj.upazilas.map(u => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'ওয়ার্ড / কেবিন বা হাসপাতালের ঠিকানা' : 'Ward / Exact Address'}
                </label>
                <input
                  type="text"
                  placeholder="যেমন: ৩য় তলা, কেবিন ১২ / জরুরি বিভাগ"
                  value={reqHospitalAddress}
                  onChange={e => setReqHospitalAddress(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'যোগাযোগ নম্বর' : 'Contact Phone'} *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    value={reqContactPhone}
                    onChange={e => setReqContactPhone(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'বিকল্প নম্বর (ঐচ্ছিক)' : 'Alternative Phone'}
                  </label>
                  <input
                    type="tel"
                    placeholder="018XXXXXXXX"
                    value={reqAltPhone}
                    onChange={e => setReqAltPhone(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'রোগীর অবস্থা ও প্রয়োজনের বিবরণ' : 'Medical Details'}
                </label>
                <textarea
                  rows={2}
                  placeholder="যেমন: অপারেশনের জন্য আজ বিকেলে রক্ত লাগবে, হিমোগ্লোবিন কমে গেছে..."
                  value={reqReason}
                  onChange={e => setReqReason(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingRequest}
                className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white py-2.5 text-sm font-bold transition-colors disabled:opacity-50"
              >
                <Droplet className="h-4 w-4 fill-white" />
                <span>
                  {isSubmittingRequest
                    ? language === 'bn'
                      ? 'আবেদন জমা হচ্ছে...'
                      : 'Submitting...'
                    : language === 'bn'
                    ? 'রক্তের আবেদন প্রকাশ করুন'
                    : 'Submit Blood Request'}
                </span>
              </button>
            </form>
          </div>

          {/* My Submitted Requests & Incoming Donor Offers */}
          <div className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                  {language === 'bn' ? 'আমার প্রকাশিত রক্তের আবেদন' : 'My Submitted Requests'}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {language === 'bn'
                    ? 'আপনার করা আবেদনগুলোর অবস্থা ও রক্তদাতাদের সাড়া দেখুন।'
                    : 'Track status and donor responses.'}
                </p>
              </div>
              <span className="text-xs font-bold text-neutral-500 tabular-nums">
                {toBengaliNumber(myRequests.length)}টি
              </span>
            </div>

            {myRequests.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center">
                <AlertCircle className="h-8 w-8 text-neutral-400 mx-auto mb-2" />
                <p className="text-xs text-neutral-500">
                  {language === 'bn'
                    ? 'আপনি এখনো নিজের প্রোফাইল থেকে কোনো রক্তের আবেদন করেননি।'
                    : 'You have not submitted any blood requests yet.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {myRequests.map(r => {
                  const offers = incomingDonationApplications.filter(a => a.targetRequestId === r.id);
                  return (
                    <div
                      key={r.id}
                      className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                            <span className="font-black text-rose-600 dark:text-rose-400">{r.bloodGroup}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{toBengaliNumber(r.bagsNeeded)} ব্যাগ</span>
                            <span aria-hidden="true">·</span>
                            <span>{r.createdAt?.split('T')[0]}</span>
                          </div>
                          <h4 className="text-sm font-bold text-neutral-900 dark:text-white mt-0.5 truncate">
                            {r.patientName}
                          </h4>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                            {r.hospitalName}, {r.district}
                          </p>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold shrink-0 ${
                            r.status === 'fulfilled'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                              : r.status === 'cancelled'
                              ? 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700'
                              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                          }`}
                        >
                          {r.status === 'fulfilled' ? 'সম্পন্ন' : r.status === 'cancelled' ? 'বাতিল' : 'সক্রিয়'}
                        </span>
                      </div>

                      {/* Incoming donor donation forms for this request */}
                      {offers.length > 0 && (
                        <div className="border-t border-neutral-100 dark:border-neutral-800 pt-2.5 space-y-2">
                          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            রক্তদানের ফরম পূরণ করেছেন ({toBengaliNumber(offers.length)} জন):
                          </p>
                          {offers.map(offer => (
                            <div
                              key={offer.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-neutral-900 dark:text-white truncate">
                                  {offer.donorName} ({offer.bloodGroup})
                                </p>
                                <p className="text-[11px] text-neutral-600 dark:text-neutral-300">
                                  তারিখ: {offer.preferredDate} · {TIME_SLOT_LABELS[offer.preferredTimeSlot]?.bn}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <a
                                  href={`tel:${offer.contactPhone}`}
                                  className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-bold"
                                >
                                  <Phone className="h-3 w-3" />
                                  <span>কল</span>
                                </a>
                                {offer.status === 'submitted' && (
                                  <button
                                    type="button"
                                    onClick={() => updateDonationApplicationStatus(offer.id, 'approved')}
                                    className="min-h-[34px] rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-300 px-2 py-1 text-[11px] font-bold"
                                  >
                                    গ্রহণ
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                        {r.status === 'open' && (
                          <>
                            <button
                              type="button"
                              onClick={() => markRequestFulfilled(r.id)}
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 text-xs font-bold"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>রক্ত পেয়েছি</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => cancelRequest(r.id)}
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 px-3 py-1 text-xs font-semibold"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>বাতিল</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteRequest(r.id)}
                          className="min-h-[36px] ml-auto inline-flex items-center gap-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-2.5 py-1 text-xs font-semibold"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>মুছুন</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: BLOOD DONATION FORM + MY SUBMISSIONS ================= */}
      {dashTab === 'donate_form' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Donation Application & Screening Form */}
          <div className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 space-y-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white">
                {language === 'bn' ? 'রক্ত দেওয়ার আবেদন ও সম্মতি ফরম' : 'Blood Donation Application Form'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {language === 'bn'
                  ? 'স্বেচ্ছায় রক্তদানে ইচ্ছুক হলে অথবা চলমান কোনো রোগীর আবেদনে রক্ত দিতে চাইলে নিচের ফরমটি পূরণ করুন।'
                  : 'Fill out this health screening & schedule form to donate blood.'}
              </p>
            </div>

            {!eligibility.eligible && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  {language === 'bn'
                    ? `সতর্কতা: আপনার শেষ রক্তদানের পর এখনো ৯০ দিন পূর্ণ হয়নি (আরও ${toBengaliNumber(eligibility.daysRemaining)} দিন বাকি)। সুস্থতার জন্য ৯০ দিন পরের সুবিধাজনক তারিখ বেছে নিন।`
                    : `Note: ${eligibility.daysRemaining} days left in your 90-day cooldown period. Choose a future date after recovery.`}
                </span>
              </div>
            )}

            <form onSubmit={handleSubmitDonationForm} className="space-y-4 text-xs">
              {/* Donation Purpose Selector */}
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  {language === 'bn' ? 'রক্তদানের ধরণ বেছে নিন' : 'Donation Purpose'} *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDonType('voluntary_pledge')}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left transition-colors ${
                      donType === 'voluntary_pledge'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="block font-bold">স্বেচ্ছায় রক্তদান ফরম</span>
                    <span className={`block text-[10px] ${donType === 'voluntary_pledge' ? 'text-emerald-100' : 'text-neutral-500'}`}>
                      জরুরি রোগীদের সহায়তার জন্য প্রস্তুত তালিকা
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDonType('request_response')}
                    className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-left transition-colors ${
                      donType === 'request_response'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                    }`}
                  >
                    <span className="block font-bold">নির্দিষ্ট রোগীর আবেদনে রক্ত দিন</span>
                    <span className={`block text-[10px] ${donType === 'request_response' ? 'text-emerald-100' : 'text-neutral-500'}`}>
                      চলমান জরুরি আবেদন ({toBengaliNumber(openOtherRequests.length)}টি) থেকে বাছুন
                    </span>
                  </button>
                </div>
              </div>

              {donType === 'request_response' && (
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'কোন রোগীর জন্য রক্ত দেবেন?' : 'Select Open Blood Request'} *
                  </label>
                  <select
                    required
                    value={donTargetRequestId}
                    onChange={e => handleSelectTargetRequest(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    <option value="">
                      {openOtherRequests.length === 0
                        ? 'বর্তমানে কোনো চলমান আবেদন নেই'
                        : '-- একটি চলমান রক্তের আবেদন সিলেক্ট করুন --'}
                    </option>
                    {openOtherRequests.map(r => (
                      <option key={r.id} value={r.id}>
                        [{r.bloodGroup}] {r.patientName} — {r.hospitalName}, {r.district}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'রক্তদাতার নাম' : 'Donor Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={donName}
                    onChange={e => setDonName(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'রক্তের গ্রুপ' : 'Blood Group'} *
                  </label>
                  <select
                    value={donBloodGroup}
                    onChange={e => setDonBloodGroup(e.target.value as BloodGroup)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm font-bold text-rose-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-rose-400"
                  >
                    {BLOOD_GROUPS.map(bg => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'মোবাইল নম্বর' : 'Phone'} *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    value={donPhone}
                    onChange={e => setDonPhone(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'বয়স (১৮–৬৫)' : 'Age (18-65)'} *
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={65}
                    required
                    value={donAge}
                    onChange={e => setDonAge(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'ওজন (কেজি, ৪৫+)' : 'Weight (kg)'} *
                  </label>
                  <input
                    type="number"
                    min={45}
                    max={200}
                    required
                    value={donWeightKg}
                    onChange={e => setDonWeightKg(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'সুবিধাজনক তারিখ' : 'Preferred Date'} *
                  </label>
                  <input
                    type="date"
                    required
                    value={donPreferredDate}
                    onChange={e => setDonPreferredDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'সুবিধাজনক সময়' : 'Time Slot'} *
                  </label>
                  <select
                    value={donTimeSlot}
                    onChange={e => setDonTimeSlot(e.target.value as PreferredTimeSlot)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {(Object.keys(TIME_SLOT_LABELS) as PreferredTimeSlot[]).map(slot => (
                      <option key={slot} value={slot}>
                        {language === 'bn' ? TIME_SLOT_LABELS[slot].bn : TIME_SLOT_LABELS[slot].en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'বিভাগ' : 'Division'}
                  </label>
                  <select
                    value={donDivision}
                    onChange={e => {
                      const div = e.target.value;
                      setDonDivision(div);
                      const m = BANGLADESH_DIVISIONS.find(d => d.division === div);
                      if (m && m.districts.length > 0) {
                        setDonDistrict(m.districts[0].name);
                        setDonUpazila(m.districts[0].upazilas[0] || '');
                      }
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {BANGLADESH_DIVISIONS.map(d => (
                      <option key={d.division} value={d.division}>
                        {d.division}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'জেলা' : 'District'}
                  </label>
                  <select
                    value={donDistrict}
                    onChange={e => {
                      const dist = e.target.value;
                      setDonDistrict(dist);
                      const md = donDivObj.districts.find(d => d.name === dist);
                      if (md && md.upazilas.length > 0) {
                        setDonUpazila(md.upazilas[0]);
                      }
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {donDivObj.districts.map(d => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'উপজেলা / এলাকা' : 'Area'}
                  </label>
                  <select
                    value={donUpazila}
                    onChange={e => setDonUpazila(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-2.5 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {donDistObj.upazilas.map(u => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'পছন্দের হাসপাতাল বা ব্লাড ব্যাংক (ঐচ্ছিক)' : 'Preferred Hospital / Area'}
                </label>
                <input
                  type="text"
                  placeholder="যেমন: ঢাকা মেডিকেল / শাহবাগ বা নিকটস্থ ব্লাড ব্যাংক"
                  value={donHospital}
                  onChange={e => setDonHospital(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'অতিরিক্ত তথ্য / মন্তব্য (ঐচ্ছিক)' : 'Notes'}
                </label>
                <textarea
                  rows={2}
                  placeholder="যেমন: যাতায়াত বা যোগাযোগের সুবিধাজনক সময়..."
                  value={donNotes}
                  onChange={e => setDonNotes(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              {/* Health Screening & Consent Checkboxes */}
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 p-3.5 space-y-2.5">
                <p className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
                  {language === 'bn' ? 'স্বাস্থ্যগত যোগ্যতা ও স্বেচ্ছায় রক্তদানের ঘোষণা' : 'Health Screening & Voluntary Consent'}
                </p>

                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-neutral-700 dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={donHealthConfirmed}
                    onChange={e => setDonHealthConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-emerald-600 shrink-0"
                  />
                  <span>
                    আমি নিশ্চিত করছি যে আমার হেপাটাইটিস বি/সি, এইচআইভি, ম্যালেরিয়া বা কোনো সংক্রামক ব্যাধি নেই এবং আমি বর্তমানে শারীরিকভাবে সুস্থ আছি।
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-neutral-700 dark:text-neutral-300">
                  <input
                    type="checkbox"
                    checked={donVoluntaryConsent}
                    onChange={e => setDonVoluntaryConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-emerald-600 shrink-0"
                  />
                  <span>
                    আমি সম্পূর্ণ স্বেচ্ছায় ও কোনো আর্থিক বিনিময় ছাড়া মানবতার কল্যাণে রক্তদানে সম্মত আছি।
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmittingDonationForm}
                className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 text-sm font-bold transition-colors disabled:opacity-50"
              >
                <Heart className="h-4 w-4" />
                <span>
                  {isSubmittingDonationForm
                    ? language === 'bn'
                      ? 'ফরম জমা হচ্ছে...'
                      : 'Submitting Form...'
                    : language === 'bn'
                    ? 'রক্তদানের ফরম জমা দিন'
                    : 'Submit Blood Donation Form'}
                </span>
              </button>
            </form>
          </div>

          {/* My Submitted Donation Forms List */}
          <div className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                  {language === 'bn' ? 'আমার জমা দেওয়া রক্তদানের ফরম' : 'My Donation Forms'}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {language === 'bn'
                    ? 'ফরম জমা দেওয়ার পর রক্তদান সম্পন্ন হলে এখানে স্ট্যাটাস আপডেট করুন।'
                    : 'Track and complete your submitted donation forms.'}
                </p>
              </div>
              <span className="text-xs font-bold text-neutral-500 tabular-nums">
                {toBengaliNumber(donationApplications.length)}টি
              </span>
            </div>

            {donationApplications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center">
                <FileText className="h-8 w-8 text-neutral-400 mx-auto mb-2" />
                <p className="text-xs text-neutral-500">
                  {language === 'bn'
                    ? 'এখনও কোনো রক্তদানের ফরম পূরণ করা হয়নি।'
                    : 'No blood donation forms submitted yet.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {donationApplications.map(app => {
                  const st = APP_STATUS_STYLES[app.status] || APP_STATUS_STYLES.submitted;
                  return (
                    <div
                      key={app.id}
                      className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                            <span className="font-black text-rose-600 dark:text-rose-400">{app.bloodGroup}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {app.donationType === 'request_response' ? 'রোগীর আবেদনে' : 'স্বেচ্ছায় প্রস্তুতি'}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold text-neutral-900 dark:text-white mt-0.5 truncate">
                            {app.targetPatientName
                              ? `রোগী: ${app.targetPatientName}`
                              : app.preferredHospital || `${app.upazila ? `${app.upazila}, ` : ''}${app.district}`}
                          </h4>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 mt-0.5">
                            <Calendar className="h-3 w-3 shrink-0" />
                            <span>
                              {app.preferredDate} · {TIME_SLOT_LABELS[app.preferredTimeSlot]?.bn}
                            </span>
                          </p>
                          {app.preferredHospital && (
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 mt-0.5 truncate">
                              <Building2 className="h-3 w-3 shrink-0" />
                              <span className="truncate">{app.preferredHospital}</span>
                            </p>
                          )}
                        </div>

                        <span className={`inline-flex items-center rounded-lg border px-2 py-1 text-[11px] font-bold shrink-0 ${st.cls}`}>
                          {language === 'bn' ? st.bn : st.en}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                        {(app.status === 'submitted' || app.status === 'approved') && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateDonationApplicationStatus(app.id, 'completed', {
                                  logDonationHospital:
                                    app.preferredHospital || `${app.district} হাসপাতাল / ব্লাড ব্যাংক`,
                                  logDonationRecipient: app.targetPatientName || 'স্বেচ্ছায় রক্তদান',
                                })
                              }
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 text-xs font-bold"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>রক্তদান সম্পন্ন</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => updateDonationApplicationStatus(app.id, 'cancelled')}
                              className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800 px-3 py-1 text-xs font-semibold"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>বাতিল</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteDonationApplication(app.id)}
                          className="min-h-[36px] ml-auto inline-flex items-center gap-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-2.5 py-1 text-xs font-semibold"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>মুছুন</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 3: PROFILE SETTINGS ================= */}
      {dashTab === 'overview' && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                {language === 'bn' ? 'ব্যক্তিগত তথ্য ও ঠিকানা' : 'Personal Information & Contact'}
              </h3>
              <p className="text-xs text-neutral-500">
                {language === 'bn'
                  ? 'জরুরি রক্তের প্রয়োজনে রোগীরা এই ঠিকানায় আপনাকে খুঁজবে।'
                  : 'Keep your contact information updated.'}
              </p>
            </div>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="min-h-[40px] flex items-center gap-1.5 rounded-xl border border-neutral-300 dark:border-neutral-700 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'এডিট করুন' : 'Edit Profile'}</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'নাম' : 'Name'}
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 disabled:text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:disabled:bg-neutral-800/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'মোবাইল নম্বর' : 'Phone Number'}
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={editPhone}
                  onChange={e => setEditPhone(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 disabled:text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:disabled:bg-neutral-800/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'ইমেইল' : 'Email'}
                </label>
                <input
                  type="email"
                  disabled={!isEditing}
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 disabled:text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:disabled:bg-neutral-800/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'শেষ রক্তদানের তারিখ' : 'Last Donation Date'}
                </label>
                <input
                  type="date"
                  disabled={!isEditing}
                  value={editLastDate}
                  onChange={e => setEditLastDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 disabled:text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:disabled:bg-neutral-800/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'জেলা' : 'District'}
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={editDistrict}
                  onChange={e => setEditDistrict(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'উপজেলা / এলাকা' : 'Area'}
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  value={editUpazila}
                  onChange={e => setEditUpazila(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                {language === 'bn' ? 'বিস্তারিত ঠিকানা' : 'Detailed Address'}
              </label>
              <input
                type="text"
                disabled={!isEditing}
                value={editAddress}
                onChange={e => setEditAddress(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                {language === 'bn' ? 'বায়ো / অনুভূতি' : 'Bio / Note'}
              </label>
              <textarea
                rows={2}
                disabled={!isEditing}
                value={editBio}
                onChange={e => setEditBio(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-xs disabled:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
              />
            </div>

            {isEditing && (
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="min-h-[42px] rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <Save className="h-4 w-4" />
                  <span>{language === 'bn' ? 'পরিবর্তন সংরক্ষণ করুন' : 'Save Changes'}</span>
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* ================= TAB 4: DONATION HISTORY ================= */}
      {dashTab === 'history' && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                {language === 'bn' ? 'আমার রক্তদানের ইতিহাস' : 'My Blood Donation Log'}
              </h3>
              <p className="text-xs text-neutral-500">
                {language === 'bn'
                  ? 'আপনার প্রতিবার রক্তদানের বিবরণ এখানে লিপিবদ্ধ থাকবে।'
                  : 'Track each donation and advance your donor badge.'}
              </p>
            </div>
            <button
              onClick={() => setShowAddDonationModal(true)}
              className="min-h-[42px] self-start sm:self-auto flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>{language === 'bn' ? 'নতুন রক্তদান যোগ করুন' : 'Log Donation'}</span>
            </button>
          </div>

          {donationRecords.length === 0 ? (
            <p className="text-xs text-neutral-500 py-8 text-center">
              {language === 'bn'
                ? 'এখনও কোনো রক্তদানের ইতিহাস সংরক্ষণ করা হয়নি। রক্তদান সম্পন্ন হলে উপরের বাটন থেকে যোগ করুন।'
                : 'No donation records logged yet. Click above to log a donation.'}
            </p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {donationRecords.map(rec => (
                <div key={rec.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-neutral-900 dark:text-white">{rec.hospital}</p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {language === 'bn' ? 'গ্রহীতা:' : 'Recipient:'}{' '}
                      {rec.recipientName || (language === 'bn' ? 'রোগী' : 'Patient')} ·{' '}
                      {toBengaliNumber(rec.units)} {language === 'bn' ? 'ব্যাগ রক্ত' : 'bag(s)'}
                      {rec.notes ? ` · ${rec.notes}` : ''}
                    </p>
                  </div>
                  <span className="text-xs text-neutral-400 font-medium shrink-0 tabular-nums">{rec.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 5: NOTIFICATIONS ================= */}
      {dashTab === 'notifications' && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-neutral-900 dark:text-white">
              {language === 'bn' ? 'নোটিফিকেশন সেন্টার' : 'Notification Center'}
            </h3>
            {notifications.length > 0 && (
              <button onClick={clearNotifications} className="text-xs text-rose-600 hover:underline">
                {language === 'bn' ? 'সব নোটিফিকেশন মুছুন' : 'Clear All'}
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-neutral-500 py-8 text-center">
              {language === 'bn' ? 'কোনো নতুন নোটিফিকেশন নেই।' : 'No notifications.'}
            </p>
          ) : (
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {notifications.map(n => (
                <div key={n.id} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-bold text-neutral-900 dark:text-white">{n.title}</h4>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">{n.message}</p>
                  </div>
                  <span className="text-[11px] text-neutral-400 shrink-0">{n.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD PAST DONATION MODAL */}
      {showAddDonationModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[90dvh] overflow-y-auto shadow-2xl dark:bg-neutral-900 dark:border dark:border-neutral-800">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white mb-3">
              {language === 'bn' ? 'নতুন রক্তদানের তথ্য যোগ করুন' : 'Log Blood Donation'}
            </h3>
            <form onSubmit={handleAddDonationSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'রক্তদানের তারিখ' : 'Date of Donation'}
                </label>
                <input
                  type="date"
                  required
                  value={donationDate}
                  onChange={e => setDonationDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'হাসপাতালের নাম' : 'Hospital Name'} *
                </label>
                <input
                  type="text"
                  required
                  placeholder="যেমন: ঢাকা মেডিকেল কলেজ হাসপাতাল"
                  value={hospitalName}
                  onChange={e => setHospitalName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'রোগী / গ্রহীতার নাম' : 'Patient Name'}
                </label>
                <input
                  type="text"
                  placeholder="যেমন: অজ্ঞাত বা রোগীর নাম"
                  value={recipientName}
                  onChange={e => setRecipientName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'কত ব্যাগ রক্ত দিলেন?' : 'Units (Bags)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={2}
                  value={units}
                  onChange={e => setUnits(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-neutral-300 px-3 py-2 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDonationModal(false)}
                  className="min-h-[42px] rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  {language === 'bn' ? 'যোগ করুন' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
