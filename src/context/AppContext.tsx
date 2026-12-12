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
} from '../types';
import { ChatUser } from '../types/chat';
import { safeStorage } from '../utils/storage';
import { auth, googleProvider } from '../services/firebase';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { chatService } from '../services/chatService';
import { firestoreService } from '../services/firestoreService';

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
  currentUser: Donor | null;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isLoadingData: boolean;
  isAdmin: boolean;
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
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
  refreshData: () => Promise<void>;
  // Modal states
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  authModalTab: 'login' | 'register';
  setAuthModalTab: (tab: 'login' | 'register') => void;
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
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  // 4. Auth State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<Donor | null>(null);

  const isAdmin = Boolean(
    firebaseUser?.emailVerified && firebaseUser?.email === ADMIN_EMAIL
  );

  // 5. UI State
  const [activeTab, setActiveTab] = useState<string>('home');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // 6. Modals
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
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

  // Guard admin route if user signs out or isn't admin
  useEffect(() => {
    if (activeTab === 'admin' && authReady && !isAdmin) {
      setActiveTab('home');
    }
  }, [activeTab, authReady, isAdmin]);

  // Fetch public data from Firestore
  const refreshData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [donorList, reqList, hospList, storyList] = await Promise.all([
        firestoreService.listDonors().catch(() => []),
        firestoreService.listBloodRequests().catch(() => []),
        firestoreService.listHospitals().catch(() => []),
        firestoreService.listStories().catch(() => []),
      ]);
      setDonors(donorList.filter(d => !d.isBlocked));
      setRequests(reqList);
      setHospitals(hospList);
      setStories(storyList);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async user => {
      setFirebaseUser(user);
      if (user) {
        try {
          const [profile, donations] = await Promise.all([
            firestoreService.getDonorProfile(user.uid).catch(() => null),
            firestoreService.listDonations(user.uid).catch(() => []),
          ]);
          setCurrentUser(profile);
          setDonationRecords(donations);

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
        }
      } else {
        setCurrentUser(null);
        setDonationRecords([]);
        setReports([]);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Load admin-only data (reports + full donor list including blocked) when admin logs in
  useEffect(() => {
    if (!isAdmin) {
      setReports([]);
      return;
    }
    Promise.all([
      firestoreService.listReports().catch(() => []),
      firestoreService.listDonors().catch(() => []),
    ]).then(([repList, fullDonors]) => {
      setReports(repList);
      if (fullDonors.length > 0) setDonors(fullDonors);
    });
  }, [isAdmin]);

  // Real-time Chat State
  const [activeChatPartner, setActiveChatPartner] = useState<ChatUser | null>(null);
  const [totalChatUnreadCount, setTotalChatUnreadCount] = useState<number>(0);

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

  // Real Google Authentication
  const loginWithGoogle = async (): Promise<'signed_in' | 'needs_profile' | 'error'> => {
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
      showToast(err?.message || 'গুগল লগইন ব্যর্থ হয়েছে', 'error');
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
    let uid = auth.currentUser?.uid;
    let googlePhoto = auth.currentUser?.photoURL || '';
    let googleEmail = auth.currentUser?.email || '';

    if (!uid) {
      try {
        const res = await signInWithPopup(auth, googleProvider);
        uid = res.user?.uid;
        googlePhoto = res.user?.photoURL || '';
        googleEmail = res.user?.email || '';
      } catch {
        showToast(
          language === 'bn' ? 'প্রোফাইল তৈরি করতে প্রথমে গুগল লগইন প্রয়োজন।' : 'Please sign in with Google first.',
          'error'
        );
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
    } catch {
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
        currentUser,
        firebaseUser,
        authReady,
        isLoadingData,
        isAdmin,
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
        deleteRequest,
        addHospital,
        addSuccessStory,
        likeSuccessStory,
        reportDonor,
        resolveReport,
        addDonationRecord,
        markNotificationRead,
        clearNotifications,
        refreshData,
        authModalOpen,
        setAuthModalOpen,
        authModalTab,
        setAuthModalTab,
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
