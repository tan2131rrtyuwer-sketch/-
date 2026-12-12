import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { BloodGroup } from '../types';
import { BANGLADESH_DIVISIONS } from '../data/bangladeshLocations';
import { X, ShieldCheck, ArrowRight, ArrowLeft, Phone, User as UserIcon, Mail, AlertTriangle, Copy } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    authModalTab,
    firebaseUser,
    loginWithGoogle,
    registerDonor,
    authError,
    clearAuthError,
    language,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'login' | 'register'>(authModalTab);
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Register form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [age, setAge] = useState<number>(24);

  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [division, setDivision] = useState('ঢাকা');
  const [district, setDistrict] = useState('ঢাকা');
  const [upazila, setUpazila] = useState('মিরপুর');
  const [address, setAddress] = useState('');
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [bio, setBio] = useState('');

  useEffect(() => {
    setTab(authModalTab);
    setStep(1);
    clearAuthError();
  }, [authModalTab, authModalOpen, clearAuthError]);

  useEffect(() => {
    if (firebaseUser) {
      if (!name && firebaseUser.displayName) setName(firebaseUser.displayName);
      if (!email && firebaseUser.email) setEmail(firebaseUser.email);
    }
  }, [firebaseUser]);

  if (!authModalOpen) return null;

  const currentDivisionData = BANGLADESH_DIVISIONS.find(d => d.division === division) || BANGLADESH_DIVISIONS[0];
  const currentDistrictData = currentDivisionData.districts.find(d => d.name === district) || currentDivisionData.districts[0];

  const handleGoogleLogin = async () => {
    setIsSubmitting(true);
    const status = await loginWithGoogle();
    setIsSubmitting(false);
    if (status === 'signed_in') {
      setAuthModalOpen(false);
    } else if (status === 'needs_profile') {
      setTab('register');
      setStep(1);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.trim().length < 6) {
      showToast(
        language === 'bn' ? 'দয়া করে সঠিক নাম ও মোবাইল নম্বর দিন।' : 'Please enter valid name and phone number.',
        'error'
      );
      setStep(1);
      return;
    }

    setIsSubmitting(true);
    const created = await registerDonor({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || firebaseUser?.email || '',
      bloodGroup,
      division,
      district,
      upazila,
      address: address.trim() || `${upazila}, ${district}`,
      lastDonationDate: lastDonationDate || '',
      isAvailable,
      bio: bio.trim() || 'স্বেচ্ছায় রক্তদান করি। মানবতার পাশে দাঁড়াতে প্রস্তুত।',
      gender,
      age: Number(age) >= 16 && Number(age) <= 100 ? Math.round(Number(age)) : 24,
    });
    setIsSubmitting(false);

    if (created) {
      setAuthModalOpen(false);
      setStep(1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto shadow-2xl dark:bg-neutral-900 dark:border dark:border-neutral-800 transition-all">
        {/* Close Button */}
        <button
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-700 transition-colors"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Tab Toggle */}
        <div className="flex border-b border-neutral-200 dark:border-neutral-800 pb-3 mb-5">
          <button
            onClick={() => {
              setTab('login');
              setStep(1);
            }}
            className={`pb-2 text-sm font-semibold transition-colors mr-6 ${
              tab === 'login'
                ? 'border-b-2 border-rose-600 text-rose-600 dark:text-rose-400'
                : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
            }`}
          >
            {language === 'bn' ? 'লগইন করুন' : 'Sign In'}
          </button>
          <button
            onClick={() => {
              setTab('register');
              setStep(1);
            }}
            className={`pb-2 text-sm font-semibold transition-colors ${
              tab === 'register'
                ? 'border-b-2 border-rose-600 text-rose-600 dark:text-rose-400'
                : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400'
            }`}
          >
            {language === 'bn' ? 'রক্তদাতা নিবন্ধন' : 'Join as Blood Donor'}
          </button>
        </div>

        {/* LOGIN TAB (Google Authentication) */}
        {tab === 'login' && (
          <div className="space-y-4 py-2">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                {language === 'bn' ? 'গুগল অ্যাকাউন্ট দিয়ে নিরাপদ লগইন' : 'Secure Sign In with Google'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto leading-relaxed">
                {language === 'bn'
                  ? 'আপনার রক্তদাতা প্রোফাইল, জরুরি আবেদন ও সরাসরি চ্যাট ব্যবহার করতে গুগল অ্যাকাউন্ট দিয়ে প্রবেশ করুন।'
                  : 'Use your verified Google account to manage your donor profile, post requests, and chat safely.'}
              </p>
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-3 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm disabled:opacity-50"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>
                {isSubmitting
                  ? language === 'bn' ? 'প্রক্রিয়াধীন...' : 'Signing in...'
                  : language === 'bn' ? 'গুগল অ্যাকাউন্ট দিয়ে এগিয়ে যান' : 'Continue with Google'}
              </span>
            </button>

            {authError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-left space-y-2">
                <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1 min-w-0">
                    <p className="font-bold">{authError.message}</p>
                    <p className="text-[10px] font-mono text-rose-600/80 dark:text-rose-400/80">
                      Error Code: {authError.code}
                    </p>
                  </div>
                </div>
                {authError.code === 'auth/unauthorized-domain' && authError.domain && (
                  <div className="pt-1 border-t border-rose-200/70 dark:border-rose-800/60 space-y-1.5 text-[11px] text-rose-800 dark:text-rose-200">
                    <p>
                      সমাধান: Firebase Console → Authentication → Settings → Authorized domains-এ গিয়ে নিচের ডোমেইনটি যোগ করুন:
                    </p>
                    <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-rose-200 dark:border-rose-800">
                      <span className="font-mono text-[10px] truncate">{authError.domain}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(authError.domain || '');
                          showToast('ডোমেইন কপি হয়েছে!');
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 shrink-0"
                      >
                        <Copy className="h-3 w-3" /> কপি
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setStep(1);
                }}
                className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                {language === 'bn' ? 'নতুন রক্তদাতা হিসেবে নিবন্ধন করতে এখানে ক্লিক করুন' : 'New here? Register as a donor'}
              </button>
            </div>
          </div>
        )}

        {/* REGISTRATION TAB (2 Steps, Backed by Google Auth & Firestore) */}
        {tab === 'register' && (
          <form onSubmit={handleCompleteRegistration}>
            {/* Step Indicators */}
            <div className="flex items-center justify-center gap-4 mb-5">
              <div className="flex items-center gap-1.5">
                <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  step >= 1 ? 'bg-rose-600 text-white' : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800'
                }`}>
                  1
                </span>
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  {language === 'bn' ? 'ব্যক্তিগত তথ্য' : 'Personal Info'}
                </span>
              </div>
              <div className="h-0.5 w-10 bg-neutral-200 dark:bg-neutral-700" />
              <div className="flex items-center gap-1.5">
                <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  step === 2 ? 'bg-rose-600 text-white' : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800'
                }`}>
                  2
                </span>
                <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  {language === 'bn' ? 'রক্তের গ্রুপ ও এলাকা' : 'Blood & Area'}
                </span>
              </div>
            </div>

            {firebaseUser && (
              <div className="mb-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 px-3 py-2 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  {language === 'bn'
                    ? `গুগল অ্যাকাউন্ট সংযুক্ত: ${firebaseUser.email}`
                    : `Connected Google account: ${firebaseUser.email}`}
                </span>
              </div>
            )}

            {/* STEP 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'সম্পূর্ণ নাম' : 'Full Name'} *
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                    <input
                      type="text"
                      required
                      placeholder="যেমন: মোঃ জাহিদ হাসান"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 pl-10 pr-3 py-2 text-sm focus:border-rose-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'} *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                    <input
                      type="tel"
                      required
                      placeholder="017XXXXXXXX"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 pl-10 pr-3 py-2 text-sm focus:border-rose-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {language === 'bn' ? 'ইমেইল' : 'Email'}
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
                      <input
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full rounded-lg border border-neutral-300 pl-10 pr-3 py-2 text-sm focus:border-rose-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {language === 'bn' ? 'বয়স' : 'Age'}
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      value={age}
                      onChange={e => setAge(Number(e.target.value))}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'লিঙ্গ' : 'Gender'}
                  </label>
                  <select
                    value={gender}
                    onChange={e => setGender(e.target.value as 'male' | 'female' | 'other')}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    <option value="male">{language === 'bn' ? 'পুরুষ' : 'Male'}</option>
                    <option value="female">{language === 'bn' ? 'নারী' : 'Female'}</option>
                    <option value="other">{language === 'bn' ? 'অন্যান্য' : 'Other'}</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!name.trim() || phone.trim().length < 6) {
                      showToast(
                        language === 'bn' ? 'দয়া করে নাম ও সঠিক মোবাইল নম্বর পূরণ করুন' : 'Please enter valid name and mobile number',
                        'error'
                      );
                      return;
                    }
                    setStep(2);
                  }}
                  className="w-full mt-2 min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 transition-colors"
                >
                  <span>{language === 'bn' ? 'পরবর্তী ধাপ' : 'Next Step'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* STEP 2: Blood Group & Location */}
            {step === 2 && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                    {language === 'bn' ? 'আপনার রক্তের গ্রুপ সিলেক্ট করুন' : 'Select Blood Group'} *
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as BloodGroup[]).map(bg => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => setBloodGroup(bg)}
                        className={`rounded-lg py-2 text-xs font-bold transition-all ${
                          bloodGroup === bg
                            ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 ring-2 ring-rose-600'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300'
                        }`}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {language === 'bn' ? 'বিভাগ' : 'Division'}
                    </label>
                    <select
                      value={division}
                      onChange={e => {
                        const div = e.target.value;
                        setDivision(div);
                        const match = BANGLADESH_DIVISIONS.find(d => d.division === div);
                        if (match && match.districts.length > 0) {
                          setDistrict(match.districts[0].name);
                          setUpazila(match.districts[0].upazilas[0] || '');
                        }
                      }}
                      className="w-full rounded-lg border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    >
                      {BANGLADESH_DIVISIONS.map(d => (
                        <option key={d.division} value={d.division}>
                          {d.division}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {language === 'bn' ? 'জেলা' : 'District'}
                    </label>
                    <select
                      value={district}
                      onChange={e => {
                        const dist = e.target.value;
                        setDistrict(dist);
                        const matchDist = currentDivisionData.districts.find(d => d.name === dist);
                        if (matchDist && matchDist.upazilas.length > 0) {
                          setUpazila(matchDist.upazilas[0]);
                        }
                      }}
                      className="w-full rounded-lg border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    >
                      {currentDivisionData.districts.map(d => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {language === 'bn' ? 'উপজেলা/এলাকা' : 'Area'}
                    </label>
                    <select
                      value={upazila}
                      onChange={e => setUpazila(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-2 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    >
                      {currentDistrictData.upazilas.map(u => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'বিস্তারিত ঠিকানা' : 'Detailed Address'}
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: রোড নং ৪, সেক্টর ৯"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'সংক্ষিপ্ত বার্তা (ঐচ্ছিক)' : 'Short Bio (Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: জরুরি রক্তের প্রয়োজনে যোগাযোগ করুন"
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {language === 'bn' ? 'শেষ রক্তদানের তারিখ' : 'Last Donation Date'}
                    </label>
                    <input
                      type="date"
                      value={lastDonationDate}
                      onChange={e => setLastDonationDate(e.target.value)}
                      className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                    />
                    <span className="text-[10px] text-neutral-400">
                      {language === 'bn' ? 'আগে না দিয়ে থাকলে ফাঁকা রাখুন' : 'Leave empty if never donated'}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                      {language === 'bn' ? 'রক্ত দিতে প্রস্তুত?' : 'Ready to Donate?'}
                    </label>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsAvailable(!isAvailable)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          isAvailable ? 'bg-emerald-500' : 'bg-neutral-300 dark:bg-neutral-700'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            isAvailable ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                      <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                        {isAvailable
                          ? language === 'bn' ? 'হ্যাঁ, রাজি' : 'Available'
                          : language === 'bn' ? 'এখন না' : 'Not now'}
                      </span>
                    </div>
                  </div>
                </div>

                {authError && (
                  <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-left space-y-2">
                    <div className="flex items-start gap-2 text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div className="text-xs space-y-1 min-w-0">
                        <p className="font-bold">{authError.message}</p>
                        <p className="text-[10px] font-mono text-rose-600/80 dark:text-rose-400/80">
                          Error Code: {authError.code}
                        </p>
                      </div>
                    </div>
                    {authError.code === 'auth/unauthorized-domain' && authError.domain && (
                      <div className="pt-1 border-t border-rose-200/70 dark:border-rose-800/60 space-y-1.5 text-[11px] text-rose-800 dark:text-rose-200">
                        <p>
                          সমাধান: Firebase Console → Authentication → Settings → Authorized domains-এ গিয়ে নিচের ডোমেইনটি যোগ করুন:
                        </p>
                        <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5 border border-rose-200 dark:border-rose-800">
                          <span className="font-mono text-[10px] truncate">{authError.domain}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(authError.domain || '');
                              showToast('ডোমেইন কপি হয়েছে!');
                            }}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 shrink-0"
                          >
                            <Copy className="h-3 w-3" /> কপি
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>{language === 'bn' ? 'পিছনে' : 'Back'}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700 transition-colors disabled:opacity-50"
                  >
                    <span>
                      {isSubmitting
                        ? language === 'bn' ? 'সংরক্ষণ হচ্ছে...' : 'Saving...'
                        : firebaseUser
                        ? language === 'bn' ? 'নিবন্ধন সম্পন্ন করুন' : 'Complete Registration'
                        : language === 'bn' ? 'গুগল দিয়ে যাচাই করে নিবন্ধন করুন' : 'Verify via Google & Register'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
};
