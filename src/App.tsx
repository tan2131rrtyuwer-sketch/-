import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { PostRequestModal } from './components/PostRequestModal';
import { DonorCertificateModal } from './components/DonorCertificateModal';
import { ReportDonorModal } from './components/ReportDonorModal';
import { ToastNotification } from './components/ToastNotification';
import { HomeView } from './views/HomeView';
import { SearchDonorsView } from './views/SearchDonorsView';
import { EmergencyRequestsView } from './views/EmergencyRequestsView';
import { DashboardView } from './views/DashboardView';
import { HospitalDirectoryView } from './views/HospitalDirectoryView';
import { SuccessStoriesView } from './views/SuccessStoriesView';
import { AdminView } from './views/AdminView';
import { ChatView } from './views/ChatView';
import { Megaphone, AlertTriangle, Wrench, Shield, LogIn } from 'lucide-react';

const MainContent: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    darkMode,
    isMobileChatOpen,
    siteSettings,
    isAdmin,
    language,
    loginWithGoogle,
    firebaseUser,
  } = useApp();

  const inMobileChatConversation = activeTab === 'chat' && isMobileChatOpen;

  // Enforce Maintenance Mode for non-admin visitors
  if (siteSettings.maintenanceMode && !isAdmin) {
    return (
      <div className={`min-h-[100dvh] flex flex-col items-center justify-center px-4 py-10 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${darkMode ? 'dark' : ''}`}>
        <div className="max-w-md w-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-xl space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
            <Wrench className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-block rounded-full bg-amber-50 dark:bg-amber-950/50 px-3 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
              {language === 'bn' ? siteSettings.siteNameBn : siteSettings.siteNameEn}
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {language === 'bn' ? 'রক্ষণাবেক্ষণ মোড চালু রয়েছে' : 'Site Under Maintenance'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {siteSettings.maintenanceMessageBn ||
                (language === 'bn'
                  ? 'ওয়েবসাইটের জরুরি আপডেট কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
                  : 'We are currently performing scheduled maintenance. Please check back shortly.')}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => loginWithGoogle()}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-2.5 text-xs font-bold hover:opacity-90 transition-opacity"
            >
              <LogIn className="h-4 w-4" />
              <span>
                {firebaseUser
                  ? language === 'bn'
                    ? 'অ্যাডমিন অ্যাকাউন্ট দিয়ে লগইন করুন'
                    : 'Sign in with Admin Google Account'
                  : language === 'bn'
                  ? 'অ্যাডমিন লগইন'
                  : 'Admin Sign In'}
              </span>
            </button>
          </div>
        </div>
        <ToastNotification />
      </div>
    );
  }

  const announcementText =
    language === 'bn'
      ? siteSettings.announcementTextBn
      : siteSettings.announcementTextEn || siteSettings.announcementTextBn;

  const announcementClasses =
    siteSettings.announcementType === 'urgent'
      ? 'bg-gradient-to-r from-rose-600 to-red-600 text-white'
      : siteSettings.announcementType === 'warning'
      ? 'bg-amber-500 text-slate-950'
      : 'bg-slate-900 dark:bg-slate-800 text-white';

  return (
    <div className={`min-h-[100dvh] flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200 ${darkMode ? 'dark' : ''}`}>
      {/* Admin-only active maintenance indicator */}
      {siteSettings.maintenanceMode && isAdmin && (
        <div className="bg-amber-500 text-slate-950 px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" />
            <span>{language === 'bn' ? 'মেইনটেন্যান্স মোড চালু আছে (সাধারণ ভিজিটররা সাইট দেখতে পাচ্ছেন না)' : 'Maintenance Mode is ACTIVE for public visitors'}</span>
          </span>
          {activeTab !== 'admin' && (
            <button
              onClick={() => setActiveTab('admin')}
              className="underline font-black hover:opacity-80"
            >
              {language === 'bn' ? 'অ্যাডমিন প্যানেলে যান' : 'Open Admin Panel'}
            </button>
          )}
        </div>
      )}

      {/* Global Announcement Banner (Controlled by Admin) */}
      {siteSettings.announcementEnabled && announcementText && (
        <div className={`${announcementClasses} px-4 py-2 text-xs font-semibold text-center`}>
          <div className="mx-auto max-w-7xl flex items-center justify-center gap-2">
            {siteSettings.announcementType === 'urgent' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 animate-pulse" />
            ) : (
              <Megaphone className="h-4 w-4 shrink-0" />
            )}
            <span>{announcementText}</span>
          </div>
        </div>
      )}

      <Navbar />

      <main
        className={`flex-1 ${
          activeTab === 'chat'
            ? inMobileChatConversation
              ? 'pb-0 md:pb-4'
              : 'pb-16 md:pb-4'
            : 'pb-20 md:pb-6'
        }`}
      >
        {activeTab === 'home' && <HomeView />}
        {activeTab === 'search' && <SearchDonorsView />}
        {activeTab === 'requests' && <EmergencyRequestsView />}
        {activeTab === 'chat' && <ChatView />}
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'hospitals' && <HospitalDirectoryView />}
        {activeTab === 'stories' && <SuccessStoriesView />}
        {activeTab === 'admin' && <AdminView />}
      </main>

      <div className={activeTab === 'chat' ? 'hidden md:block' : ''}>
        <Footer />
      </div>

      {/* Global Toast */}
      <ToastNotification />

      {/* Global Modals */}
      <AuthModal />
      <PostRequestModal />
      <DonorCertificateModal />
      <ReportDonorModal />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
