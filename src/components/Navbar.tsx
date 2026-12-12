import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Droplet,
  Home,
  Users,
  AlertCircle,
  Building2,
  Heart,
  User,
  Shield,
  Sun,
  Moon,
  LogOut,
  Plus,
  Search,
  Bell,
  ChevronDown,
  MessageSquare,
  Menu,
  Globe,
  X,
} from 'lucide-react';
import { toBengaliNumber, parseBloodGroupQuery } from '../utils/translations';

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    currentUser,
    firebaseUser,
    logoutUser,
    isAdmin,
    notifications,
    markNotificationRead,
    clearNotifications,
    setAuthModalOpen,
    setAuthModalTab,
    setPostRequestModalOpen,
    navigateToSearchWithFilters,
    totalChatUnreadCount,
    isMobileChatOpen,
    siteSettings,
  } = useApp();

  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [headerSearchQuery, setHeaderSearchQuery] = useState('');

  const unreadNotifs = notifications.filter(n => !n.read).length;

  const features = siteSettings.features;
  const navItems = [
    { id: 'home', labelBn: 'হোম', labelEn: 'Home', Icon: Home, visible: true },
    { id: 'search', labelBn: 'রক্তদাতা', labelEn: 'Donors', Icon: Users, visible: true },
    { id: 'requests', labelBn: 'জরুরি অনুরোধ', labelEn: 'Requests', Icon: AlertCircle, badge: true, visible: isAdmin || features.requests },
    { id: 'chat', labelBn: 'চ্যাট', labelEn: 'Chat', Icon: MessageSquare, isChat: true, visible: isAdmin || features.chat },
    { id: 'hospitals', labelBn: 'ব্লাড ব্যাংক', labelEn: 'Blood Banks', Icon: Building2, visible: isAdmin || features.hospitals },
    { id: 'stories', labelBn: 'অনুপ্রেরণা', labelEn: 'Stories', Icon: Heart, visible: isAdmin || features.stories },
  ].filter(item => item.visible);

  const mobilePrimaryTabs = [
    { id: 'home', labelBn: 'হোম', labelEn: 'Home', Icon: Home, visible: true },
    { id: 'search', labelBn: 'রক্তদাতা', labelEn: 'Donors', Icon: Users, visible: true },
    { id: 'requests', labelBn: 'অনুরোধ', labelEn: 'Requests', Icon: AlertCircle, badge: true, visible: isAdmin || features.requests },
    { id: 'chat', labelBn: 'চ্যাট', labelEn: 'Chat', Icon: MessageSquare, isChat: true, visible: isAdmin || features.chat },
  ].filter(item => item.visible);

  const isSecondaryTabActive = ['hospitals', 'stories', 'dashboard', 'admin'].includes(activeTab);
  const hideMobileBottomNav = activeTab === 'chat' && isMobileChatOpen;

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = headerSearchQuery.trim();
    if (query) {
      const matchedBlood = parseBloodGroupQuery(query);
      if (matchedBlood) {
        navigateToSearchWithFilters(matchedBlood, '');
      } else {
        navigateToSearchWithFilters('', query);
      }
      setHeaderSearchQuery('');
    } else {
      setActiveTab('search');
    }
  };

  const handleNavigate = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMoreOpen(false);
    setUserDropdownOpen(false);
    setNotifDropdownOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Click-outside overlay for header dropdowns */}
      {(notifDropdownOpen || userDropdownOpen) && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => {
            setNotifDropdownOpen(false);
            setUserDropdownOpen(false);
          }}
        />
      )}

      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 transition-colors shadow-xs">
        <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Brand & Search */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              onClick={() => handleNavigate('home')}
              className="group flex items-center gap-2 text-left focus:outline-none whitespace-nowrap"
              title="রক্তবন্ধু হোম"
            >
              <div className="flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-xl md:rounded-2xl bg-gradient-to-tr from-rose-600 to-red-600 text-white shadow-md shadow-rose-600/20 group-hover:scale-105 transition-transform">
                <Droplet className="h-4 w-4 md:h-5 md:w-5 fill-white stroke-white" />
              </div>
              <div className="min-w-0">
                <span className="text-lg md:text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1 whitespace-nowrap">
                  {language === 'bn' ? siteSettings.siteNameBn : siteSettings.siteNameEn}
                </span>
                <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 leading-none hidden sm:block whitespace-nowrap">
                  {language === 'bn' ? siteSettings.taglineBn : siteSettings.taglineEn}
                </p>
              </div>
            </button>

            {/* Quick Search (Desktop) */}
            <form onSubmit={handleQuickSearch} className="relative hidden lg:block ml-2">
              <div className="flex items-center rounded-full bg-slate-100 dark:bg-slate-800/80 px-3.5 py-1.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-rose-500 border border-slate-200/60 dark:border-slate-700/60 transition-all">
                <Search className="h-3.5 w-3.5 text-slate-400 mr-2 shrink-0" />
                <input
                  type="text"
                  value={headerSearchQuery}
                  onChange={e => setHeaderSearchQuery(e.target.value)}
                  placeholder={language === 'bn' ? 'রক্তের গ্রুপ লিখুন (যেমন: A+, B+, O+)...' : 'Search blood group (e.g. A+, O+)...'}
                  className="w-56 bg-transparent text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </form>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {navItems.map(item => {
              const isActive = activeTab === item.id;
              const IconComponent = item.Icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
                  }`}
                >
                  <IconComponent className={`h-4 w-4 shrink-0 ${isActive ? 'text-rose-600 dark:text-rose-400' : ''}`} />
                  <span>{language === 'bn' ? item.labelBn : item.labelEn}</span>
                  {item.badge && (
                    <span className="flex h-2 w-2 rounded-full bg-rose-600 animate-ping" />
                  )}
                  {item.isChat && totalChatUnreadCount > 0 && (
                    <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-2xs">
                      {toBengaliNumber(totalChatUnreadCount)}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Actions: Admin Shortcut, Request Button, Bell, Theme Toggle (Desktop), Language (Desktop), User */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isAdmin && (
              <button
                onClick={() => handleNavigate('admin')}
                className={`flex items-center gap-1.5 rounded-full px-3 min-h-[38px] text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === 'admin'
                    ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25'
                    : 'bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 dark:text-amber-300 border border-amber-300/60 dark:border-amber-800'
                }`}
                title={language === 'bn' ? 'অ্যাডমিন কন্ট্রোল প্যানেল' : 'Admin Control Panel'}
              >
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{language === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}</span>
              </button>
            )}

            {/* Post Emergency Request Button */}
            {(isAdmin || features.requests) && (
              <button
                onClick={() => setPostRequestModalOpen(true)}
                className="flex items-center gap-1 rounded-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white px-3 sm:px-4 min-h-[38px] text-xs font-bold whitespace-nowrap shadow-md shadow-rose-600/25 active:scale-95 transition-all"
              >
                <Plus className="h-4 w-4 stroke-[2.5] shrink-0" />
                <span className="hidden sm:inline">{language === 'bn' ? 'জরুরি রক্তের অনুরোধ' : 'Request Blood'}</span>
                <span className="sm:hidden">{language === 'bn' ? 'অনুরোধ' : 'Request'}</span>
              </button>
            )}

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setUserDropdownOpen(false);
                  setNotifDropdownOpen(!notifDropdownOpen);
                }}
                className="relative flex h-10 w-10 md:h-9 md:w-9 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
                title="নোটিফিকেশন"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs">
                    {language === 'bn' ? toBengaliNumber(unreadNotifs) : unreadNotifs}
                  </span>
                )}
              </button>

              {notifDropdownOpen && (
                <div className="fixed sm:absolute right-2 sm:right-0 top-15 sm:top-auto sm:mt-2 w-[calc(100vw-1rem)] sm:w-80 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-3 py-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5 text-rose-600" />
                      <span>{language === 'bn' ? 'নোটিফিকেশন' : 'Notifications'}</span>
                    </span>
                    {notifications.length > 0 && (
                      <button
                        onClick={clearNotifications}
                        className="text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 transition-colors py-1 px-2"
                      >
                        {language === 'bn' ? 'সব মুছুন' : 'Clear all'}
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        {language === 'bn' ? 'কোনো নতুন নোটিফিকেশন নেই' : 'No notifications'}
                      </p>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.id}
                          onClick={() => markNotificationRead(n.id)}
                          className={`p-3 text-xs transition-colors cursor-pointer rounded-xl ${
                            !n.read ? 'bg-rose-50/70 dark:bg-rose-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-slate-900 dark:text-slate-100">{n.title}</span>
                            <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                          </div>
                          <p className="mt-1 text-slate-600 dark:text-slate-300 text-[11px]">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Dark Mode Toggle (Desktop bar; on mobile accessible via Bottom Sheet "আরও") */}
            <button
              onClick={toggleDarkMode}
              className={`hidden md:flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                darkMode
                  ? 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-400/30'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300/40'
              }`}
              title={
                darkMode
                  ? language === 'bn'
                    ? 'লাইট মোড চালু করুন'
                    : 'Switch to Light Mode'
                  : language === 'bn'
                  ? 'ডার্ক মোড চালু করুন'
                  : 'Switch to Dark Mode'
              }
              aria-label="Toggle Dark Mode"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Language Switch (Desktop bar; on mobile accessible via Bottom Sheet "আরও") */}
            <button
              onClick={() => setLanguage(language === 'bn' ? 'en' : 'bn')}
              className="hidden md:flex h-9 px-2.5 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 whitespace-nowrap"
              title="ভাষা পরিবর্তন"
            >
              {language === 'bn' ? 'English' : 'বাংলা'}
            </button>

            {/* User Profile / Login */}
            {currentUser || firebaseUser ? (
              <div className="relative">
                <button
                  onClick={() => {
                    setNotifDropdownOpen(false);
                    setUserDropdownOpen(!userDropdownOpen);
                  }}
                  className="flex items-center gap-1 rounded-full p-1 min-h-[40px] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label="User Menu"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white font-black text-xs shadow-xs">
                    {currentUser ? currentUser.bloodGroup : (firebaseUser?.displayName?.[0]?.toUpperCase() || 'U')}
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-500 hidden sm:block" />
                </button>

                {userDropdownOpen && (
                  <div className="fixed sm:absolute right-2 sm:right-0 top-15 sm:top-auto sm:mt-2 w-[calc(100vw-1rem)] max-w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-800 dark:bg-slate-900 z-50">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {currentUser?.name || firebaseUser?.displayName || 'রক্তবন্ধু ব্যবহারকারী'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {currentUser?.phone || firebaseUser?.email || ''}
                      </p>
                      {currentUser ? (
                        <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-bold">
                          {currentUser.bloodGroup} রক্তদাতা
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            setAuthModalTab('register');
                            setAuthModalOpen(true);
                          }}
                          className="mt-1.5 text-xs font-bold text-rose-600 hover:underline py-1"
                        >
                          {language === 'bn' ? '+ ডোনার প্রোফাইল সম্পূর্ণ করুন' : '+ Complete Donor Profile'}
                        </button>
                      )}
                    </div>
                    <div className="py-1 space-y-0.5">
                      <button
                        onClick={() => handleNavigate('dashboard')}
                        className="w-full text-left px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center gap-2"
                      >
                        <User className="h-4 w-4 text-slate-500" />
                        <span>{language === 'bn' ? 'আমার প্রোফাইল ও ড্যাশবোর্ড' : 'My Dashboard'}</span>
                      </button>

                      {isAdmin && (
                        <button
                          onClick={() => handleNavigate('admin')}
                          className="w-full text-left px-3 py-2.5 text-xs font-medium text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded-xl flex items-center gap-2"
                        >
                          <Shield className="h-4 w-4 text-amber-500" />
                          <span>{language === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Console'}</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          logoutUser();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl flex items-center gap-2"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{language === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthModalTab('login');
                  setAuthModalOpen(true);
                }}
                className="rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3.5 min-h-[38px] text-xs font-bold whitespace-nowrap hover:bg-slate-800 dark:hover:bg-slate-100 shadow-xs transition-colors flex items-center gap-1"
              >
                <span>{language === 'bn' ? 'লগইন' : 'Log In'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (hidden inside active mobile chat) */}
      {!hideMobileBottomNav && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid items-center min-h-[60px] pb-[env(safe-area-inset-bottom)] px-1 shadow-lg"
          style={{ gridTemplateColumns: `repeat(${mobilePrimaryTabs.length + 1}, minmax(0, 1fr))` }}
        >
          {mobilePrimaryTabs.map(item => {
            const isActive = activeTab === item.id;
            const IconComponent = item.Icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 min-h-[56px] transition-all ${
                  isActive ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="relative">
                  <IconComponent className="h-5 w-5" />
                  {item.badge && (
                    <span className="absolute -top-1 -right-1 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-500 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
                    </span>
                  )}
                  {item.isChat && totalChatUnreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white shadow-2xs">
                      {toBengaliNumber(totalChatUnreadCount)}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] mt-1 leading-none whitespace-nowrap ${isActive ? 'font-black text-rose-600 dark:text-rose-400' : 'font-medium'}`}>
                  {language === 'bn' ? item.labelBn : item.labelEn}
                </span>
              </button>
            );
          })}

          {/* More Menu Trigger */}
          <button
            onClick={() => setMobileMoreOpen(true)}
            className={`relative flex flex-col items-center justify-center py-2 min-h-[56px] transition-all ${
              isSecondaryTabActive || mobileMoreOpen
                ? 'text-rose-600 dark:text-rose-400 font-bold'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Menu className="h-5 w-5" />
            <span className={`text-[10px] mt-1 leading-none whitespace-nowrap ${isSecondaryTabActive || mobileMoreOpen ? 'font-black text-rose-600 dark:text-rose-400' : 'font-medium'}`}>
              {language === 'bn' ? 'মেনু' : 'Menu'}
            </span>
          </button>
        </nav>
      )}

      {/* Mobile "More" Bottom Sheet Drawer */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto space-y-4 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto" />

            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {language === 'bn' ? 'সব অপশন ও সেটিংস' : 'Menu & Settings'}
              </h3>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                aria-label="Close Menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => handleNavigate('dashboard')}
                className={`w-full min-h-[48px] px-4 rounded-2xl flex items-center gap-3 text-sm font-bold transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                }`}
              >
                <User className="h-5 w-5 text-rose-600" />
                <span>{language === 'bn' ? 'আমার প্রোফাইল ও ড্যাশবোর্ড' : 'My Profile & Dashboard'}</span>
              </button>

              {(isAdmin || features.hospitals) && (
                <button
                  onClick={() => handleNavigate('hospitals')}
                  className={`w-full min-h-[48px] px-4 rounded-2xl flex items-center gap-3 text-sm font-bold transition-colors ${
                    activeTab === 'hospitals'
                      ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Building2 className="h-5 w-5 text-rose-600" />
                  <span>{language === 'bn' ? 'ব্লাড ব্যাংক ও হাসপাতাল' : 'Blood Banks & Hospitals'}</span>
                </button>
              )}

              {(isAdmin || features.stories) && (
                <button
                  onClick={() => handleNavigate('stories')}
                  className={`w-full min-h-[48px] px-4 rounded-2xl flex items-center gap-3 text-sm font-bold transition-colors ${
                    activeTab === 'stories'
                      ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                      : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Heart className="h-5 w-5 text-rose-600" />
                  <span>{language === 'bn' ? 'মানবিক সফলতার গল্প' : 'Inspiring Stories'}</span>
                </button>
              )}

              {isAdmin && (
                <button
                  onClick={() => handleNavigate('admin')}
                  className={`w-full min-h-[48px] px-4 rounded-2xl flex items-center gap-3 text-sm font-bold transition-colors ${
                    activeTab === 'admin'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                      : 'bg-amber-50/70 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  <Shield className="h-5 w-5 text-amber-600" />
                  <span>{language === 'bn' ? 'অ্যাডমিন কন্ট্রোল প্যানেল' : 'Admin Console'}</span>
                </button>
              )}
            </div>

            {/* Preferences row: Theme & Language */}
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={toggleDarkMode}
                className="min-h-[48px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 text-xs font-bold"
              >
                {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-600" />}
                <span>
                  {darkMode
                    ? language === 'bn' ? 'লাইট মোড' : 'Light Mode'
                    : language === 'bn' ? 'ডার্ক মোড' : 'Dark Mode'}
                </span>
              </button>

              <button
                onClick={() => setLanguage(language === 'bn' ? 'en' : 'bn')}
                className="min-h-[48px] px-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center gap-2 text-xs font-bold"
              >
                <Globe className="h-4 w-4 text-rose-600" />
                <span>{language === 'bn' ? 'English' : 'বাংলা ভাষা'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

