import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Hospital } from '../types';
import { ALL_DISTRICTS } from '../data/bangladeshLocations';
import hospitalBloodBankImg from '../assets/images/hospital_blood_bank_1790381916367.jpg';
import {
  Building2,
  PhoneCall,
  MapPin,
  Search,
  Plus,
  X,
} from 'lucide-react';

export const HospitalDirectoryView: React.FC = () => {
  const {
    hospitals,
    language,
    firebaseUser,
    addHospital,
    setAuthModalOpen,
    setAuthModalTab,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [only24x7, setOnly24x7] = useState(false);

  // Add hospital/blood bank modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [type, setType] = useState<Hospital['type']>('blood_bank');
  const [district, setDistrict] = useState('ঢাকা');
  const [address, setAddress] = useState('');
  const [emergencyHotline, setEmergencyHotline] = useState('');
  const [phone, setPhone] = useState('');
  const [is24x7, setIs24x7] = useState(true);
  const [servicesText, setServicesText] = useState('রক্ত সংগ্রহ, ক্রস ম্যাচিং, প্লাজমা সেবা');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredHospitals = hospitals.filter(h => {
    if (selectedDistrict && h.district !== selectedDistrict) return false;
    if (only24x7 && !h.is24x7) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = h.name.toLowerCase().includes(q) || h.nameEn.toLowerCase().includes(q);
      const matchAddress = h.address.toLowerCase().includes(q);
      if (!matchName && !matchAddress) return false;
    }
    return true;
  });

  const handleOpenAddModal = () => {
    if (!firebaseUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'ব্লাড ব্যাংক যোগ করতে গুগল লগইন করুন।' : 'Sign in to add a blood bank.', 'info');
      return;
    }
    setShowAddModal(true);
  };

  const handleAddHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const created = await addHospital({
      name: name.trim(),
      nameEn: nameEn.trim() || name.trim(),
      type,
      district,
      address: address.trim(),
      phone: phone.trim(),
      emergencyHotline: emergencyHotline.trim(),
      is24x7,
      services: servicesText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    });
    setIsSubmitting(false);
    if (created) {
      setName('');
      setNameEn('');
      setAddress('');
      setEmergencyHotline('');
      setPhone('');
      setShowAddModal(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-900 shadow-md">
        <div className="absolute inset-0">
          <img
            src={hospitalBloodBankImg}
            alt="Blood Bank Laboratory"
            className="w-full h-full object-cover opacity-35"
          />
        </div>
        <div className="relative p-6 sm:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600/80 backdrop-blur-xs text-xs font-bold uppercase tracking-wider text-white">
              <Building2 className="h-3.5 w-3.5" />
              <span>{language === 'bn' ? 'জাতীয় স্বাস্থ্য কেন্দ্র ডিরেক্টরি' : 'Hospital & Blood Bank Directory'}</span>
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {language === 'bn' ? 'জরুরি ব্লাড ব্যাংক ও হাসপাতাল তালিকা' : 'Verified Blood Banks & Transfusion Centers'}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {language === 'bn'
                ? 'সন্ধানী, রেড ক্রিসেন্ট, কোয়ান্টাম এবং মেডিকেল কলেজগুলোর যাচাইকৃত জরুরি যোগাযোগ নম্বর।'
                : 'Verified emergency numbers and services for Blood Banks and Medical Centers.'}
            </p>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-rose-700 hover:bg-rose-50 px-5 py-2.5 text-xs font-bold shadow-md transition-colors self-start sm:self-auto shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{language === 'bn' ? 'ব্লাড ব্যাংক যোগ করুন' : 'Add Blood Bank'}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                placeholder={language === 'bn' ? 'ব্লাড ব্যাংক বা হাসপাতালের নাম লিখুন...' : 'Search blood banks...'}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 pl-9 pr-3 py-2 text-xs focus:border-rose-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedDistrict}
              onChange={e => setSelectedDistrict(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-xs focus:border-rose-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
            >
              <option value="">{language === 'bn' ? 'সকল জেলা' : 'All Districts'}</option>
              {ALL_DISTRICTS.map(d => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center">
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={only24x7}
                onChange={e => setOnly24x7(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-rose-600 focus:ring-rose-500"
              />
              <span>{language === 'bn' ? 'শুধুমাত্র ২৪/৭ জরুরি সেবা' : '24/7 Service Only'}</span>
            </label>
          </div>
        </div>
      </div>

      {/* Directory Cards or Empty State */}
      {filteredHospitals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 p-12 text-center bg-white dark:bg-neutral-900">
          <Building2 className="h-10 w-10 text-neutral-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-neutral-900 dark:text-white">
            {language === 'bn' ? 'কোনো ব্লাড ব্যাংক বা হাসপাতাল পাওয়া যায়নি' : 'No Blood Banks Found'}
          </h3>
          <p className="text-xs text-neutral-500 mt-1 mb-4 max-w-md mx-auto">
            {language === 'bn'
              ? 'আপনার এলাকার যাচাইকৃত ব্লাড ব্যাংক বা হাসপাতালের তথ্য যুক্ত করে অন্যদের সাহায্য করুন।'
              : 'Help the community by adding a verified hospital or blood bank entry.'}
          </p>
          <button
            onClick={handleOpenAddModal}
            className="rounded-full bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 text-xs font-bold transition-colors"
          >
            {language === 'bn' ? '+ ব্লাড ব্যাংক যোগ করুন' : '+ Add Blood Bank'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredHospitals.map(h => (
            <div
              key={h.id}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 hover:border-rose-300 dark:hover:border-rose-900 transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-neutral-900 dark:text-white">
                      {language === 'bn' ? h.name : h.nameEn}
                    </h3>
                    <p className="text-xs text-neutral-500 mt-1 flex items-start gap-1">
                      <MapPin className="h-3.5 w-3.5 text-neutral-400 shrink-0 mt-0.5" />
                      <span>{h.address}</span>
                    </p>
                  </div>
                  {h.is24x7 && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      ২৪/৭
                    </span>
                  )}
                </div>

                {/* Services badges */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {h.services.map(s => (
                    <span
                      key={s}
                      className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-[11px] font-medium text-neutral-600 dark:text-neutral-300"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Hotlines */}
              <div className="mt-5 pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                <a
                  href={`tel:${h.emergencyHotline}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700 transition-colors shadow-sm"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>{language === 'bn' ? 'জরুরি যোগাযোগ: ' + h.emergencyHotline : 'Emergency: ' + h.emergencyHotline}</span>
                </a>

                {h.phone && (
                  <p className="text-center text-[11px] text-neutral-400">
                    {language === 'bn' ? 'সাধারণ সংযোগ: ' : 'General line: '} {h.phone}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Blood Bank / Hospital Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto shadow-2xl dark:bg-neutral-900 dark:border dark:border-neutral-800">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-3.5 right-3.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-neutral-900 dark:text-white mb-4 pr-10">
              {language === 'bn' ? 'নতুন ব্লাড ব্যাংক / হাসপাতাল যুক্ত করুন' : 'Add Blood Bank or Hospital'}
            </h3>
            <form onSubmit={handleAddHospital} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'প্রতিষ্ঠানের নাম (বাংলা)' : 'Institution Name (BN)'} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'নাম (ইংরেজি)' : 'Institution Name (EN)'}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={e => setNameEn(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'ধরণ' : 'Type'}
                  </label>
                  <select
                    value={type}
                    onChange={e => setType(e.target.value as Hospital['type'])}
                    className="w-full rounded-lg border border-neutral-300 px-2 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    <option value="blood_bank">ব্লাড ব্যাংক</option>
                    <option value="hospital">হাসপাতাল</option>
                    <option value="red_crescent">রেড ক্রিসেন্ট</option>
                    <option value="quantum">কোয়ান্টাম / স্বেচ্ছাসেবী</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'জেলা' : 'District'}
                  </label>
                  <select
                    value={district}
                    onChange={e => setDistrict(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-2 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {ALL_DISTRICTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'ঠিকানা' : 'Address'} *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'জরুরি নম্বর' : 'Emergency Contact'} *
                  </label>
                  <input
                    type="tel"
                    required
                    value={emergencyHotline}
                    onChange={e => setEmergencyHotline(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'সাধারণ নম্বর' : 'General Phone'}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'সেবাসমূহ (কমা দিয়ে লিখুন)' : 'Services (comma separated)'}
                </label>
                <input
                  type="text"
                  value={servicesText}
                  onChange={e => setServicesText(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={is24x7}
                  onChange={e => setIs24x7(e.target.checked)}
                  className="h-4 w-4 rounded border-neutral-300 text-rose-600"
                />
                <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                  {language === 'bn' ? '২৪/৭ জরুরি সেবা চালু থাকে' : '24/7 Emergency Service Available'}
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[42px] rounded-xl border border-neutral-300 px-4 py-2 font-semibold text-neutral-700 dark:border-neutral-700 dark:text-neutral-300"
                >
                  {language === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[42px] rounded-xl bg-rose-600 px-4 py-2 font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {isSubmitting ? 'সংরক্ষণ হচ্ছে...' : language === 'bn' ? 'যোগ করুন' : 'Add Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
