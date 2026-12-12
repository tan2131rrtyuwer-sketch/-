import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Donor,
  DonorBadge,
  BloodRequest,
  Hospital,
  SuccessStory,
  NotificationItem,
  ReportItem,
  BloodGroup,
  DonationRecord,
  SiteSettings,
  AdminEntry,
  DonationApplication,
  DonationApplicationStatus,
} from '../types';
import { ChatUser } from '../types/chat';
import { safeStorage } from '../utils/storage';
import { auth, googleProvider } from '../services/firebase';
import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { chatService } from '../services/chatService';
import { firestoreService, DEFAULT_SITE_SETTINGS } from '../services/firestoreService';

const ADMIN_EMAIL = 'tan2131rrtyuwer@gmail.com';
const LOCAL_STORAGE_PREFIX = 'roktobondhu_';

const computeBadge = (totalDonations: number): DonorBadge => {
  if (totalDonations >= 20) return 'platinum';
  if (totalDonations >= 10) return 'gold';
  if (totalDonations >= 4) return 'silver';
  return 'bronze';
};

interface AppContextType {
  donors: Donor[];
  requests: BloodRequest[];
  hospitals: Hospital[];
  stories: SuccessStory[];
  donationRecords: DonationRecord[];
  donationApplications: DonationApplication[];
  incomingDonationApplications: DonationApplication[];
  allDonationApplications: DonationApplication[];
  currentUser: Donor | null;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isLoadingData: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  siteSettings: SiteSettings;
  admins: AdminEntry[];
  language: 'bn' | 'en';
  darkMode: boolean;
  notifications: NotificationItem[];
  reports: ReportItem[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
  setLanguage: (lang: 'bn' | 'en') => void;
  toggleDarkMode: () => void;
  loginWithGoogle: () => Promise<'signed_in' | 'needs_profile' | 'error'>;
  logoutUser: () => Promise<void>;
  registerDonor: (
    donorData: Omit<Donor, 'id' | 'joinedDate' | 'badge' | 'totalDonations' | 'reportCount' | 'isVerified'>
  ) => Promise<Donor | null>;
  updateProfile: (updatedData: Partial<Donor>) => Promise<void>;
  toggleAvailability: () => Promise<void>;
  postBloodRequest: (
    reqData: Omit<BloodRequest, 'id' | 'createdAt' | 'status' | 'isVerified' | 'postedByUserId'>
  ) => Promise<BloodRequest | null>;
  markRequestFulfilled: (id: string) => Promise<void>;
  cancelRequest: (id: string) => Promise<void>;
  deleteRequest: (id: string) => Promise<void>;
  addHospital: (
    hospitalData: Omit<Hospital, 'id' | 'addedByUserId' | 'createdAt'>
  ) => Promise<Hospital | null>;
  addSuccessStory: (
    storyData: Omit<SuccessStory, 'id' | 'authorId' | 'likes' | 'createdAt'>
  ) => Promise<SuccessStory | null>;
  likeSuccessStory: (id: string, currentLikes: number, delta: 1 | -1) => Promise<void>;
  reportDonor: (
    report: Omit<ReportItem, 'id' | 'reporterId' | 'createdAt' | 'status'>
  ) => Promise<void>;
  resolveReport: (id: string, action: 'dismiss' | 'block') => Promise<void>;
  addDonationRecord: (record: Omit<DonationRecord, 'id'>) => Promise<void>;
  submitDonationApplication: (
    appData: Omit<DonationApplication, 'id' | 'donorUserId' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<DonationApplication | null>;
  updateDonationApplicationStatus: (
    id: string,
    status: DonationApplicationStatus,
    options?: { logDonationHospital?: string; logDonationRecipient?: string }
  ) => Promise<boolean>;
  deleteDonationApplication: (id: string) => Promise<boolean>;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
  refreshData: () => Promise<void>;
  // Complete Admin Control Actions
  saveSiteSettings: (settings: SiteSettings) => Promise<boolean>;
  adminGetDonorPrivateInfo: (uid: string) => Promise<{
    phone?: string;
    email?: string;
    address?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
  } | null>;
  adminUpdateDonor: (
    uid: string,
    updates: Partial<Donor>,
    privateUpdates?: { phone?: string; email?: string; address?: string }
  ) => Promise<boolean>;
  adminDeleteDonor: (uid: string) => Promise<boolean>;
  adminUpdateBloodRequest: (id: string, updates: Partial<BloodRequest>) => Promise<boolean>;
  adminUpdateHospital: (id: string, updates: Partial<Hospital>) => Promise<boolean>;
  adminDeleteHospital: (id: string) => Promise<boolean>;
  adminUpdateStory: (id: string, updates: Partial<SuccessStory>) => Promise<boolean>;
  adminDeleteStory: (id: string) => Promise<boolean>;
  adminSetReportStatus: (id: string, status: 'pending' | 'resolved' | 'dismissed') => Promise<boolean>;
  adminDeleteReport: (id: string) => Promise<boolean>;
  addCoAdmin: (entry: Omit<AdminEntry, 'addedBy' | 'createdAt'>) => Promise<boolean>;
  removeCoAdmin: (uid: string) => Promise<boolean>;
  // Modal states
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authModalTab: 'login' | 'register';
  setAuthModalTab: (tab: 'login' | 'register') => void;
  authError: { code: string; message: string; domain?: string } | null;
  clearAuthError: () => void;
  postRequestModalOpen: boolean;
  setPostRequestModalOpen: (open: boolean) => void;
  certificateModalDonor: Donor | null;
  setCertificateModalDonor: (donor: Donor | null) => void;
  reportModalDonor: Donor | null;
  setReportModalDonor: (donor: Donor | null) => void;
  // Quick Search filters
  presetBloodGroup: BloodGroup | '';
  setPresetBloodGroup: (bg: BloodGroup | '') => void;
  presetDistrict: string;
  setPresetDistrict: (dist: string) => void;
  navigateToSearchWithFilters: (bloodGroup?: BloodGroup | '', district?: string) => void;
  // Global Toast
  toast: { message: string; type: 'success' | 'info' | 'error' } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  // Real-time Chat state
  activeChatPartner: ChatUser | null;
  setActiveChatPartner: (partner: ChatUser | null) => void;
  startChatWithDonor: (donor: Donor | ChatUser) => void;
  totalChatUnreadCount: number;
  isMobileChatOpen: boolean;
  setIsMobileChatOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Clean up legacy mock/seed localStorage entries once
  useEffect(() => {
    const cleanKey = LOCAL_STORAGE_PREFIX + 'clean_v2';
    if (!safeStorage.getItem<string>(cleanKey, '')) {
      [
        'donors',
        'requests',
        'current_user',
        'is_admin',
        'firestore_seeded_v1',
      ].forEach(k => safeStorage.removeItem(LOCAL_STORAGE_PREFIX + k));
      safeStorage.setItem(cleanKey, 'true');
    }
  }, []);

  // 1. Language
  const [language, setLanguageState] = useState<'bn' | 'en'>(() => {
    const saved = safeStorage.getItem<'bn' | 'en'>(LOCAL_STORAGE_PREFIX + 'lang', 'bn');
    return saved === 'en' ? 'en' : 'bn';
  });

  const setLanguage = (lang: 'bn' | 'en') => {
    setLanguageState(lang);
    safeStorage.setItem(LOCAL_STORAGE_PREFIX + 'lang', lang);
  };

  // 2. Dark Mode
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = safeStorage.getItem<string>(LOCAL_STORAGE_PREFIX + 'theme', 'light');
    return saved === 'dark';
  });

  useEffect(() => {
    try {
      if (darkMode) {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
        document.body.classList.add('dark');
        safeStorage.setItem(LOCAL_STORAGE_PREFIX + 'theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.classList.remove('dark');
        safeStorage.setItem(LOCAL_STORAGE_PREFIX + 'theme', 'light');
      }
    } catch {
      // ignore
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(prev => !prev);

  // 3. Firestore Backed State
  const [donors, setDonors] = useState<Donor[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [donationRecords, setDonationRecords] = useState<DonationRecord[]>([]);
  const [donationApplications, setDonationApplications] = useState<DonationApplication[]>([]);
  const [incomingDonationApplications, setIncomingDonationApplications] = useState<DonationApplication[]>([]);
  const [allDonationApplications, setAllDonationApplications] = useState<DonationApplication[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [admins, setAdmins] = useState<AdminEntry[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  // 4. Auth State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<Donor | null>(null);
  const [isCoAdmin, setIsCoAdmin] = useState<boolean>(false);

  const isSuperAdmin = Boolean(
    firebaseUser?.emailVerified && firebaseUser?.email === ADMIN_EMAIL
  );
  const isAdmin = isSuperAdmin || isCoAdmin;

  // 5. UI State
  const [activeTab, setActiveTab] = useState<string>('home');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // 6. Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState<{ code: string; message: string; domain?: string } | null>(null);
  const [postRequestModalOpen, setPostRequestModalOpen] = useState(false);
  const [certificateModalDonor, setCertificateModalDonor] = useState<Donor | null>(null);
  const [reportModalDonor, setReportModalDonor] = useState<Donor | null>(null);

  // Preset search filters
  const [presetBloodGroup, setPresetBloodGroup] = useState<BloodGroup | ''>('');
  const [presetDistrict, setPresetDistrict] = useState<string>('');

  // Global Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'info' | 'error' = 'success') => {
      setToast({ message, type });
      setTimeout(() => {
        setToast(prev => (prev?.message === message ? null : prev));
      }, 3200);
    },
    []
  );

  // Guard admin route and disabled feature tabs for non-admins
  useEffect(() => {
    if (activeTab === 'admin' && authReady && !isAdmin) {
      setActiveTab('home');
      return;
    }
    if (!isAdmin) {
      if (activeTab === 'requests' && !siteSettings.features.requests) setActiveTab('home');
      if (activeTab === 'chat' && !siteSettings.features.chat) setActiveTab('home');
      if (activeTab === 'hospitals' && !siteSettings.features.hospitals) setActiveTab('home');
      if (activeTab === 'stories' && !siteSettings.features.stories) setActiveTab('home');
    }
  }, [activeTab, authReady, isAdmin, siteSettings.features]);

  // Fetch public data + global site settings from Firestore
  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [donorList, reqList, hospList, storyList, remoteSettings] = await Promise.all([
        firestoreService.listDonors().catch(() => []),
        firestoreService.listBloodRequests().catch(() => []),
        firestoreService.listHospitals().catch(() => []),
        firestoreService.listStories().catch(() => []),
        firestoreService.getSiteSettings().catch(() => null),
      ]);
      setDonors(isAdmin ? donorList : donorList.filter(d => !d.isBlocked));
      setRequests(reqList);
      setHospitals(hospList);
      setStories(storyList);
      if (remoteSettings) {
        setSiteSettings({
          ...DEFAULT_SITE_SETTINGS,
          ...remoteSettings,
          features: {
            ...DEFAULT_SITE_SETTINGS.features,
            ...(remoteSettings.features || {}),
          },
        });
      }
    } finally {
      setIsLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async user => {
      setFirebaseUser(user);
      if (user) {
        try {
          const [profile, donations, coAdminFlag, myApps, incomingApps] = await Promise.all([
            firestoreService.getDonorProfile(user.uid).catch(() => null),
            firestoreService.listDonations(user.uid).catch(() => []),
            firestoreService.isUserCoAdmin(user.uid).catch(() => false),
            firestoreService.listMyDonationApplications(user.uid).catch(() => []),
            firestoreService.listIncomingDonationApplications(user.uid).catch(() => []),
          ]);
          setCurrentUser(profile);
          setDonationRecords(donations);
          setIsCoAdmin(coAdminFlag);
          setDonationApplications(myApps);
          setIncomingDonationApplications(incomingApps);

          if (profile) {
            chatService
              .syncUserProfile({
                userId: user.uid,
                name: profile.name || user.displayName || 'রক্তদাতা',
                bloodGroup: profile.bloodGroup,
                district: profile.district,
                upazila: profile.upazila,
                avatarUrl: profile.avatarUrl || user.photoURL || '',
                isAvailable: profile.isAvailable,
                isOnline: true,
              })
              .catch(() => {});
          }
        } catch {
          setCurrentUser(null);
          setDonationRecords([]);
          setDonationApplications([]);
          setIncomingDonationApplications([]);
          setIsCoAdmin(false);
        }
      } else {
        setCurrentUser(null);
        setDonationRecords([]);
        setDonationApplications([]);
        setIncomingDonationApplications([]);
        setAllDonationApplications([]);
        setReports([]);
        setAdmins([]);
        setIsCoAdmin(false);
      }
      setAuthReady(true);
    });

    // Handle mobile redirect sign-in result if returning from Google OAuth redirect
    getRedirectResult(auth)
      .then(async res => {
        if (res?.user) {
          const existingProfile = await firestoreService.getDonorProfile(res.user.uid).catch(() => null);
          if (existingProfile?.isBlocked) {
            await signOut(auth);
            setCurrentUser(null);
            showToast(
              language === 'bn' ? 'এই অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।' : 'This account is suspended.',
              'error'
            );
          } else if (existingProfile) {
            showToast(
              language === 'bn' ? `স্বাগতম, ${existingProfile.name}!` : `Welcome, ${existingProfile.name}!`
            );
          } else {
            setAuthModalTab('register');
            setAuthModalOpen(true);
            showToast(
              language === 'bn'
                ? 'গুগল লগইন সম্পন্ন! এবার রক্তদাতা প্রোফাইল তথ্য পূরণ করুন।'
                : 'Signed in! Complete your donor profile.'
            );
          }
        }
      })
      .catch(err => {
        const code = err?.code || '';
        if (code) {
          const msg =
            code === 'auth/unauthorized-domain'
              ? `এই ডোমেইন (${typeof window !== 'undefined' ? window.location.hostname : ''}) Firebase-এ অনুমোদিত নয়।`
              : err?.message || 'গুগল লগইন ব্যর্থ হয়েছে';
          setAuthError({
            code,
            message: msg,
            domain: typeof window !== 'undefined' ? window.location.hostname : undefined,
          });
        }
      });

    return () => unsubscribe();
  }, []);

  // Load admin-only data (reports, full donor registry, co-admins, all donation applications) when admin logs in
  useEffect(() => {
    if (!isAdmin) {
      setReports([]);
      setAdmins([]);
      setAllDonationApplications([]);
      return;
    }
    Promise.all([
      firestoreService.listReports().catch(() => []),
      firestoreService.listDonors().catch(() => []),
      firestoreService.listAdmins().catch(() => []),
      firestoreService.listAllDonationApplications().catch(() => []),
    ]).then(([repList, fullDonors, adminList, allApps]) => {
      setReports(repList);
      if (fullDonors.length > 0) setDonors(fullDonors);
      setAdmins(adminList);
      setAllDonationApplications(allApps);
    });
  }, [isAdmin]);

  // Real-time Chat State
  const [activeChatPartner, setActiveChatPartner] = useState<ChatUser | null>(null);
  const [totalChatUnreadCount, setTotalChatUnreadCount] = useState<number>(0);
  const [isMobileChatOpen, setIsMobileChatOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!firebaseUser?.uid) {
      setTotalChatUnreadCount(0);
      return;
    }

    const unsubscribe = chatService.subscribeToConversations(firebaseUser.uid, convList => {
      let unreadSum = 0;
      convList.forEach(c => {
        unreadSum += c.unreadCounts?.[firebaseUser.uid] || 0;
      });
      setTotalChatUnreadCount(unreadSum);
    });

    return () => unsubscribe();
  }, [firebaseUser]);

  const navigateToSearchWithFilters = (bg?: BloodGroup | '', dist?: string) => {
    if (bg !== undefined) setPresetBloodGroup(bg);
    if (dist !== undefined) setPresetDistrict(dist || '');
    setActiveTab('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startChatWithDonor = (donor: any) => {
    const partnerId = donor.userId || donor.id;
    const partner: ChatUser = {
      userId: partnerId,
      name: donor.name,
      bloodGroup: donor.bloodGroup,
      district: donor.district || 'বাংলাদেশ',
      upazila: donor.upazila || '',
      avatarUrl: donor.avatarUrl || '',
      isAvailable: donor.isAvailable !== false,
    };
    setActiveChatPartner(partner);
    setActiveTab('chat');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const buildAuthErrorInfo = (err: any) => {
    const code = err?.code || 'auth/unknown';
    const domain = typeof window !== 'undefined' ? window.location.hostname : '';
    let message = err?.message || 'গুগল লগইন ব্যর্থ হয়েছে';

    if (code === 'auth/unauthorized-domain') {
      message =
        language === 'bn'
          ? `এই ওয়েবসাইট ডোমেইন (${domain}) Firebase Authorized Domains তালিকায় যুক্ত নেই।`
          : `Domain (${domain}) is not authorized in Firebase Console.`;
    } else if (code === 'auth/popup-blocked') {
      message =
        language === 'bn'
          ? 'ব্রাউজার গুগল পপ-আপ ব্লক করেছে। পপ-আপ Allow করুন অথবা Chrome/Safari ব্রাউজারে খুলুন।'
          : 'Popup blocked by browser. Please allow popups or open in Chrome/Safari.';
    } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      message =
        language === 'bn'
          ? 'গুগল লগইন সম্পন্ন করার আগেই পপ-আপ উইন্ডো বন্ধ হয়ে গেছে। আবার চেষ্টা করুন।'
          : 'Login popup was closed before signing in. Please try again.';
    } else if (code === 'auth/operation-not-allowed') {
      message =
        language === 'bn'
          ? 'Firebase Console-এ Google Sign-In চালু করা নেই (Authentication -> Sign-in method)।'
          : 'Google Sign-In provider is not enabled in Firebase Console.';
    } else if (code === 'auth/network-request-failed') {
      message =
        language === 'bn'
          ? 'ইন্টারনেট সংযোগের সমস্যার কারণে গুগল সার্ভারের সাথে সংযোগ করা যায়নি।'
          : 'Network error while connecting to Firebase Auth.';
    }
    return { code, message, domain };
  };

  // Real Google Authentication (supports mobile redirect fallback when not inside iframe)
  const loginWithGoogle = async (): Promise<'signed_in' | 'needs_profile' | 'error'> => {
    setAuthError(null);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      const user = res.user;
      if (!user) return 'error';

      const existingProfile = await firestoreService.getDonorProfile(user.uid).catch(() => null);
      if (existingProfile) {
        if (existingProfile.isBlocked) {
          await signOut(auth);
          setCurrentUser(null);
          showToast(
            language === 'bn' ? 'এই অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।' : 'This account is suspended.',
            'error'
          );
          return 'error';
        }
        setCurrentUser(existingProfile);
        showToast(
          language === 'bn' ? `স্বাগতম, ${existingProfile.name}!` : `Welcome, ${existingProfile.name}!`
        );
        return 'signed_in';
      }

      showToast(
        language === 'bn'
          ? 'গুগল লগইন সম্পন্ন! এবার রক্তদাতা প্রোফাইল তথ্য পূরণ করুন।'
          : 'Signed in! Complete your donor profile.'
      );
      return 'needs_profile';
    } catch (err: any) {
      const code = err?.code || '';
      const isTopWindow = typeof window !== 'undefined' && window.self === window.top;
      if (
        isTopWindow &&
        (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment')
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return 'signed_in';
        } catch (redirectErr: any) {
          const info = buildAuthErrorInfo(redirectErr);
          setAuthError(info);
          showToast(info.message, 'error');
          return 'error';
        }
      }
      const info = buildAuthErrorInfo(err);
      setAuthError(info);
      showToast(info.message, 'error');
      return 'error';
    }
  };

  const logoutUser = async () => {
    if (firebaseUser?.uid) {
      await chatService.updateOnlinePresence(firebaseUser.uid, false).catch(() => {});
    }
    await signOut(auth).catch(() => {});
    setCurrentUser(null);
    setDonationRecords([]);
    setReports([]);
    setActiveChatPartner(null);
    showToast(language === 'bn' ? 'লগআউট সফল হয়েছে' : 'Signed out');
  };

  const registerDonor = async (
    donorData: Omit<Donor, 'id' | 'joinedDate' | 'badge' | 'totalDonations' | 'reportCount' | 'isVerified'>
  ): Promise<Donor | null> => {
    setAuthError(null);
    let uid = auth.currentUser?.uid;
    let googlePhoto = auth.currentUser?.photoURL || '';
    let googleEmail = auth.currentUser?.email || '';

    if (!uid) {
      try {
        const res = await signInWithPopup(auth, googleProvider);
        uid = res.user?.uid;
        googlePhoto = res.user?.photoURL || '';
        googleEmail = res.user?.email || '';
      } catch (err: any) {
        const info = buildAuthErrorInfo(err);
        setAuthError(info);
        showToast(info.message, 'error');
        return null;
      }
    }

    if (!uid) return null;

    const initialDonations = donorData.lastDonationDate ? 1 : 0;
    const newDonor: Donor = {
      ...donorData,
      id: uid,
      email: donorData.email || googleEmail,
      avatarUrl: donorData.avatarUrl || googlePhoto,
      joinedDate: new Date().toISOString().split('T')[0],
      badge: computeBadge(initialDonations),
      totalDonations: initialDonations,
      reportCount: 0,
      isVerified: true,
      isBlocked: false,
    };

    try {
      await firestoreService.saveDonorProfile(uid, newDonor);
      setCurrentUser(newDonor);
      setDonors(prev => {
        const exists = prev.some(d => d.id === newDonor.id);
        return exists ? prev.map(d => (d.id === newDonor.id ? newDonor : d)) : [newDonor, ...prev];
      });

      setNotifications(prev => [
        {
          id: `notif-${Date.now()}`,
          title: language === 'bn' ? 'স্বাগতম রক্তবন্ধুতে!' : 'Welcome to RoktoBondhu!',
          message:
            language === 'bn'
              ? `আপনার প্রোফাইল সফলভাবে সংরক্ষিত হয়েছে। রক্তের গ্রুপ: ${newDonor.bloodGroup}`
              : `Your donor profile has been saved. Blood group: ${newDonor.bloodGroup}`,
          timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
          read: false,
          type: 'system',
        },
        ...prev,
      ]);
      showToast(language === 'bn' ? 'রক্তদাতা প্রোফাইল সফলভাবে সংরক্ষিত হয়েছে!' : 'Donor profile saved!');
      return newDonor;
    } catch (err: any) {
      const code = err?.code || 'firestore/save-failed';
      setAuthError({
        code,
        message:
          language === 'bn'
            ? 'গুগল লগইন হয়েছে, তবে প্রোফাইল সংরক্ষণে Firebase সমস্যা হয়েছে।'
            : 'Google signed in, but saving profile to Firebase failed.',
        domain: typeof window !== 'undefined' ? window.location.hostname : undefined,
      });
      showToast(language === 'bn' ? 'প্রোফাইল সংরক্ষণে সমস্যা হয়েছে।' : 'Failed to save profile.', 'error');
      return null;
    }
  };

  const updateProfile = async (updatedData: Partial<Donor>) => {
    if (!currentUser || !auth.currentUser) return;
    const updated: Donor = { ...currentUser, ...updatedData };
    try {
      await firestoreService.saveDonorProfile(auth.currentUser.uid, updated);
      setCurrentUser(updated);
      setDonors(prev => prev.map(d => (d.id === updated.id ? updated : d)));
      showToast(language === 'bn' ? 'প্রোফাইল তথ্য আপডেট হয়েছে।' : 'Profile updated.');
    } catch {
      showToast(language === 'bn' ? 'তথ্য আপডেট করা যায়নি।' : 'Failed to update profile.', 'error');
    }
  };

  const toggleAvailability = async () => {
    if (!currentUser || !auth.currentUser) return;
    const updated: Donor = { ...currentUser, isAvailable: !currentUser.isAvailable };
    try {
      await firestoreService.saveDonorProfile(auth.currentUser.uid, updated);
      setCurrentUser(updated);
      setDonors(prev => prev.map(d => (d.id === updated.id ? updated : d)));
      showToast(
        updated.isAvailable
          ? language === 'bn'
            ? 'স্ট্যাটাস: রক্ত দিতে প্রস্তুত'
            : 'Status: Ready to donate'
          : language === 'bn'
          ? 'স্ট্যাটাস: বিশ্রামে আছেন'
          : 'Status: Resting'
      );
    } catch {
      showToast(language === 'bn' ? 'স্ট্যাটাস পরিবর্তন করা যায়নি।' : 'Failed to update status.', 'error');
    }
  };

  const postBloodRequest = async (
    reqData: Omit<BloodRequest, 'id' | 'createdAt' | 'status' | 'isVerified' | 'postedByUserId'>
  ): Promise<BloodRequest | null> => {
    if (!auth.currentUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'অনুরোধ পোস্ট করতে আগে গুগল দিয়ে লগইন করুন।' : 'Sign in to post a request.', 'info');
      return null;
    }

    try {
      const created = await firestoreService.createBloodRequest({
        ...reqData,
        postedByUserId: auth.currentUser.uid,
      });
      setRequests(prev => [created, ...prev]);
      showToast(language === 'bn' ? 'জরুরি রক্তের অনুরোধ সফলভাবে পোস্ট হয়েছে!' : 'Blood request posted!');
      return created;
    } catch {
      showToast(language === 'bn' ? 'অনুরোধ প্রকাশ করতে সমস্যা হয়েছে।' : 'Failed to post request.', 'error');
      return null;
    }
  };

  const markRequestFulfilled = async (id: string) => {
    try {
      await firestoreService.updateBloodRequestStatus(id, 'fulfilled');
      setRequests(prev => prev.map(r => (r.id === id ? { ...r, status: 'fulfilled' } : r)));
      showToast(language === 'bn' ? 'রক্তের অনুরোধ সম্পন্ন হিসেবে চিহ্নিত হয়েছে।' : 'Request marked fulfilled.');
    } catch {
      showToast(language === 'bn' ? 'শুধুমাত্র পোস্টদাতা বা অ্যাডমিন এটি পরিবর্তন করতে পারবেন।' : 'Permission denied.', 'error');
    }
  };

  const cancelRequest = async (id: string) => {
    try {
      await firestoreService.updateBloodRequestStatus(id, 'cancelled');
      setRequests(prev => prev.map(r => (r.id === id ? { ...r, status: 'cancelled' } : r)));
      showToast(language === 'bn' ? 'রক্তের আবেদন বাতিল করা হয়েছে।' : 'Request cancelled.');
    } catch {
      showToast(language === 'bn' ? 'আবেদন বাতিল করা যায়নি।' : 'Permission denied.', 'error');
    }
  };

  const deleteRequest = async (id: string) => {
    try {
      await firestoreService.deleteBloodRequest(id);
      setRequests(prev => prev.filter(r => r.id !== id));
      showToast(language === 'bn' ? 'অনুরোধটি মুছে ফেলা হয়েছে।' : 'Request deleted.');
    } catch {
      showToast(language === 'bn' ? 'অনুরোধ মুছে ফেলা যায়নি।' : 'Failed to delete request.', 'error');
    }
  };

  const addHospital = async (
    hospitalData: Omit<Hospital, 'id' | 'addedByUserId' | 'createdAt'>
  ): Promise<Hospital | null> => {
    if (!auth.currentUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'ব্লাড ব্যাংক যোগ করতে লগইন করুন।' : 'Sign in to add a blood bank.', 'info');
      return null;
    }
    try {
      const created = await firestoreService.createHospital(hospitalData);
      setHospitals(prev => [created, ...prev]);
      showToast(language === 'bn' ? 'ব্লাড ব্যাংক সফলভাবে যুক্ত হয়েছে!' : 'Blood bank added!');
      return created;
    } catch {
      showToast(language === 'bn' ? 'ব্লাড ব্যাংক যোগ করা যায়নি।' : 'Failed to add blood bank.', 'error');
      return null;
    }
  };

  const addSuccessStory = async (
    storyData: Omit<SuccessStory, 'id' | 'authorId' | 'likes' | 'createdAt'>
  ): Promise<SuccessStory | null> => {
    if (!auth.currentUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'গল্প শেয়ার করতে লগইন করুন।' : 'Sign in to share a story.', 'info');
      return null;
    }
    try {
      const created = await firestoreService.createStory(storyData);
      setStories(prev => [created, ...prev]);
      showToast(language === 'bn' ? 'আপনার অনুপ্রেরণামূলক গল্পটি প্রকাশিত হয়েছে!' : 'Story published!');
      return created;
    } catch {
      showToast(language === 'bn' ? 'গল্প প্রকাশ করা যায়নি।' : 'Failed to publish story.', 'error');
      return null;
    }
  };

  const likeSuccessStory = async (id: string, currentLikes: number, delta: 1 | -1) => {
    if (!auth.currentUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'ভালোবাসা জানাতে লগইন করুন।' : 'Sign in to like stories.', 'info');
      return;
    }
    const nextLikes = Math.max(0, currentLikes + delta);
    setStories(prev => prev.map(s => (s.id === id ? { ...s, likes: nextLikes } : s)));
    try {
      await firestoreService.updateStoryLikes(id, nextLikes);
    } catch {
      setStories(prev => prev.map(s => (s.id === id ? { ...s, likes: currentLikes } : s)));
    }
  };

  const reportDonor = async (
    report: Omit<ReportItem, 'id' | 'reporterId' | 'createdAt' | 'status'>
  ) => {
    if (!auth.currentUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'রিপোর্ট জমা দিতে আগে লগইন করুন।' : 'Sign in to submit a report.', 'info');
      return;
    }
    try {
      const created = await firestoreService.createReport(report);
      if (isAdmin) {
        setReports(prev => [created, ...prev]);
      }
      showToast(language === 'bn' ? 'রিপোর্ট জমা দেওয়া হয়েছে।' : 'Report submitted.');
    } catch {
      showToast(language === 'bn' ? 'রিপোর্ট জমা দেওয়া যায়নি।' : 'Failed to submit report.', 'error');
    }
  };

  const resolveReport = async (id: string, action: 'dismiss' | 'block') => {
    if (!isAdmin) return;
    const status = action === 'dismiss' ? 'dismissed' : 'resolved';
    try {
      await firestoreService.resolveReport(id, status);
      const target = reports.find(r => r.id === id);
      if (action === 'block' && target?.reportedUserId) {
        await firestoreService.updateDonorBlockedStatus(target.reportedUserId, true);
        setDonors(prev =>
          prev.map(d => (d.id === target.reportedUserId ? { ...d, isBlocked: true } : d))
        );
      }
      setReports(prev => prev.map(r => (r.id === id ? { ...r, status } : r)));
      showToast(language === 'bn' ? 'রিপোর্টটি নিষ্পত্তি করা হয়েছে।' : 'Report updated.');
    } catch {
      showToast(language === 'bn' ? 'রিপোর্ট আপডেট করা যায়নি।' : 'Failed to resolve report.', 'error');
    }
  };

  const addDonationRecord = async (record: Omit<DonationRecord, 'id'>) => {
    if (!currentUser || !auth.currentUser) return;
    try {
      const createdRecord = await firestoreService.addDonation(auth.currentUser.uid, record);
      setDonationRecords(prev => [createdRecord, ...prev]);

      const newTotal = currentUser.totalDonations + 1;
      const updated: Donor = {
        ...currentUser,
        totalDonations: newTotal,
        badge: computeBadge(newTotal),
        lastDonationDate: record.date,
        isAvailable: false,
      };
      await firestoreService.saveDonorProfile(auth.currentUser.uid, updated);
      setCurrentUser(updated);
      setDonors(prev => prev.map(d => (d.id === updated.id ? updated : d)));

      setNotifications(prev => [
        {
          id: `notif-${Date.now()}`,
          title: language === 'bn' ? 'রক্তদান সম্পন্ন হয়েছে' : 'Donation Logged',
          message:
            language === 'bn'
              ? `ধন্যবাদ! আপনার রক্তদান রেকর্ড সংরক্ষণ করা হয়েছে। মোট রক্তদান: ${newTotal} বার।`
              : `Thank you! Your donation was recorded. Total donations: ${newTotal} times.`,
          timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
          read: false,
          type: 'system',
        },
        ...prev,
      ]);
      showToast(language === 'bn' ? 'রক্তদানের রেকর্ড সংরক্ষণ করা হয়েছে।' : 'Donation logged!');
    } catch {
      showToast(language === 'bn' ? 'রক্তদান রেকর্ড যোগ করা যায়নি।' : 'Failed to log donation.', 'error');
    }
  };

  const submitDonationApplication = async (
    appData: Omit<DonationApplication, 'id' | 'donorUserId' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<DonationApplication | null> => {
    if (!auth.currentUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'রক্তদানের ফরম জমা দিতে আগে লগইন করুন।' : 'Sign in first.', 'info');
      return null;
    }
    try {
      const created = await firestoreService.createDonationApplication(appData);
      setDonationApplications(prev => [created, ...prev]);
      if (isAdmin) {
        setAllDonationApplications(prev => [created, ...prev]);
      }

      if (currentUser && appData.donationType === 'voluntary_pledge' && !currentUser.isAvailable) {
        const updatedProfile: Donor = { ...currentUser, isAvailable: true };
        await firestoreService.saveDonorProfile(auth.currentUser.uid, updatedProfile).catch(() => {});
        setCurrentUser(updatedProfile);
        setDonors(prev => prev.map(d => (d.id === updatedProfile.id ? updatedProfile : d)));
      }

      setNotifications(prev => [
        {
          id: `notif-dapp-${Date.now()}`,
          title: language === 'bn' ? 'রক্তদানের ফরম জমা হয়েছে' : 'Donation Form Submitted',
          message:
            created.donationType === 'request_response' && created.targetPatientName
              ? `আপনি "${created.targetPatientName}"-এর জন্য রক্তদানের ফরম পূরণ করেছেন।`
              : `আপনার স্বেচ্ছায় রক্তদানের ফরম (${created.bloodGroup}) সফলভাবে সংরক্ষিত হয়েছে।`,
          timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
          read: false,
          type: 'system',
        },
        ...prev,
      ]);

      showToast(
        language === 'bn'
          ? 'আপনার রক্তদানের ফরম সফলভাবে জমা হয়েছে!'
          : 'Your blood donation form has been submitted!'
      );
      return created;
    } catch {
      showToast(
        language === 'bn' ? 'রক্তদানের ফরম জমা দিতে সমস্যা হয়েছে।' : 'Failed to submit donation form.',
        'error'
      );
      return null;
    }
  };

  const updateDonationApplicationStatus = async (
    id: string,
    status: DonationApplicationStatus,
    options?: { logDonationHospital?: string; logDonationRecipient?: string }
  ): Promise<boolean> => {
    try {
      await firestoreService.updateDonationApplicationStatus(id, status);
      const now = new Date().toISOString();
      setDonationApplications(prev =>
        prev.map(a => (a.id === id ? { ...a, status, updatedAt: now } : a))
      );
      setIncomingDonationApplications(prev =>
        prev.map(a => (a.id === id ? { ...a, status, updatedAt: now } : a))
      );
      setAllDonationApplications(prev =>
        prev.map(a => (a.id === id ? { ...a, status, updatedAt: now } : a))
      );

      if (status === 'completed' && options?.logDonationHospital && currentUser) {
        const targetApp = donationApplications.find(a => a.id === id);
        if (!targetApp || targetApp.donorUserId === currentUser.id) {
          await addDonationRecord({
            donorId: currentUser.id,
            date: now.split('T')[0],
            hospital: options.logDonationHospital,
            recipientName: options.logDonationRecipient || (language === 'bn' ? 'রোগী' : 'Patient'),
            units: 1,
            notes: 'প্রোফাইল রক্তদান ফরম থেকে সম্পন্ন',
          });
        }
      } else {
        showToast(
          language === 'bn' ? 'রক্তদানের আবেদনের স্ট্যাটাস আপডেট হয়েছে।' : 'Application status updated.'
        );
      }
      return true;
    } catch {
      showToast(language === 'bn' ? 'স্ট্যাটাস আপডেট করা যায়নি।' : 'Failed to update status.', 'error');
      return false;
    }
  };

  const deleteDonationApplication = async (id: string): Promise<boolean> => {
    try {
      await firestoreService.deleteDonationApplication(id);
      setDonationApplications(prev => prev.filter(a => a.id !== id));
      setIncomingDonationApplications(prev => prev.filter(a => a.id !== id));
      setAllDonationApplications(prev => prev.filter(a => a.id !== id));
      showToast(language === 'bn' ? 'রক্তদানের ফরমটি মুছে ফেলা হয়েছে।' : 'Donation form deleted.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'ফরম মুছে ফেলা যায়নি।' : 'Failed to delete donation form.', 'error');
      return false;
    }
  };

  // ---------------- COMPLETE ADMIN CONTROL METHODS ----------------
  const saveSiteSettings = async (settings: SiteSettings): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      const saved = await firestoreService.saveSiteSettings(settings);
      setSiteSettings(saved);
      showToast(language === 'bn' ? 'ওয়েবসাইটের সেটিংস সফলভাবে সংরক্ষিত হয়েছে!' : 'Site settings saved!');
      return true;
    } catch {
      showToast(language === 'bn' ? 'সেটিংস সংরক্ষণ করা যায়নি।' : 'Failed to save site settings.', 'error');
      return false;
    }
  };

  const adminGetDonorPrivateInfo = async (uid: string) => {
    if (!isAdmin) return null;
    try {
      return await firestoreService.adminGetDonorPrivateInfo(uid);
    } catch {
      return null;
    }
  };

  const adminUpdateDonor = async (
    uid: string,
    updates: Partial<Donor>,
    privateUpdates?: { phone?: string; email?: string; address?: string }
  ): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminUpdateDonor(uid, updates, privateUpdates);
      setDonors(prev =>
        prev.map(d =>
          d.id === uid
            ? {
                ...d,
                ...updates,
                ...(privateUpdates?.phone !== undefined ? { phone: privateUpdates.phone } : {}),
                ...(privateUpdates?.email !== undefined ? { email: privateUpdates.email } : {}),
                ...(privateUpdates?.address !== undefined ? { address: privateUpdates.address } : {}),
              }
            : d
        )
      );
      if (currentUser?.id === uid) {
        setCurrentUser(prev => (prev ? { ...prev, ...updates } : prev));
      }
      showToast(language === 'bn' ? 'রক্তদাতার তথ্য আপডেট হয়েছে।' : 'Donor updated.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'রক্তদাতার তথ্য আপডেট করা যায়নি।' : 'Failed to update donor.', 'error');
      return false;
    }
  };

  const adminDeleteDonor = async (uid: string): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminDeleteDonor(uid);
      setDonors(prev => prev.filter(d => d.id !== uid));
      showToast(language === 'bn' ? 'রক্তদাতার প্রোফাইল মুছে ফেলা হয়েছে।' : 'Donor profile deleted.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'প্রোফাইল মুছে ফেলা যায়নি।' : 'Failed to delete donor.', 'error');
      return false;
    }
  };

  const adminUpdateBloodRequest = async (id: string, updates: Partial<BloodRequest>): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminUpdateBloodRequest(id, updates);
      setRequests(prev => prev.map(r => (r.id === id ? { ...r, ...updates } : r)));
      showToast(language === 'bn' ? 'রক্তের অনুরোধ আপডেট হয়েছে।' : 'Blood request updated.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'অনুরোধ আপডেট করা যায়নি।' : 'Failed to update request.', 'error');
      return false;
    }
  };

  const adminUpdateHospital = async (id: string, updates: Partial<Hospital>): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminUpdateHospital(id, updates);
      setHospitals(prev => prev.map(h => (h.id === id ? { ...h, ...updates } : h)));
      showToast(language === 'bn' ? 'ব্লাড ব্যাংক তথ্য আপডেট হয়েছে।' : 'Hospital updated.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'তথ্য আপডেট করা যায়নি।' : 'Failed to update hospital.', 'error');
      return false;
    }
  };

  const adminDeleteHospital = async (id: string): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminDeleteHospital(id);
      setHospitals(prev => prev.filter(h => h.id !== id));
      showToast(language === 'bn' ? 'ব্লাড ব্যাংক মুছে ফেলা হয়েছে।' : 'Hospital deleted.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'মুছে ফেলা যায়নি।' : 'Failed to delete hospital.', 'error');
      return false;
    }
  };

  const adminUpdateStory = async (id: string, updates: Partial<SuccessStory>): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminUpdateStory(id, updates);
      setStories(prev => prev.map(s => (s.id === id ? { ...s, ...updates } : s)));
      showToast(language === 'bn' ? 'গল্প আপডেট হয়েছে।' : 'Story updated.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'গল্প আপডেট করা যায়নি।' : 'Failed to update story.', 'error');
      return false;
    }
  };

  const adminDeleteStory = async (id: string): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminDeleteStory(id);
      setStories(prev => prev.filter(s => s.id !== id));
      showToast(language === 'bn' ? 'গল্পটি মুছে ফেলা হয়েছে।' : 'Story deleted.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'গল্প মুছে ফেলা যায়নি।' : 'Failed to delete story.', 'error');
      return false;
    }
  };

  const adminSetReportStatus = async (
    id: string,
    status: 'pending' | 'resolved' | 'dismissed'
  ): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.resolveReport(id, status);
      setReports(prev => prev.map(r => (r.id === id ? { ...r, status } : r)));
      showToast(language === 'bn' ? 'রিপোর্ট স্ট্যাটাস আপডেট হয়েছে।' : 'Report status updated.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'রিপোর্ট স্ট্যাটাস আপডেট করা যায়নি।' : 'Failed to update report.', 'error');
      return false;
    }
  };

  const adminDeleteReport = async (id: string): Promise<boolean> => {
    if (!isAdmin) return false;
    try {
      await firestoreService.adminDeleteReport(id);
      setReports(prev => prev.filter(r => r.id !== id));
      showToast(language === 'bn' ? 'রিপোর্ট লগ মুছে ফেলা হয়েছে।' : 'Report deleted.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'রিপোর্ট মুছে ফেলা যায়নি।' : 'Failed to delete report.', 'error');
      return false;
    }
  };

  const addCoAdmin = async (
    entry: Omit<AdminEntry, 'addedBy' | 'createdAt'>
  ): Promise<boolean> => {
    if (!isSuperAdmin) {
      showToast(language === 'bn' ? 'শুধুমাত্র মূল অ্যাডমিন সহ-অ্যাডমিন যুক্ত করতে পারবেন।' : 'Super admin only.', 'error');
      return false;
    }
    try {
      const created = await firestoreService.addAdmin(entry);
      setAdmins(prev => {
        const exists = prev.some(a => a.uid === created.uid);
        return exists ? prev.map(a => (a.uid === created.uid ? created : a)) : [created, ...prev];
      });
      showToast(language === 'bn' ? 'নতুন সহ-অ্যাডমিন যুক্ত করা হয়েছে!' : 'Co-admin added!');
      return true;
    } catch {
      showToast(language === 'bn' ? 'সহ-অ্যাডমিন যুক্ত করা যায়নি।' : 'Failed to add co-admin.', 'error');
      return false;
    }
  };

  const removeCoAdmin = async (uid: string): Promise<boolean> => {
    if (!isSuperAdmin) return false;
    try {
      await firestoreService.removeAdmin(uid);
      setAdmins(prev => prev.filter(a => a.uid !== uid));
      showToast(language === 'bn' ? 'সহ-অ্যাডমিন সরানো হয়েছে।' : 'Co-admin removed.');
      return true;
    } catch {
      showToast(language === 'bn' ? 'সহ-অ্যাডমিন সরানো যায়নি।' : 'Failed to remove co-admin.', 'error');
      return false;
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <AppContext.Provider
      value={{
        donors,
        requests,
        hospitals,
        stories,
        donationRecords,
        donationApplications,
        incomingDonationApplications,
        allDonationApplications,
        currentUser,
        firebaseUser,
        authReady,
        isLoadingData,
        isAdmin,
        isSuperAdmin,
        siteSettings,
        admins,
        language,
        darkMode,
        notifications,
        reports,
        activeTab,
        setActiveTab,
        setLanguage,
        toggleDarkMode,
        loginWithGoogle,
        logoutUser,
        registerDonor,
        updateProfile,
        toggleAvailability,
        postBloodRequest,
        markRequestFulfilled,
        cancelRequest,
        deleteRequest,
        addHospital,
        addSuccessStory,
        likeSuccessStory,
        reportDonor,
        resolveReport,
        addDonationRecord,
        submitDonationApplication,
        updateDonationApplicationStatus,
        deleteDonationApplication,
        markNotificationRead,
        clearNotifications,
        refreshData,
        saveSiteSettings,
        adminGetDonorPrivateInfo,
        adminUpdateDonor,
        adminDeleteDonor,
        adminUpdateBloodRequest,
        adminUpdateHospital,
        adminDeleteHospital,
        adminUpdateStory,
        adminDeleteStory,
        adminSetReportStatus,
        adminDeleteReport,
        addCoAdmin,
        removeCoAdmin,
        authModalOpen,
        setAuthModalOpen,
        authModalTab,
        setAuthModalTab,
        authError,
        clearAuthError,
        postRequestModalOpen,
        setPostRequestModalOpen,
        certificateModalDonor,
        setCertificateModalDonor,
        reportModalDonor,
        setReportModalDonor,
        presetBloodGroup,
        setPresetBloodGroup,
        presetDistrict,
        setPresetDistrict,
        navigateToSearchWithFilters,
        toast,
        showToast,
        activeChatPartner,
        setActiveChatPartner,
        startChatWithDonor,
        totalChatUnreadCount,
        isMobileChatOpen,
        setIsMobileChatOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
