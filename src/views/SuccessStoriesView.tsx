import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { BloodGroup } from '../types';
import { ALL_DISTRICTS } from '../data/bangladeshLocations';
import { Heart, Share2, Plus, X } from 'lucide-react';
import { toBengaliNumber } from '../utils/translations';

export const SuccessStoriesView: React.FC = () => {
  const {
    stories,
    language,
    currentUser,
    firebaseUser,
    addSuccessStory,
    likeSuccessStory,
    setAuthModalOpen,
    setAuthModalTab,
    showToast,
  } = useApp();

  const [likedStories, setLikedStories] = useState<Record<string, boolean>>({});
  const [showAddModal, setShowAddModal] = useState(false);

  // Form state for submitting a real story
  const [donorName, setDonorName] = useState(currentUser?.name || '');
  const [patientName, setPatientName] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(currentUser?.bloodGroup || 'O+');
  const [hospital, setHospital] = useState('');
  const [district, setDistrict] = useState(currentUser?.district || 'ঢাকা');
  const [unitsGiven, setUnitsGiven] = useState(1);
  const [storyText, setStoryText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleStoryLike = async (id: string, currentLikes: number) => {
    const isLiked = Boolean(likedStories[id]);
    const delta = isLiked ? -1 : 1;
    setLikedStories(prev => ({ ...prev, [id]: !isLiked }));
    await likeSuccessStory(id, currentLikes, delta);
  };

  const handleShareStory = (story: any) => {
    const text = `❤️ রক্তবন্ধুর মানবিক সফলতার গল্প:\n"${story.storyText}"\nরক্তদাতা: ${story.donorName} (${story.bloodGroup})\nরোগী: ${story.patientName}\nহাসপাতাল: ${story.hospital}\nরক্তবন্ধু - রক্ত দিন, জীবন বাঁচান`;
    if (navigator.share) {
      navigator.share({ title: 'রক্তবন্ধু সফলতার গল্প', text }).catch(() => {});
    } else {
      navigator.clipboard?.writeText?.(text);
      showToast(language === 'bn' ? 'গল্পের বিবরণ কপি হয়েছে!' : 'Story copied to clipboard!');
    }
  };

  const handleOpenAddModal = () => {
    if (!firebaseUser) {
      setAuthModalTab('login');
      setAuthModalOpen(true);
      showToast(language === 'bn' ? 'গল্প শেয়ার করতে প্রথমে গুগল দিয়ে লগইন করুন।' : 'Sign in with Google to share a story.', 'info');
      return;
    }
    setDonorName(currentUser?.name || firebaseUser.displayName || '');
    setBloodGroup(currentUser?.bloodGroup || 'O+');
    setDistrict(currentUser?.district || 'ঢাকা');
    setShowAddModal(true);
  };

  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (storyText.trim().length < 5) {
      showToast(language === 'bn' ? 'অন্তত ৫ অক্ষরের একটি গল্প লিখুন।' : 'Please write a short story (min 5 characters).', 'error');
      return;
    }
    setIsSubmitting(true);
    const created = await addSuccessStory({
      donorName: donorName.trim(),
      patientName: patientName.trim(),
      bloodGroup,
      hospital: hospital.trim(),
      district,
      date: new Date().toISOString().split('T')[0],
      storyText: storyText.trim(),
      unitsGiven: Number(unitsGiven) || 1,
    });
    setIsSubmitting(false);
    if (created) {
      setPatientName('');
      setHospital('');
      setStoryText('');
      setShowAddModal(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/60 px-3.5 py-1 text-xs font-bold text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40">
          <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
          <span>{language === 'bn' ? 'মানবিক সফলতার গল্প' : 'Inspiring Stories'}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
          {language === 'bn' ? 'রক্তবন্ধুদের রক্তে বাঁচা প্রাণের গল্প' : 'Inspiring Stories of Lives Saved'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {language === 'bn'
            ? 'প্রতিটি রক্তদানের পেছনে রয়েছে এক একটি বেঁচে যাওয়ার গল্প, অকৃত্রিম মানবিক ভালোবাসার গল্প।'
            : 'Real heartfelt accounts of volunteers who answered urgent calls and saved lives in critical hours.'}
        </p>
        <div className="pt-2">
          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 text-xs font-bold shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>{language === 'bn' ? 'আপনার গল্প শেয়ার করুন' : 'Share Your Story'}</span>
          </button>
        </div>
      </div>

      {/* Stories Grid or Empty State */}
      {stories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center bg-white dark:bg-slate-900">
          <Heart className="h-10 w-10 text-rose-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {language === 'bn' ? 'এখনও কোনো সফলতার গল্প প্রকাশিত হয়নি' : 'No success stories published yet'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 mb-4 max-w-md mx-auto">
            {language === 'bn'
              ? 'আপনার বা আপনার পরিচিত কারো রক্তদানের বাস্তব অভিজ্ঞতা শেয়ার করে অন্যদের অনুপ্রাণিত করুন।'
              : 'Share a real donation story to inspire voluntary blood donors.'}
          </p>
          <button
            onClick={handleOpenAddModal}
            className="rounded-full bg-rose-600 hover:bg-rose-700 text-white px-5 py-2 text-xs font-bold transition-colors"
          >
            {language === 'bn' ? 'প্রথম গল্পটি লিখুন' : 'Write the First Story'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {stories.map(story => {
            const isLiked = likedStories[story.id];
            const currentLikes = story.likes || 0;

            return (
              <div
                key={story.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 transition-all overflow-hidden hover:shadow-md"
              >
                <div>
                  {/* Author Header */}
                  <div className="p-4 pb-3 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white font-black text-xs shadow-xs">
                        {story.bloodGroup}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                          {story.donorName}
                        </h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {story.date}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                      রক্তদাতা
                    </span>
                  </div>

                  {/* Story Body */}
                  <div className="p-4 space-y-3">
                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed italic">
                      "{story.storyText}"
                    </p>

                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 border border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">{language === 'bn' ? 'রোগী:' : 'Patient:'}</span>
                        <strong className="text-slate-900 dark:text-white font-bold">{story.patientName}</strong>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{language === 'bn' ? 'হাসপাতাল:' : 'Hospital:'}</span>
                        <span>{story.hospital}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between text-xs">
                  <button
                    onClick={() => toggleStoryLike(story.id, currentLikes)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-colors ${
                      isLiked
                        ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                        : 'text-slate-600 hover:text-rose-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-rose-600 text-rose-600' : ''}`} />
                    <span>{toBengaliNumber(currentLikes)}</span>
                  </button>

                  <button
                    onClick={() => handleShareStory(story)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>{language === 'bn' ? 'শেয়ার' : 'Share'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Motivational Call to Action banner */}
      <div className="rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-700 via-rose-600 to-red-600 p-8 text-white text-center shadow-lg shadow-rose-900/10">
        <h3 className="text-xl sm:text-2xl font-black">
          {language === 'bn' ? 'পরবর্তী জীবন বাঁচানোর গল্পটি হোক আপনার!' : 'Be the Hero of the Next Life-Saving Story'}
        </h3>
        <p className="text-xs sm:text-sm text-rose-100 max-w-lg mx-auto mt-2 mb-6">
          {language === 'bn'
            ? 'আজই আপনার রক্তের গ্রুপ ও জেলা দিয়ে নিবন্ধিত হোন এবং প্রস্তুত থাকুন জরুরি ক্ষণে মানুষের পাশে দাঁড়ানোর জন্য।'
            : 'Join our voluntary donor registry today and answer the call when every second counts.'}
        </p>
        <button
          onClick={() => {
            setAuthModalTab('register');
            setAuthModalOpen(true);
          }}
          className="rounded-full bg-white px-6 py-3 text-xs font-black text-rose-700 hover:bg-rose-50 transition-colors shadow-md active:scale-95"
        >
          {language === 'bn' ? 'রক্তদাতা হিসেবে নিবন্ধন করুন' : 'Join as a Donor'}
        </button>
      </div>

      {/* Add Story Modal */}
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
              {language === 'bn' ? 'রক্তদানের বাস্তব অভিজ্ঞতা শেয়ার করুন' : 'Share Your Success Story'}
            </h3>
            <form onSubmit={handlePublishStory} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'রক্তদাতার নাম' : 'Donor Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={donorName}
                    onChange={e => setDonorName(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'রোগীর নাম' : 'Patient Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={e => setPatientName(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'রক্তের গ্রুপ' : 'Blood Group'}
                  </label>
                  <select
                    value={bloodGroup}
                    onChange={e => setBloodGroup(e.target.value as BloodGroup)}
                    className="w-full rounded-lg border border-neutral-300 px-2 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  >
                    {(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as BloodGroup[]).map(bg => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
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
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    {language === 'bn' ? 'ব্যাগ সংখ্যা' : 'Units'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={unitsGiven}
                    onChange={e => setUnitsGiven(Number(e.target.value))}
                    className="w-full rounded-lg border border-neutral-300 px-2 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'হাসপাতালের নাম' : 'Hospital'} *
                </label>
                <input
                  type="text"
                  required
                  value={hospital}
                  onChange={e => setHospital(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  {language === 'bn' ? 'গল্প / অভিজ্ঞতা' : 'Story'} *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={storyText}
                  onChange={e => setStoryText(e.target.value)}
                  placeholder="রক্তদানের অভিজ্ঞতা ও অনুভূতি সংক্ষেপে লিখুন..."
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
              </div>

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
                  {isSubmitting ? 'প্রকাশ হচ্ছে...' : language === 'bn' ? 'প্রকাশ করুন' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
