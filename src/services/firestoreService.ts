import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import {
  Donor,
  BloodRequest,
  RequestComment,
  DonationRecord,
  Hospital,
  SuccessStory,
  ReportItem,
  SiteSettings,
  AdminEntry,
  DonationApplication,
  DonationApplicationStatus,
} from '../types';

const cleanId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

export const firestoreService = {
  // ---------------- DONORS / USERS ----------------
  async listDonors(): Promise<Donor[]> {
    const path = 'users';
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      return snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name || 'রক্তদাতা',
          bloodGroup: data.bloodGroup || 'O+',
          division: data.division || 'ঢাকা',
          district: data.district || 'ঢাকা',
          upazila: data.upazila || '',
          avatarUrl: data.avatarUrl || '',
          bio: data.bio || '',
          lastDonationDate: data.lastDonationDate || '',
          isAvailable: data.isAvailable !== false,
          isVerified: Boolean(data.isVerified),
          isBlocked: Boolean(data.isBlocked),
          totalDonations: typeof data.totalDonations === 'number' ? data.totalDonations : 0,
          reportCount: typeof data.reportCount === 'number' ? data.reportCount : 0,
          badge: data.badge || 'bronze',
          joinedDate: data.joinedDate || '',
        } as Donor;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async getDonorProfile(uid: string): Promise<Donor | null> {
    const path = `users/${uid}`;
    try {
      const docSnap = await getDoc(doc(db, 'users', uid));
      if (!docSnap.exists()) return null;
      const data = docSnap.data();

      let privateData: Record<string, any> = {};
      if (auth.currentUser && auth.currentUser.uid === uid) {
        try {
          const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
          if (privSnap.exists()) {
            privateData = privSnap.data();
          }
        } catch {
          // ignore if private doc not created yet
        }
      }

      return {
        id: docSnap.id,
        name: data.name || 'রক্তদাতা',
        bloodGroup: data.bloodGroup || 'O+',
        division: data.division || 'ঢাকা',
        district: data.district || 'ঢাকা',
        upazila: data.upazila || '',
        avatarUrl: data.avatarUrl || '',
        bio: data.bio || '',
        lastDonationDate: data.lastDonationDate || '',
        isAvailable: data.isAvailable !== false,
        isVerified: Boolean(data.isVerified),
        isBlocked: Boolean(data.isBlocked),
        totalDonations: typeof data.totalDonations === 'number' ? data.totalDonations : 0,
        reportCount: typeof data.reportCount === 'number' ? data.reportCount : 0,
        badge: data.badge || 'bronze',
        joinedDate: data.joinedDate || '',
        phone: privateData.phone || '',
        email: privateData.email || auth.currentUser?.email || '',
        address: privateData.address || '',
        gender: privateData.gender,
        age: privateData.age,
      } as Donor;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async saveDonorProfile(uid: string, donor: Donor): Promise<void> {
    if (!auth.currentUser || auth.currentUser.uid !== uid) return;
    const now = new Date().toISOString();
    const userPath = `users/${uid}`;
    const privPath = `users/${uid}/private/info`;

    try {
      const userRef = doc(db, 'users', uid);
      const existing = await getDoc(userRef);

      const mutablePublicFields = {
        name: (donor.name || 'রক্তদাতা').substring(0, 100),
        bloodGroup: donor.bloodGroup,
        division: (donor.division || 'ঢাকা').substring(0, 50),
        district: (donor.district || 'ঢাকা').substring(0, 50),
        upazila: (donor.upazila || '').substring(0, 50),
        avatarUrl: (donor.avatarUrl || '').substring(0, 500),
        bio: (donor.bio || '').substring(0, 300),
        lastDonationDate: (donor.lastDonationDate || '').substring(0, 20),
        isAvailable: donor.isAvailable !== false,
        isOnline: true,
        isVerified: true,
        totalDonations: Math.max(0, Math.min(500, Math.round(donor.totalDonations || 0))),
        badge: donor.badge || 'bronze',
        joinedDate: (donor.joinedDate || now.split('T')[0]).substring(0, 30),
        lastSeen: now,
        updatedAt: now,
      };

      if (!existing.exists()) {
        await setDoc(userRef, {
          userId: uid,
          ...mutablePublicFields,
          isBlocked: false,
          reportCount: 0,
          createdAt: now,
        });
      } else {
        await updateDoc(userRef, mutablePublicFields);
      }

      const privPayload: Record<string, any> = {
        userId: uid,
        phone: (donor.phone || '').substring(0, 30),
        email: (donor.email || auth.currentUser.email || '').substring(0, 150),
        address: (donor.address || '').substring(0, 300),
        updatedAt: now,
      };
      if (donor.gender && ['male', 'female', 'other'].includes(donor.gender)) {
        privPayload.gender = donor.gender;
      }
      if (typeof donor.age === 'number' && Number.isInteger(donor.age) && donor.age >= 16 && donor.age <= 100) {
        privPayload.age = donor.age;
      }

      await setDoc(doc(db, 'users', uid, 'private', 'info'), privPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${userPath} / ${privPath}`);
    }
  },

  async updateDonorBlockedStatus(uid: string, isBlocked: boolean): Promise<void> {
    const path = `users/${uid}`;
    try {
      await updateDoc(doc(db, 'users', uid), {
        isBlocked,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // ---------------- DONATION HISTORY ----------------
  async listDonations(uid: string): Promise<DonationRecord[]> {
    if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
    const path = `users/${uid}/donations`;
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('date', 'desc'), limit(50))
      );
      return snap.docs.map(d => d.data() as DonationRecord);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async addDonation(uid: string, record: Omit<DonationRecord, 'id'>): Promise<DonationRecord> {
    const id = cleanId('don');
    const path = `users/${uid}/donations/${id}`;
    const newRecord: DonationRecord = {
      id,
      donorId: uid,
      date: record.date.substring(0, 20),
      hospital: record.hospital.substring(0, 200),
      recipientName: (record.recipientName || '').substring(0, 100),
      units: Math.max(1, Math.min(10, Math.round(record.units || 1))),
      notes: (record.notes || '').substring(0, 500),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'users', uid, 'donations', id), newRecord);
      return newRecord;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return newRecord;
    }
  },

  // ---------------- BLOOD REQUESTS & COMMENTS ----------------
  async listBloodRequests(): Promise<BloodRequest[]> {
    const path = 'blood_requests';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      );
      return snap.docs.map(d => d.data() as BloodRequest);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createBloodRequest(
    reqData: Omit<BloodRequest, 'id' | 'createdAt' | 'status' | 'isVerified'>
  ): Promise<BloodRequest> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('req');
    const now = new Date().toISOString();
    const path = `blood_requests/${id}`;
    const payload: BloodRequest = {
      id,
      patientName: reqData.patientName.trim().substring(0, 100),
      bloodGroup: reqData.bloodGroup,
      bagsNeeded: Math.max(1, Math.min(20, Math.round(reqData.bagsNeeded || 1))),
      hospitalName: reqData.hospitalName.trim().substring(0, 200),
      hospitalAddress: (reqData.hospitalAddress || '').trim().substring(0, 300),
      district: (reqData.district || 'ঢাকা').substring(0, 50),
      upazila: (reqData.upazila || '').substring(0, 50),
      urgency: reqData.urgency,
      contactPhone: reqData.contactPhone.trim().substring(0, 30),
      altPhone: (reqData.altPhone || '').trim().substring(0, 30),
      reason: (reqData.reason || '').trim().substring(0, 1000),
      status: 'open',
      postedByUserId: auth.currentUser.uid,
      postedByName: (reqData.postedByName || 'রক্তবন্ধু ব্যবহারকারী').trim().substring(0, 100),
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'blood_requests', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async updateBloodRequestStatus(id: string, status: 'open' | 'fulfilled' | 'cancelled'): Promise<void> {
    const path = `blood_requests/${id}`;
    try {
      await updateDoc(doc(db, 'blood_requests', id), {
        status,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteBloodRequest(id: string): Promise<void> {
    const path = `blood_requests/${id}`;
    try {
      await deleteDoc(doc(db, 'blood_requests', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async listRequestComments(requestId: string): Promise<RequestComment[]> {
    const path = `blood_requests/${requestId}/comments`;
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'asc'), limit(50))
      );
      return snap.docs.map(d => d.data() as RequestComment);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async addRequestComment(requestId: string, name: string, text: string): Promise<RequestComment> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('cmt');
    const path = `blood_requests/${requestId}/comments/${id}`;
    const comment: RequestComment = {
      id,
      authorId: auth.currentUser.uid,
      name: (name || 'রক্তদাতা').trim().substring(0, 100),
      text: text.trim().substring(0, 1000),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'blood_requests', requestId, 'comments', id), comment);
      return comment;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return comment;
    }
  },

  // ---------------- SUCCESS STORIES ----------------
  async listStories(): Promise<SuccessStory[]> {
    const path = 'stories';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      );
      return snap.docs.map(d => d.data() as SuccessStory);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createStory(
    story: Omit<SuccessStory, 'id' | 'authorId' | 'likes' | 'createdAt'>
  ): Promise<SuccessStory> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('story');
    const now = new Date().toISOString();
    const path = `stories/${id}`;
    const payload: SuccessStory = {
      id,
      authorId: auth.currentUser.uid,
      patientName: story.patientName.trim().substring(0, 100),
      donorName: story.donorName.trim().substring(0, 100),
      bloodGroup: story.bloodGroup,
      hospital: story.hospital.trim().substring(0, 200),
      district: (story.district || 'ঢাকা').substring(0, 50),
      date: (story.date || now.split('T')[0]).substring(0, 50),
      storyText: story.storyText.trim().substring(0, 2000),
      unitsGiven: Math.max(1, Math.min(20, Math.round(story.unitsGiven || 1))),
      likes: 0,
      createdAt: now,
    };
    try {
      await setDoc(doc(db, 'stories', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async updateStoryLikes(id: string, likes: number): Promise<void> {
    const path = `stories/${id}`;
    try {
      await updateDoc(doc(db, 'stories', id), {
        likes: Math.max(0, Math.round(likes)),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  // ---------------- HOSPITALS & BLOOD BANKS ----------------
  async listHospitals(): Promise<Hospital[]> {
    const path = 'hospitals';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      );
      return snap.docs.map(d => d.data() as Hospital);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createHospital(
    hospital: Omit<Hospital, 'id' | 'addedByUserId' | 'createdAt'>
  ): Promise<Hospital> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('hosp');
    const path = `hospitals/${id}`;
    const payload: Hospital = {
      id,
      addedByUserId: auth.currentUser.uid,
      name: hospital.name.trim().substring(0, 200),
      nameEn: (hospital.nameEn || hospital.name).trim().substring(0, 200),
      type: hospital.type,
      district: (hospital.district || 'ঢাকা').substring(0, 50),
      address: hospital.address.trim().substring(0, 300),
      phone: (hospital.phone || '').trim().substring(0, 50),
      emergencyHotline: hospital.emergencyHotline.trim().substring(0, 50),
      is24x7: Boolean(hospital.is24x7),
      services: (hospital.services || []).slice(0, 15).map(s => s.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'hospitals', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  // ---------------- REPORTS ----------------
  async listReports(): Promise<ReportItem[]> {
    const path = 'reports';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      );
      return snap.docs.map(d => d.data() as ReportItem);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createReport(
    report: Omit<ReportItem, 'id' | 'reporterId' | 'createdAt' | 'status'>
  ): Promise<ReportItem> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('rep');
    const path = `reports/${id}`;
    const payload: ReportItem = {
      id,
      reporterId: auth.currentUser.uid,
      reportedUserId: report.reportedUserId,
      donorName: (report.donorName || '').substring(0, 100),
      reportedByPhone: (report.reportedByPhone || '').substring(0, 30),
      reason: report.reason.trim().substring(0, 200),
      details: (report.details || '').trim().substring(0, 1000),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'reports', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async resolveReport(id: string, status: 'pending' | 'resolved' | 'dismissed'): Promise<void> {
    const path = `reports/${id}`;
    try {
      await updateDoc(doc(db, 'reports', id), { status });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async adminDeleteReport(id: string): Promise<void> {
    const path = `reports/${id}`;
    try {
      await deleteDoc(doc(db, 'reports', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // ---------------- ADMIN DONOR / CONTENT CONTROL ----------------
  async adminGetDonorPrivateInfo(uid: string): Promise<{
    phone?: string;
    email?: string;
    address?: string;
    gender?: 'male' | 'female' | 'other';
    age?: number;
  } | null> {
    const path = `users/${uid}/private/info`;
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
      if (!snap.exists()) return null;
      return snap.data() as any;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async adminUpdateDonor(
    uid: string,
    updates: Partial<Donor>,
    privateUpdates?: { phone?: string; email?: string; address?: string }
  ): Promise<void> {
    const now = new Date().toISOString();
    const userPath = `users/${uid}`;
    try {
      const payload: Record<string, any> = { updatedAt: now };
      if (updates.name !== undefined) payload.name = (updates.name.trim() || 'রক্তদাতা').substring(0, 100);
      if (updates.bloodGroup !== undefined) payload.bloodGroup = updates.bloodGroup;
      if (updates.division !== undefined) payload.division = (updates.division || 'ঢাকা').substring(0, 50);
      if (updates.district !== undefined) payload.district = (updates.district || 'ঢাকা').substring(0, 50);
      if (updates.upazila !== undefined) payload.upazila = (updates.upazila || '').substring(0, 50);
      if (updates.bio !== undefined) payload.bio = (updates.bio || '').substring(0, 300);
      if (updates.lastDonationDate !== undefined) payload.lastDonationDate = (updates.lastDonationDate || '').substring(0, 20);
      if (updates.isAvailable !== undefined) payload.isAvailable = Boolean(updates.isAvailable);
      if (updates.isVerified !== undefined) payload.isVerified = Boolean(updates.isVerified);
      if (updates.isBlocked !== undefined) payload.isBlocked = Boolean(updates.isBlocked);
      if (updates.totalDonations !== undefined) {
        payload.totalDonations = Math.max(0, Math.min(500, Math.round(updates.totalDonations)));
      }
      if (updates.badge !== undefined) payload.badge = updates.badge;

      await updateDoc(doc(db, 'users', uid), payload);

      if (privateUpdates) {
        let existingPriv: Record<string, any> = {};
        try {
          const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
          if (privSnap.exists()) existingPriv = privSnap.data();
        } catch {
          // ignore if missing
        }
        const privPayload: Record<string, any> = {
          ...existingPriv,
          userId: uid,
          updatedAt: now,
        };
        if (privateUpdates.phone !== undefined) privPayload.phone = privateUpdates.phone.trim().substring(0, 30);
        if (privateUpdates.email !== undefined) privPayload.email = privateUpdates.email.trim().substring(0, 150);
        if (privateUpdates.address !== undefined) privPayload.address = privateUpdates.address.trim().substring(0, 300);
        await setDoc(doc(db, 'users', uid, 'private', 'info'), privPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  },

  async adminDeleteDonor(uid: string): Promise<void> {
    const path = `users/${uid}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'private', 'info')).catch(() => {});
      await deleteDoc(doc(db, 'users', uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async adminUpdateBloodRequest(id: string, updates: Partial<BloodRequest>): Promise<void> {
    const path = `blood_requests/${id}`;
    try {
      const payload: Record<string, any> = { updatedAt: new Date().toISOString() };
      if (updates.patientName !== undefined) payload.patientName = (updates.patientName.trim() || 'রোগী').substring(0, 100);
      if (updates.bloodGroup !== undefined) payload.bloodGroup = updates.bloodGroup;
      if (updates.bagsNeeded !== undefined) payload.bagsNeeded = Math.max(1, Math.min(20, Math.round(updates.bagsNeeded)));
      if (updates.hospitalName !== undefined) payload.hospitalName = (updates.hospitalName.trim() || 'হাসপাতাল').substring(0, 200);
      if (updates.hospitalAddress !== undefined) payload.hospitalAddress = updates.hospitalAddress.trim().substring(0, 300);
      if (updates.district !== undefined) payload.district = updates.district.substring(0, 50);
      if (updates.upazila !== undefined) payload.upazila = updates.upazila.substring(0, 50);
      if (updates.urgency !== undefined) payload.urgency = updates.urgency;
      if (updates.contactPhone !== undefined) payload.contactPhone = updates.contactPhone.trim().substring(0, 30);
      if (updates.altPhone !== undefined) payload.altPhone = updates.altPhone.trim().substring(0, 30);
      if (updates.reason !== undefined) payload.reason = updates.reason.trim().substring(0, 1000);
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.isVerified !== undefined) payload.isVerified = Boolean(updates.isVerified);
      await updateDoc(doc(db, 'blood_requests', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async adminUpdateHospital(id: string, updates: Partial<Hospital>): Promise<void> {
    const path = `hospitals/${id}`;
    try {
      const payload: Record<string, any> = {};
      if (updates.name !== undefined) payload.name = (updates.name.trim() || 'প্রতিষ্ঠান').substring(0, 200);
      if (updates.nameEn !== undefined) payload.nameEn = updates.nameEn.trim().substring(0, 200);
      if (updates.type !== undefined) payload.type = updates.type;
      if (updates.district !== undefined) payload.district = updates.district.substring(0, 50);
      if (updates.address !== undefined) payload.address = updates.address.trim().substring(0, 300);
      if (updates.phone !== undefined) payload.phone = updates.phone.trim().substring(0, 50);
      if (updates.emergencyHotline !== undefined) payload.emergencyHotline = updates.emergencyHotline.trim().substring(0, 50);
      if (updates.is24x7 !== undefined) payload.is24x7 = Boolean(updates.is24x7);
      if (updates.services !== undefined) {
        payload.services = updates.services.slice(0, 15).map(s => s.trim()).filter(Boolean);
      }
      await updateDoc(doc(db, 'hospitals', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async adminDeleteHospital(id: string): Promise<void> {
    const path = `hospitals/${id}`;
    try {
      await deleteDoc(doc(db, 'hospitals', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async adminUpdateStory(id: string, updates: Partial<SuccessStory>): Promise<void> {
    const path = `stories/${id}`;
    try {
      const payload: Record<string, any> = {};
      if (updates.patientName !== undefined) payload.patientName = (updates.patientName.trim() || 'রোগী').substring(0, 100);
      if (updates.donorName !== undefined) payload.donorName = (updates.donorName.trim() || 'রক্তদাতা').substring(0, 100);
      if (updates.bloodGroup !== undefined) payload.bloodGroup = updates.bloodGroup;
      if (updates.hospital !== undefined) payload.hospital = (updates.hospital.trim() || 'হাসপাতাল').substring(0, 200);
      if (updates.district !== undefined) payload.district = updates.district.substring(0, 50);
      if (updates.date !== undefined) payload.date = updates.date.substring(0, 50);
      if (updates.storyText !== undefined) payload.storyText = updates.storyText.trim().substring(0, 2000);
      if (updates.unitsGiven !== undefined) payload.unitsGiven = Math.max(1, Math.min(20, Math.round(updates.unitsGiven)));
      if (updates.likes !== undefined) payload.likes = Math.max(0, Math.round(updates.likes));
      await updateDoc(doc(db, 'stories', id), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async adminDeleteStory(id: string): Promise<void> {
    const path = `stories/${id}`;
    try {
      await deleteDoc(doc(db, 'stories', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // ---------------- GLOBAL SITE SETTINGS ----------------
  async getSiteSettings(): Promise<SiteSettings | null> {
    const path = 'site_settings/global';
    try {
      const snap = await getDoc(doc(db, 'site_settings', 'global'));
      if (!snap.exists()) return null;
      return snap.data() as SiteSettings;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async saveSiteSettings(settings: SiteSettings): Promise<SiteSettings> {
    const path = 'site_settings/global';
    const now = new Date().toISOString();
    const payload: SiteSettings = {
      siteNameBn: (settings.siteNameBn.trim() || 'রক্তবন্ধু').substring(0, 80),
      siteNameEn: (settings.siteNameEn.trim() || 'RoktoBondhu').substring(0, 80),
      taglineBn: (settings.taglineBn.trim() || 'স্বেচ্ছায় রক্তদান নেটওয়ার্ক').substring(0, 150),
      taglineEn: (settings.taglineEn.trim() || 'Bangladesh Blood Network').substring(0, 150),
      heroBadgeBn: (settings.heroBadgeBn.trim() || 'স্বেচ্ছায় রক্তদান • মানবসেবার মহৎ ব্রত').substring(0, 150),
      heroTitleBn: (settings.heroTitleBn.trim() || 'জীবন বাঁচাতে রক্ত দিন। কাছের রক্তদাতা খুঁজুন সহজে।').substring(0, 200),
      heroTitleEn: (settings.heroTitleEn.trim() || 'Save Lives, Donate Blood. Connect with Donors Nearby.').substring(0, 200),
      heroSubtitleBn: (settings.heroSubtitleBn.trim() || '').substring(0, 500),
      heroSubtitleEn: (settings.heroSubtitleEn.trim() || '').substring(0, 500),
      announcementEnabled: Boolean(settings.announcementEnabled),
      announcementTextBn: (settings.announcementTextBn || '').trim().substring(0, 400),
      announcementTextEn: (settings.announcementTextEn || '').trim().substring(0, 400),
      announcementType: ['info', 'warning', 'urgent'].includes(settings.announcementType)
        ? settings.announcementType
        : 'info',
      maintenanceMode: Boolean(settings.maintenanceMode),
      maintenanceMessageBn: (settings.maintenanceMessageBn || '').trim().substring(0, 500),
      features: {
        registration: settings.features?.registration !== false,
        requests: settings.features?.requests !== false,
        chat: settings.features?.chat !== false,
        hospitals: settings.features?.hospitals !== false,
        stories: settings.features?.stories !== false,
      },
      footerAboutBn: (settings.footerAboutBn || '').trim().substring(0, 500),
      footerAboutEn: (settings.footerAboutEn || '').trim().substring(0, 500),
      footerEthicsBn: (settings.footerEthicsBn || '').trim().substring(0, 500),
      footerEthicsEn: (settings.footerEthicsEn || '').trim().substring(0, 500),
      updatedAt: now,
      updatedBy: (auth.currentUser?.email || 'admin').substring(0, 150),
    };
    try {
      await setDoc(doc(db, 'site_settings', 'global'), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      return payload;
    }
  },

  // ---------------- CO-ADMIN ALLOWLIST ----------------
  async isUserCoAdmin(uid: string): Promise<boolean> {
    try {
      const snap = await getDoc(doc(db, 'admins', uid));
      return snap.exists();
    } catch {
      return false;
    }
  },

  async listAdmins(): Promise<AdminEntry[]> {
    const path = 'admins';
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      return snap.docs.map(d => d.data() as AdminEntry);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async addAdmin(entry: Omit<AdminEntry, 'addedBy' | 'createdAt'>): Promise<AdminEntry> {
    const path = `admins/${entry.uid}`;
    const payload: AdminEntry = {
      uid: entry.uid.trim().substring(0, 128),
      email: entry.email.trim().substring(0, 150),
      name: (entry.name.trim() || 'Co-Admin').substring(0, 100),
      addedBy: (auth.currentUser?.email || 'super-admin').substring(0, 150),
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'admins', payload.uid), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async removeAdmin(uid: string): Promise<void> {
    const path = `admins/${uid}`;
    try {
      await deleteDoc(doc(db, 'admins', uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // ---------------- DONATION APPLICATIONS (USER PROFILE DONATION FORMS) ----------------
  async listMyDonationApplications(uid: string): Promise<DonationApplication[]> {
    if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
    const path = 'donation_applications';
    try {
      const snap = await getDocs(
        query(collection(db, path), where('donorUserId', '==', uid), limit(50))
      );
      return snap.docs
        .map(d => d.data() as DonationApplication)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async listIncomingDonationApplications(uid: string): Promise<DonationApplication[]> {
    if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
    const path = 'donation_applications';
    try {
      const snap = await getDocs(
        query(collection(db, path), where('targetRequestOwnerId', '==', uid), limit(50))
      );
      return snap.docs
        .map(d => d.data() as DonationApplication)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async listAllDonationApplications(): Promise<DonationApplication[]> {
    const path = 'donation_applications';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(100))
      );
      return snap.docs.map(d => d.data() as DonationApplication);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async createDonationApplication(
    appData: Omit<DonationApplication, 'id' | 'donorUserId' | 'status' | 'createdAt' | 'updatedAt'>
  ): Promise<DonationApplication> {
    if (!auth.currentUser) throw new Error('Authentication required');
    const id = cleanId('dapp');
    const now = new Date().toISOString();
    const path = `donation_applications/${id}`;

    const payload: DonationApplication = {
      id,
      donorUserId: auth.currentUser.uid,
      donorName: (appData.donorName || 'রক্তদাতা').trim().substring(0, 100),
      bloodGroup: appData.bloodGroup,
      contactPhone: appData.contactPhone.trim().substring(0, 30),
      age: Math.max(18, Math.min(65, Math.round(appData.age || 24))),
      weightKg: Math.max(45, Math.min(200, Math.round(appData.weightKg || 55))),
      division: (appData.division || 'ঢাকা').substring(0, 50),
      district: (appData.district || 'ঢাকা').substring(0, 50),
      upazila: (appData.upazila || '').substring(0, 50),
      donationType: appData.donationType,
      preferredDate: (appData.preferredDate || now.split('T')[0]).substring(0, 20),
      preferredTimeSlot: appData.preferredTimeSlot || 'anytime',
      preferredHospital: (appData.preferredHospital || '').trim().substring(0, 200),
      healthConfirmed: Boolean(appData.healthConfirmed),
      voluntaryConsent: Boolean(appData.voluntaryConsent),
      notes: (appData.notes || '').trim().substring(0, 500),
      status: 'submitted',
      createdAt: now,
      updatedAt: now,
    };

    if (appData.donationType === 'request_response' && appData.targetRequestId) {
      payload.targetRequestId = appData.targetRequestId.substring(0, 128);
      if (appData.targetRequestOwnerId) {
        payload.targetRequestOwnerId = appData.targetRequestOwnerId.substring(0, 128);
      }
      if (appData.targetPatientName) {
        payload.targetPatientName = appData.targetPatientName.trim().substring(0, 100);
      }
    }

    try {
      await setDoc(doc(db, 'donation_applications', id), payload);
      return payload;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      return payload;
    }
  },

  async updateDonationApplicationStatus(id: string, status: DonationApplicationStatus): Promise<void> {
    const path = `donation_applications/${id}`;
    try {
      await updateDoc(doc(db, 'donation_applications', id), {
        status,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteDonationApplication(id: string): Promise<void> {
    const path = `donation_applications/${id}`;
    try {
      await deleteDoc(doc(db, 'donation_applications', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteNameBn: 'রক্তবন্ধু',
  siteNameEn: 'RoktoBondhu',
  taglineBn: 'স্বেচ্ছায় রক্তদান নেটওয়ার্ক',
  taglineEn: 'Bangladesh Blood Network',
  heroBadgeBn: 'স্বেচ্ছায় রক্তদান • মানবসেবার মহৎ ব্রত',
  heroTitleBn: 'জীবন বাঁচাতে রক্ত দিন। কাছের রক্তদাতা খুঁজুন সহজে।',
  heroTitleEn: 'Save Lives, Donate Blood. Connect with Donors Nearby.',
  heroSubtitleBn:
    'রক্তবন্ধু বাংলাদেশের একটি উন্মুক্ত ও মানবিক সামাজিক প্ল্যাটফর্ম। জরুরি রক্তের প্রয়োজনে সরাসরি কথা বলুন ৬৪ জেলার নিবন্ধিত রক্তদাতাদের সাথে।',
  heroSubtitleEn:
    'RoktoBondhu is an open humanitarian platform uniting voluntary blood donors across all 64 districts of Bangladesh for rapid medical response.',
  announcementEnabled: false,
  announcementTextBn: 'জরুরি রক্তের প্রয়োজনে এখনই রক্তের গ্রুপ দিয়ে সার্চ করুন অথবা লাইভ চ্যাটে যোগাযোগ করুন।',
  announcementTextEn: 'Search donors directly by blood group or reach out via live chat in emergencies.',
  announcementType: 'info',
  maintenanceMode: false,
  maintenanceMessageBn: 'ওয়েবসাইটের জরুরি রক্ষণাবেক্ষণ কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।',
  features: {
    registration: true,
    requests: true,
    chat: true,
    hospitals: true,
    stories: true,
  },
  footerAboutBn:
    'একটি অলাভজনক সামাজিক উদ্যোগ। জরুরি সময়ে রক্তের সংকট মেটাতে এবং স্বেচ্ছায় রক্তদানে মানুষকে উৎসাহিত করতে আমরা প্রতিশ্রুতিবদ্ধ।',
  footerAboutEn:
    'A humanitarian voluntary blood donation initiative in Bangladesh connecting life-saving donors with urgent patients.',
  footerEthicsBn:
    'রক্তবন্ধু সম্পূর্ণ বিনামূল্যে পরিচালিত। রক্ত কেনাবেচা আইনত দণ্ডনীয় অপরাধ। ভুয়া বা আর্থিক লেনদেনের অভিযোগ পেলে রিপোর্ট করুন।',
  footerEthicsEn:
    'Blood buying and selling is illegal. This directory is strictly voluntary. Please report any fraudulent activity.',
  updatedAt: '',
};

